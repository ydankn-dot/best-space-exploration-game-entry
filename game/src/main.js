// main.js — Starfall Survey: the game loop, the mission state machine and the
// HUD. One fixed step is 1/60 of a second, always, so the same inputs on the
// same seed always fly the same mission. No clock, no network, no random
// numbers outside the seeded world.

import { makeRng } from './random.js';
import { generateReach, WORLD_SEED, RESOURCES } from './world.js';
import { makeShip, stepShip, shipSpeed, distanceTo, SHIP } from './ship.js';
import { makeScan, scannablePlanet, stepScan, scoreDiscovery, SCAN_TICKS } from './scan.js';
import { makeLog, logEntry, logDiscovery, logRefuel, logWarning, logInfo } from './log.js';
import { makeInput, attachInput, keysThrust, wasPressed, endStep } from './input.js';
import { drawSpace } from './render.js';
import { makeAudio, unlockAudio, playScanTick, playDiscovery, playRefuel, playWarning, playLaunch, setThrustHum } from './audio.js';
import { makeAutopilot, autopilotTarget, autopilotThrust } from './demo.js';
import { stageShot } from './shots.js';

const DT = 1 / 60;
const COMPLETION_BONUS = 500;

export function makeGame() {
  const rng = makeRng(WORLD_SEED);
  const world = generateReach(WORLD_SEED, rng);
  const spawn = { x: world.star.x, y: world.star.y + 420 };
  const game = {
    world,
    ship: makeShip(spawn),
    scan: makeScan(),
    log: makeLog(),
    autopilot: makeAutopilot(),
    particles: [],
    tick: 0,
    screen: 'title', // title | playing | paused | report
    credits: 0,
    score: 0,
    banner: null, // {title, sub, untilTick}
    report: null,
    warnedLow: false,
    warnedCritical: false,
    muted: false,
    demo: false,
  };
  logInfo(game.log, 'Survey skiff Kestrel launched from the Veridia gate. Eight worlds to chart.');
  logInfo(game.log, 'Thrust with WASD or arrows. Hold E — or click a world — to scan it in range.');
  return game;
}

function surveyedCount(game) {
  return game.world.planets.filter((p) => p.surveyed).length;
}

function spawnBurst(game, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    game.particles.push({
      x, y,
      vx: Math.cos(a) * (40 + (i % 5) * 22),
      vy: Math.sin(a) * (40 + (i % 5) * 22),
      life: 45, maxLife: 45, size: 2 + (i % 3), color,
    });
  }
}

