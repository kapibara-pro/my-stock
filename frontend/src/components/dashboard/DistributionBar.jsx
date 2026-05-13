import React from 'react';
import { motion } from 'framer-motion';

const DistributionBar = () => {
  const data = [
    { label: '涨停', count: 42, color: 'bg-success' },
    { label: '>7%', count: 85, color: 'bg-success/80' },
    { label: '3-7%', count: 240, color: 'bg-success/60' },
    { label: '0-3%', count: 1200, color: 'bg-success/40' },
    { label: '平盘', count: 156, color: 'bg-slate-600' },
    { label: '0-3%', count: 800, color: 'bg-danger/40' },
    { label: '3-7%', count: 150, color: 'bg-danger/60' },
    { label: '>7%', count: 45, color: 'bg-danger/80' },
    { label: '跌停', count: 12, color: 'bg-danger' },
  ];
  const max = Math.max(...data.map(d => d.count));

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between h-24 gap-1">
        {data.map((d, i) => (
          <div key={i} className="flex-1 flex flex-col items-center group relative">
            <motion.div 
              initial={{ height: 0 }}
              animate={{ height: `${(d.count / max) * 100}%` }}
              className={`w-full rounded-t-sharp ${d.color} opacity-80 group-hover:opacity-100 transition-opacity`}
            />
            <div className="absolute -top-6 opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-mono text-white bg-slate-800 px-1 rounded border border-border">
              {d.count}
            </div>
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[8px] text-slate-500 font-bold tracking-tighter">
        <span>涨停</span>
        <span>跌停</span>
      </div>
    </div>
  );
};

export default DistributionBar;
