import { BACK, FRONT, switchLayer } from './breakout.js';

export const MIN_FLIP_SECONDS = 4.5;
export const MAX_FLIP_SECONDS = 8;
export const FLIP_WARNING_SECONDS = 1.15;

export function createLayerTimer(random = Math.random) {
  let remaining = null;
  const interval = () => MIN_FLIP_SECONDS + random() * (MAX_FLIP_SECONDS - MIN_FLIP_SECONDS);
  const reset = () => { remaining = null; };

  return {
    reset,
    advance(game, dt) {
      if (game.state !== 'play') {
        reset();
        return 'idle';
      }

      const next = game.layer === FRONT ? BACK : FRONT;
      // Leave the player on the last side with targets instead of switching to empty space.
      if (game.remaining[next] === 0) {
        reset();
        return 'last-side';
      }

      remaining ??= interval();
      if (game.remaining[game.layer] === 0) {
        remaining = Math.min(remaining, FLIP_WARNING_SECONDS);
      }

      remaining = Math.max(0, remaining - dt);
      // If the ball is inside a brick on the other side, wait until it is clear.
      if (remaining === 0 && switchLayer(game)) {
        if (game.remaining[1 - game.layer] === 0) {
          reset();
          return 'last-side';
        }
        remaining = interval();
      }
      return remaining <= FLIP_WARNING_SECONDS ? 'warning' : 'running';
    },
  };
}
