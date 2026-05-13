/**
 * 轻量 fetch 封装：统一 JSON 解析 / 错误处理 / 超时
 */

export class ApiError extends Error {
  constructor(message, { status, url, payload } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status ?? null;
    this.url = url ?? null;
    this.payload = payload;
  }
}

export async function requestJson(path, { method = 'GET', headers, body, timeoutMs = 10_000 } = {}) {
  const url = path; // 依赖 Vite proxy，用相对路径即可
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(headers ?? {}),
      },
      body,
      signal: controller.signal,
    });

    const text = await res.text();
    const payload = text ? safeJsonParse(text) : null;

    if (!res.ok) {
      const msg = (payload && payload.message) ? String(payload.message) : `请求失败: ${res.status}`;
      throw new ApiError(msg, { status: res.status, url, payload });
    }

    return payload;
  } catch (e) {
    if (e?.name === 'AbortError') {
      throw new ApiError(`请求超时: ${timeoutMs}ms`, { status: null, url });
    }
    if (e instanceof ApiError) throw e;
    throw new ApiError(e instanceof Error ? e.message : String(e), { status: null, url });
  } finally {
    window.clearTimeout(timer);
  }
}

function safeJsonParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

