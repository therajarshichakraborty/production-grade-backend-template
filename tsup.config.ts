import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['server.ts'],
  splitting: false,
  sourcemap: true,
  clean: true,
  format: ['esm'],
  target: 'node20',
  shims: true,
  dts: false,
  minify: process.env.NODE_ENV === 'production',
});
