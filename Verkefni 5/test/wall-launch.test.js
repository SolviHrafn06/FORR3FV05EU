import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { checkWall, chooseWall, createWallLock } from '../src/wall-placement.js';
import { getLaunchLink, launchTarget, variantLaunchCode } from '../src/launch-link.js';

const v = (x, y, z) => new Vector3(x, y, z);
const eye = v(0, 0, 0);
const vertical = v(0, 0, 1);
const at = (z, normal = vertical) => checkWall(v(0, 0, -z), normal, eye);

test('wall placement refuses floors, slopes, missing poses and out-of-range hits', () => {
  assert.equal(at(4, v(0, 1, 0)).status, 'not-wall');
  assert.equal(at(4, v(0, 0.5, 1)).status, 'not-wall');
  assert.equal(at(1.99).status, 'too-close');
  assert.equal(at(5.01).status, 'too-far');
  assert.equal(at(2).status, 'wall');
  assert.equal(at(5).status, 'wall');
  assert.equal(checkWall(null, vertical, eye).status, 'searching');
  assert.equal(checkWall(eye, v(0, 0, 0), eye).status, 'searching');
});

test('wall normal faces camera and one stable wall locks after 650 ms', () => {
  const hit = at(4, v(0, 0, -1));
  assert.ok(hit.normal.distanceTo(vertical) < 1e-9);
  const lock = createWallLock();
  for (const t of [0, 130, 260, 390, 520]) assert.equal(lock.update(hit, t), false);
  assert.equal(lock.update(hit, 650), true);
  lock.reset();
  assert.equal(lock.update(hit, 666), false);
});

test('moving the aim, a floor hit and stale frames all reset the wall lock', () => {
  const lock = createWallLock();
  for (const t of [0, 150, 300, 450, 600]) assert.equal(lock.update(at(4), t), false);
  assert.equal(lock.update(checkWall(v(0.25, 0, -4), vertical, eye), 660), false);
  assert.equal(lock.update(at(4, v(0, 1, 0)), 700), false);
  for (const t of [720, 850, 980, 1110, 1240, 1500]) assert.equal(lock.update(at(4), t), false);
});

test('QR uses the SDK handoff for the tunnel target, not a localhost or raw game URL', () => {
  const tunnel = 'https://tunnel.example/game/';
  const local = 'http://127.0.0.1:5500/game/';
  const launch = 'https://launchar.app/launch/Example1';
  assert.equal(launchTarget(local, tunnel), tunnel);
  assert.equal(launchTarget(tunnel, 'https://another.example/'), tunnel);
  assert.equal(launchTarget(local, 'http://192.168.0.4/game/'), null);
  assert.equal(getLaunchLink(tunnel, { getLaunchUrl: (url) => { assert.equal(url, tunnel); return launch; } }, null, null, local), launch);
  assert.equal(getLaunchLink(tunnel, { getLaunchUrl: () => tunnel }, null, null, local), null);
  assert.equal(getLaunchLink(tunnel, null, null, { launchUrl: launch }, local), null);
  assert.equal(getLaunchLink(tunnel, null, null, { launchUrl: launch }, tunnel), launch);
  assert.equal(getLaunchLink(tunnel, null, launch, null, local), launch);
});


test('QR accepts only Variant Launch URLs and upgrades provider http links', () => {
  assert.equal(variantLaunchCode('http://launchar.app/launch/Example1?url=https%3A%2F%2Fgame.example'), 'https://launchar.app/launch/Example1?url=https%3A%2F%2Fgame.example');
  for (const url of ['https://game.example/dist/', 'https://launchar.app/sdk/v1', 'https://launchar.app.example/launch/Example1', 'https://launchar.app@game.example/launch/Example1']) {
    assert.equal(variantLaunchCode(url), null);
  }
});

test('a floor hit does not hide the first usable wall hit later in the frame',()=>{
  const camera=new Vector3(0,1,0);
  const floor={position:new Vector3(0,0,-1),normal:new Vector3(0,1,0)};
  const close={position:new Vector3(0,1,-1),normal:new Vector3(0,0,1)};
  const wall={position:new Vector3(0,1,-3),normal:new Vector3(0,0,1),matrix:'wall'};
  assert.equal(chooseWall([floor,close,wall],camera).matrix,'wall');
  assert.equal(chooseWall([floor,close],camera).status,'not-wall');
  assert.equal(chooseWall([],camera).status,'searching');
});

test('wall-lock progress grows and resets on an invalid hit',()=>{
  const lock=createWallLock(),wall={status:'wall',position:new Vector3(0,1,-3),normal:new Vector3(0,0,1)};
  for(const t of [0,100,200,300])lock.update(wall,t);
  assert.ok(lock.progress(300)>.4&&lock.progress(300)<.5);
  lock.update({status:'not-wall'},350);
  assert.equal(lock.progress(350),0);
});
