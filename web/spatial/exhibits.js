// The work itself. Each exhibit draws real numbers from the resume.
import * as T from './vendor/three.bundle.min.js';
import { DATA } from './data.js';
import { CURVE, MODULES } from './work.js';
import { INK, ACCENT, SOFT, MUTED, COOL, SERIF, SANS, PHONE, clamp, smooth, damp, range, label, makePhone, photo, roundPlane } from './kit.js';

const V = (x, y, z) => new T.Vector3(x, y, z);
const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff'); g.addColorStop(.07, 'rgba(255,255,255,.85)'); g.addColorStop(.2, 'rgba(255,255,255,.26)'); g.addColorStop(.5, 'rgba(255,255,255,.06)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
})();
const glow = (color, size, opacity = .6) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, opacity, transparent: true, depthWrite: false })); s.scale.setScalar(size); return s; };
const billboard = (m, cam) => { const p = cam.getWorldPosition(V(0, 0, 0)), q = m.getWorldPosition(V(0, 0, 0)); m.rotation.y = Math.atan2(p.x - q.x, p.z - q.z) - (m.parent?.rotation.y ?? 0); };

/* ---------- Every shipped project, standing in a horseshoe ---------- */
export class Apps {
  constructor(world, at) {
    this.phones = []; this.held = null; this.tags = []; this.at = at;
    // App 0 hangs over the way out; the rest fan outwards, alternating sides,
    // and the arc keeps the width it had with nine.
    const n = DATA.apps.length, mid = (n - 1) >> 1, step = .305 * 8 / (n - 1);
    const order = DATA.apps.map((_, i) => mid + (i % 2 ? -1 : 1) * Math.ceil(i / 2));
    DATA.apps.forEach((app, i) => {
      const slot = order[i] - mid, a = slot * step + Math.sign(slot) * .03, key = slot === 0, R = key ? 11 : 9.4, H = key ? 2.7 : 2.45;
      const home = new T.Group(); home.position.set(at.x + Math.sin(a) * R, key ? 4.35 : 1.62, at.z - Math.cos(a) * R); home.rotation.y = -a; home.scale.setScalar(H);
      world.root.add(home);
      const aspect = /extra|saned_health|second_opinion/.test(app.shots[0]) ? 783 / 1392 : 600 / 1300;
      const p = makePhone(aspect); home.add(p);
      Object.assign(p.userData, { app, i, home, shot: 0, phase: i * 1.7 });
      photo(app.shots[0]).then(p.setShot); photo(app.icon).then(p.setIcon);
      const tag = label(app.name, { size: .15, align: 'center', px: 64 }); tag.position.set(home.position.x, key ? 2.78 : .2, home.position.z).add(V(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(.35)); tag.rotation.y = -a; world.root.add(tag); this.tags.push(tag); Object.assign(p.userData, { arc: { pos: home.position.clone(), yaw: -a, H }, slot: order[i] });
      p.userData.hit.userData.pick = () => this.onPick?.(p);
      this.phones.push(p);
    });
    this.hits = this.phones.map(p => p.userData.hit);
  }
  // Tall screens can't see a horseshoe, so the phones stand as a wall in two
  // rows, sized to keep the width that five across had.
  layout(tall) {
    this.tall = tall; this.tags.forEach(m => { m.visible = !tall; });
    const n = this.phones.length, cols = Math.ceil(n / 2), k = Math.min(1, 5 / cols);
    this.phones.forEach(p => {
      const { home, arc, i } = p.userData, top = i < cols, c = top ? i - (cols - 1) / 2 : i - cols - (n - cols - 1) / 2;
      if (tall) { home.position.set(this.at.x + c * 1.5 * k, top ? 6.1 : 6.1 - 2.7 * k, this.at.z - 9.4); home.rotation.y = 0; home.scale.setScalar(2.5 * k); }
      else { home.position.copy(arc.pos); home.rotation.y = arc.yaw; home.scale.setScalar(arc.H); }
    });
  }
  next(p) {
    const u = p.userData; u.shot = (u.shot + 1) % u.app.shots.length; const n = u.shot;
    photo(u.app.shots[n]).then(t => { if (u.shot === n) p.setShot(t); });
    photo(u.app.shots[(n + 1) % u.app.shots.length]); u.flip = 1;
  }
  hold(p, pose) { if (this.held && this.held !== p) this.drop(); this.held = p; p.userData.pose = pose; p.userData.turn = { x: 0, y: -.5 }; p.userData.hover = false; photo(p.userData.app.shots[1]); }
  drop() { this.held = null; }
  update(t, dt) {
    const inv = new T.Matrix4(), pos = V(0, 0, 0), q = new T.Quaternion(), sc = V(0, 0, 0);
    for (const p of this.phones) {
      const u = p.userData; u.home.visible = !this.tall || this.near; u.flip = damp(u.flip ?? 0, 0, 7, dt);
      if (this.held === p) {
        const g = u.pose(); u.turn.y = damp(u.turn.y, u.drag ? u.turn.y : Math.sin(t * .6) * .16, 2.5, dt); u.turn.x = damp(u.turn.x, u.drag ? u.turn.x : 0, 2.5, dt);
        u.home.updateWorldMatrix(true, false);
        new T.Matrix4().compose(g.pos, g.quat.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(u.turn.x, u.turn.y + u.flip * .7, 0))), V(g.h, g.h, g.h)).premultiply(inv.copy(u.home.matrixWorld).invert()).decompose(pos, q, sc);
      } else {
        pos.set(0, Math.sin(t * .7 + u.phase) * .018 + (u.hover ? .035 : 0), u.hover ? .1 : 0); q.setFromEuler(new T.Euler(0, Math.sin(t * .4 + u.phase) * .07, 0)); sc.setScalar(1);
      }
      const k = 1 - Math.exp(-(this.held === p ? 6 : 4.5) * dt); p.position.lerp(pos, k); p.quaternion.slerp(q, k); p.scale.lerp(sc, k);
    }
  }
}

