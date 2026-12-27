'use client';

import React, { useEffect, useRef } from 'react';
import { createBlueprintPaperCanvas } from '../engine/blueprintTexture';

interface InceptionTopCanvasProps {
  className?: string;
}

const VERT_SRC = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 pos = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  vUv = pos * 0.5 + 0.5;
  gl_Position = vec4(pos, 0.0, 1.0);
}
`;

// Cinema-grade Real-Time WebGL2 Raymarched Scene:
// - 100% Lipschitz-exact Euclidean SDF of the Inception brushed stainless-steel spinning top (ZERO slicing/flickering on any frame!)
// - Scaled down another 20% (S = 0.31) so it sits jewel-like on the close-up 2048px drafting paper
// - Continuous endless spin + smooth gyroscopic precession + gentle perpetual wandering across the blueprint circle
// - Progressively blurred, soft neutral-gray gradient cast shadow (tighter near contact point, increasingly soft & blurred toward outer edges)
// - ZERO mirror reflection on the matte drafting paper!
const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uScroll;
uniform sampler2D uPaper;

mat2 rot(float a) {
  float s = sin(a), c = cos(a);
  return mat2(c, -s, s, c);
}

// Exact Euclidean primitives (guaranteed |grad| = 1 everywhere -> zero raymarch holes or disappearing frames!)
float sdSphere(vec3 p, float r) {
  return length(p) - r;
}

float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}

float sdVerticalCapsule(vec3 p, float h, float r) {
  p.y -= clamp(p.y, 0.0, h);
  return length(p) - r;
}

float sdCappedCone(vec3 p, float h, float r1, float r2) {
  vec2 q = vec2(length(p.xz), p.y);
  vec2 k1 = vec2(r2, h);
  vec2 k2 = vec2(r2 - r1, 2.0 * h);
  vec2 ca = vec2(q.x - min(q.x, (q.y < 0.0) ? r1 : r2), abs(q.y) - h);
  vec2 cb = q - k1 + k2 * clamp(dot(k1 - q, k2) / dot(k2, k2), 0.0, 1.0);
  float s = (cb.x < 0.0 && ca.y < 0.0) ? -1.0 : 1.0;
  return s * sqrt(min(dot(ca, ca), dot(cb, cb)));
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float smax(float a, float b, float k) {
  return -smin(-a, -b, k);
}

// Perpetual wandering + organic gyroscopic precession (forever spinning, never stopping!)
void getTopMotion(float t, out vec2 posXZ, out float tiltX, out float tiltZ) {
  posXZ = vec2(
    0.13 * sin(t * 0.44) + 0.048 * sin(t * 0.97 + 1.1),
    0.095 * cos(t * 0.36) + 0.040 * sin(t * 0.81 + 2.4)
  );
  float wobbleAmp = 0.12 + 0.028 * sin(t * 0.62);
  float precessAng = t * 1.12;
  tiltX = cos(precessAng) * wobbleAmp;
  tiltZ = sin(precessAng) * wobbleAmp;
}

// 100% Lipschitz-exact solid Inception Spinning Top SDF (CNC lathe circular-arc trumpet silhouette)
// S = 0.31 (exact 20% reduction from previous 0.39 scale)
float sdInceptionTopLocal(vec3 pWorld) {
  const float S = 0.31;
  vec3 p = pWorld / S;

  // 1) Lower teardrop spindle cone (y = 0.0 -> 0.39) kissing the drafting paper cleanly at y = 0
  float lowerTip = sdCappedCone(p - vec3(0.0, 0.195, 0.0), 0.195, 0.014, 0.245) - 0.012;

  // 2) Thick solid gleaming flared equatorial rim (rounded disc + torus bevel — impossible to punch through!)
  float rimDisc = sdCappedCone(p - vec3(0.0, 0.395, 0.0), 0.055, 0.44, 0.58) - 0.028;
  float rimLip = sdTorus(p - vec3(0.0, 0.435, 0.0), vec2(0.565, 0.048));
  float baseBell = smin(lowerTip, smin(rimDisc, rimLip, 0.04), 0.045);

  // 3) Sweeping concave trumpet neck sculpted cleanly by subtracting a smooth lathe-cutter torus from a wide cone!
  float upperCone = sdCappedCone(p - vec3(0.0, 0.66, 0.0), 0.25, 0.59, 0.115);
  float latheCut = sdTorus(p - vec3(0.0, 0.905, 0.0), vec2(0.575, 0.435));
  float trumpetShoulder = smax(upperCone, -latheCut, 0.045);

  // 4) Slender precision tapered handle stem + smoothly domed cap (y = 0.56 -> 1.38)
  float stem = sdCappedCone(p - vec3(0.0, 0.98, 0.0), 0.38, 0.145, 0.082) - 0.010;
  float cap = sdSphere(p - vec3(0.0, 1.355, 0.0), 0.088);
  float handle = smin(stem, cap, 0.025);

  // Unite solid bell, concave trumpet shoulder, and handle seamlessly
  float body = smin(baseBell, trumpetShoulder, 0.032);
  body = smin(body, handle, 0.055);
  return body * S;
}

vec3 toTopLocal(vec3 p, vec2 posXZ, float tiltX, float tiltZ) {
  vec3 q = p;
  q.xz -= posXZ;
  q.xy *= rot(tiltZ);
  q.yz *= rot(tiltX);
  return q;
}

// Inverse transform: maps a point in the top's local frame back to world space (used for exact shadow projection!)
vec3 topLocalToWorld(vec3 lp, vec2 posXZ, float tiltX, float tiltZ) {
  vec3 p = lp;
  p.yz *= rot(-tiltX);
  p.xy *= rot(-tiltZ);
  p.xz += posXZ;
  return p;
}

float sdInceptionTop(vec3 p, vec2 posXZ, float tiltX, float tiltZ) {
  return sdInceptionTopLocal(toTopLocal(p, posXZ, tiltX, tiltZ));
}

vec3 calcTopNormal(vec3 p, vec2 posXZ, float tiltX, float tiltZ) {
  const vec2 e = vec2(0.0009, -0.0009);
  return normalize(
    e.xyy * sdInceptionTop(p + e.xyy, posXZ, tiltX, tiltZ) +
    e.yyx * sdInceptionTop(p + e.yyx, posXZ, tiltX, tiltZ) +
    e.yxy * sdInceptionTop(p + e.yxy, posXZ, tiltX, tiltZ) +
    e.xxx * sdInceptionTop(p + e.xxx, posXZ, tiltX, tiltZ)
  );
}

// High-contrast studio HDR environment calibrated to dark brushed stainless steel + crisp specular bands
vec3 studioEnv(vec3 rd) {
  vec3 ceiling = vec3(0.90, 0.92, 0.95);
  vec3 horizon = vec3(0.24, 0.27, 0.30);
  vec3 tableBounce = vec3(0.16, 0.18, 0.20);

  vec3 env = mix(tableBounce, horizon, smoothstep(-0.35, 0.05, rd.y));
  env = mix(env, ceiling, smoothstep(0.16, 0.72, rd.y));

  // Rich dark architectural studio reflection voids (creates the deep gunmetal contrast along stem & waist)
  float darkBandV = exp(-pow((rd.x + 0.04) * 3.4, 2.0)) * smoothstep(-0.2, 0.75, rd.y);
  float darkBandH = exp(-pow((rd.y - 0.16) * 5.8, 2.0));
  env *= (1.0 - 0.84 * darkBandV);
  env *= (1.0 - 0.76 * darkBandH);

  // Crisp bright studio window softboxes
  float winLeft  = smoothstep(0.68, 0.96, dot(rd, normalize(vec3(-0.62, 0.58, 0.52))));
  float winRight = smoothstep(0.72, 0.97, dot(rd, normalize(vec3(0.74, 0.50, 0.44))));
  float winBack  = smoothstep(0.66, 0.95, dot(rd, normalize(vec3(-0.24, 0.72, -0.65))));
  float rimStrip = smoothstep(0.86, 0.99, dot(rd, normalize(vec3(0.35, 0.26, 0.90))));

  env += vec3(2.25, 2.28, 2.30) * winLeft * 1.40;
  env += vec3(2.05, 2.08, 2.12) * winRight * 1.30;
  env += vec3(2.10, 2.08, 2.04) * winBack * 1.20;
  env += vec3(1.85, 1.90, 1.94) * rimStrip * 1.05;
  return env;
}

// Steady, artifact-free dark brushed stainless steel (NO flickering shimmer!)
vec3 shadeTop(vec3 p, vec3 rd, vec2 posXZ, float tiltX, float tiltZ, float time) {
  vec3 n = calcTopNormal(p, posXZ, tiltX, tiltZ);
  vec3 v = -rd;
  vec3 refl = reflect(rd, n);
  float ndv = clamp(dot(n, v), 0.0, 1.0);
  float fresnel = pow(1.0 - ndv, 2.6);

  // Fine continuous circular lathe grooves + subtle steady high-speed spin sheen
  vec3 lp = toTopLocal(p, posXZ, tiltX, tiltZ);
  float radial = length(lp.xz);
  float theta = atan(lp.z, lp.x);
  float latheGrooves = 0.95 + 0.05 * sin(radial * 920.0 + lp.y * 280.0);
  float subtleSpin = 0.985 + 0.015 * sin(theta * 16.0 - time * 24.0);
  float brushed = latheGrooves * subtleSpin;

  vec3 localTan = normalize(vec3(-lp.z, 0.0, lp.x + 1e-4));
  localTan.yz *= rot(-tiltX);
  localTan.xy *= rot(-tiltZ);

  vec3 lWinL = normalize(vec3(-0.56, 0.68, 0.48));
  vec3 lWinR = normalize(vec3(0.72, 0.56, 0.40));
  vec3 lSun  = normalize(vec3(-0.28, 0.80, -0.52));

  vec3 hL = normalize(lWinL + v);
  vec3 hR = normalize(lWinR + v);
  vec3 hS = normalize(lSun + v);

  float anisoL = pow(sqrt(max(0.0, 1.0 - dot(localTan, hL) * dot(localTan, hL))), 32.0) * max(dot(n, lWinL), 0.0);
  float anisoR = pow(sqrt(max(0.0, 1.0 - dot(localTan, hR) * dot(localTan, hR))), 28.0) * max(dot(n, lWinR), 0.0);
  float anisoS = pow(sqrt(max(0.0, 1.0 - dot(localTan, hS) * dot(localTan, hS))), 36.0) * max(dot(n, lSun), 0.0);

  float specL = pow(max(dot(n, hL), 0.0), 140.0);
  float specR = pow(max(dot(n, hR), 0.0), 110.0);
  float specS = pow(max(dot(n, hS), 0.0), 160.0);

  vec3 envSharp = studioEnv(refl);
  vec3 envSatin = studioEnv(normalize(mix(refl, n, 0.16)));
  vec3 env = mix(envSatin, envSharp, 0.72);

  vec3 darkSteel = vec3(0.082, 0.092, 0.104) * brushed;
  float diff = max(dot(n, lSun), 0.0) * 0.42 + max(dot(n, lWinR), 0.0) * 0.28 + max(dot(n, lWinL), 0.0) * 0.25;

  vec3 col = darkSteel * (0.22 + diff);
  col += env * (0.48 + 0.68 * fresnel) * brushed;
  col += vec3(1.0, 1.0, 0.99) * (specL * 2.3 + specR * 2.0 + specS * 2.1);
  col += vec3(0.95, 0.97, 1.0) * (anisoL * 0.92 + anisoR * 0.82 + anisoS * 0.76);

  // Subtle matte paper bounce on underside of rim
  float underside = clamp(-n.y, 0.0, 1.0) * smoothstep(0.07, 0.13, lp.y);
  col += vec3(0.50, 0.53, 0.55) * underside * 0.28;

  float tipAO = smoothstep(0.0, 0.07, p.y) * 0.42 + 0.58;
  col *= tipAO;

  col = col / (col + vec3(0.72));
  return pow(max(col, 0.0), vec3(1.08));
}

// Physically inspired, heavily blurred neutral-gray area-light shadow on matte paper!
// Darkest & tightest right at the pinpoint tip, getting progressively blurrier and softer toward outer edges!
float computeBlurredGrayShadow(vec2 xz, vec2 posXZ, float tiltX, float tiltZ, vec3 sunDir) {
  const float S = 0.31;

  // Project 3 key heights of the spinning top along sunDir onto the y=0 paper plane
  // (automatically tracks live wandering posXZ & gyroscopic precession tilt!)
  vec3 wTip  = topLocalToWorld(vec3(0.0, 0.04 * S, 0.0), posXZ, tiltX, tiltZ);
  vec3 wRim  = topLocalToWorld(vec3(0.0, 0.43 * S, 0.0), posXZ, tiltX, tiltZ);
  vec3 wNeck = topLocalToWorld(vec3(0.0, 0.88 * S, 0.0), posXZ, tiltX, tiltZ);
  vec3 wCap  = topLocalToWorld(vec3(0.0, 1.34 * S, 0.0), posXZ, tiltX, tiltZ);

  vec2 sunSlope = sunDir.xz / max(sunDir.y, 0.25);
  vec2 pTip  = wTip.xz  - sunSlope * wTip.y;
  vec2 pRim  = wRim.xz  - sunSlope * wRim.y;
  vec2 pNeck = wNeck.xz - sunSlope * wNeck.y;
  vec2 pCap  = wCap.xz  - sunSlope * wCap.y;

  // 1) Pinpoint contact occlusion directly under the touching steel tip (deepest, tightest blur)
  float dTip = length(xz - posXZ);
  float contactDark = 0.96 * exp(-dTip * dTip / (2.0 * 0.036 * 0.036));

  // 2) Main disc body shadow — rich dark-to-light heavily blurred multi-sigma Gaussian gradient
  vec2 sunAxis = normalize(sunSlope + vec2(1e-4));
  vec2 sunPerp = vec2(-sunAxis.y, sunAxis.x);
  vec2 relRim = xz - pRim;
  vec2 rimLocal = vec2(dot(relRim, sunAxis) * 0.80, dot(relRim, sunPerp));
  float dRim2 = dot(rimLocal, rimLocal);

  float discInner = 0.68 * exp(-dRim2 / (2.0 * 0.145 * 0.145));
  float discMid   = 0.50 * exp(-dRim2 / (2.0 * 0.260 * 0.260));
  float discOuter = 0.26 * exp(-dRim2 / (2.0 * 0.435 * 0.435));

  // 3) Tall stem cast shadow — rich near base, progressively wider & softer blur toward far tip!
  vec2 seg = pCap - pRim;
  float segLen2 = max(dot(seg, seg), 1e-4);
  float u = clamp(dot(xz - pRim, seg) / segLen2, 0.0, 1.0);
  vec2 closest = pRim + seg * u;
  float sigma = mix(0.088, 0.285, u);
  float dSeg2 = dot(xz - closest, xz - closest);
  float stemBlur = mix(0.52, 0.18, u) * exp(-dSeg2 / (2.0 * sigma * sigma));

  // Secondary grounded ambient shadow pool directly below the bell
  float dUnder = length(xz - (posXZ * 0.50 + pRim * 0.50));
  float ambientPool = 0.40 * exp(-dUnder * dUnder / (2.0 * 0.215 * 0.215));

  // Smooth exponential saturation curve: deep dark center tapering smoothly to ultra-soft gray mist
  float raw = contactDark + discInner + discMid + discOuter + stemBlur + ambientPool;
  return clamp(1.0 - exp(-raw * 1.25), 0.0, 0.88);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;

  vec2 topPos;
  float tiltX, tiltZ;
  getTopMotion(uTime, topPos, tiltX, tiltZ);

  // Unified 3D Tabletop Camera (moving mouse orbits blueprint paper + spinning top + blurred gray shadow together!)
  float yaw = -0.24 + uMouse.x * 0.42 + uScroll * 0.22;
  float pitch = 0.43 - uMouse.y * 0.14;
  float camDist = 4.25 - uScroll * 0.18;

  vec3 target = vec3(topPos.x * 0.22, 0.18, topPos.y * 0.22);
  vec3 ro = target + vec3(
    sin(yaw) * cos(pitch) * camDist,
    sin(pitch) * camDist,
    cos(yaw) * cos(pitch) * camDist
  );
  ro.y = max(ro.y, 0.88);

  vec3 fwd = normalize(target - ro);
  vec3 right = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, fwd);
  vec3 rd = normalize(fwd * 2.15 + uv.x * right + uv.y * up);

  vec3 bgPaper = vec3(0.938, 0.942, 0.928);
  vec3 col = bgPaper;

  // Ground plane y = 0 analytical hit + conservative Lipschitz-exact raymarch for spinning top
  float tPlane = (rd.y < -0.001) ? (-ro.y / rd.y) : 1e5;
  float tTop = 1e5;
  {
    float t = 0.0;
    float maxT = min(tPlane, 12.0);
    for (int i = 0; i < 110; i++) {
      vec3 p = ro + rd * t;
      float h = sdInceptionTop(p, topPos, tiltX, tiltZ);
      if (h < 0.0005) {
        tTop = t;
        break;
      }
      t += h * 0.72;
      if (t > maxT) break;
    }
  }

  // Sunlight casting soft blurred gray shadow forward-left (matching the reference photo's lighting direction!)
  vec3 sunDir = normalize(vec3(0.36, 0.76, -0.54));

  if (tTop < tPlane && tTop < 12.0) {
    vec3 p = ro + rd * tTop;
    col = shadeTop(p, rd, topPos, tiltX, tiltZ, uTime);
  } else if (tPlane < 24.0) {
    vec3 p = ro + rd * tPlane;

    vec2 sheetXZ = p.xz * rot(0.40);
    vec2 paperUv = sheetXZ * 0.215 + 0.5;

    // Shallow optical Depth-of-Field on the 3D blueprint paper
    float focusDist = length(ro - vec3(topPos.x, 0.08, topPos.y));
    float dofBlur = clamp(abs(tPlane - focusDist) * 0.65, 0.0, 2.75);
    vec3 paper = textureLod(uPaper, paperUv, dofBlur).rgb;

    // Diagonal window sunlight beam softly illuminating the matte drafting sheet
    float sunStripe = exp(-pow((p.x * 0.72 + p.z * 0.42 - 0.12) * 0.60, 2.0));
    vec3 coolAmbient = vec3(0.895, 0.908, 0.918);
    vec3 warmDaylight = vec3(1.055, 1.052, 1.035);
    paper *= mix(coolAmbient, warmDaylight, 0.34 + 0.66 * sunStripe);

    // Rich, deeply shaded yet smoothly blurred neutral-gray cast shadow (progressively blurrier toward outer edges)
    float shadowAmt = computeBlurredGrayShadow(p.xz, topPos, tiltX, tiltZ, sunDir);
    vec3 darkGrayShadow = paper * vec3(0.20, 0.22, 0.25);
    paper = mix(paper, darkGrayShadow, shadowAmt);

    col = mix(paper, bgPaper, smoothstep(7.2, 16.0, tPlane));
  }

  fragColor = vec4(col, 1.0);
}
`;

