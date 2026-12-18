// An original piece of music and a few effects, all synthesised here. There are
// no audio files.
const hz = n => 440 * 2 ** ((n - 69) / 12), BPM = 140, STEP = 60 / BPM / 4;

/* ---------- Music: an original piece in E minor, led by the drums ----------
   build  under the start lights: every light adds a layer, and the last one
          starts a roll that holds for as long as the lights do.
   race   eight bars of full drums, with strings and brass behind them. */
export class Score {
  constructor(C, out) {
    this.C = C; this.mode = 'race'; this.lit = 0; this.roll = 0; const bus = (v, to = out) => { const g = C.createGain(); g.gain.value = v; g.connect(to); return g; };
    const n = C.createBuffer(1, C.sampleRate, C.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = n;
    // A large hall for the drums to land in.
    const len = Math.round(C.sampleRate * 2.2), ir = C.createBuffer(2, len, C.sampleRate); for (let c = 0; c < 2; c++) { const a = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const x = i / len; lp += ((Math.random() * 2 - 1) - lp) * (.65 - .5 * x); a[i] = lp * (1 - x) ** 3.2; } }
    const hall = C.createConvolver(); hall.buffer = ir; this.hall = bus(.5, hall); hall.connect(out);
    this.pre = bus(0); this.low = bus(1.15); this.run = bus(.3); this.drums = bus(.45); this.brass = bus(.1); this.hit = bus(1);
    for (const [b, v] of [[this.pre, .45], [this.drums, .5], [this.brass, .35], [this.hit, .6]]) { const s = bus(v, this.hall); b.connect(s); }
    this.race0 = [this.low, this.run, this.drums, this.brass].map(g => { const gate = bus(1); g.disconnect(out); g.connect(gate); return gate; });
    // Drive the drums into soft saturation: denser and louder without harsh peaks.
    const sat = C.createWaveShaper(), trim = bus(.85, this.race0[2]); sat.curve = Float32Array.from({ length: 2048 }, (_, i) => Math.tanh((i / 1023.5 - 1) * 2.6)); sat.oversample = '2x'; this.drums.disconnect(this.race0[2]); this.drums.connect(sat).connect(trim);
  }
  // 0 parked, 1 flat out. The drums never go away entirely.
  push(k) { const t = this.C.currentTime; if (t < (this.hold ?? 0)) return; this.run.gain.setTargetAtTime(.4 + .5 * k, t, .5); this.drums.gain.setTargetAtTime(.5 + .6 * k, t, .3); this.brass.gain.setTargetAtTime(.15 + .95 * k, t, .6); }

