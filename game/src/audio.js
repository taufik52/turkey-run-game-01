// Synthesised sound: every effect is a small WebAudio phrase, so the game
// ships no audio files and never makes a network request. Audio starts on
// the first user gesture (browsers require it) and M toggles mute.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  // A cheerful little banjo-ish line for the farmyard, in A major pentatonic.
  const MELODY = [440, 554, 659, 880, 659, 554, 440, 330, 392, 494, 659, 494, 392, 330];
  const STEP_SECONDS = 0.22;

  function ensure() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, seconds, type, volume, when = 0, slideTo = null) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  function gobble() {
    // Three descending clucks: the turkey's signature sound.
    tone(520, 0.09, 'square', 0.12, 0, 380);
    tone(460, 0.09, 'square', 0.12, 0.11, 330);
    tone(390, 0.14, 'square', 0.12, 0.22, 260);
  }

  return {
    unlock() { ensure(); },
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopMusic();
      return muted;
    },
    jump() { tone(280, 0.16, 'sine', 0.14, 0, 620); },
    pickup(mult = 1) {
      // Higher combo, higher pitch: the base note climbs with the multiplier.
      const base = 880 * (1 + 0.15 * (mult - 1));
      tone(base, 0.09, 'sine', 0.12);
      tone(base * 1.5, 0.12, 'sine', 0.1, 0.08);
    },
    feather() { [660, 880, 1100, 1320].forEach((f, i) => tone(f, 0.12, 'triangle', 0.1, i * 0.07)); },
    stumble() { tone(180, 0.25, 'sawtooth', 0.16, 0, 90); },
    alarm() { tone(700, 0.12, 'square', 0.1); tone(700, 0.12, 'square', 0.1, 0.16); },
    caught() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.22, 'sawtooth', 0.14, i * 0.18)); },
    escaped() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, 'triangle', 0.12, i * 0.13)); },
    gobble,
    startMusic() {
      if (musicTimer || muted) return;
      ensure();
      musicTimer = window.setInterval(() => {
        if (muted) return;
        const note = MELODY[musicStep % MELODY.length];
        musicStep += 1;
        tone(note, STEP_SECONDS * 0.9, 'triangle', 0.05);
      }, STEP_SECONDS * 1000);
    },
    stopMusic() {
      if (musicTimer) { window.clearInterval(musicTimer); musicTimer = null; }
    },
  };
}
