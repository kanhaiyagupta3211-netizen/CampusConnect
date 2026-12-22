import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const proxyErrorHandler = (proxy) => {
  proxy.on('error', (err, req, res) => {
    if (res && !res.headersSent && typeof res.writeHead === 'function') {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          success: false,
          code: 'BACKEND_UNREACHABLE',
          message:
            'Backend API server is not running on http://localhost:5000. Start it with: npm --prefix server run dev',
        })
      );
    }
  });
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        configure: proxyErrorHandler,
      },
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        configure: proxyErrorHandler,
      },
    },
  },
});
