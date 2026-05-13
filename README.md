# my-stock — A 股交易日志与行情看板

个人 A 股交易复盘平台，集行情展示、历史数据同步与持仓管理于一体。

## 服务架构

| 服务 | 技术栈 | 端口 | 职责 |
|---|---|---|---|
| `frontend` | React 18 + Vite | 5173 (dev) / 80 (prod) | SPA 行情看板 UI |
| `databrain` | Python + Flask 3 | 5000 | 数据采集、API、定时任务 |
| `backend` | Go 1.23 + Gin | 8080 | 存根（仅 `GET /health`）|

数据流：
```
[浏览器]
  ├── JSONP → push2.eastmoney.com  （实时行情，直连）
  └── REST  → databrain Flask :5000
                ├── 缓存优先：查 SQLite → 回退到 AkShare/TuShare
                └── SQLite: stock_metadata.sqlite3（~2.7 GB）
```

---

## Docker 部署（推荐）

前、后端三个服务全部打包进**单一镜像**，通过 Nginx + Supervisor 管理。

### 快速开始

```bash
# 1. 克隆项目
git clone <repo-url> my-stock && cd my-stock

# 2. 构建并启动
./deploy.sh

# 访问看板
open http://localhost
```

或使用 Docker Compose：

```bash
docker compose up -d --build
```

### 使用 deploy.sh

```bash
./deploy.sh               # 构建镜像 + 启动容器（默认端口 80）
./deploy.sh build         # 仅构建镜像
./deploy.sh run           # 仅启动容器（镜像须已存在）
./deploy.sh stop          # 停止并删除容器
./deploy.sh logs          # 实时查看容器日志
./deploy.sh shell         # 进入容器 shell

PORT=8888 ./deploy.sh     # 映射到自定义宿主机端口
```

### 数据持久化

容器启动时会自动挂载 `./data/` 目录到容器内 `/data`：

```
./data/
├── .env                    # 运行时配置（首次启动自动生成）
└── stock_metadata.sqlite3  # SQLite 数据库（~2.7 GB，可预置）
```

**预置历史数据库**（可选，跳过首次全量同步）：

```bash
mkdir -p data
cp databrain/stock_metadata.sqlite3 data/
docker compose up -d --build
```

### 运行时配置

首次启动后，编辑 `data/.env` 并重启容器：

```bash
vim data/.env          # 修改配置
docker compose restart # 使配置生效
```

主要配置项：

```ini
# data/.env

PORT=5000
FLASK_DEBUG=0

# TuShare token（可选，不填则只用 AkShare）
TUSHARE_TOKEN=

# 数据源：akshare | tushare
STOCK_DATA_PROVIDER=akshare

# 启用定时任务（每日自动同步行情数据）
ENABLE_SCHEDULED_TASKS=1

# 强制全量重新下载历史行情（正常增量更新无需开启）
STOCK_HISTORY_FULL_REFRESH=0
```

### Nginx 路由

容器内 Nginx 监听 80 端口，路由规则与 Vite dev proxy 保持一致：

| 路径前缀 | 转发目标 |
|---|---|
| `/indices/*` | Flask :5000 |
| `/stocks/*` | Flask :5000 |
| `/health` | Flask :5000 |
| `/analysis/*` | Flask :5000 |
| `/api/*` | Go :8080 |
| `/*` | React SPA（`index.html` fallback）|

---

## 本地开发

### 前提条件

- Node.js 20+
- Python 3.12+
- Go 1.23+

### Frontend

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173（内置 proxy 转发到 Flask）
npm run build    # 生产构建
npm run lint     # ESLint 检查
```

### Databrain（Python/Flask）

```bash
cd databrain
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp env.example .env   # 按需填入 TUSHARE_TOKEN
python app.py         # http://localhost:5000
```

手动触发数据同步任务：

```bash
# 更新股票基本信息（stock_metadata 表）
python -m stock_data.tasks --task stock_metadata --source akshare

# 增量/全量更新日线历史行情（stock_daily_price 表）
python -m stock_data.tasks --task stock_history_daily --source akshare
```

### Backend（Go）

```bash
cd backend
go run ./cmd/server   # http://localhost:8080
go build ./...
```

---

## 项目结构

```
my-stock/
├── Dockerfile              # 三阶段多服务镜像
├── docker-compose.yml      # Docker Compose 一键启动
├── deploy.sh               # 构建/运行辅助脚本
├── .dockerignore
├── docker/
│   ├── nginx.conf          # Nginx 静态服务 + API 反代
│   ├── supervisord.conf    # Supervisor 进程管理
│   └── entrypoint.sh       # 容器启动引导脚本
├── frontend/               # React 18 + Vite SPA
│   └── src/
│       ├── api/            # 数据请求层（HTTP / JSONP）
│       ├── components/     # UI 组件
│       ├── hooks/          # useMarketData（React Query）
│       └── pages/          # Dashboard / Portfolio / ReviewWorkflow
├── databrain/              # Python Flask 数据服务
│   ├── stock_data/
│   │   ├── data/           # DataSource 协议 + AkShare/TuShare 适配器
│   │   ├── models/         # StockBasic, StockDailyBar
│   │   ├── persistence/    # SQLite CRUD
│   │   ├── services/       # 缓存优先门面
│   │   └── tasks/          # 定时同步任务
│   ├── analysis/           # 策略分析模块
│   └── app.py              # Flask 应用入口
└── backend/                # Go 1.23 + Gin（存根）
    └── cmd/server/main.go
```

---

## 设计规范

- **A 股涨跌色**：红涨绿跌（与 A 股习惯一致，与西方惯例相反）
- **深色优先**：深海军蓝背景（`#0F172A`）+ 蓝色主色调（`#3B82F6`）
- **样式工具**：`clsx` + `tailwind-merge` 组合条件类名
