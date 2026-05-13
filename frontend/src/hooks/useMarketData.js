import { useQuery } from '@tanstack/react-query';
import { getIndicesRealtime, getMarketLiquidity, getCapitalFlowTrend, getHotSectors, getSectorRotationRank, getMarketSentiment, getIndexKline } from '../api/eastmoney'; // 直接引用 eastmoney 以使用新函数
import { extractIndexMetrics } from '../utils/indexQuote';

export const useIndicesData = () => {
  return useQuery({
    queryKey: ['indices'],
    queryFn: async () => {
      const json = await getIndicesRealtime();
      return Array.isArray(json?.data) ? json.data : [];
    },
    // Refresh every 15 seconds
    refetchInterval: 15000,
  });
};

export const useMarketLiquidityData = () => {
  return useQuery({
    queryKey: ['marketLiquidity'],
    queryFn: async () => {
      return await getMarketLiquidity();
    },
    refetchInterval: 30000, // 30秒刷新一次
  });
};

export const useCapitalFlowTrend = () => {
  return useQuery({
    queryKey: ['capitalFlowTrend'],
    queryFn: async () => {
      return await getCapitalFlowTrend();
    },
    refetchInterval: 60000, // 1分钟刷新一次
  });
};

export const useHotSectorsData = () => {
  return useQuery({
    queryKey: ['hotSectors'],
    queryFn: async () => {
      return await getHotSectors();
    },
    refetchInterval: 60000, // 1分钟刷新一次
  });
};

export const useSectorRotationRank = (enabled = false) => {
  return useQuery({
    queryKey: ['sectorRotationRank'],
    queryFn: async () => {
      return await getSectorRotationRank();
    },
    enabled: enabled, // 只有在打开弹窗时才请求
    refetchInterval: 60000, // 1分钟刷新一次
  });
};

export const useMarketSentiment = () => {
  return useQuery({
    queryKey: ['marketSentiment'],
    queryFn: async () => {
      return await getMarketSentiment();
    },
    refetchInterval: 60000,
  });
};

export const useIndexKline = (symbol, enabled = false) => {
  return useQuery({
    queryKey: ['indexKline', symbol],
    queryFn: async () => {
      if (!symbol) return [];
      return await getIndexKline(symbol);
    },
    enabled: !!symbol && enabled,
    staleTime: 60000, // 1分钟内不重复请求
  });
};

export const useFormattedIndices = (indicesData) => {
  const want = [
    { label: '上证指数', symbol: 'SH000001', names: ['上证指数'] },
    { label: '深证成指', symbol: 'SZ399001', names: ['深圳指数', '深证成指', '深证成份指数'] },
    { label: '创业板指数', symbol: 'SZ399006', names: ['创业板指数', '创业板指'] },
    { label: '科创50', symbol: 'SH000688', names: ['科创50'] },
    { label: '上证50', symbol: 'SH000016', names: ['上证50'] },
    { label: '沪深300', symbol: 'SH000300', names: ['沪深300'] },
    { label: '中证1000', symbol: 'SH000852', names: ['中证1000'] },
    { label: '中证2000', symbol: 'SH932000', names: ['中证2000'] },
  ];

  if (!indicesData) return [];

  return want.map((w) => {
    const hit =
      indicesData.find((x) => {
        const used = typeof x?.used_symbol === 'string' ? x.used_symbol : '';
        return x?.symbol === w.symbol || used === w.symbol || (used && used.startsWith(w.symbol));
      }) ||
      indicesData.find((x) => w.names.includes(x?.name));

    if (!hit || hit.status !== 'ok') {
      return {
        name: w.label,
        symbol: w.symbol,
        value: '--',
        change: '--',
        percent: '--',
        isPositive: true,
      };
    }

    const m = extractIndexMetrics(hit.quote);
    return { name: w.label, symbol: w.symbol, ...m };
  });
};