/* ---------- A storm of crash reports. An illustration, not measured data ---------- */
// The same points take three shapes: the storm, a ring, and a rising curve.
const RING = { y: .35, r: 3.55, hole: 2.25, red: .3 }, DAY = { x: .4, w: 9.6, h: 6.4, y: -3 };
const dayY = v => DAY.y + (.3 + .64 * v) * DAY.h;
const dayLine = new T.CatmullRomCurve3(CURVE.map((v, i) => V(DAY.x + (i / (CURVE.length - 1) - .5) * DAY.w, dayY(v), 0)), false, 'centripetal');
export class Storm {
  constructor(world, at) {
    this.step = 0; this.at = at; this.ring = { value: 0 }; this.days = { value: 0 }; this.clear = { value: 0 };
    const g0 = this.g = new T.Group(); g0.position.copy(at); g0.rotation.y = .6; world.root.add(g0);
    const N = 53000, net = Math.round(N * .7), gone = 1600, r = Math.random, line = dayLine.getPoints(600);
    const seed = new Float32Array(N * 4), kind = new Float32Array(N), ring = new Float32Array(N * 3), day = new Float32Array(N * 4);
    const start = Math.PI / 2, red = RING.red * Math.PI * 2, off = red * gone / (N - net);
    for (let i = 0; i < N; i++) {
      seed.set([r(), r(), r(), r()], i * 4); const k = kind[i] = i < net ? 0 : i < net + gone ? 2 : 1;
      // Clockwise from the top: what the fix cleared, the other real crashes, then the network drops.
      const a = start - (k === 2 ? r() * off : k === 1 ? off + r() * (red - off) : red + r() * (Math.PI * 2 - red)), R = Math.sqrt(RING.hole ** 2 + r() * (RING.r ** 2 - RING.hole ** 2));
      ring.set([Math.cos(a) * R, RING.y + Math.sin(a) * R, (r() - .5) * .6], i * 3);
      // The red points gather along the curve; the rest fill in beneath it.
      const q = line[Math.floor(r() * 600)], f = k ? 0 : r() ** 1.5; day.set([q.x + (r() - .5) * .03, k ? q.y + (r() + r() + r() - 1.5) * .22 : q.y - f * (q.y - DAY.y), k ? (r() - .5) * .3 : -.15 - r() * .3, k ? .8 : .75 * (1 - f * .75)], i * 4);
    }
    const g = new T.BufferGeometry(), set = (n, a, k) => g.setAttribute(n, new T.BufferAttribute(a, k)); set('position', ring, 3); set('seed', seed, 4); set('kind', kind, 1); set('day', day, 4);
    this.points = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false,
      uniforms: { uT: world.time, uS: this.ring, uD: this.days, uC: this.clear, uPx: { value: 1 } },
      vertexShader: `attribute vec4 seed, day; attribute float kind; uniform float uT,uS,uD,uC,uPx; varying vec4 c;
        float go(float u,float d){ return smoothstep(0.,1.,clamp(u*1.9-d*.9,0.,1.)); }
        void main(){
          float y=seed.x, rr=(.8+3.6*pow(y,1.4))*(.55+.6*pow(seed.y,.6)), sp=(1.5-.9*y)*(.6+.8*seed.z);
          float a=seed.w*6.2832+uT*sp*.55;
          vec3 storm=vec3(cos(a)*rr,y*8.6-4.2,sin(a)*rr);
          storm+=vec3(sin(uT*1.9+seed.y*60.),cos(uT*2.3+seed.z*60.),sin(uT*1.6+seed.x*60.))*.34;
          float k=go(uS,seed.z), q=go(uD,((day.x-.4)/9.6+.5)*.8+seed.z*.2);
          vec3 hot=mix(vec3(.62,.004,.02),vec3(.86,.03,.05),seed.y);
          vec3 grey=mix(vec3(.09),vec3(.30,.305,.32),seed.y);
          vec3 p=mix(storm,position,k), col=kind<.5?grey:hot; float size=1.,a1=.82;
          if(kind>1.5){ float f=clamp(uC*1.5-seed.z*.5,0.,1.); p+=vec3(1.+seed.y*6.,seed.w*4.5-.5,seed.x*4.)*f*f;
            a1*=1.-smoothstep(.45,1.,f); size=1.+3.*smoothstep(0.,.1,f); }
          p=mix(p,day.xyz,q); p.z+=sin(q*3.1416)*(1.+2.*seed.y); a1=mix(a1,day.w,q); size=mix(size,1.,q);
          float still=max(k,q); size*=mix(1.,1.45,still); 
          vec4 mv=modelViewMatrix*vec4(p,1.); c=vec4(col,a1*exp(mv.z*.010));
          gl_PointSize=clamp(uPx*size*(26.+14.*seed.z)/-mv.z,1.3*uPx,16.*uPx); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec4 c; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(c.rgb,c.a*smoothstep(.5,.3,d));
        #include <colorspace_fragment>
      }` }));
    this.points.frustumCulled = false; g0.add(this.points);
    // The curve itself, drawn from left to right, with a marker at its head.
    const solid = (geo, color) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color })); m.visible = false; g0.add(m); return m; };
    this.tube = solid(new T.TubeGeometry(dayLine, 300, .065, 8), ACCENT); this.head = solid(new T.SphereGeometry(.2, 24, 16), ACCENT); this.core = solid(new T.SphereGeometry(.11, 20, 12), '#ffffff');
    const L = DAY.x - DAY.w / 2, Rt = DAY.x + DAY.w / 2, top = DAY.y + DAY.h;
    this.grid = new T.LineSegments(new T.BufferGeometry().setFromPoints([0, 1, 2, 3, 4].flatMap(i => [V(L, DAY.y + DAY.h * i / 4, -.5), V(Rt, DAY.y + DAY.h * i / 4, -.5)])), new T.LineBasicMaterial({ color: '#a9abb4', transparent: true, opacity: 0 })); g0.add(this.grid);
    // [text, steps it shows on, x, y, size, colour, font, also on tall screens]
    this.labels = [
      ['Millions', [0], 0, 6.2, 1.3, INK, SERIF, 0],
      ['Noise', [1, 2], 0, RING.y + .3, 1.35, INK, SERIF, 1], ['network drops', [1, 2], 0, RING.y - .85, .42, INK, SANS, 1],
      ['Signal', [1, 2], 4.5, 2.95, .8, ACCENT, SERIF, 1], ['real crashes', [1, 2], 4.45, 2.3, .38, ACCENT, SANS, 1],
      ['Cleared', [2], -1.75, 4.6, 1, ACCENT, SERIF, 1],
      ['Sessions without a crash', [3], L + 2.6, top + .85, .44, INK, SANS, 1],
      ['Before', [3], L + 1.25, dayY(CURVE[0]) + 1.2, .95, INK, SERIF, 1], ['After', [3], Rt - .85, top + .85, 1.25, ACCENT, SERIF, 1],
    ].map(([s, on, x, y, size, color, font, tall]) => { const m = label(s, { size, color, font, align: 'center', px: size > .6 ? 200 : 110 }); m.position.set(x, y, .4); m.material.opacity = 0; m.visible = false; Object.assign(m.userData, { on, tall }); g0.add(m); return m; });
  }
  layout(tall) { this.tall = tall; }
  advance() { this.step = (this.step + 1) % 4; return this.step; }
  update(t, dt, cam) {
    const s = this.step; this.ring.value = damp(this.ring.value, s > 0 ? 1 : 0, 1.5, dt); this.days.value = damp(this.days.value, s === 3 ? 1 : 0, 1.4, dt);
    this.g.scale.setScalar(this.tall ? 1 : 1 + .15 * this.ring.value); // a little nearer once it is a chart
    this.clear.value = s === 2 ? Math.min(1, this.clear.value + dt / 4.2) : s === 3 ? this.clear.value : 0;
    // The line follows the points as they land, and wipes back when the storm returns.
    const draw = smooth(.25, .97, this.days.value), n = this.tube.geometry.index.count, at = dayLine.getPoint(Math.min(1, draw)); this.tube.geometry.setDrawRange(0, Math.floor(draw * 300) * n / 300); this.tube.visible = this.head.visible = this.core.visible = draw > .004;
    this.head.position.copy(at); this.core.position.copy(at); this.core.position.z += .14; this.head.scale.setScalar(1 + (draw > .98 ? .14 * Math.sin(t * 4) : 0)); this.grid.material.opacity = .55 * draw; this.grid.visible = draw > .01;
    const here = cam.getWorldPosition(V(0, 0, 0)).distanceTo(this.at) < 40, still = s === 3 ? this.days.value > .7 : s ? this.ring.value > .6 && this.days.value < .3 : this.ring.value < .4;
    this.labels.forEach(m => { const u = m.userData, on = here && still && u.on.includes(s) && (u.tall || !this.tall); m.material.opacity = damp(m.material.opacity, on ? 1 : 0, on ? 4 : 9, dt); m.visible = m.material.opacity > .01; });
  }
}

