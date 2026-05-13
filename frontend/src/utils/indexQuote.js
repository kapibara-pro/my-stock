export function pickFirstValue(obj, keys) {
  if (!obj) return undefined;
  for (const k of keys) {
    const v = obj[k];
    if (v !== undefined && v !== null && String(v).trim() !== '') return v;
  }
  return undefined;
}

export function toNumberLoose(v) {
  if (v === undefined || v === null) return null;
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const s = String(v)
    .replace(/,/g, '')
    .replace(/%/g, '')
    .replace(/\s+/g, '')
    .trim();
  if (!s || s === '--' || s === '—') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function fmtIndexNumber(n) {
  if (n === null || n === undefined) return '--';
  return n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function fmtChange(n) {
  if (n === null || n === undefined) return '--';
  // 变化值通常保留 2 位即可
  const abs = Math.abs(n);
  const digits = abs >= 100 ? 2 : 2;
  return n.toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function fmtPercent(n) {
  if (n === null || n === undefined) return '--';
  return n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function extractIndexMetrics(quote) {
  // AkShare/XQ 的字段可能是中文键，这里做宽松兼容
  const priceRaw = pickFirstValue(quote, ['最新', '现价', '最新价', '当前价', 'price', 'last']);
  const changeRaw = pickFirstValue(quote, ['涨跌', '涨跌额', '涨跌(元)', 'change', 'chg']);
  const percentRaw = pickFirstValue(quote, ['涨跌幅', '涨跌幅(%)', '涨跌幅%', 'percent', 'pct', 'chg_pct']);

  const price = toNumberLoose(priceRaw);
  const change = toNumberLoose(changeRaw);
  const percent = toNumberLoose(percentRaw);

  // 有些接口只给了其中一个，尽量推导 isPositive
  const isPositive = (percent !== null ? percent >= 0 : null) ?? (change !== null ? change >= 0 : true);

  return {
    value: fmtIndexNumber(price),
    change: fmtChange(change),
    percent: fmtPercent(percent),
    isPositive,
  };
}

