// Boot, travel, input and the interface. The scenery lives in world.js,
// the work in exhibits.js, headsets and AR in xr.js.
import * as T from './vendor/three.bundle.min.js';
import { DATA } from './data.js';
import { clamp, damp, smooth, PHONE } from './kit.js';
import { World } from './world.js';
import { Apps, Storm, Modules, Signal, Skills, Hello } from './exhibits.js';
import { makeCar } from './car.js';
import { Sound } from './audio.js';
import { XR } from './xr.js';

const $ = id => document.getElementById(id), V = (x, y, z) => new T.Vector3(x, y, z);
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, EYE = 1.65;
const open_ = { email: () => { location.href = 'mailto:' + DATA.contact.email; }, linkedin: () => window.open(DATA.contact.linkedIn, '_blank', 'noopener'), resume: () => window.open('../' + DATA.resume, '_blank', 'noopener') };

const STOPS = [
  { name: 'Grid', pos: V(0, EYE, 4), look: V(0, 3.1, -14), title: 'On the grid', text: PHONE ? 'Seven stops to the flag. Swipe up to drive, swipe sideways to look around, tap the track to rev.' : 'Seven stops to the flag. Scroll to drive, drag to look around, click the track to rev.', action: () => 'Start the race' },
  { name: 'Apps', pos: V(0, EYE, -31), look: V(-.5, 1.5, -40), title: 'Nine apps, all live', text: 'Retail, telemedicine, home care and lab visits, all on the App Store. Pick any phone up to see its screens.', action: () => 'Pick one up' },
  { name: 'Crashes', pos: V(-9, EYE, -51), look: V(-20.6, 4.5, -67), title: 'A storm of crash reports', text: 'I’ve worked through crash reports by the million. Reading them one by one was never going to work.', action: () => ['Read the telemetry', 'Deploy the fix', 'See the comeback', 'Unleash the storm'][storm.step] },
  { name: 'Architecture', pos: V(8.5, EYE, -83), look: V(14.6, 2.5, -93), title: 'The tangle', text: 'What an app looks like before a rebuild: parts wired into each other, and screens calling the network themselves.', action: () => modules.clean ? 'Rewind to the chaos' : 'Box, box. Rebuild it' },
  { name: 'Healthcare', pos: V(-6, EYE, -111), look: V(-12.4, 2.7, -121), title: 'One case, many hands', text: 'More than 11 connected apps for AL OBEIKAN put patients, doctors, care providers, ambulance crews and admins on the same platform.', action: () => 'Call the doctor' },
  { name: 'Skills', pos: V(4, EYE, -138), look: V(5.2, 13, -162), title: 'Look up', text: 'Five groups of skills, from Dart to agents. Drag to find them all.', action: () => tall() ? 'Next: ' + DATA.skills[(skills.at + 1) % DATA.skills.length].title : '' },
  { name: 'Contact', pos: V(0, EYE, -166), look: V(-.45, 1.45, -174), title: 'Chequered flag', text: `Open to work. ${DATA.contact.role}, based in ${DATA.contact.location}.`, links: true },
];
const END = STOPS.length - 1, tall = () => innerWidth < innerHeight;
// Roughly where the car waits at each stop; pitch() snaps each one onto the track.
const BAYS = [V(0, 0, -5.2), V(0, 0, -39.6), V(-9, 0, -62.5), V(10.2, 0, -96), V(-4.8, 0, -121.5), V(3.4, 0, -150), V(2.9, 0, -173)];

/* ---------- Renderer ---------- */
const canvas = $('scene'); let renderer;
try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { fail(); }
function fail() { document.body.classList.add('failed'); $('introText').textContent = 'This browser can’t show 3D graphics right now. The classic site has all the same work.'; $('introActions').innerHTML = '<a class="primary" href="../">Open the classic site</a>'; }

