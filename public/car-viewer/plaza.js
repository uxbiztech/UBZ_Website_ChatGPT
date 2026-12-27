// 콘크리트 광장: 벽 30개와 바닥으로 이루어진 야외 공간
import * as THREE from 'three';
// 벽마다 [최소 모서리, 최대 모서리] (m)
export const WALLS = [[[-45.0,-0.0,-10.2],[25.0,5.0,-9.8]],
  [[-11.412,0.0,-15.0],[-11.012,3.0,15.0]],
  [[8.0,0.0,3.14],[25.0,3.0,3.54]],
  [[8.0,0.0,3.54],[8.4,3.0,18.54]],
  [[-19.744,0.0,-24.6],[-19.344,3.0,-17.6]],
  [[-0.32,0.0,-24.6],[0.08,3.0,-14.6]],
  [[19.566,0.0,-24.6],[19.966,3.0,-17.6]],
  [[-19.744,0.0,17.6],[-19.344,3.0,24.6]],
  [[15.0,0.0,15.0],[15.4,3.0,25.0]],
  [[-45.0,-0.0,-25.0],[25.0,5.0,-24.6]],
  [[-55.0,-0.0,24.6],[15.0,5.0,25.0]],
  [[-36.385,0.0,-9.8],[-35.985,3.5,20.2]],
  [[24.6,-0.0,3.5],[25.0,5.0,39.6]],
  [[24.6,-0.0,-40.0],[25.0,5.0,-10.0]],
  [[-45.0,0.0,-24.6],[-44.6,3.0,-14.6]],
  [[-44.579,0.0,29.6],[-44.179,3.0,39.6]],
  [[19.566,0.0,32.6],[19.966,3.0,39.6]],
  [[-0.32,0.0,29.6],[0.08,3.0,39.6]],
  [[-19.744,0.0,32.6],[-19.344,3.0,39.6]],
  [[-10.362,0.0,25.0],[-9.962,3.0,32.0]],
  [[-32.04,0.0,25.0],[-31.64,3.0,32.0]],
  [[-54.6,0.0,6.254],[-44.6,3.0,6.654]],
  [[-55.0,-0.0,-40.0],[25.0,5.0,-39.6]],
  [[-55.0,-0.0,39.6],[25.0,5.0,40.0]],
  [[-55.0,-0.0,-40.0],[-54.6,5.0,40.0]],
  [[-33.312,0.0,-39.6],[-32.912,3.0,-29.6]],
  [[-11.412,0.0,-32.0],[-11.012,3.0,-25.0]],
  [[9.453,0.0,-39.6],[9.853,3.0,-29.6]],
  [[-54.6,0.0,-30.144],[-47.6,3.0,-29.744]],
  [[-48.0,0.0,-35.144],[-47.6,3.0,-30.144]]];
export const SUN_DIR = new THREE.Vector3(-.55, .62, .55).normalize();
const SUN = [13, 12.1, 10.6];                 // 햇빛 세기(색 포함)
const WATER = .66;                            // 물 양 0~1
const N = WALLS.length;

