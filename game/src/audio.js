// audio.js — a tiny WebAudio synth: every sound in Wildmere is generated, no audio files.
// One-shots are short oscillator/noise envelopes through a single master gain, toggled with M.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo, delay = 0) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, freq, delay = 0) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(master);
    src.start(t0);
  }

  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    unlock() { ensure(); },
    swing() { noise(0.09, 0.12, 1800); },
    thock() { tone(140, 0.08, 'square', 0.22, 70); noise(0.05, 0.15, 900); },
    crack() { noise(0.16, 0.3, 700); tone(90, 0.18, 'triangle', 0.25, 45); },
    chip() { tone(700, 0.05, 'square', 0.12, 300); noise(0.04, 0.1, 2400); },
    pop() { tone(520, 0.09, 'sine', 0.25, 940); },
    hit() { noise(0.08, 0.25, 500); tone(110, 0.1, 'sawtooth', 0.18, 60); },
    hurt() { tone(220, 0.16, 'sawtooth', 0.22, 90); },
    eat() { tone(300, 0.07, 'sine', 0.2, 200); tone(360, 0.07, 'sine', 0.18, 240, 0.08); },
    craft() { tone(440, 0.08, 'triangle', 0.2); tone(660, 0.1, 'triangle', 0.2, null, 0.07); },
    place() { tone(120, 0.12, 'square', 0.25, 60); noise(0.08, 0.15, 600); },
    howl() { tone(392, 0.7, 'sine', 0.14, 587); tone(392, 0.6, 'sine', 0.1, 523, 0.55); },
    thunder() { noise(0.9, 0.4, 220); noise(0.5, 0.25, 120, 0.12); },
    chime() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'sine', 0.22, null, i * 0.13)); },
    beaconHum() { tone(196, 0.5, 'sine', 0.15, 392); },
  };
}
