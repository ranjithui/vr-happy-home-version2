import { rm } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
// If the site is deployed in a sub-folder (as today, /coimbatore/), set BASE_PATH=/coimbatore before building.
export default defineConfig({
  site: 'https://vrhappyhomes.in',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  integrations: [{
    // Masters stay in the project for review but are not shipped to visitors.
    name: 'leave-masters-out',
    hooks: { 'astro:build:done': async ({ dir }) => { for (const d of ['original', 'enhanced']) await rm(new URL(`images/${d}/`, dir), { recursive: true, force: true }); } },
  }],
  devToolbar: { enabled: false },
});
