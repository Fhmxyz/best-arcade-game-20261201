// Starlight Salvage — all sound is synthesised with WebAudio: no audio files,
// no network. A tiny helper builds short blips and sweeps on demand, and the
// game calls one named cue per event. Audio starts muted until the first
// user gesture unlocks the context (browsers require it).
export function createSound() {
  let ctx = null;
  let muted = false;
  let hum = null;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac || ac.state === 'suspended') return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noiseBurst(dur, vol, lowpass) {
    if (muted) return;
    const ac = ensure();
    if (!ac || ac.state === 'suspended') return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ac.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start();
  }

  // A low engine hum while the game runs; started on the first unlock.
  function startHum() {
    const ac = ensure();
    if (!ac || hum) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 42;
    gain.gain.value = 0.018;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 160;
    osc.connect(filter).connect(gain).connect(ac.destination);
    osc.start();
    hum = { osc, gain };
  }

  return {
    /** Call every frame; resumes the context after a user gesture. */
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume();
      if (ac && ac.state === 'running') startHum();
    },
    toggleMute() {
      muted = !muted;
      if (hum) hum.gain.gain.value = muted ? 0 : 0.018;
      return muted;
    },
    get muted() { return muted; },
    shoot() { tone(880, 0.09, 'square', 0.05, 320); },
    pickup(combo) { tone(520 + Math.min(combo, 8) * 45, 0.16, 'sine', 0.12, 940); },
    droneDown() { noiseBurst(0.22, 0.16, 900); tone(180, 0.2, 'sawtooth', 0.08, 60); },
    hit() { noiseBurst(0.3, 0.22, 500); tone(120, 0.3, 'sawtooth', 0.12, 40); },
    gate() { tone(392, 0.5, 'sine', 0.12, 784); tone(523, 0.5, 'sine', 0.1, 1046); },
    buy() { tone(660, 0.08, 'sine', 0.1); setTimeout(() => tone(990, 0.12, 'sine', 0.1), 70); },
    denied() { tone(160, 0.18, 'square', 0.08, 110); },
    flare() { tone(220, 0.7, 'sawtooth', 0.07, 440); },
    sectorClear() {
      tone(523, 0.14, 'sine', 0.12);
      setTimeout(() => tone(659, 0.14, 'sine', 0.12), 130);
      setTimeout(() => tone(784, 0.24, 'sine', 0.12), 260);
    },
    over() {
      tone(330, 0.4, 'sawtooth', 0.1, 220);
      setTimeout(() => tone(220, 0.6, 'sawtooth', 0.1, 110), 300);
    },
  };
}