/* ---------- The rebuild: a tangle of parts becomes clean modules ---------- */
const CARD = { w: 1.5, h: .98 };
export class Modules {
  constructor(world, at) {
    this.clean = false; this.k = 0; const g = this.g = new T.Group(); g.position.copy(at); g.rotation.y = -.6; world.root.add(g);
    const mat = new T.MeshStandardMaterial({ metalness: .1, roughness: .55, emissive: '#ffffff', emissiveIntensity: 0 });
    mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.42;'); };
    this.mesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat, 72); this.mesh.frustumCulled = false; g.add(this.mesh);
    const layer = ['#ffffff', '#d9132b', '#33343a'].map(c => new T.Color(c)), F = 60;
    // Before: an illustration, not a map of the real code.
    const at0 = Array.from({ length: F }, (_, i) => { const n = (i * 23) % F, y = 1 - 2 * (n + .5) / F, a = n * 2.39996, r = Math.sqrt(1 - y * y), o = .62 + .38 * ((i * 37) % F) / F; return V(Math.cos(a) * r * 4.1 * o, y * 2.75 * o, Math.sin(a) * r * 3 * o); });
    this.slabs = []; for (let i = 0; i < 72; i++) {
      const f = i % F, s = i < F ? .26 + .64 * Math.exp(-i / 9) : 0;
      this.slabs.push({ p0: at0[f], q0: new T.Quaternion().setFromEuler(new T.Euler(range(0, 6), range(0, 6), range(0, 6))), s0: V(s, s, s), c0: new T.Color((i * 7) % 10 < 3 ? '#d9132b' : i % 2 ? '#8d8f98' : '#b9bbc3'), c1: layer[i % 3], p1: V(0, 0, 0), s1: V(CARD.w - .16, [.42, .16, .16][i % 3], .34), delay: Math.floor(i / 3) / 24 * .42 + i % 3 * .05 });
      this.mesh.setColorAt(i, this.slabs[i].c0);
    }
    const pts = [], col = [], red = new T.Color(ACCENT), ink = new T.Color('#6d6f78');
    for (let i = 0; i < 600; i++) {
      const a = at0[Math.floor(range(0, 1) ** 2 * F)], b = at0[Math.floor(range(0, F))], c = new T.QuadraticBezierCurve3(a, a.clone().add(b).multiplyScalar(.5).add(V(range(-1, 1), range(-1, 1), range(-1, 1))), b).getPoints(10), k = i % 7 ? ink : red;
      for (let j = 0; j < 10; j++) { pts.push(c[j], c[j + 1]); col.push(k.r, k.g, k.b, k.r, k.g, k.b); }
    }
    this.wires = new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .4, depthWrite: false })); this.wires.geometry.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.add(this.wires);
    // After: a named card per module, and requests running down to the one network layer.
    this.names = MODULES.map(s => { const m = label(s, { size: .215, color: INK, align: 'center', px: 72 }); m.material.opacity = 0; g.add(m); return m; });
    this.base = new T.Mesh(new T.BoxGeometry(1, .42, .34), new T.MeshBasicMaterial({ color: INK })); g.add(this.base);
    this.baseName = label('One network layer', { size: .25, color: '#ffffff', align: 'center', px: 90 }); g.add(this.baseName);
    this.lanes = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: '#9a9ca5', transparent: true })); g.add(this.lanes);
    this.calls = new T.InstancedMesh(new T.SphereGeometry(.055, 10, 8), new T.MeshBasicMaterial({ color: ACCENT }), 24); this.calls.frustumCulled = false; g.add(this.calls);
    const text = (s, o) => { const m = label(s, { align: 'center', ...o }); g.add(m); return m; };
    this.before = [text('Before the rebuild', { size: .8, font: SERIF, px: 160 })];
    this.after = [text('Tangled → modular', { size: .95, font: SERIF, px: 170 }), text('clean modules on one network layer', { size: .27, px: 80 })];
    this.key = ['Screens', 'Rules', 'Data'].map((s, i) => { const m = new T.Group(), b = new T.Mesh(new T.PlaneGeometry(.24, .24), new T.MeshBasicMaterial({ color: i ? layer[i] : '#cfd0d5', transparent: true })), n = label(s, { size: .23, px: 80 }); n.position.x = .24; m.add(b, n); g.add(m); return m; });
    this.d = new T.Object3D(); this.c = new T.Color(); this.layout(false);
  }
  // Wide: four rows of six. Tall: fives, then four.
  layout(tall) {
    this.tall = tall; const rows = tall ? [5, 5, 5, 5, 4] : [6, 6, 6, 6], W = rows[0] * CARD.w, top = tall ? 2.6 : 1.85, end = top - rows.length * CARD.h; let m = 0;
    rows.forEach((n, r) => { for (let c = 0; c < n; c++, m++) { const x = (c - (n - 1) / 2) * CARD.w, y = top - r * CARD.h; [.16, -.14, -.31].forEach((o, l) => this.slabs[m * 3 + l].p1.set(x, y + o, 0)); this.names[m].position.set(x, y + .16, .19); this.names[m].scale.setScalar(tall ? 1.18 : 1); } });
    this.W = W; this.baseY = end + .02; this.base.position.y = this.baseY; this.baseName.position.set(0, this.baseY, .19);
    // Lanes run behind the cards, down the gaps between full columns and the two sides.
    this.laneX = Array.from({ length: rows[0] + 1 }, (_, i) => (i - rows[0] / 2) * CARD.w); this.laneTop = top + .4; this.lanes.geometry.dispose(); this.lanes.geometry = new T.BufferGeometry().setFromPoints(this.laneX.flatMap(x => [V(x, this.laneTop, -.1), V(x, this.baseY, -.1)]));
    this.before[0].position.set(0, 3.75, 0); const y = top + (tall ? 1.75 : 1.55), drop = tall ? .78 : .62; [y, y - drop].forEach((v, i) => { this.after[i].position.set(0, v, .1); this.after[i].scale.setScalar(tall ? 1.08 : 1); });
    this.key.forEach((k, i) => k.position.set((i - 1) * 1.5 - .45, this.baseY - .52, .1));
  }
  advance() { this.clean = !this.clean; return this.clean; }
  update(t, dt) {
    this.k = damp(this.k, this.clean ? 1.5 : 0, this.clean ? 1.3 : 2.2, dt); const d = this.d, spin = t * .1 * (1 - smooth(0, .4, this.k)), rot = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), spin), flat = new T.Quaternion();
    this.slabs.forEach((s, i) => {
      const k = smooth(0, 1, clamp(this.k * 1.05 - s.delay)); d.position.copy(s.p0).applyQuaternion(rot); d.position.lerp(s.p1, k);
      d.quaternion.copy(rot).multiply(s.q0).slerp(flat, k); d.scale.copy(s.s0).lerp(s.s1, k).clampScalar(.0001, 9); d.updateMatrix(); this.mesh.setMatrixAt(i, d.matrix); this.mesh.setColorAt(i, this.c.copy(s.c0).lerp(s.c1, k));
    });
    this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true; const show = (m, o) => { m.visible = o > .01; m.traverse(x => { if (x.material) x.material.opacity = o; }); };
    this.wires.rotation.y = spin; show(this.wires, .4 * (1 - smooth(0, .35, this.k))); this.before.forEach(m => show(m, this.tall ? 0 : 1 - smooth(0, .3, this.k)));
    const on = smooth(1.05, 1.4, this.k); for (const m of [...this.names, ...this.after, ...this.key, this.baseName, this.lanes]) show(m, on);
    this.base.scale.x = Math.max(.001, on * (this.W + .1)); this.base.visible = this.calls.visible = on > .01;
    for (let i = 0; i < 24; i++) { const f = (t * .32 + i * .618) % 1; d.position.set(this.laneX[i % this.laneX.length], this.laneTop + (this.baseY - this.laneTop) * f, -.02); d.quaternion.identity(); d.scale.setScalar(on * Math.min(1, f * 8) + .0001); d.updateMatrix(); this.calls.setMatrixAt(i, d.matrix); } this.calls.instanceMatrix.needsUpdate = true;
  }
}

