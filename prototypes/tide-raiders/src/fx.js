// PROTOTYPE - NOT FOR PRODUCTION
import * as THREE from 'three';
import { G, V, rnd, clamp, TAU, lerp } from './core.js';
import { waterH } from './ocean.js';
import { MAT } from './models.js';

const MAXP = 3600, MAXB = 1400;
/** Particles, beams (tracers, arcs, ropes), debris, foam trails and splats. */
export class FX {
  constructor(scene, ocean) {
    this.scene = scene; this.foam = ocean.foam; this.density = 1;
    // --- particles
    this.parts = []; const g = (this.pg = new THREE.BufferGeometry());
    this.pp = new Float32Array(MAXP * 3); this.pc = new Float32Array(MAXP * 4); this.pd = new Float32Array(MAXP * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pp, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('col', new THREE.BufferAttribute(this.pc, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('dat', new THREE.BufferAttribute(this.pd, 3).setUsage(THREE.DynamicDrawUsage));
    this.pu = { uS: { value: 800 }, uNoise: { value: ocean.noise } };
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.pu, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 col; attribute vec3 dat; uniform float uS; varying vec4 c; varying vec3 d; void main(){ c=col; d=dat; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(dat.x*uS/max(-m.z,.1),1.,420.); c.a*=smoothstep(1.5,6.,-m.z); }`,
      fragmentShader: `uniform sampler2D uNoise; varying vec4 c; varying vec3 d; void main(){ vec2 q=gl_PointCoord-.5; float r=length(q)*2.; float s=sin(d.z),k=cos(d.z); vec2 n=vec2(q.x*k-q.y*s,q.x*s+q.y*k); float a,add=0.; vec3 col=c.rgb;
        if(d.y<.5){ float z=texture2D(uNoise,n*.42+d.z*.37).b; a=smoothstep(1.,.25,r+z*.75-.28)*c.a; col*=.62+z*.75-q.y*.35; }
        else if(d.y<1.5){ float z=texture2D(uNoise,n*.5+d.z).b; a=smoothstep(1.,.1,r+z*.8-.35)*c.a; col=mix(col,vec3(2.4,1.7,.8),smoothstep(.55,0.,r)*.7); add=.85; }
        else if(d.y<2.5){ float z=texture2D(uNoise,n*.9+d.z).a; a=smoothstep(1.,.3,r+z*.4-.1)*c.a; }
        else { a=pow(max(0.,1.-r),2.)*c.a; col*=1.+2.*smoothstep(.4,0.,r); add=1.; }
        if(a<.004) discard; gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-add)); }`,
    }));
    pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
    // --- beams
    const bg = (this.bg = new THREE.InstancedBufferGeometry()); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3)); bg.setIndex([0, 1, 2, 2, 1, 3]);
    this.ba = new Float32Array(MAXB * 3); this.bb = new Float32Array(MAXB * 3); this.bc = new Float32Array(MAXB * 4);
    bg.setAttribute('a', new THREE.InstancedBufferAttribute(this.ba, 3).setUsage(THREE.DynamicDrawUsage)); bg.setAttribute('b', new THREE.InstancedBufferAttribute(this.bb, 3).setUsage(THREE.DynamicDrawUsage)); bg.setAttribute('c', new THREE.InstancedBufferAttribute(this.bc, 4).setUsage(THREE.DynamicDrawUsage));
    const bm = new THREE.Mesh(bg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec3 a,b; attribute vec4 c; varying vec3 k; varying vec2 u; void main(){ k=c.rgb; u=vec2(position.x,position.y); vec4 A=viewMatrix*vec4(a,1.),B=viewMatrix*vec4(b,1.); vec3 d=normalize(B.xyz-A.xyz); vec4 p=mix(A,B,position.y); float w=max(c.a,-p.z*.0011); vec3 s=cross(d,normalize(p.xyz)); float l=length(s); s=l>.02?s/l:vec3(1.,0.,0.); p.xyz+=s*position.x*w; p.xyz+=d*(position.y*2.-1.)*w; gl_Position=projectionMatrix*p; }`,
      fragmentShader: `varying vec3 k; varying vec2 u; void main(){ float x=1.-abs(u.x); float e=smoothstep(0.,.12,u.y)*smoothstep(1.02,.9,u.y); float g=x*x; vec3 c=k*g+vec3(1.,.95,.85)*smoothstep(.62,.95,x)*step(.0,k.r)*.9*max(k.r,max(k.g,k.b)); gl_FragColor=vec4(c*e,.35*g*e); }`,
    }));
    bm.frustumCulled = false; bm.renderOrder = 6; scene.add(bm); this.bn = 0;
    this.splats = []; this.debris = []; this.trails = new Map(); this.bolts = [];
    this.chunk = new THREE.BoxGeometry(1, 0.18, 0.8); this.chunkMat = new THREE.MeshStandardMaterial({ color: 0x7d5a45, map: MAT.paint.map, metalness: 0.5, roughness: 0.6 });
    this.light = new THREE.PointLight(0xffa050, 0, 130, 1.4); scene.add(this.light);
  }
  /** kind: 0 smoke, 1 fire, 2 spray, 3 glow/spark */
  p(kind, x, y, z, vx, vy, vz, life, s0, s1, col, a = 1, grav = 0, drag = 1) {
    if (this.parts.length >= MAXP || (kind !== 1 && this.density < 1 && Math.random() > this.density)) return;
    this.parts.push({ kind, x, y, z, vx, vy, vz, life, max: life, s0, s1, r: col[0], g: col[1], b: col[2], a, grav, drag, seed: Math.random() * 6.28 });
  }
  beam(a, b, w, r, g, bl) { if (this.bn >= MAXB) return; const i = this.bn++; this.ba[i * 3] = a.x; this.ba[i * 3 + 1] = a.y; this.ba[i * 3 + 2] = a.z; this.bb[i * 3] = b.x; this.bb[i * 3 + 1] = b.y; this.bb[i * 3 + 2] = b.z; this.bc.set([r, g, bl, w], i * 4); }
  /** Jagged lightning that lives for `life` seconds and re-forks while alive. */
  bolt(a, b, w = 0.5, life = 0.25, col = [0.5, 0.75, 2]) { this.bolts.push({ a: a.clone(), b: b.clone(), w, life, max: life, col }); }
  drawBolt(o) {
    const n = 9, k = o.life / o.max, L = o.a.distanceTo(o.b) * 0.055, p = V().copy(o.a), q = V();
    for (let i = 1; i <= n; i++) { q.lerpVectors(o.a, o.b, i / n); if (i < n) q.add(V(rnd(-L, L), rnd(-L, L), rnd(-L, L))); this.beam(p, q, o.w * (0.5 + k * 0.5), o.col[0] * k * 1.6, o.col[1] * k * 1.6, o.col[2] * k * 1.6); p.copy(q); }
  }
  splat(x, z, r0, r1, kind, a, life) { if (this.splats.length < 260) this.splats.push({ x, z, r0, r1, kind, a, life, max: life }); }

  splash(x, z, s = 1) {
    const y = waterH(x, z); const n = Math.ceil(3 + s * 5);
    for (let i = 0; i < n; i++) this.p(2, x + rnd(-s, s) * 0.4, y, z + rnd(-s, s) * 0.4, rnd(-2.4, 2.4) * s, rnd(3, 8) * Math.sqrt(s), rnd(-2.4, 2.4) * s, rnd(0.5, 0.9), 0.5 * s, 1.7 * s, [0.85, 0.72, 0.66], 0.75, 11, 0.6);
    if (s > 0.55) this.splat(x, z, s, s * 3.2, 2, 0.7, 0.9);
  }
  sparks(x, y, z, n = 6, col = [2.2, 1.1, 0.35]) { for (let i = 0; i < n; i++) this.p(3, x, y, z, rnd(-9, 9), rnd(1, 11), rnd(-9, 9), rnd(0.2, 0.55), 0.42, 0.1, col, 1, 16, 0.7); }
  muzzle(p, d, s, col = [2.4, 1.3, 0.45]) {
    this.p(3, p.x, p.y, p.z, d.x * 8, d.y * 8, d.z * 8, 0.05, 2.1 * s, 1.1 * s, col, 1);
    this.p(1, p.x + d.x * s, p.y + d.y * s, p.z + d.z * s, d.x * 22, d.y * 22, d.z * 22, 0.07, 0.8 * s, 1.3 * s, [1.7, 0.75, 0.2], 0.9);
    if (Math.random() < 0.4) this.p(0, p.x, p.y, p.z, d.x * 6, 1.5, d.z * 6, 0.6, 0.6 * s, 2.2 * s, [0.4, 0.33, 0.31], 0.3, -1, 1.5);
  }
  explode(x, y, z, s = 1, water = true) {
    this.p(3, x, y + s, z, 0, 0, 0, 0.13, 9 * s, 15 * s, [2.8, 1.6, 0.7], 1);
    for (let i = 0; i < 9 + 5 * s; i++) this.p(1, x + rnd(-1, 1) * s, y + rnd(0, 1.5) * s, z + rnd(-1, 1) * s, rnd(-8, 8) * s, rnd(1, 11) * s, rnd(-8, 8) * s, rnd(0.35, 0.8), 2 * s, 5 * s, [1.7, 0.55, 0.12], 0.95, -2, 2.2);
    for (let i = 0; i < 7 + 5 * s; i++) this.p(0, x + rnd(-1, 1) * s, y + s, z + rnd(-1, 1) * s, rnd(-5, 5) * s, rnd(3, 9) * s, rnd(-5, 5) * s, rnd(1.2, 2.8), 2.4 * s, 8 * s, [0.12, 0.1, 0.1], 0.75, -1.2, 1.3);
    this.sparks(x, y + 1, z, 8 + 8 * s);
    if (water) { for (let i = 0; i < 8 * s; i++) { const a = rnd(TAU); this.p(2, x, y, z, Math.cos(a) * rnd(2, 8) * s, rnd(9, 20) * Math.sqrt(s), Math.sin(a) * rnd(2, 8) * s, rnd(0.9, 1.6), 1.2 * s, 4 * s, [0.8, 0.66, 0.6], 0.7, 13, 0.5); } this.splat(x, z, 2 * s, 14 * s, 2, 0.9, 1.6); this.splat(x, z, 3 * s, 8 * s, 1, 0.9, 3.5); }
    if (s > 0.6) { this.light.position.set(x, y + 4, z); this.light.intensity = Math.max(this.light.intensity, 1400 * s); }
    const d = G.camPos ? Math.hypot(x - G.camPos.x, z - G.camPos.z) : 999; G.shake = Math.min(1.6, G.shake + (s * 0.9) / (1 + d * 0.035));
  }
  /** Throws a mesh (or a generic scrap chunk) as physical debris. */
  fling(mesh, x, y, z, vx, vy, vz, life = 5, scale = 1) {
    const m = mesh || new THREE.Mesh(this.chunk, this.chunkMat); if (!mesh) m.scale.setScalar(scale * rnd(0.35, 0.95));
    if (this.debris.length > 90) { const o = this.debris.shift(); this.scene.remove(o.m); }
    m.position.set(x, y, z); this.scene.add(m); this.debris.push({ m, vx, vy, vz, rx: rnd(-7, 7), rz: rnd(-7, 7), life, wet: false, smoke: Math.random() < 0.6 });
  }
  /** Extends a foam wake. key identifies the source. */
  trail(key, x, z, heading, w, a) {
    let t = this.trails.get(key); if (!t) this.trails.set(key, (t = { pts: [], idle: 0 })); t.idle = 0;
    const l = t.pts[t.pts.length - 1]; if (l && Math.hypot(l.x - x, l.z - z) > 60) t.pts.length = 0;
    const len = t.pts.length; if (len < 2 || Math.hypot(t.pts[len - 2].x - x, t.pts[len - 2].z - z) > 3.4) { t.pts.push({ x, z, nx: Math.cos(heading), nz: -Math.sin(heading), w, a, t: 0 }); if (t.pts.length > 52) t.pts.shift(); } else Object.assign(l, { x, z, nx: Math.cos(heading), nz: -Math.sin(heading), a });
  }
  update(dt) {
    let n = 0; const P = this.parts;
    for (let i = 0; i < P.length; i++) { const p = P[i]; p.life -= dt; if (p.life <= 0) continue; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d - p.grav * dt; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.kind === 2 && p.vy < 0 && p.y < -4) continue; P[n++] = p; } P.length = n;
    this.splats = this.splats.filter((s) => (s.life -= dt) > 0); this.bolts = this.bolts.filter((s) => (s.life -= dt) > 0);
    for (const [k, t] of this.trails) { t.idle += dt; for (const q of t.pts) q.t += dt; while (t.pts.length && t.pts[0].t > 5.2) t.pts.shift(); if (!t.pts.length && t.idle > 1) this.trails.delete(k); }
    this.debris = this.debris.filter((o) => {
      o.life -= dt; const m = o.m; if (o.life <= 0) { this.scene.remove(m); return false; }
      const h = waterH(m.position.x, m.position.z);
      if (!o.wet) { o.vy -= 17 * dt; m.rotation.x += o.rx * dt; m.rotation.z += o.rz * dt; if (o.smoke && Math.random() < dt * 22) this.p(0, m.position.x, m.position.y, m.position.z, 0, 1, 0, 0.8, 0.6, 2, [0.16, 0.13, 0.12], 0.5); if (m.position.y < h) { o.wet = true; this.splash(m.position.x, m.position.z, 0.8); o.vx *= 0.2; o.vz *= 0.2; } } else { o.vy = lerp(o.vy, o.life > 2 ? (h - m.position.y) * 2 : -1.6, clamp(dt * 4, 0, 1)); o.vx *= 1 - dt; o.vz *= 1 - dt; }
      m.position.x += o.vx * dt; m.position.y += o.vy * dt; m.position.z += o.vz * dt; return true;
    });
    this.light.intensity *= Math.exp(-7 * dt);
  }
  /** Uploads particles and beams, and queues the frame's foam quads. */
  draw(viewH, fov) {
    const P = this.parts, cp = G.camPos; for (const p of P) p.d = (p.x - cp.x) ** 2 + (p.y - cp.y) ** 2 + (p.z - cp.z) ** 2; P.sort((a, b) => b.d - a.d);
    for (let i = 0; i < P.length; i++) { const p = P[i], t = 1 - p.life / p.max, k = i * 4; this.pp[i * 3] = p.x; this.pp[i * 3 + 1] = p.y; this.pp[i * 3 + 2] = p.z; this.pc[k] = p.r; this.pc[k + 1] = p.g; this.pc[k + 2] = p.b; this.pc[k + 3] = p.a * (p.kind === 0 ? Math.min(1, t * 8) * (1 - t) : 1 - t * t); this.pd[i * 3] = p.s0 + (p.s1 - p.s0) * t; this.pd[i * 3 + 1] = p.kind; this.pd[i * 3 + 2] = p.seed + (p.kind === 0 ? t * 0.8 : 0); }
    const g = this.pg; g.setDrawRange(0, P.length); for (const k of ['position', 'col', 'dat']) g.attributes[k].needsUpdate = true;
    this.pu.uS.value = viewH / (2 * Math.tan((fov * Math.PI) / 360));
    for (const b of this.bolts) this.drawBolt(b);
    this.bg.instanceCount = this.bn; for (const k of ['a', 'b', 'c']) this.bg.attributes[k].needsUpdate = true; this.bn = 0;
    const F = this.foam;
    for (const t of this.trails.values()) for (let i = 1; i < t.pts.length; i++) { const a = t.pts[i - 1], b = t.pts[i], wa = a.w * (1 + a.t * 0.75), wb = b.w * (1 + b.t * 0.75), f = (q) => q.a * Math.max(0, 1 - q.t / 5.2) ** 1.4; F.quad(a.x - a.nx * wa, a.z - a.nz * wa, a.x + a.nx * wa, a.z + a.nz * wa, b.x - b.nx * wb, b.z - b.nz * wb, b.x + b.nx * wb, b.z + b.nz * wb, 0, f(a), f(b)); }
    for (const s of this.splats) { const t = 1 - s.life / s.max; F.splat(s.x, s.z, s.r0 + (s.r1 - s.r0) * Math.sqrt(t), s.kind, s.a * (1 - t)); }
  }
  clear() { this.parts.length = this.splats.length = this.bolts.length = 0; for (const o of this.debris) this.scene.remove(o.m); this.debris.length = 0; this.trails.clear(); }
}
