// demo.js — the autopilot: a scripted pilot that flies the Kestrel by the
// same keys a human uses, so screenshots and playtests show a real game
// being played. It picks the nearest unsurveyed world (or the derelict
// station when the tanks run low), burns toward it, brakes to a stop in
// scanning range, and holds still while the scanner works.

import { SHIP, distanceTo } from './ship.js';

export function makeAutopilot() {
  return { target: null, mode: 'seek' };
}

// Where the autopilot wants to go right now: the station when fuel is low
// and it still holds a reserve, else the nearest unsurveyed world.
export function autopilotTarget(game) {
  const { world, ship } = game;
  if (ship.fuel < 28 && !world.station.used) return { kind: 'station', x: world.station.x, y: world.station.y };
  let best = null;
  let bestDist = Infinity;
  for (const planet of world.planets) {
    if (planet.surveyed) continue;
    const d = distanceTo(ship, planet.x, planet.y);
    if (d < bestDist) {
      best = planet;
      bestDist = d;
    }
  }
  if (!best) return null;
  return { kind: 'planet', planet: best, x: best.x, y: best.y };
}

// Thrust to reach `target` and stop near it. The wanted speed shrinks as
// the ship closes in, so it arrives slow enough to scan.
export function autopilotThrust(ship, target) {
  if (!target) return { x: 0, y: 0 };
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy) || 1;
  const arrive = target.kind === 'planet' ? 120 : 60;
  const wantSpeed = Math.min(220, Math.max(0, (dist - arrive) * 0.9));
  const vx = (dx / dist) * wantSpeed;
  const vy = (dy / dist) * wantSpeed;
  const steerX = (vx - ship.vx) / SHIP.thrustAccel;
  const steerY = (vy - ship.vy) / SHIP.thrustAccel;
  // A deadband: when the ship is already flying right, coast — coasting is
  // free, and the autopilot flies like a pilot who minds the gauge.
  if (Math.hypot(steerX, steerY) < 0.08) return { x: 0, y: 0 };
  // Clamp to what the keys could push: the autopilot never cheats the ship.
  const mag = Math.hypot(steerX, steerY);
  if (mag > 1) return { x: steerX / mag, y: steerY / mag };
  return { x: steerX, y: steerY };
}
