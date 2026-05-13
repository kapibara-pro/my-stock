from __future__ import annotations

import os

import akshare as ak
from flask import Blueprint, Flask, jsonify, request
import tushare as ts

from stock_data.data.base import DataSourceAuthError, DataSourceError
from stock_data.services.stock_service import get_indices_realtime_spot_em, list_basic


bp = Blueprint("api", __name__)


@bp.get("/health")
def health():
    return jsonify(status="ok")


@bp.get("/stocks/akshare/ping")
def akshare_ping():
    return jsonify(status="ok", version=ak.__version__)


@bp.get("/stocks/tushare/ping")
def tushare_ping():
    token = os.getenv("TUSHARE_TOKEN", "").strip()
    if not token:
        return jsonify(status="error", message="TUSHARE_TOKEN not set"), 400

    ts.set_token(token)
    _ = ts.pro_api()
    return jsonify(status="ok")


@bp.get("/stocks/basic")
def stock_basic():
    source = request.args.get("source", os.getenv("STOCK_DATA_PROVIDER", "akshare"))
    limit_raw = request.args.get("limit", "").strip()
    limit = int(limit_raw) if limit_raw.isdigit() else None
    try:
        records = list_basic(source, limit=limit)
    except DataSourceAuthError as exc:
        return jsonify(status="error", message=str(exc)), 400
    except DataSourceError as exc:
        return jsonify(status="error", message=str(exc)), 502

    return jsonify(
        status="ok",
        source=source,
        count=len(records),
        data=[record.__dict__ for record in records],
    )


@bp.get("/indices/realtime")
def indices_realtime():
    """
    获取实时指数行情（东方财富），固定走 Eastmoney 接口:
    - 上证指数、深圳指数、创业板指数、科创50、上证50、沪深300、中证500、中证1000、中证2000、
      北证50、恒生指数、恒生科技指数
    """
    try:
        data = get_indices_realtime_spot_em()
    except DataSourceError as exc:
        return jsonify(status="error", message=str(exc)), 502

    ok_count = sum(1 for x in data if x.get("status") == "ok")
    return jsonify(status="ok", source="eastmoney", ok_count=ok_count, count=len(data), data=data)


def register_routes(app: Flask) -> None:
    app.register_blueprint(bp)

