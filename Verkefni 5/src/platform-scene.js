import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CHECKPOINT, GOAL, LEDGES, STEP_DEPTH, STEP_HEIGHT } from './platformer.js';

const smooth = (v) => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x); };
const material = (color, options = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.78, ...options });
const pine = material(0x28614b), moss = material(0x72c974), dirt = material(0x69433b);
const vein = material(0xa36954), lime = material(0x9edc70), belly = material(0xf0de9c);
const crest = material(0xff9c5c), eye = material(0x111927), ivory = material(0xfef7df);
const beacon = material(0xffcf70, { emissive: 0xe68f2a, emissiveIntensity: 0.5 });

function box(group, w, h, d, material, x, y, z, radius = 0.004) {
  const object = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w * 0.4, h * 0.4, d * 0.4)), material);
  object.position.set(x, y, z);
  object.castShadow = true;
  group.add(object);
  return object;
}

export function buildClimbScene() {
  const root = new THREE.Group();
  root.visible = false;
  const key = new THREE.DirectionalLight(0xfff1cb, 2.25);
  key.position.set(-0.22, 0.47, 0.95);
  key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  Object.assign(key.shadow.camera, { left: -0.68, right: 0.68, top: 0.72, bottom: -0.63, near: 0.1, far: 3 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.006;
  root.add(key, key.target);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.35), new THREE.ShadowMaterial({ opacity: 0.41 }));
  shadow.position.z = 0.001;
  shadow.receiveShadow = true;
  root.add(shadow);

  const ledges = LEDGES.map(({ x, y, w }, i) => {
    const step = new THREE.Group();
    step.position.set(x, y, 0);
    root.add(step);
    box(step, w, STEP_HEIGHT, STEP_DEPTH, dirt, 0, -STEP_HEIGHT / 2, STEP_DEPTH / 2);
    box(step, w, 0.009, STEP_DEPTH, i === GOAL ? beacon : moss, 0, -0.0045, STEP_DEPTH / 2);
    box(step, w * 0.63, 0.012, STEP_DEPTH * 0.76, vein, 0, -0.025, STEP_DEPTH * 0.42);
    for (let k = 0; k < 3; k++) {
      const chip = box(step, 0.013, 0.012 + 0.006 * (k % 2), 0.014, k === 1 ? lime : pine,
        (k - 1) * w * 0.23, -0.008, STEP_DEPTH - 0.003);
      chip.rotation.z = (k - 1) * 0.24;
    }
    return step;
  });

  const pennantMat = material(0x758c9e);
  box(ledges[CHECKPOINT], 0.006, 0.068, 0.007, dirt, -0.087, 0.034, 0.023);
  box(ledges[CHECKPOINT], 0.039, 0.023, 0.008, pennantMat, -0.067, 0.055, 0.023);

  const nest = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.006, 6, 28), dirt);
  nest.rotation.x = -Math.PI / 2;
  nest.position.set(0, 0.008, 0.088);
  ledges[GOAL].add(nest);
  const egg = new THREE.Mesh(new THREE.SphereGeometry(0.024, 16, 12), beacon);
  egg.scale.set(0.85, 1.25, 0.85);
  egg.position.set(0, 0.059, 0.088);
  ledges[GOAL].add(egg);

  const dino = new THREE.Group();
  dino.position.z = 0.09;
  root.add(dino);
  const body = new THREE.Group();
  dino.add(body);
  box(body, 0.064, 0.044, 0.042, pine, -0.012, 0.050, 0);
  box(body, 0.065, 0.030, 0.044, moss, -0.010, 0.061, 0);
  box(body, 0.040, 0.024, 0.010, belly, -0.004, 0.044, 0.022, 0.006);
  box(body, 0.031, 0.050, 0.042, moss, 0.012, 0.073, 0);
  box(body, 0.059, 0.041, 0.045, moss, 0.029, 0.100, 0, 0.009);
  box(body, 0.036, 0.022, 0.045, lime, 0.055, 0.087, 0, 0.006);
  box(body, 0.033, 0.007, 0.042, belly, 0.054, 0.075, 0);
  box(body, 0.012, 0.016, 0.004, ivory, 0.040, 0.104, 0.023);
  box(body, 0.005, 0.009, 0.004, eye, 0.042, 0.103, 0.025);
  box(body, 0.007, 0.005, 0.005, pine, 0.066, 0.092, 0.024);
  const tail = box(body, 0.058, 0.017, 0.028, moss, -0.057, 0.057, -0.004);
  tail.rotation.z = -0.37;
  for (let i = 0; i < 3; i++) {
    const spike = box(body, 0.010, 0.011, 0.018, crest, -0.049 + i * 0.016, 0.072 + i * 0.004, 0);
    spike.rotation.z = Math.PI / 4;
  }
  const legs = [-1, 1].map((sign) => {
    const leg = new THREE.Group();
    leg.position.set(sign * 0.020 - 0.01, 0.041, sign * 0.012);
    body.add(leg);
    box(leg, 0.015, 0.033, 0.018, pine, 0, -0.015, 0);
    box(leg, 0.028, 0.011, 0.021, moss, 0.006, -0.035, 0);
    return leg;
  });

  return {
    root,
    setPreview(preview) { shadow.visible = !preview; },
    update(g, progress, time) {
      ledges.forEach((step, i) => {
        const unfold = smooth((progress - i * 0.064) / 0.46);
        step.visible = unfold > 0.001;
        step.scale.z = Math.max(0.001, unfold);
        step.position.y = LEDGES[i].y - (1 - unfold) * 0.018;
      });
      egg.visible = !g.won;
      egg.position.y = 0.056 + Math.sin(time * 4) * 0.008;
      egg.rotation.y = time * 0.9;
      pennantMat.color.setHex(g.checkpoint >= CHECKPOINT ? 0xffc773 : 0x758c9e);
      const appear = smooth((progress - 0.59) / 0.36);
      dino.visible = appear > 0.001;
      dino.scale.setScalar(Math.max(0.001, appear));
      const moving = g.ground !== null && Math.abs(g.vx) > 0.07;
      dino.position.set(g.x, g.y + (moving ? Math.abs(Math.sin(time * 24)) * 0.004 : 0), 0.09);
      body.scale.x = g.facing;
      tail.rotation.z = -0.37 + Math.sin(time * (moving ? 15 : 4)) * 0.10;
      legs.forEach((leg, i) => {
        leg.rotation.z = moving ? Math.sin(time * 24 + i * Math.PI) * 0.54 : g.ground === null ? (i ? 0.42 : -0.28) : 0;
      });
    },
  };
}
