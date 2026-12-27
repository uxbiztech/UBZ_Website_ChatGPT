// 시동, 가속, 뒷바퀴 회전, 차체 진동, 타이어 연기, 배기 불꽃
import * as THREE from "three";
import { Driver, ENGINES } from "./engine.js";
// 차마다: 뒷바퀴 축과 바깥면 윤곽, 배기구 위치, 음색
const SPEC = {"halcyon":{"R":0.3634,"w":[{"x":-0.861,"y":0.3697,"z":-1.3554,"hx":0.176,"p":[0.97,0.97,0.97,0.972,0.984,0.995,1.01,1.021,1.022,1.021,1.023,1.021,1.019,1.015,1.014,1.011,1.009,1.007,1.006,1.024,1.033,1.037,1.037,1.034,0.992]},{"x":0.858,"y":0.3634,"z":-1.3553,"hx":0.176,"p":[0.966,0.966,0.966,0.969,0.981,0.991,1.006,1.018,1.019,1.018,1.02,1.017,1.016,1.012,1.011,1.007,1.005,1.004,1.003,1.021,1.029,1.034,1.033,1.03,0.989]}],"fz":1.276,"i":0,"out":[[-0.14,0.27,-2.2],[0.14,0.27,-2.2]],"eq":[['peaking',88,0.8,9],['peaking',230,1,3],["highshelf",2600,0.7,-7]],"drv":1.05,"wet":0.24,"rt":0.34},"torrent":{"R":0.3783,"w":[{"x":-0.805,"y":0.3783,"z":-1.4681,"hx":0.151,"p":[0.947,0.947,0.947,0.936,0.937,0.941,0.944,0.948,0.949,0.949,0.949,0.949,0.934,0.943,0.948,0.949,0.949,0.949,0.949,0.957,0.957,0.956,0.956,0.949,0.962]},{"x":0.804,"y":0.3783,"z":-1.4681,"hx":0.151,"p":[0.946,0.946,0.946,0.936,0.937,0.94,0.944,0.946,0.947,0.948,0.948,0.948,0.948,0.939,0.948,0.948,0.948,0.948,0.948,0.955,0.955,0.955,0.954,0.948,0.962]}],"fz":1.334,"i":1,"out":[[-0.19,0.355,-2.31],[-0.07,0.355,-2.31],[0.055,0.355,-2.31],[0.18,0.355,-2.31]],"eq":[['peaking',72,0.8,9],['peaking',165,1,5],["highshelf",1900,0.7,-9]],"drv":1.35,"wet":0.12,"rt":0.1},"uxr01":{"R":0.3592,"w":[{"x":-0.881,"y":0.3633,"z":-1.7993,"hx":0.251,"p":[0.933,0.969,0.955,0.939,0.942,0.949,0.952,0.959,0.966,0.967,1.057,1.11,1.11,1.118,1.122,1.127,1.131,1.132,1.129,1.126,1.123,1.115,1.103,1.084,0.908]},{"x":0.881,"y":0.3633,"z":-1.7993,"hx":0.251,"p":[0.933,0.969,0.955,0.939,0.942,0.949,0.952,0.959,0.966,0.967,1.057,1.11,1.11,1.118,1.122,1.127,1.131,1.132,1.129,1.126,1.123,1.115,1.103,1.084,0.908]}],"fz":1.249,"i":2,"out":[[-0.33,0.17,-2.05],[0.33,0.17,-2.05]],"eq":[['peaking',300,0.8,6],['peaking',2300,1,4],["highshelf",7000,0.7,-3]],"drv":1.1,"wet":0.18,"rt":0.2},"nocturne":{"R":0.3253,"w":[{"x":-0.728,"y":0.3253,"z":-1.4412,"hx":0.176,"p":[0.922,0.922,0.917,0.911,0.901,0.913,0.913,0.925,0.928,0.925,0.925,0.922,0.918,0.912,0.904,0.895,0.888,0.888,0.887,0.919,0.919,0.916,0.911,0.895,0.792]},{"x":0.735,"y":0.3253,"z":-1.478,"hx":0.176,"p":[0.929,0.929,0.924,0.917,0.908,0.92,0.92,0.932,0.935,0.932,0.932,0.928,0.925,0.919,0.911,0.902,0.895,0.895,0.894,0.926,0.925,0.923,0.918,0.902,0.799]}],"fz":1.201,"i":3,"out":[[-0.075,0.52,-2.31],[0.075,0.52,-2.31]],"eq":[['peaking',165,0.8,6],['peaking',1500,1.0,7],["highshelf",6500,0.7,-3]],"drv":1.25,"wet":0.16,"rt":0.17}};

