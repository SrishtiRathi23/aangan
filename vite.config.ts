import { sveltekit } from '@sveltejs/kit/vite';
import { svelteTesting } from '@testing-library/svelte/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [sveltekit()],
  build: { target: 'es2022', cssCodeSplit: true },
  test: {
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/lib/**/*.ts'],
      exclude: ['src/lib/**/*.test.ts', 'src/lib/**/*.svelte.ts', 'src/lib/test/**', 'src/lib/i18n/**'],
      reporter: ['text', 'text-summary', 'json-summary'],
      thresholds: { lines: 90, branches: 85, functions: 90, statements: 90 }
    },
    projects: [
      {
        extends: './vite.config.ts',
        test: {
          name: 'logic',
          environment: 'node',
          include: ['src/**/*.test.ts'],
          exclude: ['src/**/*.dom.test.ts']
        }
      },
      {
        extends: './vite.config.ts',
        plugins: [svelteTesting()],
        test: {
          name: 'components',
          environment: 'jsdom',
          include: ['src/**/*.dom.test.ts'],
          setupFiles: ['src/lib/test/setup-dom.ts']
        }
      }
    ]
  }
});
