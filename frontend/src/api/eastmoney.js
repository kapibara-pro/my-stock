import { requestJsonp } from './jsonp';

const UT = 'bd1d9ddb04089700cf9c27f6f7426281';
const WBP2U = '|0|0|0|web';

function buildClistUrl(host, params) {
  const u = new URL(`https://${host}/api/qt/clist/get`);
  Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, String(v)));
  return u.toString();
}

async function fetchDiffList({ host, fs, timeoutMs = 8000 }) {
  const url = buildClistUrl(host, {
    pn: 1,
    pz: 200,
    po: 1,
    np: 1,
    ut: UT,
    fltt: 2,
    invt: 2,
    dect: 1,
    wbp2u: WBP2U,
    fid: 'f3',
    fs,
    fields: 'f2,f3,f4,f12,f14',
  });

  const json = await requestJsonp(url, { callbackParam: 'cb', timeoutMs });
  const diff = json?.data?.diff;
  return Array.isArray(diff) ? diff : [];
}

function buildQuoteMaps(diffLists) {
  const byCode = new Map();
  const byName = new Map();

  for (const diff of diffLists) {
    const code = String(diff?.f12 ?? '').trim();
    const name = String(diff?.f14 ?? '').trim();
    if (!code && !name) continue;

    // 用中文 key，直接复用 Dashboard 的 extractIndexMetrics
    const quote = {
      最新: diff?.f2,
      涨跌幅: diff?.f3,
      涨跌: diff?.f4,
      代码: code,
      名称: name,
    };

    if (code) byCode.set(code, quote);
    if (name) byName.set(name, quote);
  }

  return { byCode, byName };
}

function normSym(sym) {
  return String(sym ?? '').trim().toUpperCase();
}

function stripPrefix(sym) {
  const s = normSym(sym);
  return s.replace(/^SH/, '').replace(/^SZ/, '').replace(/^BJ/, '');
}

export async function getIndicesRealtimeEastmoney() {
  // 与后端一致的指数集合（方便前端渲染与扩展）
  const indices = [
    { name: '上证指数', symbols: ['SH000001'] },
    { name: '深圳指数', symbols: ['SZ399001'] },
    { name: '创业板指数', symbols: ['SZ399006'] },
    { name: '科创50', symbols: ['SH000688'] },
    { name: '上证50', symbols: ['SH000016'] },
    { name: '沪深300', symbols: ['SH000300', 'SZ399300'] },
    { name: '中证500', symbols: ['SH000905', 'SZ399905'] },
    { name: '中证1000', symbols: ['SH000852'] },
    { name: '中证2000', symbols: ['SH932000', 'CSI932000', '932000'] },
    { name: '北证50', symbols: ['BJ899050'] },
    { name: '恒生指数', symbols: ['HSI', 'HKHSI'] },
    { name: '恒生科技指数', symbols: ['HSTECH', 'HKHSTECH'] },
  ];

  // 沪深重要指数 + 港股指数（两路合并）
  const [hsDiff, hkDiff] = await Promise.all([
    fetchDiffList({ host: '33.push2.eastmoney.com', fs: 'b:MK0010', timeoutMs: 8000 }),
    fetchDiffList({ host: '15.push2.eastmoney.com', fs: 'm:124,m:125,m:305', timeoutMs: 8000 }),
  ]);

  const { byCode, byName } = buildQuoteMaps([...hsDiff, ...hkDiff]);

  const data = indices.map((idx) => {
    const symbols = idx.symbols.map(normSym);
    let quote = null;
    let usedSymbol = null;

    for (const sym of symbols) {
      // 1) A 股/BJ：去掉 SH/SZ/BJ 前缀，用纯数字 code 匹配
      const code = stripPrefix(sym);
      if (code && byCode.has(code)) {
        quote = byCode.get(code);
        usedSymbol = `${sym}#em`;
        break;
      }
      // 2) 海外指数（如 HSI/HSTECH）：直接按 code 匹配
      if (byCode.has(sym)) {
        quote = byCode.get(sym);
        usedSymbol = `${sym}#em`;
        break;
      }
    }

    // 3) 名称兜底
    if (!quote && byName.has(idx.name)) {
      quote = byName.get(idx.name);
      usedSymbol = `${symbols[0]}#em`;
    }

    if (quote) {
      return {
        name: idx.name,
        symbol: idx.symbols[0],
        used_symbol: usedSymbol,
        status: 'ok',
        message: '',
        quote,
      };
    }

    return {
      name: idx.name,
      symbol: idx.symbols[0],
      used_symbol: null,
      status: 'error',
      message: 'eastmoney quote not found',
      quote: {},
    };
  });

  const okCount = data.filter((x) => x.status === 'ok').length;
  return {
    status: 'ok',
    source: 'eastmoney',
    ok_count: okCount,
    count: data.length,
    data,
  };
}

