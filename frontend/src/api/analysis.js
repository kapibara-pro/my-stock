/**
 * Analysis Agent API helpers
 * All calls go through Vite proxy → Flask :5000/analysis/*
 */
import { requestJson } from './http';

/** Fetch all built-in strategies */
export async function fetchStrategies() {
  return requestJson('/analysis/strategies');
}

/** Fuzzy-search stocks by code or name */
export async function searchStocks(q) {
  return requestJson(`/analysis/search?q=${encodeURIComponent(q)}`);
}

/**
 * Start an analysis task.
 * Returns { status, task_id }
 */
export async function runAnalysis({ symbol, strategy, params = {}, includePosition = true, extraContext = '' }) {
  return requestJson('/analysis/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      symbol,
      strategy,
      params,
      include_position: includePosition,
      extra_context: extraContext,
    }),
  });
}

/**
 * Open an SSE stream for a running task.
 * Calls onChunk(text) for each streamed chunk.
 * Calls onDone({ signal, taskId }) when complete.
 * Calls onError(message) on failure.
 * Returns a cleanup function.
 */
export function streamAnalysis(taskId, { onChunk, onDone, onError }) {
  const es = new EventSource(`/analysis/stream/${taskId}`);

  es.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (msg.type === 'chunk') {
        onChunk?.(msg.content);
      } else if (msg.type === 'done') {
        onDone?.({ signal: msg.signal, taskId: msg.task_id });
        es.close();
      } else if (msg.type === 'error') {
        onError?.(msg.message ?? 'Unknown error');
        es.close();
      }
    } catch {
      onError?.('Failed to parse server event');
      es.close();
    }
  };

  es.onerror = () => {
    onError?.('SSE connection failed');
    es.close();
  };

  return () => es.close();
}

/** Fetch history list */
export async function fetchHistory({ symbol, strategy, limit = 50 } = {}) {
  const params = new URLSearchParams();
  if (symbol) params.set('symbol', symbol);
  if (strategy) params.set('strategy', strategy);
  params.set('limit', limit);
  return requestJson(`/analysis/history?${params}`);
}

/** Fetch single history record */
export async function fetchHistoryDetail(id) {
  return requestJson(`/analysis/history/${id}`);
}

/** Delete a history record */
export async function deleteHistory(id) {
  return requestJson(`/analysis/history/${id}`, { method: 'DELETE' });
}
