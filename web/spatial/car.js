// A single-seater built in code, to the 2026 rules' proportions: 3.4 m between
// the axles, 1.9 m wide. It faces -z and sits on y = 0. An original livery.
import * as T from './vendor/three.bundle.min.js';
import { SERIF, damp, textTexture } from './kit.js';

const V = (x, y, z) => new T.Vector3(x, y, z);

// Skins a row of rounded cross-sections. Each is [z, width, height, centre y, centre x, squareness].
function loft(rows, seg = 36) {
  const curve = k => new T.CatmullRomCurve3(rows.map(r => V(...k(r))), false, 'centripetal');
  const a = curve(r => [r[0], r[1], r[2]]), b = curve(r => [r[0], r[3], r[4] ?? 0]), n = (rows.length - 1) * 8, pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const s = a.getPoint(i / n), c = b.getPoint(i / n), e = 2 / (rows[Math.min(rows.length - 1, Math.round(i / 8))][5] ?? 2.6);
    for (let j = 0; j < seg; j++) {
      const t = j / seg * Math.PI * 2, x = Math.cos(t), y = Math.sin(t);
      pos.push(c.z + Math.sign(x) * Math.abs(x) ** e * s.y / 2, c.y + Math.sign(y) * Math.abs(y) ** e * s.z / 2, s.x);
      if (i < n) { const p = i * seg + j, q = i * seg + (j + 1) % seg; idx.push(p, q, p + seg, q, q + seg, p + seg); }
    }
  }
  for (const i of [0, n]) { const c = b.getPoint(i / n), m = pos.length / 3; pos.push(c.z, c.y, c.x); for (let j = 0; j < seg; j++) idx.push(m, i * seg + j, i * seg + (j + 1) % seg); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// A wing element: a cambered blade, `span` wide, leading edge forwards.
function blade(span, chord, camber, tilt) {
  const s = new T.Shape(), n = 14, up = [], lo = [];
  for (let i = 0; i <= n; i++) { const x = i / n, c = camber * 4 * x * (1 - x), h = .055 * chord * Math.sqrt(x + .01) * (1 - x) * 3; up.push([x * chord, -c + h]); lo.unshift([x * chord, -c - h]); }
  [...up, ...lo].forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p));
  return new T.ExtrudeGeometry(s, { depth: span, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -span / 2).rotateY(-Math.PI / 2).rotateX(-tilt);
}
const rod = (a, b, r = .012) => { const d = b.clone().sub(a), g = new T.CylinderGeometry(r, r, d.length(), 8); return g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
const plate = (pts, x, w = .02) => { const s = new T.Shape(pts.map(p => new T.Vector2(-p[0], p[1]))); return new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2).translate(x, 0, 0); };

// One buffer per material keeps the whole car to a handful of draw calls.
function merge(list) {
  const pos = [], nor = [];
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; if (!g.attributes.normal) g.computeVertexNormals(); for (const v of g.attributes.position.array) pos.push(v); for (const v of g.attributes.normal.array) nor.push(v); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g;
}

