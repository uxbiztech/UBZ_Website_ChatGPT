// Faithful WebGL2 + 2D Fallback port of the original UXBIZTECH ocean, data-wave, and wordmark particle engine.

export interface OceanEngineCallbacks {
  getTargetProgress: () => number;
  isActive: () => boolean;
  onFrame: (journey: number, playTime: number, mx: number, my: number) => void;
  onReady: () => void;
}

export interface OceanEngineElements {
  oceanCanvas: HTMLCanvasElement;
  coverCanvas: HTMLCanvasElement;
  finalWordImg: HTMLImageElement;
}

const common = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec3 camera;
uniform mat3 basis;
uniform vec2 fov;
uniform float journey;
uniform float time, strength;
uniform sampler2D uSky, uSea, uFoam, uDetail, uHeight;
const float tau=6.28318530718;
const float tile=160.;
const float center=.5/128.;
const float span=1.955;
const float heightSky=.56;
const float skyline=.967;
const float elevation=(skyline-.621)*heightSky;
const float azimuth=(.6852-.5)*span;
const vec3 sun=vec3(sin(azimuth)*cos(elevation),sin(elevation),-cos(azimuth)*cos(elevation));
float sat(float v){return clamp(v,0.,1.);}
float sq(float v){return v*v;}
float fifth(float v){float s=v*v;return s*s*v;}
vec4 projectPoint(vec3 world) {
  vec3 p=(world-camera)*basis;
  return vec4(p.xy/fov,1.000041*p.z-.09,p.z);
}
vec3 environment(vec3 dir, float lod) {
  float az=atan(dir.x,-dir.z);
  float el=asin(clamp(dir.y,0.,1.));
  vec2 uv=vec2(.5+az/span,skyline-el/heightSky);
  vec3 c=textureLod(uSky, vec2(uv.x,max(uv.y,0.)),lod).rgb;
  vec3 upper=mix(vec3(.48,.63,.75),vec3(.095,.26,.45),smoothstep(0.,1.,dir.y));
  float outer=max(smoothstep(.84,1.5,abs(az)),smoothstep(.39,.87,el));
  c=mix(c,upper,outer);
  return c*c;
}
vec3 grade(vec3 c) {
  c=max(c,0.);
  vec3 peak=max(c-.74,0.);
  c=min(c,vec3(.74))+.26*peak/(peak+.26);
  return clamp(sqrt(c)*1.043-.015,0.,1.);
}
vec4 seaAt(vec2 p){return textureLod(uSea,p/160.+center,0.);}

vec3 night(vec2 ndc){
  float p=journey;
  float phase=smoothstep(.50,.95,p);
  vec2 q=ndc*vec2(fov.x/fov.y,1.);
  float dist=length(q*vec2(.76,1.24));
  vec3 oceanic=mix(vec3(.005,.021,.049),vec3(.008,.078,.145),.55+.44*ndc.y);
  float caustics=dot(vec2(.15,.23),vec2(
    sin(4.36*q.x+.58*time-ndc.y*2.12),
    sin(-3.25*q.x+.23*time+ndc.y*1.26)));
  float flare=exp(-3.0*length(vec2(q.x-.5-.32*ndc.y,ndc.y-1.38)));
  float ray=(q.x-.96)/max(.7,1.94-q.y);
  float beams=textureLod(uFoam,vec2(ray*.51+.13,.21+time*.009),4.).g;
  float cap=exp(-sq((q.y+.25+.23*sin(2.15*q.x+.32*time))/.39));
  oceanic+=vec3(.012,.30,.43)*flare*(.48+.95*beams);
  oceanic+=vec3(.0,.032,.059)*cap*(.75+caustics);
  vec3 ink=vec3(.004,.014,.031)+vec3(.005,.061,.11)*exp(-1.64*dist);
  return mix(oceanic,ink,phase)*(1.-smoothstep(.45,2.5,dist)*.51);
}
vec3 cinema(vec3 c,float amount){
  float light=dot(c,vec3(.23,.67,.1));
  vec3 marine=mix(vec3(.006,.026,.066),vec3(.22,.405,.54),smoothstep(.04,.79,light));
  vec3 warm=mix(vec3(.95,.63,.36),vec3(1.,.94,.77),smoothstep(.78,1.,light));
  marine=mix(marine,warm,smoothstep(.73,1.,light));
  c=mix(c*vec3(.78,.88,.99),marine,amount);
  return c;
}
`;

const skyVert = `out vec2 plane;
void main(){
  plane=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(plane,1.,1.);
}
`;

const skyFrag = `in vec2 plane;
out vec4 color;

// Crisp anti-aliased seagull silhouette with true anatomical FULL-WING flapping (shoulder-to-tip sweep + phase lag + body bob)
float seagullMask(vec2 p, float size, float flapPhase, float bank) {
  float cb = cos(bank), sb = sin(bank);
  vec2 q = mat2(cb, -sb, sb, cb) * (p / size);
  if (abs(q.x) > 1.30 || abs(q.y) > 1.15) return 0.0;

  // Strong, continuous full-wingbeat with realistic phase lag between inner arm and outer primary feathers
  float stroke = sin(flapPhase);
  float tipStroke = sin(flapPhase - 0.62);

  // Subtle horizontal wing foreshortening at high upstroke/downstroke angles (makes full flapping look genuinely 3D!)
  float span = 1.0 - 0.22 * abs(stroke);
  float ax = abs(q.x) / span;
  if (ax > 1.08) return 0.0;

  // Newtonian body bob: body lifts slightly on each downward wing push
  float bodyY = -0.075 * stroke;

  // Full-wing sweep right from the shoulder (ax = 0 -> 1):
  // Inner arm (shoulder to elbow) hinges boldly up & down; outer wing extends with graceful aerodynamic whip-lag
  float innerArm = ax * (0.48 * stroke + 0.08);
  float elbowBend = sin(clamp(ax / 0.62, 0.0, 1.0) * 3.14159) * (0.14 + 0.16 * stroke);
  float outerWhip = smoothstep(0.28, 1.0, ax) * (0.42 * tipStroke - 0.14);
  float wingY = bodyY + innerArm + elbowBend + outerWhip;

  // Tapered wing thickness (solid near shoulder, razor-crisp at wingtip)
  float halfThick = mix(0.105, 0.022, smoothstep(0.0, 1.0, ax));
  float wingDist = abs(q.y - wingY) - halfThick;
  float tipMask = 1.0 - smoothstep(0.88, 1.04, ax);

  // Sleek tiny bird torso at center
  float bodyDist = length(vec2(q.x * 1.35, (q.y - bodyY) * 2.7)) - 0.15;
  float d = min(max(wingDist, ax - 1.02), bodyDist);
  float aa = max(fwidth(q.x) * 1.25, 0.045);
  return (1.0 - smoothstep(-aa, aa, d)) * max(tipMask, 1.0 - smoothstep(0.10, 0.22, ax));
}

