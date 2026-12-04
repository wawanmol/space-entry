// Deepfield Survey — every pixel: the sector map (nebulae, starfield, sites,
// rocks), the ship with its thrust flame and scan pulses, and the instrument
// panels (stores across the top, the discovery log down the right side) plus
// the title, pause and expedition-report screens drawn over the same map.
import { FIELD, FONT, PALETTE, QUOTA, SCAN, SITE_KINDS, STORES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Two tones per site kind: lit face and shadow side. */
const KIND_PAINT = {
  ocean: ['#3f8fe0', '#17456f'],
  terran: ['#57b96a', '#1e5c33'],
  desert: ['#e0aa4e', '#7a5216'],
  ice: ['#cfeef7', '#5d87a0'],
  volcanic: ['#d96b43', '#5f2413'],
  gasgiant: ['#b48ae0', '#4c2a73'],
  station: ['#aebdd2', '#46536b'],
  anomaly: ['#e07fd0', '#5c1e52'],
};

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(trial).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(window.innerWidth * dpr);
    const h = Math.floor(window.innerHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const scale = Math.min(w / FIELD.width, h / FIELD.height);
    ctx.setTransform(scale, 0, 0, scale, (w - FIELD.width * scale) / 2, (h - FIELD.height * scale) / 2);
  }

  function drawBackground(state) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.spaceFar);
    grad.addColorStop(1, PALETTE.space);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const nebulaPaint = [PALETTE.nebulaA, PALETTE.nebulaB, PALETTE.nebulaC, PALETTE.nebulaA];
    for (const neb of state.nebulas) {
      const g = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
      g.addColorStop(0, nebulaPaint[neb.c]);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(neb.x - neb.r, neb.y - neb.r, neb.r * 2, neb.r * 2);
    }
    for (const star of state.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(state.elapsed * (0.6 + star.layer * 0.5) + star.tw);
      ctx.globalAlpha = (0.3 + star.layer * 0.3) * twinkle;
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawSite(site, state) {
    const [lit, shade] = KIND_PAINT[site.kind];
    ctx.save();
    ctx.translate(site.x, site.y);
    // The scan ring the fiction promises: uncharted sites breathe a faint ring.
    if (!site.charted) {
      const pulse = 0.5 + 0.5 * Math.sin(state.elapsed * 2 + site.id);
      ctx.strokeStyle = `rgba(107, 242, 213, ${0.10 + 0.10 * pulse})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, site.radius + SCAN.rangePad * (0.55 + 0.1 * pulse), 0, Math.PI * 2);
      ctx.stroke();
    }
    if (site.kind === 'station') drawStation(site, lit, shade);
    else if (site.kind === 'anomaly') drawAnomaly(site, state);
    else drawPlanet(site, lit, shade, state);
    ctx.restore();

    // Name and kind under the site; charted sites carry the survey mark.
    ctx.textAlign = 'center';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillStyle = site.charted ? PALETTE.scan : PALETTE.text;
    ctx.fillText(site.charted ? `${site.name} ✓` : site.name, site.x, site.y + site.radius + 18);
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(site.charted ? 'charted' : `${SITE_KINDS[site.kind].label} · ${site.value} data`, site.x, site.y + site.radius + 33);
  }

  function drawPlanet(site, lit, shade, state) {
    const r = site.radius;
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.15, 0, 0, r * 1.05);
    g.addColorStop(0, lit);
    g.addColorStop(1, shade);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    if (site.kind === 'gasgiant') {
      ctx.globalAlpha = 0.35;
      for (let i = -2; i <= 2; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : shade;
        ctx.fillRect(-r, i * r * 0.22 - 3, r * 2, r * 0.13);
      }
      ctx.globalAlpha = 1;
    } else if (site.kind === 'ice') {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 3; i += 1) {
        const y = -r * 0.4 + i * r * 0.38;
        ctx.beginPath();
        ctx.moveTo(-r * 0.7, y);
        ctx.lineTo(-r * 0.1, y + r * 0.16);
        ctx.lineTo(r * 0.45, y - r * 0.05);
        ctx.stroke();
      }
    } else if (site.kind === 'volcanic') {
      ctx.fillStyle = '#ffd23e';
      for (let i = 0; i < 4; i += 1) {
        const a = site.hue * 6 + i * 1.7;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Continents and weather: soft blobs seeded by the site's own hue.
      ctx.globalAlpha = 0.30;
      ctx.fillStyle = shade;
      for (let i = 0; i < 4; i += 1) {
        const a = site.hue * 9 + i * 1.93;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * (0.2 + (i % 3) * 0.07), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(r * 0.2, -r * 0.3, r * 0.42, r * 0.13, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (site.kind === 'gasgiant') {
      ctx.strokeStyle = SITE_KINDS.gasgiant.ring;
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.45, r * 0.42, -0.18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // Terminator: the night side, so the sphere reads as a place, not a disc.
    const night = ctx.createLinearGradient(-r, 0, r, 0);
    night.addColorStop(0.55, 'rgba(0,0,0,0)');
    night.addColorStop(1, 'rgba(2,4,12,0.45)');
    ctx.fillStyle = night;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    void state;
  }

  function drawStation(site, lit, shade) {
    ctx.rotate(site.angle * 0.4);
    ctx.fillStyle = shade;
    ctx.fillRect(-site.radius * 1.5, -4, site.radius * 3, 8);
    ctx.fillStyle = '#31517d';
    ctx.fillRect(-site.radius * 1.5, -13, site.radius * 0.9, 18);
    ctx.fillRect(site.radius * 0.6, -13, site.radius * 0.9, 18);
    ctx.fillStyle = lit;
    ctx.beginPath();
    ctx.arc(0, 0, site.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(0, 0, site.radius * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawAnomaly(site, state) {
    const r = site.radius;
    ctx.strokeStyle = SITE_KINDS.anomaly.ring;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i += 1) {
      ctx.globalAlpha = 0.85 - i * 0.22;
      ctx.beginPath();
      ctx.arc(0, 0, r * (0.45 + i * 0.26), state.elapsed * (0.7 + i * 0.3) + i * 2, state.elapsed * (0.7 + i * 0.3) + i * 2 + Math.PI * 1.35);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.5);
    g.addColorStop(0, 'rgba(255, 200, 245, 0.9)');
    g.addColorStop(1, 'rgba(255, 138, 226, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawRock(rock) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.angle);
    ctx.fillStyle = '#6d7688';
    ctx.strokeStyle = '#454e61';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const points = 7;
    for (let i = 0; i < points; i += 1) {
      const a = (i / points) * Math.PI * 2;
      const rr = rock.radius * (0.75 + 0.35 * Math.abs(Math.sin(rock.seed * 20 + i * 2.3)));
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawShip(state) {
    const ship = state.ship;
    // Scan progress: an arc that fills around the site being read.
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    if (state.burning) {
      const flick = 0.8 + 0.35 * Math.sin(state.elapsed * 47);
      const len = (state.boosting ? 26 : 16) * flick;
      const flame = ctx.createLinearGradient(-10, 0, -10 - len, 0);
      flame.addColorStop(0, '#ffe9a8');
      flame.addColorStop(0.4, PALETTE.flame);
      flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-9, -4.5);
      ctx.lineTo(-10 - len, 0);
      ctx.lineTo(-9, 4.5);
      ctx.closePath();
      ctx.fill();
    }
    // The silhouette: a needle nose, swept fins, a survey dish aft.
    ctx.fillStyle = PALETTE.shipBody;
    ctx.strokeStyle = '#20304f';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(-4, -6);
    ctx.lineTo(-11, -13);
    ctx.lineTo(-8, -2);
    ctx.lineTo(-8, 2);
    ctx.lineTo(-11, 13);
    ctx.lineTo(-4, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.arc(3, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.scan;
    ctx.beginPath();
    ctx.arc(-8, 0, 3, Math.PI * 0.6, Math.PI * 1.4);
    ctx.stroke();
    ctx.restore();
    if (state.grace > 0 && Math.floor(state.elapsed * 9) % 2 === 0) {
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.8)';
      ctx.beginPath();
      ctx.arc(ship.x, ship.y, 19, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (state.scooping) {
      ctx.font = `600 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.fuel;
      ctx.fillText('SCOOPING HYDROGEN', ship.x, ship.y - 26);
    }
  }

  function bar(x, y, w, label, value, max, color) {
    ctx.font = `600 11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(label, x, y - 4);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(x, y, w, 9);
    ctx.fillStyle = value / max < 0.25 ? PALETTE.danger : color;
    ctx.fillRect(x, y, w * Math.max(0, Math.min(1, value / max)), 9);
    ctx.font = `600 12px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(String(Math.ceil(value)), x + w + 8, y + 9);
  }

  function drawHud(state, best) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, 52);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 52, FIELD.width, 1.5);
    bar(18, 22, 150, 'FUEL', state.fuel, STORES.fuel, PALETTE.fuel);
    bar(228, 22, 150, 'HULL', state.hull, STORES.hull, PALETTE.hull);
    const t = Math.max(0, Math.ceil(state.timeLeft));
    ctx.font = `600 11px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('WINDOW', 448, 18);
    ctx.font = `700 19px ${FONT}`;
    ctx.fillStyle = t < 45 ? PALETTE.danger : PALETTE.time;
    ctx.fillText(`${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, 448, 40);
    ctx.font = `600 11px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('DATA', 548, 18);
    ctx.font = `700 19px ${FONT}`;
    ctx.fillStyle = PALETTE.data;
    ctx.fillText(String(state.data), 548, 40);
    ctx.font = `600 11px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('CHARTED', 648, 18);
    ctx.font = `700 19px ${FONT}`;
    ctx.fillStyle = PALETTE.scan;
    ctx.fillText(`${state.charted} / ${QUOTA}`, 648, 40);
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Best expedition ${best} data`, FIELD.width - 16, 31);

    // The discovery log: the expedition's story, newest at the bottom.
    const logW = 300;
    const logX = FIELD.width - logW - 14;
    const lines = [];
    ctx.font = `12px ${FONT}`;
    for (const entry of state.log.slice(-5)) {
      for (const line of wrapText(ctx, entry, logW - 20)) lines.push(line);
    }
    const shown = lines.slice(-9);
    const logH = 34 + shown.length * 16;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(logX, 64, logW, logH);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(logX, 64, logW, logH);
    ctx.font = `600 11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.scan;
    ctx.fillText('DISCOVERY LOG', logX + 10, 82);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    shown.forEach((line, i) => ctx.fillText(line, logX + 10, 102 + i * 16));

    ctx.font = `11.5px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('↑/W thrust · ←→/AD turn · Shift boost · S brake · hold E near a site to scan · hold the pointer to steer', 16, FIELD.height - 12);

    if (state.flash) {
      ctx.font = `700 24px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.scan;
      ctx.fillText(`✦ ${state.flash}`, FIELD.width / 2, 92);
    }
  }

  function drawScanArc(state) {
    if (state.scanId < 0) return;
    const site = state.sites[state.scanId];
    if (!site) return;
    ctx.strokeStyle = 'rgba(107, 242, 213, 0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.scan;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius + 9, -Math.PI / 2, -Math.PI / 2 + state.scanProgress * Math.PI * 2);
    ctx.stroke();
    ctx.font = `600 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.scan;
    ctx.fillText(`SCANNING ${Math.floor(state.scanProgress * 100)}%`, site.x, site.y - site.radius - 14);
  }

  function veil(alpha) {
    ctx.fillStyle = `rgba(4, 7, 18, ${alpha})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);
  }

  function drawTitle(state, best) {
    veil(0.45);
    ctx.textAlign = 'center';
    ctx.font = `800 64px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('DEEPFIELD SURVEY', FIELD.width / 2, 268);
    ctx.font = `17px ${FONT}`;
    ctx.fillStyle = PALETTE.scan;
    ctx.fillText(`Chart ${QUOTA} of ${state.sites.length} sites before the survey window closes. Fuel and hull are all you have.`, FIELD.width / 2, 306);
    ctx.font = `15px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Burn to a planet, hold E to scan it, read what the log finds. Gas giants refill your tanks — skim their rings.', FIELD.width / 2, 340);
    ctx.fillText('Farther sites pay more data. Asteroids charge hull. The anomaly pays best of all.', FIELD.width / 2, 366);
    ctx.font = `700 20px ${FONT}`;
    ctx.fillStyle = PALETTE.ship;
    ctx.fillText('Press Enter or click to launch', FIELD.width / 2, 424);
    if (best > 0) {
      ctx.font = `14px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(`Best expedition so far: ${best} data`, FIELD.width / 2, 456);
    }
  }

  function drawPaused() {
    veil(0.5);
    ctx.textAlign = 'center';
    ctx.font = `700 40px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
    ctx.font = `15px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Press P or Enter to resume', FIELD.width / 2, FIELD.height / 2 + 34);
  }

  function drawOver(state, best) {
    veil(0.55);
    const w = 560;
    const x = (FIELD.width - w) / 2;
    const charted = state.sites.filter((s) => s.charted);
    const h = 300 + charted.length * 21;
    const y = (FIELD.height - h) / 2;
    panel(x, y, w, h);
    ctx.textAlign = 'center';
    ctx.font = `800 34px ${FONT}`;
    ctx.fillStyle = state.success ? PALETTE.scan : PALETTE.danger;
    ctx.fillText(state.success ? 'EXPEDITION COMPLETE' : 'EXPEDITION ENDED', FIELD.width / 2, y + 52);
    ctx.font = `14.5px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    wrapText(ctx, state.reason, w - 70).forEach((line, i) => ctx.fillText(line, FIELD.width / 2, y + 84 + i * 20));
    ctx.font = `700 22px ${FONT}`;
    ctx.fillStyle = PALETTE.data;
    ctx.fillText(`${state.data} data · ${state.charted} of ${state.sites.length} sites charted`, FIELD.width / 2, y + 140);
    ctx.font = `13.5px ${FONT}`;
    ctx.textAlign = 'left';
    charted.forEach((site, i) => {
      ctx.fillStyle = PALETTE.scan;
      ctx.fillText(`✓ ${site.name} — ${SITE_KINDS[site.kind].label}`, x + 46, y + 176 + i * 21);
      ctx.textAlign = 'right';
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(`${site.value} data`, x + w - 46, y + 176 + i * 21);
      ctx.textAlign = 'left';
    });
    ctx.textAlign = 'center';
    ctx.font = `13px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Best expedition ${Math.max(best, state.data)} data`, FIELD.width / 2, y + h - 48);
    ctx.font = `700 16px ${FONT}`;
    ctx.fillStyle = PALETTE.ship;
    ctx.fillText('Press Enter or click to fly again', FIELD.width / 2, y + h - 20);
  }

  /** Paint one frame: the map always, the panels in play, the screens over it. */
  function draw(state, screen, best) {
    fit();
    drawBackground(state);
    for (const site of state.sites) drawSite(site, state);
    for (const rock of state.rocks) drawRock(rock);
    for (const p of state.particles) {
      ctx.globalAlpha = 1 - p.life / p.maxLife;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawScanArc(state);
    drawShip(state);
    drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw };
}
