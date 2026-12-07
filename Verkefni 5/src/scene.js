import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { FIELD, BALL_R, PADDLE, BRICK, COLS, ROWS } from './breakout.js';

const PLAY_Z = 0.035;
const BACK_Z = -0.105;
const planeZ = (layer) => layer === 0 ? PLAY_Z : BACK_Z;
const PHASE_COLORS = [0x7ff2ff, 0xc6a2ff];
const BACK_COLORS = ['#e8afff', '#ca96ff', '#b28cff', '#9288ff', '#798aff'];
const ROW_COLORS = ['#ff5d73', '#ff9f43', '#feca57', '#48dbfb', '#6c8cff'];
const TRAIL = 14;
const PARTICLES = 240;

const easeOutBack = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const clamp01 = (v) => Math.min(Math.max(v, 0), 1);

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(110,220,255,.55)');
  g.addColorStop(1, 'rgba(120,200,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildScene() {
  const root = new THREE.Group();

  // Light lives inside the level so shadows fall onto the real wall from the same angle wherever it is placed.
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(0.35, 0.7, 0.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -0.6, right: 0.6, top: 0.5, bottom: -0.5, near: 0.1, far: 3 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0005;
  root.add(sun, sun.target);

  // Invisible except for shadows: lets bricks cast soft shadows onto the real wall in AR.
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), new THREE.ShadowMaterial({ opacity: 0.28 }));
  catcher.receiveShadow = true;
  root.add(catcher);

  // A dark recess sells the depth and keeps the back layer readable over the camera.
  const recess = new THREE.Mesh(
    new THREE.PlaneGeometry(FIELD.halfW * 2 + 0.02, FIELD.halfH * 2 + 0.02),
    new THREE.MeshBasicMaterial({ color: 0x17112e, transparent: true, opacity: 0, depthWrite: false }),
  );
  recess.position.z = BACK_Z - 0.025;
  recess.renderOrder = -2;
  recess.visible = false;
  root.add(recess);
  let depth = PLAY_Z;

  // Frame: side and top rails
  const railMat = new THREE.MeshPhysicalMaterial({ color: 0x23283a, roughness: 0.25, metalness: 0.3, clearcoat: 1 });
  const rail = (w, h, x, y) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.03, 3, 0.008), railMat);
    m.position.set(x, y, PLAY_Z);
    m.castShadow = true;
    root.add(m);
  };
  const t = 0.022;
  rail(t, FIELD.halfH * 2 + t, -FIELD.halfW - t / 2, t / 2);
  rail(t, FIELD.halfH * 2 + t, FIELD.halfW + t / 2, t / 2);
  rail(FIELD.halfW * 2 + t * 2, t, 0, FIELD.halfH + t / 2);

  // Bricks: glossy candy with clearcoat; each has its own material so it can flash on hit.
  const brickGeo = new RoundedBoxGeometry(BRICK.w, BRICK.h, 0.022, 3, 0.007);
  const bricks = [];
  for (let i = 0; i < COLS * ROWS; i++) {
    const row = Math.floor(i / COLS);
    const layer = (row + i % COLS) % 2;
    const color = new THREE.Color((layer === 0 ? ROW_COLORS : BACK_COLORS)[row]);
    const mat = new THREE.MeshPhysicalMaterial({
      color, transparent: true, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15,
      metalness: row === 0 ? 0.55 : 0.05, emissive: color, emissiveIntensity: 0,
    });
    const m = new THREE.Mesh(brickGeo, mat);
    m.castShadow = true;
    m.userData = { color, age: 0, delay: 0, die: 1, flash: 0 };
    root.add(m);
    bricks.push(m);
  }

  const paddle = new THREE.Mesh(
    new RoundedBoxGeometry(PADDLE.w, PADDLE.h, 0.026, 4, PADDLE.h / 2 - 0.001),
    new THREE.MeshPhysicalMaterial({ color: 0xf4f6ff, roughness: 0.2, metalness: 0.4, clearcoat: 1 }),
  );
  paddle.castShadow = true;
  const strip = new THREE.Mesh(new THREE.BoxGeometry(PADDLE.w * 0.7, 0.004, 0.002), new THREE.MeshBasicMaterial({ color: 0x6cf0ff }));
  strip.position.z = 0.0135;
  paddle.add(strip);
  root.add(paddle);

  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(BALL_R, 32, 16),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xbff4ff, emissiveIntensity: 1.6, roughness: 0.2 }),
  );
  ball.castShadow = true;
  const glowMap = glowTexture();
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow.scale.setScalar(BALL_R * 4.5);
  ball.add(glow);
  const ballLight = new THREE.PointLight(0x9fe8ff, 0.08, 0.25, 2);
  ball.add(ballLight);
  root.add(ball);

  // Trail: fading glow sprites at the ball's recent positions
  const trail = [];
  const trailPos = [];
  for (let i = 0; i < TRAIL; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    root.add(s);
    trail.push(s);
  }

  // Particles: one instanced mesh, each shard tinted with its brick's color
  const shards = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.009, 0.009, 0.009),
    new THREE.MeshStandardMaterial({ roughness: 0.4 }),
    PARTICLES,
  );
  shards.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shards.frustumCulled = false;
  const parts = Array.from({ length: PARTICLES }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3() }));
  for (let i = 0; i < PARTICLES; i++) shards.setColorAt(i, new THREE.Color());
  root.add(shards);
  let nextPart = 0;

  const burst = (x, y, z, color, n) => {
    for (let i = 0; i < n; i++) {
      const p = parts[nextPart];
      shards.setColorAt(nextPart, color);
      nextPart = (nextPart + 1) % PARTICLES;
      p.life = 1;
      p.p.set(x + (Math.random() - 0.5) * BRICK.w, y + (Math.random() - 0.5) * BRICK.h, z);
      p.v.set((Math.random() - 0.5) * 0.6, Math.random() * 0.5 + 0.1, Math.random() * 0.35 + 0.05);
      p.w.set(Math.random() * 20, Math.random() * 20, Math.random() * 20);
    }
    shards.instanceColor.needsUpdate = true;
  };

  let paddleKick = 0;
  let shake = 0;
  const dummy = new THREE.Object3D();
  const ballPos = new THREE.Vector3();

  return {
    root,

    // Bricks pop in one by one, rippling out from the centre.
    intro(g) {
      depth = planeZ(g.layer);
      recess.material.opacity = 0;
      paddleKick = 0;
      shake = 0;
      g.bricks.forEach((b, i) => {
        const ud = bricks[i].userData;
        ud.age = 0;
        ud.die = 1;
        ud.flash = 0;
        ud.delay = 0.15 + Math.abs(b.x) * 0.9 + b.row * 0.06;
        bricks[i].position.set(b.x, b.y, planeZ(b.layer));
        bricks[i].material.color.copy(ud.color);
      });
      trailPos.length = 0;
      parts.forEach((p) => (p.life = 0));
    },

    update(g, dt, time) {
      const phaseColor = PHASE_COLORS[g.layer];
      const blend = 1 - Math.exp(-dt * 22);
      depth = THREE.MathUtils.lerp(depth, planeZ(g.layer), blend);
      recess.material.opacity = THREE.MathUtils.lerp(recess.material.opacity, g.layer === 0 ? 0 : 0.82, blend);
      recess.visible = recess.material.opacity > 0.01;
      railMat.emissive.setHex(phaseColor);
      railMat.emissiveIntensity = 0.23;
      strip.material.color.setHex(phaseColor);
      ball.material.emissive.setHex(phaseColor);
      glow.material.color.setHex(phaseColor);
      for (const e of g.events) {
        if (e.type === 'brick') {
          const m = bricks[g.bricks.indexOf(e.brick)];
          if (e.brick.alive) {
            m.userData.flash = 1.5;
            m.material.color.copy(m.userData.color).lerp(new THREE.Color(0xffffff), 0.35); // cracked look
          } else {
            m.userData.die = 0.999;
            burst(e.brick.x, e.brick.y, planeZ(e.brick.layer), m.userData.color, 16);
          }
        } else if (e.type === 'paddle') {
          paddleKick = 1;
        } else if (e.type === 'lose') {
          shake = 1;
        }
      }
      g.events.length = 0;

      g.bricks.forEach((b, i) => {
        const m = bricks[i];
        const ud = m.userData;
        ud.age += dt;
        let s = easeOutBack(clamp01((ud.age - ud.delay) / 0.45));
        if (ud.die < 1) ud.die = Math.max(0, ud.die - dt * 7);
        if (!b.alive) s *= ud.die;
        m.visible = s > 0.001;
        m.scale.set(s, s, s);
        const active = b.layer === g.layer;
        m.material.opacity = active ? 1 : 0.19;
        m.material.depthWrite = active;
        m.castShadow = active && b.layer === 0;
        m.position.z = planeZ(b.layer) + Math.sin(time * 1.6 + b.x * 6 + b.row) * 0.0015; // gentle idle float
        ud.flash *= Math.exp(-dt * 8);
        m.material.emissiveIntensity = ud.flash;
      });

      paddleKick *= Math.exp(-dt * 10);
      shake *= Math.exp(-dt * 6);
      paddle.position.set(g.paddleX + Math.sin(time * 60) * shake * 0.006, PADDLE.y - paddleKick * 0.006, depth);
      paddle.scale.set(1 + paddleKick * 0.08, 1 - paddleKick * 0.25, 1);

      ball.visible = g.state !== 'lost';
      ballPos.set(g.ball.x, g.ball.y, depth);
      ball.position.copy(ballPos);
      const pulse = 1 + Math.sin(time * 6) * 0.08;
      glow.scale.setScalar(BALL_R * 4.5 * pulse);

      if (g.state === 'play') trailPos.unshift(ballPos.clone());
      else trailPos.length = 0;
      trailPos.length = Math.min(trailPos.length, TRAIL);
      trail.forEach((s, i) => {
        const p = trailPos[i];
        s.visible = !!p;
        if (!p) return;
        const k = 1 - i / TRAIL;
        s.position.copy(p);
        s.scale.setScalar(BALL_R * 4 * k);
        s.material.opacity = 0.5 * k;
        s.material.color.setHex(phaseColor);
      });

      for (let i = 0; i < PARTICLES; i++) {
        const p = parts[i];
        if (p.life > 0) {
          p.life -= dt * 1.4;
          p.v.y -= 1.2 * dt;
          p.p.addScaledVector(p.v, dt);
          p.r.x += p.w.x * dt; p.r.y += p.w.y * dt; p.r.z += p.w.z * dt;
        }
        dummy.position.copy(p.p);
        dummy.rotation.copy(p.r);
        dummy.scale.setScalar(Math.max(p.life, 0));
        dummy.updateMatrix();
        shards.setMatrixAt(i, dummy.matrix);
      }
      shards.instanceMatrix.needsUpdate = true;
    },
  };
}
