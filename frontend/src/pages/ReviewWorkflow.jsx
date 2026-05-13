import React, { useState } from 'react';
import { 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle2, 
  Circle, 
  Sparkles, 
  Newspaper, 
  BarChart2, 
  MessageSquare,
  ArrowRight,
  Plus,
  Trash2,
  Save,
  Globe,
  TrendingUp
} from 'lucide-react';
import { motion } from 'framer-motion';

const SectionHeader = ({ icon: Icon, title, badge }) => (
  <div className="flex items-center justify-between mb-4">
    <div className="flex items-center gap-2">
      <div className="w-8 h-8 rounded-default bg-slate-800 flex items-center justify-center text-primary border border-border/50">
        <Icon size={16} />
      </div>
      <h3 className="text-sm font-bold tracking-tight text-white uppercase">{title}</h3>
    </div>
    {badge && (
      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
        {badge}
      </span>
    )}
  </div>
);

const ReviewWorkflow = () => {
  const [step, setStep] = useState(1);
  const [sectorNotes, setSectorNotes] = useState('');

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-20">
      {/* 区块 1：页头 (Page Header) */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-surface/20 p-6 rounded-floating border border-border/30 backdrop-blur-sm">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-slate-800 p-1 rounded-default border border-border">
            <button className="p-1.5 hover:bg-slate-700 rounded transition-colors text-slate-400">
              <ChevronLeft size={16} />
            </button>
            <div className="flex items-center gap-2 px-3">
              <Calendar size={14} className="text-primary" />
              <span className="text-sm font-bold font-mono">2026-01-15</span>
            </div>
            <button className="p-1.5 hover:bg-slate-700 rounded transition-colors text-slate-400">
              <ChevronRight size={16} />
            </button>
          </div>
          <div className="h-6 w-px bg-border" />
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-400">复盘状态:</span>
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-neutral/10 text-neutral text-[10px] font-bold border border-neutral/20 uppercase tracking-wider">
              <Circle size={8} className="fill-current" />
              进行中
            </span>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex flex-col items-end gap-1">
            <div className="flex justify-between w-48 text-[10px] font-bold mb-1">
              <span className="text-slate-500 uppercase">复盘完成度</span>
              <span className="text-primary font-mono">65%</span>
            </div>
            <div className="w-48 h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: '65%' }}
                className="h-full bg-primary" 
              />
            </div>
          </div>
          <button className="btn-primary flex items-center gap-2 text-xs font-bold py-2.5">
            <Save size={16} />
            保存复盘记录
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* 左侧：输入与编辑区 (区块 3 & 4) */}
        <div className="lg:col-span-8 space-y-8">
          {/* 区块 3：主观复盘区 (Subjective Review) */}
          <section className="space-y-6">
            <div className="card border-primary/20 bg-primary/5">
              <SectionHeader icon={MessageSquare} title="板块逻辑与资金流向" badge="AI 辅助" />
              <div className="relative group">
                <textarea 
                  value={sectorNotes}
                  onChange={(e) => setSectorNotes(e.target.value)}
                  placeholder="记录今日资金主要进攻方向、领涨板块逻辑、以及情绪转折点..."
                  className="w-full h-32 bg-slate-900/50 border border-border rounded-default p-4 text-sm focus:outline-none focus:border-primary/50 transition-all custom-scrollbar resize-none"
                />
                <button className="absolute right-4 bottom-4 flex items-center gap-1.5 text-[10px] bg-primary/20 text-primary px-3 py-1.5 rounded-full hover:bg-primary hover:text-white transition-all font-bold border border-primary/30">
                  <Sparkles size={12} />
                  AI 提取行情结论
                </button>
              </div>
            </div>

            <div className="card">
              <SectionHeader icon={TrendingUp} title="个股复盘清单" />
              <div className="space-y-4">
                <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
                  {['交易股', '持仓股', '预警股', '观察池'].map((tab) => (
                    <button key={tab} className={`whitespace-nowrap px-4 py-1.5 rounded-full text-[10px] font-bold transition-all border ${tab === '交易股' ? 'bg-primary text-white border-primary' : 'bg-slate-800 text-slate-400 border-border hover:border-slate-600'}`}>
                      {tab}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  {[
                    { name: '中科曙光', code: '603019', action: '买入', logic: '算力板块放量，突破震荡区间', status: '已验证' },
                    { name: '塞力斯', code: '601127', action: '持仓', logic: '五日线趋势未破，等待量能释放', status: '待记录' },
                  ].map((stock, i) => (
                    <div key={i} className="flex flex-col p-4 bg-slate-900/40 border border-border/50 rounded-default group hover:border-primary/30 transition-all">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-3">
                          <div className={`px-2 py-0.5 rounded text-[10px] font-bold ${stock.action === '买入' ? 'bg-success/10 text-success border border-success/20' : 'bg-primary/10 text-primary border border-primary/20'}`}>
                            {stock.action}
                          </div>
                          <div>
                            <span className="text-sm font-bold text-white">{stock.name}</span>
                            <span className="text-[10px] text-slate-500 font-mono ml-2">{stock.code}</span>
                          </div>
                        </div>
                        <button className="text-slate-500 hover:text-danger transition-colors">
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex-1 text-[11px] text-slate-400 bg-slate-800/50 p-2 rounded border border-border/50">
                          {stock.logic}
                        </div>
                        <button className="text-primary hover:text-white transition-colors">
                          <ArrowRight size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                  <button className="w-full py-3 border border-dashed border-border hover:border-primary/50 rounded-default text-[10px] text-slate-500 hover:text-primary transition-all flex items-center justify-center gap-2">
                    <Plus size={14} />
                    添加复盘标的
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 区块 4：计划输出区 (Action Plan Summary) */}
          <section className="card border-success/20 bg-success/5">
            <SectionHeader icon={CheckCircle2} title="明日动作预案 (Action Plan)" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-900/60 border border-border rounded-default space-y-3">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">个股动作汇总</span>
                <ul className="space-y-2">
                  <li className="flex items-center gap-2 text-xs text-slate-300">
                    <div className="w-1 h-1 rounded-full bg-success" />
                    中科曙光：若跌破 42.1 减仓
                  </li>
                  <li className="flex items-center gap-2 text-xs text-slate-300">
                    <div className="w-1 h-1 rounded-full bg-success" />
                    塞力斯：关注 85.5 压力位放量
                  </li>
                </ul>
              </div>
              <div className="p-4 bg-slate-900/60 border border-border rounded-default space-y-3">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">全局风险控制</span>
                <textarea 
                  placeholder="输入明日仓位控制策略..."
                  className="w-full bg-transparent text-xs text-slate-300 focus:outline-none resize-none h-16"
                />
              </div>
            </div>
          </section>
        </div>

        {/* 右侧：参考与沉淀区 (区块 2) */}
        <aside className="lg:col-span-4 space-y-6">
          {/* 区块 2：系统沉淀区 (System Snapshots - 只读) */}
          <div className="card">
            <SectionHeader icon={BarChart2} title="今日行情快照" />
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-slate-900/50 rounded-default border border-border/50">
                <span className="text-xs text-slate-400">两市总成交额</span>
                <span className="text-sm font-bold font-mono text-white">9,842 亿</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-900/50 rounded-default border border-border/50">
                <span className="text-xs text-slate-400">北向资金净买入</span>
                <span className="text-sm font-bold font-mono text-success">+42.15 亿</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-900/50 rounded-default border border-border/50">
                <span className="text-xs text-slate-400">炸板率</span>
                <span className="text-sm font-bold font-mono text-danger">32%</span>
              </div>
            </div>
          </div>

          <div className="card">
            <SectionHeader icon={Newspaper} title="聚合宏观要闻" />
            <div className="space-y-4">
              {[
                { title: '央行：保持流动性合理充裕，加大对重点领域支持力度', source: '上海证券报', time: '14:30' },
                { title: '半导体协会：预计 2026 年行业产值将突破历史高点', source: '第一财经', time: '11:15' },
              ].map((news, i) => (
                <div key={i} className="group cursor-pointer">
                  <div className="flex items-center gap-2 mb-1">
                    <Globe size={10} className="text-primary" />
                    <span className="text-[8px] font-bold text-slate-500 uppercase tracking-tighter">{news.source}</span>
                    <span className="text-[8px] text-slate-600 font-mono ml-auto">{news.time}</span>
                  </div>
                  <p className="text-[10px] text-slate-300 group-hover:text-primary transition-colors leading-relaxed">
                    {news.title}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="card bg-gradient-to-br from-primary/10 to-transparent border-primary/20 p-6 relative overflow-hidden">
            <div className="relative z-10 space-y-3">
              <div className="flex items-center gap-2 text-primary">
                <Sparkles size={18} />
                <span className="text-xs font-bold uppercase tracking-wider">AI 复盘助手</span>
              </div>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                我已根据今日盘面和您的交易记录，自动生成了一份“缩量调整期”的针对性建议。
              </p>
              <button className="w-full py-2 bg-primary/20 hover:bg-primary text-primary hover:text-white text-[10px] font-bold rounded-default border border-primary/30 transition-all uppercase tracking-widest">
                查看建议
              </button>
            </div>
            <Sparkles className="absolute -right-4 -bottom-4 text-primary/5 w-24 h-24" />
          </div>
        </aside>
      </div>
    </div>
  );
};

export default ReviewWorkflow;
