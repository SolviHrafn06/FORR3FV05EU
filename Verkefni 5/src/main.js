import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createGame, step } from './breakout.js';
import { buildScene } from './scene.js';
import { createControls } from './controls.js';
import { checkWall, createWallLock } from './wall-placement.js';
import { getLaunchLink, launchTarget } from './launch-link.js';

const $ = (id) => document.getElementById(id);
const show = (el, on) => el.classList.toggle('hidden', !on);

// --- renderer & scene ---
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.01, 20);
// Soft studio reflections so the glossy bricks and paddle catch highlights.
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;
scene.add(new THREE.HemisphereLight(0xffffff, 0x556677, 0.6));

const view = buildScene();
view.root.visible = false;
scene.add(view.root);

// Wall backdrop, only drawn in desktop preview (in AR the real wall is there).
const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.3), new THREE.MeshStandardMaterial({ color: 0xe6e1d8, roughness: 0.9 }));
backdrop.position.set(0, 0, -0.001);
backdrop.receiveShadow = true;
backdrop.visible = false;
view.root.add(backdrop);

// Reticle lies in the hit pose's XZ plane (the pose's Y axis is the surface normal).
const reticle = new THREE.Group();
reticle.matrixAutoUpdate = false;
reticle.visible = false;
const ringMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
reticle.add(new THREE.Mesh(new THREE.RingGeometry(0.05, 0.065, 32).rotateX(-Math.PI / 2), ringMat));
scene.add(reticle);

const controls = createControls($('pad'));
let game = createGame();
let mode = null;          // 'ar' | 'preview'
let placed = false;
let hitSource = null;
const wallLock = createWallLock();
const AR_BOARD_SCALE = 1.7;
const REVEAL_TIME = 0.8;
let revealElapsed = REVEAL_TIME;

// --- start screen: decide between native WebXR, Variant Launch (iPhone) and preview ---
const arBtn = $('btn-ar');
const startMsg = $('start-msg');
async function configureAR(launch) {
  const supported = await navigator.xr?.isSessionSupported('immersive-ar').catch(() => false);
  if (supported) {
    arBtn.textContent = 'Byrja AR';
    arBtn.disabled = false;
    arBtn.onclick = startAR;
  } else if (launch?.launchRequired) {
    const target = launchTarget(location.href, import.meta.env.VITE_AR_TEST_URL);
    const url = getLaunchLink(target, window.VLaunch, import.meta.env.VITE_LAUNCH_CODE_URL, launch, location.href);
    arBtn.textContent = url ? 'Opna í Launch AR' : 'AR ekki í boði';
    arBtn.disabled = !url;
    if (url) arBtn.onclick = () => {
      if (import.meta.env.VITE_LAUNCH_CODE_URL || !window.VLaunch?.launch) location.assign(url);
      else window.VLaunch.launch(target);
    };
    else startMsg.textContent = 'Launch-hlekkur fannst ekki.';
  } else {
    arBtn.textContent = 'AR ekki í boði';
    startMsg.textContent = launch === null
      ? 'Launch SDK hlóðst ekki (vantar VITE_LAUNCH_KEY?). Prófaðu forskoðun.'
      : 'Notaðu iPhone til að skanna kóðann eða prófaðu án AR.';
  }
}
window.addEventListener('vlaunch-initialized', (event) => configureAR(event.detail), { once: true });
window.launchInfo.then(configureAR);

$('btn-preview').onclick = startPreview;
$('btn-exit').onclick = () => (mode === 'ar' ? renderer.xr.getSession()?.end() : exitGame());
$('btn-again').onclick = newGame;
$('btn-move').onclick = scanWall;
for (const id of ['btn-move', 'btn-exit', 'btn-again']) {
  $(id).addEventListener('beforexrselect', (e) => e.preventDefault());
}

async function startAR() {
  let session;
  arBtn.disabled = true;
  $('btn-preview').disabled = true;
  startMsg.textContent = '';
  try {
    session = await navigator.xr.requestSession('immersive-ar', {
      requiredFeatures: ['local', 'hit-test', 'dom-overlay'],
      domOverlay: { root: $('overlay') },
    });
    session.addEventListener('end', exitGame, { once: true });
    renderer.xr.setReferenceSpaceType('local');
    await renderer.xr.setSession(session);
    const viewerSpace = await session.requestReferenceSpace('viewer');
    hitSource = await session.requestHitTestSource({ space: viewerSpace, entityTypes: ['plane'] });
    mode = 'ar';
    document.documentElement.classList.add('ar');
    enterGame();
    scanWall();
  } catch (err) {
    if (session) await session.end().catch(() => {});
    exitGame();
    startMsg.textContent = `Gat ekki ræst AR: ${err.message}`;
  } finally {
    arBtn.disabled = false;
    $('btn-preview').disabled = false;
  }
}

function startPreview() {
  mode = 'preview';
  scene.background = new THREE.Color(0x15171c);
  backdrop.visible = true;
  view.root.position.set(0, 0, 0);
  view.root.quaternion.identity();
  view.root.scale.setScalar(1);
  revealElapsed = REVEAL_TIME;
  fitPreviewCamera();
  enterGame();
  placed = true;
  view.root.visible = true;
  setPlacingUI(false);
  $('hint').textContent = '';
}

