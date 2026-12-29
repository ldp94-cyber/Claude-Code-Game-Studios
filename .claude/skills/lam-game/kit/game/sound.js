// PROTOTYPE - NOT FOR PRODUCTION
// Question: @QUESTION@
// Date: @DATE@
'use strict';
// sound.js: all sound is made here from noise and tones; no sound files.
// Loops run all the time and are only turned up and down: Sound.loop('wind', loudness, pitch).
window.Sound = (() => {
  let a = null, out = null, n = null, muted = false; const L = {};
  const LOOPS = { // name: [kind, filter or wave, pitch in Hz, how narrow]. Add the game's own here.
    wind: ['noise', 'bandpass', 500, 0.5], ground: ['noise', 'lowpass', 180, 1.2], scrape: ['noise', 'bandpass', 2100, 1.6], water: ['noise', 'lowpass', 420, 0.3], motor: ['wave', 'sawtooth', 62, 340],
  };
  const start = () => { // on the first touch or key: a browser allows sound no sooner
    if (a) { if (a.state === 'suspended' && !document.hidden) a.resume(); return; }
    a = window.GAME_AUDIO || new (window.AudioContext || window.webkitAudioContext)(); out = a.createGain(); out.gain.value = muted ? 0 : CONFIG.volume.value; out.connect(a.destination);
    n = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const d = n.getChannelData(0); let s = 1; for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; d[i] = s / 2147483648; }
    for (const k in LOOPS) {
      const [kind, t, f, q] = LOOPS[k], g = a.createGain(), fl = a.createBiquadFilter(); g.gain.value = 0;
      if (kind === 'noise') { const src = a.createBufferSource(); src.buffer = n; src.loop = true; fl.type = t; fl.frequency.value = f; fl.Q.value = q; src.connect(fl).connect(g).connect(out); src.start(0, (k.length * 0.13) % 2); L[k] = { g, f: fl.frequency }; }
      else { const o = a.createOscillator(); o.type = t; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = q; o.connect(fl).connect(g).connect(out); o.start(); L[k] = { g, f: o.frequency }; }
    }
  };
  const loop = (k, v, f) => { if (!a || !L[k]) return; const t = a.currentTime; L[k].g.gain.setTargetAtTime(v, t, 0.07); if (f) L[k].f.setTargetAtTime(f, t, 0.09); };
  // a note: pitch in Hz, seconds, loudness, wave, how long from now, the pitch it slides to
  const tone = (f, d, v = 0.12, type = 'sine', when = 0, to = f) => { if (!a) return; const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.02); };
  // a knock, a splash, a whoosh: seconds, loudness, pitch it starts from
  const burst = (d, v, f) => { if (!a) return; const t = a.currentTime, s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); s.buffer = n; fl.type = 'bandpass'; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(f * 0.35, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(fl).connect(g).connect(out); s.start(t); s.stop(t + d); };
  document.addEventListener('visibilitychange', () => { if (!a) return; if (document.hidden) a.suspend(); else a.resume(); });
  return { start, loop, tone, burst, quiet() { for (const k in L) loop(k, 0); }, get muted() { return muted; }, mute(m) { muted = m; if (out) out.gain.value = m ? 0 : CONFIG.volume.value; } };
})();
