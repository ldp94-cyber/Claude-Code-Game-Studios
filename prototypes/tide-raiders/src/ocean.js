// PROTOTYPE - NOT FOR PRODUCTION
import * as THREE from 'three';
import { WAVES } from './config.js';
import { G, clamp, mulberry } from './core.js';

export const SUN = new THREE.Vector3(-0.42, 0.135, 0.9).normalize();
const W = WAVES.map((w) => { const k = (Math.PI * 2) / w.len; return { x: Math.sin(w.dir) * k, z: Math.cos(w.dir) * k, a: w.amp * 2, w: Math.sqrt(9.8 * k) * 0.85 }; });
const f = (n) => { const s = n.toFixed(6); return s; };

/** Water height at (x,z), matching the shader. */
export function waterH(x, z) {
  let h = 0; const t = G.time;
  for (const w of W) h += w.a * (Math.exp(Math.sin(w.x * x + w.z * z + w.w * t) - 1) - 0.4658);
  h *= G.sea;
  for (const v of G.vortices) { const dx = x - v.x, dz = z - v.z; h -= v.depth * Math.exp(-(dx * dx + dz * dz) / (v.r * v.r * 0.16)); }
  return h;
}

const WAVE_GLSL = /* glsl */`
uniform float uT, uSea; uniform vec4 uVort[3];
vec3 wave(vec2 p){ // x = height, yz = slope
  vec3 r = vec3(0.); float s,e;
  ${W.map((w) => `s=${f(w.x)}*p.x+${f(w.z)}*p.y+${f(w.w)}*uT; e=${f(w.a)}*exp(sin(s)-1.); r+=vec3(e-${f(w.a * 0.4658)}, e*cos(s)*vec2(${f(w.x)},${f(w.z)}));`).join('\n  ')}
  r*=uSea;
  for(int i=0;i<3;i++){ vec2 d=p-uVort[i].xy; float q=uVort[i].z*uVort[i].z*.16+.01; float g=uVort[i].w*exp(-dot(d,d)/q); r.x-=g; r.yz+=g*2.*d/q; }
  return r; }`;

const SKY_GLSL = /* glsl */`
uniform sampler2D uNoise; uniform vec3 uSun; uniform float uCloudT, uFlash;
vec3 sky(vec3 d){
  float y=max(d.y,0.); float s=max(dot(d,uSun),0.);
  float az=max(dot(normalize(d.xz+1e-5),normalize(uSun.xz)),0.);
  vec3 hor=mix(vec3(.20,.13,.17),vec3(1.05,.34,.09),pow(az,2.2));
  vec3 mid=mix(vec3(.085,.09,.15),vec3(.46,.17,.15),pow(az,3.));
  vec3 top=vec3(.035,.055,.105);
  vec3 c=mix(hor,mid,smoothstep(0.,.2,y)); c=mix(c,top,smoothstep(.12,.62,y));
  c+=vec3(1.,.42,.12)*pow(s,14.)*.55+vec3(1.,.62,.28)*pow(s,120.)*1.6;
  vec2 uv=d.xz/(d.y+.16)*.055+vec2(uCloudT*.0016,uCloudT*.0007);
  vec2 su=normalize(uSun.xz)*.012;
  float a=texture2D(uNoise,uv).b*.55+texture2D(uNoise,uv*2.3+.31).b*.28+texture2D(uNoise,uv*5.7+.7).b*.17;
  float b=texture2D(uNoise,uv+su).b*.55+texture2D(uNoise,(uv+su)*2.3+.31).b*.28+texture2D(uNoise,(uv+su)*5.7+.7).b*.17;
  float cov=mix(.43,.53,pow(az,2.)*smoothstep(.55,.0,y));
  float m=smoothstep(cov,cov+.16,a)*smoothstep(-.005,.075,d.y);
  float lit=clamp((a-b)*5.5+.18,0.,1.);
  vec3 cc=mix(vec3(.045,.045,.068),mix(vec3(.26,.15,.17),vec3(1.5,.52,.16),pow(az,1.6)),lit*(.35+.65*smoothstep(.75,.05,y)));
  cc+=vec3(1.4,.5,.15)*pow(s,24.)*(1.-smoothstep(cov+.03,cov+.14,a));
  cc+=uFlash*vec3(.55,.62,.95)*(.3+a);
  c=mix(c,cc,m*.94); c+=vec3(1.,.5,.14)*smoothstep(.99945,.9997,s)*5.*(1.-m*.8);
  return c; }`;

