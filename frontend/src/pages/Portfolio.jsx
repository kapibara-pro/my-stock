import React, { useState } from 'react';
import { 
  Filter, 
  Search, 
  Plus, 
  AlertTriangle, 
  ShieldCheck, 
  Target, 
  MoreVertical, 
  TrendingUp, 
  TrendingDown,
  Info,
  ChevronRight,
  Zap,
  Tag
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const StockCard = ({ stock }) => (
  <motion.div 
    layout
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, scale: 0.95 }}
    className="card group hover:border-primary/50 cursor-pointer flex flex-col h-full bg-surface/40"
  >
    <div className="flex justify-between items-start mb-4">
      <div className="flex flex-col">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-bold text-white group-hover:text-primary transition-colors">{stock.name}</h3>
          <span className="text-[10px] font-mono text-slate-500 bg-slate-800 px-1.5 py-0.5 rounded border border-border">{stock.code}</span>
        </div>
        <div className="flex gap-2 mt-1.5">
          {stock.tags.map(tag => (
            <span key={tag} className="text-[8px] uppercase tracking-widest px-1.5 py-0.5 bg-slate-800 text-slate-400 rounded-full border border-border">
              {tag}
            </span>
          ))}
        </div>
      </div>
      <div className="text-right">
        <div className={`text-sm font-bold font-mono ${stock.change >= 0 ? 'text-success' : 'text-danger'}`}>
          {stock.change >= 0 ? '+' : ''}{stock.change}%
        </div>
        <div className="text-[10px] text-slate-500 font-mono">¥{stock.price}</div>
      </div>
    </div>

    <div className="space-y-4 flex-1">
      {/* 投资逻辑 (Thesis) */}
      <div className="p-3 rounded-default bg-primary/5 border border-primary/10">
        <div className="flex items-center gap-1.5 text-primary mb-1.5">
          <ShieldCheck size={12} />
          <span className="text-[10px] font-bold uppercase tracking-wider">投资核心逻辑</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
          {stock.thesis}
        </p>
      </div>

      {/* 风险点 (Risk) */}
      <div className="p-3 rounded-default bg-danger/5 border border-danger/10">
        <div className="flex items-center gap-1.5 text-danger mb-1.5">
          <AlertTriangle size={12} />
          <span className="text-[10px] font-bold uppercase tracking-wider">主要风险点</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
          {stock.risk}
        </p>
      </div>
    </div>

    <div className="mt-4 pt-4 border-t border-border/50 flex items-center justify-between text-[10px]">
      <div className="flex items-center gap-4 text-slate-500">
        <span className="flex items-center gap-1">
          <Target size={12} />
          止盈: <span className="text-slate-300 font-mono">¥{stock.takeProfit}</span>
        </span>
        <span className="flex items-center gap-1">
          <TrendingDown size={12} />
          止损: <span className="text-slate-300 font-mono">¥{stock.stopLoss}</span>
        </span>
      </div>
      <button className="text-slate-500 hover:text-white transition-colors">
        <MoreVertical size={14} />
      </button>
    </div>
  </motion.div>
);

