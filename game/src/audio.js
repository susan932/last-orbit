// LAST ORBIT — audio.js
// A tiny WebAudio synthesis library: every sound is built from oscillators
// and filtered noise, so the game ships no audio files at all. The context
// is created lazily on the first user gesture and every call is guarded, so
// a browser without audio (or a headless one) never breaks the game.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let noiseBuffer = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
      // One second of white noise, reused by every explosion.
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone({ type = 'square', from = 440, to = null, dur = 0.1, vol = 0.5, delay = 0 }) {
    if (muted || !ensure()) return;
    try {
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t0);
      if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Audio is decoration; a failure here must never stop the game.
    }
  }

  function noise({ dur = 0.3, vol = 0.6, freq = 800, delay = 0 }) {
    if (muted || !ensure()) return;
    try {
      const t0 = ctx.currentTime + delay;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(freq, t0);
      filter.frequency.exponentialRampToValueAtTime(80, t0 + dur);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    } catch {
      // See tone(): audio never breaks the game.
    }
  }

  return {
    // Call from any user gesture (key, click) so the context may start.
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    shoot() {
      tone({ type: 'square', from: 880, to: 420, dur: 0.07, vol: 0.22 });
    },
    enemyShoot() {
      tone({ type: 'sawtooth', from: 320, to: 180, dur: 0.12, vol: 0.18 });
    },
    kill() {
      noise({ dur: 0.18, vol: 0.4, freq: 2400 });
      tone({ type: 'triangle', from: 520, to: 90, dur: 0.16, vol: 0.3 });
    },
    breach() {
      noise({ dur: 0.7, vol: 0.8, freq: 500 });
      tone({ type: 'sine', from: 120, to: 32, dur: 0.7, vol: 0.7 });
    },
    podDown() {
      noise({ dur: 0.4, vol: 0.6, freq: 1200 });
      tone({ type: 'sawtooth', from: 300, to: 60, dur: 0.4, vol: 0.4 });
    },
    horn() {
      // The wave fanfare: two detuned saws swelling together.
      tone({ type: 'sawtooth', from: 220, to: 220, dur: 0.65, vol: 0.22 });
      tone({ type: 'sawtooth', from: 277, to: 277, dur: 0.65, vol: 0.18, delay: 0.05 });
      tone({ type: 'sawtooth', from: 330, to: 330, dur: 0.5, vol: 0.14, delay: 0.3 });
    },
    extraLife() {
      [523, 659, 784, 1047].forEach((f, i) =>
        tone({ type: 'triangle', from: f, to: f, dur: 0.14, vol: 0.3, delay: i * 0.09 }));
    },
    click() {
      tone({ type: 'square', from: 660, to: 660, dur: 0.05, vol: 0.2 });
    },
    waveClear() {
      [392, 523, 659].forEach((f, i) =>
        tone({ type: 'triangle', from: f, to: f, dur: 0.12, vol: 0.25, delay: i * 0.08 }));
    },
  };
}
