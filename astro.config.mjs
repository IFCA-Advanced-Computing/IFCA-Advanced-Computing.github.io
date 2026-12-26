import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://advancedcomputing.ifca.es',
  // Keep the URLs of the previous WordPress site (/about/, /projects/, ...).
  trailingSlash: 'always',
  integrations: [sitemap()],
});
