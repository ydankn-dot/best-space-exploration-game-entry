// world.js — builds the Veridia Reach from one seed: the star, eight worlds
// on their orbits, the derelict station, the asteroid belt and the starfield.
// Everything placed here is fixed for a seed, so every pilot flies the same
// system and every screenshot of the same seed shows the same sky.

export const WORLD_SEED = 20261204;
export const WORLD_WIDTH = 3600;
export const WORLD_HEIGHT = 2600;

// What a scan can find, and what it is worth in credits.
export const RESOURCES = {
  ice: { label: 'Water ice', value: 40, color: '#9fd8ff', blurb: 'Glacier fields, pure enough to drink and to burn.' },
  metal: { label: 'Ferro-metal ores', value: 60, color: '#c8b28a', blurb: 'Banded iron ridges, easy to cut, heavy to lift.' },
  organics: { label: 'Organic soup', value: 90, color: '#8fd694', blurb: 'Warm shallows full of chemistry that wants to be alive.' },
  gas: { label: 'Noble gases', value: 70, color: '#d8a7ff', blurb: 'Thin air, rich in the gases lamps and lasers love.' },
  crystal: { label: 'Resonant crystal', value: 130, color: '#7ff0e0', blurb: 'Veins that hum when the scanner passes over them.' },
  relic: { label: 'Precursor relic', value: 200, color: '#ffd76a', blurb: 'Something older than the Reach left a machine here.' },
};

const WORLD_NAMES = [
  'Tessell', 'Maru-Kai', 'Vonn', 'Ithaca Minor', 'Pell', 'Sorrel', 'Kestrel Deep', 'Halcyon',
];

const WORLD_KINDS = [
  { kind: 'rocky', palette: ['#b0724f', '#8a5a3c', '#c98d64'] },
  { kind: 'ocean', palette: ['#2e6fb0', '#3f8fd2', '#1d4e7d'] },
  { kind: 'desert', palette: ['#c9a25e', '#b98a44', '#e0bd7d'] },
  { kind: 'ice', palette: ['#cfe6f2', '#a9cfe4', '#e8f4fa'] },
  { kind: 'gas giant', palette: ['#c98d5f', '#a86a4e', '#e0aa7d'] },
  { kind: 'volcanic', palette: ['#5c3a3a', '#7d4a3a', '#3d2a2a'] },
  { kind: 'jungle', palette: ['#4d7d4a', '#6a9a58', '#3a5c38'] },
  { kind: 'barren', palette: ['#8d8d8d', '#6f6f6f', '#a8a8a8'] },
];

export function generateReach(seed, rng) {
  const cx = WORLD_WIDTH / 2;
  const cy = WORLD_HEIGHT / 2;

  // The star at the middle of everything: warm, old, steady.
  const star = { x: cx, y: cy, radius: 90, name: 'Veridia', color: '#ffb347' };

  // Eight worlds, one per orbit ring, spaced so the outer ones are a real
  // trip and the inner ones a quick hop. Names, kinds and resources are
  // dealt from the seed, so the map is the same for every pilot.
  const kinds = rng.shuffled(WORLD_KINDS);
  const names = rng.shuffled(WORLD_NAMES);
  const resourceKeys = rng.shuffled(Object.keys(RESOURCES));
  const planets = [];
  for (let i = 0; i < 8; i++) {
    const orbit = 260 + i * 185;
    const angle = rng.range(0, Math.PI * 2);
    const kind = kinds[i];
    const radius = kind.kind === 'gas giant' ? rng.range(52, 66) : rng.range(26, 44);
    planets.push({
      id: i,
      name: names[i],
      kind: kind.kind,
      palette: kind.palette,
      orbit,
      angle,
      x: cx + Math.cos(angle) * orbit,
      y: cy + Math.sin(angle) * orbit,
      radius,
      // Rich worlds are worth more; the far ones pay for the fuel they cost.
      richness: i < 3 ? rng.int(1, 2) : rng.int(2, 3),
      resource: resourceKeys[i % resourceKeys.length],
      surveyed: false,
      // Each world spins slowly so it reads as a place, not a sticker.
      spin: rng.range(0.05, 0.22),
      spinPhase: rng.range(0, Math.PI * 2),
      ring: kind.kind === 'gas giant' || rng.next() < 0.25,
    });
  }

  // The derelict station: one free refuel for a pilot who finds it.
  const stationAngle = rng.range(0, Math.PI * 2);
  const stationOrbit = rng.range(900, 1250);
  const station = {
    x: cx + Math.cos(stationAngle) * stationOrbit,
    y: cy + Math.sin(stationAngle) * stationOrbit,
    name: 'Derelict K-7',
    used: false,
  };

  // An asteroid belt between the fourth and fifth orbits: scenery the ship
  // threads through, never a collision, so flying stays about the route.
  const belt = [];
  for (let i = 0; i < 140; i++) {
    const a = rng.range(0, Math.PI * 2);
    const r = rng.range(980, 1080);
    belt.push({
      x: cx + Math.cos(a) * r,
      y: cy + Math.sin(a) * r,
      radius: rng.range(2, 7),
      shade: rng.range(0.25, 0.7),
    });
  }

  // The starfield: three depths of stars, fixed by the seed.
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: rng.range(0, WORLD_WIDTH),
      y: rng.range(0, WORLD_HEIGHT),
      radius: rng.range(0.6, 2.1),
      depth: rng.pick([0.3, 0.55, 1]),
      twinkle: rng.range(0, Math.PI * 2),
      warm: rng.next() < 0.2,
    });
  }

  // A few soft nebulae to give the dark somewhere to be.
  const nebulae = [];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: rng.range(200, WORLD_WIDTH - 200),
      y: rng.range(200, WORLD_HEIGHT - 200),
      radius: rng.range(260, 520),
      hue: rng.pick([222, 265, 190, 320]),
      alpha: rng.range(0.05, 0.1),
    });
  }

  return { seed, star, planets, station, belt, stars, nebulae, width: WORLD_WIDTH, height: WORLD_HEIGHT };
}
