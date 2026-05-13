import { ApiError } from './http';

/**
 * JSONP 请求：通过 <script> 绕过浏览器 CORS（前提是目标接口支持 cb= 回调参数）。
 */
export function requestJsonp(url, { callbackParam = 'cb', timeoutMs = 8000 } = {}) {
  return new Promise((resolve, reject) => {
    const callbackName = `__jsonp_cb_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    const u = new URL(url);
    u.searchParams.set(callbackParam, callbackName);

    const script = document.createElement('script');
    script.async = true;

    let done = false;
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new ApiError(`JSONP 请求超时: ${timeoutMs}ms`, { status: null, url: u.toString() }));
    }, timeoutMs);

    function cleanup() {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      try {
        delete window[callbackName];
      } catch {
        // ignore
      }
      script.remove();
    }

    window[callbackName] = (data) => {
      cleanup();
      resolve(data);
    };

    script.onerror = () => {
      cleanup();
      reject(new ApiError('JSONP 脚本加载失败', { status: null, url: u.toString() }));
    };

    script.src = u.toString();
    document.head.appendChild(script);
  });
}

