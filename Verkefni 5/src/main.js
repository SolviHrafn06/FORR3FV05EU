import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BACK, createGame, step } from './breakout.js';
import { createLayerTimer } from './layer-timer.js';
import { buildScene } from './scene.js';
import { createClimbControls } from './platform-controls.js';
import { buildClimbScene } from './platform-scene.js';
import { createClimb, GOAL, stepClimb } from './platformer.js';
import { createControls } from './controls.js';
import { chooseWall, createWallLock } from './wall-placement.js';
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
const climbView = buildClimbScene();
const wall = new THREE.Group();
wall.visible = false;
wall.add(view.root, climbView.root);
scene.add(wall);

// Wall backdrop, only drawn in desktop preview (in AR the real wall is there).
const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.3), new THREE.MeshStandardMaterial({ color: 0xe6e1d8, roughness: 0.9 }));
backdrop.position.set(0, 0, -0.2);
backdrop.receiveShadow = true;
backdrop.visible = false;
wall.add(backdrop);

// Reticle lies in the hit pose's XZ plane (the pose's Y axis is the surface normal).
const reticle = new THREE.Group();
reticle.matrixAutoUpdate = false;
reticle.visible = false;
const ringMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
reticle.add(new THREE.Mesh(new THREE.RingGeometry(0.05, 0.065, 32).rotateX(-Math.PI / 2), ringMat));
scene.add(reticle);

const controls = createControls($('pad'));
let game = createGame();
const layerTimer = createLayerTimer();
let mode = null;          // 'ar' | 'preview'
let placed = false;
let hitSource = null;
const wallLock = createWallLock();
const AR_BOARD_SCALE = 1.7;
const REVEAL_TIME = 0.8;
let revealElapsed = REVEAL_TIME;
const CLIMB_REVEAL = 1.12;
let level = 1, climb = null, climbIntro = 0, nextLevelTimer = 0;
const climbControls = createClimbControls($('climb-left'), $('climb-right'), $('climb-jump'),
  () => placed && level === 2 && revealElapsed >= REVEAL_TIME && climbIntro >= CLIMB_REVEAL && !climb.won);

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

$('btn-preview').onclick = () => startPreview(1);
$('btn-preview-climb').onclick = () => startPreview(2);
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
  $('btn-preview-climb').disabled = true;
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
    $('btn-preview-climb').disabled = false;
  }
}

function startPreview(board) {
  mode = 'preview';
  scene.background = new THREE.Color(0x15171c);
  backdrop.visible = true;
  wall.position.set(0, 0, 0);
  wall.quaternion.identity();
  wall.scale.setScalar(1);
  revealElapsed = REVEAL_TIME;
  enterGame();
  placed = true;
  wall.visible = true;
  setPlacingUI(false);
  $('hint').textContent = '';
  if (board === 2) beginClimb();
}

// Keep the game board clear of the controls in narrow and short previews.
function fitPreviewCamera() {
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const climbMode = level === 2;
  const dist = Math.max(climbMode ? 1.48 : 1.17, (climbMode ? 0.54 : 0.5) / (t * camera.aspect));
  const targetY = climbMode ? 0.065 : 0;
  camera.position.set(0, targetY, dist);
  camera.lookAt(0, targetY, 0);
}

function enterGame() {
  show($('start'), false);
  show($('game'), true);
  newGame();
}

function newGame() {
  level = 1;
  climb = null;
  climbIntro = nextLevelTimer = 0;
  game = createGame();
  layerTimer.reset();
  controls.reset();
  climbControls.reset();
  view.root.visible = true;
  climbView.root.visible = false;
  view.intro(game);
  show($('end'), false);
  $('btn-again').textContent = 'Aftur';
  updatePhaseHUD();
  updateFlipCue('idle');
  setPlacingUI(!placed);
  if (mode === 'preview') fitPreviewCamera();
}

function beginClimb() {
  level = 2;
  climb = createClimb();
  climbIntro = 0;
  controls.reset();
  climbControls.reset();
  view.root.visible = false;
  climbView.root.visible = true;
  climbView.setPreview(mode === 'preview');
  setPlacingUI(false);
  if (mode === 'preview') fitPreviewCamera();
}

function updateClimb(dt, time) {
  const wasReady = climbIntro >= CLIMB_REVEAL;
  climbIntro = Math.min(CLIMB_REVEAL, climbIntro + dt);
  if (!wasReady && climbIntro >= CLIMB_REVEAL) setPlacingUI(false);
  if (wasReady && !climb.won) {
    const { dir, jump } = climbControls.read();
    stepClimb(climb, dt, dir, jump);
  }
  climbView.update(climb, climbIntro / CLIMB_REVEAL, time);
  const progress = 'Stallar: ' + climb.highest + ' / ' + GOAL;
  if ($('climb-progress').textContent !== progress) $('climb-progress').textContent = progress;
  if (climb.won && $('end').classList.contains('hidden')) {
    $('end-title').textContent = 'Eggið er fundið!';
    $('end-score').textContent = 'Bæði borðin kláruð · ' + game.score + ' stig';
    $('btn-again').textContent = 'Spila aftur';
    show($('climb-controls'), false);
    show($('end'), true);
  }
}

function exitGame() {
  hitSource?.cancel?.();
  hitSource = null;
  wallLock.reset();
  placed = false;
  mode = null;
  climbControls.reset();
  wall.visible = false;
  reticle.visible = false;
  backdrop.visible = false;
  scene.background = null;
  document.documentElement.classList.remove('ar');
  show($('game'), false);
  show($('start'), true);
}

