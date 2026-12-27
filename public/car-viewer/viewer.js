import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePlaza, SUN_DIR } from './plaza.js';
import { M, moveVertex, movePlain, createDrive } from './drive.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { TexturePass } from 'three/addons/postprocessing/TexturePass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/* ---------- 조정값 ---------- */
const EXPOSURE = 1.0;
const LIGHT = 15;            // 천장 조명 밝기
const LIGHT_Y = 4.6;         // 조명 높이(m)
// 조명 위치: x, 반폭, 반길이. 바꾸면 shadow.png(바닥 그림자)도 다시 구워야 한다
const STRIPS = [[-5.2,.16,9],[-2.7,.16,9],[0,.3,9],[2.7,.16,9],[5.2,.16,9]];
const WATER = 0.8;           // 물 양 0~1
const CARBON_TOW = .006;     // 카본 무늬 한 칸(m). 실물은 약 2~3mm
const ROOM = 13;             // 공간 반폭(m)
// 벽면 네온 로고: 주변에 퍼지는 빛, 글자 앞면 색, 가장자리 색, 글자 높이(m), 벽에서의 중심 높이(m), 벽에서 띄운 거리(m)
const NEON = { color: [.3, 3, 7], face: [.35, 2.5, 5.2], edge: [.08, 1.5, 5], size: .56, y: 2.75, gap: .1 };
const STILL_FRAMES = 64;     // 멈췄을 때 겹쳐 그리는 장수

const $ = id => document.getElementById(id);
const fail = t => { $('load').classList.add('on'); $('bar').parentNode.hidden = true; $('msg').textContent = t; $('pct').textContent = $('step').textContent = ''; };
// 로딩바를 갱신하고, 무거운 작업이 화면을 붙잡기 전에 실제로 그려질 틈을 준다
const progress = (p, step) => { $('bar').style.transform = `scaleX(${p})`; $('pct').textContent = Math.round(p * 100) + '%'; if (step) $('step').textContent = step; };
const paint = () => new Promise(r => { const t = setTimeout(r, 120); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); r(); })); });
const coarse = matchMedia('(pointer:coarse)').matches;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' }); }
catch (e) { fail("This browser can't turn on WebGL, so the 3D view can't be shown"); throw e; }
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = EXPOSURE;
renderer.info.autoReset = true;

const scene = new THREE.Scene(); scene.background = new THREE.Color(0);
const camera = new THREE.PerspectiveCamera(30, 1, .1, 160);
camera.position.set(2.2, 1.2, 7.75);
const controls = new OrbitControls(camera, renderer.domElement);
const isSingleMode = new URLSearchParams(location.search).has('single');
Object.assign(controls, { enableDamping: true, dampingFactor: .07, enablePan: false, minDistance: isSingleMode ? 2.3 : 3.4, maxDistance: 11, minPolarAngle: .35, maxPolarAngle: 1.535, rotateSpeed: .7 });
controls.target.set(0, .52, 0);
if (new URLSearchParams(location.search).has('embed')) controls.enableZoom = false;   // 홈페이지 안에 끼워 넣을 때: 마우스 휠은 페이지 스크롤에 양보한다

/* ---------- 텍스처 ---------- */
const tl = new THREE.TextureLoader();
const tex = async (u, rep) => { const t = await tl.loadAsync(u); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };

/* ---------- 공간(바닥, 벽, 천장) 셰이더 ---------- */
const U = {
  tCon: { value: null }, tPud: { value: null }, tSha: { value: null },
  tRef: { value: null }, tRefD: { value: null }, uRefVP: { value: new THREE.Matrix4() }, uRefInv: { value: new THREE.Matrix4() },
  uEye: { value: new THREE.Vector3() }, uRefSize: { value: new THREE.Vector2(1, 1) }, uViewSize: { value: new THREE.Vector2(1, 1) }, uFrameMode: { value: 0 }, uFrame: { value: 0 },
  uStrip: { value: STRIPS.map(s => new THREE.Vector3(...s)) }, uL: { value: LIGHT }, uWater: { value: WATER }, uMirror: { value: 1 },
  uFlame: M.uFlame, uTail: { value: 1 }, uDay: { value: 0 }, tNeon: { value: null }, uNeon: { value: new THREE.Vector3(...NEON.color) }
};

/* ---------- 네온 로고 ---------- */
// Pretendard ExtraBold(SIL OFL)의 UXBIZTECH 외곽선. 글자마다 [바깥 윤곽, 구멍...], 대문자 높이 1 기준
const LETTERS = [[[[-3.5419,0.5],[-3.5419,-0.1257],[-3.5453,-0.1641],[-3.5553,-0.199],[-3.5713,-0.2301],[-3.593,-0.2567],[-3.6198,-0.2784],[-3.6514,-0.2945],[-3.6873,-0.3045],[-3.727,-0.308],[-3.7667,-0.3045],[-3.8027,-0.2945],[-3.8345,-0.2784],[-3.8616,-0.2567],[-3.8836,-0.2301],[-3.8998,-0.199],[-3.9099,-0.1641],[-3.9134,-0.1257],[-3.9134,0.5],[-4.1482,0.5],[-4.1482,-0.145],[-4.1405,-0.2251],[-4.118,-0.297],[-4.0816,-0.36],[-4.0324,-0.4133],[-3.9713,-0.4561],[-3.8994,-0.4877],[-3.8176,-0.5071],[-3.727,-0.5138],[-3.6367,-0.5071],[-3.5551,-0.4877],[-3.4832,-0.4561],[-3.4221,-0.4133],[-3.3727,-0.36],[-3.3362,-0.297],[-3.3135,-0.2251],[-3.3057,-0.145],[-3.3057,0.5]]],[[[-2.869,0.5],[-3.1355,0.5],[-2.8317,0.0],[-3.1424,-0.5],[-2.8731,-0.5],[-2.6825,-0.1768],[-2.6742,-0.1768],[-2.4836,-0.5],[-2.2129,-0.5],[-2.525,0.0],[-2.2225,0.5],[-2.4864,0.5],[-2.6742,0.1796],[-2.6825,0.1796]]],[[[-2.0496,-0.5],[-1.6049,-0.5],[-1.5265,-0.4946],[-1.4575,-0.4791],[-1.3981,-0.4543],[-1.3486,-0.4211],[-1.3096,-0.3803],[-1.2813,-0.3328],[-1.264,-0.2794],[-1.2582,-0.221],[-1.2629,-0.1692],[-1.2765,-0.1228],[-1.2977,-0.0822],[-1.3257,-0.0478],[-1.3593,-0.0199],[-1.3974,0.001],[-1.4391,0.0147],[-1.4833,0.0207],[-1.4833,0.0304],[-1.444,0.0413],[-1.4081,0.0573],[-1.3764,0.078],[-1.3492,0.1034],[-1.3271,0.1331],[-1.3106,0.1669],[-1.3004,0.2046],[-1.2969,0.2459],[-1.3023,0.3004],[-1.3185,0.3497],[-1.3454,0.393],[-1.3828,0.4299],[-1.4308,0.4596],[-1.4891,0.4817],[-1.5578,0.4953],[-1.6366,0.5],[-2.0496,0.5]],[[-1.6601,-0.3094],[-1.8148,-0.3094],[-1.8148,-0.0663],[-1.656,-0.0663],[-1.6225,-0.0686],[-1.5926,-0.0753],[-1.5666,-0.0862],[-1.5448,-0.101],[-1.5273,-0.1195],[-1.5146,-0.1415],[-1.5067,-0.1666],[-1.504,-0.1948],[-1.5063,-0.2203],[-1.5133,-0.243],[-1.525,-0.2626],[-1.5417,-0.279],[-1.5634,-0.2921],[-1.5903,-0.3016],[-1.6225,-0.3074]],[[-1.6753,0.087],[-1.8148,0.087],[-1.8148,0.3122],[-1.6725,0.3122],[-1.6425,0.3102],[-1.6158,0.3044],[-1.5927,0.295],[-1.5733,0.2823],[-1.5578,0.2664],[-1.5465,0.2475],[-1.5395,0.2258],[-1.5372,0.2017],[-1.5398,0.1761],[-1.5475,0.1534],[-1.5598,0.1338],[-1.5762,0.1174],[-1.5964,0.1044],[-1.6199,0.0948],[-1.6464,0.089]]],[[[-0.8573,0.5],[-1.0922,0.5],[-1.0922,-0.5],[-0.8573,-0.5]]],[[[-0.6609,-0.5],[0.125,-0.5],[0.125,-0.308],[-0.3626,-0.308],[0.125,0.3646],[0.125,0.5],[-0.6609,0.5],[-0.6609,0.308],[-0.172,0.308],[-0.6609,-0.3646]]],[[[0.2868,0.308],[0.5907,0.308],[0.5907,-0.5],[0.8241,-0.5],[0.8241,0.308],[1.128,0.308],[1.128,0.5],[0.2868,0.5]]],[[[1.2954,-0.5],[1.9888,-0.5],[1.9888,-0.308],[1.5302,-0.308],[1.5302,-0.0953],[1.9515,-0.0953],[1.9515,0.0967],[1.5302,0.0967],[1.5302,0.308],[1.9874,0.308],[1.9874,0.5],[1.2954,0.5]]],[[[2.8523,0.1395],[3.0899,0.1395],[3.0736,0.2242],[3.0441,0.2988],[3.0025,0.3629],[2.9497,0.4163],[2.8868,0.4584],[2.8149,0.4889],[2.7349,0.5075],[2.6479,0.5138],[2.5511,0.5053],[2.4616,0.48],[2.3813,0.4383],[2.3117,0.3807],[2.2547,0.3076],[2.2118,0.2195],[2.1849,0.1169],[2.1755,0.0],[2.1847,-0.1165],[2.2113,-0.219],[2.2536,-0.307],[2.3102,-0.3802],[2.3795,-0.4379],[2.4599,-0.4798],[2.5499,-0.5052],[2.6479,-0.5138],[2.7438,-0.5056],[2.8285,-0.4823],[2.9016,-0.4463],[2.9632,-0.3997],[3.0129,-0.3447],[3.0507,-0.2836],[3.0764,-0.2186],[3.0899,-0.1519],[2.8523,-0.1506],[2.843,-0.1854],[2.8286,-0.2163],[2.8095,-0.243],[2.7858,-0.2654],[2.758,-0.2831],[2.7263,-0.296],[2.6908,-0.3039],[2.652,-0.3066],[2.6007,-0.3017],[2.5545,-0.2871],[2.5142,-0.2628],[2.4801,-0.2289],[2.4527,-0.1856],[2.4326,-0.133],[2.4201,-0.0711],[2.4159,0.0],[2.42,0.0691],[2.4322,0.1301],[2.4521,0.1826],[2.4792,0.2263],[2.5133,0.261],[2.554,0.2861],[2.6008,0.3014],[2.6534,0.3066],[2.6935,0.3036],[2.7298,0.2949],[2.7619,0.2807],[2.7896,0.2614],[2.8128,0.2373],[2.8311,0.2087],[2.8444,0.176]]],[[[3.2766,-0.5],[3.5114,-0.5],[3.5114,-0.0953],[3.9134,-0.0953],[3.9134,-0.5],[4.1482,-0.5],[4.1482,0.5],[3.9134,0.5],[3.9134,0.0967],[3.5114,0.0967],[3.5114,0.5],[3.2766,0.5]]]]
  .map(l => l.map(c => c.map(([x, y]) => [x * NEON.size, y * NEON.size])));
