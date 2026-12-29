// PROTOTYPE - NOT FOR PRODUCTION
// Question: @QUESTION@
// Date: @DATE@
'use strict';
// view.js: draws the frame, with glow, speed blur and colour, and keeps it as sharp as the phone can hold.
// view.last.uniforms: blur (0 to 1), mid (where the blur runs from, 0..1), me (the player's place and
// half size on screen, kept sharp), cool and warm (the tints), sat, edge (dark corners), glow.
window.View = (renderer, { cheap = false, level = 'vua', fps = 60 } = {}) => {
  const LEVELS = { // ratio: the most pixels per CSS pixel; shadow: map size, 0 is none; post: glow, blur, colour
    thap: { ratio: 1, shadow: 0, post: false, msaa: 0 },
    vua: { ratio: 1.5, shadow: 1536, post: true, msaa: 2 },
    cao: { ratio: 2, shadow: 2048, post: true, msaa: 4 },
  };
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mesh = new THREE.Mesh(tri); mesh.frustumCulled = false; const sc = new THREE.Scene(); sc.add(mesh);
  const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }', pass = (u, fs) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 vUv;\n' + fs, depthTest: false, depthWrite: false });
  const bright = pass({ t: { value: null }, px: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.0); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.0:1.0, (i==0||i==2)?-1.0:1.0); c+=min(texture2D(t,vUv+o*px).rgb,vec3(12.0)); } c*=0.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(0.75,2.2,l),1.0); }');
  const soft = pass({ t: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,vUv).rgb*0.2; for(int i=1;i<=5;i++){ float w=0.4*exp(-float(i*i)/9.0)*0.42; c+=(texture2D(t,vUv+d*float(i)*1.6).rgb+texture2D(t,vUv-d*float(i)*1.6).rgb)*w; } gl_FragColor=vec4(c,1.0); }');
  const last = pass({ t: { value: null }, g: { value: null }, g2: { value: null }, mid: { value: new THREE.Vector2(0.5, 0.55) }, me: { value: new THREE.Vector4(0.5, 0.3, 0.12, 0.3) }, blur: { value: 0 }, asp: { value: 1.8 }, cool: { value: new THREE.Vector3(0.94, 0.99, 1.10) }, warm: { value: new THREE.Vector3(1.05, 1.0, 0.93) }, sat: { value: 1.14 }, edge: { value: 0.34 }, glow: { value: 1 } }, `
    uniform sampler2D t, g, g2; uniform vec2 mid; uniform vec4 me; uniform float blur, asp, sat, edge, glow; uniform vec3 cool, warm;
    float n(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715)))); }
    void main(){ vec2 d=vUv-mid; float r=length(d*vec2(asp*0.62,1.0)); float amt=blur*smoothstep(0.16,0.75,r);
      vec2 q=(vUv-me.xy)/me.zw; amt*=smoothstep(0.8,1.7,length(q)); vec2 st=d*amt*0.030; float j=n(gl_FragCoord.xy)-0.5;
      vec3 c=vec3(0.0); for(int i=0;i<8;i++) c+=min(texture2D(t,vUv-st*(float(i)-3.5+j)).rgb,vec3(9.0)); c*=0.125;
      c+=(texture2D(g,vUv).rgb*0.30+texture2D(g2,vUv).rgb*0.42)*glow;
      float v=1.0-edge*smoothstep(0.45,1.05,length(d*vec2(0.95,0.9))*1.35); c*=v;
      float l=dot(c,vec3(0.25,0.62,0.13)); c=mix(vec3(l),c,sat); c*=mix(cool,warm,smoothstep(0.02,0.55,l)); // the tint of the shade, and of the light
      gl_FragColor=vec4(c,1.0);
      #include <tonemapping_fragment>
      gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*gl_FragColor.rgb*(3.0-2.0*gl_FragColor.rgb),0.30);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(j)/200.0; }`);
  let scale = 1, prev = 0, sum = 0, slow = 0, n = 0, good = 0, box = null, main = null, small = [], W = 1, H = 1, light = null;
  const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  const draw = (m, to) => { mesh.material = m; renderer.setRenderTarget(to); renderer.render(sc, cam); };
  const q = {
    get level() { return level; }, get fps() { return fps; }, get post() { return LEVELS[level].post && !cheap; }, last,
    get ratio() { return cheap ? 0.5 : Math.min(devicePixelRatio || 1, LEVELS[level].ratio) * scale; },
    use(l) { light = l; q.resize(); q.shadows(); },
    set(l, f = fps) { if (!LEVELS[l]) return; const was = level; level = l; fps = f; scale = 1; sum = n = good = slow = prev = 0; q.resize(); if (was !== l) q.shadows(); },
    shadows() { const s = cheap ? 0 : LEVELS[level].shadow; if (!light) return; light.castShadow = !!s; if (light.shadow.map) { light.shadow.map.dispose(); light.shadow.map = null; } if (s) light.shadow.mapSize.set(s, s); },
    resize() {
      W = innerWidth; H = innerHeight; renderer.setPixelRatio(q.ratio); renderer.setSize(W, H, false);
      if (main) { main.dispose(); small.forEach(t => t.dispose()); main = null; small = []; }
      if (!q.post) return; const w = renderer.domElement.width, h = renderer.domElement.height; main = rt(w, h, { depthBuffer: true, samples: LEVELS[level].msaa });
      small = [rt(w / 4, h / 4), rt(w / 4, h / 4), rt(w / 12, h / 12), rt(w / 12, h / 12)]; last.uniforms.asp.value = w / h;
    },
    render(scene, camera) {
      renderer.info.reset(); if (!main) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
      renderer.setRenderTarget(main); renderer.render(scene, camera); renderer.shadowMap.autoUpdate = false;
      bright.uniforms.t.value = main.texture; bright.uniforms.px.value.set(1 / main.width, 1 / main.height); draw(bright, small[0]);
      const b = (src, tmp, dst) => { soft.uniforms.t.value = src.texture; soft.uniforms.d.value.set(1 / dst.width, 0); draw(soft, tmp); soft.uniforms.t.value = tmp.texture; soft.uniforms.d.value.set(0, 1 / dst.height); draw(soft, dst); };
      b(small[0], small[1], small[0]); b(small[0], small[3], small[2]); b(small[2], small[3], small[2]);
      last.uniforms.t.value = main.texture; last.uniforms.g.value = small[0].texture; last.uniforms.g2.value = small[2].texture; draw(last, null); renderer.shadowMap.autoUpdate = true;
    },
    due(now) { // milliseconds; false: skip drawing this frame
      if (cheap) return true; if (prev && now - prev < 1000 / fps - 2) return false;
      const ms = prev ? now - prev : 0; prev = now; if (!ms || ms > 250) return true;
      sum += ms; n++; slow = Math.max(slow, ms); if (sum < 2000) return true;
      const real = n * 1000 / sum, was = scale; good = real > fps * 0.95 ? good + 1 : 0;
      if (real < fps * 0.85) scale = Math.max(0.55, scale * 0.85); else if (good >= 5) { scale = Math.min(1, scale * 1.1); good = 0; }
      if (box) { const i = renderer.info.render; box.textContent = `${real.toFixed(0)}/${fps} fps · chậm nhất ${slow.toFixed(0)} ms · ${level} ×${scale.toFixed(2)} · ${Math.round(i.triangles / 1000)}k tam giác · ${i.calls} lệnh vẽ · ${renderer.domElement.width}×${renderer.domElement.height}`; }
      sum = n = slow = 0; if (scale !== was) q.resize(); return true;
    },
    meter(on) { if (box) { box.remove(); box = null; } if (!on) return; box = document.createElement('div'); box.textContent = 'đang đo…'; box.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:env(safe-area-inset-bottom,0);z-index:99;padding:3px 8px;font:14px sans-serif;color:#fff;background:#000a;pointer-events:none;white-space:nowrap'; document.body.append(box); },
  };
  return q;
};
