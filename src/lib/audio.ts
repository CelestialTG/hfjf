/* ------------------------------------------------------------------ */
/* Original synthesized ambience via WebAudio: soft winter wind,      */
/* fireplace crackle and distant original bells. No external audio,   */
/* no autoplay — the engine only starts after an explicit user toggle.*/
/* ------------------------------------------------------------------ */

class WinterAmbience {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private windGain: GainNode | null = null;
  private crackleTimer: number | null = null;
  private bellTimer: number | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  playing = false;

  private buildGraph() {
    const ctx = new AudioContext();
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -24;
    comp.ratio.value = 6;
    this.master.connect(comp).connect(ctx.destination);

    // shared noise buffer (2.5s of white noise, looped)
    const len = Math.floor(ctx.sampleRate * 2.5);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;

    // --- wind: looped noise through a slowly wandering lowpass ---
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = buf;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 420;
    windFilter.Q.value = 0.6;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 160;
    lfo.connect(lfoGain).connect(windFilter.frequency);
    const lfo2 = ctx.createOscillator();
    lfo2.frequency.value = 0.043;
    const lfo2Gain = ctx.createGain();
    lfo2Gain.gain.value = 0.02;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.16;
    lfo2.connect(lfo2Gain).connect(this.windGain.gain);
    windSrc.connect(windFilter).connect(this.windGain).connect(this.master);
    windSrc.start();
    lfo.start();
    lfo2.start();
  }

  private scheduleCrackle() {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const fire = () => {
      if (!this.playing) return;
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1200 + Math.random() * 2200;
      bp.Q.value = 1.4;
      const g = ctx.createGain();
      const amp = 0.02 + Math.random() * 0.09;
      const dur = 0.015 + Math.random() * 0.05;
      const offset = Math.random() * 2;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(bp).connect(g).connect(this.master!);
      src.start(t, offset, dur + 0.05);
      // occasional double-crackle for realism
      if (Math.random() < 0.35) {
        const t2 = t + 0.03 + Math.random() * 0.05;
        const g2 = ctx.createGain();
        g2.gain.setValueAtTime(amp * 0.6, t2);
        g2.gain.exponentialRampToValueAtTime(0.0001, t2 + dur);
        bp.connect(g2).connect(this.master!);
      }
      this.crackleTimer = window.setTimeout(fire, 70 + Math.random() * 650);
    };
    fire();
  }

  private scheduleBells() {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const scale = [659.25, 783.99, 880.0, 987.77, 1174.66, 1318.51]; // E G A B D E (original melody notes)
    const ring = () => {
      if (!this.playing) return;
      const t = ctx.currentTime + 0.05;
      const f = scale[Math.floor(Math.random() * scale.length)];
      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      if (pan) { pan.pan.value = (Math.random() * 2 - 1) * 0.6; pan.connect(this.master!); }
      const out: AudioNode = pan ?? this.master!;
      const partials: Array<[number, number]> = [[1, 0.5], [2.76, 0.22], [5.4, 0.08]];
      for (const [mult, amp] of partials) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f * mult;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(amp * 0.06, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + lerp(1.8, 0.8, mult / 5.4));
        osc.connect(g).connect(out);
        osc.start(t);
        osc.stop(t + 2);
      }
      this.bellTimer = window.setTimeout(ring, 4500 + Math.random() * 9000);
    };
    this.bellTimer = window.setTimeout(ring, 1800);
  }

  async start(volume = 0.8) {
    if (!this.ctx) this.buildGraph();
    const ctx = this.ctx!;
    await ctx.resume();
    this.playing = true;
    this.master!.gain.cancelScheduledValues(ctx.currentTime);
    this.master!.gain.linearRampToValueAtTime(volume * 0.9, ctx.currentTime + 1.2);
    if (this.crackleTimer === null) this.scheduleCrackle();
    if (this.bellTimer === null) this.scheduleBells();
  }

  async stop() {
    if (!this.ctx || !this.master) { this.playing = false; return; }
    const ctx = this.ctx;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
    this.playing = false;
    if (this.crackleTimer) { clearTimeout(this.crackleTimer); this.crackleTimer = null; }
    if (this.bellTimer) { clearTimeout(this.bellTimer); this.bellTimer = null; }
    window.setTimeout(() => { if (!this.playing) void ctx.suspend(); }, 700);
  }

  setVolume(v: number) {
    if (!this.ctx || !this.master || !this.playing) return;
    this.master.gain.linearRampToValueAtTime(v * 0.9, this.ctx.currentTime + 0.25);
  }
}

function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }

export const ambience = new WinterAmbience();
