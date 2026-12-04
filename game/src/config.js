// Deepfield Survey — every tuning number and colour in one place.
// The sector is a fixed 1280x720 logical map; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** The survey ship: thrust, drift and turn rates, and its collision size. */
export const SHIP = {
  radius: 11,
  thrust: 265,
  boostMultiplier: 2.1,
  turnRate: 3.4,
  drag: 0.22,
  maxSpeed: 340,
  brakeDrag: 2.6,
};

/** Starting stores and the mission clock, in seconds of flight. */
export const STORES = { fuel: 100, hull: 100, time: 240 };

/** Fuel burned per second of burn, and scooped per second inside a gas giant's rings. */
export const FUEL = { burn: 2.6, boostBurn: 7.5, scoop: 9, scoopRangePad: 26 };

/** A scan must be held this long, within scanRange of a site's centre. */
export const SCAN = { rangePad: 34, seconds: 2.4 };

/** Asteroids: hull lost on a hit, and the brief grace after one. */
export const ROCK = { damage: 9, grace: 1.1, count: 9 };

/** How many of the sector's sites must be charted for the expedition to succeed. */
export const QUOTA = 5;

/** Site kinds: colour story, survey value range and what a scan can yield. */
export const SITE_KINDS = {
  ocean: { label: 'Ocean world', base: 90, ring: '#7fd4ff' },
  terran: { label: 'Terran world', base: 80, ring: '#9fe8a9' },
  desert: { label: 'Desert world', base: 65, ring: '#ffd98a' },
  ice: { label: 'Ice world', base: 60, ring: '#dff6ff' },
  volcanic: { label: 'Volcanic world', base: 75, ring: '#ff9d6b' },
  gasgiant: { label: 'Gas giant', base: 55, ring: '#e3b7ff' },
  station: { label: 'Derelict station', base: 85, ring: '#c9d4e6' },
  anomaly: { label: 'Anomaly', base: 130, ring: '#ff8ae2' },
};

export const PALETTE = {
  space: '#070b18',
  spaceFar: '#0b1230',
  nebulaA: 'rgba(64, 48, 140, 0.20)',
  nebulaB: 'rgba(16, 90, 120, 0.16)',
  nebulaC: 'rgba(140, 40, 90, 0.12)',
  star: '#dfe9ff',
  ship: '#ffd166',
  shipBody: '#f4f7fb',
  flame: '#ff9f43',
  scan: '#6bf2d5',
  fuel: '#ffb347',
  hull: '#7ee787',
  time: '#8ab8ff',
  data: '#e3b7ff',
  panel: 'rgba(10, 16, 34, 0.82)',
  panelEdge: '#2c3d66',
  text: '#eef3ff',
  muted: '#93a5c9',
  danger: '#ff6b6b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best expedition is kept between visits (this browser only). */
export const BEST_KEY = 'deepfield-survey.best';
