import { fileURLToPath } from 'node:url';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, fontProviders } from 'astro/config';

export default defineConfig({
  site: 'https://nudo.ink',
  trailingSlash: 'never',
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'es'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    {
      // In production nginx sends these to the app. Here they go to its own dev
      // server, which has its own storage, so the header never looks signed in.
      name: 'app-redirects',
      hooks: {
        'astro:server:setup': ({ server }) => {
          server.middlewares.use((request, response, next) => {
            if (!/^\/(app|login|register|project)\b/.test(request.url ?? '')) {
              return next();
            }
            response.writeHead(302, {
              Location: `http://localhost:5173${request.url}`,
            });
            response.end();
          });
        },
      },
    },
    sitemap({
      i18n: { defaultLocale: 'en', locales: { en: 'en', es: 'es' } },
    }),
  ],
  // Downloaded at build time and served from our own origin.
  fonts: [
    {
      name: 'Geist',
      cssVariable: '--face-geist',
      provider: fontProviders.google(),
      weights: [700],
      styles: ['normal'],
    },
    {
      name: 'Inter',
      cssVariable: '--face-inter',
      provider: fontProviders.google(),
      weights: ['400 600'],
      styles: ['normal'],
    },
    {
      name: 'Newsreader',
      cssVariable: '--face-newsreader',
      provider: fontProviders.google(),
      weights: ['400 500'],
      styles: ['normal', 'italic'],
      fallbacks: ['Georgia', 'serif'],
      // The large sizes use the display cut, which is a separate axis.
      options: { experimental: { variableAxis: { opsz: [['6', '72']] } } },
    },
  ],
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        '@site': fileURLToPath(new URL('./src', import.meta.url)),
        '@ui': fileURLToPath(new URL('../../packages/ui/src', import.meta.url)),
      },
    },
  },
});
