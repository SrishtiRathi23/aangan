import adapter from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/**
 * SvelteKit config.
 * - adapter-node: one small Node server, packaged in the Dockerfile for Cloud Run.
 * - kit.csp: SvelteKit adds a per-request nonce to every inline script it emits,
 *   so `script-src` needs no 'unsafe-inline'. Inline `style` attributes are used by
 *   the floor plan (room positions), so styles keep 'unsafe-inline'; in that case
 *   SvelteKit leaves style-src without a nonce, so 'unsafe-inline' still applies.
 * - csrf: SvelteKit's built-in origin check stays on, with no extra trusted origins, so form posts
 *   from another site are rejected with 403 (tested in tests/e2e/security.spec.ts).
 * @type {import('@sveltejs/kit').Config}
 */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter({ precompress: true }),
    csp: {
      mode: 'auto',
      directives: {
        'default-src': ['self'],
        'script-src': ['self'],
        'style-src': ['self', 'unsafe-inline'],
        'img-src': ['self', 'data:'],
        'font-src': ['self'],
        'connect-src': ['self'],
        'object-src': ['none'],
        'base-uri': ['self'],
        'form-action': ['self'],
        'frame-ancestors': ['none'],
        'upgrade-insecure-requests': true
      }
    },
    csrf: { trustedOrigins: [] },
    version: { pollInterval: 0 }
  }
};

export default config;
