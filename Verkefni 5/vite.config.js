import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // relative asset paths, so it works under a subfolder like GitHub Pages /repo/
  server: {
    host: true,
    // lets the iPhone reach the dev server through a Cloudflare or localhost.run tunnel
    allowedHosts: ['.trycloudflare.com', '.lhr.life'],
  },
});
