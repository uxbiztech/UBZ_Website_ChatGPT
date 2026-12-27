// Procedural Web Audio ocean soundscape preserved from the original UXBIZTECH experience.
export class OceanSound {
  private wanted = false;
  private progress = 0;
  private t = 0;
  private version = 0;
  private next = 0;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer: number | undefined;
  private surge?: [AudioParam, AudioParam];
  private left?: [AudioParam, AudioParam];
  private right?: [AudioParam, AudioParam];
  private spray?: [AudioParam, AudioParam];
  private deep?: [AudioParam, AudioParam];

  private _build(ctx: AudioContext) {
    const master = (this.master = ctx.createGain());
    master.gain.value = 0;
    master.connect(ctx.destination);

    const rate = 24000;
    const n = 11 * rate + 1729;
    const overlap = 3072;
    const bed = ctx.createBuffer(2, n, rate);
    const white = new Float32Array(n + overlap);
    for (let i = 0; i < white.length; ++i) white[i] = Math.random() * 2 - 1;

    for (let c = 0; c < 2; ++c) {
      const samples = bed.getChannelData(c);
      let a = 0,
        b = 0,
        d = 0;
      for (let i = 0; i < white.length; ++i) {
        const w = white[i] * 0.56 + (Math.random() * 2 - 1) * 0.8285;
        a = 0.99765 * a + 0.099046 * w;
        b = 0.963 * b + 0.2965164 * w;
        d = 0.57 * d + 1.0526913 * w;
        const v = (a + b + d + 0.1848 * w) * 0.165;
        if (i < overlap) samples[n - overlap + i] = v;
        else if (i < n) samples[i - overlap] = v;
        else {
          const j = i - overlap;
          const angle = ((i - n) / overlap) * Math.PI * 0.5;
          samples[j] = v * Math.cos(angle) + samples[j] * Math.sin(angle);
        }
      }
    }

    const layer = (
      start: number,
      speed: number,
      lo: number,
      hi: number,
      pan: number
    ): [AudioParam, AudioParam] => {
      const src = ctx.createBufferSource();
      const hp = ctx.createBiquadFilter();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      src.buffer = bed;
      src.loop = true;
      src.playbackRate.value = speed;
      hp.type = 'highpass';
      hp.frequency.value = lo;
      hp.Q.value = -0.8;
      lp.type = 'lowpass';
      lp.frequency.value = hi;
      lp.Q.value = -0.9;
      gain.gain.value = 0;
      src.connect(hp).connect(lp).connect(gain);
      if (pan && ctx.createStereoPanner) {
        const stereo = ctx.createStereoPanner();
        stereo.pan.value = pan;
        gain.connect(stereo).connect(master);
      } else {
        gain.connect(master);
      }
      src.start(0, start);
      return [gain.gain, lp.frequency];
    };

    this.surge = layer(0, 0.86, 47, 280, 0);
    this.left = layer(2.67, 1.02, 165, 1350, -0.43);
    this.right = layer(6.42, 0.95, 228, 1620, 0.45);
    this.spray = layer(4.05, 1.12, 1260, 5400, 0.08);
    this.deep = layer(8.15, 0.77, 78, 525, -0.14);
  }

  async enable() {
    window.clearTimeout(this.timer);
    const revision = ++this.version;
    this.wanted = true;
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        this.ctx = new AudioCtor({ latencyHint: 'playback' });
        this._build(this.ctx);
      }
      const ctx = this.ctx;
      const ready = ctx.resume();
      this.next = 0;
      this.update(this.progress, this.t);
      if (this.master) {
        this.master.gain.cancelScheduledValues(ctx.currentTime);
        this.master.gain.setTargetAtTime(0.59, ctx.currentTime, 0.13);
      }
      await ready;
    } catch (error) {
      if (revision === this.version) {
        this.wanted = false;
        if (this.ctx) this.ctx.close().catch(() => {});
        this.ctx = null;
        throw error;
      }
    }
  }

  disable() {
    this.wanted = false;
    const revision = ++this.version;
    const ctx = this.ctx;
    window.clearTimeout(this.timer);
    if (!ctx || ctx.state === 'closed' || !this.master) return;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setTargetAtTime(0, ctx.currentTime, 0.042);
    this.timer = window.setTimeout(() => {
      if (revision === this.version && !this.wanted && ctx.state !== 'closed') {
        ctx.suspend().catch(() => {});
      }
    }, 355);
  }

  update(progress: number, timeSeconds: number) {
    this.progress = progress;
    this.t = timeSeconds;
    if (
      !this.wanted ||
      !this.ctx ||
      !this.surge ||
      !this.left ||
      !this.right ||
      !this.spray ||
      !this.deep
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    if (now < this.next) return;
    this.next = now + 0.033;

    const smooth = (x: number, a: number, b: number) => {
      const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return u * u * (3 - 2 * u);
    };
    const sin = Math.sin;
    const t = timeSeconds;
    const p = t / 6.73 + 0.078 * sin(0.29 * t) + 0.041 * sin(0.84 * t) + 0.018;
    const q = t / 8.97 + 0.089 * sin(0.23 * t + 1) + 0.035 * sin(0.61 * t) + 0.46;
    const phase = (x: number) => x - Math.floor(x);
    const breakAt = (x: number) => smooth(x, 0, 0.126) * (1 - smooth(x, 0.136, 0.875));
    const lip = (x: number) => smooth(x, 0.04, 0.127) * (1 - smooth(x, 0.14, 0.48));
    const a = breakAt(phase(p)) * (0.83 + 0.17 * sin(0.46 * t + 1.4));
    const b = breakAt(phase(q)) * (0.84 + 0.16 * sin(0.36 * t + 0.3));
    const fizz =
      (0.65 * lip(phase(p)) + 0.45 * lip(phase(q))) *
      (0.87 + 0.07 * sin(t * 7.3) + 0.06 * sin(t * 13.65));

    const depth = smooth(progress, 0.118, 0.37);
    const tail = 1 - 0.985 * smooth(progress, 0.58, 0.963);
    const surface = (1 - depth) * tail;

    const mix = (layer: [AudioParam, AudioParam], volume: number, cutoff: number) => {
      layer[0].setTargetAtTime(volume, now, 0.082);
      layer[1].setTargetAtTime(cutoff, now, 0.12);
    };

    mix(this.surge, (0.235 + 0.1 * a + 0.079 * b) * tail * (1 - 0.47 * depth), (319 + 84 * a + 58 * b) * (1 - 0.56 * depth));
    mix(this.left, (0.063 + 0.32 * a) * surface, (1120 + 1380 * a) * (1 - 0.71 * depth));
    mix(this.right, (0.085 + 0.275 * b) * surface, (1320 + 1630 * b) * (1 - 0.71 * depth));
    mix(this.spray, (0.012 + 0.199 * fizz + 0.036 * a) * surface, 3920 + 2420 * fizz);
    mix(
      this.deep,
      depth * tail * (0.104 + 0.033 * sin(0.91 * t) + 0.017 * sin(2.04 * t)),
      410 + 122 * sin(t * 0.61) + 68 * sin(1.13 * t)
    );
  }

  destroy() {
    this.disable();
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
  }
}
