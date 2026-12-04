// input.js — keyboard and mouse, and nothing else. Keys steer the ship,
// E (or a click on a world in range) works the scanner, Enter launches,
// R starts a new survey, P pauses, M mutes. The game never reads the clock
// for input: a key is either down or it is not.

export function makeInput() {
  return {
    keys: new Set(),
    // The world position of the last mouse click, for a nav beacon.
    click: null,
    // The world position of the mouse right now, for hover hints.
    hover: null,
    // One-shot actions, consumed by the game loop each step.
    pressed: new Set(),
  };
}

export function attachInput(input, canvas, toWorld) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.key.toLowerCase());
    input.keys.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.click = toWorld(event.clientX - rect.left, event.clientY - rect.top);
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.hover = toWorld(event.clientX - rect.left, event.clientY - rect.top);
  });
  canvas.addEventListener('mouseleave', () => {
    input.hover = null;
  });
}

// Thrust from the keys held down, as {x, y} in -1..1.
export function keysThrust(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
  return { x, y };
}

// Was this key pressed since the last step? Consumes the press.
export function wasPressed(input, key) {
  if (input.pressed.has(key)) {
    input.pressed.delete(key);
    return true;
  }
  return false;
}

export function endStep(input) {
  input.pressed.clear();
  input.click = null;
}