void main(){
  vec3 ray=normalize(basis*vec3(plane*fov,1.));
  vec3 sky=environment(ray,0.);
  float toward=sat(dot(ray,sun));
  float g=1.-toward;
  sky+=vec3(1.,.85,.60)*(.16*exp(-g*90.)+2.4*exp(-g*16200.));
  sky+=vec3(.025,.035,.042)*exp(-abs(ray.y)*24.);
  vec3 farOcean=mix(vec3(.11,.19,.25),vec3(.53,.49,.393),pow(toward,18.));
  sky=mix(farOcean,sky,smoothstep(-.0019,.0012,ray.y));

  // === HORIZON LIGHTHOUSE & CIRCLING SEAGULLS (anchored physically in 3D horizon ray space) ===
  if (journey < 0.36) {
    float az = atan(ray.x, -ray.z);
    float el = asin(clamp(ray.y, -1., 1.));
    // Positioned cleanly on the right horizon matching the reference composition (~90-91% viewport X)
    float lhAz = 0.525;
    vec2 lp = vec2(az - lhAz, el + 0.0028);
    float px = max(fwidth(lp.x), 0.00045);

    // 1. Craggy rocky islet silhouette rising cleanly from the waterline
    float rockSpread = abs(lp.x);
    float rockProfile = 0.0135 * exp(-sq(lp.x / 0.0155))
                      + 0.0058 * exp(-sq((lp.x - 0.0145) / 0.0095))
                      + 0.0046 * exp(-sq((lp.x + 0.0165) / 0.0090))
                      + 0.0018 * sin(lp.x * 290.0) * exp(-sq(lp.x / 0.022))
                      + 0.0011 * cos(lp.x * 540.0 + 1.2) * exp(-sq(lp.x / 0.020));
    float rockMask = (1.0 - smoothstep(rockProfile - px, rockProfile + px, lp.y))
                   * smoothstep(-0.003, 0.0005, lp.y)
                   * (1.0 - smoothstep(0.032, 0.044, rockSpread));

    // Small companion keeper cottage hugging the left base of the tower
    float houseMask = (1.0 - smoothstep(0.0052 - px, 0.0052 + px, abs(lp.x + 0.0068)))
                    * smoothstep(0.008, 0.010, lp.y)
                    * (1.0 - smoothstep(0.0195 - px, 0.0195 + px, lp.y + max(0.0, abs(lp.x + 0.0068) - 0.001) * 0.45));

    // 2. Classic tapered stone lighthouse tower (exact height & slender silhouette from reference!)
    float towerBase = 0.010;
    float towerTop = 0.0565;
    float tFrac = clamp((lp.y - towerBase) / (towerTop - towerBase), 0.0, 1.0);
    float towerHalfW = mix(0.0054, 0.0034, tFrac);
    float towerMask = (1.0 - smoothstep(towerHalfW - px, towerHalfW + px, abs(lp.x)))
                    * smoothstep(towerBase - px, towerBase + px, lp.y)
                    * (1.0 - smoothstep(towerTop - px, towerTop + px, lp.y));

    // Corbeled gallery walkway deck overhang
    float galleryMask = (1.0 - smoothstep(0.0056 - px, 0.0056 + px, abs(lp.x)))
                      * smoothstep(0.0550 - px, 0.0550 + px, lp.y)
                      * (1.0 - smoothstep(0.0586 - px, 0.0586 + px, lp.y));

    // Fine balcony railing above gallery deck
    float railMask = (1.0 - smoothstep(0.0054 - px, 0.0054 + px, abs(lp.x)))
                   * smoothstep(0.0586 - px, 0.0586 + px, lp.y)
                   * (1.0 - smoothstep(0.0604 - px, 0.0604 + px, lp.y))
                   * 0.55;

    // Glass lantern room housing (y = 0.0586 -> 0.0668)
    float lanternW = 0.0030;
    float lanternBox = (1.0 - smoothstep(lanternW - px, lanternW + px, abs(lp.x)))
                     * smoothstep(0.0586 - px, 0.0586 + px, lp.y)
                     * (1.0 - smoothstep(0.0666 - px, 0.0666 + px, lp.y));
    float mullions = 1.0 - smoothstep(0.0005, 0.0009, abs(abs(lp.x) - 0.0024));
    float lanternFrame = lanternBox * max(mullions, 1.0 - smoothstep(0.0004, 0.0008, abs(lp.x)));
    float lanternGlass = lanternBox * (1.0 - lanternFrame * 0.72);

    // Conical cupola dome + needle lightning finial spire
    float domeH = clamp((lp.y - 0.0662) / 0.0062, 0.0, 1.0);
    float domeW = 0.0038 * sqrt(max(0.0, 1.0 - domeH * domeH));
    float domeMask = (1.0 - smoothstep(domeW - px, domeW + px, abs(lp.x)))
                   * smoothstep(0.0662 - px, 0.0662 + px, lp.y)
                   * (1.0 - smoothstep(0.0724 - px, 0.0724 + px, lp.y));
    float spireMask = (1.0 - smoothstep(0.00055 - px * 0.5, 0.00055 + px * 0.5, abs(lp.x)))
                    * smoothstep(0.0720 - px, 0.0720 + px, lp.y)
                    * (1.0 - smoothstep(0.0772 - px, 0.0772 + px, lp.y));

    float structMask = clamp(max(max(max(rockMask, houseMask), max(towerMask, galleryMask)), max(max(railMask, lanternFrame), max(domeMask, spireMask))), 0.0, 1.0);

    // Sun is to the left of the lighthouse -> warm backlit golden rim grazing the left silhouette, misty cool dark slate on right!
    float leftEdgeLit = smoothstep(-0.001, -0.0052, lp.x) * (1.0 - smoothstep(0.003, 0.015, abs(lp.x)));
    float rockRim = smoothstep(rockProfile - 0.0026, rockProfile, lp.y) * smoothstep(0.015, -0.015, lp.x);
    vec3 stoneShadow = vec3(0.032, 0.052, 0.072);
    vec3 stoneLit = vec3(0.32, 0.29, 0.24);
    vec3 lhCol = mix(stoneShadow, stoneLit, clamp(leftEdgeLit * 0.85 + rockRim * 0.45, 0.0, 1.0));
    // Subtle marine horizon mist integration so it sits realistically kilometers away
    vec3 horizonHaze = mix(vec3(0.18, 0.24, 0.29), vec3(0.42, 0.41, 0.36), pow(toward, 6.0));
    lhCol = mix(lhCol, horizonHaze, 0.34);

    // Subtle warm golden lighthouse lantern glow (gentle rotating pulse)
    float pulse = 0.72 + 0.28 * sin(time * 1.45);
    vec3 beaconCol = vec3(1.0, 0.86, 0.58) * (0.95 + 0.45 * pulse);
    float beaconHalo = exp(-dot((lp - vec2(0.0, 0.0625)) * vec2(1.0, 1.15), (lp - vec2(0.0, 0.0625)) * vec2(1.0, 1.15)) * 9500.0);

    // Breaking white surf spray mist lapping gently against the dark rock waterline
    float surfNoise = 0.55 + 0.45 * sin(lp.x * 240.0 + time * 1.6) * cos(lp.x * 130.0 - time * 1.1);
    float surfMist = exp(-sq((lp.y - 0.0006) / 0.0026)) * exp(-sq(lp.x / 0.025)) * surfNoise * 0.42;

    sky = mix(sky, lhCol, structMask);
    sky = mix(sky, beaconCol, lanternGlass * 0.82);
    sky += vec3(1.0, 0.84, 0.52) * beaconHalo * 0.24 * pulse;
    sky += vec3(0.55, 0.62, 0.65) * surfMist;

    // 3. Four smaller, delicate seagulls circling & flapping their ENTIRE wings around the lighthouse!
    float gullAccum = 0.0;
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float orbitSpeed = 0.20 + 0.055 * mod(fi * 1.73, 1.0);
      float ang = time * orbitSpeed + fi * 1.62;
      float rx = 0.056 + 0.022 * mod(fi * 2.17, 1.0);
      float ry = 0.014 + 0.008 * mod(fi * 1.37, 1.0);
      float baseH = 0.074 + 0.016 * fi + 0.006 * sin(time * 0.55 + fi * 2.1);
      float bx = -0.026 + cos(ang) * rx + 0.010 * sin(ang * 1.6 + fi);
      float by = baseH + sin(ang) * ry;

      // Delicate distant scale (~35% smaller) with natural orbital depth variation
      float depthScale = 0.74 + 0.34 * (0.5 + 0.5 * sin(ang));
      float gSize = (0.0055 + 0.0014 * mod(fi * 1.61, 1.0)) * depthScale;
      // Distinct, lively full-wing flapping rate per bird
      float flapPhase = time * (5.4 + 0.95 * mod(fi * 1.9, 1.0)) + fi * 1.85;
      float bank = -0.18 * cos(ang) + 0.06 * sin(time * 0.85 + fi);

      float m = seagullMask(lp - vec2(bx, by), gSize, flapPhase, bank);
      gullAccum = max(gullAccum, m * (0.72 + 0.28 * depthScale));
    }
    vec3 gullCol = mix(vec3(0.048, 0.074, 0.102), horizonHaze, 0.24);
    sky = mix(sky, gullCol, gullAccum * 0.94);
  }

  float fade=smoothstep(.081,.32,journey);
  vec3 photo=grade(sky);
  vec3 atm=cinema(photo,.48);
  atm*=1.-.085*dot(plane,plane);
  atm+=vec3(.08,.04,.012)*exp(-g*24.);
  color=vec4(mix(atm,night(plane),fade),1.);
}
`;

const waterVert = `layout(location=0) in vec2 grid;
out vec3 hit;
out vec2 material;
out vec3 normal;
out vec4 water;
out float shadow;
vec4 smoothSea(vec2 p) {
  vec2 q=p*.8;
  vec2 t=fract(q), b=floor(q)+.5, s=1.-t;
  vec2 w0=s*s*s/6.;
  vec2 w1=(4.+t*t*(3.*t-6.))/6.;
  vec2 w2=(4.+s*s*(3.*s-6.))/6.;
  vec2 w3=t*t*t/6.;
  vec2 left=w0+w1, right=w2+w3;
  vec2 a=(b-1.+w1/left)/128.;
  vec2 d=(b+1.+w3/right)/128.;
  return mix(mix(textureLod(uSea,a,0.),textureLod(uSea,vec2(d.x,a.y),0.),right.x),
             mix(textureLod(uSea,vec2(a.x,d.y),0.),textureLod(uSea,d,0.),right.x),right.y);
}
void gerstner(vec2 p,vec2 dir,float k,float a,float offset,inout vec3 disp,inout vec3 dx,inout vec3 dz){
  float phase=k*dot(p,dir)-sqrt(9.81*k)*time+offset;
  float s=sin(phase), c=cos(phase);
  disp+=vec3(-dir.x*s,c,-dir.y*s)*a;
  vec3 grad=k*a*vec3(-dir.x*c,-s,-dir.y*c);
  dx+=dir.x*grad; dz+=dir.y*grad;
}
void main(){
  vec2 p=camera.xz+grid;
  material=p;
  float r=length(grid);
  vec4 wave=smoothSea(p);
  vec2 d=vec2(.74,0.);
  vec3 dx=(seaAt(p+d.xy).xyz-seaAt(p-d.xy).xyz)/1.48;
  vec3 dz=(seaAt(p+d.yx).xyz-seaAt(p-d.yx).xyz)/1.48;
  vec3 disp=wave.xyz;
  gerstner(p,vec2(-.56,.8285),.089,.27,1.7,disp,dx,dz);
  gerstner(p,vec2(.755,.656),.154,.16,3.2,disp,dx,dz);
  float fine=1.-smoothstep(22.,110.,r);
  gerstner(p,vec2(.325,.9457),1.82,.037*fine,.93,disp,dx,dz);
  gerstner(p,vec2(-.285,.95855),2.51,.021*fine,2.2,disp,dx,dz);
  gerstner(p,vec2(.697,.717),3.52,.011*fine,4.7,disp,dx,dz);
  vec2 shortSea=textureLod(uHeight,p/16.+center,0.).rg;
  float foam=smoothstep(.08,.72,wave.a);
  float breakup=textureLod(uFoam,p/5.4-time*vec2(.034,.125),5.).g-.5;
  float relief=1.-smoothstep(12.,52.,r);
  disp.y+=shortSea.r*relief*(1.+foam*.78);
  disp.y+=foam*(.07+.21*breakup)*fine;
  float chop=min(strength,1.09);
  vec3 w=vec3(chop,strength,chop)*(1.-smoothstep(420.,990.,r));
  dx=dx*w+vec3(1,0,0); dz=dz*w+vec3(0,0,1);
  hit=vec3(p.x,0.,p.y)+disp*w;
  vec3 n=cross(dz,dx);
  float det=n.y;
  normal=normalize(vec3(n.x,max(.07,n.y),n.z));
  vec2 toward=sun.xz;
  vec4 w1=seaAt(p+toward*2.6), w2=seaAt(p+toward*5.1), w3=seaAt(p+toward*8.5), w4=seaAt(p+toward*13.8);
  float block=max(max(w1.y*strength-.54,w2.y*strength-1.04),max(w3.y*strength-1.76,w4.y*strength-2.86))-wave.y*strength;
  shadow=1.-smoothstep(-.36,.28,block);
  water=vec4(wave.a,det,wave.y,shortSea.y*relief);
  gl_Position=projectPoint(hit);
}
`;

const waterFrag = `in vec3 hit;
in vec2 material;
in vec3 normal;
in vec4 water;
in float shadow;
out vec4 color;
void main(){
  vec3 toEye=camera-hit;
  float r=length(toEye);
  vec3 V=toEye/r;
  vec3 G=normalize(normal);
  float det=water.y;
  float breaker=water.x;
  float dFar=smoothstep(18.,155.,r);
  vec2 uv=material;
  vec2 s1=(texture(uDetail,uv/16.+center,-.40).rg*255.-128.)/240.;
  vec2 s2=(texture(uDetail,uv/2.+center,-.40).ba*255.-128.)/240.;
  vec2 s3=(texture(uDetail,uv/4.17+center,-.1).rg*255.-128.)/240.;
  float bias=smoothstep(.1,1.,strength);
  float cap=sat((.94-det)*1.45);
  vec2 slope=(s1*1.02+s2*1.02+s3*.35)*(.44+.56*bias)*(.97+.24*cap);
  vec3 N=normalize(G-vec3(slope.x,0.,slope.y));
  float NdV=dot(N,V);
  if(NdV<.025) N=normalize(N+(.025-NdV)*V);
  vec3 R=reflect(-V,N);
  float view=sat(dot(N,V));
  float f=.0204+.9796*fifth(1.-view);
  float front=sat(dot(-V,sun));
  float sunward=pow(front,5.);
  float sunPath=pow(front,36.);
  float h=water.z;
  float backLight=sat(.48-dot(G,sun)*1.2);
  float high=smoothstep(-.45,1.8,h);
  float crest=sat(high*.63+cap*.43);
  float wrap=.38+.62*shadow;
  vec3 deep=vec3(.0015,.021,.039);
  float local=sat(.52+dot(s1,vec2(-.55,1.44))+dot(s2,vec2(.31,.61)));
  vec3 scatter=vec3(.001,.067,.088)*(.12+.88*high);
  scatter+=vec3(.002,.26,.218)*sq(crest)*(.22+.78*sunward)*(.4+1.3*backLight)*wrap;
  vec3 body=(deep+scatter)*(.74+.26*shadow)*(.74+.52*local);
  float seeSky=smoothstep(.00,.155,R.y+.042*h);
  float vis=seeSky*(.70+.30*shadow);
  vec3 reflected=environment(R,1.85+2.2*dFar)*vec3(1.03,1.08,1.12);
  vec3 otherWaves=mix(vec3(.004,.035,.066),vec3(.07,.178,.224),sat(.5+.42*h+.32*R.y));
  reflected=mix(otherWaves,reflected,vis);
  float rough=.027+.12*dFar;
  float fres=f*(1.-.22*dFar);
  vec3 col=mix(body,reflected,fres);
  vec3 H=normalize(sun+V);
  float nh=sat(dot(N,H));
  float variance=sq(rough)+min(.014,.105*dot(fwidth(N),fwidth(N)));
  float distribution=exp((nh*nh-1.)/variance)/variance;
  float highlight=.028*distribution+.20*pow(sat(dot(R,sun)),49.);
  float shadowMask=smoothstep(-.05,.18,dot(N,sun))*shadow;
  col+=vec3(1.,.875,.633)*highlight*shadowMask*(.19+1.25*f);
  col+=vec3(.045,.041,.035)*sunPath*(.12+.88*shadow);
  vec2 fp=vec2(dot(uv,vec2(.951,-.31)),dot(uv,vec2(.31,.951)));
  vec2 drift=vec2(.016,.1)*time;
  vec2 q=fp/vec2(7.9,6.8);
  vec3 fa=texture(uFoam,q-drift*.21).rgb;
  vec3 fb=texture(uFoam,q*1.83-drift*.47+vec2(.2,.1)).rgb;
  float fbm=fb.g*.7+fa.g*.3;
  float detail=fa.r*.55+fbm*.28+fa.b*.17;
  float turbulent=water.w*.64+(fbm-.5)*.27+(local-.5)*.16;
  float compression=smoothstep(.39,.77,1.-det+turbulent);
  float source=max(pow(max(breaker,0.),.57)*(1.+.45*turbulent),compression*.83);
  float amount=source*smoothstep(.43,.93,strength)*(.85+.25*strength);
  float bubbles=smoothstep(.45,.85,detail*.64+amount*.80)*smoothstep(.044,.31,amount);
  float white=smoothstep(.585,.94,detail*.68+amount*.78)*smoothstep(.1,.35,amount);
  vec3 foamCol=mix(vec3(.208,.37,.47),vec3(.96,.979,.93),shadow*(.57+.43*sat(dot(N,sun)*2.)));
  foamCol*=.51+.40*fb.b+.31*fbm+.18*local+.21*fa.g;
  col+=vec3(.004,.075,.085)*smoothstep(.01,.23,amount)*(.42+.58*fbm);
  col=mix(col,vec3(.062,.25,.28)*(.6+.4*shadow),bubbles*.58);
  col=mix(col,foamCol,white);
  float film=smoothstep(.21,.51,source+.13*(fa.g-.5))*
              smoothstep(.52,.87,fb.r*.46+fa.g*.25+fa.b*.29);
  col=mix(col,foamCol,.37*film*bias);
  float mist=1.-exp(-r*(.00325+.0019*sunPath));
  vec3 air=mix(vec3(.11,.19,.25),vec3(.53,.49,.393),sqrt(sunPath));
  col=mix(col,air,mist);
  float vignette=dot((V*basis).xy,(V*basis).xy);
  vec3 surf=grade(col)*vec3(.86,.97,1.03);
  surf*=1.-.15*vignette;
  surf+=vec3(.114,.047,.008)*pow(sat(surf.r),2.);
  vec3 clip=(hit-camera)*basis;
  vec2 ndc=clip.xy/(clip.z*fov);
  float burn=journey-.037*(fbm-.5)-.03*white+.02*ndc.y;
  float fade=smoothstep(.098,.352,burn);
  vec3 glow=vec3(.04,.54,.79)*(white+.47*sat(dot(N,sun))+.75*surf.b)*4.*fade*(1.-fade);
  color=vec4(mix(surf+glow,night(ndc),fade),1.);
}
`;

const sprayVert = `layout(location=0) in vec4 drop;
out float weight;
uniform float sizeRatio;
void main(){
  gl_Position=projectPoint(drop.xyz);
  gl_PointSize=clamp(sizeRatio*drop.w/gl_Position.w,1.,6.);
  weight=sat(drop.w*.31)*smoothstep(1.,3.,gl_Position.w)*(1.-smoothstep(29.,60.,gl_Position.w));
}
`;

const sprayFrag = `in float weight;
out vec4 color;
void main(){
  vec2 p=2.*gl_PointCoord-1.;
  float a=sat(1.-dot(p,p));
  color=vec4(.948,.99,1.,a*a*weight*(1.-smoothstep(.12,.30,journey)));
}
`;

const flowVert = `vec4 smoothSea(vec2 p) {
  vec2 q=p*.8;
  vec2 t=fract(q), b=floor(q)+.5, s=1.-t;
  vec2 w0=s*s*s/6.;
  vec2 w1=(4.+t*t*(3.*t-6.))/6.;
  vec2 w2=(4.+s*s*(3.*s-6.))/6.;
  vec2 w3=t*t*t/6.;
  vec2 left=w0+w1, right=w2+w3;
  vec2 a=(b-1.+w1/left)/128.;
  vec2 d=(b+1.+w3/right)/128.;
  return mix(mix(textureLod(uSea,a,0.),textureLod(uSea,vec2(d.x,a.y),0.),right.x),
             mix(textureLod(uSea,vec2(a.x,d.y),0.),textureLod(uSea,d,0.),right.x),right.y);
}
void gerstner(vec2 p,vec2 dir,float k,float a,float offset,inout vec3 disp,inout vec3 dx,inout vec3 dz){
  float phase=k*dot(p,dir)-sqrt(9.81*k)*time+offset;
  float s=sin(phase), c=cos(phase);
  disp+=vec3(-dir.x*s,c,-dir.y*s)*a;
  vec3 grad=k*a*vec3(-dir.x*c,-s,-dir.y*c);
  dx+=dir.x*grad; dz+=dir.y*grad;
}
layout(location=0) in vec4 field;
layout(location=1) in vec4 key;
uniform float aspect,scale,wordWidth;
uniform vec2 mouse;
uniform float pass;
out vec4 hue;
out float glyph;
out vec2 randoms;
out float luminous;
out float softness;
void main(){
  float u=field.x, v=field.y, n=key.x, m=key.y, w=key.z, b=key.w;
  float p=journey;
  float lift=smoothstep(.196,.52,p);
  float stream=smoothstep(.345,.59,p);
  float solid=smoothstep(.898,.983,p);
  float clk=time*.45;
  float x=(u-.5)*2.0;
  float y=(v-.5)*2.;
  float dissolve=smoothstep(.07,.32,p+.028*(m-.5)+.038*y+.024*sin(3.*x+time));
  float form=smoothstep(.607+.08*n+.072*field.z,.884+.058*n+.056*field.z,p);
  vec2 start=vec2(0.);
  float signal=0.;
  if(p<.535){
    float radius=1.05*exp(4.46*v);
    vec2 grid=vec2(x*1.13*(radius+1.6)*fov.x,-radius);
    vec2 at=camera.xz+grid;
    vec4 sea=smoothSea(at);
    vec3 displaced=sea.xyz;
    vec3 dummyX=vec3(0.),dummyY=vec3(0.);
    gerstner(at,vec2(-.56,.8285),.089,.27,1.7,displaced,dummyX,dummyY);
    gerstner(at,vec2(.755,.656),.154,.16,3.2,displaced,dummyX,dummyY);
    float fine=1.-smoothstep(22.,110.,length(grid));
    gerstner(at,vec2(.325,.9457),1.82,.037*fine,.93,displaced,dummyX,dummyY);
    gerstner(at,vec2(-.285,.95855),2.51,.021*fine,2.2,displaced,dummyX,dummyY);
    gerstner(at,vec2(.697,.717),3.52,.011*fine,4.7,displaced,dummyX,dummyY);
    displaced.y+=textureLod(uHeight,at/16.+center,0.).x;
    float glow=sat(sea.a*2.5+.29*(sea.y+.7));
    vec3 pos=vec3(at.x,0.,at.y)+displaced*vec3(min(strength,1.09),strength,min(strength,1.09));
    pos.y+=(.015+.135*sea.a)+lift*lift*(.24+1.8*m*m);
    vec4 projected=projectPoint(pos);
    start=clamp(projected.xy/max(projected.w,.65),-3.,3.);
    signal=glow;
  }
  float a=x*1.17;
  float z=v*2.-1.;
  float depth=(.82+.22*z);
  float f=a*3.85+clk*.9+z*2.15;
  float ridge=(sin(f)+.65*sin(1.53*a-4.1*z+clk*.72)+.44*cos(a*5.43+z*4.2-clk))*.155;
  vec2 swell=vec2(a/depth,(-.36+z*.69+ridge+.24*cos(a*2.49-.74*clk))/depth);
  float spread=.28*sin(3.2*a+clk)+.17*cos(5.4*z+2.24*a-clk);
  float arc=3.16*z+2.51*a-.52*clk+spread;
  float bend=.35*sin(a*3.1-.71*clk)+.09*sin(a*7.3+.68*clk);
  float twist=(.22+.14*cos(a*3.3-.6*clk))*(.8+.2*sin(arc*2.));
  float bank=.16*sin(arc+a*2.3+.8*clk);
  float perspective=1.+bank+.11*cos(arc*2.-clk);
  vec2 ribbon=vec2(1.22*a+cos(arc)*.11,bend+twist*sin(arc)+.17*z-.21);
  ribbon=ribbon/perspective;
  vec2 centerPos=mix(swell,ribbon,stream);
  float scatter=smoothstep(.25,.49,p)*(1.-form);
  float free=pow(w,8.);
  centerPos+=free*vec2((m-.5)*1.47,(b-.49)*1.6)*scatter;
  centerPos+=vec2(mouse.x,mouse.y)*(.04+.064*z)*scatter;
  vec2 pos=mix(start,centerPos,lift);
  float drift=step(.9,w);
  vec2 target=vec2((field.z-.5)*2.*wordWidth,(.5-field.w)*2.*wordWidth*aspect*(103./889.));
  float transit=sin(form*3.141593);
  float phase=clk*.87+6.28318*m+form*4.+field.z*5.;
  vec2 swirl=vec2(cos(phase),sin(phase))*vec2(.31,.57)*(.15+.94*b);
  vec2 dust=vec2(n*2.32-1.16,b*2.18-1.09)+.068*vec2(cos(phase),sin(phase));
  target=mix(target,dust,drift);
  pos=mix(pos,target,form)+swirl*transit;
  gl_Position=vec4(pos,0.,1.);
  float sparkle=pow(.5+.5*sin(clk*(1.5+5.*b)+n*173.),11.);
  float tip=pow(b,14.);
  float intensity=.18+.62*tip+.39*sparkle+.3*signal;
  float fieldLight=pow(max(0.,cos(arc*1.5+.8*a+clk*.32)),7.);
  intensity*=mix(.35+1.55*signal,1.05+.87*fieldLight,lift);
  float mask=dissolve*mix(1.,mix(1.-solid,.34-.24*solid,drift),form);
  float protect=smoothstep(.322,.45,p)*(1.-smoothstep(.568,.68,p));
  float behind=(1.-smoothstep(.09,.36,abs(pos.y-.48)))*(1.-smoothstep(.37,.85,abs(pos.x)*min(1.,aspect)));
  mask*=1.-.90*behind*protect;
  mask*=1.-smoothstep(.79,1.04,abs(pos.y))*.76;
  mask*=mix(.25+.75*sat(1.-abs(z)*.83),1.,form);
  float size=(1.04+.88*n+tip*2.7+sparkle*.75);
  size*=mix(1.26-.69*v,.94,lift);
  size=mix(size,1.82+m*.8,form*(1.-drift));
  size*=1.+(1.-form)*free*.9;
  vec3 cyan=mix(vec3(.12,.55,.96),vec3(.49,.96,1.),m);
  cyan=mix(cyan,vec3(.84,.96,1.),tip+.47*fieldLight);
  cyan=mix(cyan,vec3(.99,.8,.52),smoothstep(.938,1.,b)*.68);
  cyan=mix(cyan,vec3(.72,.89,1.),form*.9);
  float dataMode=smoothstep(.29,.385,p)*(1.-smoothstep(.70,.843,p));
  float isCode=step(.9927,n)*dataMode;
  glyph=step(.5,w)+1.;
  softness=0.;
  randoms=vec2(w,m);
  luminous=0.;
  if(pass<.5){
    glyph=0.;
    gl_PointSize=clamp(size*scale,.8,10.);
    hue=vec4(cyan,intensity*mask*(1.-isCode)*mix(1.,2.3,form));
    softness=free;
  }else if(pass<1.5){
    glyph=0.;
    luminous=1.;
    gl_PointSize=clamp((12.+18.*tip+7.*n)*scale,6.,64.);
    hue=vec4(cyan,mask*(.035+.13*tip)*intensity*(1.-form*.90));
    if(n<.934||p<.12)gl_Position=vec4(4.,4.,0.,1.);
  }else{
    gl_PointSize=clamp((9.+9.*b+2.*sparkle)*scale,7.,32.);
    hue=vec4(cyan,(.34+.44*sparkle+.26*tip)*mask*isCode);
    if(isCode<.001)gl_Position=vec4(4.,4.,0.,1.);
  }
}
`;

const flowFrag = `in vec4 hue;
in float glyph,softness,luminous;
in vec2 randoms;
out vec4 color;
float lineTo(vec2 st,vec2 a,vec2 b){
  vec2 u=st-a, v=b-a;
  return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.));
}
void main(){
  vec2 q=gl_PointCoord*2.-1.;
  float d=dot(q,q);
  float alpha=1.-smoothstep(.05,.94,d);
  if(luminous>.5)alpha=exp(-d*5.5);
  else if(glyph>.5){
    float dist=abs(length(vec2(1.77*q.x,q.y))-.66)*.72;
    if(glyph>1.5){
      dist=min(lineTo(q,vec2(.04,-.65),vec2(.04,.62)),lineTo(q,vec2(-.25,-.39),vec2(.04,-.65)));
      dist=min(dist,lineTo(q,vec2(-.225,.62),vec2(.29,.62)));
    }
    alpha=1.-smoothstep(.036,.167,dist);
  }else alpha=mix(alpha,exp(-d*3.),softness);
  color=vec4(hue.rgb,hue.a*alpha);
}
`;

const clamp = (a: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, a));
const easeRange = (a: number, b: number, p: number) => {
  const v = clamp((p - a) / (b - a), 0, 1);
  return v * v * (3 - 2 * v);
};
const wordWidth = () => (window.innerWidth <= 700 ? 0.85 : 0.71);

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => resolve(im);
    im.onerror = reject;
    im.src = src;
  });
}

export function startOceanEngine(
  elements: OceanEngineElements,
  callbacks: OceanEngineCallbacks
): () => void {
  const { oceanCanvas: canvas, coverCanvas: surface, finalWordImg } = elements;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let destroyed = false;
  let rafId = 0;
  let worker: Worker | null = null;
  let fallback = false;
  let readySent = false;

  let journey = callbacks.getTargetProgress();
  let pdx = 0;
  let pdy = 0;
  let mx = 0;
  let my = 0;
  let tick = 0;
  let playTime = 0;

  const reveal = () => {
    if (!readySent) {
      readySent = true;
      callbacks.onReady();
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && !reduced) {
      pdx = (2 * e.clientX) / window.innerWidth - 1;
      pdy = 1 - (2 * e.clientY) / window.innerHeight;
    }
  };
  const onPointerLeave = () => {
    pdx = 0;
    pdy = 0;
  };
  const onVisibility = () => {
    tick = 0;
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', onPointerLeave);
  document.addEventListener('visibilitychange', onVisibility);

  const stepState = (now: number) => {
    const dt = tick ? Math.min(0.08, (now - tick) / 1000) : 0.016;
    tick = now;
    if (!reduced) playTime += dt;
    const target = clamp(callbacks.getTargetProgress(), 0, 1);
    const step = target - journey;
    journey +=
      reduced || Math.abs(step) < 0.00018
        ? step
        : clamp(step * (1 - Math.exp(-dt * 9.5)), -dt * 0.85, dt * 0.85);
    mx += (pdx - mx) * (1 - Math.exp(-dt * 2.8));
    my += (pdy - my) * (1 - Math.exp(-dt * 2.8));
    callbacks.onFrame(journey, playTime, mx, my);
    return dt;
  };

  const fail = async (error: unknown) => {
    if (fallback || destroyed) return;
    fallback = true;
    console.warn('Ocean WebGL fallback:', error);
    const pen = surface.getContext('2d');
    if (!pen) {
      reveal();
      return;
    }
    surface.style.display = 'block';
    canvas.style.display = 'none';
    const skyPhoto = await loadImage('/assets/sky.png');
    await finalWordImg.decode().catch(() => {});

    const mask = document.createElement('canvas');
    mask.width = 889;
    mask.height = 103;
    const cx = mask.getContext('2d');
    if (!cx) {
      reveal();
      return;
    }
    cx.drawImage(finalWordImg, 0, 0);
    const pixels = cx.getImageData(0, 0, 889, 103).data;
    const dots = Array.from({ length: 14500 }, () => {
      let a = 0;
      let b = 0;
      for (let tries = 0; tries < 80; tries++) {
        a = Math.random();
        b = Math.random();
        if (pixels[4 * (((a * 889) | 0) + ((b * 103) | 0) * 889) + 3] >= 128) break;
      }
      return [Math.random(), Math.random(), a, b] as const;
    });

    let previous = -100;
    const draw = (now: number) => {
      if (destroyed) return;
      rafId = requestAnimationFrame(draw);
      if (!callbacks.isActive()) return;
      if (now - previous < 40) return;
      previous = now;
      stepState(now);
      const width = (surface.width = Math.min(1320, window.innerWidth));
      const height = (surface.height = Math.ceil((width * window.innerHeight) / window.innerWidth));
      const p = journey;
      const t = playTime;
      const mix = easeRange(0.08, 0.33, p);
      const form = easeRange(0.63, 0.93, p);

      pen.fillStyle = '#031324';
      pen.fillRect(0, 0, width, height);
      if (p < 0.34) {
        pen.globalAlpha = 1 - mix;
        pen.drawImage(skyPhoto, 0, 0, skyPhoto.width, skyPhoto.height * 0.965, 0, 0, width, height * 0.49);
        const g = pen.createLinearGradient(0, 0.48 * height, 0, height);
        g.addColorStop(0, '#356590');
        g.addColorStop(1, '#011524');
        pen.fillStyle = g;
        pen.fillRect(0, height * 0.48, width, height * 0.52);
        for (let j = 0; j < 160; j++) {
          const a = j / 160;
          pen.beginPath();
          for (let i = 0; i <= width + 5; i += 6) {
            const x = i / width;
            const y =
              (0.485 +
                0.56 * a * a +
                (Math.sin(x * 14 + a * 61 - t * 2.1) + 0.7 * Math.sin(x * 21 - a * 39 + t * 1.34)) * 0.018 * a) *
              height;
            pen.lineTo(i, y);
          }
          pen.strokeStyle = 'rgba(104,192,215,' + (0.13 + 0.1 * Math.sin(j * 0.57 + t)) + ')';
          pen.stroke();
        }
      }
      pen.fillStyle = '#80d6ff';
      if (p > 0.08 && p < 0.99) {
        for (const [u, v, x, y] of dots) {
          pen.globalAlpha = mix * (1 - easeRange(0.86, 0.99, p)) * (0.22 + 0.47 * u);
          pen.fillRect(
            width * (0.5 + (u - 0.5) * (1 - form) + (x - 0.5) * wordWidth() * form),
            height * (0.5 + (1 - form) * (0.065 + (v - 0.5) * 0.34 + 0.15 * Math.sin(6 * u + v * 2 + t * 0.35))) +
              (((y - 0.5) * width * wordWidth() * 103) / 889) * form,
            1.5,
            1.5
          );
        }
      }
      pen.globalAlpha = 1;
      reveal();
    };
    rafId = requestAnimationFrame(draw);
  };

  const onContextLost = (e: Event) => {
    e.preventDefault();
    fail('WebGL context lost');
  };
  canvas.addEventListener('webglcontextlost', onContextLost);

  const init = async () => {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: true,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('No WebGL 2 context');

    const uniformNames = [
      'basis',
      'camera',
      'time',
      'strength',
      'fov',
      'sizeRatio',
      'uSky',
      'uSea',
      'uDetail',
      'uFoam',
      'uHeight',
      'journey',
      'pass',
      'aspect',
      'scale',
      'wordWidth',
      'mouse',
    ] as const;

    type LocMap = Record<(typeof uniformNames)[number], WebGLUniformLocation | null>;

    function program(v: string, f: string): { prog: WebGLProgram; loc: LocMap } {
      const prog = gl!.createProgram();
      if (!prog) throw new Error('Program creation failed');
      for (const [type, src] of [
        [gl!.VERTEX_SHADER, v],
        [gl!.FRAGMENT_SHADER, f],
      ] as const) {
        const shader = gl!.createShader(type);
        if (!shader) throw new Error('Shader creation failed');
        gl!.shaderSource(shader, common + '\n' + src);
        gl!.compileShader(shader);
        if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) {
          throw new Error(gl!.getShaderInfoLog(shader) || 'Shader compile error');
        }
        gl!.attachShader(prog, shader);
        gl!.deleteShader(shader);
      }
      gl!.linkProgram(prog);
      if (!gl!.getProgramParameter(prog, gl!.LINK_STATUS)) {
        throw new Error(gl!.getProgramInfoLog(prog) || 'Program link error');
      }
      const loc = {} as LocMap;
      for (const item of uniformNames) {
        loc[item] = gl!.getUniformLocation(prog, item);
      }
      gl!.useProgram(prog);
      (['uSky', 'uSea', 'uDetail', 'uFoam', 'uHeight'] as const).forEach((k, i) =>
        gl!.uniform1i(loc[k], i)
      );
      return { prog, loc };
    }

    worker = new Worker('/workers/ocean-physics.js');
    worker.onerror = (ev) => fail(ev);

    interface WaveFrame {
      time: number;
      waves: Float32Array;
      detail: Uint8Array;
      heights: Float32Array;
    }

    let last: WaveFrame | null = null;
    let arrived: WaveFrame | null = null;
    let busy = true;

    worker.onmessage = (ev: MessageEvent<WaveFrame>) => {
      arrived = ev.data;
      busy = false;
    };
    worker.postMessage(0);

    const assetsPromise = Promise.all([loadImage('/assets/sky.png'), loadImage('/assets/foam.jpg')]);
    const sky = program(skyVert, skyFrag);
    const ocean = program(waterVert, waterFrag);
    const spray = program(sprayVert, sprayFrag);

    function makeTexture(
      slot: number,
      bitmap: HTMLImageElement | null,
      mips: boolean,
      repeat: boolean
    ) {
      gl!.activeTexture(gl!.TEXTURE0 + slot);
      const tex = gl!.createTexture();
      const tt = gl!.TEXTURE_2D;
      gl!.bindTexture(tt, tex);
      gl!.texParameteri(tt, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
      gl!.texParameteri(tt, gl!.TEXTURE_MIN_FILTER, mips ? gl!.LINEAR_MIPMAP_LINEAR : gl!.LINEAR);
      for (const k of [gl!.TEXTURE_WRAP_S, gl!.TEXTURE_WRAP_T]) {
        gl!.texParameteri(tt, k, repeat ? gl!.REPEAT : gl!.CLAMP_TO_EDGE);
      }
      if (bitmap) {
        gl!.texImage2D(tt, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, bitmap);
        gl!.generateMipmap(tt);
      } else {
        gl!.texStorage2D(
          tt,
          mips ? 8 : 1,
          slot === 1 ? gl!.RGBA16F : slot === 4 ? gl!.RG16F : gl!.RGBA8,
          128,
          128
        );
      }
      return tex;
    }

    const [background, froth] = await assetsPromise;
    if (destroyed) return;

    makeTexture(0, background, true, false);
    makeTexture(1, null, false, true);
    makeTexture(2, null, true, true);
    makeTexture(3, froth, true, true);
    makeTexture(4, null, false, true);

    function upload(frame: WaveFrame) {
      gl!.activeTexture(gl!.TEXTURE1);
      gl!.texSubImage2D(gl!.TEXTURE_2D, 0, 0, 0, 128, 128, gl!.RGBA, gl!.FLOAT, frame.waves);
      gl!.activeTexture(gl!.TEXTURE2);
      gl!.texSubImage2D(gl!.TEXTURE_2D, 0, 0, 0, 128, 128, gl!.RGBA, gl!.UNSIGNED_BYTE, frame.detail);
      gl!.generateMipmap(gl!.TEXTURE_2D);
      gl!.activeTexture(gl!.TEXTURE4);
      gl!.texSubImage2D(gl!.TEXTURE_2D, 0, 0, 0, 128, 128, gl!.RG, gl!.FLOAT, frame.heights);
    }

    function vao(size: number) {
      const obj = gl!.createVertexArray();
      const buffer = gl!.createBuffer();
      gl!.bindVertexArray(obj);
      gl!.bindBuffer(gl!.ARRAY_BUFFER, buffer);
      gl!.enableVertexAttribArray(0);
      gl!.vertexAttribPointer(0, size, gl!.FLOAT, false, 0, 0);
      return { obj, buffer };
    }

    function makeGrid(ni: number, nj: number) {
      const mesh = vao(2);
      const verts = new Float32Array((ni + 1) * (nj + 1) * 2);
      const idx = new Uint32Array((2 * (ni + 1) + 1) * nj);
      let k = 0;
      let l = 0;
      for (let j = 0; j <= nj; j++) {
        const radius = 3.5 * Math.expm1((j / nj) * 5.8);
        for (let i = 0; i <= ni; i++) {
          const u = (i / ni) * 2 - 1;
          const angle = 1.16 * u + 1.99 * u ** 5;
          verts[k++] = radius * Math.sin(angle);
          verts[k++] = -radius * Math.cos(angle);
          if (j < nj) {
            idx[l++] = j * (ni + 1) + i;
            idx[l++] = (j + 1) * (ni + 1) + i;
          }
        }
        if (j < nj) idx[l++] = 0xffffffff;
      }
      gl!.bufferData(gl!.ARRAY_BUFFER, verts, gl!.STATIC_DRAW);
      gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, gl!.createBuffer());
      gl!.bufferData(gl!.ELEMENT_ARRAY_BUFFER, idx, gl!.STATIC_DRAW);
      return { ...mesh, count: l };
    }

    const dense = makeGrid(568, 416);
    const light = makeGrid(304, 228);
    const points = vao(4);
    const maxDrops = 12500;
    const particles = new Float32Array(maxDrops * 8);
    const coords = new Float32Array(maxDrops * 4);
    let nextDrop = 0;
    let pointCount = 0;
    gl.bufferData(gl.ARRAY_BUFFER, coords.byteLength, gl.DYNAMIC_DRAW);
    gl.bindVertexArray(null);

    const sin = Math.sin;
    const cos = Math.cos;
    const camera = new Float32Array(3);
    const basis = new Float32Array(9);
    let fovX = 0.81;
    let fovY = 0.47;
    let height = 3.09;
    let yaw = 0;
    let pitch = 0;
    let lift = height;
    let aim = 0;
    let look = 0;
    let heave = 0;
    let roll = 0;
    let strength = 1.06;
    let quality = 1;
    let prev = 0;
    let first = true;

    function setup(p: { prog: WebGLProgram; loc: LocMap }) {
      gl!.useProgram(p.prog);
      const u = p.loc;
      gl!.uniform1f(u.time, playTime);
      gl!.uniform1f(u.journey, journey);
      gl!.uniform1f(u.strength, strength);
      gl!.uniform3fv(u.camera, camera);
      gl!.uniform2f(u.fov, fovX, fovY);
      gl!.uniformMatrix3fv(u.basis, false, basis);
    }

    function resize() {
      const x = window.innerWidth || 1;
      const y = window.innerHeight || 1;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.7, Math.sqrt(2900000 / (x * y))) * quality;
      const w = Math.max(2, Math.round(x * ratio));
      const h = Math.max(2, Math.round(y * ratio));
      if (w !== canvas.width || h !== canvas.height) {
        canvas.width = w;
        canvas.height = h;
        gl!.viewport(0, 0, w, h);
      }
      fovY = clamp((0.84 * y) / x, 0.362, 0.635);
      fovX = (fovY * x) / y;
    }

    function seaHeight(x: number, z: number) {
      let h = 0;
      let s = 0;
      const d = last!.waves;
      for (let dz = -2; dz <= 2; dz++) {
        for (let dx = -2; dx <= 2; dx++) {
          const w = Math.exp(-0.38 * (dx * dx + dz * dz));
          const k = 4 * (((Math.round(0.8 * z) + dz) & 127) * 128 + ((Math.round(0.8 * x) + dx) & 127));
          h += d[k + 1] * w;
          s += w;
        }
      }
      return h / s;
    }

    function moveCamera(dt: number) {
      const t = last!.time;
      const dive = easeRange(0.003, 0.319, journey);
      aim = (window.innerWidth < 740 ? 0.192 : -0.073) + mx * 0.032;
      look = 0.131 - 0.47 * dive + my * 0.019;
      if (first) {
        yaw = aim;
        pitch = look;
      }
      height = 3.18 - 1.84 * dive;
      const ease = 1 - Math.exp(-dt * 9);
      yaw += (aim - yaw) * ease;
      pitch += (look - pitch) * ease;
      lift += (height - lift) * ease;
      strength += (1.06 - strength) * Math.min(1, dt * 2.5);
      const x = 41.25 + sin(0.116 * t) * 1.1;
      const z = -3.75 + 1.5 * t;
      const waterline = seaHeight(x, z) * strength;
      heave = first ? waterline * 0.66 : heave + (waterline * 0.66 - heave) * (1 - Math.exp(-dt * 3.8));
      roll = (sin(0.76 * t) * 0.007 + sin(1.16 * t + 1.7) * 0.005) * strength;
      camera.set([x, Math.max(lift + heave, waterline + 1.03), z]);
      const a = yaw + sin(0.2 * t) * 0.018;
      const b = pitch - 0.128 + strength * (0.007 * sin(1.5 * t) + 0.004 * sin(0.57 * t + 1.7));
      const c = cos(a);
      const s = sin(a);
      const cb = cos(b);
      const sb = sin(b);
      const cr = cos(roll);
      const sr = sin(roll);
      basis.set([
        c * cr - s * sb * sr,
        cb * sr,
        s * cr + c * sb * sr,
        -c * sr - s * sb * cr,
        cb * cr,
        -s * sr + c * sb * cr,
        s * cb,
        sb,
        -c * cb,
      ]);
    }

    let seed = 19873;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    function sprayStep(dt: number) {
      if (dt === 0 || !last) return;
      const d = last.waves;
      let count = 0;
      const cx = Math.round(camera[0] * 0.8);
      const cz = Math.round(camera[2] * 0.8);
      if (strength > 0.62) {
        for (let z = cz - 42; z <= cz + 1; z++) {
          for (let x = cx - 27; x <= cx + 27; x++) {
            const k = 4 * ((z & 127) * 128 + (x & 127));
            const breaking = d[k + 3];
            if (breaking < 0.44 || d[k + 1] < 0.4) continue;
            const num = Math.floor(1170 * dt * (breaking - 0.42) * strength + rand());
            if (!num) continue;
            const wx = x * 1.25;
            const wz = z * 1.25;
            const t = last.time;
            const a = 0.089 * (-0.56 * wx + 0.8285 * wz) - Math.sqrt(0.089 * 9.81) * t + 1.7;
            const b = 0.154 * (0.755 * wx + 0.656 * wz) - Math.sqrt(0.154 * 9.81) * t + 3.2;
            const dy = 0.27 * cos(a) + 0.16 * cos(b);
            const offsetX = 0.151 * sin(a) - 0.121 * sin(b);
            const offsetZ = -0.224 * sin(a) - 0.105 * sin(b);
            for (let j = 0; j < num; j++) {
              const i = nextDrop * 8;
              nextDrop = (nextDrop + 1) % maxDrops;
              const f = rand();
              const w = Math.min(strength, 1.09);
              particles[i] = wx + (d[k] + offsetX) * w + (rand() - 0.5) * 1.53;
              particles[i + 1] = (d[k + 1] + dy) * strength + 0.015 + rand() * 0.08;
              particles[i + 2] = wz + (d[k + 2] + offsetZ) * w + (rand() - 0.5) * 0.66;
              particles[i + 3] = 0.9 + 2.7 * (rand() - 0.5);
              particles[i + 4] = 0.38 + f * f * 2.55;
              particles[i + 5] = 1.48 + rand() * 2.65;
              particles[i + 6] = 0.15 + f * 0.47;
              particles[i + 7] = 0.4 + rand() ** 2 * 2.42;
            }
          }
        }
      }
      for (let i = 0; i < particles.length; i += 8) {
        const life = particles[i + 6];
        if (life <= 0) continue;
        particles[i + 6] -= dt;
        particles[i + 4] -= dt * 9.81;
        for (let j = 0; j < 3; j++) coords[count++] = particles[i + j] += particles[i + 3 + j] * dt;
        coords[count++] = particles[i + 7] * Math.min(life * 4, 1);
      }
      pointCount = count >> 2;
      gl!.bindBuffer(gl!.ARRAY_BUFFER, points.buffer);
      if (count > 0) gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, coords, 0, count);
    }

    function sampleTitle() {
      const c = document.createElement('canvas');
      c.width = 1778;
      c.height = 206;
      const ctx = c.getContext('2d', { willReadFrequently: true })!;
      ctx.drawImage(finalWordImg, 0, 0, c.width, c.height);
      return ctx.getImageData(0, 0, c.width, c.height).data;
    }

    function makeFlow() {
      const img = sampleTitle();
      const ny = window.innerWidth < 620 ? 184 : 254;
      const nx = window.innerWidth < 620 ? 270 : 492;
      const flowVao = vao(4);
      const data = new Float32Array(nx * ny * 8);
      let k = 0;
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          const x = (i + 0.12 + 0.76 * rand()) / nx;
          const y = (j + 0.17 + 0.66 * rand()) / ny;
          let a = 0;
          let b = 0;
          for (let q = 0; q < 60; q++) {
            a = rand();
            b = rand();
            if (img[4 * (Math.floor(a * 1778) + Math.floor(b * 206) * 1778) + 3] > 128) break;
          }
          data[k++] = x;
          data[k++] = y;
          data[k++] = a;
          data[k++] = b;
          data[k++] = rand();
          data[k++] = rand();
          data[k++] = rand();
          data[k++] = rand();
        }
      }
      gl!.bufferData(gl!.ARRAY_BUFFER, data, gl!.STATIC_DRAW);
      gl!.vertexAttribPointer(0, 4, gl!.FLOAT, false, 32, 0);
      gl!.enableVertexAttribArray(1);
      gl!.vertexAttribPointer(1, 4, gl!.FLOAT, false, 32, 16);
      gl!.bindVertexArray(null);
      return { ...flowVao, count: nx * ny };
    }

    await finalWordImg.decode().catch(() => {});
    if (destroyed) return;
    const flow = makeFlow();
    const lightWave = program(flowVert, flowFrag);

    function flowRender() {
      if (journey < 0.07) return;
      gl!.disable(gl!.DEPTH_TEST);
      gl!.enable(gl!.BLEND);
      gl!.blendFunc(gl!.SRC_ALPHA, gl!.ONE);
      gl!.bindVertexArray(flow.obj);
      setup(lightWave);
      const u = lightWave.loc;
      gl!.uniform1f(u.aspect, canvas.width / canvas.height);
      gl!.uniform1f(u.scale, clamp(canvas.width / 1480, 0.81, 1.88));
      gl!.uniform1f(u.wordWidth, wordWidth());
      gl!.uniform2f(u.mouse, mx, my);
      for (let pass = 0; pass < 3; pass++) {
        if (pass === 1 && (journey < 0.19 || journey > 0.911)) continue;
        if (pass === 2 && (journey < 0.29 || journey > 0.845)) continue;
        gl!.uniform1f(u.pass, pass);
        gl!.drawArrays(gl!.POINTS, 0, flow.count);
      }
      gl!.bindVertexArray(null);
      gl!.disable(gl!.BLEND);
    }

    function render() {
      gl!.disable(gl!.DEPTH_TEST);
      gl!.clear(gl!.DEPTH_BUFFER_BIT);
      gl!.bindVertexArray(null);
      setup(sky);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);
      if (journey > 0.396) return;
      gl!.enable(gl!.DEPTH_TEST);
      const mesh = quality >= 0.76 ? dense : light;
      gl!.bindVertexArray(mesh.obj);
      setup(ocean);
      gl!.drawElements(gl!.TRIANGLE_STRIP, mesh.count, gl!.UNSIGNED_INT, 0);
      if (pointCount > 0) {
        gl!.enable(gl!.BLEND);
        gl!.blendFunc(gl!.SRC_ALPHA, gl!.ONE_MINUS_SRC_ALPHA);
        gl!.depthMask(false);
        gl!.bindVertexArray(points.obj);
        setup(spray);
        gl!.uniform1f(spray.loc.sizeRatio, (canvas.height * 0.008) / fovY);
        gl!.drawArrays(gl!.POINTS, 0, pointCount);
        gl!.disable(gl!.BLEND);
        gl!.depthMask(true);
      }
    }

    let frameCount = 0;
    let sumMs = 0;
    let samples = 0;

    const animate = (now: number) => {
      if (destroyed) return;
      rafId = requestAnimationFrame(animate);

      if (!callbacks.isActive() && !first) {
        prev = now;
        tick = now;
        return;
      }

      const raw = prev ? now - prev : 16.7;
      prev = now;
      const dt = Math.min(0.09, raw * 0.001);
      stepState(now);

      let step = 0;
      if (arrived) {
        step = last ? arrived.time - last.time : 0;
        last = arrived;
        arrived = null;
        upload(last);
      }
      if (!last) return;

      if (!busy && !reduced && journey < 0.57 && worker) {
        busy = true;
        worker.postMessage(playTime);
      }

      resize();
      moveCamera(dt);
      if (first) {
        for (let i = 0; i < 6; i++) sprayStep(0.039);
      }
      if (journey < 0.4) sprayStep(step);
      render();
      flowRender();

      if (first) {
        first = false;
        reveal();
      }

      if (++frameCount > 12 && raw < 550) {
        sumMs += raw;
        samples++;
        if (samples >= 50 || sumMs > 2800) {
          const avg = sumMs / samples;
          if (avg > 28 && quality > 0.63) quality = Math.max(0.62, quality * 0.86);
          else if (avg < 18 && quality < 1) quality = Math.min(1, quality * 1.08);
          samples = 0;
          sumMs = 0;
        }
      }
    };

    rafId = requestAnimationFrame(animate);
  };

  init().catch(fail);

  return () => {
    destroyed = true;
    cancelAnimationFrame(rafId);
    if (worker) {
      worker.terminate();
      worker = null;
    }
    window.removeEventListener('pointermove', onPointerMove);
    document.documentElement.removeEventListener('pointerleave', onPointerLeave);
    document.removeEventListener('visibilitychange', onVisibility);
    canvas.removeEventListener('webglcontextlost', onContextLost);
  };
}