export const M = {   // 차 재질이 함께 쓰는 움직임 값
  uAxle: { value: [new THREE.Vector2(), new THREE.Vector2()] }, uSpin: { value: 0 }, uBody: { value: new THREE.Matrix4() }, uBlur: { value: 0 }, uOnly: { value: 0 },
  uFlame: { value: new THREE.Vector4(0, .3, -2.4, 0) }
};
// 정점 색의 b: 1 = 도는 뒷바퀴, 0.5 = 바퀴 쪽 고정 부품, 0 = 차체
const MOVE = `
uniform vec2 uAxle[2]; uniform float uSpin,uOnly; uniform mat4 uBody;
vec3 carPos(vec3 p,float k){
  if(k>.75){ vec2 a=p.x>0.?uAxle[1]:uAxle[0]; vec2 d=p.yz-a; float s=sin(uSpin),c=cos(uSpin); p.yz=a+vec2(d.x*c-d.y*s,d.x*s+d.y*c); return p; }
  if(k>.25) return p; if(uOnly>.5) return vec3(0.,-99.,0.);
  return (uBody*vec4(p,1.)).xyz;
}
vec3 carNrm(vec3 n,float k){ if(k>.75){ float s=sin(uSpin),c=cos(uSpin); n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c); return n; } return k>.25?n:mat3(uBody)*n; }
`;
export function moveVertex(s) {
  for (const k of ['uAxle', 'uSpin', 'uBody', 'uOnly']) s.uniforms[k] = M[k];
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + MOVE)
    .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n{ vec3 wn=(vec4(transformedNormal,0.)*viewMatrix).xyz; transformedNormal=(viewMatrix*vec4(carNrm(wn,color.b),0.)).xyz; }')
    .replace('#include <project_vertex>', 'vec4 wP=modelMatrix*vec4(transformed,1.); wP.xyz=carPos(wP.xyz,color.b); vec4 mvPosition=viewMatrix*wP; gl_Position=projectionMatrix*mvPosition;')
    .replace('#include <worldpos_vertex>', '#if defined(USE_ENVMAP)||defined(DISTANCE)||defined(USE_SHADOWMAP)||defined(USE_TRANSMISSION)||NUM_SPOT_LIGHT_COORDS>0\nvec4 worldPosition=color.b>.75?wP:modelMatrix*vec4(transformed,1.);   // 그림자는 멈춘 차 기준\n#endif');
}
export function movePlain(m) { m.vertexColors = true; m.customProgramCacheKey = () => 'mv-' + m.type; m.onBeforeCompile = s => { moveVertex(s); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', ''); }; }

export function createDrive({ renderer, scene, camera, U, coarse, reduced, getCar, onState }) {
  const $ = id => document.getElementById(id), rnd = (a = 1, b = 0) => b + (a - b) * Math.random(), clamp = THREE.MathUtils.clamp;
  let spec = null, car = null, src = null, day = 0, clock = 0, state = 'off', rpm = 0, load = 0, boost = 0, red = 7000, idle = 800, wheel = 0, spin = 0, slip = 0, squat = 0, rough = 0, pedal = 0;

  /* ---------- 소리 ---------- */
  let ctx = null, node = null, chain = null, sim = null, muted = false, lastMsg = 0, wantStart = false, worklet = false;
  const pops = [];
  const tanhCurve = () => { const n = 4097, c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = Math.tanh((i / (n - 1) * 2 - 1) * 6) * .93; return c; };
  function impulse(rt) { const n = Math.floor(ctx.sampleRate * Math.min(1.4, rt * 5)), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0, h = 0, e = 0; for (let i = Math.floor(ctx.sampleRate * .012); i < n; i++) { const w = rnd(1, -1) * Math.exp(-i / ctx.sampleRate / rt); l += .5 * (w - l); h += .015 * (l - h); d[i] = l - h; e += d[i] * d[i]; }
      const g = 1 / Math.sqrt(e || 1); for (let i = 0; i < n; i++) d[i] *= g; for (const a of [.0061, .0094, .0143, .0197, .0262]) d[Math.floor((a + .0011 * c * Math.random()) * ctx.sampleRate)] += .28 * (Math.random() < .5 ? -1 : 1) * Math.exp(-a / .03); }
    return b; }
  function wire() {   // 엔진 → 음색 → 포화 → 울림 → 좌우 위치 → 음량
    chain?.forEach(x => x.disconnect()); let p = node; chain = [];
    const add = x => { p.connect(x); chain.push(x); return p = x; };
    node.disconnect();
    for (const [t, f, q, g] of spec.eq) add(new BiquadFilterNode(ctx, { type: t, frequency: f, Q: q, gain: g }));
    add(new GainNode(ctx, { gain: 4.2 * spec.drv / 6 })); add(new WaveShaperNode(ctx, { curve: tanhCurve() }));
    const dry = p, conv = new ConvolverNode(ctx, { buffer: impulse(spec.rt * (day ? .7 : 1.5)), disableNormalization: true }), wet = new GainNode(ctx, { gain: spec.wet * (day ? .6 : 1.25) });
    dry.connect(conv); conv.connect(wet); chain.push(conv, wet);
    const pan = new StereoPannerNode(ctx), out = new GainNode(ctx, { gain: muted ? 0 : .8 }), lim = new DynamicsCompressorNode(ctx, { threshold: -3, ratio: 12, attack: .002, release: .12, knee: 3 });
    dry.connect(pan); wet.connect(out); pan.connect(out); out.connect(lim); lim.connect(ctx.destination); chain.push(pan, out, lim); chain.pan = pan; chain.out = out;
  }
  const send = m => { if (worklet) node.port.postMessage(m); else if (sim) { if (m.start) sim.start(); if (m.stop) sim.stop(); if (m.pedal !== undefined) sim.pedal = m.pedal; } };
  const take = a => { [state, rpm, load, boost] = a; for (let i = 0; i < a[4].length; i += 3) pops.push([a[4][i + 1], a[4][i + 2]]); lastMsg = clock; };
  async function audioOn() {   // 버튼을 누른 순간에만 소리를 켤 수 있다
    if (ctx) { ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); ctx.resume();
      await ctx.audioWorklet.addModule('engine.js'); node = new AudioWorkletNode(ctx, 'engine', { numberOfInputs: 0, outputChannelCount: [2] });
      node.port.onmessage = e => { if (worklet) take(e.data); }; worklet = true;
    } catch (e) {
      console.warn('AudioWorklet is not available, using the main thread', e); worklet = false;
      try { node = ctx.createScriptProcessor(2048, 0, 2); const L = new Float32Array(2048), R = new Float32Array(2048);
        node.onaudioprocess = e => { if (!sim) return; sim.render(L, R, 2048); e.outputBuffer.copyToChannel(L, 0); e.outputBuffer.copyToChannel(R, 1); const q = sim.e; take([sim.state, q.rpm, q.load, q.boost, q.pops.splice(0)]); }; } catch (e2) { node = null; }
    }
    pick();
  }
  function pick() { if (!spec) return; if (worklet) { node.port.postMessage({ car: spec.i }); sim = null; } else sim = new Driver(spec.i, ctx?.sampleRate || 48000); if (node && ctx) wire(); }
  // 소리를 쓸 수 없는 환경에서는 화면 쪽에서 같은 엔진을 계산해 움직임만 만든다
  const SL = new Float32Array(256), SR_ = new Float32Array(256); let debt = 0;
  function silentStep(dt) { if (!sim) sim = new Driver(spec.i, 24000); debt += Math.min(dt, .1) * sim.SR; while (debt >= 256) { sim.render(SL, SR_, 256); debt -= 256; } const q = sim.e; take([sim.state, q.rpm, q.load, q.boost, q.pops.splice(0)]); }

  /* ---------- 회전하는 바퀴: 여러 각도에서 그린 그림을 섞어 흐려진 휠을 만든다 ---------- */
  const HF = { type: THREE.HalfFloatType }, RES = coarse ? 384 : 512;
  const wrt = new THREE.WebGLRenderTarget(RES, RES, { ...HF, samples: 4 }), acc = [0, 1].map(() => new THREE.WebGLRenderTarget(RES, RES, { ...HF, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 }));
  const q1 = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: wrt.texture }, a: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;uniform float a;void main(){gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(30.)),a);}' }));
  q1.frustumCulled = false; const q1s = new THREE.Scene(); q1s.add(q1); const q1c = new THREE.Camera(), oc = new THREE.OrthographicCamera();
  const discs = [0, 1].map(k => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: { t: { value: acc[k].texture }, a: { value: 0 } }, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4,
    vertexShader: 'attribute float e;varying vec2 u;varying float vE;void main(){u=uv;vE=e;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;varying float vE;uniform sampler2D t;uniform float a;void main(){float k=a*vE;if(k<.004)discard;gl_FragColor=vec4(texture2D(t,u).rgb,k);}' })); m.visible = false; m.frustumCulled = false; m.renderOrder = 1; scene.add(m); return m; });
  function buildDiscs() {
    spec.w.forEach((w, k) => { const s = Math.sign(w.x), R = spec.R, N = 72, J = 24, P = [], T = [], E = [], I = [];
      for (let j = 0; j <= J; j++) { const r = j / 24 * R, x = Math.max(w.p[Math.max(0, j - 1)], w.p[j], w.p[Math.min(24, j + 1)]) + .004;
        for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, y = Math.cos(a) * r, z = Math.sin(a) * r; P.push(s * x, w.y + y, w.z + z); T.push(.5 - s * z / R / 2, .5 + y / R / 2); E.push(j === J ? 0 : 1); if (j < J && i < N) { const o = j * (N + 1) + i; I.push(o, o + 1, o + N + 1, o + 1, o + N + 2, o + N + 1); } } }
      const g = discs[k].geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('e', new THREE.Float32BufferAttribute(E, 1)); g.setIndex(I); });
  }
  let stale = true, shotAt = 0;
  function shoot() {   // 뒷바퀴만 정측면에서 찍어 평균낸다
    const hide = scene.children.filter(o => o !== car.root && o.visible && !o.isLight), sp = M.uSpin.value, bl = M.uBlur.value, ac = renderer.autoClear, bg = scene.background, n = api.shots;
    hide.forEach(o => { o.visible = false; }); scene.background = null; M.uOnly.value = 1; M.uBlur.value = 1; if (renderer.shadowMap.needsUpdate) renderer.shadowMap.needsUpdate = false;
    spec.w.forEach((w, k) => { const s = Math.sign(w.x), R = spec.R; oc.left = -R; oc.right = R; oc.top = R; oc.bottom = -R; oc.near = 0; oc.far = .7; oc.position.set(s * (Math.max(...w.p) + .02), w.y, w.z); oc.lookAt(0, w.y, w.z); oc.updateProjectionMatrix(); oc.updateMatrixWorld();
      for (let i = 0; i < n; i++) { M.uSpin.value = (i + .5) / n * Math.PI * 2 / 1.0; renderer.setRenderTarget(wrt); renderer.clear(); renderer.render(scene, oc); q1.material.uniforms.a.value = 1 / (i + 1); renderer.autoClear = false; renderer.setRenderTarget(acc[k]); renderer.render(q1s, q1c); renderer.autoClear = ac; } });
    renderer.setRenderTarget(null); M.uOnly.value = 0; M.uSpin.value = sp; M.uBlur.value = bl; scene.background = bg; hide.forEach(o => { o.visible = true; }); stale = false; shotAt = clock;
  }

  /* ---------- 연기 ---------- */
  const MAX = coarse ? 420 : 900, P = [];
  const quad = new THREE.PlaneGeometry(1, 1), sg = new THREE.InstancedBufferGeometry(); sg.index = quad.index; sg.setAttribute('position', quad.attributes.position); sg.setAttribute('uv', quad.attributes.uv);
  const A0 = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage), A1 = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage);
  sg.setAttribute('a0', A0); sg.setAttribute('a1', A1); sg.instanceCount = 0;
  const rtS = new THREE.WebGLRenderTarget(4, 4, { ...HF, depthBuffer: false });
  const SU = { tS: { value: null }, tD: { value: null }, uSoft: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uNF: { value: new THREE.Vector2(camera.near, camera.far) }, uFlame: M.uFlame, uDay: U.uDay, uSun: { value: new THREE.Vector3() }, uTailZ: { value: 1 }, uExp: { value: 1 }, uLit: { value: 1 }, uNeonK: { value: 1 } };
  const smokeMat = new THREE.ShaderMaterial({ uniforms: SU, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 a0,a1; varying vec2 vU; varying vec4 vA; varying float vZ,vNear; varying vec3 cT,cR,cL,cF; uniform vec4 uFlame; uniform vec3 uSun; uniform float uDay,uTailZ,uLit,uNeonK;
    vec2 rot(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(v.x*c-v.y*s,v.x*s+v.y*c);}
    void lamp(vec3 d,vec3 c){ // 빛이 오는 방향을 조각의 회전에 맞춰 나눈다
      vec3 v=(viewMatrix*vec4(d,0.)).xyz; v.xy=rot(v.xy,-a1.x);
      cR+=c*max(v.x,0.); cL+=c*max(-v.x,0.); cT+=c*max(v.y,0.); cF+=c*(max(v.z,0.)*.8+max(-v.y,0.)*.30+max(-v.z,0.)*.35); }
    void main(){
      vec3 w=a0.xyz; vec4 mv=viewMatrix*vec4(w,1.); mv.xy+=rot(position.xy*vec2(a1.y>.5?-1.:1.,1.),a1.x)*a0.w; vZ=-mv.z; vNear=smoothstep(.6,4.4,vZ);
      gl_Position=projectionMatrix*mv; float t=floor(fract(a1.y*7.31)*4.); vU=(uv+vec2(mod(t,2.),floor(t/2.)))*.5; vA=vec4(a1.z,a1.w,w.y,a0.w);
      cT=cR=cL=cF=vec3(0.);
      if(uDay>.5){ lamp(uSun,vec3(1.,.93,.82)*9.); vec3 sky=vec3(.42,.60,.95)*2.6; cT+=sky; cR+=sky*.55; cL+=sky*.55; cF+=sky*.6+vec3(.6,.55,.5)*.7; }
      else { lamp(vec3(0.,1.,0.),vec3(.97,.985,1.)*5.6*uLit); vec3 am=vec3(.34,.40,.48)*uLit; cT+=am; cR+=am; cL+=am; cF+=am*1.3;
        for(int i=0;i<4;i++){ vec3 p=i==0?vec3(0.,2.7,-13.):i==1?vec3(0.,2.7,13.):i==2?vec3(-13.,2.7,0.):vec3(13.,2.7,0.); vec3 d=p-w; float r=length(d); lamp(d/r,vec3(.3,3.,7.)*uNeonK*7.5/(r*r+3.)); }
        vec3 d=vec3(clamp(w.x,-.7,.7),.62,-2.3)-w; float r=length(d); lamp(d/max(r,.01),vec3(1.,.03,.02)*uTailZ*1.6/(r*r+.25)*smoothstep(-1.9,-2.5,w.z)); }
      vec3 d=uFlame.xyz-w; float r=length(d); lamp(d/max(r,.01),vec3(1.,.42,.12)*uFlame.w*3.2/(r*r+.12));
    }`,
    fragmentShader: `varying vec2 vU; varying vec4 vA; varying float vZ,vNear; varying vec3 cT,cR,cL,cF; uniform sampler2D tS; uniform highp sampler2D tD; uniform float uSoft; uniform vec2 uRes,uNF;
    void main(){ vec4 s=texture2D(tS,vU); float er=vA.y; float a=smoothstep(er*.55,er*.55+.75,s.a)*vA.x*vNear; if(a<.003)discard;
      if(uSoft>.5){ float z=texture2D(tD,gl_FragCoord.xy/uRes).r; float d=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); a*=smoothstep(0.,.10+.28*vA.w,d-vZ); }
      vec3 c=(s.r*cR+s.g*cL+s.b*cT+cF*(.35+.65*dot(s.rgb,vec3(.33))))*.80/3.14159; gl_FragColor=vec4(c*a,a); }` });
  const smoke = new THREE.Mesh(sg, smokeMat); smoke.frustumCulled = false; smoke.visible = false; smoke.renderOrder = 8; const sScene = new THREE.Scene(); scene.add(smoke);
  let emit = 0;
  const puff = (x, y, z, vx, vy, vz, s, g, life, al) => { if (P.length >= MAX) { let o = 0, b = -1; for (let i = 0; i < 24; i++) { const j = Math.random() * P.length | 0, k = P[j].t / P[j].life; if (k > b) { b = k; o = j; } } P.splice(o, 1); }
    P.push({ x, y, z, vx, vy, vz, s, g, t: 0, life, al, r: rnd(6.28), w: rnd(.5, -.5), k: Math.random(), n: rnd(100), d: 0 }); };
  function smokeStep(dt) {
    const run = state === 'on' || state === 'dying' ? 1 : 0, sl = slip * run, big = Math.min(1, load * 1.15) * Math.min(1, slip * 1.3);
    const rate = (sl > .05 ? 9 + 22 * sl + 165 * big : 0) * (MAX / 900); emit += rate * dt;
    while (emit > 1) { emit--; const w = spec.w[Math.random() < .5 ? 0 : 1], s = Math.sign(w.x), q = Math.random();
      if (q < .62) puff(w.x + rnd(w.hx, -w.hx) * .9, rnd(.10, .03), w.z - rnd(.34, .05), s * rnd(1.1, -.25) * (.5 + sl), rnd(.7, .1) * (.3 + big), -rnd(6.4, 2.0) * (.35 + sl * .8), rnd(.32, .18), rnd(1.3, .75), rnd(6.6, 3.6), rnd(.40, .20) * (.7 + .3 * big));   // 접지면에서 뒤로 뿜는 연기
      else if (q < .86) puff(w.x + s * rnd(w.hx * .9, 0), rnd(.5, .12), w.z - spec.R * rnd(1.05, .75), s * rnd(1.0, .1), rnd(1.4, .4) * (.4 + big * .7), -rnd(2.6, .7), rnd(.32, .18), rnd(1.05, .6), rnd(5, 2.6), rnd(.30, .15) * (.6 + .4 * big));   // 타이어를 타고 올라오는 연기
      else puff(w.x + s * rnd(.3, .05), rnd(.14, .04), w.z + rnd(.35, -.1), s * rnd(2.6, .9) * (.5 + big), rnd(.3, .04), rnd(.6, -1.6), rnd(.32, .2), rnd(1.2, .8), rnd(5.4, 3), rnd(.26, .13)); }   // 옆으로 깔리는 연기
    const drag = Math.exp(-dt * 1.55), T = clock * .35;
    for (let i = P.length; i--;) { const p = P[i]; p.t += dt; if (p.t >= p.life) { P.splice(i, 1); continue; }
      const f = 1.15, a = p.x * f + p.n * .02, b = p.y * f * 1.3 - T, c = p.z * f + T * .6;   // 소용돌이: 발산이 거의 없는 흐름
      const cx = Math.cos(b * 1.7 + Math.sin(c)) - Math.sin(c * 1.3 + a), cy = Math.cos(c * 1.5 + a * .7) - Math.sin(a * 1.6 - b * .5), cz = Math.cos(a * 1.4 - b) - Math.sin(b * 1.2 + c * .8);
      const k = .9 * dt; p.vx = p.vx * drag + cx * k; p.vy = p.vy * drag + (cy * .5 + .20 - .05 * p.y) * k; p.vz = p.vz * drag + cz * k;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt * (1.4 / (1 + p.t));
      const sz = p.s + p.g * (1 - Math.exp(-p.t * .62)) * 1.75; p.sz = sz; const fl = sz * .20; if (p.y < fl) { p.y += (fl - p.y) * Math.min(1, dt * 5); p.vx *= 1 + dt * .5; }
      if (Math.abs(p.x) < 1.02 && p.z > -2.25 && p.z < 2.2 && p.y < 1.0) p.vx += Math.sign(p.x || 1) * dt * 2.6, p.vz -= dt * 1.1;   // 차체를 비켜 흐른다
      if (Math.abs(p.x) < 1.1 && p.z < -2.2 && p.z > -5.5) { p.vx += (p.x < 0 ? -1 : 1) * dt * 3.2; p.vz -= dt * 1.6; }   // 배기가 가운데 연기를 밀어낸다
      if (Math.abs(p.x) > 11) p.vx *= .9; if (Math.abs(p.z) > 11) p.vz *= .9; }
    smoke.visible = P.length > 0; if (!P.length) { sg.instanceCount = 0; return; }
    const e = camera.matrixWorldInverse.elements; for (const p of P) p.d = e[2] * p.x + e[6] * p.y + e[10] * p.z; P.sort((a, b) => a.d - b.d);
    P.forEach((p, i) => { const u = p.t / p.life, al = p.al * Math.min(1, p.t * 7) * Math.pow(1 - u, 1.25) / (1 + .32 * Math.max(0, p.sz - .4)); A0.setXYZW(i, p.x, p.y, p.z, p.sz * 1.35); A1.setXYZW(i, p.r, p.k, al * (Math.abs(p.x) < 1 && p.z < -2.1 && p.z > -5 ? .72 : 1.1), .12 + u * .75); });
    sg.instanceCount = P.length; A0.needsUpdate = A1.needsUpdate = true;
  }

  /* ---------- 배기 불꽃 ---------- */
  const FN = 6, FL = [], fg = new THREE.InstancedBufferGeometry(); fg.index = quad.index; fg.setAttribute('position', quad.attributes.position); fg.setAttribute('uv', quad.attributes.uv);
  const F0 = new THREE.InstancedBufferAttribute(new Float32Array(FN * 4), 4), F1 = new THREE.InstancedBufferAttribute(new Float32Array(FN * 4), 4); fg.setAttribute('a0', F0); fg.setAttribute('a1', F1); fg.instanceCount = 0;
  const flame = new THREE.Mesh(fg, new THREE.ShaderMaterial({ uniforms: {}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 a0,a1; varying vec2 vU; varying vec4 vA; varying float vEnd; void main(){ vU=uv; vA=a1; vec3 ax=normalize(vec3(0.,.10,-1.)), eye=normalize(cameraPosition-a0.xyz), sd=normalize(cross(ax,eye)+vec3(1e-4)); vEnd=abs(dot(ax,eye));
      float L=a0.w, W=L*.40; vec3 p=a0.xyz+ax*(uv.x*L*mix(1.,.55,vEnd*vEnd)-L*.05)+sd*position.y*W; if(vEnd>.86){ vec3 up=normalize(cross(eye,sd)); p=a0.xyz+ax*L*.3+(sd*position.y+up*position.x)*W*1.1; } gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec2 vU; varying vec4 vA; varying float vEnd;
      float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15;}
      void main(){ float t=vA.x, sd=vA.y, y=(vU.y-.5)*2., x=vU.x, d; float nz=fb(vec2(x*4.-t*9.,y*2.2)+sd*31.);
        if(vEnd>.86){ x=length(vU-.5)*2.; d=1.-x-(nz-.35)*.7; x*=.8; } else { y+=(fb(vec2(x*3.-t*7.,sd*17.))-.5)*x*1.1; float w=.30+.75*sin(min(1.,x*1.25+.12)*2.6)*(1.-x*.25); d=1.-abs(y)/max(w*(1.-x*x*.6),.01)-(nz-.32)*(.5+1.5*x)-smoothstep(.55,1.,x)*.8; }
        d=clamp(d,0.,1.); float k=1.-t; vec3 c=mix(vec3(1.,.20,.025),vec3(1.,.62,.20),smoothstep(.12,.55,d)); c=mix(c,vec3(1.,.93,.78),smoothstep(.5,.95,d)); c+=vec3(.10,.28,1.)*smoothstep(.32,.0,x)*smoothstep(.1,.5,d)*1.3;
        gl_FragColor=vec4(c*smoothstep(0.,.35,d)*(4.+22.*d*d)*k*vA.z,1.); }` }));
  flame.frustumCulled = false; flame.visible = false; flame.renderOrder = 6; scene.add(flame);
  const lamp = new THREE.PointLight(0xff8a3a, 0, 7, 2); lamp.position.set(0, .4, -2.6); scene.add(lamp);
  let flameAt = -9;
  function flameStep(dt) {
    while (pops.length) { const [bank, amp] = pops.shift(); if (pops.length > 40) continue;
      if (amp > api.flameMin * [2.4, 2.1, 1.25, 1.35][spec.i] && clock - flameAt > .11 && Math.random() < .55 && load < .5) { flameAt = clock; const n = spec.out.length, side = spec.out.filter((_, i) => n === 2 ? i === bank : (i < n / 2) === !bank), both = Math.random() < .3;
        for (const o of both ? spec.out : side) if (FL.length < FN && (n < 4 || Math.random() < .7)) FL.push({ o, t: 0, len: rnd(.13, .075), L: rnd(.95, .45) * (amp > 2.5 ? 1.15 : 1), k: Math.random(), i: rnd(1.2, .75) }); } }
    let I = 0, x = 0, y = 0, z = 0; for (let i = FL.length; i--;) { const f = FL[i]; f.t += dt; if (f.t > f.len) FL.splice(i, 1); }
    FL.forEach((f, i) => { const u = f.t / f.len; F0.setXYZW(i, f.o[0], f.o[1], f.o[2], f.L * (.55 + .6 * u)); F1.setXYZW(i, u, f.k, f.i, 0); const w = f.i * (1 - u) * f.L; I += w; x += f.o[0] * w; y += f.o[1] * w; z += (f.o[2] - f.L * .35) * w; });
    fg.instanceCount = FL.length; flame.visible = FL.length > 0; F0.needsUpdate = F1.needsUpdate = true;
    if (I > 0) { M.uFlame.value.set(x / I, y / I, z / I, I); lamp.position.set(x / I, y / I + .05, z / I); } else M.uFlame.value.w = 0;
    lamp.intensity = I * (day ? 10 : 16);
  }

  /* ---------- 차체 움직임 ---------- */
  const e3 = new THREE.Euler(), q4 = new THREE.Quaternion(), pv = new THREE.Vector3(), t3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), m4 = new THREE.Matrix4();
  const nz = (t, s) => Math.sin(t * 1 + s) * .5 + Math.sin(t * 1.73 + s * 2.1) * .3 + Math.sin(t * 2.91 + s * 3.7) * .2;
  function bodyStep(dt) {
    const x = clamp(rpm / red, 0, 1.05), run = rpm > 60 ? 1 : 0, th = Math.min(1, load * 1.1); squat += ((state === 'on' ? th * Math.min(1, x * 1.6) : 0) - squat) * Math.min(1, dt * 7);
    const crank = state === 'crank' ? 1 : 0, want = run * (.16 + .20 * (1 - Math.min(1, x * 3)) + .95 * th * x + .25 * x) + crank * .5; rough += (want - rough) * Math.min(1, dt * 10);
    const k = rough * (reduced ? .25 : 1), t = clock, f = 2 * Math.PI * (9 + 13 * x), g = squat * (reduced ? .4 : 1);
    pv.set(nz(t * f * .83, 2) * .0030 * k + Math.sin(t * 5.1 + Math.sin(t * 2.3)) * .010 * g, nz(t * f, 0) * .0046 * k - .004 * g, nz(t * f * .7, 5) * .0022 * k + .012 * g);
    e3.set(nz(t * f * .91, 1) * .0016 * k - .0085 * g, Math.sin(t * 5.1 + Math.sin(t * 2.3)) * .0060 * g + nz(t * f * .5, 7) * .0008 * k, nz(t * f * 1.07, 3) * .0034 * k + .006 * g + Math.sin(t * 7.3) * .0025 * g);
    q4.setFromEuler(e3); m4.compose(t3.set(0, 0, 0), q4, one); const pz = spec.fz, py = .3;   // 앞차축을 중심으로 기운다
    M.uBody.value.makeTranslation(pv.x, pv.y + py, pv.z + pz).multiply(m4).multiply(new THREE.Matrix4().makeTranslation(0, -py, -pz));
  }

  /* ---------- 계기판과 페달 ---------- */
  const arc = $('rpmarc'), num = $('rpm'), ndl = $('needle'), btn = $('eng'), ped = $('pedal'), LEN = 100; let shown = '', shownN = -1, top = 8000, seen = -1;
  function dial() {   // 차의 한계 회전수에 맞춰 눈금을 새로 그린다
    const big = red > 10000, step = big ? 2 : 1; top = big ? 14000 : (Math.floor(red / 1000) + 2) * 1000;
    const at = (r, v) => { const a = (-225 + v / top * 270) * Math.PI / 180; return [100 + r * Math.cos(a), 100 + r * Math.sin(a)].map(q => q.toFixed(2)); };
    let h = `<path d="M${at(84, red)}A84 84 0 0 1 ${at(84, top)}"/>`;
    for (let v = 0; v <= top; v += big ? 500 : 250) { const M1 = v % (step * 1000) === 0, m = v % (big ? 1000 : 500) === 0, r = v >= red ? ' r' : ''; const [x, y] = at(87, v), [p, q] = at(M1 ? 74 : m ? 79 : 82, v); h += `<line class="${M1 ? '' : 'm'}${r}" x1="${x}" y1="${y}" x2="${p}" y2="${q}"/>`; if (M1) { const [a, b] = at(62, v); h += `<text class="${r}" x="${a}" y="${b}">${v / 1000}</text>`; } }
    $('tk').innerHTML = h; seen = -1;
  }
  const holds = new Set(), press = (k, on) => { on ? holds.add(k) : holds.delete(k); const p = holds.size ? 1 : 0; if (p === pedal) return; pedal = p; ped.classList.toggle('on', !!p); send({ pedal: p }); };
  ped.addEventListener('pointerdown', e => { e.preventDefault(); ped.setPointerCapture?.(e.pointerId); if (state === 'off') toggle(); press('p', true); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) ped.addEventListener(n, () => press('p', false)); ped.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'INPUT') return; const onBtn = e.target.closest?.('button') && e.target !== ped;
    if ((e.code === 'Space' && !onBtn) || e.code === 'KeyW' || (e.code === 'Enter' && e.target === ped)) { e.preventDefault(); if (!e.repeat) { if (state === 'off') toggle(); press('k', true); } } else if (e.code === 'KeyE' && !e.repeat) toggle(); });
  addEventListener('keyup', e => { if (['Space', 'KeyW', 'Enter'].includes(e.code)) press('k', false); }); addEventListener('blur', () => { press('k', false); press('p', false); });
  btn.onclick = () => toggle(); $('snd').onclick = () => { muted = !muted; $('snd').setAttribute('aria-pressed', !muted); $('snd').setAttribute('aria-label', muted ? 'Sound off' : 'Sound on'); if (chain) chain.out.gain.setTargetAtTime(muted ? 0 : .8, ctx.currentTime, .03); };
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { press('k', false); press('p', false); ctx.suspend(); } else ctx.resume(); });   // 다른 탭으로 가면 소리를 멈춘다
  let live = false;   // 사용자가 시동을 켜 둔 상태
  async function toggle(force) {
    const on = force ?? !live; if (on === live) return; live = on; ui();
    if (on) { wantStart = true; state = 'crank'; if (!api.silent) await audioOn(); else if (!sim) sim = new Driver(spec.i, 24000); if (!wantStart || !live) return; send({ start: 1, pedal }); lastMsg = clock; } else { wantStart = false; send({ stop: 1 }); if (state === 'crank') state = 'dying'; }
    onState();
  }
  function ui() { const s = live ? 'Stop' : 'Start'; if (s !== shown) { shown = s; btn.firstElementChild.textContent = s; btn.setAttribute('aria-pressed', live); btn.setAttribute('aria-label', s + ' engine'); document.body.classList.toggle('live', live); }
    if (Math.abs(rpm - seen) > 4 || (seen !== 0 && rpm < 1)) { seen = rpm < 1 ? 0 : rpm; const p = clamp(rpm / top, 0, 1); ndl.style.transform = `rotate(${(-135 + p * 270).toFixed(1)}deg)`; arc.style.strokeDashoffset = LEN * (1 - p); arc.classList.toggle('hot', rpm > red * .9); }
    const n = Math.round(rpm / 50) * 50; if (n !== shownN) { shownN = n; num.textContent = n.toLocaleString('en-US'); } }

  const api = {
    shots: coarse ? 16 : 24, silent: false, flameMin: 1, rtS, get active() { return live || rpm > 5 || P.length > 0 || FL.length > 0 || spin > .05; }, get running() { return live || rpm > 5; }, get count() { return P.length; }, get state() { return [state, Math.round(rpm), +load.toFixed(2), P.length, FL.length, +spin.toFixed(1)]; },
    toggle, press: v => press('t', v), pops, sim: () => sim, audio: () => ({ ctx, chain, worklet }),
    async init(tex) { SU.tS.value = tex; },
    setCar(c) {   // 차를 바꾸면 시동을 끄고 연기를 걷는다
      if (car === c) return; if (live) { live = false; wantStart = false; } send({ stop: 1 }); holds.clear(); pedal = 0; ped.classList.remove('on'); car = c; spec = SPEC[c.id]; state = 'off'; rpm = load = boost = spin = slip = squat = rough = 0; P.length = FL.length = pops.length = 0; smoke.visible = flame.visible = false; lamp.intensity = 0; M.uFlame.value.w = 0; M.uBody.value.identity(); M.uSpin.value = 0; M.uBlur.value = 0;
      spec.w.forEach((w, k) => M.uAxle.value[k].set(w.y, w.z)); red = ENGINES[spec.i].red; idle = ENGINES[spec.i].idle; SU.uTailZ.value = c.tail; discs.forEach(d => { d.visible = false; }); buildDiscs(); dial(); stale = true; if (sim) sim = null; pick(); ui();
    },
    setPlace(d, sun) { day = d; if (sun) SU.uSun.value.copy(sun).normalize(); stale = true; if (chain) wire(); },
    dirty() { stale = true; }, size(w, h) { rtS.setSize(Math.ceil(w * .5), Math.ceil(h * .5)); SU.uRes.value.set(rtS.width, rtS.height); },
    step(dt) {
      clock += dt; if (!spec) return; if ((!worklet || api.silent) && (!node || api.silent)) { if (live || rpm > 1) silentStep(dt); } else if ((live || rpm > 1) && clock - lastMsg > 1.2 && ctx?.state !== 'running') { worklet = false; node = null; silentStep(dt); if (live) sim.start(); }
      if (state === 'off') { rpm = 0; load = 0; }
      const x = rpm / red, tgt = state === 'on' ? 14 + 95 * clamp(x, 0, 1.05) : 0; spin += (tgt - spin) * Math.min(1, dt * (tgt > spin ? 3.2 : 1.7)); if (spin < .04 && !tgt) spin = 0; slip = spin / 100;   // 바퀴 각속도(rad/s)
      wheel = (wheel + spin * dt) % (Math.PI * 200); M.uSpin.value = wheel; const bl = THREE.MathUtils.smoothstep(spin, 7, 24); M.uBlur.value = bl;
      if (bl > 0 && stale && (clock - shotAt > .25 || shotAt === 0)) shoot(); discs.forEach(d => { d.material.uniforms.a.value = bl; d.visible = bl > .01; d.material.depthWrite = bl > .6; });
      bodyStep(dt); smokeStep(dt); flameStep(dt); ui();
      if (chain?.pan) { t3.set(0, .3, -2.3).applyMatrix4(camera.matrixWorldInverse); chain.pan.pan.value = clamp(t3.x / 5, -.65, .65); }
    },
    renderSmoke(depth) { if (!smoke.visible) return false; const p = smoke.parent; sScene.add(smoke); SU.tD.value = depth; SU.uSoft.value = 1; renderer.setRenderTarget(rtS); const a = renderer.getClearAlpha(); renderer.setClearAlpha(0); renderer.clear(); renderer.render(sScene, camera); renderer.setClearAlpha(a); SU.uSoft.value = 0; SU.tD.value = null; scene.add(smoke); return true; },
    show(v) { smoke.visible = v && P.length > 0; }
  };
  return api;
}
