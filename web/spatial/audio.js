// Every sound is synthesised here; there are no audio files. Anything with a
// position goes through an HRTF panner, so it stays put as you turn your head.
export class Sound {
  constructor() { this.on = false; this.ctx = null; }

  async enable(on) {
    this.on = on;
    if (on && !this.ctx) this.#build();
    if (!this.ctx) return;
    if (on) await this.ctx.resume().catch(() => {});
    this.out.gain.setTargetAtTime(on ? .55 : 0, this.ctx.currentTime, .25);
  }

  #build() {
    const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const out = this.out = C.createGain(); out.gain.value = 0;
    const limit = C.createDynamicsCompressor(); out.connect(limit).connect(C.destination);
    const echo = this.echo = C.createDelay(1), fb = C.createGain();
    echo.delayTime.value = .41; fb.gain.value = .38; echo.connect(fb).connect(echo); echo.connect(out);
    // A low, slow chord underneath everything.
    [55, 82.4, 110, 164.8].forEach((hz, i) => {
      const o = C.createOscillator(), g = C.createGain(), l = C.createOscillator(), lg = C.createGain();
      o.frequency.value = hz; g.gain.value = .05; l.frequency.value = .04 + i * .021; lg.gain.value = .03;
      l.connect(lg).connect(g.gain); o.connect(g).connect(out); o.start(); l.start();
    });
    // Noise for the crash storm, anchored to the storm itself.
    const buf = C.createBuffer(1, C.sampleRate * 3, C.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() > .985 ? 1 : .16);
    const src = C.createBufferSource(), f = C.createBiquadFilter(); src.buffer = buf; src.loop = true;
    f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = .5;
    this.stormGain = C.createGain(); this.stormGain.gain.value = .5;
    src.connect(f).connect(this.stormGain).connect(this.panner([-20, 4.5, -67], 5)); src.start();
  }

  panner([x, y, z], ref = 3) {
    const p = this.ctx.createPanner();
    Object.assign(p, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: ref, rolloffFactor: 1.7 });
    p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; p.connect(this.out); return p;
  }

  listen(p, f) {
    if (!this.ctx || !this.on) return;
    const L = this.ctx.listener;
    if (L.positionX) {
      L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z;
      L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z;
    } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, 0, 1, 0); }
  }

  note(hz, { at, vol = .12, wait = 0, long = 1.4, type = 'sine' } = {}) {
    if (!this.ctx || !this.on) return;
    const C = this.ctx, t = C.currentTime + wait, o = C.createOscillator(), g = C.createGain();
    o.type = type; o.frequency.value = hz;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + long);
    o.connect(g);
    let end = null;
    if (at) { end = this.panner(at); g.connect(end); } else { g.connect(this.out); g.connect(this.echo); }
    o.onended = () => { g.disconnect(); end?.disconnect(); };
    o.start(t); o.stop(t + long + .05);
  }

  chord(root, steps = [0, 7, 12, 16]) { steps.forEach((s, i) => this.note(root * 2 ** (s / 12), { wait: i * .09, vol: .09, long: 2.2 })); }
  storm(level) { if (this.ctx) this.stormGain.gain.setTargetAtTime(level, this.ctx.currentTime, .8); }
  ring(at) { for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) this.note(i % 2 ? 1046 : 880, { at, wait: r * 1.1 + i * .075, long: .16, vol: .3, type: 'triangle' }); }
}
