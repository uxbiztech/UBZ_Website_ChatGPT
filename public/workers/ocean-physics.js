// Deep-water gravity waves in a 160 m periodic patch. Each update returns
// an RGBA float texture containing displacement (x, y, z) and white water.
class OceanWaves {
  constructor() {
    const tau = 2 * Math.PI, spacing = tau / 160;
    let seed = 0x4217026b;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return (seed + 0.5) / 4294967296;
    };
    const field = new Float64Array(128 * 128 * 2);
    // Fetch-limited JONSWAP spectrum converted from frequency to a 2D
    // wavenumber density. Shorter waves have broader angular spreading.
    function addSea(length, direction, spread, peak, rms, cut) {
      const kp = tau / length, dx = Math.sin(direction), dz = Math.cos(direction);
      const band = new Float64Array(field.length);
      let variance = 0;
      for (let z = -60; z <= 60; z++) for (let x = -60; x <= 60; x++) {
        const r = Math.sqrt(x * x + z * z);
        if (r === 0 || r >= 60) continue;
        const i = ((z & 127) * 128 + (x & 127)) * 2;
        const k = r * spacing, ratio = k / kp;
        const sharp = (Math.sqrt(ratio) - 1) / (ratio > 1 ? 0.09 : 0.07);
        const width = Math.min(0.85, spread * Math.pow(Math.max(1, ratio), 0.33));
        const alignment = (x * dx + z * dz) / r;
        const angular = Math.exp((alignment - 1) / (width * width)) / width;
        const density = angular * Math.pow(ratio, -4)
          * Math.exp(-1.25 / (ratio * ratio) - Math.pow(k / cut, 4))
          * Math.pow(peak, Math.exp(-0.5 * sharp * sharp));
        const a = Math.sqrt(-Math.log(random()) * density), phase = tau * random();
        band[i] = a * Math.cos(phase);
        band[i + 1] = a * Math.sin(phase);
        variance += 2 * a * a;
      }
      const gain = rms / Math.sqrt(variance);
      for (let i = 0; i < band.length; i++) field[i] += band[i] * gain;
    }
    addSea(42, 0.34, 0.24, 4.4, 0.68, 0.7);
    addSea(13, -0.16, 0.47, 2.2, 0.235, 1.56);

