# My Stock Frontend

## 项目重构说明 (Refactoring Overview)

本项目已进行重构，旨在实现业务逻辑与 UI 的分离、功能模块化以及更优的数据流管理。

### 目录结构 (Directory Structure)

```text
frontend/src/
├── api/                  # 纯 API 请求层
│   ├── eastmoney.js      # 东方财富接口适配
│   ├── http.js           # HTTP 请求封装
│   ├── indices.js        # 指数数据接口
│   └── jsonp.js          # JSONP 请求封装
├── components/           # UI 组件
│   ├── dashboard/        # [新增] Dashboard 专用组件
│   │   ├── DistributionBar.jsx # 涨跌分布条形图
│   │   ├── IndexCard.jsx       # 指数行情卡片
│   │   ├── SectorMap.jsx       # 板块云图
│   │   └── StatCard.jsx        # 核心指标卡片
│   └── Layout.jsx        # 全局布局组件
├── hooks/                # [新增] 自定义 Hooks
│   └── useMarketData.js  # 市场数据逻辑封装 (React Query)
├── lib/                  # [新增] 第三方库配置
│   └── react-query.js    # QueryClient 配置
├── pages/                # 页面组件
│   ├── Dashboard.jsx     # [重构] 仅负责布局和数据传递，无复杂逻辑
│   ├── Portfolio.jsx     # 投资组合页面
│   └── ReviewWorkflow.jsx # 复盘工作流页面
├── utils/                # 工具函数
│   └── indexQuote.js     # 指数数据处理工具
└── main.jsx              # [更新] 应用入口，注入 QueryClientProvider
```

### 核心改进 (Key Improvements)

1.  **业务逻辑与 UI 分离 (Logic/UI Separation)**
    *   引入 **React Query** (`@tanstack/react-query`) 管理服务端状态。
    *   创建 `hooks/useMarketData.js` 封装数据获取、缓存和格式化逻辑。
    *   `Dashboard.jsx` 不再包含数据处理逻辑，专注于视图渲染。

2.  **功能模块化 (Modularization)**
    *   将原 Dashboard 中的内部组件拆分为独立文件 (`components/dashboard/`)。
    *   提高了组件的可复用性和可维护性。

3.  **数据流管理 (Data Flow)**
    *   使用 `QueryClientProvider` 提供全局数据流支持。
    *   配置了自动重试和定时刷新策略。

### 技术栈 (Tech Stack)

*   **Framework**: React + Vite
*   **Styling**: Tailwind CSS
*   **State Management**: React Query (Server State), Zustand (Client State - Ready)
*   **Icons**: Lucide React
*   **Animation**: Framer Motion
