/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// The app is served from https://<user>.github.io/prettyLog/ on GitHub Pages,
// so production assets need that base path. Local dev stays at the root.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/prettyLog/' : '/',
  plugins: [react(), tailwindcss()],
  worker: {
    format: 'es',
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
}));
