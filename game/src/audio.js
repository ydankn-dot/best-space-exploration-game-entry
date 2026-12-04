// audio.js — the ship's sounds, synthesized in the browser: no audio files,
// no network, just an oscillator and a gain envelope. Sound starts only
// after the pilot's first gesture, as browsers require, and M mutes it.

export function makeAudio() {
  return { ctx: null, muted: false, thrustOsc: null, thrustGain: null };
}

function ensureCtx(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audio.ctx = new Ctx();
  } catch {
    audio.ctx = null;
  }
  return audio.ctx;
}

// Call from any user gesture so the browser lets sound start.
export function unlockAudio(audio) {
  const ctx = ensureCtx(audio);
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

function blip(audio, freq, dur, type, vol, slideTo) {
  if (audio.muted) return;
  const ctx = ensureCtx(audio);
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // Sound is garnish; a silent game is still a game.
  }
}

export function playScanTick(audio) {
  blip(audio, 880, 0.06, 'sine', 0.05);
}

export function playDiscovery(audio) {
  blip(audio, 523, 0.18, 'triangle', 0.12);
  blip(audio, 784, 0.28, 'triangle', 0.1);
  blip(audio, 1046, 0.4, 'sine', 0.08);
}

export function playRefuel(audio) {
  blip(audio, 330, 0.3, 'sine', 0.1, 660);
}

export function playWarning(audio) {
  blip(audio, 220, 0.25, 'square', 0.06, 180);
}

export function playLaunch(audio) {
  blip(audio, 196, 0.5, 'sawtooth', 0.06, 392);
}

// A soft engine hum while thrusting: one oscillator, gain follows thrust.
export function setThrustHum(audio, on) {
  if (audio.muted) on = false;
  const ctx = ensureCtx(audio);
  if (!ctx) return;
  try {
    if (on && !audio.thrustOsc) {
      audio.thrustOsc = ctx.createOscillator();
      audio.thrustGain = ctx.createGain();
      audio.thrustOsc.type = 'sawtooth';
      audio.thrustOsc.frequency.value = 55;
      audio.thrustGain.gain.value = 0.03;
      audio.thrustOsc.connect(audio.thrustGain);
      audio.thrustGain.connect(ctx.destination);
      audio.thrustOsc.start();
    } else if (!on && audio.thrustOsc) {
      audio.thrustOsc.stop();
      audio.thrustOsc = null;
      audio.thrustGain = null;
    }
  } catch {
    audio.thrustOsc = null;
    audio.thrustGain = null;
  }
}