function setPlacingUI(placing) {
  const breakout = !placing && level === 1;
  const platformer = !placing && level === 2;
  show($('pad'), breakout);
  show($('phase-ui'), breakout);
  show($('hud'), breakout);
  show($('climb-hud'), platformer);
  show($('climb-controls'), platformer && climbIntro >= CLIMB_REVEAL && !climb?.won);
  show($('btn-move'), !placing && mode === 'ar');
  show($('scan-ui'), placing);
  if (!placing) show($('wall-progress'), false);
  if (!breakout) show($('serve-hint'), false);
}

const _m = new THREE.Matrix4();
const UP = new THREE.Vector3(0, 1, 0);
const _hitPosition = new THREE.Vector3();
const _hitNormal = new THREE.Vector3();
const _viewerPosition = new THREE.Vector3();

function scanWall() {
  placed = false;
  wall.visible = false;
  climbControls.reset();
  reticle.visible = false;
  wallLock.reset();
  show($('end'), false);
  $('hint').textContent = 'Beindu símanum að vegg í 2–5 m fjarlægð.';
  $('wall-progress').value = 0;
  show($('wall-progress'), false);
  setPlacingUI(true);
}

function revealWallGame({ position, normal }) {
  // Stay flush with the surface but keep the board upright relative to gravity.
  const x = new THREE.Vector3().crossVectors(UP, normal).normalize();
  const y = new THREE.Vector3().crossVectors(normal, x);
  wall.quaternion.setFromRotationMatrix(_m.makeBasis(x, y, normal));
  wall.position.copy(position).addScaledVector(normal, 0.004);
  wall.scale.set(AR_BOARD_SCALE, AR_BOARD_SCALE, 0.04);
  wall.visible = true;
  reticle.visible = false;
  revealElapsed = 0;
  placed = true;
  show($('scan-ui'), false);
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
    const viewer = space && frame.getViewerPose(space);
    let hit = { status: 'searching' };
    if (viewer) {
      _viewerPosition.copy(viewer.transform.position);
      const results=frame.getHitTestResults(hitSource);
      function* candidates(){
        for(const result of results){
          const pose=result.getPose(space);
          if(!pose)continue;
          const matrix=pose.transform.matrix;
          _m.fromArray(matrix);
          _hitPosition.setFromMatrixPosition(_m);
          _hitNormal.setFromMatrixColumn(_m,1);
          yield {position:_hitPosition,normal:_hitNormal,matrix};
        }
      }
      hit=chooseWall(candidates(),_viewerPosition);
      if(hit.matrix){
        reticle.matrix.fromArray(hit.matrix);
        reticle.matrixWorldNeedsUpdate=true;
      }
    }
    reticle.visible = hit.status === 'wall';
    const hint = wallHint(hit);
    if ($('hint').textContent !== hint) $('hint').textContent = hint;
    const locked=wallLock.update(hit,t);
    show($('wall-progress'),hit.status==='wall');
    $('wall-progress').value=wallLock.progress(t);
    if(locked)revealWallGame(hit);
  }

  if (placed) {
    if (revealElapsed < REVEAL_TIME) {
      revealElapsed = Math.min(REVEAL_TIME, revealElapsed + Math.min(dt, 0.1));
      const progress = 1 - (1 - revealElapsed / REVEAL_TIME) ** 3;
      wall.scale.z = THREE.MathUtils.lerp(0.04, AR_BOARD_SCALE, progress);
      if (revealElapsed === REVEAL_TIME) setPlacingUI(false);
      if (level === 1) view.update(game, Math.min(dt, 0.1), t / 1000);
    } else if (level === 2) {
      updateClimb(Math.min(dt, 0.08), t / 1000);
    } else {
      const { target, launch } = controls.read(dt);
      step(game, dt, target, launch);
      updateHUD(layerTimer.advance(game, Math.min(dt, 0.1)));
      view.update(game, Math.min(dt, 0.1), t / 1000);
      if (game.state === 'won') {
        nextLevelTimer += Math.min(dt, 0.1);
        if (nextLevelTimer >= 0.62) beginClimb();
      }
    }
  }

  renderer.render(scene, camera);
});

let shown = {};
function updatePhaseHUD() {
  const back = game.layer === BACK;
  $('phase-ui').classList.toggle('back', back);
  $('phase-current').textContent = back ? 'Bak við vegginn' : 'Fyrir framan vegginn';
  $('phase-counts').textContent = 'Fyrir framan: ' + game.remaining[0] + ' · Bak við: ' + game.remaining[1];
  shown.layer = game.layer;
  shown.front = game.remaining[0];
  shown.back = game.remaining[1];
}
function updateFlipCue(state) {
  if (shown.cue === state) return;
  shown.cue = state;
  $('phase-ui').classList.toggle('warning', state === 'warning');
  $('flip-cue').textContent = state === 'warning' ? 'Skiptir bráðum…'
    : state === 'last-side' ? 'Síðustu kubbarnir eru hér' : 'Skiptir sjálfkrafa';
}

function updateHUD(cue) {
  if (shown.layer !== game.layer || shown.front !== game.remaining[0] ||
      shown.back !== game.remaining[1]) updatePhaseHUD();
  updateFlipCue(cue);
  if (shown.score !== game.score) $('score').textContent = shown.score = game.score;
  if (shown.lives !== game.lives) {
    shown.lives = game.lives;
    $('lives').innerHTML = [0, 1, 2].map((i) => `<i class="${i < game.lives ? '' : 'gone'}"></i>`).join('');
  }
  show($('serve-hint'), game.state === 'serve');
  if (game.state === 'lost' && $('end').classList.contains('hidden')) {
    updatePhaseHUD();
    $('end-title').textContent = 'Leik lokið';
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