let world, car, apps, storm, modules, signal, skills, hello, xr;
const scene = new T.Scene(), rig = new T.Group(), camera = new T.PerspectiveCamera(60, 1, .05, 900), sound = new Sound();
rig.add(camera); scene.add(rig);
// Drops between a phone in your hand and the world behind it.
const veil = new T.Mesh(new T.PlaneGeometry(40, 24), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
veil.position.z = -2.4; veil.renderOrder = 6; veil.visible = false; camera.add(veil);

/* ---------- Where you are: a place on the route, plus how far you've strayed ---------- */
let u = 0, want = 0, inside = false, enterK = 0, stop = 0, idle = 0, lastWheel = 0;
const stray = V(0, 0, 0), vel = V(0, 0, 0), look = { yaw: 0, pitch: 0, ty: 0, tp: 0 }, tilt = { on: false, yaw: 0, pitch: 0, zero: null }, keys = {};
const race = { state: 'idle', lit: 0, at: 0, out: 0, t0: 0, lap: 0, react: null }, dyn = { v: 0, rpm: 4200, gear: 1, yaw: 0, rev: 0, shift: 0 };
const posCurve = new T.CatmullRomCurve3(STOPS.map(s => s.pos), false, 'catmullrom', .5);
// Wide screens frame each exhibit right of the caption; tall ones centre it above.
const WIDE = STOPS.map(s => s.look), TALL = WIDE.map(l => l.clone()), lookCurve = new T.CatmullRomCurve3(WIDE, false, 'catmullrom', .5);
// On a tall screen each exhibit is fitted to the space between the top bar and the
// caption: [centre, width, height] in metres, whatever the size of the phone.
const FITS = [null,
  () => [V(0, 4.75, -41), 7.5, 5.5],
  () => storm.step ? [V(-20, 5, -67), 11.4, 9.8] : [V(-20, 4.9, -67), 10.8, 10.6],
  () => modules.clean ? [V(16, 3.75, -93), 8.7, 7.8] : [V(16, 3.1, -93), 7.6, 6.4],
  () => [V(-11.5, 3.5, -121), 9, 6.5],
  () => { const p = skills.parts[skills.at]; return [skills.g.localToWorld(p.mid.clone()), 9, p.rows * 1.25 + 1]; },
  () => [V(0, 2.5, -171), 3.1, 3.75]];
const lens = STOPS.map(() => ({ fov: 0, up: 0 })), room = { top: 70, end: 0, now: 0 };
function measure() { room.end = $('caption').offsetTop - 14; document.documentElement.style.setProperty('--cap', innerHeight - $('caption').offsetTop + 'px'); }
function fit(dt) {
  const h = innerHeight; room.now = room.now ? damp(room.now, room.end, 5, dt) : room.end;
  FITS.forEach((f, i) => {
    const l = lens[i]; if (!f) { l.fov = baseFov; l.up = h * .07; return; }
    const [c, w, t] = f(), high = Math.max(120, room.now - room.top), px = c.distanceTo(STOPS[i].pos) * Math.min((innerWidth - 24) / w, high / t), fov = clamp(2 * Math.atan(h / 2 / px) * 180 / Math.PI, 18, 82), k = l.fov ? 1 - Math.exp(-4 * dt) : 1;
    l.fov += (fov - l.fov) * k; l.up = h / 2 - (room.top + high / 2); TALL[i].lerp(c, k);
  });
  const i = Math.min(Math.floor(u), END - 1), f = smooth(0, 1, u - i), a = lens[i], b = lens[i + 1];
  return { fov: a.fov + (b.fov - a.fov) * f, up: a.up + (b.up - a.up) * f };
}
const ease = x => { const i = Math.min(Math.floor(x), END - 1), f = x - i; return (i + f * f * (3 - 2 * f)) / END; };
const railPos = (x, o) => posCurve.getPoint(ease(x), o), railLook = (x, o) => lookCurve.getPoint(ease(x), o);
const angles = (p, l) => { const d = l.clone().sub(p); return { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) }; };
const turn = a => Math.atan2(Math.sin(a), Math.cos(a));