    const omega = [], radii = new Map(), modes = [];
    // Store independent conjugate pairs. Modes sharing |k| share a clock.
    for (let z = 0; z < 60; z++) for (let x = z ? -59 : 1; x < 60; x++) {
      const r2 = x*x + z*z;
      if (r2 >= 3600) continue;
      const r = Math.sqrt(r2), k = r * spacing;
      if (!radii.has(r2)) {
        radii.set(r2, omega.length * 2);
        omega.push(Math.sqrt(9.81 * k));
      }
      const i = (z * 128 + (x & 127)) * 2;
      const j = (((-z) & 127) * 128 + ((-x) & 127)) * 2;
      const choppy = 1.25 / Math.sqrt(1 + 0.16 * k * k);
      modes.push(i * 2, j * 2, radii.get(r2),
        field[i] + field[j], field[i+1] + field[j+1],
        field[i+1] - field[j+1], field[j] - field[i],
        choppy * x / r, choppy * z / r, choppy * k);
    }
    this.modes = Float32Array.from(modes);
    this.omega = Float64Array.from(omega);
    this.phase = new Float32Array(omega.length * 2);
    this.bitrev = new Int32Array(128);
    this.twiddle = new Float32Array(128);
    for (let i = 0; i < 128; i++) {
      let rev = 0;
      for (let j = 0; j < 7; j++) rev = (rev << 1) | ((i >> j) & 1);
      this.bitrev[i] = rev * 512;
      if (i < 64) {
        this.twiddle[2*i] = Math.cos(i * tau / 128);
        this.twiddle[2*i+1] = Math.sin(i * tau / 128);
      }
    }
    this.spectrum = new Float32Array(128 * 128 * 4);
    this.scratch = new Float32Array(this.spectrum.length);
    this.output = new Float32Array(this.spectrum.length);
    this.froth = new Float32Array(128 * 128);
    this.lastTime = NaN;
  }

  // Radix-2 decimation in frequency. The row pass transposes while
  // undoing the bit reversal so both axes have contiguous butterflies.
  transform(input, result) {
    const tw = this.twiddle, rev = this.bitrev;
    for (let row = 0; row < 128; row++) {
      const base = row * 512, end = base + 512;
      for (let half = 256, step = 2; half >= 4; half >>= 1, step <<= 1) {
        for (let start = base; start < end; start += half*2) {
          for (let i = start, q = 0; i < start+half; i += 4, q += step) {
            const j = i+half, c = tw[q], s = tw[q+1];
            const ar = input[i], ai = input[i+1], br = input[j], bi = input[j+1];
            const cr = input[i+2], ci = input[i+3], dr = input[j+2], di = input[j+3];
            input[i] = ar+br; input[i+1] = ai+bi;
            input[j] = (ar-br)*c - (ai-bi)*s; input[j+1] = (ar-br)*s + (ai-bi)*c;
            input[i+2] = cr+dr; input[i+3] = ci+di;
            input[j+2] = (cr-dr)*c - (ci-di)*s; input[j+3] = (cr-dr)*s + (ci-di)*c;
          }
        }
      }
      for (let i = base, x = 0; i < end; i += 4, x++) {
        const p = rev[x] + row * 4;
        result[p] = input[i]; result[p+1] = input[i+1];
        result[p+2] = input[i+2]; result[p+3] = input[i+3];
      }
    }
  }

  step(time, dt) {
    const a = this.spectrum, m = this.modes, w = this.omega, ph = this.phase;
    for (let i = 0; i < w.length; i++) {
      ph[2*i] = Math.cos(w[i] * time);
      ph[2*i+1] = Math.sin(w[i] * time);
    }
    a.fill(0);
    // Two complex transforms hold four real functions: height + i times
    // compression, and horizontal orbital displacement in X + iZ.
    for (let p = 0; p < m.length; p += 10) {
      const i = m[p], j = m[p+1], q = m[p+2], c = ph[q], s = ph[q+1];
      const re = m[p+3]*c + m[p+4]*s, im = m[p+5]*c + m[p+6]*s;
      const x = m[p+7], z = m[p+8], k = m[p+9];
      a[i] = re-k*im; a[i+1] = im+k*re;
      a[j] = re+k*im; a[j+1] = -im+k*re;
      a[i+2] = -z*re - x*im; a[i+3] = x*re - z*im;
      a[j+2] = z*re - x*im; a[j+3] = -x*re - z*im;
    }
    this.transform(a, this.scratch);
    this.transform(this.scratch, a);
    const foam = this.froth, result = this.output;
    const decay = Math.exp(-dt / 1.08);
    // Backtrace the surface drift over the moving Lagrangian grid.
    const sx = 0.26 * dt / 1.25, sz = 0.87 * dt / 1.25;
    for (let z = 0; z < 128; z++) {
      const line = z*128, prev = ((z-1)&127)*128, next = ((z+1)&127)*128;
      for (let x = 0; x < 128; x++) {
        const n = line+x, p = 4*n;
        const l = (x-1)&127, left = (line+l)*4, right = (line+((x+1)&127))*4;
        const top = (prev+x)*4, bottom = (next+x)*4;
        const xx = (a[right+2]-a[left+2]) * 0.4, zx = (a[right+3]-a[left+3]) * 0.4;
        const xz = (a[bottom+2]-a[top+2]) * 0.4, zz = (a[bottom+3]-a[top+3]) * 0.4;
        // det(I + grad(D)), using spectral divergence for the trace.
        const jacobian = 1 - a[p+1] + xx*zz - zx*xz;
        const breaking = Math.min(1, Math.max(0, (0.48 - jacobian) / 0.26));
        const prior = (foam[n]*(1-sx) + foam[line+l]*sx)*(1-sz)
                    + (foam[prev+x]*(1-sx) + foam[prev+l]*sx)*sz;
        result[p] = a[p+2]; result[p+1] = a[p]; result[p+2] = a[p+3];
        result[p+3] = Math.max(prior*decay, breaking*breaking*(3-2*breaking));
      }
    }
    for (let i = 0; i < foam.length; i++) foam[i] = result[i*4+3];
  }

  update(t) {
    const dt = t - this.lastTime;
    if (!(dt >= 0) || dt > 0.7) {
      this.froth.fill(0);
      for (let i = 6; i >= 0; i--) this.step(t - i * 0.2, 0.2);
    } else if (dt > 0) this.step(t, dt);
    this.lastTime = t;
    return this.output;
  }
}