const GLOW_W = 14, GLOW_H = 6.5;
// 네온이 바로 뒤 벽을 비추는 빛을 미리 계산해 둔다
function neonGlow() {
  const w = 360, h = 168, pts = [], d = new Uint8Array(w * h), g2 = NEON.gap ** 2, st = .035;
  const inside = (x, y, cs) => { let k = false; for (const c of cs) for (let i = 0, j = c.length - 1; i < c.length; j = i++) if ((c[i][1] > y) !== (c[j][1] > y) && x < (c[j][0] - c[i][0]) * (y - c[i][1]) / (c[j][1] - c[i][1]) + c[i][0]) k = !k; return k; };
  for (const l of LETTERS) { const xs = l[0].map(p => p[0]), x1 = Math.max(...xs); for (let x = Math.min(...xs) + st / 2; x < x1; x += st) for (let y = -NEON.size * .53; y < NEON.size * .53; y += st) if (inside(x, y, l)) pts.push([x, y]); }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = ((i + .5) / w - .5) * GLOW_W, y = ((j + .5) / h - .5) * GLOW_H; let s = 0; for (const p of pts) { const r = (x - p[0]) ** 2 + (y - p[1]) ** 2 + g2; s += 1 / (r * Math.sqrt(r)); } d[j * w + i] = Math.min(255, Math.sqrt(s * st * st * NEON.gap / 6.5) * 255); }
  const t = new THREE.DataTexture(d, w, h, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
let neonGeo; const neonMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
neonMat.customProgramCacheKey = () => 'neon-frame-clip-v2';
neonMat.onBeforeCompile = s => {
  s.uniforms.uViewSize = U.uViewSize; s.uniforms.uFrameMode = U.uFrameMode;
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform vec2 uViewSize; uniform float uFrameMode;')
    .replace('#include <dithering_fragment>', `
      if(uFrameMode>.5){
        vec2 fp=gl_FragCoord.xy-uViewSize*vec2(.5,.485);
        vec2 hb=uViewSize*vec2(.44,.375);
        float rr=min(uViewSize.x,uViewSize.y)*.024;
        vec2 fq=abs(fp)-hb+rr;
        if(length(max(fq,0.))+min(max(fq.x,fq.y),0.)-rr>0.) discard;
      }
      #include <dithering_fragment>`);
};
function buildNeon() {
  neonGeo ||= mergeGeometries(LETTERS.map(l => { const V = c => c.map(p => new THREE.Vector2(...p)), s = new THREE.Shape(V(l[0])); s.holes = l.slice(1).map(c => new THREE.Path(V(c)));
    const g = new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelThickness: .03, bevelSize: .02, bevelOffset: -.02, bevelSegments: 4 }); 
    // 가운데는 하얗게, 가장자리로 갈수록 진한 색
    const n = g.attributes.normal, c = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) { const f = Math.max(0, n.getZ(i)) ** 2; for (let k = 0; k < 3; k++) c[i * 3 + k] = NEON.edge[k] + (NEON.face[k] - NEON.edge[k]) * f; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }));
  const m = neonMat, g = new THREE.Group(), D = ROOM - NEON.gap, P = Math.PI;
  for (const [x, z, r] of [[0, -D, 0], [0, D, P], [-D, 0, P / 2], [D, 0, -P / 2]]) { const o = new THREE.Mesh(neonGeo, m); o.position.set(x, NEON.y, z); o.rotation.y = r; g.add(o); }
  return g;
}
const roomVS = `varying vec3 vP; varying vec3 vN;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;
const roomFS = `
precision highp float;
varying vec3 vP; varying vec3 vN;
uniform sampler2D tCon,tPud,tSha,tRef; uniform highp sampler2D tRefD;
uniform mat4 uRefVP,uRefInv; uniform vec3 uEye; uniform vec2 uRefSize,uViewSize; uniform float uFrameMode,uFrame,uL,uWater,uMirror;
uniform vec3 uStrip[5]; uniform sampler2D tNeon; uniform vec3 uNeon; uniform vec4 uFlame; uniform float uTail;
vec3 irradiance(vec3 p, vec3 n){
  float e=0.;
  for(int i=0;i<5;i++) for(int j=0;j<8;j++){
    vec3 s=uStrip[i]; vec3 d=vec3(s.x,${LIGHT_Y.toFixed(2)},((float(j)+.5)/4.-1.)*s.z)-p;
    float r2=dot(d,d)+.02; float il=inversesqrt(r2);
    e+=max(dot(n,d)*il,0.)*max(d.y*il,0.)/r2*(4.*s.y*s.z/8.*.86);
  }
  return vec3(.97,.985,1.)*e*uL;
}
vec3 neonFloor(vec3 p){   // 네 벽의 네온이 바닥에 던지는 빛
  float e=0.;
  for(int w=0;w<4;w++) for(int i=0;i<3;i++){
    float o=(float(i)-1.)*2.6; vec3 s=w==0?vec3(o,0.,-13.):w==1?vec3(o,0.,13.):w==2?vec3(-13.,0.,o):vec3(13.,0.,o); s.y=2.75;
    vec3 d=s-p; float r2=dot(d,d); e+=d.y/(r2*sqrt(r2));
  }
  return uNeon*e*.24;
}
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 refl(vec3 p, vec3 n, float rough){
  vec4 c=uRefVP*vec4(p,1.); vec2 uv=c.xy/c.w*.5+.5;
  float z=texture2D(tRefD,uv).r;
  vec4 h=uRefInv*vec4(uv*2.-1.,z*2.-1.,1.); vec3 hit=h.xyz/h.w;
  float t=clamp(distance(hit,p),0.,14.), dist=c.w;
  float k=t/(t+dist);                                   // 멀리 있는 것일수록 더 흐려진다
  vec2 asp=vec2(uRefSize.y/uRefSize.x,1.);
  uv+=n.xz*k*vec2(1.,1.6)*asp*1.2;
  float rad=rough*k*1.5;
  float lod=max(0.,log2(rad*uRefSize.y*.22+1e-4));
  float a0=6.2832*hash(gl_FragCoord.xy+uFrame*17.13); vec3 s=vec3(0.);
  float r0=hash(gl_FragCoord.yx+uFrame*7.7);
  for(int i=0;i<12;i++){
    float f=(float(i)+r0)/12.; float r=rad*sqrt(-log(1.-f*.97))*.7; float a=a0+float(i)*2.39996;
    vec3 v=textureLod(tRef,uv+vec2(cos(a),sin(a)*1.9)*r*asp,lod).rgb;
    s+=v/(1.+.08*max(v.r,max(v.g,v.b)));
  }
  s/=12.; return s/(1.-.08*min(max(s.r,max(s.g,s.b)),11.));
}
void main(){
  vec3 N=normalize(vN); vec3 an=abs(N);
  vec2 q=an.y>.5?vP.xz:(an.x>.5?vP.zy:vP.xy);
  vec3 c1=texture2D(tCon,q/2.9).rgb, c2=texture2D(tCon,q.yx/7.7+.37).rgb;
  float al=c1.b*.55+c2.b*.45;
  vec3 base=vec3(1.,.985,.96)*mix(.10,.36,smoothstep(.2,.8,al));
  vec3 col;
  if(N.y>.5){
    float pn=texture2D(tPud,q/11.+vec2(.13,.41)).r*.8+texture2D(tPud,q/4.3).r*.2;
    float level=mix(.72,.36,uWater);
    float micro=(c1.b-.5)*.10;
    float pud=smoothstep(level-.012,level+.03,pn+micro*.6);
    float damp=smoothstep(level-.24,level,pn+micro);
    vec2 g=(c1.rg-.503)*.9+(c2.rg-.503)*.5;
    vec3 V=uEye-vP; float dist=length(V); V/=dist;
    float fade=1./(1.+dist*.12);
    vec2 slope=g*mix(mix(.16,.07,damp),.0035,pud)*fade;
    float rough=mix(mix(.42,.17,damp),.006,pud);
    vec2 suv=q/8.+.5; vec2 sh=vec2(1.);
    vec2 ed=smoothstep(vec2(.5),vec2(.44),abs(suv-.5)); sh=mix(vec2(1.),texture2D(tSha,suv).rg,ed.x*ed.y);
    vec3 E=irradiance(vP,normalize(vec3(-slope.x*3.,1.,-slope.y*3.)))*sh.x+vec3(.10,.11,.12)*uL*.06*sh.y;
    vec3 rd=vec3(1.,.02,.015)*.16*sh.y/(.25+dot(vP.xz-vec2(clamp(vP.x,-.6,.6),-2.35),vP.xz-vec2(clamp(vP.x,-.6,.6),-2.35))*3.)*step(vP.z,-1.9)*smoothstep(-1.9,-2.5,vP.z);
    vec3 fd=uFlame.xyz-vP; float fr=dot(fd,fd)+.02; vec3 fl=vec3(1.,.40,.10)*uFlame.w*9.*fd.y/(fr*sqrt(fr));
    col=base*mix(1.,.15,max(damp*.66,pud))*(E+fl+rd*uTail+neonFloor(vP)*sh.y)/3.14159;
    if(uMirror>.5){
      float nv=clamp(V.y,.0,1.);
      float F=.035+(1.-.035)*pow(1.-nv,5.);
      F*=mix(mix(.4,.9,damp),1.,pud);
      col=mix(col,refl(vP,vec3(slope.x,0.,slope.y),rough),F);
    }
  } else if(N.y<-.5){ col=base*.012; }
  else {
    float seam=smoothstep(.0,.012,abs(fract(q.x/3.25)-.5)*0.+min(abs(fract(q.x/3.25)-.5),abs(fract(q.y/2.3+.0)-.5)*.7));
    col=base*.6*(irradiance(vP,N)+uL*.006)/3.14159*mix(.45,1.,seam);
    vec2 nu=vec2(N.z*vP.x-N.x*vP.z,vP.y-2.75)/vec2(14.,6.5)+.5; float ng=texture2D(tNeon,nu).r;
    col+=(base*.8+.02)*uNeon*ng*ng*1.2*mix(.5,1.,seam);
  }
  if(uFrameMode>.5&&uMirror>.5){
    // Exact match to CSS frame: left 6%, right 6%, top 14%, bottom 11% (OpenGL y=0 at bottom)
    vec2 center=uViewSize*vec2(.5,.485);
    vec2 fp=gl_FragCoord.xy-center;
    vec2 hb=uViewSize*vec2(.44,.375);
    float rr=min(uViewSize.x,uViewSize.y)*.024;
    vec2 fq=abs(fp)-hb+rr;
    float sd=length(max(fq,0.))+min(max(fq.x,fq.y),0.)-rr;
    float brd=1.-smoothstep(0.,2.2,abs(sd));
    vec3 outBg=vec3(.0024,.0042,.0078);
    vec3 brdCol=vec3(.05,.62,.58);
    if(sd>0.) col=outBg;
    col=mix(col,brdCol,brd*.68);
  }
  gl_FragColor=vec4(col,1.);
}`;
const roomMat = (mirror) => new THREE.ShaderMaterial({ vertexShader: roomVS, fragmentShader: roomFS, uniforms: { ...U, uMirror: { value: mirror } } });
function plane(w, h, pos, rot, mat) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(...pos); m.rotation.set(...rot); return m; }
function buildRoom(mat) {
  const g = new THREE.Group(), R = ROOM, H = 6.5, P = Math.PI;
  const floor = plane(2 * R, 2 * R, [0, 0, 0], [-P / 2, 0, 0], mat); floor.name = 'floor';
  g.add(floor, plane(2 * R, 2 * R, [0, H, 0], [P / 2, 0, 0], mat),
    plane(2 * R, H, [0, H / 2, -R], [0, 0, 0], mat), plane(2 * R, H, [0, H / 2, R], [0, P, 0], mat),
    plane(2 * R, H, [-R, H / 2, 0], [0, P / 2, 0], mat), plane(2 * R, H, [R, H / 2, 0], [0, -P / 2, 0], mat));
  return g;
}
// 조명은 화면에는 그리지 않고 차체 반사와 바닥 물 반사에만 나타난다
function buildLights() {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(.97, .985, 1).multiplyScalar(LIGHT), side: THREE.DoubleSide, toneMapped: false });
  for (const [x, hw, hl] of STRIPS) for (let i = 0; i < 6; i++) g.add(plane(hw * 2, hl / 3 * .86, [x, LIGHT_Y, (i + .5) * hl / 3 - hl], [Math.PI / 2, 0, 0], m));
  return g;
}

/* ---------- 차량 재질 ---------- */
const BOXFN = `
uniform sampler2D tSha; uniform float uDay; varying vec3 vWP;
vec3 boxp(vec3 d, out float sh){
  if(uDay>.5){ sh=1.; if(d.y>-.01) return d; vec3 g=vWP-d*vWP.y/d.y; vec2 u=g.xz/8.+.5, e=smoothstep(vec2(.5),vec2(.44),abs(u-.5)); sh=mix(1.,texture2D(tSha,u).g*.8,e.x*e.y); return normalize(g-vec3(0.,.8,0.)); }
  vec3 c=vec3(0.,.8,0.); vec3 lo=vec3(-${ROOM}.,0.,-${ROOM}.), hi=vec3(${ROOM}.,${LIGHT_Y.toFixed(2)},${ROOM}.);
  vec3 dd=d+vec3(1e-5); vec3 t=max((hi-vWP)/dd,(lo-vWP)/dd); float k=min(min(t.x,t.y),t.z);
  vec3 h=vWP+d*k; sh=1.;
  if(h.y<.02){ vec2 u=h.xz/8.+.5; vec2 e=smoothstep(vec2(.5),vec2(.44),abs(u-.5)); sh=mix(1.,texture2D(tSha,u).r,e.x*e.y); }
  return normalize(h-c);
}`;
const carMats = new Set();
function patch(m, kind) {
  m.customProgramCacheKey = () => 'car-' + kind;
  m.onBeforeCompile = s => {
    s.uniforms.tSha = U.tSha; s.uniforms.uDay = U.uDay; s.uniforms.uBlur = M.uBlur;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vOP;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWP=wP.xyz; vOP=(modelMatrix*vec4(transformed,1.)).xyz;');
    moveVertex(s);
    let f = s.fragmentShader;
    f = f.replace('#include <common>', '#include <common>\nvarying vec3 vOP; uniform float uBlur;' + BOXFN + `
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }`);
    f = f.replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment
      .replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );', 'reflectVec = inverseTransformDirection( reflectVec, viewMatrix ); float shB; reflectVec = boxp( reflectVec, shB );')
      .replace('return envMapColor.rgb * envMapIntensity;\n\n\t\t#else\n\n\t\t\treturn vec3( 0.0 );\n\n\t\t#endif\n\n\t}\n\n\t#ifdef USE_ANISOTROPY', 'return envMapColor.rgb * envMapIntensity * shB;\n\n\t\t#else\n\n\t\t\treturn vec3( 0.0 );\n\n\t\t#endif\n\n\t}\n\n\t#ifdef USE_ANISOTROPY'));
    f = f.replace('#include <color_fragment>', '');
    // 2x2 능직 카본: 가로·세로 섬유 다발마다 결이 달라 빛을 다르게 받는다. 위의 투명 코팅은 매끈하게 유지된다
    if (kind === 'carbon') f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 wn=abs(inverseTransformDirection(normal,viewMatrix)); vec3 T,B; vec2 cu;
        if(wn.y>.55||(wn.y>wn.x&&wn.y>wn.z)){cu=vOP.xz;T=vec3(1.,0.,0.);B=vec3(0.,0.,1.);}
        else if(wn.x>wn.z){cu=vOP.zy;T=vec3(0.,0.,1.);B=vec3(0.,1.,0.);}
        else{cu=vOP.xy;T=vec3(1.,0.,0.);B=vec3(0.,1.,0.);}
        cu*=${(1 / CARBON_TOW).toFixed(1)}; vec2 ci=floor(cu), cf=fract(cu)-.5; float w=max(length(dFdx(vOP)),length(dFdy(vOP)))*${(1 / CARBON_TOW).toFixed(1)};
        float fade=1.-smoothstep(.45,1.5,w); float tw=step(2.,mod(ci.x+ci.y,4.));
        vec3 X=(viewMatrix*vec4(T,0.)).xyz, Y=(viewMatrix*vec4(B,0.)).xyz;
        vec3 bend=tw>.5?X*cf.x*.55+Y*.16:Y*cf.y*.55-X*.16;
        normal=normalize(normal+bend*fade);
        float edge=smoothstep(.5,.38,tw>.5?abs(cf.x):abs(cf.y));
        diffuseColor.rgb*=mix(1.,mix(.3,1.7,tw)*mix(.35,1.,edge),fade); }`);
    if (kind === 'paint') f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 fp=floor(vOP*1500.); float fa=1.-smoothstep(.4,2.2,fwidth(vOP.x*1500.)+fwidth(vOP.y*1500.)+fwidth(vOP.z*1500.));
        normal=normalize(normal+(vec3(h13(fp),h13(fp+7.),h13(fp+19.))-.5)*.16*fa); }`);
    f = f.replace('#include <aomap_fragment>', `
      float aoV=gl_FrontFacing?vColor.r:vColor.g; aoV=clamp(aoV*1.06,0.,1.); if(vColor.b>.75)aoV=mix(aoV,.5,uBlur);
      float nvA=saturate(dot(geometryNormal,geometryViewDir));
      float so=saturate(pow(nvA+aoV,exp2(-16.*material.roughness-1.))-1.+aoV); so=mix(so,1.,smoothstep(.45,.95,aoV));
      reflectedLight.indirectDiffuse*=aoV; reflectedLight.indirectSpecular*=so;
      #ifdef USE_CLEARCOAT
        clearcoatSpecularIndirect*=so;
      #endif`);
    if (kind === 'livery') {
      s.uniforms.tMask = { value: m.userData.mask };
      f = f.replace('#include <common>', '#include <common>\nuniform sampler2D tMask; float lm;');
      f = f.replace('#include <map_fragment>', `vec4 tx=texture2D(map,vMapUv); lm=texture2D(tMask,vMapUv).r;
        diffuseColor.rgb=mix(tx.rgb,diffuse*clamp(tx.r/.77,0.,1.15),lm);`);
      f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(texture2D(roughnessMap,vRoughnessMapUv).g,roughness,lm);');
      f = f.replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(texture2D(metalnessMap,vMetalnessMapUv).b,metalness,lm);');
    }
    if (kind === 'glass') f = f.replace('#include <premultiplied_alpha_fragment>', '');
    s.fragmentShader = f;
  };
}
function phys(src, o) { const m = new THREE.MeshPhysicalMaterial(); m.name = src.name; m.color.copy(src.color); m.metalness = src.metalness; m.roughness = src.roughness; m.emissive.copy(src.emissive); m.emissiveIntensity = src.emissiveIntensity; m.side = THREE.DoubleSide; m.vertexColors = true; m.setValues(o); return m; }
const METAL = { metalness: 1 };
const TUNE = {
  body_paint: { metalness: .62, roughness: .3, clearcoat: 1, clearcoatRoughness: .015, k: 'paint' },
  body_paint_navy: { color: 0x202329, metalness: .55, roughness: .36, clearcoat: 1, clearcoatRoughness: .015, k: 'carbon' },
  carbon: { color: 0x202329, roughness: .36, metalness: .55, clearcoat: 1, clearcoatRoughness: .03, k: 'carbon' },
  chrome_trim: { ...METAL, color: 0xd4d6d8, roughness: .07 }, mirror: { ...METAL, color: 0xe6e8ea, roughness: .02 },
  brake_disc: { ...METAL, color: 0x77787a, roughness: .3 }, exhaust_aluminium: { ...METAL, color: 0x9a9da0, roughness: .26 }, exhaust_gloss: { ...METAL, color: 0xc4c6c8, roughness: .1 },
  exhaust_holder_white: { ...METAL, roughness: .33 }, plate_metal: { ...METAL, color: 0x9a9da0, roughness: .34 }, headlight_reflector: { ...METAL, color: 0x8a8d90, roughness: .25 },
  rim_blue: { metalness: .75, clearcoat: 1, clearcoatRoughness: .03 }, rim_dark: { clearcoat: 1, clearcoatRoughness: .03 }, caliper: { clearcoat: 1, clearcoatRoughness: .05 },
  tire: { color: 0x101010, roughness: .72 }, trim_black: { roughness: .5 }, grille: { metalness: .8, roughness: .38 }, engine: { roughness: .25 },
  headlight_led: { emissiveIntensity: 7 }, taillight_red: { emissiveIntensity: 2.6, roughness: .25, clearcoat: 1 },
  glass: { color: 0x020304, roughness: 0, metalness: 0, transparent: true, opacity: .86, premultipliedAlpha: true, depthWrite: false, ior: 1.5, k: 'glass' },
  headlight_glass: { color: 0x020304, roughness: 0, metalness: 0, transparent: true, opacity: .08, premultipliedAlpha: true, depthWrite: false, ior: 1.5, k: 'glass' },
  // Torrent: 원본 GLB에 색과 질감 값이 비어 있어 재질 이름을 보고 새로 지정했다
  cv_car_paint_main_color: { color: new THREE.Color(.00699, .18779, .79123), metalness: .62, roughness: .3, clearcoat: 1, clearcoatRoughness: .015, k: 'paint' },
  cv_car_paint_black: { color: 0x07080a, metalness: .2, roughness: .3, clearcoat: 1, clearcoatRoughness: .02 },
  cv_car_paint_secondary_color: { color: new THREE.Color(.00699, .18779, .79123), metalness: .55, roughness: .3, clearcoat: 1, clearcoatRoughness: .04 },
  cv_plastic_black_bumpy_small: { color: 0x0f1012, roughness: .62 }, cv_rubber_black: { color: 0x0b0b0c, roughness: .8 }, cv_tire: { color: 0x101010, roughness: .74 },
  cv_metal_chrome: { ...METAL, color: 0xd4d6d8, roughness: .07 }, cv_metal_chrome_rough_0_2: { ...METAL, color: 0xb9bcc0, roughness: .22 }, cv_metal_chrome_dark: { ...METAL, color: 0x4a4d52, roughness: .16 },
  cv_metal_black: { color: 0x15171a, metalness: .85, roughness: .3, clearcoat: .8, clearcoatRoughness: .05 }, cv_metal_black_rough_0_2: { color: 0x101214, metalness: .7, roughness: .3 },
  cv_brake_disc: { ...METAL, color: 0x8a8b8d, roughness: .3 }, cv_brake_hub: { ...METAL, color: 0x3a3c40, roughness: .35 },
  cv_flag_logo: { color: 0xb51218, metalness: .5, roughness: .25, clearcoat: 1 }, cv_interior_black: { color: 0x141416, roughness: .75 }, cv_black_diffuse: { color: 0x020202, roughness: 1 }, cv_window_border: { color: 0x050506, roughness: .35 },
  cv_white_light_bulb_on: { color: 0xffffff, emissive: 0xe4f4ff, emissiveIntensity: 7 }, cv_light_bulb_off: { color: 0x9a1015, emissive: 0xff0a10, emissiveIntensity: 1.6, roughness: .3 }, cv_side_light_bulb_off: { color: 0xb8b8b8, roughness: .3 },
  cv_glass_red: { color: 0x7a0508, emissive: 0xff0608, emissiveIntensity: .9, roughness: .08, clearcoat: 1 }, cv_glass_red_bump: { color: 0x7a0508, emissive: 0xff0608, emissiveIntensity: .6, roughness: .2, clearcoat: 1 },
  cv_glass_orange: { color: 0xc24a00, emissive: 0xff6a00, emissiveIntensity: .35, roughness: .08, clearcoat: 1 }, cv_glass_orange_bump: { color: 0xc24a00, emissive: 0xff6a00, emissiveIntensity: .35, roughness: .2, clearcoat: 1 },
  cv_glass_tinted: { color: 0x020304, roughness: 0, transparent: true, opacity: .8, premultipliedAlpha: true, depthWrite: false, ior: 1.5, k: 'glass' },
  ...Object.fromEntries(['cv_glass_clear', 'cv_glass_clear_bumps', 'cv_glass_clear_ridged_uv', 'cv_glass_clear_ridged_trunk_light_lens'].map(n => [n, { color: 0x020304, roughness: .02, transparent: true, opacity: .06, premultipliedAlpha: true, depthWrite: false, ior: 1.5, k: 'glass' }]))
};
// UXR-01: 도색과 문구가 텍스처에 들어 있어 원본 텍스처를 그대로 쓴다. 도색은 mc_mask.jpg의 빨간 영역만 선택한 색으로 바뀐다
Object.assign(TUNE, {
  mc_paint_body: { color: 0xe3270a, metalness: 0, roughness: .34, clearcoat: 1, clearcoatRoughness: .03, maps: 'body', mask: 'ux_mask.jpg', k: 'livery' },
  mc_wheels: { color: 0xffffff, metalness: 1, roughness: 1, maps: 'wheels' }, mc_bottom: { color: 0xffffff, metalness: 1, roughness: 1, maps: 'bottom' },
  mc_interior: { color: 0xffffff, metalness: 1, roughness: 1, maps: 'interior' },
  mc_glass: { color: 0xffffff, metalness: 1, roughness: 1, transparent: true, emissive: 0xffffff, emissiveIntensity: 2, maps: 'glass' }
});
TUNE.badge_red = { color: 0x0b1626, metalness: .5, roughness: .3, clearcoat: 1 };
// 차체에 붙인 가상 스폰서 로고
TUNE.dc_print = { color: 0xffffff, metalness: .1, roughness: .32, clearcoat: 1, clearcoatRoughness: .05, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, pic: 'decals.png', gltfUV: true };
// Nocturne GT: FBX의 재질 구분을 따른다. 원본 배색은 검은 차체에 보라색 포인트
{
  const set = (names, o) => { for (const n of names.split(' ')) TUNE['p1_' + n] = o; };
  const accent = { color: 0x5a12c9, metalness: .55, roughness: .28, clearcoat: 1, clearcoatRoughness: .02 };
  set('a000 a001 a003 a012 a017 a020', { color: 0x08080a, metalness: .3, roughness: .3, clearcoat: 1, clearcoatRoughness: .015, k: 'paint' });
  set('a005 a008 a014 a016 a024 a038 a040', accent); set('b012 b014', { ...accent, metalness: .5 }); set('b013', { color: 0x262626, metalness: .8, roughness: .35 });
  set('a002 a009 a013 a023 a034 a035 a036 a037', { color: 0x202329, metalness: .55, roughness: .36, clearcoat: 1, clearcoatRoughness: .02, k: 'carbon' });
  set('a006 a007 a010 a022 a026 a027 a029 a032 a039', { color: 0x0a0a0b, roughness: .5 });
  set('a011 a018', { color: 0x020304, roughness: 0, transparent: true, opacity: .93, premultipliedAlpha: true, depthWrite: false, ior: 1.5, k: 'glass' });
  set('a004', { color: 0x020304, roughness: 0, transparent: true, opacity: .1, premultipliedAlpha: true, depthWrite: false, ior: 1.5, k: 'glass' });
  set('a031 a033', { color: 0xffffff, emissive: 0xe4f2ff, emissiveIntensity: 6 }); set('a030', { color: 0x8a0508, emissive: 0xff0810, emissiveIntensity: 3, roughness: .3 });
  set('a015', { color: 0x0e0f11, metalness: .8, roughness: .28, clearcoat: 1, clearcoatRoughness: .04 }); set('b005', { color: 0x34363b, metalness: 1, roughness: .28 });
  set('a019', { color: 0xb9bcc0, metalness: 1, roughness: .25 }); set('a021', { color: 0x55575b, metalness: 1, roughness: .34 }); set('a028', { color: 0x8d8478, metalness: 1, roughness: .22 }); set('a041', { color: 0xe6e8ea, metalness: 1, roughness: .02 });
  set('b007', { color: 0x101010, roughness: .74 }); set('b006', { color: 0xffffff, roughness: .7, pic: 'nocturne_tire.png' }); set('c002', { color: 0x202329, metalness: .4, roughness: .3 });
}
// 차를 추가하려면 여기에 한 줄을 더한다. 길이 4.65m, 앞쪽 +z, 바닥 y=0으로 맞춘 GLB와 바닥 그림자, 와이어프레임 파일이 필요하다
const CARS = [
  { id: 'halcyon', brand: 'Norvane', name: 'Halcyon', size: 15269716, paint: ['body_paint', 'rim_blue', 'caliper'], pan: true, tail: 1 },
  { id: 'torrent', brand: 'Kaldrix', name: 'Torrent', size: 14853240, paint: ['cv_car_paint_main_color', 'cv_car_paint_secondary_color'], pan: true, tail: 1 },
  { id: 'uxr01', brand: 'UXBIZTECH Racing', name: 'UXR-01', size: 2819492, paint: ['mc_paint_body'], own: ['Original Red & White', '#e3270a'], tail: 0 },
  { id: 'nocturne', brand: 'Zentauro', name: 'Nocturne GT', size: 1974360, paint: 'a000 a001 a003 a012 a017 a020'.split(' ').map(n => 'p1_' + n), trim: 'a005 a008 a014 a016 a024 a038 a040 b012 b014'.split(' ').map(n => 'p1_' + n), own: ['Original Black & Purple', 'linear-gradient(135deg,#1b1b20 50%,#6a22e0 50%)'], pan: true, tail: 1 }
].map(c => ({ ...c, glb: c.id + '.bin', wire: 'wire_' + c.id + '.bin', shadow: 'shadow_' + c.id + '.png' }));
let car = null, drive = null;

