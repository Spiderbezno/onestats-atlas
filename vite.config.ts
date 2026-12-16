import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { onestatsProxyPlugin } from './server/vite-plugin';

export default defineConfig({
  plugins: [react(), onestatsProxyPlugin()],
  server: {
    port: 5173,
    strictPort: false,
  },
  preview: {
    port: 4173,
  },
});
