// PROTOTYPE - NOT FOR PRODUCTION
// Question: Năm loại câu đố thay phiên nhau dưới áp lực ngọn nến có khiến người chơi muốn mở "thêm một phòng nữa" không?
// Date: 2026-12-28
'use strict';
// realistic.js — loads the packed models, and keeps the picture as sharp as the phone can hold.
window.Realistic = (renderer, { cheap = false, level = 'vua', fps = 60 } = {}) => {
  const LEVELS = { // ratio: the most pixels per CSS pixel; shadow: map size, 0 is none
    thap: { ratio: 1, shadow: 0, bloom: false },
    vua: { ratio: 1.5, shadow: 1024, bloom: false },
    cao: { ratio: 2, shadow: 2048, bloom: true },
  };
  // Packed files are answered here, so no page rule about addresses and no disk rule can refuse them.
  const real = window.fetch, blobs = new Map(), make = URL.createObjectURL;
  URL.createObjectURL = b => { const u = make.call(URL, b); if (b instanceof Blob) blobs.set(u, b); return u; };
  window.fetch = (r, o) => {
    const u = typeof r === 'string' ? r : r.url;
    if (blobs.has(u)) return Promise.resolve(new Response(blobs.get(u)));
    if (!u.startsWith('data:')) return real.call(window, r, o);
    return Promise.resolve(new Response(Uint8Array.from(atob(u.slice(u.indexOf(',') + 1)), c => c.charCodeAt(0))));
  };
  const manager = new THREE.LoadingManager();
  manager.setURLModifier(u => { // a packed file is read from FILES, never fetched from disk
    const b64 = (window.FILES || {})[u.split('/').pop()];
    return b64 ? 'data:application/octet-stream;base64,' + b64 : u;
  });
  const ktx2 = new THREE.KTX2Loader(manager).setTranscoderPath('').detectSupport(renderer);
  const gltf = new THREE.GLTFLoader(manager).setKTX2Loader(ktx2);
  let scale = 1, last = 0, drawn = 0, sum = 0, slow = 0, n = 0, good = 0, onChange = () => {}, box = null;
  const q = {
    manager,
    get level() { return level; }, get config() { return LEVELS[level]; },
    get ratio() { return cheap ? 0.5 : Math.min(devicePixelRatio, LEVELS[level].ratio) * scale; },
    get fps() { return fps; },
    onChange(f) { onChange = f; f(q); },       // resize the renderer and composer, set shadows, here
    set(l, f = fps) { if (LEVELS[l]) { level = l; fps = f; scale = 1; sum = n = good = slow = last = 0; onChange(q); } },
    model: name => gltf.loadAsync(name),       // rejects when the file is missing or broken: show it
    async sky(scene, name) {                   // an .hdr in FILES, or the built-in room without one
      const p = new THREE.PMREMGenerator(renderer);
      const t = name ? await new THREE.HDRLoader(manager).loadAsync(name) : null;
      if (t) t.mapping = THREE.EquirectangularReflectionMapping; // lights the room only: the walls are the background
      scene.environment = (t ? p.fromEquirectangular(t) : p.fromScene(new THREE.RoomEnvironment(), 0.04)).texture;
      p.dispose();
    },
    due(now) {                                 // milliseconds; false: skip drawing this frame
      if (cheap) return true;
      if (last && now - last < 1000 / fps - 2) return false;
      const ms = last ? now - last : 0; last = now;
      if (!ms || ms > 250) return true;        // the first frame, or back from the background
      sum += ms; n++; slow = Math.max(slow, ms); drawn++;
      if (sum < 2000) return true;
      const real = n * 1000 / sum;
      good = real > fps * 0.95 ? good + 1 : 0;
      const was = scale;
      if (real < fps * 0.85) scale = Math.max(0.6, scale * 0.85);
      else if (good >= 5) { scale = Math.min(1, scale * 1.1); good = 0; }
      if (box) {
        const i = renderer.info.render;
        box.textContent = `${real.toFixed(0)}/${fps} fps · chậm nhất ${slow.toFixed(0)} ms · ${level} ×${scale.toFixed(2)} · `
          + `${Math.round(i.triangles / 1000)}k tam giác · ${i.calls} lệnh vẽ · ${renderer.domElement.width}×${renderer.domElement.height}`;
      }
      sum = n = slow = 0;
      if (scale !== was) onChange(q);
      return true;
    },
    meter(on) {                                // the readings the person screenshots and sends back
      if (box) { box.remove(); box = null; }
      if (!on) return;
      box = document.createElement('div'); box.textContent = 'đang đo…';
      box.style.cssText = 'position:fixed;left:env(safe-area-inset-left,0);top:0;z-index:99;padding:4px 8px;font:14px sans-serif;color:#fff;background:#000a;pointer-events:none';
      document.body.append(box);
    },
  };
  return q;
};
