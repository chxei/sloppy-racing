# sloppy racing

An offline, single-player arcade racer for desktop Chrome. Choose **ქა** for Georgian or **EN** for English.

## Play

Open [docs/index.html](docs/index.html) directly in Chrome. On GitHub, download the raw HTML first. This one file contains the game, Three.js, fonts, textures and vehicle sprites. No server or runtime install is needed.

**თამაში** — გახსენით `docs/index.html` Chrome-ში, აირჩიეთ **ქა** და დააჭირეთ **დაწყებას**. დახმარებისთვის დააჭირეთ **H**-ს.

- **Coastal Highway** runs 5.4 km through 19 corners, two tunnels and two bridges.
- **Alpine Mountain Pass** runs 6 km through 27 corners with steep climbs, switchbacks and viaducts.
- Five rivals join every race. Select the track by clicking its picture. Pick the weather, gearbox where offered, shift mode, nitro and police independently.
- The garage has 10 cars and 13 drivetrain configurations. See [vehicle data and calibration](VEHICLES.md) for sources, estimates and measured simulation results.

### Controls

| Keys | Action |
| --- | --- |
| W / ↑, S / ↓ | Accelerate, brake |
| A / ←, D / → | Steer |
| Space | Handbrake |
| E, Q | Shift up, down in manual mode |
| Shift | Hold for nitro, release to conserve charge |
| Esc / P | Pause or resume |
| G | Graphics, weather, camera and sound settings |
| F, F2 | Fullscreen, performance monitor |
| M, H | Sound, help |
| 1–6, ← / → | Select first six cars or browse the entire garage |
| V, drag, wheel | Inspect, orbit, zoom in the garage |
| Arrows, + / − | Rotate and zoom in inspection |
| Enter | Start a race from the garage |

Bindings use physical key locations on English and Georgian keyboards. Use Tab and Enter to operate focused buttons. Camera motion defaults to the browser's reduced-motion preference.

**Cornering.** Brake before the apex. Tap the brake while steering to start a slide, apply throttle to hold it and countersteer to recover. The handbrake gives a larger angle. Sustained contact with the shoulder or barriers costs speed. The corner guide adapts to grip and shows when to brake.

**Shifting.** Automatic control changes gears on the same physical gearbox. Manual control holds the selected gear at the limiter and refuses an over-revving downshift. It engages first at a stop. The K-swap's shift lights start at 10,000 RPM.

**Nitro and police.** A full tank lasts five seconds. Releasing boost allows recharge after a delay. Drifting accelerates recharge. Patrols pursue and intercept without counting in the six-car standings. Being immobilized near a patrol for 2.5 seconds after the opening four seconds adds five seconds and triggers a recovery.

**Records.** The results screen reports three sector splits, previous best and finishing order. Settings and best times use browser localStorage, separated by car, track, gearbox, shift control, weather, nitro and pursuit. Changing weather after launch creates a mixed-weather run. Each location and browser profile can have separate records. Chrome can isolate local files by path. Moving the HTML or clearing browser data may make old records unavailable.

## Development

Node.js 24 and npm are used to build and test. Dependencies are locked. Install them only when modifying the game.

```sh
npm ci
npx playwright install chromium --only-shell
npm run build
npm test
npm run matrix
npm run browser
node tests/visual.js
```

- **Build** bundles JavaScript with esbuild and embeds styles, WOFF2 fonts, WebP images and the third-party notices in the standalone HTML. After changing car models or their order, run `node scripts/sprites.js` before `npm run build` to refresh the garage cards and Canvas 2D sprites. The [scenery art notes](assets/README.md) cover the six background and material images.
- **Unit and regression checks** cover acceleration, top speed, shift safety, drifting, stopping distances, boost, contact, police recovery, record keys and scenery clearance.
- **Race matrix** runs 13 drivetrains × 2 courses × 5 starting conditions × 2 shift modes × 2 nitro states × 2 police states. The driver supplies explicit gear inputs in manual mode. Every entrant must finish all three sectors within 480 simulated seconds. These accelerated races exercise simulation logic without drawing frames.
- **Browser checks** use Playwright Chromium to run the actual build in WebGL 2 and forced Canvas 2D with networking disabled. The checks cover engine signal, language and keyboard input, menus, starting and driving, live settings, resolution changes and a complete fallback race with persistence. They also serve the page from a mocked static project path. The test controls the animation clock and does not measure GPU frame rate.
- **Visual checks** capture front and rear three-quarter views of every garage car and ten course viewpoints across both tracks and all five weather settings. Browser and viewpoint screenshots go into ignored `test-results/`.

### Code map

| Files in `src/` | Responsibility |
| --- | --- |
| `cars.js`, `physics.js` | Vehicle data, torque interpolation, clutch, shifts, load transfer, tire limits and steering |
| `tracks.js`, `race.js` | Road geometry, weather, racing line, police, contact, order and timing |
| `model.js`, `body.js`, `cabin.js`, `fascia.js`, `lenses.js`, `wheel.js` | Vehicle assembly, body profiles, glazing, bumper details, lamp textures and wheels |
| `mesh.js`, `art.js` | Shared geometry, texture helpers and scenery art |
| `world.js`, `render.js`, `showroom.js` | Chunks, instancing, shadows, environment maps, camera, inspection and live graphics |
| `software.js` | 2D projection when WebGL 2 is unavailable |
| `audio.js` | Web Audio voices, boost, sirens, impacts, tire noise and garage preview |
| `main.js`, `ui.js`, `hud.js`, `layout.html`, `style.css` | Frame loop, input, persistence, bilingual menus and instruments |

Simulation advances in 1/120 second steps. Distances are in metres, velocity in m/s and angles in radians. A car's `s` measures progress on the road and `x` is lateral displacement. Camera and rendering read the same road samples used for contact and cornering. Keyboard, AI and test drivers supply control inputs to the same simulation. No online services or multiplayer are used.

### Graphics and limits

Performance reduces render size, shadows, distance, sampling and particles. Automatic adapts WebGL race resolution from 72% to 100% and restores full resolution in the garage. Quality uses up to 3840 × 2160, higher shadow resolution and multisample antialiasing. F2 shows the actual canvas size and frame rate. A 60 FPS target depends on hardware. Software-rendered Chromium checks cannot establish Windows GPU performance.

Cars are stylized, hand-parameterized meshes with shared construction techniques. The road-relative handling model limits lateral travel, simplifies tires and suspension, and keeps cars moving along the route. Audio is synthesized. Canvas 2D retains the simulation and uses simplified sprites, scenery and a side-view garage. Both courses have fixed layouts.

### GitHub Pages

The publishable directory is `docs/` on `main`. Set Pages to **Deploy from a branch**, **main**, **/docs**. The HTML has no root-relative links or network dependencies. After deployment the browser suite can run against the actual project URL with `npm run browser -- https://chxei.github.io/sloppy-racing/`.

Three.js is distributed under MIT. Barlow Condensed and Noto Sans Georgian are distributed under SIL OFL 1.1. The build carries their notices. Model and manufacturer names identify the vehicles. This project is independent of the manufacturers.