// Back the camera off until the 1.4 m wide level fits, so portrait phones see all of it.
function fitPreviewCamera() {
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const dist = Math.max(0.9, 0.5 / (t * camera.aspect));
  camera.position.set(0, -0.12, dist);
  camera.lookAt(0, 0, 0);
}

function enterGame() {
  show($('start'), false);
  show($('game'), true);
  newGame();
}

function newGame() {
  game = createGame();
  controls.reset();
  view.intro(game);
  show($('end'), false);
}

function exitGame() {
  hitSource?.cancel?.();
  hitSource = null;
  wallLock.reset();
  placed = false;
  mode = null;
  view.root.visible = false;
  reticle.visible = false;
  backdrop.visible = false;
  scene.background = null;
  document.documentElement.classList.remove('ar');
  show($('game'), false);
  show($('start'), true);
}

function setPlacingUI(placing) {
  show($('pad'), !placing);
  show($('btn-move'), !placing && mode === 'ar');
  show($('hint'), placing);
  if (placing) show($('serve-hint'), false);
}

const _m = new THREE.Matrix4();
const UP = new THREE.Vector3(0, 1, 0);
const _hitPosition = new THREE.Vector3();
const _hitNormal = new THREE.Vector3();
const _viewerPosition = new THREE.Vector3();

function scanWall() {
  placed = false;
  view.root.visible = false;
  reticle.visible = false;
  wallLock.reset();
  show($('end'), false);
  $('hint').textContent = 'Beindu símanum að vegg í 2–5 m fjarlægð.';
  setPlacingUI(true);
}

function revealWallGame({ position, normal }) {
  // Stay flush with the surface but keep the board upright relative to gravity.
  const x = new THREE.Vector3().crossVectors(UP, normal).normalize();
  const y = new THREE.Vector3().crossVectors(normal, x);
  view.root.quaternion.setFromRotationMatrix(_m.makeBasis(x, y, normal));
  view.root.position.copy(position).addScaledVector(normal, 0.004);
  view.root.scale.set(AR_BOARD_SCALE, AR_BOARD_SCALE, 0.04);
  view.root.visible = true;
  reticle.visible = false;
  revealElapsed = 0;
  placed = true;
  newGame();
  show($('hint'), false);
}

function wallHint(hit) {
  if (hit.status === 'wall') return 'Haltu símanum kyrrum.';
  if (hit.status === 'not-wall') return 'Beindu símanum að vegg, ekki gólfi eða borði.';
  if (hit.status === 'too-close') return 'Þú ert of nálægt. Prófaðu úr 2–5 m fjarlægð.';
  if (hit.status === 'too-far') return 'Veggurinn er of langt í burtu. Prófaðu úr 2–5 m fjarlægð.';
  return 'Beindu símanum hægt að vegg í 2–5 m fjarlægð.';
}

// --- loop ---
const clock = new THREE.Clock();
renderer.setAnimationLoop((t, frame) => {
  const dt = clock.getDelta();

  if (frame && hitSource && !placed) {
    const space = renderer.xr.getReferenceSpace();
    const pose = frame.getHitTestResults(hitSource)[0]?.getPose(space);
    const viewer = frame.getViewerPose(space);
    let hit = { status: 'searching' };
    if (pose && viewer) {
      reticle.matrix.fromArray(pose.transform.matrix);
      reticle.matrixWorldNeedsUpdate = true;
      _hitPosition.setFromMatrixPosition(reticle.matrix);
      _hitNormal.setFromMatrixColumn(reticle.matrix, 1);
      _viewerPosition.copy(viewer.transform.position);
      hit = checkWall(_hitPosition, _hitNormal, _viewerPosition);
    }
    reticle.visible = hit.status === 'wall';
    const hint = wallHint(hit);
    if ($('hint').textContent !== hint) $('hint').textContent = hint;
    if (wallLock.update(hit, t)) revealWallGame(hit);
  }

  if (placed) {
    if (revealElapsed < REVEAL_TIME) {
      revealElapsed = Math.min(REVEAL_TIME, revealElapsed + Math.min(dt, 0.1));
      const progress = 1 - (1 - revealElapsed / REVEAL_TIME) ** 3;
      view.root.scale.z = THREE.MathUtils.lerp(0.04, AR_BOARD_SCALE, progress);
      if (revealElapsed === REVEAL_TIME) setPlacingUI(false);
    } else {
      const { target, launch } = controls.read(dt);
      step(game, dt, target, launch);
      updateHUD();
    }
    view.update(game, Math.min(dt, 0.1), t / 1000);
  }

  renderer.render(scene, camera);
});

let shown = {};
function updateHUD() {
  if (shown.score !== game.score) $('score').textContent = shown.score = game.score;
  if (shown.lives !== game.lives) {
    shown.lives = game.lives;
    $('lives').innerHTML = [0, 1, 2].map((i) => `<i class="${i < game.lives ? '' : 'gone'}"></i>`).join('');
  }
  show($('serve-hint'), game.state === 'serve');
  const over = game.state === 'won' || game.state === 'lost';
  if (over && $('end').classList.contains('hidden')) {
    $('end-title').textContent = game.state === 'won' ? 'Allir kubbar brotnir!' : 'Leik lokið';
    $('end-score').textContent = `Stig: ${game.score}`;
    show($('end'), true);
  }
}

addEventListener('resize', () => {
  if (renderer.xr.isPresenting) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  if (mode === 'preview') fitPreviewCamera();
});
