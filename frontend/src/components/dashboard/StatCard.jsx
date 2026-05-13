import React from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

const StatCard = ({ label, value, change, isPositive }) => (
  <div className="card group hover:border-primary/50 cursor-pointer relative overflow-hidden">
    <div className="flex justify-between items-start mb-2 relative z-10">
      <span className="text-xs text-slate-400 font-medium">{label}</span>
      <div className={`flex items-center text-[10px] font-mono px-1.5 py-0.5 rounded ${isPositive ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'}`}>
        {isPositive ? '+' : ''}{change}%
        {isPositive ? <ArrowUpRight size={10} className="ml-0.5" /> : <ArrowDownRight size={10} className="ml-0.5" />}
      </div>
    </div>
    <div className="text-2xl font-bold font-mono tracking-tight text-white group-hover:text-primary transition-colors relative z-10">
      {value}
    </div>
    <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-white/5 to-transparent rounded-bl-full pointer-events-none" />
  </div>
);

export default StatCard;
