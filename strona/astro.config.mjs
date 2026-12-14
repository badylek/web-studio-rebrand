// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://www.web-studio.pl',
  trailingSlash: 'never',
  build: { format: 'file' }, // /kontakt.html -> Cloudflare serwuje pod /kontakt
  integrations: [sitemap({ filter: (page) => !page.includes('/404') })],
});