function stepParticles(game) {
  for (const p of game.particles) {
    p.x += p.vx * DT;
    p.y += p.vy * DT;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life -= 1;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
}

function pushOutOfBodies(game) {
  const ship = game.ship;
  for (const planet of game.world.planets) {
    const dx = ship.x - planet.x;
    const dy = ship.y - planet.y;
    const d = Math.hypot(dx, dy);
    const min = planet.radius + 10;
    if (d < min && d > 0.01) {
      ship.x = planet.x + (dx / d) * min;
      ship.y = planet.y + (dy / d) * min;
      ship.vx *= 0.4;
      ship.vy *= 0.4;
    }
  }
  const star = game.world.star;
  const sdx = ship.x - star.x;
  const sdy = ship.y - star.y;
  const sd = Math.hypot(sdx, sdy);
  if (sd < star.radius + 24 && sd > 0.01) {
    ship.x = star.x + (sdx / sd) * (star.radius + 24);
    ship.y = star.y + (sdy / sd) * (star.radius + 24);
    ship.vx *= 0.3;
    ship.vy *= 0.3;
  }
}

function finishMission(game, complete) {
  const fuelBonus = complete ? Math.round(game.ship.fuel * 2) : 0;
  if (complete) game.score += COMPLETION_BONUS + fuelBonus;
  game.banner = null; // The report screen speaks now, not the banner.
  const surveyed = game.world.planets.filter((p) => p.surveyed);
  game.report = {
    complete,
    surveyed,
    credits: game.credits,
    score: game.score,
    fuelLeft: Math.round(game.ship.fuel),
    tick: game.tick,
    completionBonus: complete ? COMPLETION_BONUS : 0,
    fuelBonus,
  };
  game.screen = 'report';
  logInfo(game.log, complete
    ? `All eight worlds charted. Survey complete — score ${game.score}.`
    : 'Tanks dry. The Kestrel drifts; a rescue tug is on its way. Survey ends here.');
}

export function stepGame(game, input, audio) {
  if (game.screen !== 'playing') return;
  game.tick += 1;

  // Thrust: the pilot's keys, the autopilot, or a clicked beacon.
  let thrust = keysThrust(input);
  if (thrust.x === 0 && thrust.y === 0) {
    if (game.demo) {
      const target = autopilotTarget(game);
      thrust = autopilotThrust(game.ship, target);
      game.ship.beacon = target && target.kind === 'planet'
        ? { x: target.x, y: target.y } : null;
    } else if (game.ship.beacon) {
      const dx = game.ship.beacon.x - game.ship.x;
      const dy = game.ship.beacon.y - game.ship.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 30) game.ship.beacon = null;
      else thrust = autopilotThrust(game.ship, { kind: 'beacon', x: game.ship.beacon.x, y: game.ship.beacon.y });
    }
  } else {
    game.ship.beacon = null;
  }
  stepShip(game.ship, thrust, DT);
  pushOutOfBodies(game);
  setThrustHum(audio, game.ship.thrusting);

  // A click on a world in range starts a scan; E scans the nearest one.
  if (input.click) {
    for (const planet of game.world.planets) {
      if (!planet.surveyed && Math.hypot(input.click.x - planet.x, input.click.y - planet.y) < planet.radius + 26) {
        game.scan.target = planet;
        game.scan.progress = 0;
        break;
      }
    }
    if (!game.scan.target) game.ship.beacon = { x: input.click.x, y: input.click.y };
  }
  const wantScan = wasPressed(input, 'e') || game.demo || game.scan.target !== null;
  const target = scannablePlanet(game.world.planets, game.ship);
  let discovery = null;
  if (wantScan && target) {
    const before = game.scan.progress;
    discovery = stepScan(game.scan, target, game.ship);
    if (game.scan.active && game.scan.progress % 30 === 0 && game.scan.progress !== before) playScanTick(audio);
  } else {
    game.scan.active = false;
    game.scan.progress = 0;
    game.scan.target = null;
  }
  if (discovery) {
    const gained = scoreDiscovery(discovery, game.ship.fuel, game.tick);
    game.credits += discovery.value;
    game.score += gained;
    logDiscovery(game.log, discovery);
    game.banner = {
      title: `DISCOVERED: ${discovery.planet.name.toUpperCase()}`,
      sub: `${discovery.resource.label} · +${discovery.value} cr · score +${gained}`,
      untilTick: game.tick + 300,
    };
    spawnBurst(game, discovery.planet.x, discovery.planet.y, discovery.resource.color, 26);
    playDiscovery(audio);
    if (surveyedCount(game) === game.world.planets.length) {
      finishMission(game, true);
      return;
    }
  }

  // The derelict station: one free refuel for whoever docks with it.
  const station = game.world.station;
  if (!station.used && distanceTo(game.ship, station.x, station.y) < 70) {
    station.used = true;
    game.ship.fuel = Math.min(SHIP.maxFuel, game.ship.fuel + 50);
    logRefuel(game.log);
    game.banner = { title: 'DOCKED: DERELICT K-7', sub: 'Reserve tanks tapped · +50 fuel', untilTick: game.tick + 240 };
    spawnBurst(game, station.x, station.y, '#7fd8ff', 20);
    playRefuel(audio);
  }

  // Fuel warnings, each once, then the drift home.
  if (!game.warnedLow && game.ship.fuel < 30) {
    game.warnedLow = true;
    logWarning(game.log, 'Fuel below 30 — plan the route home or find Derelict K-7.');
    playWarning(audio);
  }
  if (!game.warnedCritical && game.ship.fuel < 12) {
    game.warnedCritical = true;
    logWarning(game.log, 'Fuel critical. Thrust is nearly gone — coast to the nearest world.');
    playWarning(audio);
  }
  if (game.ship.fuel <= 0 && shipSpeed(game.ship) < 8) {
    finishMission(game, false);
    return;
  }

  if (game.banner && game.tick > game.banner.untilTick) game.banner = null;
  stepParticles(game);
  endStep(input);
}

// ---- HUD and screens (DOM) ----

