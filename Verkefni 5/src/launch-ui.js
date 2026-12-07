import QRCode from 'qrcode';
import { getLaunchLink, launchTarget } from './launch-link.js';

const panel = document.getElementById('launch-qr');
const canvas = document.getElementById('launch-code');
const link = document.getElementById('launch-link');
const note = document.getElementById('launch-qr-note');
const target = launchTarget(location.href, import.meta.env.VITE_AR_TEST_URL);

async function showCode(info) {
  if (info?.platform === 'ios' && info.webXRStatus === 'supported') {
    panel.classList.add('hidden');
    return;
  }
  const launch = getLaunchLink(target, window.VLaunch, import.meta.env.VITE_LAUNCH_CODE_URL, info, location.href);
  if (!launch) {
    panel.classList.add('hidden');
    note.textContent = 'Vantar Variant Launch Code úr Launch-stjórnborðinu.';
    return;
  }

  link.href = launch;
  note.textContent = '';
  panel.classList.remove('hidden');
  try {
    await QRCode.toCanvas(canvas, launch, { width: 236, margin: 4, errorCorrectionLevel: 'M' });
    canvas.classList.remove('hidden');
  } catch {
    canvas.classList.add('hidden');
  }
}

window.addEventListener('vlaunch-initialized', (event) => showCode(event.detail), { once: true });
window.launchInfo.then(showCode);
