// render.js — everything the pilot sees on the star map: the Reach, the ship,
// the scan beam, the beacon and the minimap. All drawing is canvas 2D from
// the seeded world, so the same tick always paints the same frame.

import { RESOURCES } from './world.js';

function planetSpots(planet) {
  // Surface marks derived from the planet's own id: the same world always
  // wears the same face.
  const spots = [];
  let s = (planet.id * 7919 + 13) >>> 0;
  const rnd = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const count = planet.kind === 'gas giant' ? 5 : 8;
  for (let i = 0; i < count; i++) {
    spots.push({
      a: rnd() * Math.PI * 2,
      r: rnd() * 0.62,
      size: rnd() * planet.radius * 0.22 + 2,
      shade: rnd(),
    });
  }
  return spots;
}

export function drawSpace(ctx, view, world, ship, scan, particles, tick, hover) {
  const { width, height } = view;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.translate(-view.camX, -view.camY);

  drawNebulae(ctx, world);
  drawStars(ctx, world, tick);
  drawOrbits(ctx, world);
  drawBelt(ctx, world);
  drawStar(ctx, world.star, tick);
  drawStation(ctx, world.station, tick);
  for (const planet of world.planets) drawPlanet(ctx, planet, tick, hover);
  drawBeacon(ctx, ship);
  drawScanBeam(ctx, ship, scan, tick);
  drawParticles(ctx, particles);
  drawShip(ctx, ship, tick);
  ctx.restore();

  drawMinimap(ctx, view, world, ship);
}

