// Boot, travel, input and the interface. The scenery lives in world.js,
// the work in exhibits.js, headsets and AR in xr.js.
import * as T from './vendor/three.bundle.min.js';
import { DATA } from './data.js';
import { clamp, damp, smooth, PHONE } from './kit.js';
import { World } from './world.js';
import { Apps, Storm, Modules, Signal, Skills, Hello } from './exhibits.js';
import { Sound } from './audio.js';
import { XR } from './xr.js';

const $ = id => document.getElementById(id), V = (x, y, z) => new T.Vector3(x, y, z);
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, EYE = 1.65;
const open_ = { email: () => { location.href = 'mailto:' + DATA.contact.email; }, linkedin: () => window.open(DATA.contact.linkedIn, '_blank', 'noopener'), resume: () => window.open('../' + DATA.resume, '_blank', 'noopener') };

const STOPS = [
  { name: 'Arrival', pos: V(0, EYE, 4), look: V(0, 3.1, -14), title: 'You’re on the other side', text: PHONE ? 'Swipe up to travel, swipe sideways to look around. Tap the water.' : 'Scroll to travel, drag to look around, or walk with W A S D. Click the water.', action: () => 'Start the tour' },
  { name: 'Apps', pos: V(0, EYE, -31), look: V(-.5, 1.5, -40), title: 'Nine apps, all live', text: 'Retail, telemedicine, home care and lab visits, all on the App Store. Pick any phone up to see its screens.', action: () => 'Pick one up' },
  { name: 'Crashes', pos: V(-9, EYE, -51), look: V(-20.6, 4.5, -67), title: '5.3 million crash reports', text: 'Every point of light is a hundred crash reports from eXtra’s retail app. Reading them one by one was never going to work.', action: () => ['Sort the noise', 'Fix the splash screen', 'Bring the storm back'][storm.step] },
  { name: 'Architecture', pos: V(8.5, EYE, -83), look: V(14.6, 2.5, -93), title: '26 tangled modules', text: 'Underneath the same eXtra app sit 26 modules. Here they are before the rebuild.', action: () => modules.clean ? 'Tangle it again' : 'Untangle it' },
  { name: 'Healthcare', pos: V(-6, EYE, -111), look: V(-12.4, 2.7, -121), title: 'One case, many hands', text: 'More than 11 connected apps for AL OBEIKAN put patients, doctors, care providers, ambulance crews and admins on the same platform.', action: () => 'Call the doctor' },
  { name: 'Skills', pos: V(4, EYE, -138), look: V(5.2, 13, -162), title: 'Look up', text: 'Five groups of skills, from Dart to agents. Drag to find them all.' },
  { name: 'Contact', pos: V(0, EYE, -166), look: V(-.45, 1.45, -174), title: 'Open to work', text: `${DATA.contact.role}, based in ${DATA.contact.location}.`, links: true },
];
const END = STOPS.length - 1;

/* ---------- Renderer ---------- */
const canvas = $('scene'); let renderer;
try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { fail(); }
function fail() { document.body.classList.add('failed'); $('introText').textContent = 'This browser can’t show 3D graphics right now. The classic site has all the same work.'; $('introActions').innerHTML = '<a class="primary" href="../">Open the classic site</a>'; }

