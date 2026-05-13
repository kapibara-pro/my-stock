# databrain

基于 Flask 的股票数据分析服务，集成 AkShare 与 TuShare。

## 启动

1. 安装依赖：
   ```bash
   cd /Users/ross/workspace/my-stock/databrain
   python -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```

2. 配置环境变量：
   ```bash
   cp env.example .env
   ```

3. 启动服务：
   ```bash
   python app.py
   ```

## 示例接口

- `GET /health`
- `GET /stocks/akshare/ping`
- `GET /stocks/tushare/ping`
- `GET /stocks/basic?source=akshare&limit=50`

## 运行任务

在 `databrain/` 目录下执行：

```bash
# 更新股票列表（写入 stock_metadata 表）
python -m stock_data.tasks --task stock_metadata --source akshare

# 全量/增量更新所有股票日线历史行情（写入 stock_daily_price 表）
python -m stock_data.tasks --task stock_history_daily --source akshare
```

SQLite 数据库默认写入：`databrain/stock_metadata.sqlite3`

## 数据层设计要点

- 数据源适配器：`databrain/data/providers/*` 统一为 `stock_basic()` 输出
- 领域模型：`databrain/models/stock.py` 使用 `StockBasic` 归一化字段
- 数据源注册：`databrain/data/registry.py` 通过 `source` 选择适配器
- 业务服务：`databrain/services/stock_service.py` 作为数据源门面
