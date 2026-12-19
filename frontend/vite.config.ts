import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: { rollupOptions: { output: { manualChunks(id) { if(id.includes('node_modules') && (id.includes('/recharts/') || id.includes('/d3-'))) return 'charts'; } } } },
  server: {
    port: 5173,
  },
});