let world, apps, storm, modules, signal, skills, hello, xr, composer, bloom;
const scene = new T.Scene(), rig = new T.Group(), camera = new T.PerspectiveCamera(60, 1, .05, 900), sound = new Sound();
rig.add(camera); scene.add(rig);
// Drops between a phone in your hand and the world behind it.
const veil = new T.Mesh(new T.PlaneGeometry(40, 24), new T.MeshBasicMaterial({ color: '#0a0706', transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
veil.position.z = -2.4; veil.renderOrder = 6; veil.visible = false; camera.add(veil);

/* ---------- Where you are: a place on the route, plus how far you've strayed ---------- */
let u = 0, want = 0, inside = false, enterK = 0, stop = 0, idle = 0, lastWheel = 0;
const stray = V(0, 0, 0), vel = V(0, 0, 0), look = { yaw: 0, pitch: 0, ty: 0, tp: 0 }, tilt = { on: false, yaw: 0, pitch: 0, zero: null }, keys = {};
const posCurve = new T.CatmullRomCurve3(STOPS.map(s => s.pos), false, 'catmullrom', .5);
// Wide screens frame each exhibit right of the caption; tall ones centre it above.
const WIDE = STOPS.map(s => s.look), TALL = WIDE.map((l, i) => V([0, 0, -20, 16.2, -11.5, 4.6, 0][i], l.y - [0, 0, 0, 0, 0, 0, .1][i], l.z)), lookCurve = new T.CatmullRomCurve3(WIDE, false, 'catmullrom', .5);
const ease = x => { const i = Math.min(Math.floor(x), END - 1), f = x - i; return (i + f * f * (3 - 2 * f)) / END; };
const railPos = (x, o) => posCurve.getPoint(ease(x), o), railLook = (x, o) => lookCurve.getPoint(ease(x), o);
const angles = (p, l) => { const d = l.clone().sub(p); return { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) }; };
const turn = a => Math.atan2(Math.sin(a), Math.cos(a));

function travel(to) {
  to = clamp(to, 0, END); release();
  if (CALM && Math.abs(to - u) > .05) { $('fade').classList.add('on'); setTimeout(() => { u = want = to; stray.set(0, 0, 0); look.ty = look.tp = look.yaw = look.pitch = 0; $('fade').classList.remove('on'); }, 240); } else want = to;
}
// Walking off near another stop makes that stop current, without moving you.
function rebase(i) {
  const a = angles(railPos(u), railLook(u)), p = railPos(u).add(stray); u = want = i; const b = angles(railPos(u), railLook(u));
  stray.copy(p).sub(railPos(u)); const d = turn(a.yaw - b.yaw), e = a.pitch - b.pitch; look.yaw += d; look.ty += d; look.pitch += e; look.tp += e;
}

/* ---------- Interface ---------- */
STOPS.forEach((s, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = s.name; b.onclick = () => travel(i); li.append(b); $('stopList').append(li); s.li = li; s.btn = b; });
let sayTimer;
function caption(title, text) {
  clearTimeout(sayTimer); $('caption').classList.add('swap');
  sayTimer = setTimeout(() => {
    const s = STOPS[stop]; $('capTitle').textContent = title; $('capText').textContent = text; const box = $('capActions'); box.replaceChildren();
    if (s.links) {
      const a = (t, h, hot) => { const e = document.createElement('a'); e.textContent = t; e.href = h; if (hot) e.className = 'primary'; if (!h.startsWith('mailto')) { e.target = '_blank'; e.rel = 'noopener'; } box.append(e); };
      a('Email me', 'mailto:' + DATA.contact.email, true); a('LinkedIn', DATA.contact.linkedIn); a('Resume', '../' + DATA.resume);
    } else if (s.action) { const b = document.createElement('button'); b.type = 'button'; b.className = 'primary'; b.textContent = s.action(); b.onclick = act; box.append(b); }
    $('caption').classList.remove('swap');
  }, 220);
  xr?.draw(title, text, STOPS[stop].action?.());
}
// What to say at a stop depends on what you've already done there.
function tell(i) {
  const s = STOPS[i];
  if (s.name === 'Arrival' && xr?.mode) return [s.title, 'Use the buttons on this panel, or push a thumbstick, to travel. Point at things to pick them up.'];
  if (s.name === 'Crashes') return [[s.title, '71% weren’t crashes at all', '116K crashes, one pass'][storm.step], [s.text, 'They were network drops, now lying quietly on the water. What’s still burning is the real problem.', 'Fixing a splash-screen crash cleared 116,000 crashes for 35,000 users. Those are the sparks flying out, drawn to the same scale.'][storm.step]];
  if (s.name === 'Architecture' && modules.clean) return ['Clean architecture', 'All 26 modules, each split into the same three layers, with state in Bloc and Cubit and a single Dio network layer underneath.'];
  return [s.title, s.text];
}
const say = text => caption(STOPS[stop].title, text);
function setStop(i) {
  stop = i; STOPS.forEach((s, j) => { s.li.classList.toggle('now', j === i); j === i ? s.btn.setAttribute('aria-current', 'step') : s.btn.removeAttribute('aria-current'); });
  $('prev').disabled = i === 0; $('next').disabled = i === END; caption(...tell(i));
}
$('prev').onclick = () => go(-1); $('next').onclick = () => go(1);
function go(d) { if (xr?.mode === 'vr') { const i = clamp(stop + d, 0, END); u = want = i; placeRig(); setStop(i); release(); sound.note(330, { long: .6 }); } else travel(Math.round(want) + d); }

function act() {
  switch (STOPS[stop].name) {
    case 'Arrival': return go(1);
    case 'Apps': return pick(apps.phones[0]);
    case 'Crashes': {
      const s = storm.advance(); sound.storm([.5, .1, .05][s]); sound.chord([110, 220, 293.7][s], s ? undefined : [0, 3, 6]);
      return caption(...tell(stop));
    }
    case 'Architecture': { const c = modules.advance(); sound.chord(c ? 261.6 : 130.8, c ? undefined : [0, 1, 6]); return caption(...tell(stop)); }
    case 'Healthcare': { const at = signal.start(world.time.value); sound.note(523, { at: signal.nodes[0].p.clone().add(signal.at).toArray() }); setTimeout(() => sound.ring(at.toArray()), 1600); return caption('Incoming call', 'Calls arrive by VoIP push on iOS and FCM on Android. The ambulance and doctor apps are connected, so both sides work on the same patient case.'); }
  }
}

/* ---------- Picking phones up ---------- */
function pick(p) {
  if (apps.held === p) { apps.next(p); sound.note(740, { long: .3, vol: .07 }); return; }
  const a = p.userData.app; $('cardName').textContent = a.name; $('cardTag').textContent = a.tag; $('cardBlurb').textContent = a.blurb; $('cardLink').href = a.url; $('card').hidden = false; document.body.classList.add('holding'); sound.note(440, { long: .8 });
  if (xr.mode) { const m = camera.matrixWorld.clone(), pos = V(.02, -.06, -.55).applyMatrix4(m), me = V(0, 0, 0).setFromMatrixPosition(m), q = new T.Quaternion().setFromEuler(new T.Euler(0, Math.atan2(me.x - pos.x, me.z - pos.z), 0)); apps.hold(p, () => ({ pos, quat: q, h: .24 })); xr.draw(a.name, a.blurb + ' Select the phone for its next screen, squeeze to put it back.', 'Put back'); return; }
  apps.hold(p, () => {
    const tall = camera.aspect < .95, d = 1.25, hgt = 2 * d * Math.tan(camera.fov * Math.PI / 360), h = hgt * (tall ? .5 : .74);
    return { pos: V(tall ? 0 : -hgt * camera.aspect * .19, tall ? hgt * .135 : hgt * .02, -d).applyMatrix4(camera.matrixWorld), quat: camera.getWorldQuaternion(new T.Quaternion()), h };
  });
}
function release() { if (!apps?.held) return; const f = document.activeElement; apps.drop(); $('card').hidden = true; document.body.classList.remove('holding'); if ($('card').contains(f)) canvas.focus?.(); if (xr.mode) setStop(stop); }
const step = d => apps.held && pick(apps.phones[(apps.held.userData.i + d + apps.phones.length) % apps.phones.length]);
$('cardShot').onclick = () => apps.held && pick(apps.held); $('cardPrev').onclick = () => step(-1); $('cardNext').onclick = () => step(1); $('cardClose').onclick = release;

// A click, tap, controller trigger or pinch all end up here.
const ray = new T.Raycaster(), ground = new T.Plane(V(0, 1, 0), 0);
const targets = () => hello.panel.visible ? [...apps.hits, ...hello.hits] : apps.hits;
function tap(r) {
  const h = r.intersectObjects(targets(), false).find(x => x.distance < 24);
  if (h) return h.object.userData.pick();
  if (apps.held) { release(); return; }
  const p = r.ray.intersectPlane(ground, V(0, 0, 0)); if (p && p.distanceTo(r.ray.origin) < 60) { world.ripple(p.x, p.z); const n = [523, 587, 659, 784, 880][Math.floor(Math.random() * 5)]; sound.note(n, { at: [p.x, 0, p.z], vol: .5, long: 1.1 }); }
}

/* ---------- Input ---------- */
const aim = e => { ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); return ray; };
let drag = null;
function bindInput() {
  canvas.addEventListener('pointerdown', e => {
    if (!inside || xr.mode || !e.isPrimary) return; const held = apps.held && aim(e).intersectObject(apps.held.userData.hit, false).length > 0;
    drag = { x: e.clientX, y: e.clientY, moved: 0, held, touch: e.pointerType === 'touch', axis: null }; if (held) apps.held.userData.drag = true; canvas.setPointerCapture(e.pointerId); canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove', e => {
    if (!inside || xr.mode) return;
    if (!drag) { const h = aim(e).intersectObjects(targets(), false).find(x => x.distance < 24)?.object; apps.phones.forEach(p => { p.userData.hover = p.userData.hit === h; }); canvas.classList.toggle('over', !!h); return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.hypot(dx, dy); if (drag.moved < 6) return;
    if (drag.held && apps.held) { const t = apps.held.userData.turn; t.y += dx * .011; t.x = clamp(t.x + dy * .008, -.9, .9); return; }
    if (drag.touch) { drag.axis ??= Math.abs(dy) > Math.abs(dx) * 1.2 ? 'y' : 'x'; if (drag.axis === 'y') { wheel(-dy * 2.4); return; } look.ty += dx * .0042; look.tp = clamp(look.tp + dy * .0034, -1.4, 1.3); return; }
    look.ty += dx * .0032; look.tp = clamp(look.tp + dy * .0028, -1.4, 1.4);
  });
  const up = e => { if (!drag) return; if (apps.held) apps.held.userData.drag = false; if (drag.moved < 6 && e.type === 'pointerup') tap(aim(e)); drag = null; canvas.classList.remove('dragging'); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  addEventListener('wheel', e => { e.preventDefault(); if (inside && !xr.mode && !e.ctrlKey) wheel(e.deltaY * (e.deltaMode === 1 ? 24 : 1)); }, { passive: false });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'Escape') return release(); if (!inside) return;
    if (/^Arrow/.test(e.code) || /^Page(Up|Down)$/.test(e.code)) { e.preventDefault(); if (e.repeat) return; const d = /Right|Down$/.test(e.code) && e.code !== 'ArrowDown' || e.code === 'ArrowUp' ? 1 : -1; apps.held && /Left|Right/.test(e.code) ? step(d) : go(d); return; }
    if (/^Digit[1-7]$/.test(e.code)) return travel(+e.code[5] - 1);
    if (/^Key[WASD]$/.test(e.code)) release(); keys[e.code] = true;
  });
  addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  if (PHONE && 'DeviceOrientationEvent' in window) { $('gyro').hidden = false; $('gyro').onclick = gyro; }
}
function wheel(d) { release(); if (CALM) { if (Math.abs(d) > 8 && performance.now() - lastWheel > 700) { lastWheel = performance.now(); go(Math.sign(d)); } return; } want = clamp(want + clamp(d, -160, 160) * .0012, 0, END); lastWheel = performance.now(); }

