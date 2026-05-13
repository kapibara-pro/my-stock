import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  CalendarDays, 
  PieChart, 
  Sparkles,
  TrendingUp, 
  Settings,
  Search,
  Bell,
  ChevronRight,
  BarChart2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const SidebarItem = ({ icon: Icon, label, active, onClick }) => (
  <button 
    onClick={onClick}
    className={`w-12 h-12 flex items-center justify-center rounded-default transition-all duration-200 group relative
      ${active ? 'bg-primary/20 text-primary' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'}`}
  >
    <Icon size={20} />
    <span className="absolute left-14 bg-slate-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50 border border-border">
      {label}
    </span>
    {active && <div className="absolute left-0 w-1 h-6 bg-primary rounded-r-full" />}
  </button>
);

import { useTradingTime, TRADING_STATUS } from '../hooks/useTradingTime';

const Layout = ({ children, activeTab, onTabChange }) => {
  const [isAIPanelOpen, setIsAIPanelOpen] = useState(true);
  const tradingStatus = useTradingTime();

  const getStatusConfig = (status) => {
    switch (status) {
      case TRADING_STATUS.TRADING:
        return {
          text: '交易时段',
          colorClass: 'bg-success/10 text-success border-success/20',
          dotClass: 'bg-success animate-pulse'
        };
      case TRADING_STATUS.BREAK:
        return {
          text: '午间休市',
          colorClass: 'bg-neutral/10 text-neutral border-neutral/20',
          dotClass: 'bg-neutral'
        };
      case TRADING_STATUS.CLOSED:
      default:
        return {
          text: '已休市',
          colorClass: 'bg-slate-700/30 text-slate-400 border-slate-600/30',
          dotClass: 'bg-slate-500'
        };
    }
  };

  const statusConfig = getStatusConfig(tradingStatus);

  return (
    <div className="flex h-screen bg-background overflow-hidden font-sans">
      {/* L1: Global Navigation Sidebar */}
      <aside className="w-16 border-r border-border flex flex-col items-center py-6 gap-4 z-40 bg-background/50 backdrop-blur-md">
        <div className="w-10 h-10 bg-primary/20 rounded-default flex items-center justify-center mb-4 border border-primary/30">
          <TrendingUp className="text-primary" size={24} />
        </div>
        
        <SidebarItem icon={LayoutDashboard} label="首页仪表盘" active={activeTab === 'dashboard'} onClick={() => onTabChange('dashboard')} />
        <SidebarItem icon={CalendarDays} label="复盘日历" active={activeTab === 'review'} onClick={() => onTabChange('review')} />
        <SidebarItem icon={PieChart} label="持仓股票池" active={activeTab === 'portfolio'} onClick={() => onTabChange('portfolio')} />
        <SidebarItem icon={BarChart2} label="股票分析 Agent" active={activeTab === 'analysis'} onClick={() => onTabChange('analysis')} />
        
        <div className="mt-auto flex flex-col gap-4">
          <SidebarItem icon={Settings} label="设置" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 bg-background relative overflow-hidden">
        {/* Header */}
        <header className="h-14 border-b border-border flex items-center justify-between px-6 bg-background/30 backdrop-blur-sm z-30">
          <div className="flex items-center gap-4">
            <h1 className="text-lg font-semibold tracking-tight">
              {activeTab === 'dashboard' ? '指挥舱 Dashboard' : 
               activeTab === 'review' ? '交易日复盘 Review' : 
               activeTab === 'analysis' ? '股票分析 Agent' :
               '决策档案库 Portfolio'}
            </h1>
            <div className="flex items-center gap-2 bg-surface px-3 py-1 rounded-default border border-border text-slate-400">
              <Search size={14} />
              <span className="text-xs">搜索代码、策略、报告...</span>
              <span className="text-[10px] opacity-50 ml-4 font-mono">⌘K</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className={`flex items-center gap-1.5 px-2 py-1 text-xs rounded border ${statusConfig.colorClass}`}>
              <div className={`w-1.5 h-1.5 rounded-full ${statusConfig.dotClass}`} />
              <span>{statusConfig.text}</span>
            </div>
            <button className="text-slate-400 hover:text-slate-200 transition-colors">
              <Bell size={18} />
            </button>
            <div className="w-8 h-8 rounded-full bg-slate-700 border border-border" />
          </div>
        </header>

        {/* Workspace */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
          {children}
        </div>
      </main>

      {/* L3: Contextual AI Panel */}
      <AnimatePresence>
        {isAIPanelOpen && (
          <motion.aside 
            initial={{ x: 320 }}
            animate={{ x: 0 }}
            exit={{ x: 320 }}
            className="w-80 border-l border-border bg-surface/30 backdrop-blur-xl flex flex-col z-30 shadow-2xl"
          >
            <div className="p-4 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2 text-primary font-medium text-sm">
                <Sparkles size={16} />
                <span>AI 副驾驶</span>
              </div>
              <button 
                onClick={() => setIsAIPanelOpen(false)}
                className="text-slate-500 hover:text-slate-300 transition-colors"
              >
                <ChevronRight size={18} />
              </button>
            </div>
            
            <div className="flex-1 p-4 overflow-y-auto space-y-4 custom-scrollbar">
              <div className="p-3 rounded-floating ai-gradient-border text-xs leading-relaxed animate-glow">
                <p className="text-slate-300">
                  <span className="text-primary font-semibold">市场异动：</span> 
                  监测到 AI 应用板块出现集体放量拉升，3 只标的触及预警价。是否为您生成简报？
                </p>
                <div className="mt-3 flex gap-2">
                  <button className="bg-primary/20 hover:bg-primary/30 text-primary px-2 py-1 rounded transition-colors">查看分析</button>
                  <button className="text-slate-500 hover:text-slate-400 px-2 py-1 transition-colors">忽略</button>
                </div>
              </div>
              
              <div className="space-y-2">
                <span className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold px-1">风险预警</span>
                <div className="p-3 rounded-default border border-border bg-slate-900/50 space-y-2">
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-medium">中科曙光 (603019)</span>
                    <span className="text-[10px] text-success bg-success/10 px-1 rounded">+2.4%</span>
                  </div>
                  <p className="text-[10px] text-slate-400">已触及“获利了结”预警区域 (42.50)</p>
                </div>
              </div>
            </div>
            
            <div className="p-4 border-t border-border">
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="询问 AI 关于个股或逻辑..." 
                  className="w-full bg-slate-900/80 border border-border rounded-default py-2 pl-3 pr-10 text-xs focus:outline-none focus:border-primary/50 transition-all"
                />
                <button className="absolute right-2 top-1/2 -translate-y-1/2 text-primary hover:text-white transition-colors">
                  <Sparkles size={14} />
                </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
      
      {!isAIPanelOpen && (
        <button 
          onClick={() => setIsAIPanelOpen(true)}
          className="fixed right-4 bottom-4 w-10 h-10 rounded-full bg-primary shadow-ai flex items-center justify-center text-white z-50 hover:scale-105 transition-transform"
        >
          <Sparkles size={20} />
        </button>
      )}
    </div>
  );
};

export default Layout;