function travel(to) {
  if (race.state === 'lights' || race.state === 'out') { race.state = 'idle'; world.lights(0); document.body.classList.remove('lights'); sound.music(.5); }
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
    } else if (s.action?.()) { const b = document.createElement('button'); b.type = 'button'; b.className = 'primary'; b.textContent = s.action(); b.onclick = act; box.append(b); }
    $('caption').classList.remove('swap'); measure();
  }, 220);
  xr?.draw(title, text, STOPS[stop].action?.());
}
// What to say at a stop depends on what you've already done there.
function tell(i) {
  const s = STOPS[i];
  // Fewer words on a phone, which leaves more room for the work itself.
  if (tall() && !xr?.mode) {
    if (s.name === 'Crashes') return [[s.title, 'Find the signal', 'Fix the root cause', 'The comeback'][storm.step], ['Crash reports by the million. Too many to read one by one.', 'Much of it is network noise. The red slice is the real problem.', 'One good fix can clear a whole family of crashes at once.', 'Fix, release, measure, repeat, and stability climbs. An illustration, not real data.'][storm.step]];
    if (s.name === 'Architecture') return modules.clean ? ['Clean modules', 'Screens on top, rules in the middle, data below, on one Dio network layer.'] : [s.title, 'Before the rebuild: parts wired into each other, screens calling the network themselves.'];
    if (s.name === 'Healthcare') return [s.title, '11+ connected apps for AL OBEIKAN, all working on the same patient case.'];
    if (s.name === 'Contact') return [s.title, (race.lap ? `Your lap: ${clock(race.lap)}. ` : '') + `Open to work, based in ${DATA.contact.location}.`];
    if (s.name === 'Skills') return [DATA.skills[skills.at].title, `Skills, group ${skills.at + 1} of ${DATA.skills.length}.`];
  }
  if (s.name === 'Contact' && race.lap) return ['Chequered flag', `Your lap: ${clock(race.lap)}. ${s.text}`];
  if (s.name === 'Apps' && race.react != null && !race.told) { race.told = true; return [race.react < 0 ? 'Jump start!' : race.react ? `${race.react.toFixed(3)} s off the line` : 'Lights out', (race.react < 0 ? 'No penalty this time. ' : race.react ? 'That was your reaction time. ' : '') + (tall() ? 'Nine live apps. Tap any phone to pick it up.' : s.text)]; }
  if (s.name === 'Grid' && xr?.mode) return [s.title, 'Use the buttons on this panel, or push a thumbstick, to travel. Point at things to pick them up.'];
  if (s.name === 'Crashes') return [[s.title, 'Find the signal', 'Fix the root cause', 'The comeback'][storm.step], [s.text, 'The same dots, sorted. Much of it is network noise. The red slice is the real problem.', 'One good fix can clear a whole family of crashes at once. Those are the red dots flying out.', 'Fix, release, measure, repeat, and stability climbs. This curve is an illustration, not real data.'][storm.step]];
  if (s.name === 'Architecture' && modules.clean) return ['Clean modules', 'How I rebuild an app: screens, rules and data kept apart, with state in Bloc and Cubit and one Dio network layer.'];
  return [s.title, s.text];
}
const say = text => caption(STOPS[stop].title, text);
function setStop(i) {
  stop = i; STOPS.forEach((s, j) => { s.li.classList.toggle('now', j === i); j === i ? s.btn.setAttribute('aria-current', 'step') : s.btn.removeAttribute('aria-current'); });
  document.body.classList.toggle('still', i > 4);
  $('prev').disabled = i === 0; $('next').disabled = i === END; caption(...tell(i)); demo();
}
// Left alone, the tornado runs through its graphs and back once, and the tangle
// clears itself. Pressing the button takes over.
let demoTimer;
function demo() {
  clearInterval(demoTimer); const name = STOPS[stop].name; if (CALM || xr?.mode || !(name === 'Crashes' ? !storm.step : name === 'Architecture' && !modules.clean)) return;
  demoTimer = setInterval(() => { if (document.hidden || !inside || Math.abs(want - u) > .05) return; act('demo'); if (name === 'Architecture' || !storm.step) clearInterval(demoTimer); }, 7000);
}
$('prev').onclick = () => go(-1); $('next').onclick = () => go(1);
function go(d) { if (xr?.mode === 'vr') { const i = clamp(stop + d, 0, END); u = want = i; placeRig(); setStop(i); release(); } else travel(Math.round(want) + d); }

function act(by) {
  if (by !== 'demo') clearInterval(demoTimer);
  switch (STOPS[stop].name) {
    case 'Grid': return CALM || xr.mode ? go(1) : startLights();
    case 'Apps': return pick(apps.phones[0]);
    case 'Crashes': {
      const s = storm.advance(); sound.storm([.5, .1, .05, .05][s]); sound.chord([110, 220, 293.7, 329.6][s], s ? undefined : [0, 3, 6]);
      return caption(...tell(stop));
    }
    case 'Architecture': { const c = modules.advance(); sound.chord(c ? 261.6 : 130.8, c ? undefined : [0, 1, 6]); } return caption(...tell(stop));
    case 'Skills': skills.advance(); sound.note(587, { long: .4, vol: .07 }); return caption(...tell(stop));
    case 'Healthcare': { const at = signal.start(world.time.value); setTimeout(() => sound.ring(at.toArray()), 1600); return caption('Incoming call', tall() ? 'VoIP push on iOS, FCM on Android. Ambulance and doctor see the same case.' : 'Calls arrive by VoIP push on iOS and FCM on Android. The ambulance and doctor apps are connected, so both sides work on the same patient case.'); }
  }
}

