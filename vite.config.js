import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  optimizeDeps: { include: ['jspdf', 'html-to-image'] }, // loaded on demand, so the dev server would only find them mid-visit
  plugins: [react(), tailwindcss()],
  server: { port: 5178, strictPort: true },
  build: { chunkSizeWarningLimit: 1600 },
});
