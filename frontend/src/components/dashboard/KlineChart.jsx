import React, { useMemo, useState } from 'react';

const KlineChart = ({ data, height = 400 }) => {
  const [hoverIndex, setHoverIndex] = useState(null);

  const {
    points,
    minPrice,
    maxPrice,
    maxVol,
    ma5,
    ma10,
    ma20
  } = useMemo(() => {
    if (!data || data.length === 0) return {};

    // Calculate MAs
    const calcMA = (n) => {
      return data.map((_, i) => {
        if (i < n - 1) return null;
        const sum = data.slice(i - n + 1, i + 1).reduce((acc, cur) => acc + cur.close, 0);
        return sum / n;
      });
    };

    const ma5 = calcMA(5);
    const ma10 = calcMA(10);
    const ma20 = calcMA(20);

    // Find range
    let minP = Infinity;
    let maxP = -Infinity;
    let maxV = 0;

    data.forEach((d, i) => {
      if (d.low < minP) minP = d.low;
      if (d.high > maxP) maxP = d.high;
      if (d.volume > maxV) maxV = d.volume;
      
      if (ma5[i] && ma5[i] < minP) minP = ma5[i];
      if (ma5[i] && ma5[i] > maxP) maxP = ma5[i];
      if (ma10[i] && ma10[i] < minP) minP = ma10[i];
      if (ma10[i] && ma10[i] > maxP) maxP = ma10[i];
      if (ma20[i] && ma20[i] < minP) minP = ma20[i];
      if (ma20[i] && ma20[i] > maxP) maxP = ma20[i];
    });

    // Add padding
    const padding = (maxP - minP) * 0.05;
    minP -= padding;
    maxP += padding;

    return {
      points: data,
      minPrice: minP,
      maxPrice: maxP,
      maxVol: maxV,
      ma5,
      ma10,
      ma20
    };
  }, [data]);

  if (!data || data.length === 0) return <div className="text-slate-500 text-center py-10">暂无数据</div>;

  // Layout
  const chartHeight = height * 0.7;
  const volHeight = height * 0.2;
  const gap = height * 0.05;
  const width = data.length * 8 + 20; // Dynamic width based on data points
  const candleWidth = 5;
  const spacing = 3;

  const getX = (i) => i * (candleWidth + spacing) + 10;
  const getY = (price) => chartHeight - ((price - minPrice) / (maxPrice - minPrice)) * chartHeight;
  const getVolY = (vol) => height - (vol / maxVol) * volHeight;

  // Generate Path for MA
  const getMAPath = (maData) => {
    return maData.map((val, i) => {
      if (val === null) return null;
      const x = getX(i) + candleWidth / 2;
      const y = getY(val);
      return `${i === 0 || maData[i-1] === null ? 'M' : 'L'} ${x} ${y}`;
    }).filter(Boolean).join(' ');
  };

  const currentItem = hoverIndex !== null ? data[hoverIndex] : data[data.length - 1];

  return (
    <div className="w-full h-full flex flex-col bg-[#0b1221] text-xs select-none">
      {/* Header Info */}
      <div className="flex items-center gap-4 p-2 border-b border-slate-800 text-[10px]">
        <div className="flex gap-2">
          <span className="text-slate-400">时间: {currentItem.time}</span>
          <span className="text-slate-400">开: <span className={currentItem.open > currentItem.close ? 'text-success' : 'text-danger'}>{currentItem.open.toFixed(2)}</span></span>
          <span className="text-slate-400">高: <span className={currentItem.high > currentItem.close ? 'text-success' : 'text-danger'}>{currentItem.high.toFixed(2)}</span></span>
          <span className="text-slate-400">低: <span className={currentItem.low > currentItem.close ? 'text-success' : 'text-danger'}>{currentItem.low.toFixed(2)}</span></span>
          <span className="text-slate-400">收: <span className={currentItem.changePercent > 0 ? 'text-danger' : 'text-success'}>{currentItem.close.toFixed(2)}</span></span>
          <span className="text-slate-400">幅: <span className={currentItem.changePercent > 0 ? 'text-danger' : 'text-success'}>{currentItem.changePercent}%</span></span>
        </div>
        <div className="flex gap-2 ml-auto">
          <span className="text-white">MA5: {hoverIndex !== null && ma5[hoverIndex] ? ma5[hoverIndex].toFixed(2) : '--'}</span>
          <span className="text-yellow-400">MA10: {hoverIndex !== null && ma10[hoverIndex] ? ma10[hoverIndex].toFixed(2) : '--'}</span>
          <span className="text-purple-400">MA20: {hoverIndex !== null && ma20[hoverIndex] ? ma20[hoverIndex].toFixed(2) : '--'}</span>
        </div>
      </div>

      {/* Chart Area */}
      <div className="flex-1 relative overflow-hidden cursor-crosshair">
        <svg 
          width="100%" 
          height="100%" 
          viewBox={`0 0 ${width} ${height}`} 
          preserveAspectRatio="none"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const scaleX = width / rect.width;
            const svgX = x * scaleX;
            const idx = Math.floor((svgX - 10 + spacing/2) / (candleWidth + spacing));
            if (idx >= 0 && idx < data.length) {
              setHoverIndex(idx);
            }
          }}
          onMouseLeave={() => setHoverIndex(null)}
        >
          {/* Grid Lines (Simple) */}
          <line x1="0" y1={chartHeight} x2={width} y2={chartHeight} stroke="#334155" strokeWidth="1" />
          <line x1="0" y1={height - volHeight} x2={width} y2={height - volHeight} stroke="#334155" strokeWidth="1" />

          {/* Candles */}
          {points.map((d, i) => {
            const x = getX(i);
            const yOpen = getY(d.open);
            const yClose = getY(d.close);
            const yHigh = getY(d.high);
            const yLow = getY(d.low);
            const isUp = d.close > d.open; // Red
            const color = isUp ? '#ef4444' : '#22c55e'; // Red for up, Green for down (CN style)

            return (
              <g key={i}>
                {/* Wick */}
                <line x1={x + candleWidth / 2} y1={yHigh} x2={x + candleWidth / 2} y2={yLow} stroke={color} strokeWidth="1" />
                {/* Body */}
                <rect 
                  x={x} 
                  y={Math.min(yOpen, yClose)} 
                  width={candleWidth} 
                  height={Math.max(1, Math.abs(yOpen - yClose))} 
                  fill={isUp ? '#0b1221' : color} // Hollow for up? Or Solid? Usually solid in web charts or hollow red. Let's do solid.
                  // Actually CN style: Up is Red (often hollow or solid), Down is Green (solid). Let's stick to solid for simplicity.
                  stroke={color}
                  strokeWidth="1"
                  fillOpacity={isUp ? 0 : 1} // Hollow Red, Solid Green
                />
                
                {/* Volume */}
                <rect
                  x={x}
                  y={getVolY(d.volume)}
                  width={candleWidth}
                  height={height - getVolY(d.volume)}
                  fill={color}
                />
              </g>
            );
          })}

          {/* MAs */}
          <path d={getMAPath(ma5)} fill="none" stroke="#ffffff" strokeWidth="1" />
          <path d={getMAPath(ma10)} fill="none" stroke="#facc15" strokeWidth="1" />
          <path d={getMAPath(ma20)} fill="none" stroke="#c084fc" strokeWidth="1" />

          {/* Crosshair */}
          {hoverIndex !== null && (
            <g>
              <line 
                x1={getX(hoverIndex) + candleWidth/2} 
                y1={0} 
                x2={getX(hoverIndex) + candleWidth/2} 
                y2={height} 
                stroke="#64748b" 
                strokeDasharray="4 4" 
              />
              <line 
                x1={0} 
                y1={getY(data[hoverIndex].close)} 
                x2={width} 
                y2={getY(data[hoverIndex].close)} 
                stroke="#64748b" 
                strokeDasharray="4 4" 
              />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};

export default KlineChart;