// Phone as a window: your real movement turns your head in the world.
async function gyro() {
  if (tilt.on) { tilt.on = false; look.ty = look.yaw += tilt.yaw; look.tp = look.pitch += tilt.pitch; tilt.yaw = tilt.pitch = 0; $('gyro').setAttribute('aria-pressed', 'false'); return; }
  try { if (DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') throw 0; } catch { say('Motion access was turned off, so drag to look around instead.'); return; }
  tilt.on = true; tilt.zero = null; $('gyro').setAttribute('aria-pressed', 'true');
  if (!tilt.bound) { tilt.bound = true; const e = new T.Euler(), q = new T.Quaternion(), fix = new T.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), r = Math.PI / 180;
    addEventListener('deviceorientation', o => { if (!tilt.on || o.alpha == null) return; e.set(o.beta * r, o.alpha * r, -o.gamma * r, 'YXZ'); q.setFromEuler(e).multiply(fix).multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), -(screen.orientation?.angle ?? 0) * r)); e.setFromQuaternion(q, 'YXZ'); tilt.zero ??= { y: e.y, x: e.x }; tilt.yaw = turn(e.y - tilt.zero.y); tilt.pitch = e.x - tilt.zero.x; }); }
}

async function setSound(on) { $('sound').textContent = on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', on); try { await sound.enable(on); } catch { $('sound').hidden = true; } }
$('sound').onclick = () => setSound(!sound.on);
function enter(loud) { if (inside) return; inside = true; document.body.classList.replace('intro', 'entering'); if (loud) setSound(true).then(() => sound.chord(146.8)); setStop(0); if (CALM) enterK = 1; }
if (renderer) { $('enter').onclick = () => enter(true); $('enterQuiet').onclick = () => enter(false); } else $('sound').hidden = true;

/* ---------- Headset sessions ---------- */
function placeRig() { const p = railPos(u), a = angles(p, railLook(u)); rig.position.set(p.x, 0, p.z); rig.rotation.set(0, a.yaw, 0); }
function enterXR(mode) {
  if (!inside) enter(false); enterK = 1; release(); world.portal.visible = mode === 'vr'; world.mask.visible = false; hello.panel.visible = mode === 'vr'; world.root.visible = mode === 'vr'; scene.fog.density = mode === 'vr' ? .0125 : 0;
  if (mode === 'vr') { u = want = stop; placeRig(); setStop(stop); } else { rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); }
}
function leaveXR() { hello.panel.visible = false; world.root.visible = world.portal.visible = true; scene.fog.density = .0125; rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); stray.set(0, 0, 0); camera.scale.setScalar(1); release(); resize(); setStop(stop); }

