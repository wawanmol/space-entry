// Deepfield Survey — the simulation: one sector of space, a survey ship with
// thrust and drift, eight sites worth reaching, and the stores (fuel, hull,
// time) that make every route a decision. Pure state and rules; the renderer
// only reads it, and input only feeds it a controls object each step.
import { FIELD, FUEL, QUOTA, ROCK, SCAN, SHIP, SITE_KINDS, STORES } from './config.js';
import { pick, range, rangeInt } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_SCAN = 2;
export const EVENT_OVER = 4;
export const EVENT_WARN = 8;

const NAME_HEAD = ['Vir', 'Kel', 'Ost', 'Mar', 'Thu', 'Zei', 'Ano', 'Pel', 'Rhu', 'Cas', 'Ily', 'Vor'];
const NAME_TAIL = ['ara', 'ion', 'eth', 'ora', 'une', 'is', 'ax', 'emi', 'oth', 'aya'];

/** What a completed scan can report, per site kind: the log's voice. */
const FINDINGS = {
  ocean: ['Warm currents under a unbroken swell; plankton blooms glow at the terminator.', 'Islands of black glass, still warm. Something melted this coast from orbit.', 'Tide-locked reefs spell out a perfect spiral. Survey flags it for the next ship.'],
  terran: ['River deltas, cloud streets, one continent of amber grass. Breathable at the poles.', 'Ancient terraces climb the high valley, older than any record we carry.', 'Storm cells the size of moons, and calm green water between them.'],
  desert: ['Glass dunes sing at dawn; the sand is fused clear as bottle glass.', 'A dry sea floor, salt-white, with the ribs of something enormous at its centre.', 'Wind has carved the mesa into a staircase no hand ever cut.'],
  ice: ['Cracks in the ice sheet breathe vapour; the ocean below is dark and moving.', 'Frozen methane falls like slow snow over a plain of blue knives.', 'A geyser throws crystals into orbit; the ship threads the glitter unharmed.'],
  volcanic: ['Lava lakes pulse in time, three beats, rest, three beats. Not geology. Probably.', 'Ash columns carry lightning upward into a sky the colour of rust.', 'Obsidian flows spell a coastline that changes every hour.'],
  gasgiant: ['Bands of ammonia cloud shear past at four hundred knots; the scoop sings.', 'A storm older than our charts turns below, patient as a god.', 'Ring shadows stripe the cloud tops; ice moons thread the gaps.'],
  station: ['A derelict station, cold for a century. Its beacon still knows our callsign.', 'Docking arms folded like a sleeping insect. Salvage crews will want this one.', 'The station log ends mid-sentence. The survey copies everything, twice.'],
  anomaly: ['The anomaly folds starlight into a knot; instruments disagree about its size.', 'For nine seconds the ship clock runs backwards. The log keeps both versions.', 'It answers the scan with our own signal, delayed by exactly one year.'],
};

const SITE_KIND_ORDER = ['ocean', 'terran', 'desert', 'ice', 'volcanic', 'gasgiant', 'station', 'anomaly'];

