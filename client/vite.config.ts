import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  server: {
    host: process.env.VITE_HOST ?? 'localhost',
    port: 5173,
    strictPort: true,
    // File events do not cross from Windows into containers.
    watch: process.env.VITE_POLL ? { usePolling: true, interval: 500 } : undefined,
    proxy: { '/api': { target: process.env.API_PROXY_TARGET ?? 'http://localhost:3001' } },
  },
  test: {
    name: 'client',
    environment: 'jsdom',
    // Starts one simulated browser per worker, not per file. Files are still kept apart.
    pool: 'vmThreads',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
});