// The little screen every role sees: the same trace, the same record.
let caseTex;
function caseScreen() {
  if (caseTex) return caseTex; const c = document.createElement('canvas'); c.width = 240; c.height = 520; const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 240, 520); x.fillStyle = '#f0f0f3'; x.beginPath(); x.roundRect(18, 64, 204, 150, 18); x.fill();
  x.strokeStyle = '#d9132b'; x.lineWidth = 6; x.lineJoin = 'round'; x.beginPath(); [[30, 146], [78, 146], [92, 132], [104, 146], [116, 88], [132, 192], [144, 146], [168, 146], [180, 134], [192, 146], [212, 146]].forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.stroke();
  [[190, '#141416'], [150, '#c9cad0'], [172, '#c9cad0'], [120, '#c9cad0']].forEach(([w, f], i) => { x.fillStyle = f; x.beginPath(); x.roundRect(18, 246 + i * 34, w, 13, 6); x.fill(); });
  x.fillStyle = '#d9132b'; x.beginPath(); x.roundRect(18, 434, 204, 48, 24); x.fill(); caseTex = new T.CanvasTexture(c); caseTex.colorSpace = T.SRGBColorSpace; return caseTex;
}

/* ---------- One patient case, shared by everyone who needs it ---------- */
export class Signal {
  constructor(world, at) {
    this.at = at; this.call = -1; const g = this.g = new T.Group(); g.position.copy(at); g.rotation.y = .5; world.root.add(g);
    const roles = ['Ambulance crews', 'Patients', 'Doctors', 'Care providers', 'Admins']; this.nodes = [];
    this.core = new T.Mesh(new T.IcosahedronGeometry(.5, 1), new T.MeshStandardMaterial({ color: ACCENT, emissive: '#d9132b', emissiveIntensity: .9, flatShading: true, roughness: .4 })); this.halo = glow('#d9132b', 4.2, .5); g.add(this.core, this.halo);
    const c = label('One patient case', { size: .26, align: 'center' }); c.position.y = -.95; g.add(c); this.boards = [c]; this.tags = [c];
    const line = new T.LineBasicMaterial({ color: '#85868d', transparent: true, opacity: .4 });
    roles.forEach((r, i) => {
      const p = [V(-4.6, .1, .9), V(-2.7, 2.45, -.4), V(4.6, .1, .9), V(2.7, 2.45, -.4), V(0, 3.35, -1)][i];
      const n = new T.Group(); n.position.copy(p); const ph = makePhone(600 / 1300), pane = ph.userData.screen; ph.scale.setScalar(1.45); ph.setShot(caseScreen()); const h = glow('#85868d', 2.4, 0);
      const l = label(r, { size: .27, align: 'center' }); l.position.y = -1; const rings = [0, 1, 2].map(() => { const m = new T.Mesh(new T.RingGeometry(.96, 1, 48), new T.MeshBasicMaterial({ color: '#85868d', transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false })); n.add(m); return m; });
      n.add(ph, l, h); g.add(n); this.tags.push(l); this.boards.push(n);
      const curve = new T.QuadraticBezierCurve3(p.clone(), p.clone().multiplyScalar(.5).add(V(0, 1.1, 0)), V(0, 0, 0));
      const wire = new T.Line(new T.BufferGeometry().setFromPoints(curve.getPoints(30)), line); wire.frustumCulled = false; g.add(wire); const dot = glow('#26262a', .42, 1); g.add(dot);
      this.nodes.push({ n, pane, h, curve, dot, rings, p, wire, wide: p.clone() });
    });
    this.orbit = new T.InstancedMesh(new T.BoxGeometry(.2, .42, .03), new T.MeshStandardMaterial({ color: '#ffffff', emissive: '#8d8e95', roughness: .4 }), 11); this.orbit.frustumCulled = false; g.add(this.orbit); this.d = new T.Object3D();
  }
  layout(tall) {
    this.tall = tall; const at = [V(-2.6, -.75, .9), V(-2.65, 2.35, 0), V(2.6, -.75, .9), V(2.65, 2.35, 0), V(0, 3.3, -.4)];
    this.nodes.forEach((o, i) => { o.p.copy(tall ? at[i] : o.wide); o.n.position.copy(o.p); o.curve.v0.copy(o.p); o.curve.v1.copy(o.p).multiplyScalar(.5); o.curve.v1.y += tall ? .5 : 1.1; o.wire.geometry.setFromPoints(o.curve.getPoints(30)); });
  }
  start(t) { this.call = t; return this.g.localToWorld(this.nodes[2].p.clone()); }
  update(t, dt, cam) {
    const c = this.call < 0 ? 99 : t - this.call; this.core.rotation.set(t * .3, t * .4, 0); const b = 1 + .12 * Math.pow(Math.max(0, Math.sin(t * 3.4)), 12); this.core.scale.setScalar(b); this.halo.scale.setScalar(4.2 * b);
    this.boards.forEach(m => billboard(m, cam));
    this.tags.forEach(m => m.scale.setScalar(this.tall ? 1.3 : 1));
    this.nodes.forEach((o, i) => {
      let k = (t * .22 + i * .37) % 2; k = k > 1 ? 2 - k : k; let lit = 0;
      if (c < 6) { if (i === 0) { k = clamp(c / .9); lit = 1; } if (i === 2) { k = 1 - clamp((c - .9) / .9); lit = smooth(1.6, 1.9, c); } lit *= 1 - smooth(5, 6, c); }
      o.dot.position.copy(o.curve.getPoint(k)); o.dot.scale.setScalar(.42 + lit * .5); o.h.material.opacity = damp(o.h.material.opacity, lit * .8, 8, dt);
      o.pane.material.color.setScalar(.94 + lit * .06);
      o.rings.forEach((m, j) => { const x = ((c * .8 + j / 3) % 1); m.scale.setScalar(.6 + x * 1.3); m.material.opacity = i === 2 ? lit * (1 - x) * .8 : 0; });
    });
    for (let i = 0; i < 11; i++) { const a = i / 11 * 6.2832 + t * .16; this.d.position.set(Math.cos(a) * 1.75, Math.sin(a * 2 + t * .5) * .22, Math.sin(a) * 1.75); this.d.rotation.set(0, -a + Math.PI / 2, 0); this.d.updateMatrix(); this.orbit.setMatrixAt(i, this.d.matrix); }
    this.orbit.instanceMatrix.needsUpdate = true;
  }
}

