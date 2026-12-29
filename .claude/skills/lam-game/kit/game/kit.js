// PROTOTYPE - NOT FOR PRODUCTION
// Question: @QUESTION@
// Date: @DATE@
'use strict';
// kit.js: scenery for a realistic phone game. Sky, sun and air, ground, road, water, plants, rocks,
// models, dust, and what is drawn from how far. The look comes from the options given to
// Kit.sky(); nothing here knows the rules of the game. Scenery uses its own fixed seed (Kit.rnd),
// never the game's rng().
window.Kit = (() => {
  // ---- Numbers -----------------------------------------------------------------------------
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  let sd = 77;
  const rnd = (a = 1, b) => {
    sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), sd | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const v = ((t ^ (t >>> 14)) >>> 0) / 4294967296; return b === undefined ? v * a : a + v * (b - a);
  };
  const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y) => { // smooth, -1 to 1
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b) * 2 - 1;
  };
  const fbm = (x, y, o = 4) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 5.7; a *= 0.5; } return s; };
  const ridge = (x, y, o = 5) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * (1 - Math.abs(noise(x, y)) * 2); x = x * 2.03 + 11.3; y = y * 2.03 + 3.1; a *= 0.5; } return s; };

  // ---- Files: everything is packed in assets/files.js, so a double-clicked page can read it --
  const bytes = n => { const b = atob(window.FILES[n]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
  const tex = {}, late = []; let loaded = false;
  const onLoaded = f => { if (loaded) f(); else late.push(f); };
  // Starts every picture at once and returns straight away; the materials may use tex.<name> already.
  const load = (onStep = () => {}) => {
    const T = window.PACK.textures, names = Object.keys(T); let done = 0;
    return Promise.all(names.map(key => new Promise((ok, no) => {
      const f = T[key].file, im = new Image(), t = new THREE.Texture(im); t.anisotropy = /^(road|grass|dirt)/.test(key) ? 8 : 2;
      if (!T[key].clamp) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      if (!T[key].data) t.colorSpace = THREE.SRGBColorSpace;
      tex[key] = t; im.onload = () => { t.needsUpdate = true; onStep(++done / names.length); ok(); }; im.onerror = () => no(new Error('Không mở được hình: ' + f));
      im.src = URL.createObjectURL(new Blob([bytes(f)], { type: f.endsWith('jpg') ? 'image/jpeg' : f.endsWith('png') ? 'image/png' : 'image/webp' }));
    }))).then(() => { loaded = true; late.forEach(f => f()); });
  };
  const tile = (t, x, y) => { const q = t.clone(); q.version = 0; q.repeat.set(x, y); onLoaded(() => { q.needsUpdate = true; }); return q; };
  const bins = {}, TYPES = { f4: Float32Array, i1: Int8Array, u1: Uint8Array, u2: Uint16Array, u4: Uint32Array };
  const arr = (file, [t, o, n]) => { bins[file] = bins[file] || bytes(file).buffer; return new TYPES[t](bins[file], o, n); };
  const geos = {};
  const geo = name => {
    if (geos[name]) return geos[name]; const d = window.PACK.geo[name], g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(arr(d.file, d.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(arr(d.file, d.N), 4, true));
    if (d.U) g.setAttribute('uv', new THREE.BufferAttribute(arr(d.file, d.U), 2)); g.setIndex(new THREE.BufferAttribute(arr(d.file, d.I), 1)); g.computeBoundingSphere(); return geos[name] = g;
  };
  const canvasTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

  // ---- What is drawn from where the camera stands: far things coarser, then not at all -------
  const zones = [];
  const zone = (o, far, near = -1e9) => { const s = o.boundingSphere || o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); zones.push({ o, far, near, s }); return o; };
  const look = cam => { const p = cam.position; for (const z of zones) { const d = Math.hypot(p.x - z.s.center.x - z.o.position.x, p.z - z.s.center.z - z.o.position.z) - z.s.radius; z.o.visible = d < z.far && d >= z.near; } };
  // a coarser index over the same points: those in one small cell share one of them
  const coarse = (g, cell) => {
    const P = g.attributes.position.array, I = g.index.array, M = new Map(), rep = new Uint32Array(P.length / 3), out = [];
    for (let i = 0; i < I.length; i++) { const v = I[i]; if (rep[v]) continue; const k = Math.round(P[v * 3] / cell) + ',' + Math.round(P[v * 3 + 1] / cell) + ',' + Math.round(P[v * 3 + 2] / cell); let q = M.get(k); if (q === undefined) M.set(k, q = v); rep[v] = q + 1; }
    for (let i = 0; i < I.length; i += 3) { const a = rep[I[i]] - 1, b = rep[I[i + 1]] - 1, c = rep[I[i + 2]] - 1; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
    return out;
  };

  // ---- Sky, sun and air: call this first, every material after it takes the air -------------
  const shared = { time: { value: 0 }, wind: { value: 1 } }, SUN = new THREE.Vector3(-0.3, 0.235, -0.93).normalize();
  const f5 = x => Number(x).toFixed(5), v3 = v => Array.isArray(v) ? `vec3(${v.map(f5)})` : `vec3(${f5(v.x)},${f5(v.y)},${f5(v.z)})`;
  // The defaults are a low, warm sun in clear air. Another hour: another sun, colours and picture.
  const LOOK = {
    sun: [-0.3, 0.235, -0.93],        // towards the sun, x right, y up, -z ahead
    sunColor: [1.0, 0.77, 0.48], sunPower: 6.2, sunDisc: 1,
    sky: 'sky', skyGain: [1.15, 1.11, 1.10], skyStretch: 0.48, // the picture, its sun in the middle column
    ambient: 0.95,                    // how much light the sky itself gives
    airColor: [0.167, 0.236, 0.341], airGlow: [1.0, 0.72, 0.42], air: 0.0004, airHeight: 320, // haze: colour, colour towards the sun, density per metre
    under: [0.20, 0.145, 0.085],      // light thrown back by the ground
    shade: [0.32, 0.385, 0.494],      // the sky's light on plants
    shadow: 26,                       // half the width the shadow covers, m
  };
  let L = LOOK, AIR = '';
  const C = THREE.ShaderChunk;
  function sky(renderer, scene, o = {}) {
    L = { ...LOOK, ...o }; SUN.set(...L.sun).normalize();
    AIR = `
    vec3 airColor(vec3 dir){ float s=max(dot(dir,${v3(SUN)}),0.0); return ${v3(L.airColor)} + ${v3(L.airGlow)}*(0.20*pow(s,3.0)+0.62*pow(s,16.0)); }
    vec3 addAir(vec3 c, vec3 v, float camY){ float d=length(v); vec3 dir=v/max(d,1e-4);
      float dens=${f5(L.air * 1000)}*0.001*exp(-max(camY+0.5*v.y,0.0)/${f5(L.airHeight)}); float s=max(dot(dir,${v3(SUN)}),0.0);
      float f=1.0-exp(-d*dens*(1.0+1.3*pow(s,5.0))); return mix(c,airColor(dir),f); }`;
    C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vAir;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\n vAir = mvPosition.xyz;\n#endif';
    C.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogDensity; varying vec3 vAir;\n ${AIR}\n#endif`;
    C.fog_fragment = '#ifdef USE_FOG\n { vec3 aw = (vec4(vAir,0.0)*viewMatrix).xyz; gl_FragColor.rgb = addAir(gl_FragColor.rgb, aw, cameraPosition.y); }\n#endif';
    scene.fog = new THREE.FogExp2(0x8899aa, 0.0005);
    const h = Math.hypot(SUN.x, SUN.z) || 1, sx = f5(SUN.x / h), sz = f5(SUN.z / h);
    const mat = env => new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sky: { value: tex[L.sky] } },
      vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position=p.xyww; }',
      fragmentShader: `varying vec3 vD; uniform sampler2D sky; ${AIR}
        vec3 skyAt(vec3 d){ float az=atan(d.z*(${sx})-d.x*(${sz}), d.x*(${sx})+d.z*(${sz})); float el=max(asin(clamp(d.y,-1.0,1.0))/1.5708,0.0);
          el*=${f5(1 - L.skyStretch)}+${f5(L.skyStretch)}*el; vec3 c=texture2D(sky,vec2(0.5+az/6.28319,clamp(el,0.002,0.998))).rgb; c=c*c*6.0; return c/(1.0+0.42*max(c.r,max(c.g,c.b))); }
        void main(){ vec3 d=normalize(vD); vec3 c=skyAt(d)*${v3(L.skyGain)}; float s=max(dot(d,${v3(SUN)}),0.0);
          ${env ? `c=min(c,vec3(5.0)); if(d.y<0.0) c=mix(${v3(L.under)}, airColor(d), smoothstep(-0.25,0.0,d.y));`
        : `c+=${v3(L.sunColor)}*${f5(L.sunDisc)}*(0.05*pow(s,8.0)+0.30*pow(s,60.0)+1.8*pow(s,700.0)+30.0*smoothstep(0.99970,0.99988,s)); c=mix(c,airColor(d),exp(-max(d.y,0.0)*9.0)*0.62);`}
          gl_FragColor=vec4(c,1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mat(false)); dome.frustumCulled = false; dome.renderOrder = 10;
    dome.onBeforeRender = (r, s, cam) => { dome.matrixWorld.copyPosition(cam.matrixWorld); dome.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, dome.matrixWorld); }; scene.add(dome);
    const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), mat(true)));
    onLoaded(() => { const pm = new THREE.PMREMGenerator(renderer), was = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; scene.environment = pm.fromScene(es, 0, 0.1, 50).texture; renderer.toneMapping = was; scene.environmentIntensity = L.ambient; pm.dispose(); });
    const sun = new THREE.DirectionalLight(new THREE.Color(...L.sunColor), L.sunPower), w = L.shadow;
    sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -w, right: w, top: w * 0.92, bottom: -w * 0.55, near: 60, far: 190 }); sun.shadow.bias = -0.00006; sun.shadow.normalBias = 0.022; sun.shadow.intensity = 0.96;
    scene.add(sun, sun.target); return sun;
  }
  // Keeps the shadow around a place: call it before each frame with where the player looks.
  const shade = (sun, p) => { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(SUN, 120); sun.target.updateMatrixWorld(); };

  // ---- Ground: soil, dry or green grass, rock on the steep ----------------------------------
  const GLSL_NOISE = `float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }`;
  // grass, soil, stone: tints. scrub: the far slopes' green. bare: an attribute, 1 is worn to soil.
  function groundMaterial({ grass = [1.50, 1.24, 0.72], soil = [1.10, 1.0, 0.84], stone = [1.95, 1.78, 1.52], scrub = [0.105, 0.118, 0.045], bare = false } = {}) {
    const m = new THREE.MeshStandardMaterial({ map: tex.dirt, normalMap: tex.dirt_n, roughness: 0.95, metalness: 0 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { tGrass: { value: tex.grass }, tRock: { value: tex.rock } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW, vNw; varying float vBare; ${bare ? 'attribute float bare;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.0)).xyz; vNw=normal; vBare=${bare ? 'bare' : '0.0'};`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW, vNw; varying float vBare; uniform sampler2D tGrass, tRock; ${GLSL_NOISE}`)
        .replace('#include <map_fragment>', `
          vec2 q=vW.xz; float far=smoothstep(40.0,260.0,distance(vW,cameraPosition));
          vec3 dirt=mix(texture2D(map,q/3.2).rgb,texture2D(map,q/23.0).rgb,0.35+0.4*far), gr=mix(texture2D(tGrass,q/2.6).rgb,texture2D(tGrass,q/19.0).rgb,0.35+0.4*far);
          float n1=vn(q*0.035), n2=vn(q*0.17+5.0), n3=vn(q*0.9), worn=clamp(vBare+4.0*vBare*(1.0-vBare)*(0.7*n3+0.5*vn(q*3.7)-0.6),0.0,1.0); float steep=1.0-smoothstep(0.62,0.86,normalize(vNw).y+0.10*(n3-0.5));
          vec3 lawn=gr*dot(gr,vec3(0.36,0.42,0.22))*${v3(grass)}*(0.75+0.5*n2); vec3 earth=mix(vec3(dot(dirt,vec3(0.36))),dirt,0.45)*${v3(soil)}*mix(vec3(1.0),vec3(1.12,0.96,0.76),worn);
          vec3 c=mix(earth,lawn,smoothstep(0.20,0.50,n2*0.6+n1*0.55-worn*1.4));
          c=mix(c,${v3(scrub)}*(0.7+0.7*n3),smoothstep(0.60,0.78,n1*0.7+n2*0.45)*0.75*(0.25+0.75*far)*(1.0-worn));
          vec3 rk=mix(texture2D(tRock,vec2((q.x+q.y)/9.0,vW.y/9.0)).rgb,texture2D(tRock,vec2((q.x-q.y)/31.0,vW.y/27.0)).rgb,0.4); rk=mix(vec3(dot(rk,vec3(0.33))),rk,0.30)*${v3(stone)}*(0.62+0.5*vn(vec2((q.x+q.y)*0.55,vW.y*1.3))+0.25*vn(vec2((q.x-q.y)*2.1,vW.y*3.1)));
          diffuseColor.rgb*=mix(c,rk,steep);`)
        .replace('#include <normal_fragment_maps>', C.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale*(1.0-0.9*smoothstep(12.0,90.0,distance(vW,cameraPosition)));'));
    };
    return m;
  }
  // Any surface on any shape, laid by its place in the world, so a wall or a floor of any size keeps the
  // grain's true size: Kit.surface('cobble', 2) repeats the picture every 2 m. o: other material values.
  function surface(name, metres = 2, o = {}) {
    const p = { map: tex[name], roughness: 0.9, ...o }; if (tex[name + '_n']) p.normalMap = tex[name + '_n']; if (tex[name + '_r']) { p.roughnessMap = tex[name + '_r']; p.roughness = 1; }
    const m = new THREE.MeshStandardMaterial(p), uv = ['Map', 'NormalMap', 'RoughnessMap'].filter(k => p[k[0].toLowerCase() + k.slice(1)]).map(k => `v${k}Uv=luv;`).join(' ');
    m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { mat4 mm=modelMatrix;
      #ifdef USE_INSTANCING
        mm=mm*instanceMatrix;
      #endif
      vec3 wp=(mm*vec4(position,1.0)).xyz, wn=abs(mat3(mm)*normal); vec2 luv=(wn.y>0.7*(wn.x+wn.z)?wp.xz:wn.x>wn.z?wp.zy:wp.xy)/${f5(metres)}; ${uv} }`); }; return m;
  }
  // A height field in pieces, coarse far away. box: [x0, z0, x1, z1]; cell: metres between points.
  // height(x, z): metres; bare(x, z): 0 grass to 1 trodden soil.
  function ground(scene, { box, cell = 2, height, bare = null, tint = {}, near = 150, material = null }) {
    const m = material || groundMaterial({ ...tint, bare: !!bare }), B = 36, [x0, z0] = box, nx = Math.ceil((box[2] - x0) / cell), nz = Math.ceil((box[3] - z0) / cell);
    for (let bj = 0; bj < nz; bj += B) for (let bi = 0; bi < nx; bi += B) {
      const w = Math.min(B, nx - bi), h = Math.min(B, nz - bj), W = w + 1, P = [], N = [], U = [], A = [], v = new THREE.Vector3();
      const put = (x, y, z, d) => { P.push(x, y, z); N.push(v.x, v.y, v.z); U.push(x / 3.2, z / 3.2); A.push(d); return P.length / 3 - 1; };
      for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { const x = x0 + (bi + i) * cell, z = z0 + (bj + j) * cell; v.set(height(x - cell, z) - height(x + cell, z), 2 * cell, height(x, z - cell) - height(x, z + cell)).normalize(); put(x, height(x, z), z, bare ? bare(x, z) : 0); }
      const faces = st => { const I = []; for (let j = 0; j < h; j += st) for (let i = 0; i < w; i += st) { const i1 = Math.min(w, i + st), j1 = Math.min(h, j + st), a = j * W + i, e = j * W + i1, c = j1 * W + i, f = j1 * W + i1; I.push(a, c, e, e, c, f); } return I; };
      const fine = faces(1), rough = faces(3), skirt = (a, b) => { const e = k => { v.set(N[k * 3], N[k * 3 + 1], N[k * 3 + 2]); return put(P[k * 3], P[k * 3 + 1] - 5, P[k * 3 + 2], A[k]); }, c = e(a), d = e(b); rough.push(a, b, c, b, d, c, a, c, b, b, c, d); }; // hides the cracks between fine and rough
      for (let i = 0; i < w; i += 3) for (const j of [0, h]) skirt(j * W + i, j * W + Math.min(w, i + 3)); for (let j = 0; j < h; j += 3) for (const i of [0, w]) skirt(j * W + i, Math.min(h, j + 3) * W + i);
      const at = { position: [P, 3], normal: [N, 3], uv: [U, 2], ...(bare ? { bare: [A, 1] } : {}) }, buf = {}; for (const k in at) buf[k] = new THREE.Float32BufferAttribute(...at[k]);
      for (const [I, n0, n1] of [[fine, -1e9, near], [rough, near, 1e9]]) { const g = new THREE.BufferGeometry(); for (const k in buf) g.setAttribute(k, buf[k]); g.setIndex(I); const o = new THREE.Mesh(g, m); o.receiveShadow = n0 < 0; scene.add(o); zone(o, n1, n0); }
    }
    return m;
  }

  // ---- A strip along a line: a road, a path, a wall's top -----------------------------------
  // at(s) gives {x, y, z, h}, h the heading (0 is -z, right is positive); cols: metres to the right.
  function ribbon(scene, { from = 0, to, step = 2, piece = 120, cols, at, height = () => 0, material, far = 1100 }) {
    for (let s0 = from; s0 < to; s0 += piece) {
      const s1 = Math.min(to, s0 + piece), P = [], U = [], Q = [], I = [], w = cols.length; let r = 0;
      for (let s = s0; ; s += step) { s = Math.min(s, s1); const p = at(s); for (const n of cols) { P.push(p.x + Math.cos(p.h) * n, p.y + height(s, n), p.z + Math.sin(p.h) * n); Q.push(n, s); U.push(n / 3.4, s / 3.4); } if (r > 0) for (let i = 0; i < w - 1; i++) { const a = (r - 1) * w + i, b = r * w + i; I.push(a, a + 1, b, a + 1, b + 1, b); } r++; if (s >= s1) break; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('lane', new THREE.Float32BufferAttribute(Q, 2)); g.setIndex(I); g.computeVertexNormals();
      const o = new THREE.Mesh(g, material); o.receiveShadow = true; scene.add(o); zone(o, far);
    }
  }
  // Worn asphalt for a ribbon: cracks, wheel tracks, dusty edges. half: half the width, m;
  // middle and edge: painted lines, on or off.
  function roadMaterial({ half = 4, middle = true, edge = true, dust = [0.40, 0.29, 0.18] } = {}) {
    const m = new THREE.MeshStandardMaterial({ map: tex.road, normalMap: tex.road_n, roughness: 0.56, metalness: 0, normalScale: new THREE.Vector2(0.9, 0.9) });
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 lane; varying vec2 vLane;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLane=lane;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vLane; ${GLSL_NOISE}
        float band(float x,float c,float w){ float a=fwidth(x)+0.004; return 1.0-smoothstep(w-a,w+a,abs(x-c)); } float paintR=0.0;`)
        .replace('#include <map_fragment>', `
          vec3 rc=texture2D(map,vMapUv).rgb, r2=texture2D(map,vMapUv*0.31+0.37).rgb; float big=vn(vLane*vec2(0.55,0.09)), mid=vn(vLane*vec2(2.3,0.7)+9.0);
          vec3 base=mix(rc,r2,0.35)*vec3(1.22,1.10,0.98)*(0.72+0.42*big+0.16*mid);
          float track=exp(-pow((abs(abs(vLane.x)-${f5(half * 0.49)})-0.72)/0.34,2.0)); base*=1.0-0.17*track;
          float seal=vLane.x+0.9*(vn(vec2(vLane.y*0.21,3.0))-0.5)+0.16*(vn(vec2(vLane.y*1.7,8.0))-0.5), on=smoothstep(0.42,0.5,vn(vec2(vLane.y*0.03,1.0)));
          base*=1.0-0.72*clamp((band(seal,${f5(-half * 0.6)},0.022)+band(seal,${f5(half * 0.34)},0.018))*on,0.0,1.0);
          float wear=0.42+0.58*smoothstep(0.22,0.62,vn(vLane*vec2(9.0,3.2))+0.35*rc.g);
          ${middle ? 'base=mix(base,vec3(0.78,0.44,0.07),(band(vLane.x,-0.13,0.055)+band(vLane.x,0.13,0.055))*wear*0.88);' : ''}
          ${edge ? `base=mix(base,vec3(0.74,0.71,0.64),band(abs(vLane.x),${f5(half - 0.38)},0.06)*wear*0.85);` : ''}
          float dusty=smoothstep(${f5(half - 0.45)},${f5(half + 0.05)},abs(vLane.x)+0.5*(vn(vLane*vec2(1.7,0.6))-0.5)); base=mix(base,${v3(dust)}*(0.7+0.5*mid),dusty*0.8);
          paintR=dusty; diffuseColor.rgb*=base;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness+0.10*(big-0.5)-0.09*track+0.35*paintR,0.3,1.0);');
    };
    return m;
  }

  function water(scene, { y = 0, color = 0x0a2c40, radius = 16000, at = [0, 0], swell = 1, foam = 0.6 } = {}) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.2, metalness: 0, normalMap: tex.water_n });
    m.onBeforeCompile = sh => {
      sh.uniforms.time = shared.time;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float time;')
        .replace('#include <normal_fragment_maps>', `vec2 q=vW.xz; float dw=distance(vW,cameraPosition); vec2 a=texture2D(normalMap,q/38.0+time*vec2(0.011,0.017)).xy*2.0-1.0, b=texture2D(normalMap,q.yx/97.0-time*vec2(0.007,0.004)).xy*2.0-1.0, c2=texture2D(normalMap,q/410.0+time*0.001).xy*2.0-1.0;
          vec2 sl=(a*0.55*exp(-dw/900.0)+b*0.5+c2*0.35)*${f5(0.34 * swell)}; normal=normalize((viewMatrix*vec4(normalize(vec3(-sl.x,1.0,-sl.y)),0.0)).xyz);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(0.17,0.34,smoothstep(200.0,3000.0,distance(vW,cameraPosition)));')
        .replace('#include <emissivemap_fragment>', `float cap=texture2D(normalMap,vW.xz/63.0+time*0.004).z*texture2D(normalMap,vW.zx/21.0-time*0.01).z; totalEmissiveRadiance+=vec3(0.32,0.34,0.36)*smoothstep(0.985,0.997,cap)*${f5(foam)};`);
    };
    const g = new THREE.CircleGeometry(radius, 48); g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, m); o.position.set(at[0], y, at[1]); scene.add(o); return o;
  }

  // ---- Plants: cards that turn to the viewer, lit by pictures of the light on them ----------
  const mats = {};
  function plantMaterial(set) {
    if (mats[set]) return mats[set]; const maps = { plants: { value: tex[set] }, plantsSun: { value: tex[set + '_sun'] } };
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, fog: true, alphaToCoverage: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]),
      vertexShader: `attribute vec4 spot; attribute vec4 card; attribute vec4 look; uniform float time, wind; varying vec2 vUv; varying vec3 vSun; varying vec4 vLook; varying float vUp;
      #include <common>
      #include <fog_pars_vertex>
      void main(){ vec3 r=normalize(vec3(viewMatrix[0][0],0.0,viewMatrix[2][0])); vec3 f=normalize(cross(vec3(0.0,1.0,0.0),r));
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
        vec3 sky=${v3(L.shade)}, sun=${v3(L.sunColor)}*${f5(L.sunPower)}/3.1416; float open=mix(0.40,1.0,smoothstep(0.0,0.5,vUp));
        vec3 alb=t.rgb*mix(vec3(1.0),vec3(1.18,1.06,0.62),vLook.x)*vLook.y; alb=mix(vec3(dot(alb,vec3(0.33))),alb,vLook.z>0.1?0.72:1.0);
        gl_FragColor=vec4(alb*(sky*open+sun*su*1.45*mix(0.55,1.0,smoothstep(0.0,0.35,vUp))),min(a,1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    });
    Object.assign(m.uniforms, maps, { time: shared.time, wind: shared.wind });
    const depth = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { plants: maps.plants },
      vertexShader: 'attribute vec4 spot; attribute vec4 card; attribute vec4 look; varying vec2 vUv; void main(){ vec3 r=normalize(vec3(viewMatrix[0][0],0.0,viewMatrix[2][0])); vec3 w=spot.xyz+r*position.x*abs(look.x); w.y+=uv.y*look.y; vUv=card.xy+card.zw*uv; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0); }',
      fragmentShader: 'uniform sampler2D plants; varying vec2 vUv; void main(){ if(texture2D(plants,vUv).a<0.45) discard; gl_FragColor=vec4(1.0); }' });
    return mats[set] = { m, depth };
  }
  // list: {kind, x, y, z, size (height, m), warm 0..1, lum, sway}. Split into squares of `piece`
  // metres, each one draw call. cast: throws shadows (trees and bushes, never grass).
  function plants(scene, list, { set = 'plants', cast = false, far = cast ? 900 : 150, piece = 120 } = {}) {
    const A = window.PACK.plants[set], quad = new THREE.PlaneGeometry(1, 1), { m, depth } = plantMaterial(set), bag = new Map();
    for (const p of list) { const c = A[p.kind]; if (!c) throw new Error('Không có cây tên ' + p.kind); const k = Math.floor(p.x / piece) + ',' + Math.floor(p.z / piece), w = c.size[0] / c.size[1] * p.size; if (!bag.has(k)) bag.set(k, []); bag.get(k).push([p.x, p.y, p.z, p.lum ?? 1, ...c.uv, rnd() < 0.5 ? -w : w, p.size, p.warm ?? 0.3, p.sway ?? (cast ? 0.015 : 0.16)]); }
    for (const q of bag.values()) {
      const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.attributes.position = quad.attributes.position; g.attributes.uv = quad.attributes.uv; g.instanceCount = q.length;
      const pick = o => { const a = new Float32Array(q.length * 4); q.forEach((l, i) => a.set(l.slice(o, o + 4), i * 4)); return new THREE.InstancedBufferAttribute(a, 4); }; g.setAttribute('spot', pick(0)); g.setAttribute('card', pick(4)); g.setAttribute('look', pick(8));
      const b = new THREE.Box3(); q.forEach(l => b.expandByPoint(new THREE.Vector3(l[0], l[1], l[2]))); g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 6;
      const o = new THREE.Mesh(g, m); o.castShadow = cast; if (cast) o.customDepthMaterial = depth; scene.add(o); zone(o, far);
    }
  }

  // ---- Models: one at a time, or many of the same thing -------------------------------------
  const material = (p, { tint, ...o } = {}) => { const q = { color: p.color || '#ffffff', roughness: p.roughness ?? 0.9, metalness: p.metalness ?? 0 }; if (p.emissive) { q.emissive = p.emissive; q.emissiveIntensity = p.emissiveIntensity ?? 1; } if (p.map) q.map = tex[p.map]; if (p.normalMap) q.normalMap = tex[p.normalMap]; if (p.roughnessMap) { q.roughnessMap = tex[p.roughnessMap]; q.roughness = 1; } const m = new THREE.MeshStandardMaterial({ ...q, ...o }); if (tint) m.color.setRGB(...tint); return m; };
  const model = (name, { paint = {}, cast = true, low = false } = {}) => { // paint: {partName: {color...}}
    const d = window.PACK.models[name]; if (!d) throw new Error('Không có mô hình tên ' + name); const g = new THREE.Group();
    for (const p of low && d.low || d.parts) { const m = new THREE.Mesh(geo(p.geo), material(p, paint[p.name] || paint.all)); m.castShadow = cast; m.receiveShadow = true; g.add(m); } return g;
  };
  // places: {x, y, z, turn, size (a number or [x, y, z])}. Close ones are full, the rest light.
  function scatter(scene, name, places, { near = 20, far = 400, cast = true, tint = null, piece = 150 } = {}) {
    const d = window.PACK.models[name], bag = new Map(), e = new THREE.Euler(), q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), low = d.low || d.parts;
    for (const p of places) { const k = Math.floor(p.x / piece) + ',' + Math.floor(p.z / piece), s = p.size ?? 1; if (!bag.has(k)) bag.set(k, []); bag.get(k).push(new THREE.Matrix4().compose(P.set(p.x, p.y, p.z), q.setFromEuler(e.set(0, p.turn || 0, 0)), Array.isArray(s) ? S.set(...s) : S.setScalar(s))); }
    const mt = d.parts.map(p => material(p, tint ? { tint } : {}));
    for (const M of bag.values()) for (const [set, n0, n1] of near > 0 ? [[d.parts, -1e9, near], [low, near, far]] : [[low, -1e9, far]]) set.forEach((p, i) => { const o = new THREE.InstancedMesh(geo(p.geo), mt[i], M.length); M.forEach((t, k) => o.setMatrixAt(k, t)); o.computeBoundingSphere(); o.castShadow = cast && n0 < 0; o.receiveShadow = n0 < 0; scene.add(o); zone(o, n1, n0); });
  }
  // The lowest ground under something r metres wide each way, so a rock on a slope never floats.
  const seat = (height, x, z, r) => Math.min(...[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].map(([a, b]) => height(x + a * r, z + b * r)));
  // The dark right under a thing, too small for the shadow map. w, l in metres.
  let blobMat = null; const blob = (g, w, l) => { blobMat = blobMat || new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, c => { const k = c.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, '#000000c8'); k.addColorStop(0.55, '#00000070'); k.addColorStop(1, '#00000000'); c.fillStyle = k; c.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); const o = new THREE.Mesh(new THREE.PlaneGeometry(w, l), blobMat); o.rotation.x = -Math.PI / 2; o.position.y = 0.012; o.renderOrder = 1; g.add(o); return o; };
  // Dust, smoke, spray: puff({x, y, z, vx, vy, vz, size, grow, life, alpha}), then update(dt) each step.
  function dust(scene, { n = 90, color = [0.78, 0.65, 0.48] } = {}) {
    const g = new THREE.BufferGeometry(), A = new THREE.BufferAttribute(new Float32Array(n * 3), 3), B = new THREE.BufferAttribute(new Float32Array(n * 2), 2), D = Array.from({ length: n }, () => ({ t: 0 })); let i = 0; g.setAttribute('position', A); g.setAttribute('info', B);
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 700 } }, vertexShader: 'attribute vec2 info; uniform float h; varying float a; void main(){ a=info.y; vec4 p=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*p; gl_PointSize=min(info.x*h/max(-p.z,0.3),h*0.5); }', fragmentShader: `varying float a; void main(){ float r=1.0-smoothstep(0.0,0.5,length(gl_PointCoord-0.5)); gl_FragColor=vec4(${v3(color)},a*r*r);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` })); m.frustumCulled = false; m.renderOrder = 20; scene.add(m);
    m.onBeforeRender = r => { m.material.uniforms.h.value = r.getDrawingBufferSize(new THREE.Vector2()).y; };
    return { puff(o) { D[i] = { vx: 0, vy: 0.4, vz: 0, size: 0.35, grow: 1.5, life: 0.9, alpha: 0.2, ...o, t: 1 }; i = (i + 1) % n; }, clear() { D.forEach(d => { d.t = 0; }); },
      update(dt) { D.forEach((d, k) => { if (d.t > 0) { d.t -= dt / d.life; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vx *= 1 - 2 * dt; d.vz *= 1 - 2 * dt; } A.setXYZ(k, d.x || 0, d.t > 0 ? d.y : -999, d.z || 0); B.setXY(k, (d.size || 0) + (1 - d.t) * (d.grow || 0), Math.max(0, d.t) * (d.alpha || 0)); }); A.needsUpdate = B.needsUpdate = true; } };
  }

  return { clamp, mix, smooth, rnd, noise, fbm, ridge, tex, load, onLoaded, tile, arr, geo, canvasTex, zone, look, coarse, SUN, shared, sky, shade, groundMaterial, surface, ground, ribbon, roadMaterial, water, plants, material, model, scatter, seat, blob, dust };
})();
