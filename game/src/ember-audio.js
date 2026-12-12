// Moonvault sound: a tiny WebAudio synth, no audio files. The context stays
// suspended until the first key press or click (browser autoplay rules), and every
// cue is a short oscillator phrase shaped by hand: a soft step tick, an ember
// chime, a brass-key fanfare, a gate unlock thunk and a win arpeggio.

let audioContext = null;
let audioUnlocked = false;

/** Create the shared context on first use; returns null where WebAudio is absent. */
export function ensureAudioContext() {
  if (audioContext) return audioContext;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audioContext = new Ctor();
  return audioContext;
}

/** Call from the first user gesture so later cues are allowed to sound. */
export function unlockAudioOnFirstGesture() {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  audioUnlocked = true;
}

/** One shaped tone: frequency glide, quick attack, smooth decay. */
export function playSynthTone(frequencyStart, frequencyEnd, durationSeconds, type, volume, delaySeconds) {
  if (!audioUnlocked) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;
  const startAt = ctx.currentTime + (delaySeconds || 0);
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type || 'sine';
  oscillator.frequency.setValueAtTime(frequencyStart, startAt);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, frequencyEnd), startAt + durationSeconds);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(volume || 0.08, startAt + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSeconds);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + durationSeconds + 0.05);
}

/** A soft wooden tick each time the explorer lands on a new stone. */
export function playStepTick() {
  playSynthTone(210, 140, 0.07, 'triangle', 0.05, 0);
}

/** A bright two-note chime when an ember shard is gathered. */
export function playShardChime() {
  playSynthTone(880, 880, 0.12, 'sine', 0.09, 0);
  playSynthTone(1318, 1318, 0.2, 'sine', 0.09, 0.07);
}

/** A small brass fanfare for picking up the vault key. */
export function playKeyFanfare() {
  playSynthTone(523, 523, 0.12, 'square', 0.05, 0);
  playSynthTone(659, 659, 0.12, 'square', 0.05, 0.1);
  playSynthTone(784, 784, 0.24, 'square', 0.06, 0.2);
}

/** A deep thunk and rising sweep as the exit gate swings open. */
export function playGateUnlockSound() {
  playSynthTone(120, 60, 0.25, 'sawtooth', 0.08, 0);
  playSynthTone(392, 784, 0.3, 'triangle', 0.07, 0.12);
}

/** A four-note arpeggio that lands when a level is complete. */
export function playWinArpeggio() {
  const notes = [523, 659, 784, 1046];
  notes.forEach((note, index) => {
    playSynthTone(note, note, 0.22, 'triangle', 0.09, index * 0.11);
  });
}

/** A low disappointed buzz when the explorer bumps a wall or a shut gate. */
export function playWallBump() {
  playSynthTone(160, 110, 0.09, 'triangle', 0.04, 0);
}
