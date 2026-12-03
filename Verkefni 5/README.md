# Kubbabrjótur AR

Point your phone at a wall and a 3D breakout game appears on it. Drag anywhere on the screen to move the paddle, tap to serve, break all 40 bricks. The top row takes two hits. You have 3 lives.

Graphics: rounded glossy bricks with clearcoat and environment reflections, soft shadows cast onto the real wall (a ShadowMaterial catcher), a glowing ball with a trail and its own light, particle bursts when bricks break, bricks popping in on placement and a paddle that squashes on each hit.

Built with Three.js + WebXR (hit-test, dom-overlay). On iPhone it runs inside **Variant Launch** (an App Clip that adds WebXR to iOS). Android Chrome runs it natively.

## Files

| File | What it does |
|---|---|
| `index.html` | UI and loading the Launch SDK |
| `src/main.js` | Renderer, AR session, wall detection, placement, game loop, HUD |
| `src/breakout.js` | Game rules and ball physics (no three.js, testable) |
| `src/scene.js` | 3D graphics, animations and particles |
| `src/controls.js` | Drag to move the paddle, tap to serve, keyboard |
| `test/breakout.test.js` | Rule tests (`npm test`) |

## Run on your computer (no AR)

```
npm install
npm run dev
```
Open http://localhost:5173 and press "Prófa án AR". Arrow keys/A–D + space work too.

## Testing on iPhone

1. Create a project at **launchar.app/register** and copy the SDK key. Check that the plan you pick is free before you sign up.
2. Copy `.env.example` to `.env` and put the key in `VITE_LAUNCH_KEY=`.
3. Start the dev server: `npm run dev`
4. iPhone needs HTTPS. In a second terminal, open a free Cloudflare quick tunnel (no account needed):
   `npx cloudflared tunnel --url http://localhost:5173`
   It prints an address like `https://xxxx.trycloudflare.com`.
5. Add that domain (or `trycloudflare.com`) in the Launch admin under authorised domains.
6. Open the address in Safari on the iPhone → "Opna í AR" → Launch App Clip opens → point at a wall → "Setja hér".

Alternative to the tunnel: `npm run build` and put `dist/` on free static hosting (GitHub Pages, Cloudflare Pages), then authorise that domain.

## How placement works

The hit-test pose's Y axis is the surface normal. If it is roughly horizontal (a wall), the level is placed flat on the wall with its back against it. If the phone only finds a floor or table (Launch may not detect vertical surfaces on every wall), the level stands upright on it facing you, so you can always play.

Plain or white walls are hard for AR tracking. Walls with texture, pictures or posters work better.