const SKY = `
float sh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float sn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(sh(i),sh(i+vec2(1,0)),f.x),mix(sh(i+vec2(0,1)),sh(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*sn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }
vec3 sky(vec3 d, vec3 sun, float disc){
  float y=max(d.y,0.), m=max(dot(d,sun),0.);
  vec3 c=mix(vec3(.05,.19,.70),vec3(.50,.74,1.12),pow(1.-y,4.2));
  c+=vec3(1.,.86,.62)*(pow(m,6.)*.16+pow(m,90.)*.5+pow(m,900.)*2.);
  vec2 p=d.xz/(y+.16)*.95; float n=fb(p+vec2(1.7,.4)), k=smoothstep(.54,.80,n)*smoothstep(.02,.22,y);
  float lit=clamp((n-fb(p+sun.xz*.22+vec2(1.7,.4)))*2.6+.72,.35,1.15);
  c=mix(c,vec3(1.75,1.72,1.68)*lit,k*.88);
  return c+vec3(1.,.93,.8)*60.*disc*smoothstep(.99988,.99995,m)*(1.-k*.8);
}`;
const VS = `varying vec3 vP,vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = (floor, REFL) => `
precision highp float;
#include <packing>
varying vec3 vP,vN; uniform sampler2D tNeon; uniform vec4 uSign[4]; uniform float uSize[4]; uniform sampler2D tC,tN,tPud,tCon,tSha,tRef,tSM; uniform highp sampler2D tRefD;
uniform mat4 uRefVP,uRefInv,uSM; uniform vec3 uEye,uSun; uniform vec2 uRefSize; uniform float uFrame,uMirror,uCar;
uniform vec3 uLo[${N}],uHi[${N}];
${REFL}
const vec3 SUN=vec3(${SUN.join('.,').replace(/(\.\d+)\./g, '$1')});
float wallShade(vec3 p, vec3 d){   // 벽이 만드는 그림자
  vec3 i=1./d; for(int k=0;k<${N};k++){ vec3 a=(uLo[k]-p)*i,b=(uHi[k]-p)*i,l=min(a,b),h=max(a,b); float t0=max(max(l.x,l.y),l.z),t1=min(min(h.x,h.y),h.z); if(t1>max(t0,.03)) return 0.; } return 1.;
}
float carShade(vec3 p, float r){   // 차 그림자. 차에서 멀수록 가장자리가 부드러워진다
  vec4 c=uSM*vec4(p,1.); vec3 s=c.xyz/c.w; if(uCar<.5||min(s.x,s.y)<.01||max(s.x,s.y)>.99||s.z>1.) return 1.;
  float z=s.z-.0012, zb=0., n=0.; for(int i=0;i<10;i++){ float f=(float(i)+.5)/10.,a=r*6.28+float(i)*2.4; float q=unpackRGBAToDepth(texture2D(tSM,s.xy+vec2(cos(a),sin(a))*sqrt(f)*.012)); if(q<z){zb+=q;n+=1.;} }
  if(n<.5) return 1.; float w=clamp((z-zb/n)*13.5*.012/6.8,.0004,.02), o=0.;
  for(int i=0;i<16;i++){ float f=(float(i)+.5)/16.,a=r*6.28+float(i)*2.4; o+=step(z,unpackRGBAToDepth(texture2D(tSM,s.xy+vec2(cos(a),sin(a))*sqrt(f)*w))); } return o/16.;
}
void main(){
  float r1=hash(gl_FragCoord.xy+uFrame*11.3), r2=hash(gl_FragCoord.yx+uFrame*5.1);
  vec3 Nn=normalize(vN), S=normalize(uSun+(vec3(r1,r2,fract(r1+r2*7.))-.5)*.022);
  ${floor ? `
  vec2 q=vec2(vP.x,-vP.z); vec3 nr=texture2D(tN,q/13.333).rgb, al=texture2D(tC,q/13.333).rgb, dt=texture2D(tCon,vP.xz/2.9).rgb;
  al*=mix(.72,1.3,smoothstep(.2,.8,dt.b))*1.25;
  float pn=texture2D(tPud,vP.xz/11.+vec2(.13,.41)).r*.8+texture2D(tPud,vP.xz/4.3).r*.2, level=mix(.72,.36,${WATER.toFixed(2)}), mc=(dt.b-.5)*.1;
  float pud=smoothstep(level-.012,level+.03,pn+mc*.6), damp=smoothstep(level-.13,level,pn+mc);
  vec3 V=uEye-vP; float dist=length(V); V/=dist; float fade=1./(1.+dist*.12);
  vec2 g=(nr.rg-.5)*.9+(dt.rg-.503)*.8; g.y=-g.y;
  vec2 sl=g*mix(mix(.55,.12,damp),.003,pud)*fade; vec3 n=normalize(vec3(sl.x*1.6,1.,sl.y*1.6));
  float ao=1.; for(int k=0;k<${N};k++){ vec2 e=max(max(uLo[k].xz-vP.xz,vP.xz-uHi[k].xz),0.); ao*=1.-.42*exp(-length(e)*.85); }
  vec2 u=vP.xz/8.+.5, ed=smoothstep(vec2(.5),vec2(.44),abs(u-.5)); ao*=mix(1.,texture2D(tSha,u).g,ed.x*ed.y*uCar);
  float sun=max(dot(n,S),0.)*(Nn.y>.5?wallShade(vP+vec3(0.,.002,0.),S)*carShade(vP,r1):0.);
  vec3 E=SUN*sun+vec3(1.35,1.75,2.35)*ao;
  vec3 col=al*mix(1.,.3,max(damp*.85,pud))*E/3.14159;
  if(uMirror>.5){ float F=.03+.97*pow(1.-clamp(V.y,0.,1.),5.); F*=mix(mix(.16,.7,damp),1.,pud);
    col=mix(col,refl(vP,vec3(sl.x,0.,sl.y),mix(mix(.4,.16,damp),.006,pud)),F); }
  ` : `
  vec3 a=abs(Nn); vec2 q=a.y>.5?vP.xz:(a.x>.5?vec2(vP.z*-sign(Nn.x),vP.y):vec2(vP.x*sign(Nn.z),vP.y));
  vec3 nr=texture2D(tN,q/5.).rgb, al=texture2D(tC,q/5.).rgb*mix(.86,1.12,texture2D(tCon,q/7.3).b);
  vec3 T=a.y>.5?vec3(1.,0.,0.):(a.x>.5?vec3(0.,0.,-sign(Nn.x)):vec3(sign(Nn.z),0.,0.)), B=a.y>.5?vec3(0.,0.,1.):vec3(0.,1.,0.);
  vec3 n=normalize(Nn+(T*(nr.r-.5)+B*(nr.g-.5))*1.1);
  float streak=texture2D(tPud,vec2(q.x/3.1,.3)).r; al*=1.-.28*smoothstep(1.6,0.,uHi[0].y*0.+abs(5.-vP.y))*smoothstep(.35,.7,streak);
  al*=mix(.62,1.,smoothstep(0.,.35,vP.y));
  float sun=max(dot(n,S),0.)*step(.0,dot(Nn,uSun))*wallShade(vP+Nn*.004,S);
  float up=.5+.5*n.y, ao=mix(.5,1.,smoothstep(0.,2.4,vP.y));
  vec3 E=SUN*sun+vec3(1.35,1.75,2.35)*up*ao+vec3(1.,.93,.84)*.95*(1.-up)*mix(1.15,.8,smoothstep(0.,4.,vP.y));
  vec3 col=al*1.35*E/3.14159;
  for(int k=0;k<4;k++){ vec3 d=vP-uSign[k].xyz, sn=vec3(sin(uSign[k].w),0.,cos(uSign[k].w)); if(dot(sn,Nn)>.9&&abs(dot(d,sn))<.4){ vec2 u=vec2(d.x*sn.z-d.z*sn.x,d.y)/uSize[k]/vec2(14.,6.5)+.5; float e=texture2D(tNeon,u).r; col+=(al*1.6+.03)*vec3(.12,1.5,6.)*e*e*1.1; } }
  `}
  gl_FragColor=vec4(col,1.);
}`;

export function makePlaza({ U, REFL, tex, neonGeo, neonMat }) {
  // 로고 위치: 차를 둘러싼 네 벽 [x, y, z, 회전, 크기]
  const SIGNS = [[0, 2.2, -9.7, 0, .95], [-10.91, 2.0, 0, Math.PI / 2, 1], [7.9, 2.0, 7.2, -Math.PI / 2, 1], [-1.5, 3.4, 24.5, Math.PI, 1.9]];
  const uni = { uSign: { value: SIGNS.map(q => new THREE.Vector4(q[0], q[1], q[2], q[3])) }, uSize: { value: SIGNS.map(q => q[4]) }, uLo: { value: WALLS.map(w => new THREE.Vector3(...w[0])) }, uHi: { value: WALLS.map(w => new THREE.Vector3(...w[1])) }, uSun: { value: SUN_DIR }, tSM: { value: null }, uSM: { value: new THREE.Matrix4() }, uCar: { value: 1 } };
  const geo = WALLS.map(([a, b]) => { const g = new THREE.BoxGeometry(b[0] - a[0], b[1] - a[1], b[2] - a[2]); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g; });
  const sign = neonMat.clone(); sign.color.setRGB(.01, .3, .62);   // 햇빛 받는 밝은 벽에서도 읽히도록 더 진한 파랑
  return (mirror, disc) => {
    const g = new THREE.Group(), mat = (f, k) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS(f, REFL), uniforms: { ...U, ...uni, uMirror: { value: mirror }, tC: { value: tex[k + '_c'] }, tN: { value: tex[k + '_n'] } } });
    const wm = mat(false, 'wall'); for (const q of geo) g.add(new THREE.Mesh(q, wm));
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2).translate(-15, 0, 0), mat(true, 'ground')); ground.name = 'floor'; g.add(ground);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(110, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uSun: uni.uSun, d: { value: disc } },
      vertexShader: 'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying vec3 vP;uniform vec3 uSun;uniform float d;' + SKY + 'void main(){gl_FragColor=vec4(sky(normalize(vP-cameraPosition),uSun,d),1.);}' }));
    sky.frustumCulled = false; sky.renderOrder = -1; g.add(sky);
    for (const [x, y, z, r, s] of SIGNS) { const o = new THREE.Mesh(neonGeo, sign); o.position.set(x, y, z); o.rotation.y = r; o.scale.setScalar(s); g.add(o); }
    g.userData.uni = uni; return g;
  };
}