/* ---------- Size and quality ---------- */
let ratio = Math.min(devicePixelRatio, PHONE ? 1.5 : 1.75), slow = 0, tier = 0;
function resize() {
  if (renderer.xr.isPresenting) return; const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); composer.setPixelRatio(ratio); composer.setSize(w, h);
  camera.aspect = w / h; camera.fov = clamp(58 + (1 - camera.aspect) * 22, 56, 72); storm.points.material.uniforms.uPx.value = ratio * h / 900; const tall = camera.aspect < 1; world.layoutName(tall); lookCurve.points = tall ? TALL : WIDE; signal.g.scale.setScalar(tall ? .56 : 1); modules.g.scale.setScalar(tall ? .6 : 1); hello.layout(tall);
}
// If the frame rate sags, trade sharpness for smoothness, then drop extras.
function watch(dt) { slow = damp(slow, dt > 1 / 42 ? 1 : 0, .7, dt); if (slow < .75 || tier > 2 || document.hidden) return; slow = 0; tier++; if (tier === 1) { ratio = Math.min(ratio, 1); resize(); } else if (tier === 2) bloom.enabled = false; else world.cheap = true; }

/* ---------- Every frame ---------- */
const P = V(0, 0, 0), F = V(0, 0, 0), E = new T.Euler(0, 0, 0, 'YXZ'); let stepped = 0; const lastFoot = V(0, 0, 0);
let last = 0;
function frame(now, xrFrame) {
  const raw = Math.max(.001, (now - last) / 1000), dt = Math.min(raw, .06); last = now; const t = world.time.value + dt;
  if (!renderer.xr.isPresenting) {
    enterK = inside ? Math.min(1, enterK + dt / 3.4) : 0; const k = smooth(0, 1, enterK);
    // Travelling pulls you back to the route and turns you to face the way ahead.
    if (performance.now() - lastWheel > 450 && !drag && Math.abs(want - Math.round(want)) < .4) want = damp(want, Math.round(want), 3, dt);
    const before = u, v = clamp((want - u) * (1 - Math.exp(-2.3 * dt)), -1.5 * dt, 1.5 * dt); u += v; const moving = clamp(Math.abs(u - before) / dt * 2.2);
    stray.multiplyScalar(Math.exp(-moving * 2.4 * dt)); const pull = Math.exp(-moving * 2.2 * dt); if (!drag) { look.ty *= pull; look.tp *= pull; }
    railPos(u, P); const a = angles(P, railLook(u)); look.yaw = damp(look.yaw, look.ty, 12, dt); look.pitch = damp(look.pitch, look.tp, 12, dt);
    const yaw = a.yaw + look.yaw + tilt.yaw, pitch = clamp(a.pitch + look.pitch + tilt.pitch, -1.45, 1.45);
    const mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), mz = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0), m = Math.hypot(mx, mz) || 1, sp = inside && enterK > .9 ? (keys.ShiftLeft || keys.ShiftRight ? 9 : 4.2) : 0;
    vel.x = damp(vel.x, (mx * Math.cos(yaw) + mz * Math.sin(yaw)) / m * sp, 8, dt); vel.z = damp(vel.z, (mz * Math.cos(yaw) - mx * Math.sin(yaw)) / m * sp, 8, dt);
    stray.x = clamp(stray.x + vel.x * dt, -45 - P.x, 45 - P.x); stray.z = clamp(stray.z + vel.z * dt, -190 - P.z, 30 - P.z); P.add(stray);
    if (Math.hypot(vel.x, vel.z) > .5) { let best = stop, d = 11; STOPS.forEach((s, i) => { const x = Math.hypot(P.x - s.pos.x, P.z - s.pos.z); if (x < d) { d = x; best = i; } }); if (best !== Math.round(u)) rebase(best); }
    // Coming in: from in front of the giant phone, through its screen.
    const tall = camera.aspect < 1; camera.position.copy(P); E.set(pitch, yaw, 0);
    if (k < 1) { camera.position.lerpVectors(V(0, tall ? 1.2 : 3.2, tall ? 22.5 : 18.6), P, k); E.x = T.MathUtils.lerp(tall ? -.02 : 0, pitch, smooth(.3, 1, k)); if (!inside && !CALM) { E.y = Math.sin(t * .35) * .02; E.x += Math.sin(t * .27) * .008; } }
    camera.rotation.copy(E); const off = (1 - smooth(0, .7, k)); if (off > 0) camera.setViewOffset(innerWidth, innerHeight, tall ? 0 : -innerWidth * .235 * off, tall ? innerHeight * .0 * off : 0, innerWidth, innerHeight); else camera.clearViewOffset(); camera.updateProjectionMatrix();
    world.name.scale.setScalar(T.MathUtils.lerp(tall ? .5 : .47, 1, smooth(.1, .85, k))); world.mask.visible = k < .9; world.mask.material.opacity = 1 - smooth(.35, .75, k);
    if (enterK > .72) document.body.classList.remove('entering');
    if (inside) { const near = Math.round(u); if (near !== stop) { setStop(near); } STOPS.forEach((s, i) => s.li.firstChild.style.setProperty('--fill', clamp(u - i + (i === 0 ? 0 : .0) + (Math.round(u) === i && u >= i - .02 && u <= i ? 1e-3 : 0)).toFixed(3))); }
    stepped += Math.hypot(P.x - lastFoot.x, P.z - lastFoot.z); lastFoot.copy(P); if (stepped > 1.5 && inside) { stepped = 0; world.ripple(P.x, P.z); }
    if (inside) watch(raw);
  }
  veil.material.opacity = damp(veil.material.opacity, apps.held && !xr.mode ? .93 : 0, 6, dt); veil.visible = veil.material.opacity > .01;
  camera.updateMatrixWorld(); world.update(t, camera); const near = i => world.root.visible && camera.getWorldPosition(F).distanceTo(STOPS[i].pos) < 46;
  apps.update(t, dt); if (near(2)) storm.update(t, dt, camera); storm.points.visible = near(2) || u < 3.2; if (near(3)) modules.update(t, dt); if (near(4)) signal.update(t, dt, camera); skills.update(t, dt, Math.abs(u - 5) < .45); hello.update(t);
  xr.update(xrFrame); camera.getWorldPosition(P); camera.getWorldDirection(F); sound.listen(P, F);
  renderer.xr.isPresenting ? renderer.render(scene, camera) : composer.render(dt);
}

