import React, { useState } from 'react';
import { 
  Activity, 
  Flame,
  MousePointer2,
  BarChart3,
  LayoutGrid,
  Zap,
  Target,
  ChevronRight,
  PieChart as PieIcon,
  X,
  Table2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Hooks
import { useIndicesData, useFormattedIndices, useMarketLiquidityData, useCapitalFlowTrend, useHotSectorsData, useSectorRotationRank, useMarketSentiment } from '../hooks/useMarketData';

// Components
import StatCard from '../components/dashboard/StatCard';
import IndexCard from '../components/dashboard/IndexCard';
import DistributionBar from '../components/dashboard/DistributionBar';
import SectorMap from '../components/dashboard/SectorMap';
import MarketLiquidity from '../components/dashboard/MarketLiquidity';
import CapitalFlowChart from '../components/dashboard/CapitalFlowChart';
import SectorRotationTable from '../components/dashboard/SectorRotationModal';
import IndexKlineModal from '../components/dashboard/IndexKlineModal';

const Dashboard = () => {
  // Use the custom hook for data fetching
  const { data: indicesData, error: indicesError, isError: isIndicesError } = useIndicesData();
  const { data: liquidityData } = useMarketLiquidityData();
  const { data: trendData } = useCapitalFlowTrend();
  const { data: hotSectorsData } = useHotSectorsData();
  const { data: sentimentData } = useMarketSentiment();
  
  const indexCards = useFormattedIndices(indicesData);
  const [showDetailTrend, setShowDetailTrend] = useState(false);
  const [showSectorRotation, setShowSectorRotation] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(null);

  // 仅在弹窗打开时请求全板块数据
  const { data: sectorRotationData } = useSectorRotationRank(showSectorRotation);

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* 区块 1：核心指标带 (Stat Banner) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard label="当前账户总盈亏" value="¥1,284,592.40" change="12.4" isPositive={true} />
        <StatCard label="今日预期收益" value="+¥24,192.00" change="1.8" isPositive={true} />
        <StatCard label="当前持仓集中度" value="68.5%" change="2.4" isPositive={false} />
        <div className="card bg-gradient-to-br from-primary/10 to-transparent border-primary/20 relative overflow-hidden group">
          <div className="relative z-10">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs text-primary font-bold tracking-wider">市场情绪温度计</span>
              <Flame size={14} className="text-primary animate-pulse" />
            </div>
            <div className="text-2xl font-bold text-white mb-1">68°C</div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: '68%' }}
                className="h-full bg-primary rounded-full shadow-[0_0_10px_rgba(59,130,246,0.5)]" 
              />
            </div>
          </div>
          <Activity className="absolute -right-4 -bottom-4 text-primary/5 w-24 h-24 rotate-12 group-hover:scale-110 transition-transform" />
        </div>
      </div>

      {/* 区块 2：可视化大盘看板 (Market Overview Grid) - 丰富版 */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold flex items-center gap-2 tracking-tight">
            <div className="w-1 h-5 bg-primary rounded-full" />
            市场实时全景
          </h2>
          <div className="flex items-center gap-4 text-[10px] text-slate-500">
            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-success" /> A股上涨: {sentimentData?.total?.up ?? '--'}</span>
            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-danger" /> A股下跌: {sentimentData?.total?.down ?? '--'}</span>
          </div>
        </div>

      {/* 指数列表 */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
        {indexCards.map((c) => (
          <IndexCard
            key={c.name}
            name={c.name}
            value={c.value}
            change={c.change}
            percent={c.percent}
            isPositive={c.isPositive}
            onClick={() => setSelectedIndex(c)}
          />
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Trend */}
        <div className="lg:col-span-8">
           {/* Trend Card with h-full */}
           <div className="card p-0 relative h-[450px] bg-slate-900/40 border-slate-800 overflow-hidden">
              <MarketLiquidity data={liquidityData} />
              
              <div className="absolute top-4 right-4 z-30">
                <button 
                  onClick={() => setShowDetailTrend(true)}
                  className="flex items-center gap-1 text-[10px] bg-slate-800 text-slate-300 px-2 py-1 rounded hover:bg-slate-700 transition-colors border border-border"
                >
                  <MousePointer2 size={12} />
                  详细走势
                </button>
              </div>

              {/* 动态资金流向曲线 (背景模式) */}
              <CapitalFlowChart data={trendData} showAxis={false} />
           </div>
        </div>

        {/* Right: Sector Map */}
        <div className="lg:col-span-4">
           <div className="card h-[450px] flex flex-col">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4 flex items-center gap-2 flex-shrink-0">
                <LayoutGrid size={14} className="text-primary" />
                热点板块云图
              </h3>
              <div className="flex-1 min-h-0">
                 <SectorMap data={hotSectorsData} />
              </div>
              <button 
                onClick={() => setShowSectorRotation(true)}
                className="w-full mt-4 py-2 border border-border hover:border-primary/50 rounded-default text-[10px] text-slate-400 hover:text-primary transition-all flex items-center justify-center gap-1 group flex-shrink-0"
              >
                查看全板块轮动
                <ChevronRight size={12} className="group-hover:translate-x-1 transition-transform" />
              </button>
           </div>
        </div>
      </div>
      </div>

      {/* 底部功能区 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <Zap size={14} className="text-neutral" />
              AI 实时异动
            </h3>
          </div>
          <div className="space-y-4">
            {[
              { title: '板块异动', content: '半导体板块午后集体走强，多股封板', time: '14:20', type: 'info' },
              { title: '大额成交', content: '某神秘资金位今日流入超过 50 亿', time: '14:15', type: 'warning' },
            ].map((item, i) => (
              <div key={i} className="p-3 bg-slate-900/50 rounded-default border border-border/50 hover:border-primary/30 transition-all cursor-pointer">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs font-bold">{item.title}</span>
                  <span className="text-[10px] text-slate-500">{item.time}</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed">{item.content}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="card bg-primary/5 border-primary/20 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-primary mb-4 flex items-center gap-2">
              <Target size={14} />
              复盘流水线
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-6">
              今日交易已收盘，AI 已为您聚合了 12 条异动逻辑与 3 个核心板块结论，建议立即开始复盘。
            </p>
            <div className="flex gap-2">
              <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div className="w-2/3 h-full bg-primary" />
              </div>
              <span className="text-[10px] font-mono text-primary leading-none">65%</span>
            </div>
          </div>
          <button className="w-full mt-6 py-3 bg-primary text-white text-xs font-bold rounded-default shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2">
            开始今日复盘
            <ChevronRight size={14} />
          </button>
        </div>

        <div className="card border-dashed flex flex-col items-center justify-center text-center p-8">
          <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center text-slate-500 mb-4 group-hover:bg-primary/20 group-hover:text-primary transition-all">
            <PieIcon size={24} />
          </div>
          <h4 className="text-xs font-bold text-slate-300 mb-1">个股池决策档案</h4>
          <p className="text-[10px] text-slate-500">查看您的 24 只观察标的</p>
          <button className="mt-4 text-[10px] text-primary hover:underline font-bold tracking-wider uppercase">进入档案库</button>
        </div>
      </div>

      {/* 详细走势弹窗 (Modal) */}
      <AnimatePresence>
        {showDetailTrend && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-700 rounded-xl w-full max-w-4xl h-[600px] flex flex-col relative shadow-2xl"
            >
              <div className="flex items-center justify-between p-4 border-b border-slate-800">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Activity className="text-primary" />
                  大盘资金流向详细走势
                </h3>
                <button 
                  onClick={() => setShowDetailTrend(false)}
                  className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="flex-1 p-6 relative">
                 {/* 详细走势图 (带坐标轴) */}
                 <div className="absolute inset-0 p-6">
                    <CapitalFlowChart data={trendData} showAxis={true} />
                 </div>
                 {/* 图例 */}
                 <div className="absolute top-6 left-20 flex gap-4 text-xs font-bold bg-slate-900/90 p-2 rounded border border-slate-800 shadow-lg z-10">
                    <span className="text-[#d946ef] flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-[#d946ef]"/>主力</span>
                    <span className="text-[#7f1d1d] flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-[#7f1d1d]"/>超大单</span>
                    <span className="text-[#ef4444] flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-[#ef4444]"/>大单</span>
                    <span className="text-[#f59e0b] flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-[#f59e0b]"/>中单</span>
                    <span className="text-[#38bdf8] flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-[#38bdf8]"/>小单</span>
                 </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 全板块轮动弹窗 (Modal) */}
      <AnimatePresence>
        {showSectorRotation && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-700 rounded-xl w-full max-w-6xl h-[80vh] flex flex-col relative shadow-2xl"
            >
              <div className="flex items-center justify-between p-4 border-b border-slate-800">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Table2 className="text-primary" />
                  行业板块资金流向排行 (Top 50)
                </h3>
                <button 
                  onClick={() => setShowSectorRotation(false)}
                  className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="flex-1 p-0 overflow-hidden bg-slate-900/50">
                 <SectorRotationTable data={sectorRotationData} />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 指数 K 线弹窗 */}
      <IndexKlineModal 
        isOpen={!!selectedIndex} 
        onClose={() => setSelectedIndex(null)} 
        indexInfo={selectedIndex} 
      />
    </div>
  );
};

export default Dashboard;