const Portfolio = () => {
  const [activeFilter, setActiveFilter] = useState('持仓');
  
  const stocks = [
    { 
      name: '中科曙光', code: '603019', price: '42.84', change: 2.45, 
      tags: ['算力', '信创'], 
      thesis: '作为信创服务器龙头，受益于国产算力需求爆发，GPGPU 研发进度超预期。',
      risk: '行业竞争加剧导致毛利率下降；研发投入转化为利润的时间点滞后。',
      takeProfit: '52.00', stopLoss: '38.50', category: '持仓'
    },
    { 
      name: '塞力斯', code: '601127', price: '88.15', change: -1.20, 
      tags: ['新能源车', '华为'], 
      thesis: '深度绑定华为智选车模式，M9 交付量持续创新高，单车盈利能力显著提升。',
      risk: '纯电车型市场渗透率增速放缓；智驾系统竞争趋于白热化。',
      takeProfit: '105.0', stopLoss: '78.00', category: '持仓'
    },
    { 
      name: '宁德时代', code: '300750', price: '168.4', change: 0.85, 
      tags: ['电池', '龙头'], 
      thesis: '全球锂电龙头，技术护城河极深，麒麟电池及神行电池持续领跑行业。',
      risk: '海外贸易政策变动风险；下游整车厂自研电池的竞争压力。',
      takeProfit: '200.0', stopLoss: '150.0', category: '核心池'
    },
    { 
      name: '阳光电源', code: '300274', price: '82.15', change: 3.12, 
      tags: ['逆变器', '储能'], 
      thesis: '储能业务成为第二增长曲线，逆变器出货量蝉联全球第一。',
      risk: '欧洲市场去库周期长于预期；主要原材料硅片价格波动。',
      takeProfit: '95.00', stopLoss: '72.00', category: '观察池'
    }
  ];

  const filteredStocks = stocks.filter(s => activeFilter === '全部' || s.category === activeFilter);

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* 区块 3：触发条件状态看板 (Trigger Status) - 顶部高优先级区域 */}
      <AnimatePresence>
        <motion.section 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          {[
            { title: '预警命中', count: 3, color: 'text-success', bg: 'bg-success/10', border: 'border-success/20' },
            { title: '逻辑验证点', count: 5, color: 'text-primary', bg: 'bg-primary/10', border: 'border-primary/20' },
            { title: '急需处理动作', count: 2, color: 'text-neutral', bg: 'bg-neutral/10', border: 'border-neutral/20' },
          ].map((status, i) => (
            <div key={i} className={`card ${status.bg} ${status.border} flex items-center justify-between p-4 group cursor-pointer hover:scale-[1.02] transition-transform`}>
              <div className="flex flex-col">
                <span className={`text-[10px] font-bold uppercase tracking-widest ${status.color}`}>{status.title}</span>
                <span className="text-2xl font-bold text-white mt-1 font-mono">{status.count}</span>
              </div>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${status.color.replace('text', 'bg').replace('success', 'success/20').replace('primary', 'primary/20').replace('neutral', 'neutral/20')}`}>
                <Zap size={20} />
              </div>
            </div>
          ))}
        </motion.section>
      </AnimatePresence>

      <div className="space-y-6">
        {/* 区块 1：多维度过滤器 (Filter Bar) */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface/20 p-4 rounded-default border border-border/30 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            {['持仓', '核心池', '观察池', '全部'].map(filter => (
              <button 
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`px-4 py-1.5 rounded-full text-[10px] font-bold transition-all border ${activeFilter === filter ? 'bg-primary text-white border-primary shadow-ai' : 'bg-slate-800 text-slate-400 border-border hover:border-slate-600'}`}
              >
                {filter}
              </button>
            ))}
          </div>
          
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={14} />
              <input 
                type="text" 
                placeholder="搜索名称或代码..." 
                className="bg-slate-900 border border-border rounded-default py-1.5 pl-9 pr-4 text-xs focus:outline-none focus:border-primary/50 w-48 transition-all"
              />
            </div>
            <button className="p-2 border border-border rounded-default text-slate-400 hover:text-white hover:bg-slate-800 transition-all">
              <Filter size={16} />
            </button>
            <button className="btn-primary flex items-center gap-2 py-1.5 px-4 text-xs font-bold">
              <Plus size={16} />
              新增标的
            </button>
          </div>
        </div>

        {/* 区块 2：标的列表/卡片 (Stock Grid) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <AnimatePresence mode='popLayout'>
            {filteredStocks.map(stock => (
              <StockCard key={stock.code} stock={stock} />
            ))}
            
            {/* 空白占位卡片 */}
            <motion.div 
              layout
              className="border-2 border-dashed border-border rounded-default flex flex-col items-center justify-center p-8 text-slate-500 hover:text-primary hover:border-primary/50 transition-all cursor-pointer group h-full min-h-[280px]"
            >
              <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center mb-4 group-hover:bg-primary/10 transition-colors">
                <Plus size={24} />
              </div>
              <p className="text-[10px] font-bold uppercase tracking-widest">添加新投资标的</p>
              <p className="text-[10px] mt-1 opacity-60">定义您的 Thesis 与 Risk</p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default Portfolio;
