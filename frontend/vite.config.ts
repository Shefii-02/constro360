import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// Every RTK Query slice in this app calls relative paths like
// '/api/company/crm/...'. In dev, Vite needs to proxy those to wherever
// your backend actually runs. Change the target below (or set
// VITE_API_PROXY_TARGET in a .env file) to point at it.
const apiTarget = process.env.VITE_API_PROXY_TARGET || 'http://localhost:8000';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
  server: {
    port: Number(process.env.PORT) || 5173,
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
});
