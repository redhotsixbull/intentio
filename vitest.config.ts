import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Vite 8 transforms with oxc, not esbuild — an `esbuild.jsx` setting here is
  // ignored (with a warning). The tests and `src` rely on the automatic JSX
  // runtime: none of them import React just to write JSX.
  oxc: { jsx: { runtime: 'automatic' } },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['test/**/*.test.{ts,tsx}'],
  },
});