export const InceptionTopCanvas: React.FC<InceptionTopCanvasProps> = ({ className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    let destroyed = false;
    let rafId = 0;
    let isVisible = true;

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: '180px' }
    );
    io.observe(canvas);

    const paperCanvas = createBlueprintPaperCanvas();
    const paperTex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, paperTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paperCanvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const anisoExt =
      gl.getExtension('EXT_texture_filter_anisotropic') ||
      gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
    if (anisoExt) {
      const maxAniso = gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
      gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(16, maxAniso));
    }
    gl.generateMipmap(gl.TEXTURE_2D);

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error('InceptionTop shader error:', gl.getShaderInfoLog(sh));
      }
      return sh;
    };

    const prog = gl.createProgram()!;
    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    const uRes = gl.getUniformLocation(prog, 'uRes');
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uMouse = gl.getUniformLocation(prog, 'uMouse');
    const uScroll = gl.getUniformLocation(prog, 'uScroll');
    const uPaper = gl.getUniformLocation(prog, 'uPaper');

    gl.useProgram(prog);
    gl.uniform1i(uPaper, 0);

    let targetMx = 0;
    let targetMy = 0;
    let mx = 0;
    let my = 0;
    let targetScroll = 0;
    let smoothScroll = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetMx = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth) * 2 - 1));
      targetMy = Math.max(-1, Math.min(1, (e.clientY / window.innerHeight) * 2 - 1));
    };
    const onPointerLeave = () => {
      targetMx = 0;
      targetMy = 0;
    };
    const onScroll = () => {
      const rect = canvas.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (window.innerHeight - rect.top) / (window.innerHeight + rect.height)));
      targetScroll = progress * 2 - 1;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const startTime = performance.now();

    const frame = (now: number) => {
      if (destroyed) return;
      rafId = requestAnimationFrame(frame);
      if (!isVisible) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      const w = Math.max(2, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(2, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }

      mx += (targetMx - mx) * 0.055;
      my += (targetMy - my) * 0.055;
      smoothScroll += (targetScroll - smoothScroll) * 0.065;

      gl.useProgram(prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, paperTex);
      gl.uniform2f(uRes, w, h);
      gl.uniform1f(uTime, (now - startTime) * 0.001);
      gl.uniform2f(uMouse, mx, my);
      gl.uniform1f(uScroll, smoothScroll);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
      gl.deleteTexture(paperTex);
      gl.deleteProgram(prog);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-label="설계도면 종이 위에서 무한히 회전하는 인셉션 금속 팽이와 3D 카메라 인터랙션"
      className={`block h-full w-full ${className}`}
    />
  );
};
