// Ember Isle — audio.js
// All sound is synthesized with WebAudio: no audio files, no network.
// The context is created lazily on the first user gesture.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.22;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, lowpass) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.22;
      return muted;
    },
    get muted() {
      return muted;
    },
    chop() {
      noise(0.09, 0.5, 900);
      tone(140, 0.08, 'triangle', 0.35, 70);
    },
    pickup() {
      tone(620, 0.09, 'sine', 0.4, 940);
    },
    eat() {
      tone(300, 0.07, 'square', 0.22, 220);
      setTimeout(() => tone(420, 0.08, 'square', 0.2, 300), 70);
    },
    build() {
      noise(0.12, 0.45, 700);
      tone(180, 0.14, 'triangle', 0.4, 90);
      setTimeout(() => tone(520, 0.1, 'sine', 0.3, 780), 90);
    },
    denied() {
      tone(160, 0.16, 'sawtooth', 0.25, 110);
    },
    hurt() {
      tone(220, 0.25, 'sawtooth', 0.4, 60);
      noise(0.18, 0.35, 500);
    },
    howl() {
      tone(520, 1.1, 'sine', 0.16, 880);
      setTimeout(() => tone(760, 0.9, 'sine', 0.12, 420), 350);
    },
    dawn() {
      tone(392, 0.18, 'sine', 0.3);
      setTimeout(() => tone(523, 0.18, 'sine', 0.3), 140);
      setTimeout(() => tone(659, 0.3, 'sine', 0.3), 280);
    },
    gameOver() {
      tone(330, 0.4, 'triangle', 0.35, 165);
      setTimeout(() => tone(220, 0.7, 'triangle', 0.35, 110), 300);
    },
  };
}
