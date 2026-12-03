import { launchConfig } from './launch-config.js';
import { launchReady } from './launch.js';

const form = document.querySelector('#qr-form');
const input = document.querySelector('#qr-url');
const output = document.querySelector('#qr-output');
const status = document.querySelector('#launch-status');
const link = document.querySelector('#qr-link');
const openButton = document.querySelector('#launch-open');
let target;

input.value = launchConfig.publicUrl || (location.protocol === 'https:' ? location.href.split('#')[0] : '');
const info = await launchReady;
document.querySelector('#qr-submit').disabled = false;
status.textContent = info?.error || (info ? 'Launch AR er tilbúið. Búðu til QR fyrir HTTPS slóð afritsins.' : 'Launch AR vantar SDK lykil í launch-config.js. Þú getur samt búið til QR sem opnar síðuna.');
if (info?.launchRequired && !info.error) {
  try { target = httpsUrl(input.value); openButton.hidden = false; }
  catch { /* Slóðin þarf að vera gild áður en hægt er að opna appið. */ }
}

function httpsUrl(value) {
  const url = new URL(value.trim());
  if (url.protocol !== 'https:' || url.username || url.password || /^(localhost|.*\.localhost|127\..*|\[::1\]|0\.0\.0\.0)$/i.test(url.hostname)) {
    throw new Error('Notaðu HTTPS slóð sem síminn nær í. localhost og innskráningarupplýsingar mega ekki vera í slóðinni.');
  }
  return url.href;
}

form.addEventListener('submit', event => {
  event.preventDefault();
  output.replaceChildren();
  link.hidden = true;
  openButton.hidden = true;
  target = null;
  input.removeAttribute('aria-invalid');
  try {
    const pageUrl = httpsUrl(input.value);
    const useLaunch = !!info && !info.error;
    const launchUrl = new URL(useLaunch ? window.VLaunch.getLaunchUrl(pageUrl) : pageUrl);
    // SDK v1 skilar HTTP fyrir launchar.app; sama afhendingarslóð virkar yfir HTTPS.
    if (launchUrl.protocol === 'http:' && launchUrl.hostname === 'launchar.app') launchUrl.protocol = 'https:';
    const destination = httpsUrl(launchUrl.href);
    const code = window.qrcode(0, 'M');
    code.addData(destination);
    code.make();
    output.innerHTML = code.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
    const svg = output.querySelector('svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', useLaunch ? 'QR kóði fyrir Variant Launch AR' : 'QR kóði fyrir síðutengil');
    link.href = destination;
    link.textContent = useLaunch ? 'Opna Launch AR tengil' : 'Opna síðutengil';
    link.hidden = false;
    target = pageUrl;
    openButton.hidden = !useLaunch || !info.launchRequired;
    status.textContent = useLaunch
      ? 'Skannaðu með myndavél iPhone og opnaðu Launch AR. Leyfðu myndavélaraðgang og ýttu á Opna í AR á síðunni.'
      : (info?.error ? info.error + ' ' : '') + 'QR opnar síðuna í vafra. Til að virkja Launch AR þarf SDK lykil og skráð lén; sjá README.';
  } catch (error) {
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    status.textContent = error.message.startsWith('Notaðu HTTPS') ? error.message : 'Gat ekki búið til QR. Athugaðu HTTPS slóðina og Launch stillingar.';
  }
});

input.addEventListener('input', () => {
  output.replaceChildren();
  link.hidden = true;
  openButton.hidden = true;
  target = null;
  input.removeAttribute('aria-invalid');
  status.textContent = 'Ýttu á Búa til QR eftir að þú breytir slóðinni.';
});

openButton.onclick = () => {
  if (!target) return;
  try { window.VLaunch.launch(target); }
  catch { status.textContent = 'Gat ekki opnað Launch AR. Prófaðu tengilinn undir QR-kóðanum í Safari.'; }
};
