import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, Sparkles, Clock, Copy, BookOpen, X, Trash2, Loader2, CheckCircle, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { clsx } from 'clsx';
import { fetchStrategies, searchStocks, runAnalysis, streamAnalysis, fetchHistory, fetchHistoryDetail, deleteHistory } from '../api/analysis';

// A-share signal color map
const SIGNAL_COLORS = {
  '强势': 'bg-success/15 text-success border-success/30',
  '超卖反弹机会': 'bg-success/15 text-success border-success/30',
  '建议加仓': 'bg-success/15 text-success border-success/30',
  '强烈买入信号': 'bg-success/15 text-success border-success/30',
  '强烈推荐': 'bg-success/15 text-success border-success/30',
  '弱势': 'bg-danger/15 text-danger border-danger/30',
  '建议止损': 'bg-danger/15 text-danger border-danger/30',
  '高风险警告': 'bg-danger/15 text-danger border-danger/30',
  '建议回避': 'bg-danger/15 text-danger border-danger/30',
  '规避': 'bg-danger/15 text-danger border-danger/30',
};
const signalColor = (s) => SIGNAL_COLORS[s] ?? 'bg-neutral/15 text-neutral border-neutral/30';

// Minimal inline markdown renderer
function inlineFormat(text) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return parts.map((p, i) =>
    i % 2 === 1 ? <strong key={i} className="text-slate-100 font-semibold">{p}</strong> : p
  );
}

function renderMarkdown(text) {
  return text.split('\n').map((line, i) => {
    if (line.startsWith('## ')) return <h2 key={i} className="text-base font-semibold text-slate-100 mt-5 mb-2 border-b border-border pb-1">{line.slice(3)}</h2>;
    if (line.startsWith('# ')) return <h1 key={i} className="text-lg font-bold text-slate-100 mt-4 mb-2">{line.slice(2)}</h1>;
    if (line.startsWith('### ')) return <h3 key={i} className="text-sm font-semibold text-slate-200 mt-3 mb-1">{line.slice(4)}</h3>;
    if (line.startsWith('> ')) return <blockquote key={i} className="border-l-2 border-primary/40 pl-3 text-slate-400 text-xs italic my-1">{line.slice(2)}</blockquote>;
    if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="text-slate-300 text-sm ml-5 list-disc">{inlineFormat(line.slice(2))}</li>;
    if (line.trim() === '') return <div key={i} className="h-1.5" />;
    return <p key={i} className="text-slate-300 text-sm leading-relaxed">{inlineFormat(line)}</p>;
  });
}

function StrategyCard({ strategy, selected, onClick }) {
  return (
    <button onClick={onClick} className={clsx(
      'flex-shrink-0 w-44 text-left p-3 rounded-floating border transition-all duration-150',
      selected ? 'border-primary bg-primary/10 shadow-ai' : 'border-border bg-surface hover:border-slate-500 hover:bg-slate-800',
    )}>
      <div className={clsx('text-xs font-bold mb-1', selected ? 'text-primary' : 'text-slate-300')}>
        {strategy.code} · {strategy.name_zh}
      </div>
      <div className="text-[11px] text-slate-400 leading-snug mb-2">{strategy.desc}</div>
      <div className="text-[10px] text-slate-500 flex items-center gap-1">
        <Clock size={10} /> 约 {strategy.est_duration_sec}s
      </div>
    </button>
  );
}

function SignalBadge({ signal }) {
  if (!signal) return null;
  return <span className={clsx('inline-block px-2 py-0.5 rounded border text-xs font-semibold', signalColor(signal))}>{signal}</span>;
}

function HistoryItem({ item, onLoad, onDelete }) {
  return (
    <div className="group flex items-start gap-2 p-2.5 rounded-default border border-border hover:border-slate-600 hover:bg-slate-800/50 transition-all cursor-pointer" onClick={() => onLoad(item.id)}>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          <span className="text-xs font-mono text-slate-300 font-semibold">{item.symbol}</span>
          <span className="text-[10px] text-slate-500">{item.name}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-slate-500">{item.strategy_code}</span>
          <SignalBadge signal={item.signal_label} />
        </div>
        <div className="text-[10px] text-slate-600 mt-0.5">{item.created_at?.slice(0,16).replace('T',' ')}</div>
      </div>
      <button onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
        className="opacity-0 group-hover:opacity-100 text-slate-600 hover:text-danger transition-all p-0.5">
        <Trash2 size={12} />
      </button>
    </div>
  );
}

