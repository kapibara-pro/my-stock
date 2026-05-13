import React from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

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

const formatRatio = (num) => {
  if (!num && num !== 0) return '--';
  return num.toFixed(2) + '%';
};

const ColorText = ({ value, suffix = '', isRatio = false }) => {
  if (value === undefined || value === null) return <span>--</span>;
  const num = parseFloat(value);
  const colorClass = num > 0 ? 'text-success' : num < 0 ? 'text-danger' : 'text-slate-400';
  const text = isRatio ? formatRatio(num) : formatAmount(num);
  return <span className={`${colorClass} font-mono`}>{text}</span>;
};

const SectorRotationTable = ({ data }) => {
  if (!data || data.length === 0) {
    return <div className="text-center py-10 text-slate-500">加载中...</div>;
  }

  return (
    <div className="overflow-auto h-full custom-scrollbar">
      <table className="w-full text-left border-collapse">
        <thead className="bg-slate-800/80 sticky top-0 z-10 backdrop-blur-sm">
          <tr>
            <th className="p-3 text-xs font-bold text-slate-400 whitespace-nowrap">序号</th>
            <th className="p-3 text-xs font-bold text-slate-400 whitespace-nowrap">名称</th>
            <th className="p-3 text-xs font-bold text-slate-400 whitespace-nowrap">今日涨跌幅</th>
            <th className="p-3 text-xs font-bold text-slate-400 whitespace-nowrap text-center" colSpan="2">今日主力净流入</th>
            <th className="p-3 text-xs font-bold text-slate-400 whitespace-nowrap text-center" colSpan="2">今日超大单净流入</th>
            <th className="p-3 text-xs font-bold text-slate-400 whitespace-nowrap text-center" colSpan="2">今日大单净流入</th>
            <th className="p-3 text-xs font-bold text-slate-400 whitespace-nowrap text-center" colSpan="2">今日中单净流入</th>
            <th className="p-3 text-xs font-bold text-slate-400 whitespace-nowrap text-center" colSpan="2">今日小单净流入</th>
            <th className="p-3 text-xs font-bold text-slate-400 whitespace-nowrap">今日主力净流入最大股</th>
          </tr>
          <tr className="text-[10px] text-slate-500 border-b border-slate-700">
            <th className="p-1"></th>
            <th className="p-1"></th>
            <th className="p-1"></th>
            <th className="p-1 text-center">净额</th>
            <th className="p-1 text-center">净占比</th>
            <th className="p-1 text-center">净额</th>
            <th className="p-1 text-center">净占比</th>
            <th className="p-1 text-center">净额</th>
            <th className="p-1 text-center">净占比</th>
            <th className="p-1 text-center">净额</th>
            <th className="p-1 text-center">净占比</th>
            <th className="p-1 text-center">净额</th>
            <th className="p-1 text-center">净占比</th>
            <th className="p-1"></th>
          </tr>
        </thead>
        <tbody className="text-xs divide-y divide-slate-800/50">
          {data.map((item, index) => (
            <tr key={item.code} className="hover:bg-slate-800/30 transition-colors">
              <td className="p-3 text-slate-500 font-mono">{index + 1}</td>
              <td className="p-3 font-bold text-white hover:text-primary cursor-pointer">{item.name}</td>
              <td className="p-3">
                <ColorText value={item.changePercent} isRatio={true} />
              </td>
              <td className="p-3 text-right bg-slate-800/20"><ColorText value={item.mainNet} /></td>
              <td className="p-3 text-right bg-slate-800/20"><ColorText value={item.mainRatio} isRatio={true} /></td>
              
              <td className="p-3 text-right"><ColorText value={item.superNet} /></td>
              <td className="p-3 text-right"><ColorText value={item.superRatio} isRatio={true} /></td>
              
              <td className="p-3 text-right"><ColorText value={item.largeNet} /></td>
              <td className="p-3 text-right"><ColorText value={item.largeRatio} isRatio={true} /></td>
              
              <td className="p-3 text-right"><ColorText value={item.mediumNet} /></td>
              <td className="p-3 text-right"><ColorText value={item.mediumRatio} isRatio={true} /></td>
              
              <td className="p-3 text-right"><ColorText value={item.smallNet} /></td>
              <td className="p-3 text-right"><ColorText value={item.smallRatio} isRatio={true} /></td>
              
              <td className="p-3 text-primary hover:underline cursor-pointer">{item.topStockName}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default SectorRotationTable;
