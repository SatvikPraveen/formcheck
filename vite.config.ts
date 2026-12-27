import { defineConfig, type Plugin } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

/**
 * index.html carries the strict production policy. Vite's dev server needs a
 * WebSocket for reload and injects styles from JS, which that policy forbids,
 * so those two directives are relaxed in `vite dev` only. `vite build` and
 * `vite preview` serve the strict policy unchanged.
 */
function devOnlyCsp(): Plugin {
  return {
    name: 'formcheck-dev-csp',
    apply: 'serve',
    transformIndexHtml: (html) =>
      html
        .replace("connect-src 'self'", "connect-src 'self' ws: wss:")
        .replace("style-src 'self'", "style-src 'self' 'unsafe-inline'"),
  };
}

// `npm run dev:phone` serves over HTTPS on the local network: browsers only
// allow camera access on a secure origin, and a phone reaching the laptop by
// IP address is not one unless the page is served over TLS.
export default defineConfig(({ mode }) => ({
  // GitHub Pages serves the app under /<repo>/; the deploy workflow sets this.
  base: process.env['FORMCHECK_BASE'] ?? '/',
  plugins: [devOnlyCsp(), ...(mode === 'phone' ? [basicSsl()] : [])],
  build: { target: 'es2022', assetsInlineLimit: 0, sourcemap: false },
  server: { port: 5183 },
  preview: { port: 4183, strictPort: true },
  test: { include: ['tests/unit/**/*.test.ts'] },
}));
