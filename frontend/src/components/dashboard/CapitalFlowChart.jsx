import React from 'react';
import { motion } from 'framer-motion';

const formatYAxis = (val) => {
  if (val === 0) return '0';
  const abs = Math.abs(val);
  if (abs >= 100000000) return `${(val / 100000000).toFixed(0)}亿`;
  if (abs >= 10000) return `${(val / 10000).toFixed(0)}万`;
  return val;
};

const CapitalFlowChart = ({ data, showAxis = false }) => {
  if (!data || data.length === 0) return null;

  // 找到最大最小值以确定Y轴范围
  const allValues = data.flatMap(d => [d.main, d.super, d.large, d.medium, d.small]);
  const maxVal = Math.max(...allValues);
  const minVal = Math.min(...allValues);
  const absMax = Math.max(Math.abs(maxVal), Math.abs(minVal));
  
  // 增加一点边距
  const yDomain = absMax * 1.1;

  // 布局参数
  const padding = showAxis ? { top: 20, right: 20, bottom: 30, left: 60 } : { top: 0, right: 0, bottom: 0, left: 0 };
  const width = 1000; // 内部坐标系宽度
  const height = 500; // 内部坐标系高度
  
  // 实际绘图区域
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  // 坐标转换函数
  const getX = (index) => padding.left + (index / (data.length - 1)) * chartWidth;
  const getY = (val) => padding.top + chartHeight / 2 - (val / yDomain) * (chartHeight / 2);

  // 生成路径
  const createPath = (key) => {
    return data.map((d, i) => 
      `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(d[key])}`
    ).join(' ');
  };

  // 颜色配置 (参考截图)
  const lines = [
    { key: 'main', color: '#d946ef', width: 2, opacity: 1 },   // 主力 (洋红/粉色)
    { key: 'super', color: '#7f1d1d', width: 1.5, opacity: 0.8 }, // 超大 (深红/棕色)
    { key: 'large', color: '#ef4444', width: 1.5, opacity: 0.8 }, // 大单 (红色)
    { key: 'medium', color: '#f59e0b', width: 1.5, opacity: 0.8 }, // 中单 (橙色)
    { key: 'small', color: '#38bdf8', width: 1.5, opacity: 0.8 }, // 小单 (浅蓝)
  ];

  // 生成坐标轴刻度
  const yTicks = 5;
  const yTickValues = Array.from({ length: yTicks * 2 + 1 }, (_, i) => {
    const val = yDomain - (i * (yDomain * 2) / (yTicks * 2));
    return val;
  });

  const xTicks = [
    { label: '09:30', index: 0 },
    { label: '10:30', index: Math.floor(data.length * 0.25) },
    { label: '11:30', index: Math.floor(data.length * 0.5) },
    { label: '14:00', index: Math.floor(data.length * 0.75) },
    { label: '15:00', index: data.length - 1 }
  ];

  return (
    <div className={`absolute inset-0 ${showAxis ? '' : 'pt-24 px-6 pb-28 flex items-end pointer-events-none'}`}>
      <div className="relative w-full h-full">
        <svg 
          className="w-full h-full overflow-visible" 
          viewBox={`0 0 ${width} ${height}`} 
          preserveAspectRatio="none"
        >
          {/* 网格线和坐标轴 (仅在 showAxis 为 true 时显示) */}
          {showAxis && (
            <>
              {/* Y轴网格和标签 */}
              {yTickValues.map((val, i) => {
                const y = getY(val);
                // 简单的过滤，避免标签过于密集
                if (i % 2 !== 0 && val !== 0) return null; 
                
                return (
                  <g key={`y-grid-${i}`}>
                    <line 
                      x1={padding.left} 
                      y1={y} 
                      x2={width - padding.right} 
                      y2={y} 
                      stroke="#334155" 
                      strokeWidth="1" 
                      strokeDasharray="4 4" 
                      opacity="0.5"
                    />
                    <text 
                      x={padding.left - 10} 
                      y={y} 
                      dy="4" 
                      textAnchor="end" 
                      fill="#94a3b8" 
                      fontSize="12"
                      fontFamily="monospace"
                    >
                      {formatYAxis(val)}
                    </text>
                  </g>
                );
              })}

              {/* X轴网格和标签 */}
              {xTicks.map((tick, i) => {
                const x = getX(tick.index);
                return (
                  <g key={`x-grid-${i}`}>
                    <line 
                      x1={x} 
                      y1={padding.top} 
                      x2={x} 
                      y2={height - padding.bottom} 
                      stroke="#334155" 
                      strokeWidth="1" 
                      strokeDasharray="4 4" 
                      opacity="0.5"
                    />
                    <text 
                      x={x} 
                      y={height - 5} 
                      textAnchor="middle" 
                      fill="#94a3b8" 
                      fontSize="12"
                      fontFamily="monospace"
                    >
                      {tick.label}
                    </text>
                  </g>
                );
              })}
              
              {/* 边框 */}
              <rect 
                x={padding.left} 
                y={padding.top} 
                width={chartWidth} 
                height={chartHeight} 
                fill="none" 
                stroke="#475569" 
                strokeWidth="1" 
              />
            </>
          )}

          {/* 零轴线 (如果没显示坐标轴，或者作为强调) */}
          {!showAxis && (
            <line 
              x1={0} 
              y1={height/2} 
              x2={width} 
              y2={height/2} 
              stroke="#475569" 
              strokeWidth="0.5" 
              strokeDasharray="4 4" 
            />
          )}
          
          {/* 数据曲线 */}
          {lines.map(line => (
            <motion.path
              key={line.key}
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: line.opacity }}
              transition={{ duration: 1.5, ease: "easeInOut" }}
              d={createPath(line.key)}
              fill="none"
              stroke={line.color}
              strokeWidth={showAxis ? 2 : line.width}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
      </div>
    </div>
  );
};

export default CapitalFlowChart;
