/* The courtyard • live sound design. No audio files, timers for ambience or microphone. */
(() => {
  'use strict';
  const clip = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
  const rand = (a, b) => a + Math.random() * (b - a);
  const panAt = p => clip(Number(p) || 0, -1, 1);
  const quiet = 0.00001;
  const spacing = {step: .1, chirp: .36, pet: .42, wing: .12, spark: .065,
    ignite: .42, water: .14, bridge: .65, discover: .86};

  class CourtSound {
    constructor() {
      this.ctx = null;
      this.enabled = this.paused = false;
      this.env = {water: .24, wind: .32, near: .55, night: 0};
      this.rev = 0;
      this.last = Object.create(null);
      this.nextMix = this.birdAt = this.dropAt = 0;
      this.foot = 1;
    }

    _gain(level, to) {
      const g = this.ctx.createGain();
      g.gain.value = level;
      if (to) g.connect(to);
      return g;
    }
    _pan(p, to) {
      if (!this.ctx.createStereoPanner) return to;
      const n = this.ctx.createStereoPanner();
      n.pan.value = panAt(p);
      n.connect(to);
      return n;
    }
    _filter(type, freq, q, to) {
      const f = this.ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      f.connect(to);
      return f;
    }

    _init() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      const c = this.ctx = new AC();
      this.out = this._gain(0, c.destination);
      this.effects = this._gain(.92, this.out);
      // Quiet, unequal reflections from the courtyard's two stone walls.
      for (const [pan, time, level] of [[-.64,.093,.155],[.6,.157,.119]]) {
        const delay = c.createDelay(.25);
        delay.delayTime.value = time;
        this.effects.connect(delay);
        const wall = this._filter('lowpass', 2650, -.6, this._gain(level, this._pan(pan, this.out)));
        delay.connect(wall);
        wall.connect(this._gain(.24, delay));
      }
      // One short stereo noise field shared by every stream, wing and footfall.
      // Decorrelated offsets and rates keep the layers from phasing together.
      const noise = this.noise = c.createBuffer(2, 24000 * 5, 24000);
      for (let k = 0; k < 2; k++) {
        const channel = noise.getChannelData(k);
        for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1;
      }
      // Keep the loudest waterfall well below a nearby dragon and a teacher's voice.
      const landscape = this._gain(.46, this.out);
      const bed = (type, freq, q, rate, pan) => {
        const trim = this._gain(0, pan ? this._pan(pan, landscape) : landscape);
        const f = this._filter(type, freq, q, trim);
        const src = c.createBufferSource();
        src.buffer = noise;
        src.loop = true;
        src.playbackRate.value = rate;
        src.connect(f);
        src.start(0, rand(0, 4));
        return {volume: trim.gain, hz: f.frequency};
      };
      this.air = bed('lowpass', 205, -.6, .82, 0);
      this.leaves = bed('bandpass', 1550, .73, 1.13, -.34);
      this.falls = bed('bandpass', 680, .57, .94, .23);
      this.foam = bed('bandpass', 2650, .85, 1.04, .37);
      this.nextMix = 0;
      this.birdAt = c.currentTime + rand(2.5, 6);
      this.dropAt = c.currentTime + .5;
      this.last = Object.create(null);
      return true;
    }

    async enable() {
      try {
        if ((!this.ctx || this.ctx.state === 'closed') && !this._init()) return false;
        this.enabled = true;
        return await this._switch();
      } catch (_) {
        this.enabled = false;
        return false;
      }
    }
    disable() {
      this.enabled = false;
      this._switch();
    }
    pause(on = true) {
      this.paused = !!on;
      this._switch();
    }
    async _switch() {
      const c = this.ctx;
      if (!c || c.state === 'closed') return false;
      const rev = ++this.rev;
      clearTimeout(this.stopTimer);
      const on = this.enabled && !this.paused;
      if (!on) {
        this.out.gain.setTargetAtTime(0, c.currentTime, .012);
        this.stopTimer = setTimeout(() => {
          if (this.rev === rev && c.state === 'running') c.suspend().catch(() => {});
        }, 85);
        return this.enabled;
      }
      try {
        // Call resume synchronously inside the original user gesture.
        await c.resume();
        if (rev !== this.rev) return this.enabled;
        this.nextMix = 0;
        this.update();
        this.out.gain.setTargetAtTime(.78, c.currentTime, .055);
        return true;
      } catch (_) {
        if (rev === this.rev) this.enabled = false;
        return false;
      }
    }

    update(input) {
      if (input) {
        for (const key in this.env) {
          if (Number.isFinite(input[key])) this.env[key] = clip(input[key]);
        }
      }
      if (!this.enabled || this.paused || !this.ctx) return;
      const t = this.ctx.currentTime;
      if (t < this.nextMix) return;
      this.nextMix = t + .12;
      const {wind, water, night} = this.env;
      const gust = .57 + .18 * Math.sin(t * .51) + .19 * Math.sin(t * .92 + 4) + .06 * Math.sin(t * 2.1);
      const flow = .89 + .07 * Math.sin(t * 1.9) + .04 * Math.sin(t * 3.3);
      const move = (p, n) => p.setTargetAtTime(n, t, .22);
      move(this.air.hz, 155 + 196 * gust + wind * 120);
      move(this.air.volume, .041 + (.072 + .166 * gust) * wind);
      move(this.leaves.hz, 840 + gust * 1130 - 240 * night);
      move(this.leaves.volume, .005 + wind * gust * .069);
      move(this.falls.volume, (.006 + water * .235) * flow);
      move(this.falls.hz, 550 + 410 * water);
      move(this.foam.volume, .002 + water * water * .071 * (1 - .3 * night));
      if (t > this.birdAt) {
        this.birdAt = t + rand(6.5, 16.5);
        if (night < .7 && water < .93) {
          const p = rand(-.83, .83), f = rand(1860, 2830);
          const v = .012 * (1 - .68 * night);
          this._voice(t, .14, .026, v, [f*.81,f*1.1,f,f*.7], p);
          this._voice(t+.21, .095, .02, v*.7, [f*.81,f*.97,f*.9], p-.055);
        }
      }
      if (t > this.dropAt) {
        this.dropAt = t + rand(.48, 2.54);
        if (water > .16) this._drop(t, rand(-.27,.74), .014 * Math.sqrt(water));
      }
    }

    _ramp(param, t, length, values) {
      param.setValueAtTime(values[0], t);
      for (let i = 1; i < values.length; i++) {
        param.exponentialRampToValueAtTime(values[i], t + length * i / (values.length - 1));
      }
    }
    _envelope(t, length, attack, volume, pan) {
      const g = this._gain(0, this._pan(pan, this.effects));
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(volume, t + attack);
      g.gain.exponentialRampToValueAtTime(volume * .35, t + attack + (length - attack) * .38);
      g.gain.exponentialRampToValueAtTime(quiet, t + length);
      return g;
    }
    _voice(t, length, attack, volume, pitches, pan, flutter = 0) {
      const osc = this.ctx.createOscillator();
      const g = this._envelope(t, length, attack, volume, pan);
      this._ramp(osc.frequency, t, length, pitches);
      if (flutter) {
        const mod = this.ctx.createOscillator();
        mod.frequency.value = flutter;
        mod.connect(this._gain(36, osc.detune));
        mod.start(t);
        mod.stop(t + length);
      }
      osc.connect(g);
      osc.start(t);
      osc.stop(t + length + .005);
    }
    _rush(t, length, attack, volume, start, end, pan, q = .72) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noise;
      const filter = this._filter('bandpass', start, q, this._envelope(t, length, attack, volume, pan));
      this._ramp(filter.frequency, t, length, [start, end]);
      src.connect(filter);
      src.start(t, rand(0, 2.7));
      src.stop(t + length + .005);
    }
    _drop(t, pan, v) {
      const f = rand(540, 1740);
      this._voice(t, .091, .003, v, [f*.6,f*1.1,f*1.52], pan);
    }
    _flake(t, pan, strength = 1) {
      const f = rand(1600, 3300);
      this._voice(t, rand(.115,.31), .003, .033 * strength, [f,f*.984], pan);
      this._voice(t, .119, .002, .009 * strength, [f*1.71,f*1.66], pan);
    }

    cue(name, pan = 0) {
      if (!this.enabled || this.paused || !this.ctx || this.ctx.state !== 'running' ||
          !Object.prototype.hasOwnProperty.call(spacing, name)) return;
      const t = this.ctx.currentTime + .005, p = panAt(pan);
      if (t - this.last[name] < spacing[name]) return;
      this.last[name] = t;
      const near = .58 + this.env.near * .42;
      switch (name) {
        case 'step': {
          const foot = p + (this.foot *= -1) * .105, k = rand(.77,1);
          this._voice(t,.14,.005,.059*k,[157*k,67,46],foot);
          this._rush(t,.115,.006,.21*k,510,185,foot);
          this._rush(t+.027,.123,.004,.046*k,rand(1540,2940),670,foot);
          break;
        }
        case 'chirp':
        case 'pet': {
          // A small breath, a rounded voice that bends up, then a throaty tail.
          const pet = name === 'pet', f = rand(.9,1.08) * (pet ? 412 : 710);
          const vowels = (pet ? [.72,.86,1,.8,.76,.63] : [.61,1.26,1.13,.94,.81]).map(n=>f*n);
          const len = pet ? .56 : .319;
          this._rush(t,.24,.034,.073*near,1300,460,p);
          this._voice(t+.025,len,.063,.105*near,vowels,p,pet ? 21 : 12);
          this._voice(t+.028,len*.83,.04,.027*near,vowels.map(n=>2.03*n),p);
          if (!pet) this._voice(t+.231,.215,.027,.081*near,[f*.83,f*1.34,f*1.17,f],p+.06,14);
          else this._voice(t+.046,.62,.102,.072*near,[102,122,88],p,32);
          break;
        }
        case 'wing':
          this._rush(t,.43,.093,.43*near,725,113,p);
          this._rush(t+.07,.215,.031,.08*near,2450,740,p+.12);
          break;
        case 'spark':
          this._flake(t,p);
          break;
        case 'water':
          this._rush(t,.434,.027,.22,2240,480,p);
          for (let i=0;i<5;i++) this._drop(t+rand(.032,.31),p+rand(-.27,.27),rand(.022,.049));
          break;
        case 'ignite':
          this._rush(t,.56,.222,.27,254,3430,p);
          this._voice(t+.19,.53,.024,.099,[211,76,48],p);
          for (let i=0;i<6;i++) this._flake(t+.22+i*.052,p+rand(-.48,.48),rand(.44,1));
          break;
        case 'bridge':
          this._voice(t,1.4,.055,.12,[142,50,85,46],p);
          this._rush(t,1.51,.224,.33,290,1030,p);
          for (let i=0;i<8;i++) {
            const at = t+.018+i*.121+rand(0,.045), x = p+rand(-.55,.55);
            this._rush(at,rand(.072,.137),.002,.16,rand(1300,3900),310,x,1.35);
            if (!(i%2)) this._flake(at+.04,x,.82);
          }
          break;
        case 'discover':
          // A bronze gate resonating with uneven, decaying glass overtones.
          this._rush(t,1.96,.26,.33,820,130,p);
          this._voice(t,1.69,.114,.122,[66,92,58],p);
          [349,781,1301,2189,2933].forEach((f,i)=>{
            this._voice(t+.116,2.67-i*.36,.029,.1/(1+i),[f,f*.996,f*.989],p+(i%2?.23:-.23));
          });
          this._rush(t+.24,1.83,.37,.098,1220,4800,p);
          break;
      }
    }
  }
  window.CourtSound = CourtSound;
})();