/* ---------- Picking phones up ---------- */
function pick(p) {
  if (apps.held === p) { apps.next(p); sound.note(740, { long: .3, vol: .07 }); return; }
  const a = p.userData.app; $('cardName').textContent = a.name; $('cardTag').textContent = a.tag; $('cardBlurb').textContent = a.blurb; $('cardLink').href = a.url; $('card').hidden = false; document.body.classList.add('holding'); sound.note(440, { long: .8 });
  if (xr.mode) { const m = camera.matrixWorld.clone(), pos = V(.02, -.06, -.55).applyMatrix4(m), me = V(0, 0, 0).setFromMatrixPosition(m), q = new T.Quaternion().setFromEuler(new T.Euler(0, Math.atan2(me.x - pos.x, me.z - pos.z), 0)); apps.hold(p, () => ({ pos, quat: q, h: .24 })); xr.draw(a.name, a.blurb + ' Select the phone for its next screen, squeeze to put it back.', 'Put back'); return; }
  apps.hold(p, () => {
    const d = 1.25, hgt = 2 * d * Math.tan(camera.fov * Math.PI / 360), h = hgt * .74;
    // Tall: as large as fits above the details card, wherever the lens is pointing.
    if (tall()) { const end = $('card').offsetTop, px = Math.max(140, end - 26), m = hgt / innerHeight; return { pos: V(0, (innerHeight / 2 - (camera.view?.enabled ? camera.view.offsetY : 0) - (16 + px / 2)) * m, -d).applyMatrix4(camera.matrixWorld), quat: camera.getWorldQuaternion(new T.Quaternion()), h: Math.min(px, innerWidth * 1.5) * m }; }
    return { pos: V(-hgt * camera.aspect * .19 + (camera.view?.enabled ? camera.view.offsetX : 0) * hgt / innerHeight, hgt * .02, -d).applyMatrix4(camera.matrixWorld), quat: camera.getWorldQuaternion(new T.Quaternion()), h };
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
  const p = r.ray.intersectPlane(ground, V(0, 0, 0)); if (p && p.distanceTo(r.ray.origin) < 60) { dyn.rev = 1; }
}

/* ---------- Input ---------- */
const aim = e => { ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); return ray; };
let drag = null;
function bindInput() {
  canvas.addEventListener('pointerdown', e => {
    if (!inside || xr.mode || !e.isPrimary || react() || race.state === 'lights') return; const held = apps.held && aim(e).intersectObject(apps.held.userData.hit, false).length > 0;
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
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat && race.state !== 'racing' && race.state !== 'idle') return; if (inside && e.code !== 'Tab' && react()) { e.preventDefault(); return; } if (race.state === 'lights') return; if (e.code === 'Escape') return release(); if (!inside) return;
    if (/^Arrow/.test(e.code) || /^Page(Up|Down)$/.test(e.code)) { e.preventDefault(); if (e.repeat) return; const d = /Right|Down$/.test(e.code) && e.code !== 'ArrowDown' || e.code === 'ArrowUp' ? 1 : -1; apps.held && /Left|Right/.test(e.code) ? step(d) : go(d); return; }
    if (/^Digit[1-7]$/.test(e.code)) return travel(+e.code[5] - 1);
    if (/^Key[WASD]$/.test(e.code)) release(); keys[e.code] = true;
  });
  addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  if (PHONE && 'DeviceOrientationEvent' in window) { $('gyro').hidden = false; $('gyro').onclick = gyro; }
}
function wheel(d) { if (race.state === 'lights' || race.state === 'out') return; release(); if (CALM) { if (Math.abs(d) > 8 && performance.now() - lastWheel > 700) { lastWheel = performance.now(); go(Math.sign(d)); } return; } want = clamp(want + clamp(d, -160, 160) * .0012, 0, END); lastWheel = performance.now(); }

