import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const { VITE_AR_TEST_URL } = loadEnv(mode, process.cwd());
  let testHost;
  try { testHost = new URL(VITE_AR_TEST_URL).hostname; } catch { /* optional */ }
  return {
    base: './', // relative asset paths, so it works under a subfolder like GitHub Pages /repo/
    server: {
      host: true,
      // lets the iPhone reach the dev server through a Cloudflare or localhost.run tunnel
      allowedHosts: ['.trycloudflare.com', '.lhr.life', ...(testHost ? [testHost] : [])],
    },
  };
});
