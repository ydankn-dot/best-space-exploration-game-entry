// ship.js — the survey skiff Kestrel: thrust, drift, fuel and position.
// The ship flies like a boat with no brakes: thrust adds velocity, nothing
// takes it away except a counter-burn, so every route is a decision about
// fuel. One simulation step is always 1/60 of a second.

export const SHIP = {
  maxFuel: 100,
  thrustAccel: 300,
  scanCost: 2,
  scanRange: 190,
  startFuel: 100,
};

export function makeShip(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP.startFuel,
    thrusting: false,
    // Where the pilot last clicked: the ship steers itself there when the
    // autopilot or a click sets a beacon; manual thrust clears it.
    beacon: null,
    docked: false,
  };
}

// One fixed step of flight. `thrust` is {x, y} in -1..1 from keys, beacon or
// autopilot; it is scaled by how hard the pilot is pushing.
export function stepShip(ship, thrust, dt) {
  const mag = Math.hypot(thrust.x, thrust.y);
  ship.thrusting = mag > 0.01 && ship.fuel > 0;
  if (ship.thrusting) {
    const nx = thrust.x / (mag || 1);
    const ny = thrust.y / (mag || 1);
    const power = Math.min(1, mag);
    ship.vx += nx * SHIP.thrustAccel * power * dt;
    ship.vy += ny * SHIP.thrustAccel * power * dt;
    // Fuel burns with thrust: a hard burn is a spent tank.
    ship.fuel = Math.max(0, ship.fuel - 2.2 * power * dt);
    ship.angle = Math.atan2(ship.vy, ship.vx);
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // A whisper of drag: the Reach is not quite empty, and a ship with dry
  // tanks must eventually come to rest instead of drifting forever.
  ship.vx *= 0.9995;
  ship.vy *= 0.9995;
  // The Reach has an edge: the ship bounces softly off it, losing speed.
  const margin = 60;
  if (ship.x < margin) { ship.x = margin; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > 3600 - margin) { ship.x = 3600 - margin; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < margin) { ship.y = margin; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > 2600 - margin) { ship.y = 2600 - margin; ship.vy = -Math.abs(ship.vy) * 0.4; }
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

// Distance from the ship to a point in the Reach.
export function distanceTo(ship, x, y) {
  return Math.hypot(x - ship.x, y - ship.y);
}
