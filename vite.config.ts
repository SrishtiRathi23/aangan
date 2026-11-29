import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import { defineConfig } from 'vitest/config';

/**
 * SvelteKit 3 config lives in the Vite plugin.
 * - adapter-node: one small Node server, packaged by the Dockerfile for Cloud Run.
 * - csp: SvelteKit adds a per-request nonce to every inline script it emits, so `script-src` needs no
 *   'unsafe-inline'. The floor plan positions rooms with inline `style` attributes, so styles keep
 *   'unsafe-inline' (SvelteKit then leaves style-src without a nonce, so it still applies).
 * - csrf: the built-in Origin check stays on with no extra trusted origins, so form posts from another
 *   site get 403 (tested in tests/e2e/security.spec.ts).
 */
const kit = {
  adapter: adapter({ precompress: true }),
  preprocess: vitePreprocess(),
  csp: {
    mode: 'auto' as const,
    directives: {
      'default-src': ['self' as const],
      'script-src': ['self' as const],
      'style-src': ['self' as const, 'unsafe-inline' as const],
      'img-src': ['self' as const, 'data:' as const],
      'font-src': ['self' as const],
      'connect-src': ['self' as const],
      'object-src': ['none' as const],
      'base-uri': ['self' as const],
      'form-action': ['self' as const],
      'frame-ancestors': ['none' as const],
      'upgrade-insecure-requests': true
    }
  },
  csrf: { trustedOrigins: [] },
  version: { pollInterval: 0 }
};

export default defineConfig({
  plugins: [sveltekit(kit)],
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
