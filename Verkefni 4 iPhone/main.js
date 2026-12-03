import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { XREstimatedLight } from 'three/addons/webxr/XREstimatedLight.js';
import { ARButton } from 'three/addons/webxr/ARButton.js';
import { setupHands } from './hands.js';
import { launchReady } from './launch.js';

// SDK þarf að vera tilbúið áður en við athugum WebXR í Launch Viewer.
const launchState = await launchReady;

const $ = id => document.getElementById(id);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.01, 30);
camera.position.set(0.35, 0.27, 0.55);
camera.lookAt(0, 0.08, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local');
$('scene').append(renderer.domElement);

const ambient = new THREE.HemisphereLight(0xffffff, 0x526c7d, 2);
const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -0.4, right: 0.4, top: 0.4, bottom: -0.4, near: 0.01, far: 3 });
sun.shadow.bias = -0.001;
scene.add(ambient, sun, sun.target);

const placed = new THREE.Group();
scene.add(placed);
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.4 }));
shadow.receiveShadow = true;
placed.add(shadow);
const reticle = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.075, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }));
reticle.matrixAutoUpdate = false;
reticle.visible = false;
scene.add(reticle);

let mixer, action;
function setPlaying(playing) {
  if (!action || action.paused === !playing) return;
  if (!action.isRunning()) action.play();
  action.paused = !playing;
  $('model-status').textContent = playing ? 'Hreyfing í gangi' : 'Hreyfing stöðvuð';
  $('play').setAttribute('aria-pressed', String(playing));
  $('pause').setAttribute('aria-pressed', String(!playing));
}
$('play').onclick = () => setPlaying(true);
$('pause').onclick = () => setPlaying(false);
const stopHands = setupHands(setPlaying);

new GLTFLoader().load('Models/kyogre/kyogre.glb', gltf => {
  const model = gltf.scene;
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  model.scale.setScalar(0.35 / Math.max(size.x, size.y, size.z));
  box.setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  model.position.set(-center.x, -box.min.y + 0.02, -center.z);
  model.traverse(object => { if (object.isMesh) { object.castShadow = true; object.frustumCulled = false; } });
  placed.add(model);
  const clip = gltf.animations.find(clip => clip.name === 'Attack_Ranged') ?? gltf.animations[0];
  if (!clip) { $('model-status').textContent = 'Líkanið inniheldur enga hreyfingu.'; return; }
  mixer = new THREE.AnimationMixer(model);
  action = mixer.clipAction(clip);
  setPlaying(false);
  for (const id of ['play', 'pause', 'camera']) $(id).disabled = false;
  // Ljósmynd af sama 3D líkani er tekin einu sinni fyrir TCG spilið.
  positionLight();
  renderer.render(scene, camera);
  $('portrait').src = renderer.domElement.toDataURL('image/png');
  const button = ARButton.createButton(renderer, {
    requiredFeatures: ['local', 'hit-test'], optionalFeatures: ['light-estimation', 'dom-overlay'],
    domOverlay: { root: $('overlay') }
  });
  button.removeAttribute('style');
  button.hidden = !!launchState?.launchRequired;
  const labels = { 'START AR': 'Opna í AR', 'STOP AR': 'Hætta í AR', 'AR NOT SUPPORTED': 'AR ekki í boði', 'AR NOT ALLOWED': 'AR aðgangi hafnað', 'WEBXR NOT AVAILABLE': 'AR ekki í boði', 'AR NEEDS HTTPS': 'AR þarf HTTPS' };
  const translate = () => {
    const label = button.textContent;
    if (!labels[label]) return;
    button.textContent = labels[label];
    if (button.tagName === 'BUTTON') button.disabled = !['START AR', 'STOP AR'].includes(label);
    if (label === 'AR NOT SUPPORTED' || label === 'WEBXR NOT AVAILABLE') $('ar-status').textContent = 'Þessi vafri styður ekki AR. Þú getur samt skoðað líkanið og notað handastjórnun.';
  };
  new MutationObserver(translate).observe(button, { childList: true });
  translate();
  $('ar').append(button);
}, event => {
  if (event.total) $('model-status').textContent = `Sæki 3D líkanið… ${Math.round(event.loaded / event.total * 100)}%`;
}, error => {
  console.error(error);
  $('model-status').textContent = 'Gat ekki sótt líkanið. Athugaðu nettenginguna og opnaðu síðuna með vefþjóni.';
  $('ar-status').textContent = 'Líkanið þarf að hlaðast áður en þú opnar AR. Endurhladdu síðuna til að reyna aftur.';
});

let hitSource = null, estimated = false;
const light = new XREstimatedLight(renderer);
light.directionalLight.visible = false;
light.addEventListener('estimationstart', () => {
  estimated = true;
  ambient.visible = false;
  scene.add(light);
  scene.environment = light.environment;
});
light.addEventListener('estimationend', () => {
  estimated = false;
  ambient.visible = true;
  scene.remove(light);
  scene.environment = null;
});

renderer.xr.addEventListener('sessionstart', async () => {
  stopHands();
  placed.visible = false;
  $('overlay').hidden = false;
  const session = renderer.xr.getSession();
  session.addEventListener('select', () => {
    if (!reticle.visible) return;
    reticle.matrix.decompose(placed.position, placed.quaternion, placed.scale);
    placed.visible = true;
  });
  try {
    hitSource = await session.requestHitTestSource({ space: await session.requestReferenceSpace('viewer') });
  } catch (error) {
    $('ar-status').textContent = `Gat ekki ræst AR staðsetningu. Opnaðu AR aftur til að reyna aftur. ${error.message}`;
    await session.end();
  }
});
renderer.xr.addEventListener('sessionend', () => {
  hitSource?.cancel(); hitSource = null;
  reticle.visible = false; placed.visible = true;
  placed.position.set(0, 0, 0); placed.quaternion.identity(); placed.scale.setScalar(1);
  camera.position.set(0.35, 0.27, 0.55); camera.lookAt(0, 0.08, 0);
  $('overlay').hidden = true;
  resize();
});
$('exit').onclick = () => renderer.xr.getSession()?.end();
$('overlay').addEventListener('beforexrselect', event => event.preventDefault());

const position = new THREE.Vector3();
const direction = new THREE.Vector3();
function positionLight() {
  placed.getWorldPosition(position);
  direction.set(0.4, 1, 0.5).normalize();
  sun.color.set(0xffffff); sun.intensity = 3;
  if (estimated) {
    direction.copy(light.directionalLight.position).normalize();
    sun.color.copy(light.directionalLight.color);
    sun.intensity = light.directionalLight.intensity;
  }
  sun.position.copy(position).addScaledVector(direction, 1);
  sun.target.position.copy(position);
}
const clock = new THREE.Clock();
renderer.setAnimationLoop((time, frame) => {
  mixer?.update(Math.min(clock.getDelta(), 0.1));
  if (frame && hitSource) {
    const hit = frame.getHitTestResults(hitSource)[0];
    const pose = hit?.getPose(renderer.xr.getReferenceSpace());
    reticle.visible = !!pose;
    if (pose) reticle.matrix.fromArray(pose.transform.matrix);
  }
  positionLight();
  renderer.render(scene, camera);
});
function resize() {
  if (renderer.xr.isPresenting) return;
  const width = $('scene').clientWidth, height = $('scene').clientHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}
new ResizeObserver(resize).observe($('scene'));
resize();
