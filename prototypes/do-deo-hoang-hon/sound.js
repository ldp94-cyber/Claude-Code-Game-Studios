// PROTOTYPE - NOT FOR PRODUCTION
// Question: Cảm giác lao dốc và ôm cua sát đường có mượt và đã không?
// Date: 2026-12-29
'use strict';
// sound.js: wind, wheels, the scrape of a slide, cars and chimes, all made from noise and tones.
window.Sound = (() => {
  let a = null, out = null, n = null, muted = false, L = {};
  const start = () => {
    if (a) { if (a.state === 'suspended' && !document.hidden) a.resume(); return; }
    a = window.GAME_AUDIO || new (window.AudioContext || window.webkitAudioContext)(); out = a.createGain(); out.gain.value = muted ? 0 : CONFIG.volume.value; out.connect(a.destination);
    n = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const d = n.getChannelData(0); let s = 1; for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; d[i] = s / 2147483648; }
    const loop = (name, type, f, q) => { const src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); src.buffer = n; src.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; src.connect(fl).connect(g).connect(out); src.start(0, name.length * 0.13); L[name] = { fl, g }; };
    loop('wind', 'bandpass', 500, 0.5); loop('wheels', 'lowpass', 180, 1.2); loop('scrape', 'bandpass', 2100, 1.6); loop('surf', 'lowpass', 420, 0.3);
    const o = a.createOscillator(), f2 = a.createBiquadFilter(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.value = 62; f2.type = 'lowpass'; f2.frequency.value = 340; g.gain.value = 0; o.connect(f2).connect(g).connect(out); o.start(); L.car = { fl: o, g };
  };
  const to = (k, g, f) => { if (!a) return; const t = a.currentTime; L[k].g.gain.setTargetAtTime(g, t, 0.07); if (f) L[k].fl.frequency.setTargetAtTime(f, t, 0.09); };
  const tone = (f, d, v = 0.12, type = 'sine', when = 0, to2 = f) => { if (!a) return; const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.02); };
  const burst = (d, v, f) => { if (!a) return; const t = a.currentTime, s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); s.buffer = n; fl.type = 'bandpass'; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(f * 0.35, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(fl).connect(g).connect(out); s.start(t); s.stop(t + d); };
  document.addEventListener('visibilitychange', () => { if (!a) return; if (document.hidden) a.suspend(); else a.resume(); });
  return { start, tone, burst, get muted() { return muted; }, mute(m) { muted = m; if (out) out.gain.value = m ? 0 : CONFIG.volume.value; },
    ride({ speed = 0, slide = 0, gravel = 0, car = 0, carPitch = 1 }) { const s = Math.min(1.2, speed / 32); to('wind', 0.5 * s * s, 320 + 900 * s); to('wheels', 0.42 * Math.sqrt(s) + gravel * 0.5, 120 + 260 * s + gravel * 500); to('scrape', 0.34 * slide, 1500 + 1300 * s); to('surf', 0.05); to('car', 0.30 * car, 62 * carPitch); },
    quiet() { for (const k in L) to(k, 0); } };
})();
