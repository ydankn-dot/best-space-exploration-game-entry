// shots.js — staged screenshots: drive the same simulation a pilot would fly,
// fast-forwarded, so a screenshot shows a real frame of a real mission.
// start: the title screen. play: mid-flight, engines burning, on the way to
// the first world. scan: the moment a discovery lands. end: the mission
// report after a full survey. Every step is the game's own step function,
// so the staged frame is one the game can really reach.

import { stepGame } from './main.js';

// Run steps until `done(game)` is true or `maxSteps` runs out.
function runUntil(game, input, audio, done, maxSteps) {
  let steps = 0;
  while (steps < maxSteps && !done(game)) {
    stepGame(game, input, audio);
    steps += 1;
    if (game.screen === 'report') break;
  }
  return steps;
}

export function stageShot(game, mode, input, audio) {
  if (mode === 'start') {
    // The title screen stays up: nothing to fly yet.
    game.screen = 'title';
    return { mode, steps: 0 };
  }
  if (mode === 'play') {
    // Fly until the ship is properly under way: burning, fast, on course.
    const steps = runUntil(
      game, input, audio,
      (g) => g.ship.thrusting && Math.hypot(g.ship.vx, g.ship.vy) > 120 && g.tick > 120,
      1200,
    );
    return { mode, steps };
  }
  if (mode === 'scan') {
    // Fly until the first world gives up its secret, then hold the frame
    // a beat so the discovery banner is on screen.
    const steps = runUntil(
      game, input, audio,
      (g) => g.banner !== null && g.banner.title.startsWith('DISCOVERED'),
      30000,
    );
    for (let i = 0; i < 45; i++) stepGame(game, input, audio);
    return { mode, steps: steps + 45 };
  }
  if (mode === 'end') {
    // Fly the whole survey to its report: every world charted.
    const steps = runUntil(game, input, audio, (g) => g.screen === 'report', 90000);
    return { mode, steps };
  }
  return { mode, steps: 0 };
}
