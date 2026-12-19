import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/** Link previews need an absolute image URL; Vercel provides the production domain at build time. */
const siteHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const absoluteOgImage = {
  name: 'absolute-og-image',
  transformIndexHtml: (html: string) =>
    siteHost ? html.replaceAll('content="/og-image.png"', `content="https://${siteHost}/og-image.png"`) : html,
};

export default defineConfig({
  plugins: [react(), tailwindcss(), absoluteOgImage],
  resolve: {
    alias: {
      '@': import.meta.dirname,
    },
  },
  /** In development /api goes to the API container (docker-compose.yml), so cookies stay same-origin. */
  server: {
    proxy: {
      '/api': process.env.API_PROXY_TARGET ?? 'http://127.0.0.1:8787',
    },
  },
});
