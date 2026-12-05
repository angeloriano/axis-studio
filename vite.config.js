import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  root: 'src',
  publicDir: '../public',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    sourcemap: false,
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    watch: {
      awaitWriteFinish: {
        stabilityThreshold: 350,
        pollInterval: 100,
      },
    },
  },
});
