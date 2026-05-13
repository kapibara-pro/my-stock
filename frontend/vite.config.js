import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 开发环境代理：前端用相对路径请求 /indices/realtime
// 会被转发到 Flask（默认 http://localhost:5000）
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/health': { target: 'http://127.0.0.1:5000', changeOrigin: true },
      '/stocks': { target: 'http://127.0.0.1:5000', changeOrigin: true },
      '/analysis': { target: 'http://127.0.0.1:5000', changeOrigin: true },
      '/indices': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        configure(proxy) {
          proxy.on('proxyReq', (proxyReq, req) => {
            // 便于确认是否真的发生了转发
            const host = proxyReq.getHeader?.('host') ?? proxyReq.host;
            console.log(`[proxy] ${req.method} ${req.url} -> http://${host}${proxyReq.path}`);
          });
          proxy.on('proxyRes', (proxyRes, req) => {
            console.log(`[proxy] ${req.method} ${req.url} <- ${proxyRes.statusCode}`);
          });
          proxy.on('error', (err, req) => {
            console.log(`[proxy] ERROR ${req?.method} ${req?.url}: ${err?.message ?? String(err)}`);
          });
        },
      },
    },
  },
});