function solClock(tick) {
  const sol = 1 + Math.floor(tick / 3600);
  const within = tick % 3600;
  const hh = String(Math.floor(within / 150)).padStart(2, '0');
  const mm = String(Math.floor((within % 150) / 2.5)).padStart(2, '0');
  return `SOL ${sol} · ${hh}:${mm}`;
}

function updateHud(game, els) {
  els.fuelBar.style.width = `${Math.max(0, game.ship.fuel).toFixed(1)}%`;
  els.fuelBar.classList.toggle('low', game.ship.fuel < 30);
  els.fuelText.textContent = `${Math.floor(game.ship.fuel)} / ${SHIP.maxFuel}`;
  els.creditsText.textContent = `${game.credits} cr`;
  els.surveyText.textContent = `${surveyedCount(game)} / ${game.world.planets.length}`;
  els.clockText.textContent = solClock(game.tick);
  els.scoreText.textContent = `${game.score}`;
  const target = scannablePlanet(game.world.planets, game.ship);
  if (target) {
    els.planetName.textContent = target.name;
    els.planetInfo.textContent = `${target.kind} · ${target.surveyed ? 'surveyed' : 'unsurveyed'} · ${Math.round(distanceTo(game.ship, target.x, target.y))}u away`;
    els.scanHint.textContent = game.scan.active
      ? `SCANNING ${Math.round((game.scan.progress / SCAN_TICKS) * 100)}% — hold position`
      : 'Press E or click the world to scan';
    els.planetPanel.classList.add('in-range');
  } else {
    let nearest = null;
    let best = Infinity;
    for (const p of game.world.planets) {
      if (p.surveyed) continue;
      const d = distanceTo(game.ship, p.x, p.y);
      if (d < best) { best = d; nearest = p; }
    }
    if (nearest) {
      els.planetName.textContent = nearest.name;
      els.planetInfo.textContent = `${nearest.kind} · ${Math.round(best)}u away — fly closer to scan`;
      els.scanHint.textContent = 'Out of scan range';
    } else {
      els.planetName.textContent = 'All worlds surveyed';
      els.planetInfo.textContent = 'Mission complete';
      els.scanHint.textContent = '';
    }
    els.planetPanel.classList.remove('in-range');
  }
  if (game.banner) {
    els.banner.style.display = 'block';
    els.bannerTitle.textContent = game.banner.title;
    els.bannerSub.textContent = game.banner.sub;
  } else {
    els.banner.style.display = 'none';
  }
}

function appendLogEntries(game, els) {
  const shown = Number(els.logList.dataset.shown || 0);
  const entries = game.log.entries;
  for (let i = shown; i < entries.length; i++) {
    const e = entries[i];
    const li = document.createElement('li');
    li.className = `log-${e.kind}`;
    li.textContent = `#${String(e.n).padStart(2, '0')} ${e.text}`;
    els.logList.appendChild(li);
  }
  els.logList.dataset.shown = String(entries.length);
  els.logList.scrollTop = els.logList.scrollHeight;
}

function showReport(game, els) {
  const r = game.report;
  els.reportTitle.textContent = r.complete ? 'SURVEY COMPLETE' : 'SURVEY ENDED — STRANDED';
  els.reportSub.textContent = r.complete
    ? 'All eight worlds of the Veridia Reach are charted. The Kestrel comes home a hero.'
    : 'The tanks ran dry before the Reach was charted. The tug brings the Kestrel home anyway.';
  els.reportRows.innerHTML = '';
  for (const p of game.world.planets) {
    const tr = document.createElement('tr');
    const res = p.surveyed ? RESOURCES[p.resource] : null;
    tr.innerHTML = `<td>${p.name}</td><td>${p.kind}</td><td>${res ? `${res.label} x${p.richness}` : '— not surveyed'}</td><td>${res ? `+${res.value * p.richness} cr` : ''}</td>`;
    els.reportRows.appendChild(tr);
  }
  els.reportScore.innerHTML =
    `<div>Survey credits <b>${r.credits} cr</b></div>` +
    (r.complete ? `<div>Completion bonus <b>+${r.completionBonus}</b></div><div>Fuel bonus <b>+${r.fuelBonus}</b></div>` : '') +
    `<div>Fuel left <b>${r.fuelLeft}</b></div><div>Time <b>${solClock(r.tick)}</b></div>` +
    `<div class="total">FINAL SCORE <b>${r.score}</b></div>`;
  els.reportScreen.style.display = 'flex';
}