/* ---------- Go ---------- */
if (renderer) {
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  const fonts = Promise.all(['600 80px Fraunces', '500 80px "Space Grotesk"'].map(f => document.fonts.load(f))).catch(() => {});
  await Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]);      // never hold the door for a slow font
  world = new World(scene);
  apps = new Apps(world, V(0, 0, -31.6)); storm = new Storm(world, V(-20, 4.5, -67)); modules = new Modules(world, V(16, 3.1, -93)); signal = new Signal(world, V(-11.5, 2.6, -121)); skills = new Skills(world, STOPS[5].pos); hello = new Hello(world, V(0, 0, -171), k => open_[k]());
  world.hideInReflection.push(veil); world.guide(posCurve); apps.onPick = pick;
  // Light everything from the sky itself, plus two strips so the metal catches an edge.
  const studio = new T.Scene(), soft = (c, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); };
  soft(new T.Color(9, 2.6, .8), 14, 2.4, 0, 1, -9); soft(new T.Color(4.5, 4, 3.6), 2, 8, -8, 5, 3); soft(new T.Color(3, 2.6, 2.4), 1.4, 8, 8, 4, 4); soft(new T.Color(.5, .4, .36), 30, 30, 0, 14, 0);
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(studio, .03).texture; scene.environmentIntensity = 1.5;
  composer = new T.EffectComposer(renderer, new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, samples: PHONE ? 2 : 4 })); composer.addPass(new T.RenderPass(scene, camera));
  bloom = new T.UnrealBloomPass(new T.Vector2(innerWidth, innerHeight), .5, .7, 1); composer.addPass(bloom); composer.addPass(new T.OutputPass());
  xr = new XR({ renderer, scene, rig, camera, $, go, act: () => apps.held ? release() : act(), tap, release, say, enterXR, leaveXR });
  bindInput(); resize(); addEventListener('resize', resize); renderer.compile(scene, camera); renderer.setAnimationLoop(frame);
  const jump = STOPS.findIndex(s => '#' + s.name.toLowerCase() === location.hash); if (jump >= 0) { enter(false); enterK = 1; u = want = jump; setStop(jump); }
}
