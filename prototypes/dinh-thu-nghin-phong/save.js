// PROTOTYPE - NOT FOR PRODUCTION
// Question: Năm loại câu đố thay phiên nhau dưới áp lực ngọn nến có khiến người chơi muốn mở "thêm một phòng nữa" không?
// Date: 2026-12-28
'use strict';
// Saves: app storage inside the APK, localStorage on the web. Read once at start, then in memory.
window.Save = (() => {
  const KEY = 'dinh-thu-nghin-phong.save'; // never changed after the first release
  const VERSION = 1;      // raise it when the shape of the data changes, and handle it in migrate()
  const app = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Preferences;
  let data = null, ok = true, queue = Promise.resolve();
  const migrate = s => s.data; // s.v is the version it was saved with
  const parse = t => {
    const s = JSON.parse(t);
    if (!s || typeof s.v !== 'number' || s.v > VERSION || !s.data || typeof s.data !== 'object') throw new Error('not a save');
    return migrate(s);
  };
  const write = (key, value) => {
    queue = queue.then(async () => {
      if (app) await app.set({ key, value }); else localStorage.setItem(key, value);
      ok = true;
    }).catch(() => { ok = false; });
    return queue;
  };
  const pack = () => JSON.stringify({ v: VERSION, data });
  const ready = (async () => {
    let t = null;
    try { t = app ? (await app.get({ key: KEY })).value : localStorage.getItem(KEY); } catch (e) { ok = false; }
    if (t) try { data = parse(t); } catch (e) { await write(KEY + '.bad', t); } // kept aside, never thrown away
  })();
  return {
    ready,                                    // wait for it before the title screen
    get data() { return data; },              // null: no save yet
    get ok() { return ok; },                  // false: the last read or write failed, tell the player
    set(d) { data = JSON.parse(JSON.stringify(d)); return write(KEY, pack()); },
    export() { return btoa(unescape(encodeURIComponent(pack()))); },
    async import(code) {                      // false: not a save code, nothing changed
      let d;
      try { d = parse(decodeURIComponent(escape(atob(code.trim())))); } catch (e) { return false; }
      data = d; await write(KEY, pack()); return ok;
    },
  };
})();