/* ---------- Skills, overhead ---------- */
export class Skills {
  constructor(world, at) {
    this.draw = 0; this.at = 0; const g = new T.Group(); g.position.copy(at); world.root.add(g); this.parts = [];
    // [azimuth, elevation] of each group's centre, in degrees
    const spots = [[-35, 20], [-16, 36], [3, 17], [21, 36], [39, 20]], R = 26;
    const on = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return V(Math.sin(a) * Math.cos(e) * R, Math.sin(e) * R, -Math.cos(a) * Math.cos(e) * R); };
    DATA.skills.forEach((grp, i) => {
      const [az, el] = spots[i], n = grp.skills.length, stars = grp.skills.map((s, j) => on(az + (j % 2 ? 3.2 : -3.2) + range(-1, 1), el + (n / 2 - j) * 2.75));
      const pts = []; for (let j = 1; j < n; j++) pts.push(stars[j - 1], stars[j]);
      const line = new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: SOFT, transparent: true, opacity: 0, fog: false })); g.add(line);
      const add = (text, p, o, dy) => { const m = label(text, { fog: false, align: 'center', ...o }); m.position.copy(p); m.lookAt(0, 0, 0); m.position.y += dy; m.material.opacity = 0; g.add(m); return m; };
      const items = stars.map((p, j) => { const s = glow(j ? '#26262a' : '#d9132b', j ? 1.1 : 1.7, 0); s.material.fog = false; s.position.copy(p); g.add(s); return { s, m: add(grp.skills[j], p, { size: .41, px: 64 }, -.5) }; });
      this.parts.push({ line, items, head: add(grp.title, on(az, el + (n / 2) * 2.75 + 3.1), { size: .8, font: SERIF, color: INK, px: 110 }, 0), delay: i * .16, show: 1, mid: on(az, el + 1.1), rows: n });
    });
    this.g = g;
  }
  // A tall screen shows one group at a time, large, instead of five cut off at the edges.
  layout(tall) { this.tall = tall; this.g.rotation.x = tall ? .26 : 0; this.g.updateMatrixWorld(); }
  advance() { this.at = (this.at + 1) % this.parts.length; }
  update(t, dt, near, cam) {
    const flat = this.tall && this.g.getWorldQuaternion(new T.Quaternion()).invert().multiply(cam.getWorldQuaternion(new T.Quaternion()));
    this.draw = damp(this.draw, near ? 1.6 : 0, near ? .9 : 2, dt); this.g.visible = this.draw > .01;
    this.parts.forEach((p, i) => { p.show = damp(p.show, !this.tall || i === this.at ? 1 : 0, 5, dt); const k = smooth(0, .7, this.draw - (this.tall ? 0 : p.delay)) * p.show; p.line.material.opacity = k * .4; p.head.material.opacity = this.tall ? 0 : k; p.items.forEach((o, j) => { o.s.material.opacity = k * (.7 + .3 * Math.sin(t * 1.5 + i * 3 + j)); o.m.material.opacity = k; o.q ??= o.m.quaternion.clone(); o.m.quaternion.copy(flat || o.q); o.m.scale.setScalar(this.tall ? 1.2 : 1); }); });
  }
}

