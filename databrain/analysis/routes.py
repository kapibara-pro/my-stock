"""Flask blueprint for /analysis/* endpoints with SSE streaming."""
from __future__ import annotations

import json
import os
import threading
import time
import uuid

from flask import Blueprint, Response, jsonify, request, stream_with_context

from analysis.context_builder import build_context
from analysis.db import delete_log, ensure_schema, get_log, insert_log, list_logs
from analysis.strategies import get_strategy, list_strategies

bp = Blueprint("analysis", __name__, url_prefix="/analysis")

# In-memory task store: task_id -> {status, chunks, signal, error, ...}
_tasks: dict[str, dict] = {}
_tasks_lock = threading.Lock()


@bp.before_app_request
def _ensure_db():
    ensure_schema()


@bp.get("/strategies")
def strategies():
    return jsonify(status="ok", data=list_strategies())


@bp.get("/search")
def search_stocks():
    import sqlite3
    from stock_data.persistence.db import get_db_path
    q = request.args.get("q", "").strip()
    if len(q) < 1:
        return jsonify(status="ok", data=[])
    pattern = f"%{q}%"
    with sqlite3.connect(get_db_path()) as conn:
        rows = conn.execute(
            """
            SELECT symbol, name, exchange, market FROM stock_metadata
            WHERE symbol LIKE ? OR name LIKE ?
            ORDER BY CASE WHEN symbol=? THEN 0 WHEN symbol LIKE ? THEN 1 ELSE 2 END, symbol
            LIMIT 20
            """,
            (pattern, pattern, q, f"{q}%"),
        ).fetchall()
    return jsonify(status="ok", data=[
        {"symbol": r[0], "name": r[1], "exchange": r[2], "market": r[3]} for r in rows
    ])


@bp.post("/run")
def run_analysis():
    body = request.get_json(force=True, silent=True) or {}
    symbol = (body.get("symbol") or "").strip().upper()
    strategy_code = (body.get("strategy") or "").strip().upper()
    params = body.get("params") or {}
    include_position = bool(body.get("include_position", True))
    extra_context = body.get("extra_context") or ""

    if not symbol:
        return jsonify(status="error", message="symbol is required"), 400
    strategy = get_strategy(strategy_code)
    if not strategy:
        return jsonify(status="error", message=f"unknown strategy: {strategy_code}"), 400

    period_days = int(params.get("period_days") or strategy.period_days)
    try:
        context_text = build_context(
            symbol=symbol, strategy_code=strategy_code, period_days=period_days,
            include_position=include_position, extra_context=extra_context,
        )
    except Exception as exc:
        return jsonify(status="error", message=f"context build failed: {exc}"), 500

    task_id = str(uuid.uuid4())
    with _tasks_lock:
        _tasks[task_id] = {
            "status": "running", "chunks": [], "signal": "", "error": "",
            "symbol": symbol, "strategy": strategy,
            "system_prompt": strategy.system_prompt,
            "context": context_text, "params": params,
        }

    threading.Thread(target=_run_llm_task, args=(task_id,), daemon=True).start()
    return jsonify(status="ok", task_id=task_id)