// Two periodic wind-wave spectra. Two inverse transforms carry the x/z
// slopes and a third carries 16 m band height (m) and crest compression.
class Ripples {
  constructor() {
    const N = 128, tau = Math.PI * 2;
    this.data = new Uint8Array(4 * N * N);
    this.heights = new Float32Array(2 * N * N);
    this.hr = new Float32Array(N * N);
    this.hi = new Float32Array(N * N);
    this.re = new Float32Array(N * N);
    this.im = new Float32Array(N * N);
    const rev = new Uint8Array(N);
    this.cos = new Float32Array(N / 2);
    this.sin = new Float32Array(N / 2);
    for (let i = 0; i < N; ++i) {
      rev[i] = (rev[i >> 1] >> 1) | ((i & 1) << 6);
      if (i < N / 2) {
        this.cos[i] = Math.cos(tau * i / N);
        this.sin[i] = Math.sin(tau * i / N);
      }
    }
    let state = 62519173;
    const rand = () => {
      state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
      return ((state >>> 0) + 0.5) / 4294967296;
    };
    const band = (size, target, low, angle, spread) => {
      let energy = 0;
      const index = [], terms = [];
      // Each pair k,-k shares a frequency. C(t) = A exp(-iwt) + B exp(iwt).
      // A and B are independent directional waves with random phases.
      for (let j = 0; j < 64; j++) for (let i = j ? -63 : 1; i < 64; i++) {
        const r = Math.hypot(i,j);
        if (r < low * .55 || r >= 63) continue;
        const dx = i / r, dz = j / r, k = tau*r/size;
        const alignment = dx*Math.sin(angle) + dz*Math.cos(angle);
        const roll = Math.min(1, (63-r)/19);
        // Equilibrium slope variance per octave with a smooth band limit.
        const scale = Math.exp(-.5 * (low/r)**4) * roll*roll*(3-2*roll) / r;
        const directional = d => .012 + Math.max(0,d)**spread + .038*Math.max(0,-d)**2;
        const a = scale * Math.sqrt(-Math.log(rand()) * directional(alignment));
        const b = scale * Math.sqrt(-Math.log(rand()) * directional(-alignment));
        const pa = tau * rand(), pb = tau * rand();
        const ar = a*Math.cos(pa), ai = a*Math.sin(pa);
        const br = b*Math.cos(pb), bi = b*Math.sin(pb);
        energy += 2 * (a*a + b*b);
        index.push(rev[j]*N + rev[i&127], rev[-j&127]*N + rev[-i&127]);
        // Angular dispersion for deep water, including surface tension.
        terms.push(Math.sqrt(9.81*k + .000074*k*k*k), dx, dz,
                   ar+br, ai-bi, ai+bi, br-ar, 1/k);
      }
      const factor = target / Math.sqrt(energy);
      for (let i = 0; i < terms.length; i+=8)
        for (let n = 3; n <= 6; n++) terms[i+n] *= factor;
      return {index: new Uint16Array(index), terms: new Float32Array(terms)};
    };
    this.bands = [band(16, .14, 5.7, .29, 4.2), band(2, .09, 6.9, .22, 2.65)];
  }

  transform(re,im) {
    const cos = this.cos, sin = this.sin;
    // The spectrum was written bit-reversed in both axes. Transform all
    // rows first, then run each column butterfly across an entire row.
    for (let step=1; step<128; step*=2) {
      const delta = 64/step;
      for (let off=0; off<16384; off+=step*2) {
        for (let i=off, t=0; i<off+step; i++, t+=delta) {
          const j=i+step, c=cos[t], s=sin[t];
          const r=re[j]*c-im[j]*s, p=im[j]*c+re[j]*s;
          re[j]=re[i]-r; im[j]=im[i]-p;
          re[i]+=r; im[i]+=p;
        }
      }
    }
    for (let step=128; step<16384; step*=2) {
      const delta = 8192/step;
      for (let off=0; off<16384; off+=step*2) {
        for (let row=off, t=0; row<off+step; row+=128, t+=delta) {
          const c=cos[t], s=sin[t];
          for (let i=row; i<row+128; ++i) {
            const j=i+step;
            const r=re[j]*c-im[j]*s, p=im[j]*c+re[j]*s;
            re[j]=re[i]-r; im[j]=im[i]-p;
            re[i]+=r; im[i]+=p;
          }
        }
      }
    }
  }

  update(t) {
    const re=this.re, im=this.im, data=this.data;
    const hr=this.hr, hi=this.hi, heights=this.heights;
    hr.fill(0); hi.fill(0);
    for (let b=0; b<2; b++) {
      const {index, terms:f} = this.bands[b];
      re.fill(0); im.fill(0);
      for (let a=0, n=0; a<f.length; a+=8, n+=2) {
        const phase=f[a]*t, c=Math.cos(phase), s=Math.sin(phase);
        const x=f[a+1], z=f[a+2];
        const r=f[a+3]*c+f[a+4]*s, p=f[a+5]*c+f[a+6]*s;
        const i=index[n], j=index[n+1];
        re[i]=x*r-z*p; im[i]=x*p+z*r;
        re[j]=x*r+z*p; im[j]=z*r-x*p;
        if (b===0) {
          // The slope coefficient r+ip = i |k| H, so H=(p-ir)/|k|.
          // Pack H and |k| H into the real and imaginary spatial fields.
          const invK=f[a+7];
          hr[i]=p*invK+r; hi[i]=p-r*invK;
          hr[j]=p*invK-r; hi[j]=p+r*invK;
        }
      }
      this.transform(re,im);
      for (let i=0, j=2*b; i<16384; ++i, j+=4) {
        data[j]   = Math.min(255, Math.max(0, 128.5 + 240*re[i]));
        data[j+1] = Math.min(255, Math.max(0, 128.5 + 240*im[i]));
      }
    }
    this.transform(hr,hi);
    for (let i=0; i<16384; ++i) {
      heights[2*i]=hr[i];
      heights[2*i+1]=hi[i];
    }
    return data;
  }
}

const swells=new OceanWaves(), ripples=new Ripples();
onmessage=function({data}){
  const time=data;
  const waves=swells.update(time).slice(), detail=ripples.update(time).slice();
  const heights=ripples.heights.slice();
  postMessage({time,waves,detail,heights}, [waves.buffer,detail.buffer,heights.buffer]);
}
