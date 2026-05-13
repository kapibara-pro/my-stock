import React from 'react';
import { ArrowUpRight, ArrowDownRight, Droplets } from 'lucide-react';

const formatAmount = (num) => {
  if (!num && num !== 0) return '--';
  const abs = Math.abs(num);
  if (abs > 100000000) {
    return (num / 100000000).toFixed(2) + '亿';
  }
  if (abs > 10000) {
    return (num / 10000).toFixed(2) + '万';
  }
  return num.toFixed(2);
};

const FlowItem = ({ label, net, inFlow, outFlow }) => {
  const isPositive = net > 0;
  return (
    <div className="flex flex-col items-center gap-1 min-w-[80px]">
      <span className="text-[10px] text-slate-500 font-bold">{label}</span>
      <span className={`text-xs font-mono font-bold ${isPositive ? 'text-danger' : 'text-success'}`}>
        {isPositive ? '+' : ''}{formatAmount(net)}
      </span>
      <div className="flex gap-1 text-[8px] opacity-60 font-mono">
        <span className="text-danger">In:{formatAmount(inFlow)}</span>
        <span className="text-success">Out:{formatAmount(outFlow)}</span>
      </div>
    </div>
  );
};

const MarketLiquidity = ({ data }) => {
  // Default empty state
  const displayData = data || {
    shTurnover: 0,
    szTurnover: 0,
    flows: {
      main: { net: 0, in: 0, out: 0 },
      super: { net: 0, in: 0, out: 0 },
      large: { net: 0, in: 0, out: 0 },
      medium: { net: 0, in: 0, out: 0 },
      small: { net: 0, in: 0, out: 0 }
    }
  };

  return (
    <div className="absolute inset-0 p-4 z-20 flex flex-col justify-between pointer-events-none">
      {/* Top Row: Turnover & Total Net */}
      <div className="flex justify-between items-start pointer-events-auto">
        <div className="flex gap-6">
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-500 font-bold uppercase flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-primary" />
              上证成交
            </span>
            <span className="text-lg font-mono font-bold text-white">{formatAmount(displayData.shTurnover)}</span>
          </div>
          <div className="w-px h-8 bg-border" />
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-500 font-bold uppercase flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-blue-400" />
              深证成交
            </span>
            <span className="text-lg font-mono font-bold text-white">{formatAmount(displayData.szTurnover)}</span>
          </div>
        </div>
        
        <div className="flex flex-col items-end">
           <span className="text-[10px] text-slate-500 font-bold uppercase flex items-center gap-1">
              <Droplets size={10} className="text-success" />
              主力净流出
            </span>
           <span className={`text-lg font-mono font-bold ${displayData.flows.main.net > 0 ? 'text-danger' : 'text-success'}`}>
             {displayData.flows.main.net > 0 ? '+' : ''}{formatAmount(displayData.flows.main.net)}
           </span>
        </div>
      </div>

      {/* Bottom Row: Flow Breakdown */}
      <div className="grid grid-cols-4 gap-2 bg-slate-900/80 p-2 rounded-lg border border-white/5 backdrop-blur-sm pointer-events-auto">
        <FlowItem label="超大单" net={displayData.flows.super.net} inFlow={displayData.flows.super.in} outFlow={displayData.flows.super.out} />
        <FlowItem label="大单" net={displayData.flows.large.net} inFlow={displayData.flows.large.in} outFlow={displayData.flows.large.out} />
        <FlowItem label="中单" net={displayData.flows.medium.net} inFlow={displayData.flows.medium.in} outFlow={displayData.flows.medium.out} />
        <FlowItem label="小单" net={displayData.flows.small.net} inFlow={displayData.flows.small.in} outFlow={displayData.flows.small.out} />
      </div>
    </div>
  );
};

export default MarketLiquidity;
