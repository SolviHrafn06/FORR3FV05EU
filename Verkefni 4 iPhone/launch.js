import { launchConfig } from './launch-config.js';

export const launchReady = launchConfig.sdkKey ? initializeLaunch() : Promise.resolve(null);

function initializeLaunch() {
  if (location.protocol !== 'https:') return Promise.resolve({ error: 'Launch AR þarf HTTPS með gildu vottorði.' });
  return new Promise(resolve => {
    const script = document.createElement('script');
    const finish = result => {
      clearTimeout(timeout);
      window.removeEventListener('vlaunch-initialized', initialized);
      resolve(result);
    };
    const initialized = event => finish(event.detail);
    const timeout = setTimeout(() => finish({ error: 'Launch AR svaraði ekki. Athugaðu SDK lykil, lén og nettengingu og endurhladdu síðuna.' }), 12000);
    window.addEventListener('vlaunch-initialized', initialized);
    script.onerror = () => finish({ error: 'Gat ekki sótt Launch AR. Athugaðu nettenginguna og endurhladdu síðuna.' });
    script.src = 'https://launchar.app/sdk/v1?key=' + encodeURIComponent(launchConfig.sdkKey);
    document.head.append(script);
  });
}
