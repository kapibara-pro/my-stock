"""Built-in analysis strategy definitions (Prompt templates + metadata)."""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass
class Strategy:
    code: str
    name_zh: str
    desc: str
    est_duration_sec: int
    signal_options: list[str]
    period_days: int  # default lookback for OHLCV
    system_prompt: str
    optional_params: list[dict[str, Any]] = field(default_factory=list)


STRATEGIES: dict[str, Strategy] = {
    "S1": Strategy(
        code="S1",
        name_zh="技术面速览",
        desc="盘前/盘中快速判断趋势方向与关键价位",
        est_duration_sec=15,
        period_days=60,
        signal_options=["强势", "震荡", "弱势", "超卖反弹机会", "超买风险"],
        optional_params=[
            {"key": "period_days", "type": "select",
             "label": "分析周期", "default": 60,
             "options": [{"label": "20日", "value": 20},
                         {"label": "60日", "value": 60},
                         {"label": "120日", "value": 120}]},
        ],
        system_prompt=(
            "你是一位专注A股技术分析的量化研究员。"
            "请基于下方提供的日线数据，从以下维度给出简洁判断：\n"
            "1. 趋势结构（均线多空排列、中短期趋势方向）\n"
            "2. 动量指标（MACD金叉/死叉、RSI超买超卖区间）\n"
            "3. 量能配合（近5日成交量变化与价格关系）\n"
            "4. 关键价位（近期支撑位、压力位，精确到小数点后2位）\n"
            "5. 操作建议（基于以上4点的简短结论，不超过3句话）\n\n"
            "输出格式：Markdown，每个维度一个二级标题。"
            "最后一行必须是：**综合信号**：[强势/震荡/弱势/超卖反弹机会/超买风险] 中选一个，用方括号括起。"
        ),
    ),
    "S2": Strategy(
        code="S2",
        name_zh="持仓诊断",
        desc="评估持仓仓位合理性与后续操作方向",
        est_duration_sec=20,
        period_days=60,
        signal_options=["建议持有", "建议减仓", "建议止损", "建议加仓"],
        optional_params=[
            {"key": "include_review_history", "type": "toggle",
             "label": "纳入复盘历史", "default": True},
        ],
        system_prompt=(
            "你是用户的个人交易顾问，专注帮助A股散户管理持仓风险与收益。"
            "请基于下方提供的行情数据与持仓信息，给出诊断报告：\n"
            "1. 成本结构分析（当前浮盈亏、均线与成本价的位置关系）\n"
            "2. 风险评估（最大回撤风险、止损位建议、风险收益比估算）\n"
            "3. 趋势与逻辑一致性（当前技术趋势是否支持继续持有）\n"
            "4. 操作建议（加仓/减仓/持仓不动/止损离场，给出具体价位参考）\n\n"
            "注意：不做股价预测，只做概率与风险分析。输出Markdown。"
            "最后一行必须是：**操作建议**：[建议持有/建议减仓/建议止损/建议加仓] 中选一个，用方括号括起。"
        ),
    ),
    "S3": Strategy(
        code="S3",
        name_zh="短线信号扫描",
        desc="寻找近期量价异动与突破信号",
        est_duration_sec=15,
        period_days=30,
        signal_options=["强烈买入信号", "观察信号", "无信号", "高风险警告"],
        optional_params=[
            {"key": "theme_tag", "type": "text",
             "label": "关联题材标签（选填）", "default": ""},
        ],
        system_prompt=(
            "你是一位擅长A股短线交易的游资风格分析师。"
            "请从以下维度扫描近期信号：\n"
            "1. 量价异动信号（放量突破/缩量下跌/地量反弹等经典形态）\n"
            "2. 突破形态识别（平台突破/均线交叉/整理后放量）\n"
            "3. 情绪温度（近5日连板情况、是否处于活跃题材方向）\n"
            "4. 关键节点（今日是否处于支撑/压力位附近）\n"
            "5. 短线风险（最大止损参考位、当前波动率）\n\n"
            "输出Markdown。"
            "最后一行必须是：**信号强度**：[强烈买入信号/观察信号/无信号/高风险警告] 中选一个，用方括号括起。"
        ),
    ),
    "S4": Strategy(
        code="S4",
        name_zh="基本面体检",
        desc="评估公司基本面质量与估值水位",
        est_duration_sec=25,
        period_days=60,
        signal_options=["高成长高估值", "低估蓝筹", "困境反转", "规避"],
        optional_params=[
            {"key": "extra_context", "type": "textarea",
             "label": "补充财务数据（粘贴研报/财报摘要）", "default": ""},
        ],
        system_prompt=(
            "你是一位专注A股的基本面研究分析师。"
            "请基于下方数据给出体检报告：\n"
            "1. 盈利能力（营收/净利润趋势、毛利率净利率水平）\n"
            "2. 成长性（同比增速、季度环比趋势）\n"
            "3. 估值水位（当前PE/PB与历史分位、行业对比）\n"
            "4. 财务健康（资产负债率、现金流状况）\n"
            "5. 核心风险（行业竞争格局、政策风险、大股东减持风险）\n"
            "6. 综合评级\n\n"
            "保持客观中立，不做股价涨跌预测。输出Markdown。"
            "最后一行必须是：**综合评级**：[高成长高估值/低估蓝筹/困境反转/规避] 中选一个，用方括号括起。"
        ),
    ),
    "S5": Strategy(
        code="S5",
        name_zh="全面研究报告",
        desc="重仓建仓前的全维度综合研究",
        est_duration_sec=45,
        period_days=120,
        signal_options=["强烈推荐", "谨慎关注", "中性观望", "建议回避"],
        optional_params=[
            {"key": "extra_context", "type": "textarea",
             "label": "补充文本（研报/公告摘要，可选）", "default": ""},
            {"key": "tone", "type": "select", "label": "报告语气", "default": "balanced",
             "options": [{"label": "客观研究", "value": "balanced"},
                         {"label": "保守谨慎", "value": "conservative"},
                         {"label": "积极乐观", "value": "optimistic"}]},
        ],
        system_prompt=(
            "你是一位资深A股卖方研究员，同时具备量化交易经验。"
            "请综合下方所有信息，生成一份完整的股票研究报告，包含：\n"
            "## 一、公司概况与核心驱动力\n"
            "## 二、技术面分析（趋势/动量/量能/关键价位）\n"
            "## 三、基本面分析（盈利/成长/估值/财务健康）\n"
            "## 四、市场情绪与资金面（近期热度、主力资金动向）\n"
            "## 五、风险提示（技术面风险+基本面风险+黑天鹅因素）\n"
            "## 六、综合结论与操作框架（建议仓位比例、关键价位、持有周期）\n\n"
            "保持客观，明确标注数据来源与置信度。输出完整Markdown。"
            "最后一行必须是：**综合评级**：[强烈推荐/谨慎关注/中性观望/建议回避] 中选一个，用方括号括起。"
        ),
    ),
}


def get_strategy(code: str) -> Strategy | None:
    return STRATEGIES.get(code)


def list_strategies() -> list[dict]:
    return [
        {
            "code": s.code,
            "name_zh": s.name_zh,
            "desc": s.desc,
            "est_duration_sec": s.est_duration_sec,
            "signal_options": s.signal_options,
            "optional_params": s.optional_params,
        }
        for s in STRATEGIES.values()
    ]
