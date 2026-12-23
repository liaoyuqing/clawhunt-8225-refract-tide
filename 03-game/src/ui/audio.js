// Tiny Web Audio synth: every sound is generated in the browser, no audio files.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      return ctx;
    } catch {
      return null;
    }
  }

  function unlock() {
    const c = ensure();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
  }

  function tone(freq, opts = {}) {
    const c = ensure();
    if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    const start = c.currentTime + (opts.delay || 0);
    const dur = opts.dur || 0.22;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (opts.glide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, opts.glide), start + dur);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(opts.gain || 0.055, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(start);
    osc.stop(start + dur + 0.03);
  }

  return {
    unlock,
    setMuted(value) { muted = Boolean(value); },
    isMuted() { return muted; },
    click() { tone(660, { type: 'triangle', dur: 0.07, gain: 0.025 }); },
    rotate(kind, colorIndex = 0) {
      const base = kind === 'prism' ? 660 : 440;
      tone(base + colorIndex * 70, { type: 'sine', dur: 0.16, gain: 0.045 });
      tone((base + colorIndex * 70) * 1.5, { type: 'triangle', dur: 0.10, gain: 0.018, delay: 0.02 });
    },
    undo() { tone(392, { type: 'triangle', dur: 0.18, gain: 0.04, glide: 277 }); },
    fail() {
      tone(196, { type: 'sine', dur: 0.5, gain: 0.055, glide: 98 });
      tone(146, { type: 'triangle', dur: 0.6, gain: 0.03, glide: 73, delay: 0.08 });
    },
    win(rating = 'S') {
      const notes = rating === 'S' ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : rating === 'A' ? [523.25, 659.25, 783.99, 987.77] : [523.25, 659.25, 783.99];
      notes.forEach((n, i) => tone(n, { type: 'sine', dur: 0.42, gain: 0.05, delay: i * 0.095 }));
      if (rating !== 'B') tone(261.63, { type: 'triangle', dur: 0.8, gain: 0.025, delay: 0.02 });
    },
  };
}