// Phone as a window: your real movement turns your head in the world.
async function gyro() {
  if (tilt.on) { tilt.on = false; look.ty = look.yaw += tilt.yaw; look.tp = look.pitch += tilt.pitch; tilt.yaw = tilt.pitch = 0; $('gyro').setAttribute('aria-pressed', 'false'); return; }
  try { if (DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') throw 0; } catch { say('Motion access was turned off, so drag to look around instead.'); return; }
  tilt.on = true; tilt.zero = null; $('gyro').setAttribute('aria-pressed', 'true');
  if (!tilt.bound) { tilt.bound = true; const e = new T.Euler(), q = new T.Quaternion(), fix = new T.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), r = Math.PI / 180;
    addEventListener('deviceorientation', o => { if (!tilt.on || o.alpha == null) return; e.set(o.beta * r, o.alpha * r, -o.gamma * r, 'YXZ'); q.setFromEuler(e).multiply(fix).multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), -(screen.orientation?.angle ?? 0) * r)); e.setFromQuaternion(q, 'YXZ'); tilt.zero ??= { y: e.y, x: e.x }; tilt.yaw = turn(e.y - tilt.zero.y); tilt.pitch = e.x - tilt.zero.x; }); }
}

/* ---------- Five lights, then go ---------- */
const clock = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(3).padStart(6, '0')}`;
function startLights() {
  Object.assign(race, { state: 'lights', lit: 0, at: performance.now() + 1500, react: null, told: false, lap: 0, t0: 0 }); world.lights(0); u = want = Math.min(u, .001); sound.build();
  document.body.classList.add('lights'); setStop(0); caption('Wait for it', PHONE ? 'Tap the moment the five red lights go out.' : 'Press any key or click the moment the five red lights go out.');
}
function launch(react) {
  race.state = 'racing'; race.react = react; race.t0 = performance.now(); world.lights(0); document.body.classList.remove('lights'); sound.beep(true); sound.drop(); dyn.spin = 1.1; want = 1; lastWheel = performance.now() + 900;
}
// Someone reacted: too early is a jump start.
function react() { if (race.state === 'lights' && race.lit) launch(-1); else if (race.state === 'out') launch((performance.now() - race.out) / 1000); else return false; return true; }
function runLights(now) {
  if (race.state === 'lights' && now > race.at) {
    if (race.lit < 5) { world.lights(++race.lit); sound.beep(false); sound.light(race.lit); dyn.rev = .5; race.at = now + (race.lit < 5 ? 800 : 600 + Math.random() * 2000); }
    else { race.state = 'out'; race.out = now; world.lights(0); }
  } else if (race.state === 'out' && now - race.out > 1400) launch(0);
}

async function setSound(on) { $('sound').textContent = on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', on); try { await sound.enable(on); } catch { $('sound').hidden = true; } }
$('sound').onclick = () => setSound(!sound.on);
function enter(loud) { if (inside) return; inside = true; document.body.classList.replace('intro', 'entering'); if (loud) setSound(true); setStop(0); if (CALM) { enterK = 1; } else startLights(); }
if (renderer) { $('enter').onclick = () => enter(true); $('enterQuiet').onclick = () => enter(false); } else $('sound').hidden = true;

/* ---------- Headset sessions ---------- */
function placeRig() { const p = railPos(u), a = angles(p, railLook(u)); rig.position.set(p.x, 0, p.z); rig.rotation.set(0, a.yaw, 0); }
function enterXR(mode) {
  if (!inside) enter(false); enterK = 1; release(); race.state = 'idle'; world.lights(0); document.body.classList.remove('lights'); hello.panel.visible = mode === 'vr'; for (const x of [apps, storm, modules, signal, skills]) x.layout(false); world.root.visible = mode === 'vr'; scene.fog.density = mode === 'vr' ? .0105 : 0;
  if (mode === 'vr') { u = want = stop; placeRig(); setStop(stop); } else { rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); }
}
function leaveXR() { hello.panel.visible = false; world.root.visible = true; scene.fog.density = .0105; rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); stray.set(0, 0, 0); camera.scale.setScalar(1); release(); resize(); setStop(stop); }

/* ---------- Size and quality ---------- */
let wasTall = null, baseFov = 60, ratio = Math.min(devicePixelRatio, PHONE ? 2.5 : 2), slow = 0, tier = 0;
function resize() {
  if (renderer.xr.isPresenting) return; const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); world.resize(w * ratio, h * ratio);
  camera.aspect = w / h; camera.fov = baseFov = clamp(58 + (1 - camera.aspect) * 22, 56, 72); storm.points.material.uniforms.uPx.value = ratio * h / 900; const up = tall(); world.gantry.scale.setScalar(up ? .72 : 1); lookCurve.points = up ? TALL : WIDE; for (const x of [apps, storm, modules, signal, skills, hello]) x.layout(up); measure(); if (up !== wasTall) { if (wasTall != null && inside) caption(...tell(stop)); wasTall = up; }
}
// If the frame rate sags, soften the reflections, then drop them. Screen sharpness
// goes last, and never below what keeps text crisp.
function watch(dt) {
  slow = damp(slow, dt > 1 / 36 ? 1 : 0, .7, dt); if (slow < .75 || tier > 2 || document.hidden) return; slow = 0; tier++;
  if (tier === 1) { world.soft = true; resize(); } else if (tier === 2) world.cheap = true; else { ratio = Math.min(ratio, PHONE ? 1.75 : 1.25); resize(); }
}

/* ---------- The car, and everything that follows from its speed ---------- */
// Each bay as a distance along the track and a little way to one side of its centre.
// The car only ever moves along the track itself, so it cannot leave it.
let bays;
function pitch() {
  const c = world.route, n = 3000, pts = c.getSpacedPoints(n);
  bays = BAYS.map(b => { let i = 0, d = 1e9; pts.forEach((p, j) => { const e = p.distanceToSquared(b); if (e < d) { d = e; i = j; } }); const k = c.getTangentAt(i / n); return { s: i / n, side: clamp((b.x - pts[i].x) * -k.z + (b.z - pts[i].z) * k.x, -1.8, 1.8) }; });
}
function carSpot(x, out) {
  const i = Math.min(Math.floor(x), END - 1), f = clamp(x - i), k = f * f * (3 - 2 * f), a = bays[i], b = bays[i + 1], s = a.s + (b.s - a.s) * k, side = a.side + (b.side - a.side) * k;
  world.route.getPointAt(s, out); world.route.getTangentAt(s, dir); out.x -= dir.z * side; out.z += dir.x * side; return out;
}
const at0 = V(0, 0, 0), dir = V(0, 0, 0), spot = V(0, 0, 0), GEARS = [0, 85, 125, 165, 205, 245, 285, 320, 360];
function driveCar(t, dt) {
  const p = carSpot(u, spot), v = p.distanceTo(at0) / dt, back = want < u - .02 ? -1 : 1; at0.copy(p);
  dyn.v = damp(dyn.v, v > 200 ? 0 : v, 9, dt); const yaw = Math.atan2(-dir.x, -dir.z) + .62 * smooth(5.5, 6, u), rate = turn(yaw - dyn.yaw0 || 0) / dt; dyn.yaw0 = yaw; dyn.yaw = damp(dyn.yaw, clamp(rate, -2, 2), 5, dt);
  car.position.set(p.x, 0, p.z); car.rotation.y = yaw;
  // The readout runs at television pace: twice the world's own speed.
  const kmh = dyn.v * 3.6 * 2; let g = 1; while (g < 8 && kmh > GEARS[g]) g++; if (g !== dyn.gear) { dyn.gear = g; dyn.shift = .09; } dyn.shift = Math.max(0, dyn.shift - dt); dyn.rev = damp(dyn.rev, 0, 3.2, dt); dyn.spin = Math.max(0, (dyn.spin ?? 0) - dt);
  const lo = g > 1 ? GEARS[g - 1] * .55 : 0, moving = clamp(dyn.v / 5), target = Math.max(4200 + dyn.rev * 6600 + (dyn.spin > 0 ? 6500 : 0), moving * (6200 + 5600 * clamp((kmh - lo) / (GEARS[g] - lo)))) - (dyn.shift ? 1800 : 0);
  dyn.rpm = damp(dyn.rpm, target, 14, dt); const revs = clamp((dyn.rpm - 4000) / 8000);
  car.drive(dyn.v * back + (dyn.spin > 0 ? 26 : 0), dyn.yaw, dt, t, revs); if (dyn.spin > 0 && !CALM) for (const s of [-.76, .76]) world.smoke(V(s, .1, 1.9).applyMatrix4(car.matrixWorld), 1);
  if (race.state !== 'lights' && race.state !== 'out') sound.push(clamp(dyn.v / 26));
  if (race.state === 'racing' && u > END - .12) { race.lap = (performance.now() - race.t0) / 1000; race.state = 'done'; sound.chord(329.6, [0, 7, 12, 16]); if (stop === END) caption(...tell(END)); }
  document.body.classList.toggle('driving', inside && (kmh > 6 || Math.abs(want - u) > .06));
  if (inside && (dyn.tick = (dyn.tick ?? 0) + 1) % 3 === 0) { $('kmh').textContent = Math.round(kmh); $('gear').textContent = kmh < 2 ? 'N' : g; $('revs').style.setProperty('--k', revs.toFixed(3)); $('lap').textContent = clock(race.state === 'racing' ? (performance.now() - race.t0) / 1000 : race.lap); }
}

/* ---------- Every frame ---------- */
const P = V(0, 0, 0), F = V(0, 0, 0), E = new T.Euler(0, 0, 0, 'YXZ');
let last = 0;
function frame(now, xrFrame) {
  const raw = Math.max(.001, (now - last) / 1000), dt = Math.min(raw, .06); last = now; const t = world.time.value + dt;
  if (!renderer.xr.isPresenting) {
    enterK = inside ? Math.min(1, enterK + dt / 1.9) : 0; const k = smooth(0, 1, enterK);
    // Travelling pulls you back to the route and turns you to face the way ahead.
    if (performance.now() - lastWheel > 450 && !drag && Math.abs(want - Math.round(want)) < .4) want = damp(want, Math.round(want), 3, dt);
    const before = u, v = clamp((want - u) * (1 - Math.exp(-2.3 * dt)), -1.9 * dt, 1.9 * dt); u += v; const moving = clamp(Math.abs(u - before) / dt * 2.2);
    stray.multiplyScalar(Math.exp(-moving * 2.4 * dt)); const pull = Math.exp(-moving * 2.2 * dt); if (!drag) { look.ty *= pull; look.tp *= pull; }
    const shot = tall() ? fit(dt) : null;
    railPos(u, P); const a = angles(P, railLook(u)); look.yaw = damp(look.yaw, look.ty, 12, dt); look.pitch = damp(look.pitch, look.tp, 12, dt);
    const yaw = a.yaw + look.yaw + tilt.yaw, pitch = clamp(a.pitch + look.pitch + tilt.pitch, -1.45, 1.45);
    const mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), mz = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0), m = Math.hypot(mx, mz) || 1, sp = inside && enterK > .9 ? (keys.ShiftLeft || keys.ShiftRight ? 9 : 4.2) : 0;
    vel.x = damp(vel.x, (mx * Math.cos(yaw) + mz * Math.sin(yaw)) / m * sp, 8, dt); vel.z = damp(vel.z, (mz * Math.cos(yaw) - mx * Math.sin(yaw)) / m * sp, 8, dt);
    stray.x = clamp(stray.x + vel.x * dt, -45 - P.x, 45 - P.x); stray.z = clamp(stray.z + vel.z * dt, -190 - P.z, 30 - P.z); P.add(stray);
    if (Math.hypot(vel.x, vel.z) > .5) { let best = stop, d = 11; STOPS.forEach((s, i) => { const x = Math.hypot(P.x - s.pos.x, P.z - s.pos.z); if (x < d) { d = x; best = i; } }); if (best !== Math.round(u)) rebase(best); }
    // Coming in: from beside the car on the grid to just behind it.
    const pace = clamp(dyn.v / 62), shake = CALM ? 0 : pace * pace * .012; camera.position.copy(P); camera.position.x += Math.sin(t * 47) * shake; camera.position.y += Math.sin(t * 61) * shake; E.set(pitch, yaw, -dyn.yaw * .03 * pace);
    if (k < 1) { const from = shot ? V(-4.7, 1.75, 3.2) : V(-3.9, 1.12, .9), at = shot ? V(-.9, 1.55, -6) : V(.25, 1.5, -6.6), a0 = angles(from, at); camera.position.lerpVectors(from, P, k); E.x = T.MathUtils.lerp(a0.pitch, pitch, k); E.y = T.MathUtils.lerp(a0.yaw, yaw, k); if (!inside && !CALM) { camera.position.x += Math.sin(t * .4) * .16; camera.position.y += Math.sin(t * .31) * .05; } }
    camera.rotation.copy(E); const off = 1 - smooth(0, .8, k), up = shot ? innerHeight * .15 * off + shot.up * (1 - off) : 0; // A phone on its side has the caption beside the work, so the work moves over.
    const side = !shot && innerHeight <= 560 ? .13 * (1 - off) : 0; if (off > 0 || up || side) camera.setViewOffset(innerWidth, innerHeight, shot ? 0 : -innerWidth * (.25 * off + side), up, innerWidth, innerHeight); else camera.clearViewOffset();
    camera.fov = (shot ? baseFov + (shot.fov - baseFov) * k : baseFov) + (CALM ? 0 : pace * 9); camera.updateProjectionMatrix();
    runLights(now);
    if (enterK > .72) document.body.classList.remove('entering');
    if (inside) { const near = Math.round(u); if (near !== stop) { setStop(near); } STOPS.forEach((s, i) => s.li.firstChild.style.setProperty('--fill', clamp(u - i + (i === 0 ? 0 : .0) + (Math.round(u) === i && u >= i - .02 && u <= i ? 1e-3 : 0)).toFixed(3))); }
    if (inside) watch(raw);
  }
  veil.material.opacity = damp(veil.material.opacity, apps.held && !xr.mode ? .93 : 0, 6, dt); veil.visible = veil.material.opacity > .01;
  driveCar(t, dt);
  camera.updateMatrixWorld(); world.update(t, dt, camera); const near = i => world.root.visible && camera.getWorldPosition(F).distanceTo(STOPS[i].pos) < 46;
  apps.near = u > .12; apps.update(t, dt); if (near(2)) storm.update(t, dt, camera); storm.points.visible = near(2) || u < 3.2; if (near(3)) modules.update(t, dt); if (near(4)) signal.update(t, dt, camera); skills.update(t, dt, Math.abs(u - 5) < .45, camera); hello.update(t);
  xr.update(xrFrame); camera.getWorldPosition(P); camera.getWorldDirection(F); sound.listen(P, F);
  renderer.render(scene, camera);
}

/* ---------- Go ---------- */
if (renderer) {
  renderer.toneMapping = T.NoToneMapping;      // white has to stay white
  const fonts = Promise.all(['italic 800 80px "Barlow Condensed"', '600 80px "Titillium Web"'].map(f => document.fonts.load(f))).catch(() => {});
  await Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]);      // never hold the door for a slow font
  world = new World(scene);
  apps = new Apps(world, V(0, 0, -31.6)); storm = new Storm(world, V(-20, 4.5, -67)); modules = new Modules(world, V(16, 3.1, -93)); signal = new Signal(world, V(-11.5, 2.6, -121)); skills = new Skills(world, STOPS[5].pos); hello = new Hello(world, V(0, 0, -171), k => open_[k]());
  car = makeCar(); world.root.add(car); world.hideInReflection.push(veil, car.shadow); world.track([V(0, 0, 34), ...STOPS.map(s => s.pos.clone().setY(0)), V(1.5, 0, -176), V(5, 0, -205), V(16, 0, -245)]); world.finish(-158.4); pitch();
  [['150', 5.9, -18], ['100', 5.9, -22], ['50', 5.9, -26]].forEach(b => world.board(...b)); apps.onPick = pick;
  // Light everything from the sky itself, plus two strips so the metal catches an edge.
  const studio = new T.Scene(), soft = (c, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); };
  soft(new T.Color(2.6, 2.6, 2.7), 14, 2.4, 0, 1, -9); soft(new T.Color(3.6, 3.6, 3.7), 2, 8, -8, 5, 3); soft(new T.Color(2.4, 2.4, 2.5), 1.4, 8, 8, 4, 4); soft(new T.Color(1.1, 1.1, 1.15), 30, 30, 0, 14, 0); soft(new T.Color(.5, .5, .52), 30, 30, 0, -14, 0);
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(studio, .03).texture; scene.environmentIntensity = .8;
  xr = new XR({ renderer, scene, rig, camera, $, go, act: () => apps.held ? release() : act(), tap, release, say, enterXR, leaveXR });
  bindInput(); resize(); addEventListener('resize', resize); renderer.compile(scene, camera); renderer.setAnimationLoop(frame);
  const jump = STOPS.findIndex(s => '#' + s.name.toLowerCase() === location.hash); if (jump >= 0) { enter(false); enterK = 1; travel(jump); u = want = jump; setStop(jump); }
}