/* ---------- 차체 색상 ---------- */
// [id, 이름, 버튼 색, 금속감, 거칠기, 도장 색(버튼과 다를 때)]. 공식 도료 코드가 아니라 각 브랜드에서 익숙한 색감에 맞춘 값
const PAINTS = [
  ['original', 'Original Blue', '#1677e6'],
  ['navy', 'Midnight Navy', '#0f2a6b', .6, .3, '#0f2b74'],
  ['red', 'Racing Red', '#c4060c', .12, .36],
  ['wine', 'Deep Burgundy', '#650a1e', .55, .3, '#6c081b'],
  ['orange', 'Papaya Orange', '#f77a00', .1, .36, '#ff8a00'],
  ['yellow', 'Bright Yellow', '#f8c800', .0, .4, '#ffd800'],
  ['lime', 'Vivid Green', '#4fae0c', .4, .32],
  ['green', 'British Racing Green', '#0a4a2c', .55, .3, '#08542f'],
  ['gold', 'Champagne Gold', '#a98a62', .8, .3],
  ['white', 'Pearl White', '#e4e5e3', .05, .4],
  ['silver', 'Liquid Silver', '#c3c8cd', .85, .26, '#e2e6ea'],
  ['grey', 'Solid Gray', '#64696d', 0, .42, '#565b5f'],
  ['black', 'Piano Black', '#050506', .2, .3]
];
let fadeId = 0;
function setPaint(id, quick) {
  const hex = /^#[0-9a-f]{6}$/i.test(id) ? id : null, p = hex ? ['', 'Custom Color', hex, .4, .32] : PAINTS.find(x => x[0] === id) || PAINTS[0];
  const own = p[0] === 'original', c = new THREE.Color(p[5] || p[2]), me = ++fadeId;
  const jobs = car.paint.map(n => { const m = car.mats[n], o = m.userData.o; return { m, c0: m.color.clone(), m0: m.metalness, r0: m.roughness, c1: own ? o.c : c, m1: own ? o.m : /paint|^p1/.test(n) ? p[3] : Math.max(p[3] * .9, .1), r1: own ? o.r : p[4] }; });
  const dark = new THREE.Color(0x0b0b0d);   // 다른 색을 고르면 원래의 포인트 색은 검정으로 물러난다
  for (const n of car.trim || []) { const m = car.mats[n], o = m.userData.o; jobs.push({ m, c0: m.color.clone(), m0: m.metalness, r0: m.roughness, c1: own ? o.c : dark, m1: o.m, r1: o.r }); }
  const t0 = performance.now(), len = quick || matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 450;
  const step = () => { if (me !== fadeId) return; const k = len ? Math.min(1, (performance.now() - t0) / len) : 1;
    for (const j of jobs) { j.m.color.lerpColors(j.c0, j.c1, k); j.m.metalness = j.m0 + (j.m1 - j.m0) * k; j.m.roughness = j.r0 + (j.r1 - j.r0) * k; }
    still = 0; drive?.dirty(); if (k < 1) requestAnimationFrame(step); };
  step();
  $('name').textContent = own && car.own ? car.own[0] : p[1];
  document.querySelectorAll('#sw button').forEach(b => { const on = !hex && b.dataset.id === p[0]; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
  $('any').parentNode.classList.toggle('sel', !!hex); if (hex) $('pick').value = hex;
  paintId = hex || p[0]; try { localStorage.setItem('car-paint', paintId); } catch (e) {}
}
let paintId = 'original';
function initPaint() {
  for (const p of PAINTS) { const b = document.createElement('button'), d = document.createElement('span'); b.type = 'button'; b.dataset.id = p[0]; b.title = p[1]; b.setAttribute('aria-label', p[1]); d.style.background = p[2]; b.append(d);
    b.onclick = () => { setPaint(p[0]); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }; $('sw').append(b); }
  $('sw').insertAdjacentHTML('beforeend', '<label title="Custom color"><span id="any"></span><input type="color" id="pick" value="#7a3cff" aria-label="Pick a custom color"></label>');
  $('pick').oninput = e => setPaint(e.target.value, true); $('pick').onclick = e => setPaint(e.target.value);
}

/* ---------- 비교 보기: 왼쪽 와이어프레임/솔리드, 오른쪽 컬러 ---------- */
let mode = null, split = .5, fly = null;
const fillMat = new THREE.MeshBasicMaterial({ color: 0x0b0e13, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 4 });
const wireMat = new THREE.LineBasicMaterial({ color: new THREE.Color(.62, .78, 1).multiplyScalar(.85), transparent: true, opacity: .62 });
const solidMat = new THREE.MeshPhysicalMaterial({ color: 0x8d8f92, roughness: .62, metalness: 0, side: THREE.DoubleSide, vertexColors: true });
patch(solidMat, 'std'); movePlain(fillMat); movePlain(wireMat);
// 차의 좌우축(x)에서 자른다. 차 앞에서 볼 때 왼쪽(x가 작은 쪽)이 비교용, 오른쪽이 컬러
const HALF = 1.14, keepColor = new THREE.Plane(new THREE.Vector3(1, 0, 0), 99), keepMode = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
renderer.localClippingEnabled = true;
for (const m of [fillMat, solidMat, wireMat]) m.clippingPlanes = [keepMode];
function dress() {
  for (const t of car.twins) { t.visible = !!mode; if (mode) t.material = mode === 'wire' ? fillMat : solidMat; }
  if (car.lines) car.lines.visible = mode === 'wire';
  const x = (split * 2 - 1) * HALF; keepMode.constant = x; keepColor.constant = mode ? -x : 99; still = 0; drive?.dirty();
}
function setSplit(v) { split = THREE.MathUtils.clamp(v, 0, 1); $('cut').value = split * 100; dress(); }
async function setMode(m) {
  const first = !mode; mode = m; dress();
  document.querySelectorAll('#cmp button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m));
  $('split').hidden = !m; $('hint').style.opacity = 0; if (!m) return;
  $('tl').textContent = m === 'wire' ? 'Wireframe' : 'Solid';
  if (first) { setSplit(.5); // 차 앞면을 정면으로
    const s = new THREE.Spherical().setFromVector3(v.copy(camera.position).sub(controls.target));
    fly = { t: performance.now(), r: s.radius, p: s.phi, a: s.theta, len: matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 900 }; }
  loadWire();
}
async function loadWire() {
  const c = car; if (mode !== 'wire' || c.lines) return;
  const say = t => { if (car === c && mode === 'wire') $('tl').textContent = t; };
  say('Loading wireframe');
  try {
    c.wireLoad ||= fetch(c.wire).then(r => { if (!r.ok) throw new Error(c.wire + ' ' + r.status); return r.arrayBuffer(); }).then(unpack).then(b => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b, ''));
    const g = await c.wireLoad; if (!c.lines) { g.scene.traverse(o => { if (o.isLineSegments) { o.material = wireMat; o.renderOrder = 3; } }); c.lines = g.scene; g.scene.visible = false; c.root.add(g.scene); dress(); }
    say('Wireframe');
  } catch (e) { console.error(e); c.wireLoad = null; say('Wireframe failed to load'); }
}
function flyStep() {
  if (!fly) return; const k = Math.min(1, (performance.now() - fly.t) / fly.len), e = k * k * (3 - 2 * k), L = THREE.MathUtils.lerp;
  camera.position.copy(controls.target).add(v.setFromSpherical(new THREE.Spherical(L(fly.r, 6.6, e), L(fly.p, 1.47, e), L(fly.a, 0, e)))); still = 0; if (k === 1) fly = null;
}
function initCompare() {
  document.querySelectorAll('#cmp button').forEach(b => b.onclick = () => setMode(mode === b.dataset.m ? null : b.dataset.m));
  $('cut').oninput = e => setSplit(e.target.value / 100);
}

/* ---------- 렌더 타깃 ---------- */
const HF = { type: THREE.HalfFloatType };
const rtScene = new THREE.WebGLRenderTarget(4, 4, { ...HF, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
const rtAcc = new THREE.WebGLRenderTarget(4, 4, { ...HF, depthBuffer: false });
const rtRef = new THREE.WebGLRenderTarget(4, 4, { ...HF, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
U.tRef.value = rtRef.texture; U.tRefD.value = rtRef.depthTexture;
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: { t: { value: rtScene.texture }, s: { value: null }, d: { value: null }, r: { value: new THREE.Vector2(1, 1) }, k: { value: 0 }, a: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t,s;uniform highp sampler2D d;uniform vec2 r;uniform float a,k;float lz(vec2 p){float z=texture2D(d,p).r;return 16./(160.-z*159.9);}void main(){vec3 c=min(texture2D(t,u).rgb,vec3(40.));if(k>.5){vec2 q=u*r-.5,f=fract(q),b=(floor(q)+.5)/r;float z0=lz(u),W=0.;vec4 m=vec4(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i&1),float(i>>1));vec2 p=b+o/r;float w=(o.x>.5?f.x:1.-f.x)*(o.y>.5?f.y:1.-f.y)+.002;w/=.01+abs(lz(p)-z0)/z0;m+=texture2D(s,p)*w;W+=w;}m/=W;c=c*(1.-m.a)+m.rgb;}gl_FragColor=vec4(c,a);}' }));
quad.frustumCulled = false; const qScene = new THREE.Scene(); qScene.add(quad); const qCam = new THREE.Camera();
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, HF));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .1, .55, 1.4);
const lens = new ShaderPass({ uniforms: { tDiffuse: { value: null }, s: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;
  float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  void main(){vec3 c=texture2D(tDiffuse,u).rgb;vec2 d=u-.5;c*=1.-smoothstep(.12,.95,dot(d,d)*1.9)*.65;
  c+=(h(gl_FragCoord.xy)-.5)*(.0012+.03*c);gl_FragColor=vec4(max(c,0.),1.);}` });
composer.addPass(new TexturePass(rtAcc.texture)); composer.addPass(bloom); composer.addPass(lens); composer.addPass(new OutputPass());

let W = 1, H = 1, quality = 1;
function resize() {
  const cw = innerWidth, ch = innerHeight; if (!cw || !ch) return;
  let pr = Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2) * quality; pr = Math.min(pr, Math.sqrt((coarse ? 1.6e6 : 4e6) / (cw * ch)));
  renderer.setPixelRatio(pr); renderer.setSize(cw, ch, false); composer.setPixelRatio(pr); composer.setSize(cw, ch);
  W = Math.floor(cw * pr); H = Math.floor(ch * pr);
  U.uViewSize.value.set(W, H);
  rtScene.setSize(W, H); rtAcc.setSize(W, H); const rs = coarse ? .6 : .8; rtRef.setSize(Math.ceil(W * rs), Math.ceil(H * rs)); U.uRefSize.value.set(rtRef.width, rtRef.height);
  drive?.size(W, H);
  camera.aspect = cw / ch; camera.fov = cw / ch > 1.35 ? 30 : Math.min(62, 2 * Math.atan(Math.tan(15 * Math.PI / 180) * 1.35 / (cw / ch)) * 180 / Math.PI);
  camera.updateProjectionMatrix(); still = 0;
}

/* ---------- 그리기 ---------- */
let still = 0, floor, lights, ready = false, tick = 0, seen = new THREE.Matrix4();
/* ---------- 배경 ---------- */
const PLACES = [{ id: 'garage', name: 'Neon Garage', far: 11, exposure: EXPOSURE }, { id: 'plaza', name: 'Concrete Plaza', far: 8.3, exposure: .8 }];
let place = null;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;   // 해와 차가 움직이지 않으므로 바뀔 때만 다시 그린다
const sun = new THREE.DirectionalLight(new THREE.Color(1, .93, .815), 13); sun.position.copy(SUN_DIR).multiplyScalar(7); sun.castShadow = true; sun.visible = false; scene.add(sun);
sun.shadow.mapSize.setScalar(coarse ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: .5, far: 14 }); sun.shadow.bias = -.0007; sun.shadow.normalBias = .008; sun.shadow.radius = 2.5;
let pmrem = null;
const envOf = build => { const e = new THREE.Scene(); e.add(...build); pmrem ||= new THREE.PMREMGenerator(renderer); return pmrem.fromScene(e, 0, .1, 160, { size: coarse ? 512 : 1024, position: new THREE.Vector3(0, .8, 0) }).texture; };
function loadPlace(p) {
  return p.load ||= (async () => {
    if (p.id === 'garage') { p.env = envOf([buildRoom(roomMat(0)), buildLights(), buildNeon()]); p.group = buildRoom(roomMat(1)); p.group.add(buildNeon()); }
    else {
      const n = ['wall_c', 'wall_n', 'ground_c', 'ground_n']; let k = 0;
      const t = await Promise.all(n.map(async x => { const q = await tex(`pz_${x}.jpg`, 1); if (x.endsWith('c')) q.colorSpace = THREE.SRGBColorSpace; progress(++k / 4 * .6, 'Downloading the scene'); return q; }));
      progress(.7, 'Setting up sky and sunlight'); await paint();
      const make = makePlaza({ U, REFL: roomFS.slice(roomFS.indexOf('float hash('), roomFS.indexOf('void main(')), tex: Object.fromEntries(n.map((x, i) => [x, t[i]])), neonGeo, neonMat });
      const e = make(0, 0); e.userData.uni.uCar.value = 0; p.env = envOf([e]); e.userData.uni.uCar.value = 1; p.group = make(1, 1);
    }
    p.floor = p.group.getObjectByName('floor'); p.group.visible = false; scene.add(p.group);
  })().catch(e => { p.load = null; throw e; });
}
function enter(p) {
  if (place) place.group.visible = false;
  place = p; p.group.visible = true; floor = p.floor; scene.environment = p.env; sun.visible = p.id !== 'garage'; U.uDay.value = sun.visible ? 1 : 0;
  renderer.toneMappingExposure = p.exposure; controls.maxDistance = p.far; renderer.shadowMap.needsUpdate = true; still = 0; drive?.setPlace(U.uDay.value, SUN_DIR);
}
const compileCar = async c => { renderer.setRenderTarget(rtScene); const j = renderer.compileAsync(c.root, camera, scene); renderer.setRenderTarget(null); await j; };
let placeWant = null;
const markPlace = id => document.querySelectorAll('#places button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));
async function showPlace(id) {
  const p = PLACES.find(x => x.id === id) || PLACES[0]; if (p === place || placeWant) return; placeWant = p; markPlace(p.id);
  try {
    const key = p.id, fresh = !car.ok.has(key);
    if (fresh) { $('bar').parentNode.hidden = false; $('msg').textContent = p.name; progress(0, 'Getting ready'); $('load').classList.add('on'); await paint(); }
    await loadPlace(p);
    if (fresh) { progress(.88, 'Lighting the car'); await paint(); }
    enter(p); await compileCar(car); camera.clearViewOffset(); controls.update(); draw(); car.ok.add(key);
    if (fresh) { progress(1, 'Done'); await paint(); }
    $('load').classList.remove('on'); try { localStorage.setItem('car-place', p.id); } catch (e) {}
  } catch (e) { console.error(e); markPlace(place.id); fail(p.name + ' failed to load. Please try again'); setTimeout(() => $('load').classList.remove('on'), 3000); }
  placeWant = null;
}
function initPlaces() { for (const p of PLACES) { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = p.id; b.innerHTML = `<img src="bg_${p.id}.jpg" alt=""><span>${p.name}</span>`; b.onclick = () => showPlace(p.id); $('places').append(b); } }
const mCam = new THREE.PerspectiveCamera(), v = new THREE.Vector3(), tgt = new THREE.Vector3();
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
function draw(dt = 0) {
  const act = drive.active; if (act) { still = 0; tick++; }
  still++;
  if (still > 1) camera.setViewOffset(W, H, halton(still, 2) - .5, halton(still, 3) - .5, W, H); else camera.clearViewOffset();
  camera.updateMatrixWorld(); U.uFrame.value = act ? tick % 64 : still % 64; drive.step(dt); const moved = !seen.equals(camera.matrixWorld); seen.copy(camera.matrixWorld); U.uEye.value.copy(camera.position);
  // 바닥 아래에서 올려다본 거울상
  mCam.position.copy(camera.position); mCam.position.y *= -1;
  camera.getWorldDirection(v); tgt.copy(mCam.position).add(v.setY(-v.y)); mCam.up.set(0, 1, 0); 
  mCam.lookAt(tgt); mCam.updateMatrixWorld(); mCam.projectionMatrix.copy(camera.projectionMatrix); mCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  U.uRefVP.value.multiplyMatrices(mCam.projectionMatrix, mCam.matrixWorldInverse); U.uRefInv.value.copy(U.uRefVP.value).invert();
  const inside = place.id === 'garage'; floor.visible = false; lights.visible = inside; U.tRef.value = U.tRefD.value = null; U.uFrameMode.value = 0;
  renderer.setRenderTarget(rtRef); renderer.clear(); renderer.render(scene, mCam);
  if (!inside && sun.shadow.map) { const q = place.group.userData.uni; q.tSM.value = sun.shadow.map.texture; q.uSM.value.copy(sun.shadow.matrix); }
  floor.visible = true; lights.visible = false; drive.show(false); U.tRef.value = rtRef.texture; U.tRefD.value = rtRef.depthTexture; U.uFrameMode.value = isSingleMode ? 1 : 0;
  renderer.setRenderTarget(rtScene); renderer.clear(); renderer.render(scene, camera);
  drive.show(true); const q = quad.material.uniforms; q.k.value = drive.renderSmoke(rtScene.depthTexture) ? 1 : 0; q.s.value = drive.rtS.texture; q.d.value = rtScene.depthTexture; q.r.value.set(drive.rtS.width, drive.rtS.height); q.a.value = act ? (moved || tick < 3 ? 1 : .6) : 1 / still; renderer.autoClear = false;
  renderer.setRenderTarget(rtAcc); renderer.render(qScene, qCam); renderer.autoClear = true;
  composer.render();
}
let last = 0, slow = 0, n = 0, lastPostedDist = -1;
controls.addEventListener('change', () => {
  still = 0;
  if (isSingleMode) {
    const d = camera.position.distanceTo(controls.target);
    document.body.classList.toggle('zoomed', d < 5.6);
    if (window.parent !== window && Math.abs(d - lastPostedDist) > 0.05) {
      lastPostedDist = d;
      window.parent.postMessage({ type: 'uxb-car-zoom', dist: d }, '*');
    }
  }
});
controls.addEventListener('start', () => { fly = null; $('hint').style.opacity = 0; });
function loop(t) {
  requestAnimationFrame(loop); if (!ready || window.viewerPaused) return;
  camera.clearViewOffset(); flyStep(); controls.update();
  const act = drive.active; if (still >= STILL_FRAMES && !act) { last = 0; tick = 0; return; }
  const dt = last ? Math.min(.05, (t - last) / 1000) : .016;
  // 느린 기기에서는 해상도를 단계적으로 낮춘다
  if (last && !document.hidden) { const d = t - last; slow += d; if (++n === 30) { if (slow / n > 45 && quality > .5) { quality *= .8; resize(); } slow = n = 0; } }
  last = t; draw(dt);
}
addEventListener('resize', resize);
addEventListener('keydown', e => {
  const a = { ArrowLeft: [-.09, 0], ArrowRight: [.09, 0], ArrowUp: [0, -.05], ArrowDown: [0, .05] }[e.key]; if (!a || e.target.tagName === 'INPUT') return; e.preventDefault();
  const s = new THREE.Spherical().setFromVector3(v.copy(camera.position).sub(controls.target)); s.theta += a[0]; s.phi = THREE.MathUtils.clamp(s.phi + a[1], controls.minPolarAngle, controls.maxPolarAngle);
  camera.position.copy(controls.target).add(v.setFromSpherical(s)); still = 0;
});
renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; fail('Graphics memory ran out. Please reload the page'); });

/* ---------- 불러오기 ---------- */
function unpack(buf) {   // 보호 처리된 모델 파일을 푼다
  const len = buf.byteLength, seed = len * 31 + 7 >>> 0, a = new Uint32Array(buf, 0, len >> 2);
  const key = i => { let k = Math.imul(i, 2654435761) + seed >>> 0; k ^= k >>> 15; k = Math.imul(k, 2246822519); return k ^ k >>> 13; };
  for (let i = 0; i < a.length; i++) a[i] ^= key(i);
  if (len & 3) { const t = new Uint8Array(buf, a.length * 4), k = key(a.length); for (let i = 0; i < t.length; i++) t[i] ^= k >>> i * 8; }
  return buf;
}
async function fetchCar(c) {
  const r = await fetch(c.glb); if (!r.ok) throw new Error(c.glb + ' ' + r.status);
  const rd = r.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (c === wanted) progress(Math.min(1, got / c.size) * .7, `Downloading ${(got / 1048576).toFixed(1)} / ${(c.size / 1048576).toFixed(1)}MB`); }
  return unpack(await new Blob(parts).arrayBuffer());
}
let wanted = null;
function loadCar(c) {   // 차마다 한 번만 불러온다
  return c.load ||= (async () => {
    const [sha, buf] = await Promise.all([tex(c.shadow), fetchCar(c), MeshoptDecoder.ready]);
    sha.flipY = false; sha.generateMipmaps = false; sha.minFilter = THREE.LinearFilter; sha.needsUpdate = true;
    if (c === wanted) { progress(.75, 'Unpacking the model'); await paint(); }
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buf, '');
    if (c === wanted) { progress(.82, 'Applying materials'); await paint(); }
    const mats = {}, meshes = [], root = gltf.scene, names = new Set(); root.traverse(o => o.isMesh && names.add(o.material.name));
    const maps = {};   // 텍스처가 있는 재질만 미리 불러온다
    const T = async (u, srgb) => { const t = await tex(u, 1); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
    await Promise.all([...names].filter(n => TUNE[n]?.pic).map(async n => { const t = await tex(TUNE[n].pic); if (TUNE[n].gltfUV) t.flipY = false; t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; maps[n] = { map: t }; }));
    await Promise.all([...names].filter(n => TUNE[n]?.maps).map(async n => { const k = TUNE[n].maps, a = k === 'glass';
      const [b, nm, mr, em, mk] = await Promise.all([T(`ux_${k}_b.${a ? 'png' : 'jpg'}`, 1), T(`ux_${k}_n.jpg`), T(`ux_${k}_m.jpg`), a && T('ux_glass_e.jpg', 1), TUNE[n].mask && T(TUNE[n].mask)]);
      maps[n] = { map: b, normalMap: nm, roughnessMap: mr, metalnessMap: mr, ...(em ? { emissiveMap: em } : {}) }; if (mk) maps[n].mask = mk; }));
    root.traverse(o => {
      if (!o.isMesh) return; const s = o.material;
      if (!mats[s.name]) { const { k = 'std', maps: _, mask, pic, gltfUV, ...p } = TUNE[s.name] || {}, { mask: mk, ...mp } = maps[s.name] || {}; Object.assign(p, mp); for (const q of ['color', 'emissive']) if (p[q] !== undefined) p[q] = new THREE.Color(p[q]); mats[s.name] = phys(s, p); if (mk) mats[s.name].userData.mask = mk; mats[s.name].clippingPlanes = [keepColor]; if (/tinted|^glass$|p1_a01[18]/.test(s.name)) mats[s.name].depthWrite = true; patch(mats[s.name], k); }
      o.material = mats[s.name]; meshes.push(o); o.castShadow = !o.material.transparent || /tinted|^glass$|p1_a01[18]/.test(s.name); o.receiveShadow = true; if (o.material.transparent) o.renderOrder = /tinted|^glass$|p1_a01[18]/.test(s.name) ? 1 : s.name === 'dc_print' ? 3 : 2;
    });
    for (const n of [...c.paint, ...(c.trim || [])]) { const m = mats[n]; m.userData.o = { c: m.color.clone(), m: m.metalness, r: m.roughness }; }
    // 원본에 없는 차 밑판: 물에 비칠 때 차 안쪽이 들여다보이지 않게 막는다
    const pan = new THREE.MeshBasicMaterial({ color: 0x010101, side: THREE.DoubleSide });
    if (c.pan) root.add(plane(1.2, 3.9, [0, .15, -.1], [-Math.PI / 2, 0, 0], pan), plane(1.8, 1.8, [0, .152, -.03], [-Math.PI / 2, 0, 0], pan));
    c.twins = meshes.filter(o => o.material.name !== 'dc_print').map(o => { const t = new THREE.Mesh(o.geometry, solidMat); t.visible = false; o.add(t); return t; });
    root.visible = false; scene.add(root);
    if (c === wanted) { progress(.9, 'Preparing lights and reflections'); await paint(); }
    await compileCar({ root });
    Object.assign(c, { sha, mats, root, ready: true, ok: new Set() });
  })().catch(e => { c.load = null; throw e; });
}
async function showCar(id) {
  const c = CARS.find(x => x.id === id) || CARS[0]; wanted = c;
  document.querySelectorAll('#cars button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === c.id)); document.querySelector(`#cars [data-id=${c.id}]`)?.scrollIntoView({ block: 'nearest', inline: 'center' });
  const fresh = !c.ok?.has(place.id);
  if (fresh) { $('bar').parentNode.hidden = false; $('msg').textContent = c.brand + ' ' + c.name; progress(c.ready ? .9 : 0, 'Getting ready'); $('load').classList.add('on'); await paint(); }
  await loadCar(c); if (wanted !== c) return;
  if (fresh) { progress(.97, 'Bringing it on screen'); await paint(); if (wanted !== c) return; }
  if (car) car.root.visible = false;
  car = c; drive.setCar(c); c.root.visible = true; renderer.shadowMap.needsUpdate = true; U.tSha.value = c.sha; U.uTail.value = c.tail; const o = c.own || [PAINTS[0][1], PAINTS[0][2]], b0 = $('sw').firstChild; b0.title = o[0]; b0.setAttribute('aria-label', o[0]); b0.firstChild.style.background = o[1]; dress(); setPaint(paintId, true);
  if (fresh) { camera.clearViewOffset(); draw(); c.ok.add(place.id); progress(1, 'Done'); await paint(); if (wanted !== c) return; }
  $('load').classList.remove('on');
  if (mode) { $('tl').textContent = mode === 'wire' ? 'Wireframe' : 'Solid'; loadWire(); }
  try { localStorage.setItem('car-id', c.id); } catch (e) {}
}
function initCars() {
  for (const c of CARS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = c.id; b.innerHTML = `<small lang="en">${c.brand}</small><b lang="en">${c.name}</b>`; b.setAttribute('aria-pressed', 'false');
    b.onclick = () => showCar(c.id).catch(e => { console.error(e); if (wanted !== c) return; fail(c.brand + ' ' + c.name + ' failed to load. Please try again'); setTimeout(() => { if (wanted !== c) $('load').classList.remove('on'); }, 3000); if (car) { wanted = car; document.querySelectorAll('#cars button').forEach(x => x.setAttribute('aria-pressed', x.dataset.id === car.id)); } }); $('cars').append(b); }
}
try {
  const [con, pud] = await Promise.all([tex('concrete.jpg', 1), tex('puddle.jpg', 1)]);
  const blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blank.needsUpdate = true;
  U.tCon.value = con; U.tPud.value = pud; U.tSha.value = blank; U.tNeon.value = neonGlow();
  const smk = await tex('smoke.png'); drive = createDrive({ renderer, scene, camera, U, coarse, reduced: matchMedia('(prefers-reduced-motion:reduce)').matches, onState: () => { still = 0; $('hint').textContent = 'Hold the pedal or Space to rev'; $('hint').style.opacity = drive.running ? 1 : 0; setTimeout(() => $('hint').style.opacity = 0, 4500); } }); drive.init(smk);
  lights = buildLights(); lights.visible = false; scene.add(lights); initPlaces();
  const single = new URLSearchParams(location.search).has('single');
  let start; if (!single) { try { start = localStorage.getItem('car-place'); } catch (e) {} }
  const p0 = PLACES.find(x => x.id === start) || PLACES[0]; await loadPlace(PLACES[0]); if (!single && p0 !== PLACES[0]) await loadPlace(p0).catch(() => {}); 
  enter(p0.group ? p0 : PLACES[0]); markPlace(place.id);
  resize(); initCars(); initPaint(); initCompare();
  let first; try { paintId = localStorage.getItem('car-paint') || paintId; if (!single) first = localStorage.getItem('car-id'); } catch (e) {}
  await showCar(single ? CARS[0].id : first);
  $('paint').classList.add('on'); document.body.classList.add('run');
  controls.update(); ready = true; $('hint').style.opacity = 1; setTimeout(() => $('hint').style.opacity = 0, 6000);
  { renderer.setRenderTarget(rtScene); const j = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); j.catch(() => {}); }   // 시동을 걸 때 끊기지 않게 미리 준비
  window.viewer = { drive, camera, controls, draw, U, scene, renderer, setPaint, setMode, setSplit, showCar, showPlace, get place() { return place; }, get car() { return car; }, land: () => { while (fly) flyStep(); }, reset: () => { still = 0; } };
} catch (e) { console.error(e); fail('The car failed to load. Please reload the page'); }
requestAnimationFrame(loop);
