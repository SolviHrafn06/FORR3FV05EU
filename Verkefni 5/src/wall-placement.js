import { Vector3 } from 'three';

export const WALL_MIN = 2;
export const WALL_MAX = 5;
const MAX_NORMAL_Y = Math.sin(15 * Math.PI / 180);
const STABLE_MS = 650;
const MIN_SAMPLES = 5;
const MAX_DRIFT_METERS = 0.12;
const MIN_NORMAL_DOT = Math.cos(12 * Math.PI / 180);
const MAX_FRAME_GAP_MS = 250;

export function checkWall(position, normal, camera) {
  if (!position || !normal || !camera || normal.lengthSq() < 0.0001) return { status: 'searching' };
  const towardCamera = new Vector3().subVectors(camera, position);
  const distance = towardCamera.length();
  normal = normal.clone().normalize();
  if (!Number.isFinite(distance) || !Number.isFinite(normal.y)) return { status: 'searching' };
  if (Math.abs(normal.y) > MAX_NORMAL_Y) return { status: 'not-wall' };
  if (distance < WALL_MIN) return { status: 'too-close', distance };
  if (distance > WALL_MAX) return { status: 'too-far', distance };
  if (normal.dot(towardCamera) < 0) normal.negate();
  return { status: 'wall', position, normal, distance };
}

// Runtime order is nearest-first. Reject floors without throwing away later wall hits.
export function chooseWall(candidates,camera) {
  let first={status:'searching'};
  for(const {position,normal,matrix} of candidates){
    const hit=checkWall(position,normal,camera);
    if(hit.status==='wall')return {...hit,matrix};
    if(first.status==='searching'&&hit.status!=='searching')first=hit;
  }
  return first;
}

export function createWallLock() {
  let first = null;
  let since = 0;
  let lastAt = 0;
  let samples = 0;
  return {
    reset() { first = null; samples = 0; },
    progress(now) { return first?Math.min(1,(now-since)/STABLE_MS,samples/MIN_SAMPLES):0; },
    update(hit, now) {
      if (hit.status !== 'wall') {
        first = null;
        samples = 0;
        return false;
      }
      if (!first || now - lastAt > MAX_FRAME_GAP_MS || now < lastAt ||
          first.position.distanceTo(hit.position) > MAX_DRIFT_METERS ||
          first.normal.dot(hit.normal) < MIN_NORMAL_DOT) {
        first = { position: hit.position.clone(), normal: hit.normal.clone() };
        since = now;
        samples = 0;
      }
      lastAt = now;
      samples++;
      return samples >= MIN_SAMPLES && now - since >= STABLE_MS;
    },
  };
}