@bp.get("/stream/<task_id>")
def stream(task_id: str):
    @stream_with_context
    def generate():
        sent = 0
        while True:
            with _tasks_lock:
                task = _tasks.get(task_id)
            if not task:
                yield f"data: {json.dumps({'type':'error','message':'task not found'})}\n\n"
                return
            chunks = task["chunks"]
            # Send any new chunks
            while sent < len(chunks):
                content = chunks[sent]
                yield f"data: {json.dumps({'type':'chunk','content':content})}\n\n"
                sent += 1
            status = task["status"]
            if status == "done":
                yield f"data: {json.dumps({'type':'done','signal':task['signal'],'task_id':task_id})}\n\n"
                return
            if status == "error":
                yield f"data: {json.dumps({'type':'error','message':task['error']})}\n\n"
                return
            time.sleep(0.05)

    return Response(generate(), mimetype="text/event-stream",
                    headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@bp.get("/history")
def history():
    symbol = request.args.get("symbol") or None
    strategy_code = request.args.get("strategy") or None
    limit = min(int(request.args.get("limit", 50)), 200)
    return jsonify(status="ok", data=list_logs(symbol=symbol, strategy_code=strategy_code, limit=limit))


@bp.get("/history/<log_id>")
def history_detail(log_id: str):
    record = get_log(log_id)
    if not record:
        return jsonify(status="error", message="not found"), 404
    return jsonify(status="ok", data=record)


@bp.delete("/history/<log_id>")
def history_delete(log_id: str):
    ok = delete_log(log_id)
    if not ok:
        return jsonify(status="error", message="not found"), 404
    return jsonify(status="ok")


# ---------------------------------------------------------------------------
# Background LLM worker
# ---------------------------------------------------------------------------

def _run_llm_task(task_id: str) -> None:
    with _tasks_lock:
        task = _tasks.get(task_id)
    if not task:
        return
    provider = os.getenv("LLM_PROVIDER", "mock").lower()
    try:
        if provider == "openai":
            _stream_openai(task_id, task["system_prompt"], task["context"])
        elif provider == "anthropic":
            _stream_anthropic(task_id, task["system_prompt"], task["context"])
        else:
            _stream_mock(task_id, task["strategy"])
    except Exception as exc:
        with _tasks_lock:
            if task_id in _tasks:
                _tasks[task_id]["status"] = "error"
                _tasks[task_id]["error"] = str(exc)


def _push_chunk(task_id: str, content: str) -> None:
    with _tasks_lock:
        if task_id in _tasks:
            _tasks[task_id]["chunks"].append(content)


def _extract_signal(content: str, options: list[str]) -> str:
    for opt in options:
        if f"[{opt}]" in content:
            return opt
    return options[0] if options else ""


def _finish_task(task_id: str, signal: str, full_content: str) -> None:
    with _tasks_lock:
        task = _tasks.get(task_id)
        if not task:
            return
        task["status"] = "done"
        task["signal"] = signal
    try:
        import sqlite3
        from stock_data.persistence.db import get_db_path
        with sqlite3.connect(get_db_path()) as conn:
            row = conn.execute(
                "SELECT name FROM stock_metadata WHERE symbol=? LIMIT 1", (task["symbol"],)
            ).fetchone()
        name = row[0] if row else task["symbol"]
        insert_log(
            symbol=task["symbol"], name=name,
            strategy_code=task["strategy"].code,
            params_snapshot=json.dumps(task["params"], ensure_ascii=False),
            output_content=full_content, signal_label=signal,
        )
    except Exception:
        pass


def _stream_mock(task_id: str, strategy) -> None:
    signal = strategy.signal_options[0]
    report = f"""## 分析报告（模拟模式）

> ⚠️ 当前运行在 **Mock 模式**（`LLM_PROVIDER` 未配置）。
> 设置环境变量 `LLM_PROVIDER=openai` 并提供 `OPENAI_API_KEY` 以启用真实分析。

## 趋势结构

均线系统呈多头排列，短中期趋势一致向上，5日均线在20日均线上方运行。

## 动量指标

MACD DIFF 上穿 DEA，形成金叉；RSI(14) 约 58，中性偏强，暂无超买超卖风险。

## 量能配合

近 5 日成交量温和放大，价量配合良好，主力无明显出货迹象。

## 关键价位

- 近期支撑位：20 日均线附近（参考最近收盘价 -5%）
- 近期压力位：前高区域（参考最近收盘价 +8%）

## 操作建议

技术面整体偏强，可在支撑位附近考虑布局，止损设置在关键支撑下方 2%。注意结合基本面综合判断，控制单票仓位。

**综合信号**：[{signal}]"""

    full = ""
    for line in report.split("\n"):
        chunk = line + "\n"
        _push_chunk(task_id, chunk)
        full += chunk
        time.sleep(0.04)
    _finish_task(task_id, signal, full)


def _stream_openai(task_id: str, system_prompt: str, user_message: str) -> None:
    try:
        import openai
    except ImportError:
        raise RuntimeError("openai package not installed. Run: pip install openai")
    with _tasks_lock:
        strategy = _tasks[task_id]["strategy"]
    client = openai.OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
    full = ""
    with client.chat.completions.stream(
        model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_message},
        ],
        max_tokens=4096,
    ) as stream:
        for chunk in stream:
            delta = chunk.choices[0].delta.content or ""
            if delta:
                _push_chunk(task_id, delta)
                full += delta
    signal = _extract_signal(full, strategy.signal_options)
    _finish_task(task_id, signal, full)


def _stream_anthropic(task_id: str, system_prompt: str, user_message: str) -> None:
    try:
        import anthropic
    except ImportError:
        raise RuntimeError("anthropic package not installed. Run: pip install anthropic")
    with _tasks_lock:
        strategy = _tasks[task_id]["strategy"]
    client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
    full = ""
    with client.messages.stream(
        model=os.getenv("ANTHROPIC_MODEL", "claude-3-5-haiku-latest"),
        max_tokens=4096,
        system=system_prompt,
        messages=[{"role": "user", "content": user_message}],
    ) as stream:
        for text in stream.text_stream:
            _push_chunk(task_id, text)
            full += text
    signal = _extract_signal(full, strategy.signal_options)
    _finish_task(task_id, signal, full)