export default function Analysis() {
  const [strategies, setStrategies] = useState([]);
  const [selectedStrategy, setSelectedStrategy] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedStock, setSelectedStock] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [params, setParams] = useState({});
  const [extraContext, setExtraContext] = useState('');
  const [showParams, setShowParams] = useState(false);
  const [status, setStatus] = useState('idle'); // idle|running|done|error
  const [reportText, setReportText] = useState('');
  const [signal, setSignal] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyItems, setHistoryItems] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [isHistoryView, setIsHistoryView] = useState(false);
  const [copied, setCopied] = useState(false);
  const cleanupRef = useRef(null);
  const searchTimer = useRef(null);
  const reportEndRef = useRef(null);

  useEffect(() => {
    fetchStrategies().then(r => {
      if (r?.data?.length) { setStrategies(r.data); setSelectedStrategy(r.data[0]); }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) { setSearchResults([]); return; }
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(async () => {
      try { const r = await searchStocks(searchQuery); setSearchResults(r?.data ?? []); setShowDropdown(true); }
      catch { setSearchResults([]); }
    }, 250);
    return () => clearTimeout(searchTimer.current);
  }, [searchQuery]);

  useEffect(() => {
    if (!selectedStrategy) return;
    const d = {};
    for (const p of selectedStrategy.optional_params ?? []) d[p.key] = p.default;
    setParams(d); setShowParams(false);
  }, [selectedStrategy]);

  // Auto-scroll report area while streaming
  useEffect(() => {
    if (status === 'running') reportEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [reportText, status]);

  const handleSelectStock = (s) => {
    setSelectedStock(s); setSearchQuery(`${s.symbol} ${s.name}`);
    setShowDropdown(false); setSearchResults([]);
  };

  const handleRun = async () => {
    if (!selectedStock || !selectedStrategy || status === 'running') return;
    cleanupRef.current?.();
    setStatus('running'); setReportText(''); setSignal(''); setErrorMsg(''); setIsHistoryView(false);
    try {
      const r = await runAnalysis({ symbol: selectedStock.symbol, strategy: selectedStrategy.code, params, extraContext });
      if (r.status !== 'ok') throw new Error(r.message ?? 'Run failed');
      cleanupRef.current = streamAnalysis(r.task_id, {
        onChunk: (c) => setReportText(prev => prev + c),
        onDone: ({ signal: sig }) => { setSignal(sig); setStatus('done'); },
        onError: (msg) => { setErrorMsg(msg); setStatus('error'); },
      });
    } catch (e) { setErrorMsg(e.message ?? 'Error'); setStatus('error'); }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(reportText).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  };

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try { const r = await fetchHistory(); setHistoryItems(r?.data ?? []); } catch {} finally { setHistoryLoading(false); }
  }, []);

  const handleToggleHistory = () => {
    if (!historyOpen) loadHistory();
    setHistoryOpen(v => !v);
  };

  const handleLoadHistory = async (id) => {
    try {
      const r = await fetchHistoryDetail(id);
      if (r?.data) {
        const d = r.data;
        setReportText(d.output_content); setSignal(d.signal_label);
        setStatus('done'); setIsHistoryView(true); setHistoryOpen(false);
        const strat = strategies.find(s => s.code === d.strategy_code);
        if (strat) setSelectedStrategy(strat);
        setSelectedStock({ symbol: d.symbol, name: d.name });
        setSearchQuery(`${d.symbol} ${d.name}`);
      }
    } catch {}
  };

  const handleDeleteHistory = async (id) => {
    try { await deleteHistory(id); setHistoryItems(p => p.filter(i => i.id !== id)); } catch {}
  };

  const canRun = !!selectedStock && !!selectedStrategy && status !== 'running';

  return (
    <div className="flex h-full relative overflow-hidden">
      {/* Main column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden"      >
        {/* Input zone */}
        <div className="flex-shrink-0 p-5 border-b border-border bg-surface/20 space-y-4">
          <div className="flex gap-3 items-start flex-wrap">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <div className="flex items-center gap-2 bg-surface border border-border rounded-default px-3 py-2 focus-within:border-primary/60 transition-colors">
                <Search size={14} className="text-slate-500 flex-shrink-0" />
                <input value={searchQuery}
                  onChange={e => { setSearchQuery(e.target.value); setSelectedStock(null); }}
                  onFocus={() => searchResults.length > 0 && setShowDropdown(true)}
                  placeholder="搜索代码或名称..."
                  className="flex-1 bg-transparent text-sm text-slate-200 placeholder:text-slate-500 outline-none" />
                {searchQuery && <button onClick={() => { setSearchQuery(''); setSelectedStock(null); setSearchResults([]); }} className="text-slate-500 hover:text-slate-300"><X size={13} /></button>}
              </div>
              {showDropdown && searchResults.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-slate-900 border border-border rounded-default shadow-float z-50 max-h-56 overflow-y-auto">
                  {searchResults.map(s => (
                    <button key={s.symbol} onClick={() => handleSelectStock(s)}
                      className="w-full text-left px-3 py-2 hover:bg-slate-800 flex items-center gap-3 transition-colors">
                      <span className="font-mono text-xs text-primary">{s.symbol}</span>
                      <span className="text-sm text-slate-300">{s.name}</span>
                      <span className="text-[10px] text-slate-500 ml-auto">{s.market}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button onClick={handleRun} disabled={!canRun}
              className={clsx('flex items-center gap-2 px-4 py-2 rounded-default text-sm font-semibold transition-all',
                canRun ? 'bg-primary hover:bg-primary/80 text-white shadow-ai' : 'bg-surface text-slate-500 cursor-not-allowed')}>
              {status === 'running' ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
              {status === 'running' ? '分析中...' : '开始分析'}
            </button>

            <button onClick={handleToggleHistory}
              className={clsx('flex items-center gap-1.5 px-3 py-2 rounded-default text-xs border transition-colors',
                historyOpen ? 'border-primary/50 text-primary bg-primary/10' : 'border-border text-slate-400 hover:border-slate-500')}>
              <BookOpen size={13} />历史记录
            </button>
          </div>

          {/* Strategy cards */}
          <div className="flex gap-3 overflow-x-auto pb-1 custom-scrollbar">
            {strategies.map(s => (
              <StrategyCard key={s.code} strategy={s}
                selected={selectedStrategy?.code === s.code}
                onClick={() => setSelectedStrategy(s)} />
            ))}
          </div>

          {/* Optional params */}
          {selectedStrategy?.optional_params?.length > 0 && (
            <div>
              <button onClick={() => setShowParams(v => !v)}
                className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors">
                {showParams ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                可选参数
              </button>
              {showParams && (
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {selectedStrategy.optional_params.map(p => (
                    <div key={p.key}>
                      <label className="block text-[11px] text-slate-400 mb-1">{p.label}</label>
                      {p.type === 'select' && (
                        <select value={params[p.key] ?? p.default}
                          onChange={e => setParams(prev => ({ ...prev, [p.key]: e.target.value }))}
                          className="w-full bg-surface border border-border rounded-default px-2 py-1.5 text-xs text-slate-200 outline-none focus:border-primary/50">
                          {p.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                      )}
                      {p.type === 'toggle' && (
                        <button onClick={() => setParams(prev => ({ ...prev, [p.key]: !prev[p.key] }))}
                          className={clsx('px-3 py-1 rounded-default text-xs border transition-colors',
                            params[p.key] ? 'bg-primary/20 border-primary/40 text-primary' : 'bg-surface border-border text-slate-400')}>
                          {params[p.key] ? '已开启' : '已关闭'}
                        </button>
                      )}
                      {p.type === 'text' && (
                        <input value={params[p.key] ?? ''}
                          onChange={e => setParams(prev => ({ ...prev, [p.key]: e.target.value }))}
                          placeholder={p.label}
                          className="w-full bg-surface border border-border rounded-default px-2 py-1.5 text-xs text-slate-200 outline-none focus:border-primary/50" />
                      )}
                      {p.type === 'textarea' && (
                        <textarea value={extraContext}
                          onChange={e => setExtraContext(e.target.value)}
                          placeholder="粘贴研报/财报内容..."
                          rows={3}
                          className="w-full bg-surface border border-border rounded-default px-2 py-1.5 text-xs text-slate-200 outline-none focus:border-primary/50 resize-none col-span-2" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Report zone */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {status === 'idle' && (
            <div className="h-full flex flex-col items-center justify-center text-slate-600 gap-3">
              <Sparkles size={40} strokeWidth={1} />
              <p className="text-sm">选择股票与分析策略，点击「开始分析」</p>
            </div>
          )}

          {status === 'error' && (
            <div className="m-6 p-4 rounded-floating border border-danger/30 bg-danger/5">
              <div className="flex items-center gap-2 text-danger text-sm font-semibold mb-1">
                <AlertCircle size={16} />分析失败
              </div>
              <p className="text-xs text-slate-400">{errorMsg}</p>
              <button onClick={handleRun} className="mt-3 px-3 py-1.5 bg-primary/20 hover:bg-primary/30 text-primary text-xs rounded-default transition-colors">
                重试
              </button>
            </div>
          )}

          {(status === 'running' || status === 'done') && reportText && (
            <div className="p-5">
              {/* Report meta */}
              <div className="flex items-center gap-3 mb-4 pb-3 border-b border-border">
                {isHistoryView && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-700 text-slate-400 border border-slate-600">历史记录</span>
                )}
                {selectedStock && (
                  <span className="font-mono text-sm font-bold text-slate-200">{selectedStock.symbol} {selectedStock.name}</span>
                )}
                {selectedStrategy && (
                  <span className="text-xs text-slate-500">{selectedStrategy.name_zh}</span>
                )}
                {status === 'running' && (
                  <span className="flex items-center gap-1 text-xs text-primary">
                    <Loader2 size={11} className="animate-spin" />生成中...
                  </span>
                )}
                {signal && <SignalBadge signal={signal} />}
              </div>

              {/* Rendered report */}
              <div className="space-y-0.5">
                {renderMarkdown(reportText)}
              </div>
              <div ref={reportEndRef} />
            </div>
          )}
        </div>

        {/* Action bar */}
        {(status === 'done') && reportText && (
          <div className="flex-shrink-0 border-t border-border px-5 py-3 flex items-center gap-3 bg-surface/20">
            <button onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-default text-xs border border-border text-slate-400 hover:border-slate-500 hover:text-slate-200 transition-colors">
              {copied ? <CheckCircle size={13} className="text-success" /> : <Copy size={13} />}
              {copied ? '已复制' : '复制 Markdown'}
            </button>
            <button onClick={handleRun}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-default text-xs border border-primary/40 text-primary hover:bg-primary/10 transition-colors">
              <Sparkles size={13} />重新分析
            </button>
            <span className="text-[10px] text-slate-600 ml-auto">
              {signal && `信号：${signal}`}
            </span>
          </div>
        )}
      </div>

      {/* History drawer */}
      {historyOpen && (
        <div className="w-72 flex-shrink-0 border-l border-border bg-surface/30 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <span className="text-xs font-semibold text-slate-300">历史分析记录</span>
            <button onClick={() => setHistoryOpen(false)} className="text-slate-500 hover:text-slate-300"><X size={14} /></button>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2">
            {historyLoading && (
              <div className="flex items-center justify-center py-8 text-slate-500 text-xs gap-2">
                <Loader2 size={14} className="animate-spin" />加载中...
              </div>
            )}
            {!historyLoading && historyItems.length === 0 && (
              <div className="text-center py-8 text-slate-600 text-xs">暂无历史记录</div>
            )}
            {historyItems.map(item => (
              <HistoryItem key={item.id} item={item} onLoad={handleLoadHistory} onDelete={handleDeleteHistory} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
