// Tiny procedural bus: short tones only, no files and no network.
export function createAudio() {
  let context = null;
  let muted = false;
  let started = false;

  function audioContext() {
    if (context) return context;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
    return context;
  }

  function tone(freq, duration, type, gain, when) {
    const ctx = audioContext();
    if (!ctx || muted) return;
    const start = (when ?? 0) + ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  return {
    isMuted() {
      return muted;
    },
    setMuted(value) {
      muted = Boolean(value);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    resume() {
      const ctx = audioContext();
      if (!ctx) return;
      started = true;
      if (ctx.state === 'suspended') ctx.resume();
    },
    pulse() {
      if (!started) return;
      tone(420, 0.09, 'square', 0.05);
      tone(680, 0.07, 'triangle', 0.03, 0.02);
    },
    knock(close) {
      if (!started) return;
      tone(close ? 880 : 620, 0.1, 'triangle', close ? 0.07 : 0.045);
    },
    mote() {
      if (!started) return;
      tone(980, 0.08, 'sine', 0.04);
      tone(1320, 0.1, 'sine', 0.03, 0.03);
    },
    hit() {
      if (!started) return;
      tone(140, 0.22, 'sawtooth', 0.06);
    },
    wave() {
      if (!started) return;
      tone(520, 0.12, 'triangle', 0.04);
      tone(780, 0.16, 'triangle', 0.035, 0.1);
    },
    over() {
      if (!started) return;
      tone(220, 0.3, 'sine', 0.05);
      tone(164, 0.45, 'triangle', 0.04, 0.12);
    },
  };
}