/** Tileable RGBA noise: rg = ripple slope, b = cloud/fbm noise, a = cellular foam. */
function noiseTexture() {
  const N = 256, r = mulberry(7), d = new Uint16Array(N * N * 4), hf = THREE.DataUtils.toHalfFloat, T = Math.PI * 2;
  const rip = Array.from({ length: 34 }, () => { const m = 3 + r() * 24, a = r() * T; const kx = Math.round(Math.cos(a) * m), ky = Math.round(Math.sin(a) * m); return { kx, ky, p: r() * T, a: 1 / Math.max(3, Math.hypot(kx, ky)) }; });
  const grid = (n) => { const g = new Float32Array(n * n).map(() => r()); return (x, y) => { const X = x * n, Y = y * n, i = Math.floor(X), j = Math.floor(Y); let u = X - i, v = Y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => g[((b % n) + n) % n * n + ((a % n) + n) % n]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }; };
  const oct = [4, 8, 16, 32, 64].map(grid), cells = Array.from({ length: 90 }, () => [r(), r()]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, i = (y * N + x) * 4; let sx = 0, sy = 0;
    for (const w of rip) { const c = Math.cos(T * (w.kx * u + w.ky * v) + w.p) * w.a; sx += c * w.kx; sy += c * w.ky; }
    let n = 0, a = 0.5; for (const o of oct) { n += o(u, v) * a; a *= 0.5; }
    let d1 = 9, d2 = 9; for (const c of cells) { let dx = Math.abs(c[0] - u), dy = Math.abs(c[1] - v); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const q = Math.hypot(dx, dy); if (q < d1) { d2 = d1; d1 = q; } else if (q < d2) d2 = q; }
    d[i] = hf(clamp(0.5 + sx * 0.0627, 0, 1)); d[i + 1] = hf(clamp(0.5 + sy * 0.0627, 0, 1)); d[i + 2] = hf(clamp((n / 0.97 - 0.5) * 1.75 + 0.5, 0, 1)); d[i + 3] = hf(clamp(1 - (d2 - d1) * 17, 0, 1));
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

// ---------- foam map: a top-down decal texture around the camera ----------
const MAXQ = 2600, FOAM_HALF = 330;
class FoamMap {
  constructor(noise) {
    this.rt = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.pos = new Float32Array(MAXQ * 4 * 2); this.uv = new Float32Array(MAXQ * 4 * 2); this.dat = new Float32Array(MAXQ * 4 * 4);
    const g = (this.geo = new THREE.BufferGeometry()), idx = new Uint16Array(MAXQ * 6);
    for (let i = 0; i < MAXQ; i++) idx.set([0, 1, 2, 2, 1, 3].map((k) => k + i * 4), i * 6);
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXQ * 12), 3));
    g.setAttribute('p', new THREE.BufferAttribute(this.pos, 2).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('q', new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('d', new THREE.BufferAttribute(this.dat, 4).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { c: { value: new THREE.Vector2() }, uNoise: { value: noise } }, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: `uniform vec2 c; attribute vec2 p,q; attribute vec4 d; varying vec2 u,w; varying vec4 v; void main(){u=q;v=d;w=p;gl_Position=vec4((p-c)/${FOAM_HALF}.,0.,1.);}`,
      // d.x kind: 0 trail, 1 disc, 2 ring, 3 oil, 4 danger circle, 5 danger lane, 6 swirl ; d.y alpha ; d.z progress
      fragmentShader: `uniform sampler2D uNoise; varying vec2 u,w; varying vec4 v; void main(){ float k=floor(v.x+.5),a=v.y,r=length(u); vec3 o=vec3(0.);
        if(k==0.){ float e=1.-abs(u.x); o.r=a*(smoothstep(0.,.25,e)*.45+smoothstep(.35,.05,abs(e-.22))*.7); }
        else if(k==1.) o.r=a*smoothstep(1.,.2,r);
        else if(k==2.) o.r=a*smoothstep(.22,0.,abs(r-.76));
        else if(k==3.) o.g=a*smoothstep(1.,.35,r);
        else if(k==4.){ o.b=a*(smoothstep(.06,.0,abs(r-.93))+.32*step(r,v.z*.93)+.12*step(r,.93)); }
        else if(k==5.){ o.b=a*(smoothstep(.12,0.,abs(abs(u.x)-.9))+.35*step(u.y,v.z)+.12); }
        else { float an=atan(u.y,u.x); o.r=a*smoothstep(1.,.75,r)*smoothstep(.45,1.,sin(an*4.+log(r+.02)*7.+v.z)); }
        gl_FragColor=vec4(o,1.); }`,
    });
    this.scene = new THREE.Scene(); this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.scene.add(this.mesh); this.cam = new THREE.Camera(); this.n = 0; this.center = new THREE.Vector2();
  }
  quad(ax, az, bx, bz, cx, cz, dx, dz, kind, a0, a1, prog = 0, v0 = -1, v1 = 1) {
    if (this.n >= MAXQ) return; const i = this.n++, P = this.pos, U = this.uv, D = this.dat; let o = i * 8;
    P[o] = ax; P[o + 1] = az; P[o + 2] = bx; P[o + 3] = bz; P[o + 4] = cx; P[o + 5] = cz; P[o + 6] = dx; P[o + 7] = dz;
    U[o] = -1; U[o + 1] = v0; U[o + 2] = 1; U[o + 3] = v0; U[o + 4] = -1; U[o + 5] = v1; U[o + 6] = 1; U[o + 7] = v1;
    o = i * 16; for (let k = 0; k < 4; k++) { D[o + k * 4] = kind; D[o + k * 4 + 1] = k < 2 ? a0 : a1; D[o + k * 4 + 2] = prog; }
  }
  /** Square splat. kind 1 disc, 2 ring, 3 oil, 4 danger circle, 6 swirl. */
  splat(x, z, r, kind, a, prog = 0) {
    if (Math.abs(x - this.center.x) > FOAM_HALF + r || Math.abs(z - this.center.y) > FOAM_HALF + r) return;
    this.quad(x - r, z - r, x + r, z - r, x - r, z + r, x + r, z + r, kind, a, a, prog);
  }
  lane(x, z, dx, dz, len, hw, a, prog) { const px = dz * hw, pz = -dx * hw; this.quad(x - px, z - pz, x + px, z + pz, x + dx * len - px, z + dz * len - pz, x + dx * len + px, z + dz * len + pz, 5, a, a, prog, 0, 1); }
  render(renderer, x, z) {
    this.center.set(x, z); this.mat.uniforms.c.value.copy(this.center);
    this.geo.setDrawRange(0, this.n * 6); for (const k of ['p', 'q', 'd']) { const at = this.geo.attributes[k]; at.clearUpdateRanges(); at.addUpdateRange(0, this.n * 4 * at.itemSize); at.needsUpdate = true; }
    const old = renderer.getRenderTarget(); renderer.setRenderTarget(this.rt); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(this.scene, this.cam); renderer.setRenderTarget(old); this.n = 0;
  }
}

