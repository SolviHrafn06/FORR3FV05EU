# Kubbabrjótur AR

Point your phone at a wall and a 3D breakout game appears on it. Drag anywhere on the screen to move the paddle, tap to serve, break all 40 bricks. The top row takes two hits. You have 3 lives.

Graphics: rounded glossy bricks with clearcoat and environment reflections, soft shadows cast onto the real wall (a ShadowMaterial catcher), a glowing ball with a trail and its own light, particle bursts when bricks break, bricks popping in on placement and a paddle that squashes on each hit.

Built with Three.js + WebXR (hit-test, dom-overlay). On iPhone it runs inside **Variant Launch** (an App Clip that adds WebXR to iOS). Android Chrome runs it natively.

## Files

| File | What it does |
|---|---|
| `index.html` | UI and loading the Launch SDK |
| `src/main.js` | Renderer, AR session, automatic wall placement, game loop, HUD |
| `src/wall-placement.js` | Checks vertical planes, 2-5 m range and tracking stability |
| `src/launch-ui.js` | Renders the Variant Launch handoff as a QR code locally |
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

## Testing on iPhone through the VS Code tunnel

1. Keep your existing `VITE_LAUNCH_KEY` in `.env`. In the Variant Launch dashboard, authorize the exact HTTPS tunnel hostname.
2. Run `npm run build` from this folder. Keep Live Server / port forwarding active on port 5500. If Live Server serves the repository root, the game is at `/Verkefni%205/dist/` on your HTTPS tunnel. If it serves only this folder, the path is `/dist/`.
3. Open that built page on the PC and scan the **Launch AR** QR with the iPhone camera. Tap the Launch card, then **Byrja AR** in the viewer. The page only shows a QR for a Variant Launch link; the phone scanner does not accept a plain game URL. For a dashboard-generated Launch Code, set `VITE_LAUNCH_CODE_URL` in `.env` to its link and rebuild. `VITE_AR_TEST_URL` sets the phone-accessible target when the desktop page is opened on localhost.
4. If Microsoft shows a Dev Tunnel warning, tap **Continue**. The Launch viewer must be able to reach the forwarded game as well. If the interstitial or sign-in prevents it, use a Launch-authorized HTTPS host/tunnel reachable from the viewer. No tunnel permission is changed by this game.

## How placement works

Point the camera at a flat, well-lit wall about 2-5 metres away. Hold steady for a moment and the board emerges automatically. Ground, tables, steeply angled surfaces, out-of-range hits, and unstable tracking do not start the game. Tap **Færa** to scan another wall. **Prófa án AR** still opens desktop preview.

The game uses plane hit-tests, gravity alignment, and a hold-steady check rather than image recognition. A vertical plane can also be a door or another upright flat surface. The phone must actually report a vertical plane; blank glossy walls are harder to track. Try a wall with some detail, and move the phone gently to help tracking before holding steady.
