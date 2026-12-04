// Keyboard and mouse, read as one controls object per step. Arrows or WASD
// fly the ship, E (or F) holds a scan, Shift boosts, S brakes; holding the
// pointer down steers the ship toward it and burns. Enter, Space or a click
// confirms; P or Esc pauses.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const TURN_LEFT = ['ArrowLeft', 'KeyA'];
const TURN_RIGHT = ['ArrowRight', 'KeyD'];
const THRUST = ['ArrowUp', 'KeyW'];
const BRAKE = ['ArrowDown', 'KeyS'];
const SCAN = ['KeyE', 'KeyF'];

export function createInput(canvas, getShip) {
  const held = new Set();
  let actions = 0;
  let pointer = null;

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    if (event.repeat) return;
    held.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointerdown', (event) => {
    actions |= ACTION_CONFIRM;
    pointer = toLogical(event);
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (pointer) pointer = toLogical(event);
  });
  const release = () => { pointer = null; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  function any(list) {
    return list.some((code) => held.has(code));
  }

  /** The controls for one step: { turn, thrust, boost, brake, scan }. */
  function controls() {
    let turn = 0;
    if (any(TURN_LEFT)) turn -= 1;
    if (any(TURN_RIGHT)) turn += 1;
    let thrust = any(THRUST);
    if (pointer && getShip) {
      const ship = getShip();
      const wanted = Math.atan2(pointer.y - ship.y, pointer.x - ship.x);
      let diff = wanted - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) > 0.06) turn = diff > 0 ? 1 : -1;
      thrust = true;
    }
    return {
      turn,
      thrust,
      boost: held.has('ShiftLeft') || held.has('ShiftRight'),
      brake: any(BRAKE),
      scan: any(SCAN),
    };
  }

  /** Actions pressed since the last call, as ACTION_* bits; reading clears them. */
  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  return { controls, takeActions };
}
