import { defineConfig, type Plugin } from 'vite';
import { renderPage } from './src/ui/template';

/**
 * Writes the whole page into index.html at build time from src/data, so the
 * text is on screen (and in the crawler's hands) before any script has run.
 */
function prerender(): Plugin {
  return {
    name: 'prerender-page',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html.replace('<!--app-->', () => renderPage()),
    },
  };
}

/** Preloads the faces used above the fold, whose file names are hashed. */
function preloadFonts(): Plugin {
  const wanted = /(space-grotesk-(latin|vietnamese)-wght|be-vietnam-pro-(latin|vietnamese)-(400|600))-normal-.*\.woff2$/;
  return {
    name: 'preload-fonts',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: (_html, ctx) =>
        Object.keys(ctx.bundle ?? {})
          .filter((file) => wanted.test(file))
          .map((file) => ({
            tag: 'link',
            attrs: { rel: 'preload', href: `/${file}`, as: 'font', type: 'font/woff2', crossorigin: '' },
            injectTo: 'head' as const,
          })),
    },
  };
}

export default defineConfig({
  plugins: [prerender(), preloadFonts()],
  server: { port: 3000 },
  build: {
    target: 'es2022',
    outDir: 'dist',
    sourcemap: false,
    // three is ~500 kB minified on its own; it is loaded after first paint.
    chunkSizeWarningLimit: 620,
    rollupOptions: {
      output: { manualChunks: { three: ['three'] } },
    },
  },
});