  #tone(bus, type, f, t, len, vol, { cut = 8000, to = cut, q = .7, att = .005, bend = 1, fall = .09, det = 0 } = {}) {
    const C = this.C, o = C.createOscillator(), g = C.createGain(), l = C.createBiquadFilter(); o.type = type; o.detune.value = det; o.frequency.setValueAtTime(f * bend, t); if (bend !== 1) o.frequency.exponentialRampToValueAtTime(f, t + fall);
    l.type = 'lowpass'; l.Q.value = q; l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); if (bend === 1) g.gain.setValueAtTime(vol, t + Math.max(att, len * .5)); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(l).connect(g).connect(bus); o.start(t); o.stop(t + len + .02); o.onended = () => g.disconnect();
  }
  #air(bus, t, len, vol, f, type = 'highpass', q = .7) { const C = this.C, s = C.createBufferSource(), l = C.createBiquadFilter(), g = C.createGain(); s.buffer = this.noise; s.loop = true; l.type = type; l.frequency.value = f; l.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(l).connect(g).connect(bus); s.start(t, Math.random() * .5); s.stop(t + len); s.onended = () => g.disconnect(); }
  // Big skins: several players, never quite together.
  taiko(bus, t, v, f = 58) { for (const [k, dt, a] of [[1, 0, .62], [1.34, .007, .3], [.76, .012, .34]]) this.#tone(bus, 'sine', f * k, t + dt, .55, v * a, { bend: 2.4, fall: .07 }); this.#air(bus, t, .045, v * .4, 900, 'bandpass', .6); this.#air(bus, t, .12, v * .22, 260, 'lowpass'); }
  snare(bus, t, v) { this.#air(bus, t, .19, v, 1700, 'bandpass', .5); this.#air(bus, t, .06, v * .5, 5200); this.#tone(bus, 'triangle', 185, t, .13, v * .65, { bend: 1.6 }); }
  boom(bus, t, v) { this.#tone(bus, 'sine', 33, t, 2.1, v * .95, { bend: 3.6, fall: .22 }); this.#air(bus, t, .5, v * .4, 320, 'lowpass'); this.#air(bus, t, 2.2, v * .16, 3800); }

  /* Under the lights */
  build(t = this.C.currentTime) {
    this.mode = 'build'; this.lit = 0; this.roll = 0; this.#gate(0, t, .08); const g = this.pre.gain; g.cancelScheduledValues(t); g.setValueAtTime(.95, t); this.stopRise(t);
  }
  #gate(v, t, k) { this.race0.forEach(g => { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, t, k); }); }
  light(n, t = this.C.currentTime) {
    this.lit = n; this.taiko(this.pre, t, .55 + n * .09, 50); this.boom(this.pre, t, .16 + n * .06);
    // Low brass climbs a step with each light.
    for (const [o, v, det] of [[0, .05, -8], [0, .05, 8], [12, .025, 0]]) this.#tone(this.pre, 'sawtooth', hz([40, 40, 43, 45, 47][n - 1] + o), t, 1.1, v + n * .006, { cut: 260 + n * 130, to: 180, att: .03, det });
    if (n === 5) { this.roll = 1; this.rise(t); }
  }
  // The held breath: noise and a pitch that keep climbing until somebody launches.
  rise(t) {
    const C = this.C, g = C.createGain(), s = C.createBufferSource(), f = C.createBiquadFilter(), a = C.createOscillator(), b = C.createOscillator(), og = C.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3, t + 2.6);
    s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(350, t); f.frequency.exponentialRampToValueAtTime(5200, t + 3); s.connect(f).connect(g);
    og.gain.value = .16; for (const [o, d] of [[a, -9], [b, 9]]) { o.type = 'sawtooth'; o.detune.value = d; o.frequency.setValueAtTime(hz(52), t); o.frequency.exponentialRampToValueAtTime(hz(71), t + 3.2); o.connect(og); o.start(t); } og.connect(g); g.connect(this.pre); s.start(t); this.rising = { g, stop: at => { [s, a, b].forEach(x => x.stop(at)); } };
  }
  stopRise(t) { this.rising?.stop(t + .05); this.rising = null; }
  race(t = this.C.currentTime) { this.mode = 'race'; this.pre.gain.cancelScheduledValues(t); this.pre.gain.setTargetAtTime(0, t, .012); this.stopRise(t); this.#gate(1, t, .01); }
  drop(t = this.C.currentTime) { this.race(t); this.hold = t + 60 / BPM * 16; for (const [b, v] of [[this.run, .9], [this.drums, 1.1], [this.brass, 1.1]]) { b.gain.cancelScheduledValues(t); b.gain.setValueAtTime(v, t); } this.boom(this.hit, t + .02, .95); this.taiko(this.hit, t + .02, .9, 52); }

  step(i, t) { this.mode === 'build' ? this.#buildStep(i, t) : this.#raceStep(i, t); }
  #buildStep(i, t) {
    const s = i % 16, n = this.lit, p = this.pre;
    if (s % 8 === 0) this.#tone(p, 'sine', 44, t, .3, .5, { bend: 1.9 }); if (s % 8 === 2) this.#tone(p, 'sine', 40, t, .26, .3, { bend: 1.7 });      // heartbeat
    if (n >= 1 && s % 2 === 0) this.#tone(p, 'sawtooth', hz(40), t, STEP * 1.6, .07 + n * .012, { cut: 180 + n * 110, to: 120, q: 4 });
    if (n >= 2) this.#tone(p, 'sawtooth', hz(52 + (n > 3 && s % 4 === 3 ? 1 : 0)), t, STEP * .8, (s % 4 ? .025 : .045) + n * .006, { cut: 500 + n * 380, to: 400, q: 1.5 });
    if (n >= 3 && [0, 3, 6, 11, 14].includes(s)) this.taiko(p, t, .26 + n * .05, 66); if (n >= 4 && s % 4 === 2) this.#air(p, t, .04, .1, 7000);
    if (this.roll) { const v = Math.min(1, this.roll++ / 22); this.snare(p, t, .05 + v * .15); this.snare(p, t + STEP / 2, .03 + v * .12); if (s % 2 === 0) this.taiko(p, t, .2 + v * .26, 60 + v * 26); }
  }
  #raceStep(i, t) {
    const bar = Math.floor(i / 16) % 8, s = i % 16, root = [40, 40, 36, 38, 40, 43, 36, 47][bar], third = [3, 3, 4, 4, 3, 4, 4, 4][bar], D = this.drums, fill = bar % 4 === 3 && s > 7;
    // Drums first. A gallop on the big skins, a hard backbeat, and a run of toms to turn each corner.
    const g = [1, 0, 0, .55, .8, 0, .5, .7, 1, 0, .55, 0, .8, 0, .65, .5][s];
    if (g && !fill) this.taiko(D, t, .62 * g, [58, 58, 58, 72, 58, 58, 84, 72, 58, 58, 72, 58, 58, 58, 84, 72][s]);
    if (s === 0 || s === 8 || s === 10 && bar % 2) { this.#tone(D, 'sine', 45, t, .3, .72, { bend: 3.6, fall: .06 }); this.#air(D, t, .02, .22, 3000); }
    if (!fill && (s === 4 || s === 12)) this.snare(D, t, .5); if (!fill && s % 2 === 1) this.snare(D, t, s % 4 === 3 ? .085 : .045);
    if (fill) { this.taiko(D, t, .42 + (s - 8) * .055, 120 - (s - 8) * 8); if (s > 11) this.snare(D, t, .16 + (s - 12) * .07); }
    if (s % 4 === 2) this.#air(D, t, .06, .1, 7800); if (s === 0 && bar % 4 === 0) { this.#air(D, t, 1.7, .22, 4300); if (i) this.boom(D, t, .45); }
    // Bass locks to the gallop; strings drive in sixteenths.
    if (g) this.#tone(this.low, 'sawtooth', hz(root - 12), t, STEP * 1.5, .17, { cut: 480, to: 130, q: 3 });
    const arp = [0, 12, 7, 12, 0, 12, 7, 12, third, 12, 7, 12, third, 12, 7, 14][s]; this.#tone(this.run, 'sawtooth', hz(root + 12 + arp), t, STEP * .85, s % 4 ? .055 : .1, { cut: 2300, to: 600, q: 1.4 });
    // Brass: short stabs with the drums, then one long line. [bar, step, note, steps]
    for (const [b, p, n, l] of [[0, 0, 64, 3], [0, 8, 64, 2], [0, 10, 67, 6], [1, 0, 71, 14], [2, 0, 72, 3], [2, 8, 72, 2], [2, 10, 71, 6], [3, 0, 69, 8], [4, 0, 64, 3], [4, 8, 64, 2], [4, 10, 67, 6], [5, 0, 74, 14], [6, 0, 72, 6], [6, 8, 67, 8], [7, 0, 66, 8]])
      if (b === bar && p === s) for (const [o, v, det] of [[0, .08, -7], [0, .08, 7], [-12, .11, 0]]) this.#tone(this.brass, 'sawtooth', hz(n + o), t, l * STEP * .96, v, { cut: 850, to: 2100, att: .03, det });
  }
}

export class Sound {
  constructor() { this.on = false; this.ctx = null; this.level = .5; }
  async enable(on) {
    this.on = on; if (on && !this.ctx) this.#build(); if (!this.ctx) return;
    if (on) { await this.ctx.resume().catch(() => {}); this.next = this.ctx.currentTime + .1; }
    this.out.gain.setTargetAtTime(on ? .62 : 0, this.ctx.currentTime, .15);
    if (!on) setTimeout(() => { if (!this.on) this.ctx.suspend(); }, 900);
  }
  #build() {
    const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)(), out = this.out = C.createGain(); out.gain.value = 0;
    const limit = C.createDynamicsCompressor(); limit.threshold.value = -14; limit.ratio.value = 6; out.connect(limit).connect(C.destination);
    const echo = this.echo = C.createDelay(1), fb = C.createGain(); echo.delayTime.value = .32; fb.gain.value = .3; echo.connect(fb).connect(echo); echo.connect(out);
    this.mix = C.createGain(); this.mix.gain.value = this.level; this.mix.connect(out); this.score = new Score(C, this.mix); this.i = 0; this.next = C.currentTime + .1;
    this.timer = setInterval(() => { if (!this.on || document.hidden && this.next < C.currentTime) { this.next = C.currentTime + .1; return; } if (this.next < C.currentTime - .2) this.next = C.currentTime + .05; while (this.next < C.currentTime + .25) { this.score.step(this.i++, this.next); this.next += STEP; } }, 50);
    // Noise for the crash storm, anchored to the storm itself.
    const buf = C.createBuffer(1, C.sampleRate * 3, C.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() > .985 ? 1 : .16);
    const src = C.createBufferSource(), f = C.createBiquadFilter(); src.buffer = buf; src.loop = true; f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = .5;
    this.stormGain = C.createGain(); this.stormGain.gain.value = .3; src.connect(f).connect(this.stormGain).connect(this.panner([-20, 4.5, -67], 5)); src.start();
  }
  // Ordinary running, the wait under the lights, each light, and the launch.
  music(v) { this.level = v; if (!this.ctx) return; this.score.race(); this.mix.gain.setTargetAtTime(v, this.ctx.currentTime, .3); }
  build() { if (!this.ctx) return; this.i = 0; this.mix.gain.setTargetAtTime(.62, this.ctx.currentTime, .05); this.score.build(); }
  light(n) { if (this.ctx && this.on) this.score.light(n); }
  drop() { if (!this.ctx) return; this.score.drop(); this.i = 0; this.next = this.ctx.currentTime + .02; this.mix.gain.setTargetAtTime(.62, this.ctx.currentTime, .01); }
  // 0 parked, 1 flat out: the music swells as you drive.
  push(k) { if (this.ctx && this.on) this.score.push(k); }
  beep(high) { this.note(high ? 1318 : 659, { type: 'square', vol: high ? .07 : .05, long: high ? .7 : .22 }); }

  panner([x, y, z], ref = 3) {
    const p = this.ctx.createPanner(); Object.assign(p, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: ref, rolloffFactor: 1.7 });
    p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; p.connect(this.out); return p;
  }
  listen(p, f) {
    if (!this.ctx || !this.on) return; const L = this.ctx.listener;
    if (L.positionX) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, 0, 1, 0); }
  }
  note(f, { at, vol = .12, wait = 0, long = 1.4, type = 'sine' } = {}) {
    if (!this.ctx || !this.on) return; const C = this.ctx, t = C.currentTime + wait, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + long); o.connect(g);
    let end = null; if (at) { end = this.panner(at); g.connect(end); } else { g.connect(this.out); g.connect(this.echo); } o.onended = () => { g.disconnect(); end?.disconnect(); }; o.start(t); o.stop(t + long + .05);
  }
  chord(root, steps = [0, 7, 12, 15]) { steps.forEach((s, i) => this.note(root * 2 ** (s / 12), { wait: i * .07, vol: .07, long: 1.6 })); }
  storm(level) { if (this.ctx) this.stormGain.gain.setTargetAtTime(level * .6, this.ctx.currentTime, .8); }
  ring(at) { for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) this.note(i % 2 ? 1046 : 880, { at, wait: r * 1.1 + i * .075, long: .16, vol: .3, type: 'triangle' }); }
}