function cameraFor(game, view) {
  const camX = Math.max(0, Math.min(game.world.width - view.width, game.ship.x - view.width / 2));
  const camY = Math.max(0, Math.min(game.world.height - view.height, game.ship.y - view.height / 2));
  return { ...view, camX, camY };
}

export function startGame() {
  const canvas = document.getElementById('map');
  const ctx = canvas.getContext('2d');
  const view = { width: canvas.width, height: canvas.height, camX: 0, camY: 0 };
  const game = makeGame();
  const input = makeInput();
  const audio = makeAudio();
  const params = new URLSearchParams(window.location.search);
  game.demo = params.has('demo') || params.has('shot');

  const els = {
    fuelBar: document.getElementById('fuel-bar'),
    fuelText: document.getElementById('fuel-text'),
    creditsText: document.getElementById('credits'),
    surveyText: document.getElementById('surveyed'),
    clockText: document.getElementById('clock'),
    scoreText: document.getElementById('score'),
    planetPanel: document.getElementById('planet-panel'),
    planetName: document.getElementById('planet-name'),
    planetInfo: document.getElementById('planet-info'),
    scanHint: document.getElementById('scan-hint'),
    banner: document.getElementById('banner'),
    bannerTitle: document.getElementById('banner-title'),
    bannerSub: document.getElementById('banner-sub'),
    logList: document.getElementById('log-list'),
    titleScreen: document.getElementById('title-screen'),
    reportScreen: document.getElementById('report-screen'),
    reportTitle: document.getElementById('report-title'),
    reportSub: document.getElementById('report-sub'),
    reportRows: document.getElementById('report-rows'),
    reportScore: document.getElementById('report-score'),
  };

  attachInput(input, canvas, (sx, sy) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const viewNow = cameraFor(game, view);
    return { x: viewNow.camX + sx * scaleX, y: viewNow.camY + sy * scaleY };
  });

  function render() {
    drawSpace(ctx, cameraFor(game, view), game.world, game.ship, game.scan, game.particles, game.tick, input.hover);
    updateHud(game, els);
    appendLogEntries(game, els);
    if (game.screen === 'report' && game.report && els.reportScreen.style.display !== 'flex') {
      showReport(game, els);
    }
  }

  function frame() {
    if (wasPressed(input, 'm')) {
      game.muted = !game.muted;
      audio.muted = game.muted;
      setThrustHum(audio, false);
    }
    if (game.screen === 'title' && (wasPressed(input, 'enter') || wasPressed(input, ' ') || input.click)) {
      unlockAudio(audio);
      playLaunch(audio);
      game.screen = 'playing';
      els.titleScreen.style.display = 'none';
      input.click = null;
    } else if (game.screen === 'playing' && wasPressed(input, 'p')) {
      game.screen = 'paused';
      setThrustHum(audio, false);
      logInfo(game.log, 'Paused. Press P to fly on.');
    } else if (game.screen === 'paused' && wasPressed(input, 'p')) {
      game.screen = 'playing';
      logInfo(game.log, 'Resumed.');
    } else if (game.screen === 'report' && wasPressed(input, 'r')) {
      location.reload();
    }
    if (game.screen === 'playing') stepGame(game, input, audio);
    else endStep(input);
    render();
    requestAnimationFrame(frame);
  }

  // A staged screenshot (?shot=start|play|scan|end) fast-forwards the same
  // simulation a pilot would fly, then leaves the frame on screen.
  const shot = params.get('shot');
  if (shot) {
    if (shot === 'start') {
      render();
      window.__shotReady = true;
    } else {
      game.screen = 'playing';
      els.titleScreen.style.display = 'none';
      stageShot(game, shot, input, audio);
      if (game.screen === 'report' && game.report) showReport(game, els);
      render();
      window.__shotReady = true;
    }
  }

  // For playtests and screenshots: the live game, one object.
  window.__starfall = {
    game,
    screen: () => game.screen,
    state: () => ({
      screen: game.screen,
      tick: game.tick,
      fuel: Math.round(game.ship.fuel * 10) / 10,
      credits: game.credits,
      score: game.score,
      surveyed: surveyedCount(game),
      ship: { x: Math.round(game.ship.x), y: Math.round(game.ship.y) },
      log: game.log.entries.map((e) => e.text),
    }),
  };

  requestAnimationFrame(frame);
}

document.addEventListener('DOMContentLoaded', startGame);