/** Place the sites: spread over the sector, never crowding each other or the launch point. */
function placeSites(random, start) {
  const kinds = [...SITE_KIND_ORDER];
  for (let i = kinds.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  const usedNames = new Set();
  const sites = [];
  for (let i = 0; i < kinds.length; i += 1) {
    let x = 0;
    let y = 0;
    let ok = false;
    for (let tries = 0; tries < 200 && !ok; tries += 1) {
      x = range(random, 110, FIELD.width - 110);
      y = range(random, 120, FIELD.height - 90);
      ok = Math.hypot(x - start.x, y - start.y) > 240 && sites.every((s) => Math.hypot(x - s.x, y - s.y) > 205);
    }
    let name = pick(random, NAME_HEAD) + pick(random, NAME_TAIL);
    while (usedNames.has(name)) name = pick(random, NAME_HEAD) + pick(random, NAME_TAIL);
    usedNames.add(name);
    const kind = kinds[i];
    const distance = Math.hypot(x - start.x, y - start.y);
    sites.push({
      id: i,
      kind,
      name,
      x,
      y,
      radius: kind === 'gasgiant' ? rangeInt(random, 40, 48) : rangeInt(random, 24, 34),
      value: SITE_KINDS[kind].base + Math.round(distance / 14),
      finding: pick(random, FINDINGS[kind]),
      charted: false,
      hue: random(),
      spin: range(random, -0.05, 0.05),
      angle: range(random, 0, Math.PI * 2),
    });
  }
  return sites;
}

/** The drifting asteroid field: slow rocks on straight courses, wrapping at the edges. */
function placeRocks(random) {
  const rocks = [];
  for (let i = 0; i < ROCK.count; i += 1) {
    const angle = range(random, 0, Math.PI * 2);
    const speed = range(random, 9, 26);
    rocks.push({
      x: range(random, 60, FIELD.width - 60),
      y: range(random, 80, FIELD.height - 60),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: rangeInt(random, 10, 19),
      angle: range(random, 0, Math.PI * 2),
      spin: range(random, -0.5, 0.5),
      seed: random(),
    });
  }
  return rocks;
}

/** Three depths of starfield, fixed for the sector. */
function placeStars(random) {
  const stars = [];
  for (let i = 0; i < 170; i += 1) {
    stars.push({ x: random() * FIELD.width, y: random() * FIELD.height, r: range(random, 0.6, 1.9), layer: rangeInt(random, 0, 2), tw: range(random, 0, Math.PI * 2) });
  }
  return stars;
}

export function createWorld(random) {
  const state = {
    ship: { x: 0, y: 0, vx: 0, vy: 0, angle: -Math.PI / 4 },
    fuel: STORES.fuel,
    hull: STORES.hull,
    timeLeft: STORES.time,
    elapsed: 0,
    data: 0,
    charted: 0,
    sites: [],
    rocks: [],
    stars: [],
    nebulas: [],
    particles: [],
    log: [],
    scanId: -1,
    scanProgress: 0,
    scooping: false,
    burning: false,
    boosting: false,
    grace: 0,
    stranded: 0,
    warned: false,
    over: false,
    success: false,
    reason: '',
    flash: '',
    flashTime: 0,
  };

  function log(text) {
    state.log.push(text);
    if (state.log.length > 9) state.log.shift();
  }

  function reset() {
    state.ship = { x: 118, y: FIELD.height - 118, vx: 0, vy: 0, angle: -Math.PI / 4 };
    state.fuel = STORES.fuel;
    state.hull = STORES.hull;
    state.timeLeft = STORES.time;
    state.elapsed = 0;
    state.data = 0;
    state.charted = 0;
    state.sites = placeSites(random, state.ship);
    state.rocks = placeRocks(random);
    state.stars = placeStars(random);
    state.nebulas = [
      { x: 300, y: 170, r: 260, c: 0 },
      { x: 900, y: 420, r: 300, c: 1 },
      { x: 620, y: 640, r: 220, c: 2 },
      { x: 1080, y: 120, r: 190, c: 0 },
    ];
    state.particles = [];
    state.log = [];
    state.scanId = -1;
    state.scanProgress = 0;
    state.scooping = false;
    state.burning = false;
    state.boosting = false;
    state.grace = 0;
    state.stranded = 0;
    state.warned = false;
    state.over = false;
    state.success = false;
    state.reason = '';
    state.flash = '';
    state.flashTime = 0;
    log(`Expedition launched. Chart ${QUOTA} of ${state.sites.length} sites before the window closes.`);
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = random() * Math.PI * 2;
      const v = range(random, speed * 0.3, speed);
      state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, maxLife: range(random, 0.3, 0.8), color, size: range(random, 1.5, 3.2) });
    }
  }

  function nearestSite() {
    let best = null;
    let bestDist = Infinity;
    for (const site of state.sites) {
      if (site.charted) continue;
      const d = Math.hypot(site.x - state.ship.x, site.y - state.ship.y) - site.radius;
      if (d < bestDist) {
        bestDist = d;
        best = site;
      }
    }
    return { site: best, gap: bestDist };
  }

  function finishScan(site) {
    site.charted = true;
    state.charted += 1;
    state.data += site.value;
    state.scanId = -1;
    state.scanProgress = 0;
    log(`${site.name} charted (+${site.value} data). ${site.finding}`);
    state.flash = `${site.name} charted`;
    state.flashTime = 2.2;
    burst(site.x, site.y, '#6bf2d5', 26, 130);
    if (site.kind === 'station') {
      state.hull = Math.min(STORES.hull, state.hull + 25);
      log('Derelict machine shop coaxed awake: hull patched +25.');
    }
    if (site.kind === 'anomaly') {
      state.hull = Math.max(1, state.hull - 4);
      log('Feedback surge through the scanner: hull -4.');
    }
    if (state.charted >= QUOTA) {
      const bonus = Math.round(state.timeLeft / 2) + Math.round(state.fuel / 2);
      state.data += bonus;
      state.over = true;
      state.success = true;
      state.reason = `Quota met with ${Math.ceil(state.timeLeft)}s and ${Math.round(state.fuel)} fuel to spare. Efficiency bonus +${bonus} data.`;
    }
  }

  function endExpedition(reason) {
    state.over = true;
    state.success = false;
    state.reason = reason;
  }

  /**
   * Advance one fixed step. `controls` is { turn, thrust, boost, brake, scan }.
   * Returns the EVENT_* bits that fired this step.
   */
  function step(dt, controls) {
    let events = 0;
    const ship = state.ship;
    state.elapsed += dt;
    if (state.over) {
      updateParticles(dt);
      return events;
    }
    state.timeLeft -= dt;
    state.grace = Math.max(0, state.grace - dt);
    state.flashTime = Math.max(0, state.flashTime - dt);
    if (state.flashTime === 0) state.flash = '';

    // Flight: turn, burn, drift. Fuel gates the burn; the void keeps the drift.
    ship.angle += controls.turn * SHIP.turnRate * dt;
    const burning = controls.thrust && state.fuel > 0;
    state.burning = burning;
    state.boosting = burning && controls.boost;
    if (burning) {
      const power = SHIP.thrust * (controls.boost ? SHIP.boostMultiplier : 1);
      ship.vx += Math.cos(ship.angle) * power * dt;
      ship.vy += Math.sin(ship.angle) * power * dt;
      state.fuel = Math.max(0, state.fuel - (controls.boost ? FUEL.boostBurn : FUEL.burn) * dt);
      const back = ship.angle + Math.PI;
      state.particles.push({
        x: ship.x + Math.cos(back) * SHIP.radius,
        y: ship.y + Math.sin(back) * SHIP.radius,
        vx: Math.cos(back) * 90 + range(random, -16, 16),
        vy: Math.sin(back) * 90 + range(random, -16, 16),
        life: 0,
        maxLife: range(random, 0.2, 0.45),
        color: controls.boost ? '#ffd166' : '#ff9f43',
        size: range(random, 1.6, 3.4),
      });
    }
    const drag = controls.brake ? SHIP.brakeDrag : SHIP.drag;
    ship.vx -= ship.vx * drag * dt;
    ship.vy -= ship.vy * drag * dt;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // The sector edge is a soft wall: slide along it, kill the outward push.
    if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.max(0, ship.vx); }
    if (ship.x > FIELD.width - SHIP.radius) { ship.x = FIELD.width - SHIP.radius; ship.vx = Math.min(0, ship.vx); }
    if (ship.y < SHIP.radius + 54) { ship.y = SHIP.radius + 54; ship.vy = Math.max(0, ship.vy); }
    if (ship.y > FIELD.height - SHIP.radius) { ship.y = FIELD.height - SHIP.radius; ship.vy = Math.min(0, ship.vy); }

    // Rocks drift and wrap; a meeting costs hull and a knock.
    for (const rock of state.rocks) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.angle += rock.spin * dt;
      if (rock.x < -30) rock.x = FIELD.width + 30;
      if (rock.x > FIELD.width + 30) rock.x = -30;
      if (rock.y < 40) rock.y = FIELD.height + 10;
      if (rock.y > FIELD.height + 30) rock.y = 50;
      if (state.grace <= 0 && Math.hypot(rock.x - ship.x, rock.y - ship.y) < rock.radius + SHIP.radius - 2) {
        state.hull -= ROCK.damage;
        state.grace = ROCK.grace;
        const away = Math.atan2(ship.y - rock.y, ship.x - rock.x);
        ship.vx = Math.cos(away) * 170;
        ship.vy = Math.sin(away) * 170;
        burst(ship.x, ship.y, '#ff6b6b', 18, 150);
        log(`Asteroid strike. Hull at ${Math.max(0, Math.round(state.hull))}.`);
        events |= EVENT_HIT;
        if (state.hull <= 0) {
          state.hull = 0;
          endExpedition('The hull gave out among the rocks. The beacon carries the log home.');
          events |= EVENT_OVER;
        }
      }
    }

    // Scooping: a gas giant's upper air is fuel, free for the skimming.
    state.scooping = false;
    for (const site of state.sites) {
      if (site.kind !== 'gasgiant') continue;
      const gap = Math.hypot(site.x - ship.x, site.y - ship.y) - site.radius;
      if (gap < FUEL.scoopRangePad && state.fuel < STORES.fuel) {
        state.scooping = true;
        state.fuel = Math.min(STORES.fuel, state.fuel + FUEL.scoop * dt);
      }
    }

    // Scanning: hold position near an uncharted site and hold the scan key.
    const near = nearestSite();
    if (controls.scan && near.site && near.gap < SCAN.rangePad) {
      if (state.scanId !== near.site.id) {
        state.scanId = near.site.id;
        state.scanProgress = 0;
      }
      state.scanProgress += dt / SCAN.seconds;
      if (state.scanProgress >= 1) {
        finishScan(near.site);
        events |= EVENT_SCAN;
        if (state.over) events |= EVENT_OVER;
      }
    } else {
      state.scanId = -1;
      state.scanProgress = Math.max(0, state.scanProgress - dt * 2);
    }

    // Warnings and endings.
    if (!state.warned && (state.fuel < 25 || state.timeLeft < 45)) {
      state.warned = true;
      log(state.fuel < 25 ? 'Fuel reserve low. A gas giant can refill the tanks.' : 'The survey window is closing.');
      events |= EVENT_WARN;
    }
    if (!state.over && state.timeLeft <= 0) {
      state.timeLeft = 0;
      endExpedition(state.charted >= QUOTA ? '' : `The window closed with ${state.charted} of ${QUOTA} sites charted. The sector keeps its secrets.`);
      if (state.charted >= QUOTA) state.success = true;
      events |= EVENT_OVER;
    }
    if (!state.over && state.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 8) {
      state.stranded += dt;
      if (state.stranded > 2) {
        endExpedition('Tanks dry, the ship drifts silent. The log is the rescue beacon now.');
        events |= EVENT_OVER;
      }
    } else {
      state.stranded = 0;
    }

    for (const site of state.sites) site.angle += site.spin * dt;
    updateParticles(dt);
    return events;
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        state.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  /** Advance only the scenery (clock, slow site spins, particles): the title screen's idle sky. */
  function ambient(dt) {
    state.elapsed += dt;
    for (const site of state.sites) site.angle += site.spin * dt;
    updateParticles(dt);
  }

  reset();
  return { state, reset, step, nearestSite, ambient };
}
