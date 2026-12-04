// Tiny WebAudio bleeps, synthesised in code (no audio files): a soft blip for
// a finished scan, a two-note chime for a discovery, a low thud for a rock
// strike. Everything is guarded: no audio device, no sound, no error.

export function createSound() {
  let context = null;

  function ensure() {
    try {
      if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
      if (context.state === 'suspended') context.resume();
      return context;
    } catch {
      return null;
    }
  }

  function tone(freq, seconds, type, volume, when = 0, slideTo = null) {
    const ctx = ensure();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + when;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + seconds + 0.02);
    } catch {
      // A tone that fails is silence, never a crash.
    }
  }

  return {
    unlock() { ensure(); },
    scanDone() { tone(880, 0.12, 'sine', 0.08); },
    discovery() { tone(660, 0.14, 'sine', 0.09); tone(990, 0.22, 'sine', 0.09, 0.12); },
    hit() { tone(120, 0.25, 'sawtooth', 0.10, 0, 55); },
    warn() { tone(440, 0.12, 'square', 0.05); tone(440, 0.12, 'square', 0.05, 0.18); },
    launch() { tone(330, 0.3, 'triangle', 0.08, 0, 660); },
  };
}
