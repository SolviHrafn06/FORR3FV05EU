# Kubbabrjótur AR

**Sölvi Hrafn Pétursson · FORR3FV05EU · Tækniskólinn**

Kubbabrjótur is a two-level AR game that plays on a real wall. First you break the bricks; then ledges pop out from the same surface and a small dinosaur climbs to the egg.

## How to play

| Level | On a phone | On a keyboard |
|---|---|---|
| **1. Kubbabrjótur** | Drag to move the paddle and tap to serve. | **← / →** or **A / D** to move, **Space** to serve. |
| **2. Risaeðlan** | Hold **← / →** to move and tap **Hoppa** with your other thumb. | **← / →** or **A / D** to move; **Space**, **↑**, or **W** to jump. |

Clear 20 bricks on each side of the wall. Only the bright layer can be hit. During a rally, the ball switches sides at a random interval of 4.5–8 seconds, with a brief **Skiptir bráðum…** warning. Once one side is clear, the ball stays on the side with bricks. The top row takes two hits. You have three lives for Breakout. After the last brick, the climb starts automatically with no second scan. Jump up through the ledges and land on top of them. The flag halfway up is a checkpoint; falling returns you there rather than restarting Breakout. Reach the golden egg to finish both levels.

Graphics: rounded glossy bricks with clearcoat and environment reflections, soft shadows cast onto the real wall (a ShadowMaterial catcher), a glowing ball with a trail and its own light, particle bursts when bricks break, bricks popping in on placement and a paddle that squashes on each hit. Level 2 adds raised mossy ledges, an animated low-poly dinosaur, a checkpoint flag, and a floating egg. The 3D pieces are made in code.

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
| `src/layer-timer.js` | Random wall switches and the advance warning |
| `src/controls.js` | Drag to move the paddle, tap to serve, keyboard |
| `src/platformer.js` | Ledge layout, jump physics, checkpoint, and goal |
| `src/platform-scene.js` | Ledge reveal, dinosaur model and animation, and egg |
| `src/platform-controls.js` | Keyboard and two-thumb touch controls |
| `test/` | Breakout, climb, wall detection and Launch URL tests (`npm test`) |

## Run on your computer (no AR)

```
npm ci
npm run dev
```
Open http://localhost:5173 and press **Prófa án AR**. Both levels work in this mode; only the camera and wall detection are skipped.

## Testing on iPhone through the VS Code tunnel

1. Keep your existing `VITE_LAUNCH_KEY` in `.env`. In the Variant Launch dashboard, authorize the exact HTTPS tunnel hostname.
2. Run `npm run build` from this folder. Keep Live Server / port forwarding active on port 5500. If Live Server serves the repository root, the game is at `/Verkefni%205/dist/` on your HTTPS tunnel. If it serves only this folder, the path is `/dist/`.
3. Open that built page on the PC and scan the **Launch AR** QR with the iPhone camera. Tap the Launch card, then **Byrja AR** in the viewer. The page only shows a QR for a Variant Launch link; the phone scanner does not accept a plain game URL. For a dashboard-generated Launch Code, set `VITE_LAUNCH_CODE_URL` in `.env` to its link and rebuild. `VITE_AR_TEST_URL` sets the phone-accessible target when the desktop page is opened on localhost.
4. If Microsoft shows a Dev Tunnel warning, tap **Continue**. The Launch viewer must be able to reach the forwarded game as well. If the interstitial or sign-in prevents it, use a Launch-authorized HTTPS host/tunnel reachable from the viewer. No tunnel permission is changed by this game.

## How placement works

Point the camera at a flat, well-lit wall about 2-5 metres away. Hold steady for a moment and the board emerges automatically. Ground, tables, steeply angled surfaces, out-of-range hits, and unstable tracking do not start the game. Tap **Færa** to scan another wall without restarting the current level. **Prófa án AR** still opens desktop preview.

The game uses plane hit-tests, gravity alignment, and a hold-steady check rather than image recognition. A vertical plane can also be a door or another upright flat surface. The phone must actually report a vertical plane; blank glossy walls are harder to track. Try a wall with some detail, and move the phone gently to help tracking before holding steady.

## Libraries and testing

- [Three.js](https://threejs.org/) for 3D rendering, [WebXR](https://www.w3.org/TR/webxr/) for wall placement, and [Variant Launch](https://launch.variant3d.com/) for the iPhone handoff.
- [node-qrcode](https://github.com/soldair/node-qrcode) draws the Launch QR. [Vite](https://vite.dev/) builds the app.
- Run `npm test` to check the rules. The climb test plays all seven jumps and checks the checkpoint. Both levels can be tried in desktop preview; test wall tracking separately on a phone.
