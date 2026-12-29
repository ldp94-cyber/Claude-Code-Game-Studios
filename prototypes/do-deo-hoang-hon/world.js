// PROTOTYPE - NOT FOR PRODUCTION
// Question: Cảm giác lao dốc và ôm cua sát đường có mượt và đã không?
// Date: 2026-12-29
'use strict';
// world.js: the hill. The road line, the ground, the sea, the sky and everything beside the road.
// All of it is scenery built once from its own fixed seed, so it never touches the game's rng().
window.World = (() => {
  const HALF = 4;                       // half the road's width, m
  const SUN = new THREE.Vector3(-0.30, 0.235, -0.93).normalize();
  const SUN_RGB = [1.0, 0.77, 0.48];
  let sd = 77;
  const rnd = (a = 1, b) => {
    sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), sd | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const v = ((t ^ (t >>> 14)) >>> 0) / 4294967296; return b === undefined ? v * a : a + v * (b - a);
  };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // value noise, for the ground
  const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vnoise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b) * 2 - 1;
  };
  const fbm = (x, y, o = 4) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * vnoise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 5.7; a *= 0.5; } return s; };
  const ridge = (x, y, o = 5) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * (1 - Math.abs(vnoise(x, y)) * 2); x = x * 2.03 + 11.3; y = y * 2.03 + 3.1; a *= 0.5; } return s; };

  // ---- The road: length in metres, turn in degrees (right is positive) ---------------------
  const PLAN = [[150, 0], [130, 25], [70, 0], [120, -55], [60, 0], [72, 80], [90, 0], [110, -60], [70, 0], [62, -72],
    [110, 20], [78, 92], [150, 0], [130, -40], [66, 52], [66, -58], [66, 52], [120, 0], [74, -82], [100, 0], [84, 76],
    [160, 5], [90, -30], [330, 0]];
  const N = PLAN.reduce((s, p) => s + p[0], 0), FINISH = N - 190;
  const px = new Float32Array(N + 1), py = new Float32Array(N + 1), pz = new Float32Array(N + 1), hd = new Float32Array(N + 1), kv = new Float32Array(N + 1);
  {
    const k0 = new Float32Array(N + 1); let i = 0;
    for (const [len, deg] of PLAN) for (let j = 0; j < len; j++) k0[i++] = deg * Math.PI / 180 / len;
    for (i = 0; i <= N; i++) { let s = 0, w = 0; for (let j = -14; j <= 14; j++) { const q = 15 - Math.abs(j); s += q * k0[clamp(i + j, 0, N)]; w += q; } kv[i] = s / w; }
    let x = 0, z = 0, h = -0.12, y = 0; const g = [];
    for (i = 0; i <= N; i++) {
      px[i] = x; pz[i] = z; hd[i] = h;
      const sl = 0.072 + 0.022 * Math.sin(i * 0.0113) + 0.014 * Math.sin(i * 0.031 + 1) - 0.03 * smooth(N - 260, N, i); g[i] = sl; py[i] = y; y -= sl;
      h += kv[i]; x += Math.sin(h); z -= Math.cos(h);
    }
    const lift = 13 - y; for (i = 0; i <= N; i++) py[i] += lift;
  }
  // a place on the road: s along, n to the right
  const at = (s, n = 0, o = {}) => {
    s = clamp(s, 0, N - 1.001); const i = Math.floor(s), t = s - i;
    const h = mix(hd[i], hd[i + 1], t), rx = Math.cos(h), rz = Math.sin(h);
    o.h = h; o.k = mix(kv[i], kv[i + 1], t); o.slope = py[i] - py[i + 1];
    o.x = mix(px[i], px[i + 1], t) + rx * n; o.z = mix(pz[i], pz[i + 1], t) + rz * n; o.y = mix(py[i], py[i + 1], t) + crown(n);
    return o;
  };
  const crown = n => -0.018 * Math.abs(n);

  // ---- The ground beside it --------------------------------------------------------------
  const cliffAt = s => smooth(-0.08, 0.2, vnoise(s / 85 + 3.3, 9.1) + 0.25 * vnoise(s / 23, 2.2));
  const wall = (s, a, c) => { // ledges and buttresses, where the hill was cut for the road
    if (c <= 0 || a < 7.5) return 0; const o = 0.9 * vnoise(s / 6.5, 3.1) + 0.45 * vnoise(s / 2.3, 8.7), h = 6.4 * c * (1 + 0.35 * vnoise(s / 13, 21)), t = (a - 9.7 - o) / 1.9, k = clamp(t, 0, 1), st = Math.floor(k * 3) / 3 + smooth(0.45, 1, (k * 3) % 1) / 3;
    return h * mix(smooth(0, 1, k), k >= 1 ? 1 : st, 0.65) + (k > 0 ? 0.35 * c * vnoise(s / 1.4, a * 2.1) : 0);
  };
  const side = (s, d) => { // height next to the road, against the road's own height
    const a = Math.abs(d), e = 0.10 * fbm(s / 7, d / 3 + 40, 3);
    if (a <= 4) return crown(d);
    if (d > 0) {
      const c = cliffAt(s);
      return crown(4) - 0.05 - 0.22 * smooth(4.6, 6, a) + 1.0 * smooth(6.4, 10, a) + wall(s, a, c) + Math.max(0, a - 9) * 0.34 + e * smooth(4, 7, a) * 3;
    }
    return crown(4) - 0.05 + 0.22 * smooth(4.8, 6.4, a) - 0.9 * smooth(6.6, 10, a) - Math.max(0, a - 9) * 0.30 + e * smooth(4, 7, a) * 3;
  };
  const CELL = 5, REACH = 230, HC = 24;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i <= N; i += 10) { x0 = Math.min(x0, px[i]); x1 = Math.max(x1, px[i]); z0 = Math.min(z0, pz[i]); z1 = Math.max(z1, pz[i]); }
  x0 = Math.floor(x0 - REACH); z0 = Math.floor(z0 - REACH);
  const GX = Math.ceil((x1 + REACH - x0) / CELL) + 1, GZ = Math.ceil((z1 + REACH - z0) / CELL) + 1;
  // the nearest road point, found coarse then fine
  const near = (x, z) => {
    let b = 1e18, bi = 0;
    for (let i = 0; i <= N; i += 16) { const q = (x - px[i]) ** 2 + (z - pz[i]) ** 2; if (q < b) { b = q; bi = i; } }
    for (let i = Math.max(0, bi - 18); i <= Math.min(N, bi + 18); i++) { const q = (x - px[i]) ** 2 + (z - pz[i]) ** 2; if (q < b) { b = q; bi = i; } }
    const r = (x - px[bi]) * Math.cos(hd[bi]) + (z - pz[bi]) * Math.sin(hd[bi]);
    return { i: bi, d: (r < 0 ? -1 : 1) * Math.sqrt(b) };
  };
  const wild = (x, z, s, d, ry) => { // away from the road: hills to the right, down to the sea on the left
    if (d > 0) { const f = smooth(20, 420, d); return ry + d * 0.34 + f * (150 * (ridge(x / 520, z / 520) - 0.15)) + 9 * fbm(x / 60, z / 60) * smooth(12, 60, d); }
    const a = -d, fall = a * 0.30 + 26 * smooth(60, 130, a + 20 * fbm(x / 70, z / 70, 3));
    return Math.max(ry - fall + 7 * fbm(x / 55, z / 55) * smooth(12, 50, a), -9);
  };
  const gh = new Float32Array(GX * GZ), gd = new Float32Array(GX * GZ), gs = new Float32Array(GX * GZ);
  for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) {
    const x = x0 + i * CELL, z = z0 + j * CELL, q = near(x, z), a = Math.abs(q.d), k = j * GX + i, ry = py[q.i];
    gd[k] = q.d; gs[k] = q.i;
    const nr = ry + side(q.i, clamp(q.d, -14, 14)) + (a > 14 ? Math.sign(q.d) * (a - 14) * 0.32 : 0), wl = wild(x, z, q.i, q.d, ry);
    gh[k] = mix(nr, wl, smooth(14, 46, a));
  }
  { // two arms of a bend can ask for different heights: relax the ground between them
    const t = new Float32Array(gh.length);
    for (let it = 0; it < 14; it++) {
      t.set(gh);
      for (let j = 1; j < GZ - 1; j++) for (let i = 1; i < GX - 1; i++) {
        const k = j * GX + i, w = smooth(13, 34, Math.abs(gd[k])); if (w === 0) continue;
        const m = (t[k - 1] + t[k + 1] + t[k - GX] + t[k + GX]) / 4; if (Math.abs(m - t[k]) > 0.5 || it < 2) gh[k] = mix(t[k], m, w * 0.8);
      }
    }
  }
  const height = (x, z) => { // the ground as drawn, away from the road's own strip
    const u = clamp((x - x0) / CELL, 0, GX - 1.01), v = clamp((z - z0) / CELL, 0, GZ - 1.01), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * GX + i;
    return mix(mix(gh[k], gh[k + 1], a), mix(gh[k + GX], gh[k + GX + 1], a), b);
  };
  const strip = (s, n) => { const p = at(s, 0); return p.y + side(s, n); }; // the strip's own height, |n| up to 10

  // ---- Air: far things take the colour of the light behind them ---------------------------
  const v3 = v => `vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`;
  const AIR = `
    vec3 airColor(vec3 dir){ float s=max(dot(dir,${v3(SUN)}),0.0);
      return vec3(0.27,0.38,0.55)*0.62 + vec3(1.0,0.72,0.42)*(0.20*pow(s,3.0)+0.62*pow(s,16.0)); }
    vec3 addAir(vec3 c, vec3 v, float camY){ float d=length(v); vec3 dir=v/max(d,1e-4);
      float dens=0.00040*exp(-max(camY+0.5*v.y,0.0)/320.0); float s=max(dot(dir,${v3(SUN)}),0.0);
      float f=1.0-exp(-d*dens*(1.0+1.3*pow(s,5.0))); return mix(c,airColor(dir),f); }`;
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vAir;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\n vAir = mvPosition.xyz;\n#endif';
  C.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogDensity; varying vec3 vAir;\n ${AIR}\n#endif`;
  C.fog_fragment = '#ifdef USE_FOG\n { vec3 aw = (vec4(vAir,0.0)*viewMatrix).xyz; gl_FragColor.rgb = addAir(gl_FragColor.rgb, aw, cameraPosition.y); }\n#endif';

  // ---- Building the scene ------------------------------------------------------------------
  const bytes = n => { const b = atob(window.FILES[n]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
  const tex = {};
  const late = []; let loaded = false;
  const onLoaded = f => { if (loaded) f(); else late.push(f); };
  // starts every picture at once and returns straight away: the page's load event waits for them
  const loadTextures = onStep => {
    const names = Object.keys(window.FILES).filter(n => !n.endsWith('.bin')); let done = 0;
    return Promise.all(names.map(n => new Promise((ok, no) => {
      const im = new Image(), t = new THREE.Texture(im), key = n.split('.')[0]; t.anisotropy = /^road|^grass|^dirt/.test(key) ? 8 : 2;
      if (key !== 'sky' && !key.startsWith('plants')) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      if (!/_n$|_sun$|^sky$/.test(key)) t.colorSpace = THREE.SRGBColorSpace;
      tex[key] = t; im.onload = () => { t.needsUpdate = true; onStep(++done / names.length); ok(); }; im.onerror = () => no(new Error('Không mở được hình: ' + n));
      im.src = URL.createObjectURL(new Blob([bytes(n)], { type: n.endsWith('jpg') ? 'image/jpeg' : 'image/webp' }));
    }))).then(() => { loaded = true; late.forEach(f => f()); });
  };
  const tile = (t, x, y) => { const q = t.clone(); q.version = 0; q.repeat.set(x, y); onLoaded(() => { q.needsUpdate = true; }); return q; };
  let bin = null;
  const TYPES = { f4: Float32Array, i1: Int8Array, u1: Uint8Array, u2: Uint16Array, u4: Uint32Array };
  const arr = ([t, o, n]) => { bin = bin || bytes('geo.bin').buffer; return new TYPES[t](bin, o, n); };
  const geo = name => {
    const d = window.PACK.geo[name], g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(arr(d.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(arr(d.N), 4, true));
    if (d.U) g.setAttribute('uv', new THREE.BufferAttribute(arr(d.U), 2)); g.setIndex(new THREE.BufferAttribute(arr(d.I), 1)); g.computeBoundingSphere(); return g;
  };

  // a coarser index over the same points: those in one small cell share one of them
  const coarse = (g, cell) => {
    const P = g.attributes.position.array, I = g.index.array, M = new Map(), rep = new Uint32Array(P.length / 3), out = [];
    for (let i = 0; i < I.length; i++) { const v = I[i]; if (rep[v]) continue; const k = Math.round(P[v * 3] / cell) + ',' + Math.round(P[v * 3 + 1] / cell) + ',' + Math.round(P[v * 3 + 2] / cell); let q = M.get(k); if (q === undefined) M.set(k, q = v); rep[v] = q + 1; }
    for (let i = 0; i < I.length; i += 3) { const a = rep[I[i]] - 1, b = rep[I[i + 1]] - 1, c = rep[I[i + 2]] - 1; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
    return out;
  };
  // what is drawn from where the camera stands: far things coarser, then not at all
  const zones = [];
  const zone = (o, far, near = -1e9, x = null) => { zones.push({ o, far, near, c: x || (o.boundingSphere || o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)) }); return o; };
  const look = cam => { const p = cam.position; for (const z of zones) { const d = Math.hypot(p.x - z.c.center.x, p.z - z.c.center.z) - z.c.radius; z.o.visible = d < z.far && d >= z.near; } };

  const shared = { time: { value: 0 }, wind: { value: 1 } };
  const SKY_GLSL = `uniform sampler2D sky; vec3 skyAt(vec3 d){
      float az=atan(d.x*${(-SUN.z).toFixed(5)}+d.z*${(SUN.x).toFixed(5)}, -(d.z*${(-SUN.z).toFixed(5)}-d.x*${(SUN.x).toFixed(5)}));
      float el=asin(clamp(d.y,-1.0,1.0))/1.5708; float e2=max(el,0.0)*(0.52+0.48*max(el,0.0));
      vec3 c=texture2D(sky,vec2(0.5+az/6.28319, clamp(e2,0.002,0.998))).rgb; c=c*c*6.0; return c/(1.0+0.42*max(c.r,max(c.g,c.b))); }`;
  const skyMaterial = env => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sky: { value: tex.sky } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 vD; ${SKY_GLSL} ${AIR}
      void main(){ vec3 d=normalize(vD); vec3 c=skyAt(d)*vec3(1.10,1.06,1.05)*1.05; float s=max(dot(d,${v3(SUN)}),0.0);
        ${env ? `c=min(c,vec3(5.0)); if(d.y<0.0) c=mix(vec3(0.20,0.145,0.085), airColor(d), smoothstep(-0.25,0.0,d.y));`
      : `c+=vec3(1.0,0.80,0.52)*(0.05*pow(s,8.0)+0.30*pow(s,60.0)+1.8*pow(s,700.0)+30.0*smoothstep(0.99970,0.99988,s));
         float h=exp(-max(d.y,0.0)*9.0); c=mix(c,airColor(d),h*0.62);`}
        gl_FragColor=vec4(c,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

  function build(renderer, scene) {
    scene.fog = new THREE.FogExp2(0x8899aa, 0.0005);
    // sky, and the light it gives everything
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), skyMaterial(false)); dome.frustumCulled = false; dome.renderOrder = 10;
    dome.onBeforeRender = (r, s, cam) => { dome.matrixWorld.copyPosition(cam.matrixWorld); dome.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, dome.matrixWorld); }; scene.add(dome);
    const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), skyMaterial(true)));
    onLoaded(() => { const pm = new THREE.PMREMGenerator(renderer), was = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; scene.environment = pm.fromScene(es, 0, 0.1, 50).texture; renderer.toneMapping = was; scene.environmentIntensity = 0.95; pm.dispose(); });
    const sun = new THREE.DirectionalLight(new THREE.Color(...SUN_RGB), 6.2);
    sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 24, bottom: -14, near: 60, far: 190 }); sun.shadow.bias = -0.00006; sun.shadow.normalBias = 0.022; sun.shadow.intensity = 0.96;
    scene.add(sun, sun.target);

    road(scene); ground(scene); sea(scene); plants(scene); rocks(scene); poles(scene); signs(scene);
    return { sun, dome };
  }

  // ---- The road and its verge, one strip in pieces of 80 m -------------------------------
  const PIECE = 120;
  function road(scene) {
    const m = new THREE.MeshStandardMaterial({ map: tex.road, normalMap: tex.road_n, roughness: 0.56, metalness: 0, normalScale: new THREE.Vector2(0.9, 0.9) });
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 lane; varying vec2 vLane;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLane=lane;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec2 vLane;
        float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
        float band(float x,float c,float w){ float a=fwidth(x)+0.004; return 1.0-smoothstep(w-a,w+a,abs(x-c)); }
        float paintR=0.0;`)
        .replace('#include <map_fragment>', `
          vec3 rc=texture2D(map,vMapUv).rgb, r2=texture2D(map,vMapUv*0.31+0.37).rgb; float big=vn(vLane*vec2(0.55,0.09)), mid=vn(vLane*vec2(2.3,0.7)+9.0);
          vec3 base=mix(rc,r2,0.35)*vec3(1.22,1.10,0.98)*(0.72+0.42*big+0.16*mid);
          float track=exp(-pow((abs(abs(vLane.x)-1.95)-0.72)/0.34,2.0)); base*=1.0-0.17*track;                 // worn by wheels
          float patchy=step(0.66,vn(floor(vLane*vec2(0.5,0.11))*7.7)); base*=1.0-0.20*patchy*smoothstep(0.0,0.05,fract(vLane.x*0.5))*smoothstep(1.0,0.95,fract(vLane.x*0.5));
          float seal=vLane.x*1.0+0.9*(vn(vec2(vLane.y*0.21,3.0))-0.5)+0.16*(vn(vec2(vLane.y*1.7,8.0))-0.5);
          float on=smoothstep(0.42,0.5,vn(vec2(vLane.y*0.03,1.0))); float crack=(band(seal,-2.4,0.022)+band(seal,1.35,0.018))*on; base*=1.0-0.72*clamp(crack,0.0,1.0);
          float wear=0.42+0.58*smoothstep(0.22,0.62,vn(vLane*vec2(9.0,3.2))+0.35*rc.g);
          float ye=(band(vLane.x,-0.13,0.055)+band(vLane.x,0.13,0.055))*wear, wh=band(abs(vLane.x),3.62,0.06)*wear;
          base=mix(base,vec3(0.78,0.44,0.07),ye*0.88); base=mix(base,vec3(0.74,0.71,0.64),wh*0.85);
          float dust=smoothstep(3.55,4.05,abs(vLane.x)+0.5*(vn(vLane*vec2(1.7,0.6))-0.5)); base=mix(base,vec3(0.40,0.29,0.18)*(0.7+0.5*mid),dust*0.8);
          paintR=dust; diffuseColor.rgb*=base;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness+0.10*(big-0.5)-0.09*track+0.35*paintR,0.3,1.0);');
    };
    const cols = [-4.12, -3, -1.5, 0, 1.5, 3, 4.12];
    const vm = groundMaterial(true), vc = [4.05, 4.7, 5.5, 6.4, 7.4, 8.6, 10.2], vr = [4.05, 4.7, 5.6, 6.8, 8.2, 8.9, 9.4, 9.8, 10.2, 10.6, 11, 11.5, 12.1, 13, 14.4];
    for (let s0 = 0; s0 < N; s0 += PIECE) {
      const s1 = Math.min(N, s0 + PIECE);
      const make = (cs, h, mat, verge) => {
        const P = [], U = [], L = [], I = [], w = cs.length, st = cs === vr ? 1.25 : 2; let r = 0;
        for (let s = s0; ; s += st) {
          s = Math.min(s, s1); const p = at(s, 0);
          for (const n of cs) { P.push(p.x + Math.cos(p.h) * n, p.y + h(s, n), p.z + Math.sin(p.h) * n); L.push(n, s); if (verge) U.push((p.x + Math.cos(p.h) * n) / 3.2, (p.z + Math.sin(p.h) * n) / 3.2); else U.push(n / 3.4, s / 3.4); }
          if (r > 0) for (let i = 0; i < w - 1; i++) { const a = (r - 1) * w + i, b = r * w + i; I.push(a, a + 1, b, a + 1, b + 1, b); }
          r++; if (s >= s1) break;
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('lane', new THREE.Float32BufferAttribute(L, 2)); g.setIndex(I); g.computeVertexNormals();
        const o = new THREE.Mesh(g, mat); o.receiveShadow = true; scene.add(o); return zone(o, verge ? 420 : 1100);
      };
      make(cols, (s, n) => crown(n), m, false); make(vr, (s, n) => side(s, n) - 0.5 * smooth(13, 14.4, n), vm, true); make(vc.map(x => -x).reverse(), side, vm, true);
    }
  }
  function groundMaterial(verge) {
    const m = new THREE.MeshStandardMaterial({ map: tex.dirt, normalMap: tex.dirt_n, roughness: 0.95, metalness: 0 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { tGrass: { value: tex.grass }, tRock: { value: tex.rock } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.0)).xyz; vNw=normal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vW, vNw; uniform sampler2D tGrass, tRock;
        float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }`)
        .replace('#include <map_fragment>', `
          vec2 q=vW.xz; float far=smoothstep(40.0,260.0,distance(vW,cameraPosition));
          vec3 dirt=mix(texture2D(map,q/3.2).rgb,texture2D(map,q/23.0).rgb,0.35+0.4*far), gr=mix(texture2D(tGrass,q/2.6).rgb,texture2D(tGrass,q/19.0).rgb,0.35+0.4*far);
          float n1=vn(q*0.035), n2=vn(q*0.17+5.0), n3=vn(q*0.9); float steep=1.0-smoothstep(0.62,0.86,normalize(vNw).y+0.10*(n3-0.5));
          vec3 straw=gr*gr*vec3(1.50,1.24,0.72)*(0.75+0.5*n2); vec3 soil=mix(vec3(dot(dirt,vec3(0.36))),dirt,0.45)*vec3(1.10,1.0,0.84);
          vec3 c=mix(soil,straw,smoothstep(0.20,0.50,n2*0.6+n1*0.55${verge ? '-0.12' : ''}));
          c=mix(c,vec3(0.105,0.118,0.045)*(0.7+0.7*n3),smoothstep(0.60,0.78,n1*0.7+n2*0.45)*0.75*(0.25+0.75*far));      // dry scrub, seen from afar
          vec3 rk=mix(texture2D(tRock,vec2((q.x+q.y)/9.0,vW.y/9.0)).rgb,texture2D(tRock,vec2((q.x-q.y)/31.0,vW.y/27.0)).rgb,0.4); rk=mix(vec3(dot(rk,vec3(0.33))),rk,0.30)*vec3(1.95,1.78,1.52)*(0.62+0.5*vn(vec2((q.x+q.y)*0.55,vW.y*1.3))+0.25*vn(vec2((q.x-q.y)*2.1,vW.y*3.1)));
          c=mix(c,rk,steep); c=mix(c,c*vec3(0.55,0.50,0.46),1.0-smoothstep(1.0,5.0,vW.y));                              // wet by the sea
          diffuseColor.rgb*=c;`)
        .replace('#include <normal_fragment_maps>', C.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale*(1.0-0.9*smoothstep(12.0,90.0,distance(vW,cameraPosition)));'));
    };
    return m;
  }
  function ground(scene) {
    const m = groundMaterial(false), B = 36, hid = (i, j) => Math.abs(gd[j * GX + i]) > REACH + 12;
    for (let bj = 0; bj < GZ - 1; bj += B) for (let bi = 0; bi < GX - 1; bi += B) {
      const w = Math.min(B, GX - 1 - bi), h = Math.min(B, GZ - 1 - bj), P = [], Nn = [], U = [], I = [];
      for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) {
        const a = bi + i, b = bj + j, k = b * GX + a, d = Math.abs(gd[k]);
        const l = gh[b * GX + Math.max(0, a - 1)], r = gh[b * GX + Math.min(GX - 1, a + 1)], u = gh[Math.max(0, b - 1) * GX + a], v = gh[Math.min(GZ - 1, b + 1) * GX + a];
        const n = new THREE.Vector3(l - r, 2 * CELL, u - v).normalize(); Nn.push(n.x, n.y, n.z);
        P.push(x0 + a * CELL, gh[k] - (gd[k] > 0 && d < 13.6 ? 0.9 + 6.5 * cliffAt(gs[k]) * smooth(7, 9, d) : d < 9.5 ? 0.9 : 0), z0 + b * CELL); U.push((x0 + a * CELL) / 3.2, (z0 + b * CELL) / 3.2);
      }
      const W1 = w + 1, edge = (i, j) => { const k = j * W1 + i, q = P.length / 3; P.push(P[k * 3], P[k * 3 + 1] - 5, P[k * 3 + 2]); Nn.push(Nn[k * 3], Nn[k * 3 + 1], Nn[k * 3 + 2]); U.push(U[k * 2], U[k * 2 + 1]); return q; };
      const faces = st => { const L = []; for (let j = 0; j < h; j += st) for (let i = 0; i < w; i += st) { const i1 = Math.min(w, i + st), j1 = Math.min(h, j + st); if (hid(bi + i, bj + j) && hid(bi + i1, bj + j1)) continue; const a = j * W1 + i, e = j * W1 + i1, c = j1 * W1 + i, f = j1 * W1 + i1; L.push(a, c, e, e, c, f); } return L; };
      const fine = faces(1), rough = faces(3); if (!fine.length) continue;
      const rim = []; for (let i = 0; i < w; i += 3) for (const j of [0, h]) { const e = Math.min(w, i + 3); if (hid(bi + i, bj + j) || hid(bi + e, bj + j)) continue; const a = j * W1 + i, b = j * W1 + e, c = edge(i, j), d = edge(e, j); rim.push(a, b, c, b, d, c, a, c, b, b, c, d); }
      for (let j = 0; j < h; j += 3) for (const i of [0, w]) { const e = Math.min(h, j + 3); if (hid(bi + i, bj + j) || hid(bi + i, bj + e)) continue; const a = j * W1 + i, b = e * W1 + i, c = edge(i, j), d = edge(i, e); rim.push(a, b, c, b, d, c, a, c, b, b, c, d); }
      const pa = new THREE.Float32BufferAttribute(P, 3), na = new THREE.Float32BufferAttribute(Nn, 3), ua = new THREE.Float32BufferAttribute(U, 2);
      for (const [L, n0, n1] of [[fine, -1e9, 150], [rough.concat(rim), 150, 1e9]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', pa); g.setAttribute('normal', na); g.setAttribute('uv', ua); g.setIndex(L); const o = new THREE.Mesh(g, m); o.receiveShadow = n0 < 0; scene.add(o); zone(o, n1, n0); }
    }
    // the far country, one coarse sheet: ranges on the right, a long headland across the water
    const F = 125, x2 = -6500, z2 = -9500, FX = 122, FZ = 97, P = [], I = [], U = [], seaLine = z => { let b = 0, w = 0; for (let i = 0; i <= N; i += 60) { const q = 1 / (400 + (z - pz[i]) ** 2) ** 2; b += px[i] * q; w += q; } return b / w; };
    for (let j = 0; j < FZ; j++) { const z = z2 + j * F, c = z < pz[N] ? px[N] - 120 - (pz[N] - z) * 0.10 : seaLine(z) - 170;
      for (let i = 0; i < FX; i++) {
        const x = x2 + i * F, inl = x - c - 260 * fbm(z / 900, 3.3, 3), r = ridge(x / 1500, z / 1500);
        let y = inl > 0 ? Math.min(inl * 0.16, 120) * (0.7 + 0.5 * r) + smooth(300, 3200, inl) * 780 * (0.18 + 0.82 * Math.max(0, r)) + 34 * fbm(x / 240, z / 240) * smooth(0, 500, inl) : -30;
        const hl = 1 - Math.abs((z + 5200 + 0.22 * x + 300 * fbm(x / 1100, 8.8, 3)) / 620), w = smooth(-3600, -700, x); if (hl > 0) y = Math.max(y, -20 + 210 * smooth(0, 0.9, hl) * w * (0.6 + 0.6 * r));
        const gx = (x - x0) / CELL, gz = (z - z0) / CELL; if (gx > 0 && gz > 0 && gx < GX - 1 && gz < GZ - 1) { const k = Math.round(gz) * GX + Math.round(gx), d = Math.abs(gd[k]); if (d < REACH + 60) y = Math.min(y, gh[k] - 26); else y = mix(gh[k], y, smooth(REACH, REACH + 240, d)); }
        P.push(x, y, z); U.push(x / 3.2, z / 3.2);
        if (i && j) { const a = (j - 1) * FX + i - 1, b = j * FX + i - 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
      } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, m));
  }

  function sea(scene) {
    const m = new THREE.MeshStandardMaterial({ color: 0x0a2c40, roughness: 0.2, metalness: 0, normalMap: tex.water_n });
    m.onBeforeCompile = sh => {
      sh.uniforms.time = shared.time;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float time; vec2 slopeSum;')
        .replace('#include <normal_fragment_maps>', `vec2 q=vW.xz; float dw=distance(vW,cameraPosition); vec2 a=texture2D(normalMap,q/38.0+time*vec2(0.011,0.017)).xy*2.0-1.0, b=texture2D(normalMap,q.yx/97.0-time*vec2(0.007,0.004)).xy*2.0-1.0, c2=texture2D(normalMap,q/410.0+time*0.001).xy*2.0-1.0;
          slopeSum=(a*0.55*exp(-dw/900.0)+b*0.5+c2*0.35)*0.34; vec3 nw=normalize(vec3(-slopeSum.x,1.0,-slopeSum.y)); normal=normalize((viewMatrix*vec4(nw,0.0)).xyz);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(0.17,0.34,smoothstep(200.0,3000.0,distance(vW,cameraPosition)));')
        .replace('#include <emissivemap_fragment>', 'float cap=texture2D(normalMap,vW.xz/63.0+time*0.004).z*texture2D(normalMap,vW.zx/21.0-time*0.01).z; totalEmissiveRadiance+=vec3(0.32,0.34,0.36)*smoothstep(0.985,0.997,cap)*0.6;');
    };
    const g = new THREE.CircleGeometry(16000, 48); g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, m); o.position.set(0, 0, -1500); scene.add(o);
  }

  // ---- Plants: cards that turn to the viewer, lit by pictures of the light -----------------
  const plantMaterial = () => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, fog: true, alphaToCoverage: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]),
    vertexShader: `attribute vec4 spot; attribute vec4 card; attribute vec4 look; uniform float time, wind; varying vec2 vUv; varying vec3 vSun; varying vec4 vLook; varying float vUp;
      #include <common>
      #include <fog_pars_vertex>
      void main(){ vec3 r=normalize(vec3(viewMatrix[0][0],0.0,viewMatrix[2][0])); vec3 f=normalize(cross(vec3(0.0,1.0,0.0),r)); // f: to the viewer
        float flip=look.x<0.0?-1.0:1.0; vec2 s=vec2(abs(look.x),look.y); vec3 w=spot.xyz; float up=uv.y; if(look.w>0.1) s*=1.0-smoothstep(105.0,150.0,distance(w,cameraPosition)); float ph=spot.x*0.7+spot.z*0.9;
        w+=r*(position.x*s.x); w.y+=up*s.y; w+=r*up*up*s.y*look.w*wind*(0.5*sin(time*2.1+ph)+0.35*sin(time*5.3+ph*2.0)+0.25);
        vUv=card.xy+card.zw*vec2(flip>0.0?uv.x:1.0-uv.x,uv.y); vUp=up; vLook=vec4(look.z,spot.w,look.w,0.0);
        float bk=dot(${v3(SUN)},-f), sd=dot(${v3(SUN)},r); vSun=vec3(max(bk,0.0),max(-sd,0.0)+0.55*max(-bk,0.0),max(sd,0.0)+0.55*max(-bk,0.0)); if(flip<0.0) vSun=vSun.xzy;
        vec4 mvPosition=viewMatrix*vec4(w,1.0); gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D plants, plantsSun; varying vec2 vUv; varying vec3 vSun; varying vec4 vLook; varying float vUp;
      #include <common>
      #include <fog_pars_fragment>
      void main(){ vec4 t=texture2D(plants,vUv); float a=t.a; a=(a-0.42)/max(fwidth(a),0.0001)+0.5; if(a<0.05) discard;
        vec3 k=texture2D(plantsSun,vUv).rgb; k=k*k*4.0; float su=dot(k,vSun);
        vec3 sky=vec3(0.62,0.74,0.95)*0.52, sun=vec3(${SUN_RGB.join(',')})*6.2/3.1416; float open=mix(0.40,1.0,smoothstep(0.0,0.5,vUp));
        vec3 alb=t.rgb*mix(vec3(1.0),vec3(1.18,1.06,0.62),vLook.x); alb*=vLook.y;
        alb=mix(vec3(dot(alb,vec3(0.33))),alb,vLook.z>0.1?0.72:1.0); vec3 c=alb*(sky*open+sun*su*1.45*mix(0.55,1.0,smoothstep(0.0,0.35,vUp)));
        gl_FragColor=vec4(c,min(a,1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  let plantMat = null, plantDepth = null;
  function plants(scene) {
    plantMat = plantMaterial(); Object.assign(plantMat.uniforms, { plants: { value: tex.plants }, plantsSun: { value: tex.plants_sun }, time: shared.time, wind: shared.wind });
    tex.plants.colorSpace = THREE.SRGBColorSpace;
    plantDepth = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { plants: { value: tex.plants } },
      vertexShader: 'attribute vec4 spot; attribute vec4 card; attribute vec4 look; varying vec2 vUv; void main(){ vec3 r=normalize(vec3(viewMatrix[0][0],0.0,viewMatrix[2][0])); vec3 w=spot.xyz+r*position.x*abs(look.x); w.y+=uv.y*look.y; vUv=card.xy+card.zw*uv; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0); }',
      fragmentShader: 'uniform sampler2D plants; varying vec2 vUv; void main(){ if(texture2D(plants,vUv).a<0.45) discard; gl_FragColor=vec4(1.0); }' });
    const A = window.PACK.atlas, grass = ['grassA', 'grassB', 'grassC'], trees = ['treeA', 'treeB', 'treeC'].filter(k => A[k]), bush = ['bushA', 'bushB', 'bushC', 'bushD', 'rooi'].filter(k => A[k]);
    const quad = new THREE.PlaneGeometry(1, 1);
    const put = (L, kind, x, y, z, size, warm, lum, sway) => { const c = A[kind], w = c.size[0] / c.size[1] * size; L.push([x, y, z, lum, ...c.uv, rnd() < 0.5 ? -w : w, size, warm, sway]); };
    const ground = (s, n) => (n > 0 ? n < 14 : n > -9.5) ? strip(s, n) : height(...(p => [p.x, p.z])(at(s, n)));
    const clear = (x, z, m) => Math.abs(near(x, z).d) > m;
    const mesh = (L, cast) => {
      if (!L.length) return; const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.attributes.position = quad.attributes.position; g.attributes.uv = quad.attributes.uv; g.instanceCount = L.length;
      const pick = (o) => { const a = new Float32Array(L.length * 4); L.forEach((l, i) => a.set(l.slice(o, o + 4), i * 4)); return new THREE.InstancedBufferAttribute(a, 4); };
      g.setAttribute('spot', pick(0)); g.setAttribute('card', pick(4)); g.setAttribute('look', pick(8));
      const b = new THREE.Box3(); L.forEach(l => b.expandByPoint(new THREE.Vector3(l[0], l[1], l[2]))); g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 6;
      const o = new THREE.Mesh(g, plantMat); o.castShadow = cast; if (cast) o.customDepthMaterial = plantDepth; scene.add(o); return zone(o, cast ? 900 : 150);
    };
    for (let s0 = 0; s0 < N; s0 += PIECE) {
      const G = [], T = [];
      for (let k = 0; k < PIECE * 24; k++) { // long dry grass, thick at the road's edge
        const s = s0 + rnd(PIECE), sg = rnd() < 0.5 ? -1 : 1, u = rnd(), d = 4.7 + u * u * 15 + 0.35 * vnoise(s / 5, sg * 9), n = sg * d, c = vnoise(s / 11, n / 5 + 60);
        if (c < -0.42 && d > 5.6 || s > N) continue; const p = at(s, n); if (d > 9 && !clear(p.x, p.z, 4.6)) continue; if (n > 9 && n < 12.6 && cliffAt(s) > 0.25) continue;
        put(G, grass[k % 3], p.x, ground(s, n) - 0.06, p.z, rnd(0.40, 0.78) * (1 + 0.55 * smooth(5.2, 9, d)) * (0.85 + 0.4 * c), rnd(0, 0.35), rnd(0.72, 1.12), 0.16);
      }
      for (let k = 0; k < PIECE * 7; k++) { // further out: bigger, sparser tufts
        const s = s0 + rnd(PIECE), n = (rnd() < 0.5 ? -1 : 1) * rnd(16, 60); if (s > N) continue; const p = at(s, n); if (!clear(p.x, p.z, 9)) continue;
        put(G, grass[k % 3], p.x, height(p.x, p.z) - 0.1, p.z, rnd(0.8, 1.5), rnd(0, 0.35), rnd(0.65, 1.0), 0.12);
      }
      for (let k = 0; k < PIECE * 2.0; k++) { // scrub, in clumps
        const s = s0 + rnd(PIECE), sg = rnd() < 0.5 ? -1 : 1, n = sg * (8.5 + rnd() ** 1.6 * 75); if (s > N || vnoise(s / 24, n / 24 + 7) < -0.05) continue;
        const p = at(s, n); if (!clear(p.x, p.z, 7.5) || height(p.x, p.z) < 4) continue; put(T, bush[Math.floor(rnd(bush.length))], p.x, ground(s, n) - 0.12, p.z, rnd(1.0, 2.5), rnd(0.2, 0.9), rnd(0.8, 1.15), 0.02);
      }
      for (let k = 0; k < 26; k++) { // trees: some lean over the road, most stand back
        const s = s0 + rnd(PIECE), sg = rnd() < 0.55 ? -1 : 1, n = sg * (k < 6 ? rnd(9.5, 13) : rnd(14, 90)); if (s > N - 150 && sg < 0 && Math.abs(n) < 40) continue; if (k < 6 && sg > 0 && cliffAt(s) > 0.2) continue; if (vnoise(s / 40, n / 40 + 70) < -0.3) continue;
        const p = at(s, n); if (!clear(p.x, p.z, 8.6) || height(p.x, p.z) < 5) continue; const kd = trees[Math.floor(rnd(trees.length))]; put(T, kd, p.x, ground(s, n) - 0.25, p.z, rnd(4.6, 7.4), rnd(0.3, 0.8), rnd(0.85, 1.1), 0.012);
      }
      mesh(G, false); mesh(T, true);
    }
    const W = []; // woods on the far slopes
    for (let k = 0; k < 5200; k++) { const x = rnd(x0, x0 + GX * CELL), z = rnd(z0, z0 + GZ * CELL), q = Math.abs(near(x, z).d); if (q < 90 || q > REACH || vnoise(x / 70, z / 70 + 30) < 0.02) continue; const y = height(x, z); if (y < 6) continue; put(W, rnd() < 0.6 ? trees[k % trees.length] : bush[k % bush.length], x, y - 0.4, z, rnd(3.5, 8), rnd(0.2, 0.7), rnd(0.8, 1.0), 0); }
    for (let i = 0; i < 4; i++) { const w = mesh(W.filter((q, k) => k % 4 === i), false); if (w) zones.pop(); }
  }

  // ---- Rock faces, boulders and sea stacks --------------------------------------------------
  const rockMat = (k, tint) => { const m = new THREE.MeshStandardMaterial({ map: tex[k], normalMap: tex[k + '_n'], roughness: 0.92, color: new THREE.Color(...tint) }); m.normalScale.set(1.1, 1.1); return m; };
  function rocks(scene) {
    const K = [['namaqualand_cliff_01', [1.75, 1.42, 1.0]], ['namaqualand_cliff_02', [1.7, 1.38, 0.98]], ['rock_face_01', [1.6, 1.3, 0.92]], ['namaqualand_boulder_02', [1.35, 1.12, 0.86]], ['namaqualand_boulder_05', [1.35, 1.12, 0.86]]];
    const g = K.map(([k]) => geo(k)), m = K.map(([k, t]) => tex[k] ? rockMat(k, t) : null); m[4] = m[3];
    { const t = tex.namaqualand_boulder_02; if (!tex.namaqualand_boulder_05) m[4] = rockMat('rock', [1.15, 0.98, 0.8]); }
    const low = K.map(([k]) => geo(k + '_low')), bag = new Map(), e3 = new THREE.Euler(), q4 = new THREE.Quaternion(), v3p = new THREE.Vector3(), v3s = new THREE.Vector3();
    const add = (i, x, y, z, ry, s, cast = true, mat = m[i]) => { const k = [i, mat.id, cast, Math.floor(x / 150), Math.floor(z / 150)].join(); if (!bag.has(k)) bag.set(k, { i, mat, cast, L: [] }); bag.get(k).L.push(new THREE.Matrix4().compose(v3p.set(x, y, z), q4.setFromEuler(e3.set(0, ry, 0)), v3s.set(...(Array.isArray(s) ? s : [s, s, s])))); };
    const flush = () => { for (const { i, mat, cast, L } of bag.values()) for (const [q, n0, n1] of cast ? [[g[i], -1e9, 20], [low[i], 20, 400]] : [[low[i], -1e9, 1e9]]) { const o = new THREE.InstancedMesh(q, mat, L.length); L.forEach((t, k) => o.setMatrixAt(k, t)); o.computeBoundingSphere(); o.castShadow = o.receiveShadow = cast && n0 < 0; scene.add(o); zone(o, n1, n0); } };
    for (let s = 12; s < N - 200; s += rnd(3.2, 6)) { // blocks fallen at the foot of the cut wall
      if (cliffAt(s) < 0.35) continue;
      if (rnd() < 0.6) { const q = at(s, rnd(8.2, 9.3)), k = rnd() < 0.5 ? 3 : 4; add(k, q.x, strip(s, 8.8) - 0.15, q.z, rnd(6.28), rnd(0.4, 0.9)); }
    }
    for (let s = 5; s < N - 60; s += rnd(7, 26)) { const sg = cliffAt(s) > 0.3 || rnd() < 0.4 ? 1 : -1, n = sg * rnd(6.6, 9.2), p = at(s, n), i = rnd() < 0.45 ? 3 : 4, q = i === 3 ? rnd(0.25, 0.65) : rnd(0.35, 1.2); add(i, p.x, strip(s, n) - 0.12, p.z, rnd(6.28), q); }
    for (let k = 0; k < 90; k++) { const s = rnd(N), n = (rnd() < 0.5 ? -1 : 1) * rnd(18, 110), p = at(s, n); if (Math.abs(near(p.x, p.z).d) < 14) continue; const y = height(p.x, p.z); add(rnd() < 0.5 ? 0 : 3, p.x, y - 1, p.z, rnd(6.28), rnd(0.6, 2.2), false); }
    // sea stacks, off the end of the road, dark against the light
    const e = at(N - 1), dk = new THREE.MeshStandardMaterial({ map: tex.namaqualand_cliff_01, normalMap: tex.namaqualand_cliff_01_n, roughness: 1, color: 0x8a7a66 });
    const st = (x, z, sx, sy, r, i = 0) => add(i, e.x + x, -2, e.z + z, r, [sx, sy, sx], false, dk);
    st(-190, -330, 3.4, 5.6, 1); st(-150, -420, 2.6, 4.2, 2.6); st(-260, -380, 5.5, 3.6, 0.4); st(-95, -520, 3.0, 9.0, 1.9); st(-62, -512, 2.7, 8.2, 4.4); st(-400, -300, 4, 5, 3); st(-330, -560, 6, 5, 5.2); st(-20, -640, 2.2, 7.4, 0.9); st(-520, -520, 3, 3, 2);
    add(1, e.x - 79, 26, e.z - 516, 0.3, [1.9, 1.7, 2.6], false, dk); // the arch's lintel
    for (let k = 0; k < 34; k++) { const s = rnd(N * 0.3, N), n = -rnd(130, 210), p = at(s, n); if (height(p.x, p.z) > 0) continue; const q = rnd(0.8, 2.6); add(k % 2 ? 0 : 3, p.x, -1.2, p.z, rnd(6.28), k % 2 ? q * 0.7 : q * 2.4, false, dk); }
    flush();
  }

  // ---- Poles and wires, signs, the finish --------------------------------------------------
  function poles(scene) {
    const wood = new THREE.MeshStandardMaterial({ color: 0x4d3a2a, roughness: 0.95 }), P = [], tops = [];
    for (let s = 25; s < N - 20; s += 46) { const n = -10.4, p = at(s, n); if (Math.abs(near(p.x, p.z).d) < 7) continue; tops.push([p, strip(s, -9.4)]); }
    const pole = new THREE.CylinderGeometry(0.11, 0.17, 10, 8), arm = new THREE.BoxGeometry(2.3, 0.12, 0.12), cap = new THREE.CylinderGeometry(0.045, 0.06, 0.18, 6);
    const a = new THREE.InstancedMesh(pole, wood, tops.length), b = new THREE.InstancedMesh(arm, wood, tops.length * 2), c = new THREE.InstancedMesh(cap, new THREE.MeshStandardMaterial({ color: 0x8a9a94, roughness: 0.3 }), tops.length * 6), q = new THREE.Matrix4(), t = new THREE.Matrix4();
    const pins = tops.map(([p, y], i) => {
      q.makeRotationY(-p.h).setPosition(p.x, y + 4.6, p.z); a.setMatrixAt(i, q); const L = [];
      [[4.45, 1], [3.75, 0.72]].forEach(([h, w], j) => { t.makeScale(w, 1, 1).premultiply(q); t.elements[13] += h; b.setMatrixAt(i * 2 + j, t); });
      [[-1.05, 4.6], [0.4, 4.6], [1.05, 4.6], [-0.72, 3.9], [0.3, 3.9], [0.72, 3.9]].forEach(([x, h], j) => { t.makeTranslation(x, h, 0).premultiply(q); c.setMatrixAt(i * 6 + j, t); L.push(new THREE.Vector3(t.elements[12], t.elements[13] + 0.09, t.elements[14])); }); return L;
    });
    for (let i = 1; i < pins.length; i++) for (let w = 0; w < 6; w++) { const A = pins[i - 1][w], B = pins[i][w]; if (A.distanceTo(B) > 75) continue; for (let k = 0; k < 10; k++) for (const u of [k / 10, (k + 1) / 10]) { P.push(mix(A.x, B.x, u), mix(A.y, B.y, u) - 1.1 * 4 * u * (1 - u), mix(A.z, B.z, u)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x14120f })));
    for (const o of [a, b, c]) { o.castShadow = o !== c; o.frustumCulled = false; scene.add(o); }
  }
  const canvasTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const bends = []; // tight bends: where they start and end, and which way
  for (let i = 1, a = -1; i <= N; i++) { const tight = Math.abs(kv[i]) > 0.0125; if (tight && a < 0) a = i; if (!tight && a >= 0) { bends.push({ s0: a, s1: i, dir: Math.sign(kv[(a + i) >> 1]) }); a = -1; } }
  function signs(scene) {
    const chev = canvasTex(128, 160, (c, w, h) => { c.fillStyle = '#e8a90c'; c.fillRect(0, 0, w, h); c.fillStyle = '#16130c'; c.beginPath(); c.moveTo(26, 14); c.lineTo(66, 14); c.lineTo(108, 80); c.lineTo(66, 146); c.lineTo(26, 146); c.lineTo(66, 80); c.fill(); });
    const warn = canvasTex(192, 192, (c, w) => { c.clearRect(0, 0, w, w); c.translate(96, 96); c.rotate(Math.PI / 4); c.fillStyle = '#16130c'; c.fillRect(-66, -66, 132, 132); c.fillStyle = '#eeb013'; c.fillRect(-60, -60, 120, 120); c.rotate(-Math.PI / 4); c.strokeStyle = '#16130c'; c.lineWidth = 13; c.beginPath(); c.moveTo(-22, 46); c.lineTo(-22, 8); c.quadraticCurveTo(-22, -16, 8, -16); c.stroke(); c.fillStyle = '#16130c'; c.beginPath(); c.moveTo(4, -42); c.lineTo(42, -16); c.lineTo(4, 10); c.fill(); });
    const post = new THREE.MeshStandardMaterial({ color: 0x6b6257, roughness: 0.8 }), pg = new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6);
    const board = (map, w, h, flip) => { const g = new THREE.PlaneGeometry(w, h); if (flip) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); } return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: 0.45, side: THREE.DoubleSide, alphaTest: 0.5, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.12 })); };
    const sets = new Map(); const stand = (s, n, map, w, h, flip, up, turn) => { const p = at(s, n), y = strip(s, n), k = map.id + (flip ? 'f' : ''); if (!sets.has(k)) sets.set(k, { b: board(map, w, h, flip), L: [] }); sets.get(k).L.push(new THREE.Object3D()); const o = sets.get(k).L.at(-1); o.position.set(p.x, y, p.z); o.rotation.y = -(turn ?? p.h); o.userData.up = up; o.updateMatrix(); };
    for (const b of bends) {
      const out = -b.dir * 6.1; for (let s = b.s0 + 14; s < b.s1 + 14; s += 11) { const lead = at(s - 26); stand(s, out, chev, 0.62, 0.78, b.dir < 0, 1.15, lead.h); }
      if (b.s0 > 70) stand(b.s0 - 62, 5.9, warn, 1.15, 1.15, b.dir < 0, 1.75);
    }
    // the finish: tall flags, own mark, a line on the road
    const flag = canvasTex(128, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0f5e63'); g.addColorStop(1, '#0b3b46'); c.fillStyle = g; c.beginPath(); c.moveTo(0, h); c.lineTo(0, 0); c.quadraticCurveTo(w * 1.05, 10, w, 130); c.lineTo(w, h); c.fill(); c.strokeStyle = '#f2ead8'; c.lineWidth = 11; c.lineJoin = 'round'; c.beginPath(); c.moveTo(30, 330); c.bezierCurveTo(120, 300, 10, 250, 80, 225); c.bezierCurveTo(118, 208, 40, 180, 74, 158); c.stroke(); c.fillStyle = '#ff7a3c'; c.beginPath(); c.arc(80, 118, 17, 0, 7); c.fill(); c.fillStyle = '#f2ead8'; c.font = '700 40px sans-serif'; c.save(); c.translate(78, 490); c.rotate(-Math.PI / 2); c.fillText('ĐÍCH', 0, 0); c.restore(); });
    for (let i = 0; i < 6; i++) for (const sg of [-1, 1]) stand(FINISH - 30 + i * 9, sg * 5.7, flag, 1.15, 4.6, sg < 0, 2.7);
    { const all = [], T = new THREE.Matrix4(); for (const { b, L } of sets.values()) { const o = new THREE.InstancedMesh(b.geometry, b.material, L.length); L.forEach((q, i) => { o.setMatrixAt(i, T.makeTranslation(0, q.userData.up, 0.05).premultiply(q.matrix)); all.push(q); }); o.castShadow = true; o.frustumCulled = false; scene.add(o); }
      const o = new THREE.InstancedMesh(pg, post, all.length); all.forEach((q, i) => { T.makeScale(1, q.userData.up / 0.95, 1); T.elements[13] = 0.72; o.setMatrixAt(i, T.premultiply(q.matrix)); }); o.castShadow = true; o.frustumCulled = false; scene.add(o); }
    const chk = canvasTex(256, 64, (c) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#e9e4d8' : '#191919'; c.fillRect(i * 16, j * 16, 16, 16); } }), p = at(FINISH), l = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.8), new THREE.MeshStandardMaterial({ map: chk, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    l.rotation.order = 'YXZ'; l.rotation.set(-Math.PI / 2 - Math.atan(p.slope), -p.h, 0); l.position.set(p.x, p.y + 0.0, p.z); l.receiveShadow = true; scene.add(l);
  }

  return { N, FINISH, HALF, SUN, PLAN, bends, at, side, strip, height, near, tex, arr, geo, shared, build, loadTextures, onLoaded, tile, canvasTex, coarse, look, clamp, mix, smooth, vnoise, fbm };
})();