export function makeCar() {
  const car = new T.Group(), body = new T.Group(); car.add(body);
  const red = [], black = [], white = [], gloss = [];
  // Nose, tub, engine cover, sidepods.
  red.push(loft([[-2.78, .13, .07, .25], [-2.6, .2, .13, .28], [-2.1, .27, .21, .36], [-1.6, .36, .3, .43], [-1.05, .5, .4, .47], [-.5, .66, .45, .47], [.05, .72, .45, .45], [.6, .72, .46, .44], [1.2, .56, .4, .4], [1.8, .34, .28, .36], [2.2, .2, .17, .34]]));
  red.push(loft([[.3, .25, .36, .84, 0, 2.2], [.42, .31, .44, .8, 0, 2.2], [.8, .32, .52, .7], [1.3, .24, .44, .6], [1.8, .15, .3, .5], [2.25, .08, .14, .42]]));
  for (const s of [-1, 1]) {
    red.push(loft([[-.32, .42, .3, .46, s * .5, 4], [-.1, .5, .35, .44, s * .52, 4], [.35, .52, .35, .41, s * .52, 3.6], [.9, .44, .29, .36, s * .46, 3], [1.4, .28, .2, .29, s * .34, 2.6], [1.85, .12, .1, .24, s * .24]]));
    gloss.push(loft([[-.335, .37, .22, .48, s * .5, 4], [-.3, .37, .22, .48, s * .5, 4]]));       // intakes
    white.push(loft([[-.2, .02, .035, .5, s * .772], [.1, .02, .045, .49, s * .785], [.6, .02, .035, .45, s * .745], [1, .015, .02, .41, s * .65]], 12));
    // Wheel arms, mirrors, floor fences.
    for (const [z, w, x] of [[-1.75, .2, .68], [1.65, .15, .62]]) {
      const b = z < 0 ? .46 : .36; black.push(rod(V(s * w, b + .06, z + .3), V(s * x, .48, z)), rod(V(s * w, b + .04, z - .22), V(s * x, .48, z)), rod(V(s * w, b - .14, z + .28), V(s * x, .22, z)), rod(V(s * w, b - .14, z - .24), V(s * x, .22, z)), rod(V(s * w, b + .02, z + .02), V(s * x, .24, z), .014));
    }
    black.push(rod(V(s * .34, .64, -.52), V(s * .6, .74, -.5), .009)); gloss.push(loft([[-.55, .17, .085, .75, s * .67, 4], [-.5, .19, .1, .75, s * .67, 4], [-.46, .18, .09, .75, s * .67, 4]], 20));
    black.push(plate([[-.78, .05], [-.72, .16], [-.5, .19], [-.3, .085], [.6, .085], [.6, .05]], s * .74, .015));
    // End plates.
    red.push(plate([[-2.74, .05], [-2.68, .24], [-2.2, .31], [-2.16, .05]], s * .915)); black.push(plate([[-2.74, .03], [-2.74, .06], [-2.14, .06], [-2.14, .03]], s * .915, .09));
    red.push(plate([[2.02, .42], [1.98, .93], [2.5, .97], [2.54, .6], [2.36, .42]], s * .53)); black.push(rod(V(s * .1, .4, 2.12), V(s * .12, .84, 2.2), .016));
  }
  // Floor, plank and diffuser.
  const f = new T.Shape([[-.3, -1.15], [-.74, -.75], [-.76, .6], [-.5, 1.3], [-.48, 2.1], [.48, 2.1], [.5, 1.3], [.76, .6], [.74, -.75], [.3, -1.15]].map(p => new T.Vector2(p[0], -p[1])));
  black.push(new T.ExtrudeGeometry(f, { depth: .03, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, .045, 0));
  for (let i = -2; i <= 2; i++) black.push(plate([[1.7, .06], [2.12, .06], [2.14, .24], [1.7, .12]], i * .2, .012));
  // Front wing in three parts, rear wing in three.
  black.push(blade(1.82, .26, .03, -.05).translate(0, .1, -2.72)); red.push(blade(1.82, .2, .035, .2).translate(0, .14, -2.52)); white.push(blade(1.82, .15, .03, .42).translate(0, .2, -2.38));
  black.push(blade(1.05, .34, .05, .12).translate(0, .82, 2.04)); red.push(blade(1.05, .2, .035, .55).translate(0, .88, 2.31)); black.push(blade(1.0, .16, .02, .25).translate(0, .46, 2.16));
  for (const s of [-1, 1]) black.push(rod(V(s * .06, .29, -2.5), V(s * .12, .15, -2.6), .012));
  // Cockpit, headrest, halo, camera.
  gloss.push(loft([[-.62, .12, .05, .675, 0, 2.2], [-.45, .36, .07, .68, 0, 2.2], [-.1, .46, .08, .675, 0, 2.2], [.24, .42, .08, .68, 0, 2.2], [.32, .2, .05, .7, 0, 2.2]]));
  gloss.push(loft([[.285, .17, .2, .9, 0, 2.2], [.31, .18, .21, .9, 0, 2.2]], 24));
  const ring = new T.CatmullRomCurve3([V(-.3, .7, .3), V(-.34, .83, .08), V(-.32, .9, -.22), V(-.17, .92, -.5), V(0, .92, -.58), V(.17, .92, -.5), V(.32, .9, -.22), V(.34, .83, .08), V(.3, .7, .3)]);
  black.push(new T.TubeGeometry(ring, 60, .026, 10), rod(V(0, .91, -.58), V(0, .66, -.82), .02)); red.push(loft([[.4, .2, .035, 1.015], [.5, .22, .05, 1.015], [.58, .16, .03, 1.015]], 16));
  // Helmet.
  white.push(new T.SphereGeometry(.135, 24, 18).translate(0, .8, 0)); gloss.push(new T.SphereGeometry(.139, 24, 10, Math.PI * 1.12, Math.PI * .76, 1.15, .55).translate(0, .8, 0));

  const M = (o) => new T.MeshStandardMaterial({ side: T.DoubleSide, ...o });
  const paint = M({ color: '#c00015', roughness: .24, metalness: .3, envMapIntensity: .95 }), carbon = M({ color: '#0d0d0f', roughness: .42, metalness: .3, envMapIntensity: .8 }), chalk = M({ color: '#ffffff', roughness: .35 }), dark = M({ color: '#060607', roughness: .12, metalness: .4 });
  [[red, paint], [black, carbon], [white, chalk], [gloss, dark]].forEach(([g, m]) => body.add(new T.Mesh(merge(g), m)));

  const decal = (s, size, color, at, rot) => { const { t, w, h } = textTexture(s, { size, font: SERIF, color, align: 'center', px: 110 }); const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.position.set(...at); m.rotation.set(...rot); body.add(m); };
  decal('NEESARG DARJI', .135, '#ffffff', [0, .90, 2.515], [-.16, 0, 0]);
  for (const s of [-1, 1]) { decal('FLUTTER', .17, '#ffffff', [s * .79, .42, .28], [0, s * Math.PI / 2, 0]); decal('ND', .2, '#ffffff', [s * .555, .76, 2.25], [0, s * Math.PI / 2, 0]); decal('ND', .2, '#ffffff', [s * .168, .76, .86], [0, s * 1.5, 0]); }
  const lamp = new T.Mesh(new T.BoxGeometry(.07, .12, .03), new T.MeshBasicMaterial({ color: '#ff1a2e' })); lamp.position.set(0, .33, 2.24); body.add(lamp);

  // Wheels: slick, red-banded soft tyre, dark disc with a bright nut.
  const wheels = [], tyreM = M({ color: '#0f0f11', roughness: .85, envMapIntensity: .8 }), band = new T.MeshBasicMaterial({ color: '#e0122a', side: T.DoubleSide }), rim = M({ color: '#2c2c30', roughness: .35, metalness: .7 }), nut = new T.MeshBasicMaterial({ color: '#ffffff' });
  for (const [x, z, r, w] of [[-.8, -1.75, .355, .29], [.8, -1.75, .355, .29], [-.76, 1.65, .36, .37], [.76, 1.65, .36, .37]]) {
    const hub = new T.Group(), spin = new T.Group(), o = Math.sign(x); hub.position.set(x, r, z); hub.add(spin); body.parent.add(hub);
    const c = .05, pr = [[.22, -w / 2 + .01], [r - c, -w / 2], [r - .015, -w / 2 + .018], [r, -w / 2 + c], [r, w / 2 - c], [r - .015, w / 2 - .018], [r - c, w / 2], [.22, w / 2 - .01]].map(p => new T.Vector2(...p));
    spin.add(new T.Mesh(new T.LatheGeometry(pr, 56).rotateZ(Math.PI / 2), tyreM));
    const side = (g, m, d) => { const k = new T.Mesh(g, m); k.rotation.y = o * Math.PI / 2; k.position.x = o * (w / 2 + d); spin.add(k); };
    side(new T.RingGeometry(.262, .28, 56, 1, .25, 2.6), band, .002); side(new T.RingGeometry(.262, .28, 56, 1, .25 + Math.PI, 2.6), band, .002);
    side(new T.CircleGeometry(.225, 40), rim, -.012); side(new T.CircleGeometry(.03, 16), nut, -.004);
    const sp = []; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; sp.push(new T.BoxGeometry(.012, .15, .006).translate(0, .125, 0).rotateZ(a)); } side(merge(sp), carbon, -.006);
    wheels.push({ hub, spin, r, front: z < 0 });
  }
  // A soft contact shadow.
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'); x.filter = 'blur(13px)'; x.fillStyle = 'rgba(0,0,0,.78)'; x.beginPath(); x.roundRect(30, 30, 68, 196, 22); x.fill();
  const sh = new T.Mesh(new T.PlaneGeometry(2.9, 6.7).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, fog: false })); sh.position.y = .022; sh.renderOrder = 1; car.add(sh);

  let steer = 0, squat = 0, was = 0;
  car.drive = (v, yawRate, dt, t, revs) => {
    steer = damp(steer, T.MathUtils.clamp(yawRate * 1.6, -.4, .4), 8, dt); squat = damp(squat, T.MathUtils.clamp((v - was) / dt * .0012, -.02, .02), 6, dt); was = v;
    wheels.forEach(w => { w.spin.rotation.x -= v * dt / w.r; if (w.front) w.hub.rotation.y = steer; });
    body.rotation.x = squat; body.rotation.z = -yawRate * .018; body.position.y = Math.sin(t * 57) * .0016 * (.4 + revs) + Math.sin(t * 13.7) * .004 * Math.min(1, v / 20);
    lamp.material.color.setScalar(v < was - .05 ? 1 : .0).lerp(new T.Color('#ff1a2e'), .75);
  };
  car.shadow = sh; return car;
}