/* ---------- Hello ---------- */
// The driver card shown when a race ends: initials, name, experience.
function driverCard() {
  const W = 1100, H = 1440, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H;
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const draw = () => {
    const font = n => { x.font = SERIF.replace('{s}', n); }, plate = 1010;
    x.fillStyle = '#d9132b'; x.fillRect(0, 0, W, H);
    // Speed stripes behind the driver.
    x.fillStyle = '#b30f22'; for (const [a, w] of [[-60, 150], [170, 60], [760, 210], [1040, 50]]) { x.beginPath(); x.moveTo(a + 330, 0); x.lineTo(a + 330 + w, 0); x.lineTo(a + w, plate); x.lineTo(a, plate); x.fill(); }
    x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; font(940); x.fillText('ND', W / 2 - 20, plate - 172);
    x.fillStyle = '#141416'; x.fillRect(0, plate, W, H - plate); x.fillStyle = '#ffffff'; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    font(96); x.fillText('NEESARG', 62, plate + 118); font(214); x.fillText('DARJI', 56, plate + 292);
    // Experience, on a slanted white tag.
    font(92); const s = '5+ YRS EXP', w = x.measureText(s).width + 76, X = W - w - 54, Y = plate + 176; x.beginPath(); x.moveTo(X + 28, Y); x.lineTo(X + w, Y); x.lineTo(X + w - 28, Y + 118); x.lineTo(X, Y + 118); x.fill(); x.fillStyle = '#d9132b'; x.fillText(s, X + 36, Y + 91);
    const q = 40, y = H - q * 2; for (let i = 0; i * q < W; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#ffffff' : '#141416'; x.fillRect(i * q, y + j * q, q, q); }
    t.needsUpdate = true;
  };
  draw();
  const g = new T.Group(), w = W / H, front = new T.Mesh(roundPlane(w, 1, .022), new T.MeshBasicMaterial({ map: t, fog: false })), back = new T.Mesh(new T.BoxGeometry(w - .02, .98, .018), new T.MeshStandardMaterial({ color: '#131316', roughness: .5 }));
  back.position.z = -.011; g.add(back, front); return g;
}
export class Hello {
  constructor(world, at, act) {
    const g = new T.Group(); g.position.copy(at); world.root.add(g); this.hits = [];
    const p = this.phone = driverCard(); p.scale.setScalar(2.6); p.position.set(-1.2, 2.06, 0); p.rotation.y = .3; g.add(p);
    const h = this.title = label('Say hello', { size: .62, font: SERIF, px: 160 }); g.add(h);
    // In a headset there is no page around the world, so the links become physical.
    const panel = this.panel = new T.Group(); panel.visible = false; g.add(panel);
    [['Email me', 'email'], ['LinkedIn', 'linkedin'], ['Resume (PDF)', 'resume']].forEach(([s, k], i) => {
      const b = new T.Group(); b.position.set(.25, 1.95 - i * .5, .05); b.rotation.y = -.14;
      const pill = new T.Mesh(roundPlane(1.9, .4, .2).translate(.95, 0, 0), new T.MeshBasicMaterial({ color: i ? '#1b1b1e' : '#d9132b' })), l = label(s, { size: .17, color: '#ffffff' }); l.position.set(.24, 0, .01);
      pill.userData.pick = () => act(k); b.add(pill, l); panel.add(b); this.hits.push(pill);
    });
  }
  // Portrait screens are too narrow for side by side, so stack instead.
  layout(tall) { this.phone.position.x = tall ? 0 : -1.2; this.title.position.set(tall ? -1.42 : .3, tall ? 3.85 : 2.6, 0); this.title.rotation.y = tall ? 0 : -.14; }
  update(t) { this.phone.position.y = 2.06 + Math.sin(t * .7) * .04; this.phone.rotation.y = .24 + Math.sin(t * .4) * .05; }
}