// 导出别名以匹配 useMarketData.js 的引用
export const getIndicesRealtime = getIndicesRealtimeEastmoney;

// 获取大盘流动性数据（成交额 + 资金流向）
export async function getMarketLiquidity() {
  // 1. 获取上证指数(1.000001)和深证成指(0.399001)的快照数据
  const codes = ['1.000001', '0.399001'];
  
  // 请求所有流入、流出、净流入字段
  const fields = [
    'f48', // 成交额
    'f135', 'f136', 'f137', // 主力
    'f138', 'f139', 'f140', // 超大
    'f141', 'f142', 'f143', // 大单
    'f144', 'f145', 'f146', // 中单
    'f147', 'f148', 'f149'  // 小单
  ].join(',');

  const promises = codes.map(secid => {
    const url = `https://push2.eastmoney.com/api/qt/stock/get?secid=${secid}&fields=${fields}&ut=${UT}`;
    return requestJsonp(url, { callbackParam: 'cb' });
  });

  const [shData, szData] = await Promise.all(promises);

  const parseData = (json) => {
    const d = json?.data;
    if (!d) return null;
    return {
      turnover: d.f48 || 0,
      main: { in: d.f135 || 0, out: d.f136 || 0, net: d.f137 || 0 },
      super: { in: d.f138 || 0, out: d.f139 || 0, net: d.f140 || 0 },
      large: { in: d.f141 || 0, out: d.f142 || 0, net: d.f143 || 0 },
      medium: { in: d.f144 || 0, out: d.f145 || 0, net: d.f146 || 0 },
      small: { in: d.f147 || 0, out: d.f148 || 0, net: d.f149 || 0 },
    };
  };

  const sh = parseData(shData) || { 
    turnover: 0, 
    main: { in: 0, out: 0, net: 0 },
    super: { in: 0, out: 0, net: 0 },
    large: { in: 0, out: 0, net: 0 },
    medium: { in: 0, out: 0, net: 0 },
    small: { in: 0, out: 0, net: 0 }
  };
  
  const sz = parseData(szData) || { 
    turnover: 0, 
    main: { in: 0, out: 0, net: 0 },
    super: { in: 0, out: 0, net: 0 },
    large: { in: 0, out: 0, net: 0 },
    medium: { in: 0, out: 0, net: 0 },
    small: { in: 0, out: 0, net: 0 }
  };

  // 合并数据 (上证 + 深证)
  const sum = (a, b) => ({
    in: a.in + b.in,
    out: a.out + b.out,
    net: a.net + b.net
  });

  return {
    shTurnover: sh.turnover,
    szTurnover: sz.turnover,
    flows: {
      main: sum(sh.main, sz.main),
      super: sum(sh.super, sz.super),
      large: sum(sh.large, sz.large),
      medium: sum(sh.medium, sz.medium),
      small: sum(sh.small, sz.small),
    }
  };
}

// 获取大盘资金流向分时趋势
export async function getCapitalFlowTrend() {
  const url = `https://push2.eastmoney.com/api/qt/stock/fflow/kline/get?lmt=0&klt=1&fields1=f1,f2,f3,f7&fields2=f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61,f62,f63,f64,f65&secid=1.000001&secid2=0.399001&ut=${UT}`;
  
  const json = await requestJsonp(url, { callbackParam: 'cb' });
  
  if (!json?.data?.klines) {
    return [];
  }

  return json.data.klines.map(line => {
    const parts = line.split(',');
    return {
      time: parts[0].split(' ')[1], // 只取时间 HH:mm
      main: parseFloat(parts[1]),
      small: parseFloat(parts[2]),
      medium: parseFloat(parts[3]),
      large: parseFloat(parts[4]),
      super: parseFloat(parts[5]),
    };
  });
}

// 获取热点板块（概念）资金流向排行 Top 10
export async function getHotSectors() {
  // fs=m:90 t:3 f:!50 表示概念板块
  // fid=f62 表示按主力净流入排序
  const url = buildClistUrl('push2.eastmoney.com', {
    pn: 1,
    pz: 10,
    po: 1,
    np: 1,
    ut: UT,
    fltt: 2,
    invt: 2,
    fid: 'f62',
    fs: 'm:90 t:3 f:!50',
    fields: 'f12,f14,f2,f3,f62',
  });

  const json = await requestJsonp(url, { callbackParam: 'cb' });
  const diff = json?.data?.diff;
  
  if (!Array.isArray(diff)) return [];

  return diff.map(item => ({
    code: item.f12,
    name: item.f14,
    price: item.f2,
    changePercent: item.f3,
    netInflow: item.f62
  }));
}

