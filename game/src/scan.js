// scan.js — surveying a world: hold still in range, the scanner works, and
// the world gives up what it holds. A scan costs energy, takes a few seconds
// of holding position, and pays in credits by what the world is rich in.

import { RESOURCES } from './world.js';
import { SHIP } from './ship.js';

export const SCAN_TICKS = 150; // 2.5 seconds of holding the beam at 60 steps/s.

export function makeScan() {
  return { target: null, progress: 0, active: false, done: null };
}

// The nearest world the ship could scan right now, or null.
export function scannablePlanet(planets, ship) {
  let best = null;
  let bestDist = Infinity;
  for (const planet of planets) {
    if (planet.surveyed) continue;
    const d = Math.hypot(planet.x - ship.x, planet.y - ship.y) - planet.radius;
    if (d < SHIP.scanRange && d < bestDist) {
      best = planet;
      bestDist = d;
    }
  }
  return best;
}

// One step of scanning. Returns a discovery when a scan completes, else null.
export function stepScan(scan, planet, ship) {
  if (!planet || ship.fuel <= 0) {
    scan.active = false;
    scan.progress = 0;
    scan.target = null;
    return null;
  }
  if (scan.target !== planet) {
    scan.target = planet;
    scan.progress = 0;
  }
  scan.active = true;
  scan.progress += 1;
  // The beam drinks a little fuel as it works.
  ship.fuel = Math.max(0, ship.fuel - (SHIP.scanCost / SCAN_TICKS));
  if (scan.progress >= SCAN_TICKS) {
    planet.surveyed = true;
    const resource = RESOURCES[planet.resource];
    const value = resource.value * planet.richness;
    scan.done = { planet, resource, value };
    scan.active = false;
    scan.progress = 0;
    scan.target = null;
    return scan.done;
  }
  return null;
}

// Score for a finished survey: the discovery, plus a bonus for doing it on
// little fuel and a bonus for doing it early in the mission.
export function scoreDiscovery(discovery, fuelLeft, tick) {
  const fuelBonus = Math.round(fuelLeft * 0.5);
  const timeBonus = Math.max(0, 60 - Math.floor(tick / 3600));
  return discovery.value + fuelBonus + timeBonus;
}
