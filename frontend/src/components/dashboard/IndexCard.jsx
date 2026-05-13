import React from 'react';
import { motion } from 'framer-motion';

const IndexCard = ({ name, value, change, percent, isPositive, onClick }) => (
  <motion.div 
    whileHover={{ y: -2 }}
    onClick={onClick}
    className="flex-1 min-w-0 p-3 rounded-default bg-slate-800/20 border border-border/50 hover:border-primary/30 transition-all cursor-pointer group"
  >
    <div className="text-[10px] text-slate-500 font-bold mb-1 group-hover:text-slate-400 transition-colors">{name}</div>
    <div className="text-lg font-bold font-mono text-white mb-1 tracking-tighter">{value}</div>
    <div className={`flex items-center text-[10px] font-mono font-bold ${isPositive ? 'text-success' : 'text-danger'}`}>
      <span>{isPositive ? '+' : ''}{percent}%</span>
      <span className="ml-2 opacity-60">{isPositive ? '+' : ''}{change}</span>
    </div>
  </motion.div>
);

export default IndexCard;