function drawNebulae(ctx, world) {
  for (const neb of world.nebulae) {
    const g = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.radius);
    g.addColorStop(0, `hsla(${neb.hue}, 70%, 55%, ${neb.alpha})`);
    g.addColorStop(1, 'hsla(240, 70%, 50%, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(neb.x, neb.y, neb.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStars(ctx, world, tick) {
  for (const star of world.stars) {
    // Twinkle is a function of the tick alone: the same tick, the same sky.
    const tw = 0.55 + 0.45 * Math.sin(tick * 0.03 * star.depth + star.twinkle);
    ctx.globalAlpha = tw * star.depth;
    ctx.fillStyle = star.warm ? '#ffe9c4' : '#dfe9ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawOrbits(ctx, world) {
  ctx.strokeStyle = 'rgba(160, 190, 255, 0.10)';
  ctx.lineWidth = 1;
  for (const planet of world.planets) {
    ctx.beginPath();
    ctx.arc(world.star.x, world.star.y, planet.orbit, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawBelt(ctx, world) {
  for (const rock of world.belt) {
    ctx.globalAlpha = rock.shade;
    ctx.fillStyle = '#9a8d7a';
    ctx.beginPath();
    ctx.arc(rock.x, rock.y, rock.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, star, tick) {
  const pulse = 1 + 0.02 * Math.sin(tick * 0.02);
  const g = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, star.radius * 3.2);
  g.addColorStop(0, 'rgba(255, 200, 90, 0.55)');
  g.addColorStop(0.4, 'rgba(255, 170, 60, 0.18)');
  g.addColorStop(1, 'rgba(255, 170, 60, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(star.x, star.y, star.radius * 3.2, 0, Math.PI * 2);
  ctx.fill();
  const core = ctx.createRadialGradient(star.x - 18, star.y - 18, 0, star.x, star.y, star.radius);
  core.addColorStop(0, '#fff3c4');
  core.addColorStop(0.6, '#ffc65e');
  core.addColorStop(1, '#e07f2e');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(star.x, star.y, star.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VERIDIA', star.x, star.y + star.radius + 24);
}

function drawStation(ctx, station, tick) {
  const blink = 0.5 + 0.5 * Math.sin(tick * 0.05);
  ctx.save();
  ctx.translate(station.x, station.y);
  ctx.rotate(Math.sin(tick * 0.002) * 0.2);
  ctx.strokeStyle = station.used ? '#5a6a7a' : '#7fd8ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(-16, -6, 32, 12);
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(-30, -14);
  ctx.moveTo(-16, 0);
  ctx.lineTo(-30, 14);
  ctx.moveTo(16, 0);
  ctx.lineTo(30, -14);
  ctx.moveTo(16, 0);
  ctx.lineTo(30, 14);
  ctx.stroke();
  ctx.fillStyle = station.used ? '#3a4a5a' : `rgba(127, 216, 255, ${0.4 + blink * 0.6})`;
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#9fd8ff';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(station.used ? 'K-7 (drained)' : 'DERELICT K-7', station.x, station.y + 34);
}

function drawPlanet(ctx, planet, tick, hover) {
  const spinAngle = planet.spinPhase + tick * planet.spin * 0.02;
  if (planet.ring) {
    ctx.save();
    ctx.translate(planet.x, planet.y);
    ctx.rotate(-0.4);
    ctx.strokeStyle = 'rgba(220, 210, 190, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, planet.radius * 1.7, planet.radius * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const g = ctx.createRadialGradient(
    planet.x - planet.radius * 0.35, planet.y - planet.radius * 0.35, planet.radius * 0.1,
    planet.x, planet.y, planet.radius,
  );
  g.addColorStop(0, planet.palette[2]);
  g.addColorStop(0.55, planet.palette[0]);
  g.addColorStop(1, planet.palette[1]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface marks ride around with the spin, so the world turns.
  ctx.save();
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
  ctx.clip();
  for (const spot of planetSpots(planet)) {
    const a = spot.a + spinAngle;
    const sx = planet.x + Math.cos(a) * spot.r * planet.radius;
    const sy = planet.y + Math.sin(a) * spot.r * planet.radius * 0.85;
    ctx.globalAlpha = 0.25 + spot.shade * 0.3;
    ctx.fillStyle = planet.palette[1];
    ctx.beginPath();
    ctx.arc(sx, sy, spot.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  if (planet.kind === 'gas giant') {
    ctx.strokeStyle = 'rgba(255, 240, 210, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(planet.x, planet.y, planet.radius * 0.95, planet.radius * 0.3, 0.1 + spinAngle * 0.05, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (planet.surveyed) {
    ctx.strokeStyle = '#7ff0a0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7ff0a0';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓', planet.x, planet.y - planet.radius - 10);
  }
  const isHover = hover && Math.hypot(hover.x - planet.x, hover.y - planet.y) < planet.radius + 8;
  ctx.fillStyle = isHover ? '#ffffff' : 'rgba(230, 238, 255, 0.85)';
  ctx.font = `${isHover ? '700' : '600'} 13px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(planet.name.toUpperCase(), planet.x, planet.y + planet.radius + 20);
  if (planet.surveyed) {
    const res = RESOURCES[planet.resource];
    ctx.fillStyle = res.color;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(`${res.label} x${planet.richness}`, planet.x, planet.y + planet.radius + 36);
  }
}

function drawBeacon(ctx, ship) {
  if (!ship.beacon) return;
  ctx.save();
  ctx.setLineDash([4, 8]);
  ctx.strokeStyle = 'rgba(255, 215, 106, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(ship.beacon.x, ship.beacon.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(ship.beacon.x, ship.beacon.y, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ship.beacon.x - 13, ship.beacon.y);
  ctx.lineTo(ship.beacon.x + 13, ship.beacon.y);
  ctx.moveTo(ship.beacon.x, ship.beacon.y - 13);
  ctx.lineTo(ship.beacon.x, ship.beacon.y + 13);
  ctx.stroke();
  ctx.restore();
}

function drawScanBeam(ctx, ship, scan, tick) {
  if (!scan.active || !scan.target) return;
  const t = scan.target;
  const frac = scan.progress / 150;
  ctx.save();
  ctx.strokeStyle = `rgba(127, 240, 224, ${0.5 + 0.4 * Math.sin(tick * 0.3)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(t.x, t.y);
  ctx.stroke();
  ctx.strokeStyle = '#7ff0e0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(t.x, t.y, t.radius + 12, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#7ff0e0';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SCANNING ${Math.round(frac * 100)}%`, t.x, t.y - t.radius - 16);
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, ship, tick) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 10 + 6 * Math.sin(tick * 0.9) + 4 * Math.sin(tick * 1.7);
    const flame = ctx.createLinearGradient(-10, 0, -10 - flick - 12, 0);
    flame.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    flame.addColorStop(0.5, 'rgba(255, 140, 60, 0.7)');
    flame.addColorStop(1, 'rgba(255, 80, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(-10 - flick - 12, 0);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();
  }
  // The Kestrel: a dart hull with swept wings, amber trim, one bright eye.
  ctx.fillStyle = '#e8eef7';
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-6, -3);
  ctx.lineTo(-6, 3);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#16233a';
  ctx.beginPath();
  ctx.arc(6, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fd8ff';
  ctx.beginPath();
  ctx.arc(6, 0, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMinimap(ctx, view, world, ship) {
  const w = 190;
  const h = 138;
  const x = 12;
  const y = view.height - h - 12;
  const sx = w / world.width;
  const sy = h / world.height;
  ctx.save();
  ctx.fillStyle = 'rgba(6, 12, 26, 0.82)';
  ctx.strokeStyle = 'rgba(140, 170, 220, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(x + world.star.x * sx, y + world.star.y * sy, 3, 0, Math.PI * 2);
  ctx.fill();
  for (const planet of world.planets) {
    ctx.fillStyle = planet.surveyed ? '#7ff0a0' : planet.palette[0];
    ctx.beginPath();
    ctx.arc(x + planet.x * sx, y + planet.y * sy, planet.surveyed ? 3 : 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#7fd8ff';
  ctx.fillRect(x + world.station.x * sx - 2, y + world.station.y * sy - 2, 4, 4);
  // The camera's view rectangle, so the pilot knows where they are.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.strokeRect(x + view.camX * sx, y + view.camY * sy, view.width * sx, view.height * sy);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + ship.x * sx, y + ship.y * sy, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(220, 230, 250, 0.9)';
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('REACH MAP', x + 4, y + 12);
  ctx.restore();
}