/** Sky dome, water surface, foam map and environment lighting. */
export class Ocean {
  constructor(renderer, scene) {
    const noise = (this.noise = noiseTexture());
    this.skyU = { uNoise: { value: noise }, uSun: { value: SUN }, uCloudT: { value: 0 }, uFlash: { value: 0 } };
    // bake the sky once for reflections and metal lighting
    const eq = new THREE.WebGLRenderTarget(1024, 512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false });
    eq.texture.wrapS = THREE.RepeatWrapping; eq.texture.mapping = THREE.EquirectangularReflectionMapping;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: this.skyU, depthTest: false, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `${SKY_GLSL} varying vec2 u; void main(){ float t=(u.x-.5)*6.2831853,p=(u.y-.5)*3.14159265; vec3 d=vec3(cos(p)*cos(t),sin(p),cos(p)*sin(t)); vec3 c=min(sky(vec3(d.x,abs(d.y),d.z)),vec3(9.)); if(d.y<0.) c=mix(c*.35,vec3(.02,.05,.06),.6); gl_FragColor=vec4(c,1.);} `,
    }));
    q.frustumCulled = false; const s = new THREE.Scene(); s.add(q); renderer.setRenderTarget(eq); renderer.render(s, new THREE.Camera()); renderer.setRenderTarget(null);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(eq.texture).texture; scene.environmentIntensity = 1.15;

    this.dome = new THREE.Mesh(new THREE.SphereGeometry(4000, 40, 24), new THREE.ShaderMaterial({
      uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: `${SKY_GLSL} varying vec3 d; void main(){ gl_FragColor=vec4(sky(normalize(d)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);

    this.foam = new FoamMap(noise);
    const n = 230, g = new THREE.PlaneGeometry(2, 2, n, n).rotateX(-Math.PI / 2), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const w = (v) => Math.sign(v) * (Math.pow(Math.abs(v), 3.1) * 3300 + Math.abs(v) * 90); P.setXYZ(i, w(P.getX(i)), 0, w(P.getZ(i))); }
    this.u = { uT: { value: 0 }, uSea: { value: 1 }, uVort: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 1, 0)) }, uC: { value: new THREE.Vector2() }, uFoam: { value: this.foam.rt.texture }, uFC: { value: new THREE.Vector2() }, uEnv: { value: eq.texture }, uStorm: { value: 9999 }, uNoise: this.skyU.uNoise, uSun: this.skyU.uSun, uFlash: this.skyU.uFlash };
    this.water = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: `${WAVE_GLSL} uniform vec2 uC; varying vec3 vP; void main(){ vec2 p=position.xz+uC; float d=length(position.xz); vec3 w=wave(p); vP=vec3(p.x,w.x*smoothstep(2600.,700.,d),p.y); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
      fragmentShader: `${WAVE_GLSL} uniform sampler2D uNoise,uFoam,uEnv; uniform vec3 uSun; uniform vec2 uFC; uniform float uStorm,uFlash; varying vec3 vP;
        vec3 env(vec3 d,float l){ return textureLod(uEnv,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),l).rgb; }
        void main(){
          vec2 p=vP.xz; vec3 toC=cameraPosition-vP; float dist=length(toC); vec3 Vw=toC/dist;
          vec3 w=wave(p); float near=exp(-dist*.0035);
          vec2 r1=texture2D(uNoise,p*.021+vec2(uT*.016,uT*.011)).rg-.5, r2=texture2D(uNoise,p*.067+vec2(-uT*.03,uT*.021)).rg-.5, r3=texture2D(uNoise,p*.0061+vec2(uT*.004,-uT*.006)).rg-.5;
          vec2 r4=texture2D(uNoise,p*.19+vec2(uT*.05,-uT*.04)).rg-.5; vec2 sl=w.yz+(r1*.3+r3*.26)*(.45+.55*near)+(r2*.36+r4*.3)*near;
          vec3 N=normalize(vec3(-sl.x,1.,-sl.y));
          float nv=max(dot(N,Vw),0.02); float F=.02+.98*pow(1.-nv,5.); F=min(F,.86);
          vec3 R=reflect(-Vw,N); R.y=abs(R.y)+.015; R=normalize(R);
          vec3 refl=env(R,1.5+2.5*(1.-near)); refl=min(refl,vec3(3.2));
          float crest=clamp(w.x/uSea*.32+.35,0.,1.); float back=pow(max(dot(-Vw,normalize(vec3(uSun.x,0.,uSun.z))),0.),2.);
          vec3 deep=mix(vec3(.004,.022,.034),vec3(.012,.075,.085),crest);
          deep+=vec3(.03,.17,.14)*pow(crest,3.)*(.25+back*.8)*max(0.,1.-Vw.y);
          vec3 c=mix(deep,refl,F);
          float sp=max(dot(R,uSun),0.); c+=vec3(1.,.55,.22)*(pow(sp,900.)*14.+pow(sp,120.)*1.1);
          // foam: map decals broken up by cell noise, plus whitecaps
          vec2 fu=(p-uFC)/${FOAM_HALF * 2}.+.5; vec3 fm=texture2D(uFoam,fu).rgb; float edge=smoothstep(0.,.08,min(min(fu.x,1.-fu.x),min(fu.y,1.-fu.y))); fm*=edge;
          float cell=texture2D(uNoise,p*.13+r1*.06).a, cell2=texture2D(uNoise,p*.37-r2*.06).a, bl=texture2D(uNoise,p*.013).b;
          float pat=mix(cell,cell2,.45);
          float cap=smoothstep(1.25,2.5,w.x/max(uSea,.6)+bl*1.3)*.34*smoothstep(900.,200.,dist);
          float fo=clamp(fm.r,0.,1.3); float m=smoothstep(.72,1.12,pat*.72+fo*.95)*step(.01,fo)+cap*smoothstep(.45,.95,pat);
          m=clamp(m+fo*fo*.35,0.,1.)*.93;
          vec3 foamC=vec3(.62,.50,.47)+vec3(.55,.26,.1)*max(dot(N,uSun),0.)*1.6;
          c*=1.-.8*clamp(fm.g,0.,1.); c+=vec3(.05,.02,.06)*fm.g*pow(1.-nv,2.);
          c=mix(c,foamC,m);
          float dz=clamp(fm.b,0.,1.); c=mix(c,vec3(1.5,.12,.03),dz*(.55+.25*sin(uT*14.)));
          float sr=length(p)-uStorm; c=mix(c,vec3(.10,.09,.16)+m*.3+vec3(.35,.4,.7)*smoothstep(7.,0.,abs(sr)),smoothstep(-6.,30.,sr)*.75);
          c+=uFlash*vec3(.05,.07,.12);
          float fog=1.-exp(-pow(dist*.00052,1.7)); c=mix(c,env(normalize(vec3(-Vw.x,.035,-Vw.z)),2.5),fog);
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.water.frustumCulled = false; scene.add(this.water);
  }
  /** Call once per rendered frame, after foam quads were queued. */
  update(renderer, cam, focus, dt) {
    const u = this.u; u.uT.value = G.time; u.uSea.value = G.sea; this.skyU.uCloudT.value += dt; this.skyU.uFlash.value = G.flash;
    u.uStorm.value = G.stormR || 99999;
    for (let i = 0; i < 3; i++) { const v = G.vortices[i]; if (v) u.uVort.value[i].set(v.x, v.z, v.r, v.depth); else u.uVort.value[i].w = 0; }
    u.uC.value.set(Math.round(cam.position.x / 2) * 2, Math.round(cam.position.z / 2) * 2);
    const px = (FOAM_HALF * 2) / 1024, fx = Math.round(focus.x / px) * px, fz = Math.round(focus.z / px) * px; u.uFC.value.set(fx, fz);
    this.foam.render(renderer, fx, fz); this.dome.position.copy(cam.position);
  }
}
