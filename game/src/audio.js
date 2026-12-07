// Tiny synthesised sound effects for Senja Kickoff.
//
// No audio files are shipped: every blip is a short WebAudio oscillator
// envelope made at the moment it is needed. The context is created on
// the first user gesture, so browsers that block autoplay stay silent
// until the player interacts, and a missing WebAudio implementation
// simply means no sound.

export function createAudio() {
  let context = null;

  function ensure() {
    if (context) return context;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    try {
      context = new AudioContextClass();
    } catch {
      context = null;
    }
    return context;
  }

  // One short tone: a frequency slide over `seconds`, with a quick
  // fade so the blip never clicks.
  function blip(fromHz, toHz, seconds, volume, type = 'sine') {
    const ctx = ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(fromHz, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(now);
    oscillator.stop(now + seconds + 0.02);
  }

  return {
    unlock() {
      ensure();
    },

    kick() {
      blip(190, 70, 0.09, 0.25, 'triangle');
    },

    pass() {
      blip(320, 520, 0.08, 0.16, 'sine');
    },

    bounce() {
      blip(140, 90, 0.05, 0.1, 'square');
    },

    whistle(long = false) {
      blip(2350, 2350, long ? 0.7 : 0.22, 0.12, 'square');
      if (long) {
        window.setTimeout(() => blip(2350, 2350, 0.5, 0.12, 'square'), 350);
      }
    },

    goalCheer() {
      // A rising three-note cheer: low, middle, high.
      blip(392, 392, 0.16, 0.2, 'triangle');
      window.setTimeout(() => blip(523, 523, 0.16, 0.2, 'triangle'), 140);
      window.setTimeout(() => blip(659, 784, 0.3, 0.22, 'triangle'), 280);
    },
  };
}
