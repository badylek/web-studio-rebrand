// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://www.web-studio.pl',
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'never' }, // /kontakt.html -> Cloudflare serwuje pod /kontakt
  vite: { build: { cssCodeSplit: false } }, // cały CSS w jednym pliku
  integrations: [sitemap({ filter: (page) => !page.includes('/404') })],
});
