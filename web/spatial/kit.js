// Shared helpers: text in 3D, phones, easing.
import * as T from './vendor/three.bundle.min.js';

export const INK = '#141416', ACCENT = '#d9132b', SOFT = '#85868d', MUTED = '#55565c', COOL = '#85868d';
export const SERIF = 'italic 800 {s}px "Barlow Condensed", Impact, sans-serif', SANS = '600 {s}px "Titillium Web", system-ui, sans-serif';
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
export const PHONE = matchMedia('(pointer: coarse)').matches;

let seed = 20;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export const range = (a, b) => a + (b - a) * rnd();

const ASSETS = '../assets/';                 // Flutter serves its bundled assets here
const loader = new T.TextureLoader(), cache = new Map();
export function photo(path) {
  if (!cache.has(path)) {
    cache.set(path, loader.loadAsync(ASSETS + path).then(t => {
      t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
    }).catch(() => { cache.delete(path); return null; }));
  }
  return cache.get(path);
}

function wrap(ctx, text, max) {
  if (!max) return text.split('\n');
  return text.split('\n').flatMap(par => {
    const lines = []; let line = '';
    for (const w of par.split(' ')) {
      const next = line ? line + ' ' + w : w;
      if (ctx.measureText(next).width > max && line) { lines.push(line); line = w; } else line = next;
    }
    return [...lines, line];
  });
}

// Draws text to a canvas. `size` is the letter size in metres.
export function textTexture(text, { size = .2, font = SANS, color = INK, width = 0, align = 'left', lead = 1.25, px = 96 } = {}) {
  const s = px, k = s / size, c = document.createElement('canvas'), x = c.getContext('2d'), f = font.replace('{s}', s);
  x.font = f;
  const lines = wrap(x, text, width * k), pad = Math.ceil(s * .3);
  const w = Math.ceil(Math.max(...lines.map(l => x.measureText(l).width))) + pad * 2, h = Math.ceil(lines.length * s * lead) + pad * 2;
  c.width = w; c.height = h; x.font = f; x.fillStyle = color; x.textBaseline = 'middle'; x.textAlign = align;
  const ax = align === 'center' ? w / 2 : pad;
  lines.forEach((l, i) => x.fillText(l, ax, pad + (i + .5) * s * lead));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return { t, w: w / k, h: h / k, pad: pad / k };
}

export function label(text, o = {}) {
  if (o.font === SERIF) text = text.toUpperCase();
  const { t, w, h, pad } = textTexture(text, o);
  const g = new T.PlaneGeometry(w, h);
  if ((o.align ?? 'left') === 'left') g.translate(w / 2 - pad, 0, 0);
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: o.fog ?? true, side: o.side ?? T.FrontSide }));
  m.userData = { w, h }; m.renderOrder = 2;
  return m;
}

function roundRect(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
export function roundPlane(w, h, r) {
  const g = new T.ShapeGeometry(roundRect(w, h, r), 8), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
  return g;
}
export { roundRect };

const metal = new T.MeshStandardMaterial({ color: '#3a3a3e', metalness: 1, roughness: .24 });
const bodies = new Map();
// A phone one unit tall. aspect is the screen's width / height.
export function makePhone(aspect) {
  const key = aspect.toFixed(3), w = aspect * .97 + .03, r = .07;
  if (!bodies.has(key)) {
    const body = new T.ExtrudeGeometry(roundRect(w - .014, .986, r), { depth: .03, bevelEnabled: true, bevelSize: .007, bevelThickness: .007, bevelSegments: 3, curveSegments: 10 });
    bodies.set(key, { body: body.translate(0, 0, -.022), screen: roundPlane(w - .026, .974, r - .008).translate(0, 0, .0162), icon: roundPlane(.2, .2, .045).rotateY(Math.PI).translate(0, .2, -.0305) });
  }
  const g = bodies.get(key), root = new T.Group();
  const body = new T.Mesh(g.body, metal);
  const screen = new T.Mesh(g.screen, new T.MeshBasicMaterial({ color: '#e6e7ea', fog: false }));
  root.add(body, screen);
  root.userData = { screen, w, hit: body };
  root.setIcon = tex => { if (tex) root.add(new T.Mesh(g.icon, new T.MeshBasicMaterial({ map: tex, color: '#ffffff' }))); };
  root.setShot = tex => { if (!tex) return; screen.material.map = tex; screen.material.color.set('#ffffff'); screen.material.needsUpdate = true; };
  return root;
}