// 获取全板块轮动排行 Top 50
export async function getSectorRotationRank() {
  // fs=m:90 t:3 f:!50 表示概念板块
  // fid=f62 表示按主力净流入排序
  // fields: f12(代码), f14(名称), f2(最新价), f3(涨跌幅), f62(主力净流入), f184(主力净占比)
  // f66(超大单净), f69(超大单占比), f72(大单净), f75(大单占比)
  // f78(中单净), f81(中单占比), f84(小单净), f87(小单占比)
  // f204(领涨股名称), f205(领涨股代码)
  const url = buildClistUrl('push2.eastmoney.com', {
    pn: 1,
    pz: 50,
    po: 1,
    np: 1,
    ut: UT,
    fltt: 2,
    invt: 2,
    fid: 'f62',
    fs: 'm:90 t:3 f:!50',
    fields: 'f12,f14,f2,f3,f62,f184,f66,f69,f72,f75,f78,f81,f84,f87,f204,f205',
  });

  const json = await requestJsonp(url, { callbackParam: 'cb' });
  const diff = json?.data?.diff;
  
  if (!Array.isArray(diff)) return [];

  return diff.map(item => ({
    code: item.f12,
    name: item.f14,
    price: item.f2,
    changePercent: item.f3,
    mainNet: item.f62,
    mainRatio: item.f184,
    superNet: item.f66,
    superRatio: item.f69,
    largeNet: item.f72,
    largeRatio: item.f75,
    mediumNet: item.f78,
    mediumRatio: item.f81,
    smallNet: item.f84,
    smallRatio: item.f87,
    topStockName: item.f204,
    topStockCode: item.f205
  }));
}

// 获取指数日 K 线数据
export async function getIndexKline(symbol) {
  // 解析 symbol 转 secid
  // SH000001 -> 1.000001
  // SZ399001 -> 0.399001
  // SH932000 -> 2.932000 (中证系列跨市场指数通常在 market 2)
  let secid = '';
  
  const code = symbol.match(/\d{6}/)?.[0];
  
  if (code && code.startsWith('93')) {
    // 中证系列指数 (如 932000 中证2000, 930050 中证A50)
    secid = `2.${code}`;
  } else if (symbol.startsWith('SH')) {
    secid = `1.${symbol.substring(2)}`;
  } else if (symbol.startsWith('SZ')) {
    secid = `0.${symbol.substring(2)}`;
  } else {
    // 默认尝试直接用
    secid = symbol;
  }

  // klt=101 (日K), lmt=120 (最近120天)
  // fields1=f1,f2,f3,f4,f5,f6
  // fields2=f51(日期),f52(开),f53(收),f54(高),f55(低),f56(量),f57(额),f58(振幅),f59(涨跌幅),f60(涨跌额),f61(换手)
  const url = `https://push2his.eastmoney.com/api/qt/stock/kline/get?secid=${secid}&fields1=f1,f2,f3,f4,f5,f6&fields2=f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61&klt=101&fqt=1&end=20500101&lmt=120&ut=${UT}`;

  const json = await requestJsonp(url, { callbackParam: 'cb' });
  
  if (!json?.data?.klines) {
    return [];
  }

  // 解析数据
  return json.data.klines.map(line => {
    const parts = line.split(',');
    return {
      time: parts[0],
      open: parseFloat(parts[1]),
      close: parseFloat(parts[2]),
      high: parseFloat(parts[3]),
      low: parseFloat(parts[4]),
      volume: parseFloat(parts[5]),
      turnover: parseFloat(parts[6]),
      changePercent: parseFloat(parts[8]),
      changeAmount: parseFloat(parts[9]),
    };
  });
}

// 获取市场情绪（上涨下跌家数）
export async function getMarketSentiment() {
  // 1.000001 (上证指数), 0.399001 (深证成指)
  // f113: 涨家数, f114: 跌家数, f115: 平家数
  const codes = ['1.000001', '0.399001'];
  const fields = 'f113,f114,f115';

  const promises = codes.map(secid => {
    const url = `https://push2.eastmoney.com/api/qt/stock/get?secid=${secid}&fields=${fields}&ut=${UT}`;
    return requestJsonp(url, { callbackParam: 'cb' });
  });

  const [shData, szData] = await Promise.all(promises);

  const parseData = (json) => {
    const d = json?.data;
    if (!d) return { up: 0, down: 0, flat: 0 };
    return {
      up: d.f113 || 0,
      down: d.f114 || 0,
      flat: d.f115 || 0
    };
  };

  const sh = parseData(shData);
  const sz = parseData(szData);

  return {
    sh,
    sz,
    total: {
      up: sh.up + sz.up,
      down: sh.down + sz.down,
      flat: sh.flat + sz.flat
    }
  };
}
