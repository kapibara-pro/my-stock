import React from 'react';
import { motion } from 'framer-motion';

const SectorMap = ({ data }) => {
  // 如果没有数据，使用默认空状态或加载状态
  const sectors = data && data.length > 0 ? data.slice(0, 10) : [];

  // 定义布局配置 (Top 10)
  // 保持前5个布局不变，后5个填充到新行或调整现有网格
  // 原网格: grid-cols-4 grid-rows-3 (12格)
  // Top 1: 2x2 (4格)
  // Top 2: 1x1 (1格)
  // Top 3: 1x2 (2格)
  // Top 4: 1x1 (1格)
  // Top 5: 2x1 (2格)
  // Total: 10格, 剩余2格
  // 方案: 扩展网格或调整大小。
  // 简单方案: 保持 grid-cols-4，增加行数或利用剩余空间
  // 让我们调整为 grid-cols-4 grid-rows-4 (16格) 或更紧凑的布局
  // 新布局尝试 (grid-cols-4 grid-rows-4, 16 cells):
  // 1: 2x2 (4)
  // 2: 1x2 (2)
  // 3: 1x2 (2)
  // 4: 1x1 (1)
  // 5: 1x1 (1)
  // 6: 1x1 (1)
  // 7: 1x1 (1)
  // 8: 1x1 (1)
  // 9: 1x1 (1)
  // 10: 2x1 (2)
  // Total: 16 cells
  const layoutConfig = [
    { size: 'col-span-2 row-span-2', color: 'bg-success/20 border-success/30' }, // 1
    { size: 'col-span-1 row-span-2', color: 'bg-success/10 border-success/20' }, // 2
    { size: 'col-span-1 row-span-2', color: 'bg-danger/10 border-danger/20' },   // 3
    { size: 'col-span-1 row-span-1', color: 'bg-success/5 border-success/10' },   // 4
    { size: 'col-span-1 row-span-1', color: 'bg-success/15 border-success/25' },  // 5
    { size: 'col-span-1 row-span-1', color: 'bg-success/5 border-success/10' },   // 6
    { size: 'col-span-1 row-span-1', color: 'bg-success/10 border-success/20' },  // 7
    { size: 'col-span-1 row-span-1', color: 'bg-success/5 border-success/10' },   // 8
    { size: 'col-span-1 row-span-1', color: 'bg-danger/5 border-danger/10' },     // 9
    { size: 'col-span-2 row-span-1', color: 'bg-success/10 border-success/20' },  // 10
  ];

  // 辅助函数：根据涨跌幅获取颜色样式
  const getColorClass = (changePercent) => {
    if (changePercent >= 3) return 'bg-success/30 border-success/40 text-success';
    if (changePercent > 0) return 'bg-success/10 border-success/20 text-success';
    if (changePercent === 0) return 'bg-slate-800/50 border-slate-700 text-slate-400';
    if (changePercent > -3) return 'bg-danger/10 border-danger/20 text-danger';
    return 'bg-danger/30 border-danger/40 text-danger';
  };

  return (
    <div className="grid grid-cols-4 grid-rows-4 gap-2 h-full">
      {sectors.map((s, i) => {
        const layout = layoutConfig[i] || { size: 'col-span-1 row-span-1' };
        const colorClass = getColorClass(s.changePercent);
        // 提取背景和边框颜色，去除文本颜色部分
        const bgBorderClass = colorClass.split(' ').filter(c => !c.startsWith('text-')).join(' ');
        const textClass = colorClass.split(' ').find(c => c.startsWith('text-')) || 'text-white';

        return (
          <motion.div 
            key={s.code}
            whileHover={{ scale: 0.98 }}
            className={`${layout.size} ${bgBorderClass} border rounded-default p-2 flex flex-col justify-center items-center cursor-pointer group hover:bg-opacity-40 transition-all`}
          >
            <span className="text-[10px] font-bold text-slate-300 group-hover:text-white transition-colors text-center leading-tight">{s.name}</span>
            <span className={`text-xs font-mono font-bold ${textClass}`}>
              {s.changePercent > 0 ? '+' : ''}{s.changePercent}%
            </span>
          </motion.div>
        );
      })}
      {sectors.length === 0 && (
        <div className="col-span-4 row-span-3 flex items-center justify-center text-slate-500 text-xs">
          加载中...
        </div>
      )}
    </div>
  );
};

export default SectorMap;
