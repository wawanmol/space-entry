// The screenshot scenes behind ?shot=start|play|end. Each one flies the real
// rules forward from a fresh sector with a simple autopilot at the controls —
// steer at the nearest uncharted site, brake into scan range, hold the scan,
// detour to the gas giant when the tanks run low — so every frame is a real
// moment of a real expedition, and the same seed always gives the same frame.
import { SCAN } from './config.js';
import { EVENT_SCAN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const IDLE = { turn: 0, thrust: false, boost: false, brake: false, scan: false };
const PLAY_SECONDS = 40;
const END_SECONDS = 500;

/** Controls that fly the ship at `site` and scan it on arrival. */
function pilotControls(state, site) {
  if (!site) return IDLE;
  const ship = state.ship;
  const dx = site.x - ship.x;
  const dy = site.y - ship.y;
  const gap = Math.hypot(dx, dy) - site.radius;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (gap < SCAN.rangePad - 6) {
    return { turn: 0, thrust: false, boost: false, brake: speed > 14, scan: true };
  }
  let diff = Math.atan2(dy, dx) - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = diff > 0.08 ? 1 : diff < -0.08 ? -1 : 0;
  const wanted = Math.min(235, 45 + gap * 0.55);
  return {
    turn,
    thrust: Math.abs(diff) < 0.6 && speed < wanted,
    boost: false,
    brake: speed > wanted + 70,
    scan: false,
  };
}

/** The site the autopilot wants next: the gas giant when fuel runs low, else the nearest uncharted. */
function pickTarget(state, world) {
  if (state.fuel < 32) {
    const giant = state.sites.find((s) => s.kind === 'gasgiant' && !s.charted);
    if (giant) return giant;
  }
  return world.nearestSite().site;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') return { screen: SCREEN_TITLE, best: 0 };
  const limit = name === 'end' ? END_SECONDS : PLAY_SECONDS;
  let sinceScan = -1;
  for (let t = 0; t < limit; t += 1 / 60) {
    const events = world.step(1 / 60, pilotControls(world.state, pickTarget(world.state, world)));
    if (name === 'play') {
      if (events & EVENT_SCAN) sinceScan = 0;
      // One discovery in the log, tanks partly burned, and the ship already
      // burning toward the next site: the expedition mid-stride.
      if (sinceScan >= 0) {
        sinceScan += 1 / 60;
        if (sinceScan > 1.6) break;
      }
    }
    if (world.state.over) break;
  }
  if (name === 'end') return { screen: SCREEN_OVER, best: world.state.data };
  return { screen: SCREEN_PLAY, best: 0 };
}
