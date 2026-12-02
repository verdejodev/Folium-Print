import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: false,
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      include: [
        'src/domain/**/*.ts',
        'src/utils/**/*.ts',
        'src/hooks/**/*.ts',
        'src/router/**/*.ts',
        'src/infrastructure/web/**/*.ts',
      ],
      exclude: ['**/__tests__/**'],
    },
  },
});
