// PROTOTYPE - NOT FOR PRODUCTION
// Question: Năm loại câu đố thay phiên nhau dưới áp lực ngọn nến có khiến người chơi muốn mở "thêm một phòng nữa" không?
// Date: 2026-12-28
// Weight for everything that can be carried: objects fall, stack, roll, are dragged and thrown.
// The room's furniture is solid. It steps only with the game's fixed step, so a run repeats exactly.
(function (root) {
'use strict';
const C = root.CANNON, T = root.THREE;
const ROUND = { skull: 'ball', bottle: 'can', cup: 'can', bell: 'can', crown: 'can', stick: 'can', hourglass: 'can', rope: 'can', watch: 'can' };
const MASS = { knife: 0.5, rope: 0.9, bottle: 0.6, gun: 1.2, stick: 1.6, scissors: 0.4, key: 0.3, book: 1.1, skull: 1, bell: 1.5, cup: 0.6, mirror: 0.6, doll: 0.4, hourglass: 0.8, mask: 0.5, crown: 1.2, letter: 0.15, diary: 1, watch: 0.3, photo: 0.5, ticket: 0.12 };
const SOUND = { bottle: 'glass', cup: 'glass', mirror: 'glass', hourglass: 'glass', book: 'soft', diary: 'soft', doll: 'soft', rope: 'soft', letter: 'soft', ticket: 'soft', photo: 'wood', skull: 'wood', mask: 'wood' };
const P = { world: null, onHit: null };
const v3 = (a) => new C.Vec3(a.x, a.y, a.z);

P.start = function () {
  const w = P.world = new C.World({ gravity: new C.Vec3(0, -9.8, 0), allowSleep: true });
  w.broadphase = new C.SAPBroadphase(w); w.solver.iterations = 14; w.defaultContactMaterial.friction = 0.45; w.defaultContactMaterial.restitution = 0.18;
  w.defaultContactMaterial.contactEquationStiffness = 5e6; w.defaultContactMaterial.contactEquationRelaxation = 4;
  P.bodies = []; P.held = null;
  solid(new C.Box(new C.Vec3(8, 0.5, 8)), { x: 0, y: -0.5, z: 0 });
  const e = 5.12; for (const [x, z, a] of [[0, -e, 0], [0, e, Math.PI], [-e, 0, Math.PI / 2], [e, 0, -Math.PI / 2]]) { const b = solid(new C.Plane(), { x, y: 0, z }); b.quaternion.setFromEuler(0, a, 0); }
};
function solid(shape, at, q) { const b = new C.Body({ type: C.Body.STATIC, shape, position: v3(at) }); if (q) b.quaternion.set(q.x, q.y, q.z, q.w); P.world.addBody(b); return b; }
P.pillar = (x, z, r, h) => solid(new C.Cylinder(r, r, h, 10), { x, y: h / 2, z });
// Makes a drawn piece of furniture solid, mesh by mesh. Lids and doors come back apart, to be taken out when opened.
P.furniture = function (group, shut) {
  group.updateMatrixWorld(true); const moving = []; const pos = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(), c = new T.Vector3(), d = new T.Vector3();
  group.traverse(m => {
    if (!m.isMesh || m.isSprite || m.userData.trim || /Cone|Torus|Plane|Sphere/.test(m.geometry.type)) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); m.matrixWorld.decompose(pos, q, s); m.geometry.boundingBox.getSize(d).multiply(s); m.geometry.boundingBox.getCenter(c).multiply(s).applyQuaternion(q).add(pos);
    if (Math.max(d.x, d.y, d.z) < 0.2) return;
    const wide = /Cylinder|Lathe/.test(m.geometry.type) && d.x > 0.5, shape = wide ? new C.Cylinder(d.x / 2, d.x / 2, d.y, 16) : new C.Box(new C.Vec3(Math.max(0.05, d.x / 2), Math.max(0.045, d.y / 2), Math.max(0.05, d.z / 2)));
    const b = solid(shape, c, q); if (shut && m.parent !== group) moving.push(b);
  });
  return moving;
};
// Gives a carried object a body. asleep: it stays where it was set down until something touches it.
P.add = function (o, id, asleep) {
  const g = o.group, r = g.rotation.y; g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
  const b3 = new T.Box3(); g.traverse(m => { if (m.isMesh && m.material.visible) b3.expandByObject(m); });
  const size = b3.getSize(new T.Vector3()), mid = b3.getCenter(new T.Vector3()).sub(g.position), kind = ROUND[id];
  const shape = kind === 'ball' ? new C.Sphere((size.x + size.y + size.z) / 6) : kind === 'can' ? new C.Cylinder(Math.min(size.x, size.z) / 2, Math.min(size.x, size.z) / 2, size.y, 9) : new C.Box(new C.Vec3(size.x / 2, Math.max(0.03, size.y / 2), size.z / 2));
  const b = new C.Body({ mass: MASS[id] || 0.6, shape, linearDamping: 0.06, angularDamping: 0.3, sleepSpeedLimit: 0.16, sleepTimeLimit: 0.5 });
  b.quaternion.setFromEuler(0, r, 0); g.rotation.y = r; const off = mid.clone().applyQuaternion(g.quaternion);
  b.position.set(g.position.x + off.x, g.position.y + off.y + 0.01, g.position.z + off.z);
  o.body = b; o.mid = mid; o.sound = SOUND[id] || 'metal'; P.world.addBody(b); P.bodies.push(o);
  b.addEventListener('collide', e => { const v = Math.abs(e.contact.getImpactVelocityAlongNormal()); if (v > 0.9 && P.onHit) P.onHit(o, v); });
  if (asleep) b.sleep(); return b;
};
P.remove = function (o) { if (!o.body) return; if (P.held && P.held.o === o) P.held = null; P.world.removeBody(o.body); P.bodies.splice(P.bodies.indexOf(o), 1); o.body = null; P.wake(); };
P.open = function (list) { list.forEach(b => P.world.removeBody(b)); P.wake(); };
P.wake = () => P.bodies.forEach(o => o.body.wakeUp());
P.push = function (o, x, y, z, spin = 0) { const b = o.body; if (!b) return; b.wakeUp(); b.velocity.x += x; b.velocity.y += y; b.velocity.z += z; b.angularVelocity.x += z * spin; b.angularVelocity.z -= x * spin; };
P.jolt = function (up) { P.bodies.forEach((o, i) => P.push(o, Math.sin(i * 2.4) * up * 0.35, up * (0.6 + 0.4 * Math.abs(Math.sin(i * 1.7))), Math.cos(i * 2.4) * up * 0.35, 2)); };
P.blast = function (from, reach, power) { P.bodies.forEach(o => { const x = o.body.position.x - from.x, z = o.body.position.z - from.z, d = Math.hypot(x, z); if (d < reach) { const k = power * (1 - d / reach) / Math.max(0.3, d); P.push(o, x * k, power * 0.5 * (1 - d / reach), z * k, 2.5); } }); };
P.grab = function (o) { P.held = { o, to: null }; };
P.drop = function (max) { const h = P.held; P.held = null; if (!h || !h.o.body) return; const v = h.o.body.velocity, s = v.length(); if (s > max) v.scale(max / s, v); };
const q3 = new T.Quaternion(), off = new T.Vector3();
P.step = function (dt, tune) {
  P.world.gravity.y = P.float ? 1.1 : -tune.gravity;
  const h = P.held; if (h && h.to && h.o.body) { const b = h.o.body, k = tune.grab_pull; b.wakeUp(); const x = (h.to.x - b.position.x) * k, y = (h.to.y - b.position.y) * k, z = (h.to.z - b.position.z) * k, s = Math.min(1, 9 / Math.max(0.01, Math.hypot(x, y, z))); b.velocity.set(x * s, y * s, z * s); b.angularVelocity.scale(0.88, b.angularVelocity); }
  P.world.step(dt);
  for (const o of P.bodies) {
    const b = o.body, p = b.position; if (b.sleepState === C.Body.SLEEPING) continue;
    if (p.y < -0.6 || p.y > 7 || Math.abs(p.x) > 5.4 || Math.abs(p.z) > 5.4 || p.x !== p.x) { p.set(o.back.x, o.back.y + 0.6, o.back.z); b.velocity.setZero(); b.angularVelocity.setZero(); b.quaternion.set(0, 0, 0, 1); }
    P.place(o);
  }
};
P.place = function (o) { const b = o.body; q3.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w); off.copy(o.mid).applyQuaternion(q3); o.group.quaternion.copy(q3); o.group.position.set(b.position.x - off.x, b.position.y - off.y, b.position.z - off.z); };
root.PHYS = P;
})(window);
