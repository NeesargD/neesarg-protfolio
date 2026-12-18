// WebXR: walk the world in a headset, or put the nine phones on your own table.
import * as T from './vendor/three.bundle.min.js';
import { DATA } from './data.js';
import { SERIF, SANS, INK, makePhone, photo } from './kit.js';

const V = (x, y, z) => new T.Vector3(x, y, z);

export class XR {
  constructor(app) {
    this.app = app; this.mode = null; const { renderer, scene, rig } = app; renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
    this.ray = new T.Raycaster(); this.hands = [0, 1].map(i => {
      const c = renderer.xr.getController(i), l = new T.Line(new T.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 0, -1)]), new T.LineBasicMaterial({ color: '#85868d', transparent: true, opacity: .7 }));
      l.scale.z = 4; c.add(l); c.userData.line = l; c.visible = false; rig.add(c);
      c.addEventListener('connected', e => { c.userData.src = e.data; c.visible = true; l.visible = e.data.targetRayMode === 'tracked-pointer'; });
      c.addEventListener('disconnected', () => { c.visible = false; c.userData.src = null; });
      c.addEventListener('select', () => this.select(c)); c.addEventListener('squeeze', () => app.release()); return c;
    });
    this.#panel(); this.#table(scene);
    const xr = navigator.xr; if (!xr) return;
    xr.isSessionSupported('immersive-vr').then(ok => { app.$('vr').hidden = !ok; }).catch(() => {});
    xr.isSessionSupported('immersive-ar').then(ok => { app.$('ar').hidden = !ok; }).catch(() => {});
    app.$('vr').onclick = () => this.start('vr'); app.$('ar').onclick = () => this.start('ar'); app.$('arExit').onclick = () => renderer.xr.getSession()?.end();
  }

  async start(mode) {
    const { renderer, $ } = this.app; let s;
    try {
      s = await navigator.xr.requestSession('immersive-' + mode, mode === 'vr' ? { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] }
        : { requiredFeatures: ['hit-test'], optionalFeatures: ['local-floor', 'dom-overlay', 'hand-tracking'], domOverlay: { root: document.body } });
    } catch { this.app.say(mode === 'vr' ? 'Your headset did not start. Check that it is connected, then try again.' : 'AR did not start. Allow camera access for this page, then try again.'); return; }
    this.mode = mode; this.hit = null; this.placed = false; this.table.visible = false; s.addEventListener('end', () => setTimeout(() => this.#end()));      // let three.js tear its side down first
    this.app.enterXR(mode);
    try { await renderer.xr.setSession(s); } catch { s.end().catch(() => {}); return; }
    if (mode === 'ar') {
      $('arHud').hidden = false; $('arText').textContent = 'Point at a table or the floor, then tap to set the phones down.'; document.body.classList.add('ar-live');
      try { this.hit = await s.requestHitTestSource({ space: await s.requestReferenceSpace('viewer') }); } catch { this.hit = null; }
    }
  }
  #end() { this.mode = null; this.hit = null; this.reticle.visible = this.table.visible = this.panel.visible = false; this.app.$('arHud').hidden = true; document.body.classList.remove('ar-live'); this.app.leaveXR(); }

  /* A control panel within arm's reach, because DOM buttons do not exist in VR. */
  #panel() {
    const c = this.pc = document.createElement('canvas'); c.width = 1024; c.height = 560; const t = this.pt = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    this.panel = new T.Mesh(new T.PlaneGeometry(.72, .394), new T.MeshBasicMaterial({ map: t, transparent: true, fog: false, toneMapped: false })); this.panel.position.set(0, 1.18, -.82); this.panel.rotation.x = -.4; this.panel.visible = false; this.panel.renderOrder = 8;
    this.app.rig.add(this.panel);
  }
  draw(title, text, action) {
    const x = this.pc.getContext('2d'); x.clearRect(0, 0, 1024, 560); x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(0, 0, 1024, 560, 48); x.fill();
    x.fillStyle = INK; x.font = SERIF.replace('{s}', 64); x.fillText(title.toUpperCase(), 52, 96); x.font = SANS.replace('{s}', 33); x.fillStyle = '#3f4046';
    let line = '', y = 158; for (const w of text.split(' ')) { if (x.measureText(line + w).width > 910) { x.fillText(line, 52, y); y += 46; line = ''; } line += w + ' '; } x.fillText(line, 52, y);
    const b = (l, px, w, hot) => { x.fillStyle = hot ? '#d9132b' : '#ececef'; x.beginPath(); x.roundRect(px, 426, w, 96, 48); x.fill(); x.fillStyle = hot ? '#ffffff' : INK; x.textAlign = 'center'; x.fillText(l, px + w / 2, 486); x.textAlign = 'left'; };
    b('Back', 52, 180); if (action) b(action, 252, 520, true); b('Next', 792, 180); this.pt.needsUpdate = true;
  }

  /* Nine phones at true size: 15 cm tall, standing in an arc you can lean over. */
  #table(scene) {
    const g = this.table = new T.Group(); g.visible = false; scene.add(g); this.tablePhones = [];
    const shadow = document.createElement('canvas'); shadow.width = shadow.height = 64; const sx = shadow.getContext('2d'), sg = sx.createRadialGradient(32, 32, 2, 32, 32, 31); sg.addColorStop(0, 'rgba(0,0,0,.6)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = sg; sx.fillRect(0, 0, 64, 64);
    const st = new T.CanvasTexture(shadow), H = .15;
    DATA.apps.forEach((app, i) => {
      const a = (i - 4) * .3, p = makePhone(/extra|saned_health|second_opinion/.test(app.shots[0]) ? 783 / 1392 : 600 / 1300); p.scale.setScalar(H); p.position.set(Math.sin(a) * .42, H / 2 + .004, .42 - Math.cos(a) * .42); p.rotation.set(-.12, -a, 0, 'YXZ');
      const s = new T.Mesh(new T.PlaneGeometry(.15, .07), new T.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false })); s.rotation.set(-Math.PI / 2, 0, a); s.position.set(p.position.x, .001, p.position.z);
      p.userData.app = app; p.userData.shot = 0; p.userData.hit.userData.phone = p; g.add(s, p); this.tablePhones.push(p);
    });
    this.reticle = new T.Mesh(new T.RingGeometry(.07, .08, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#d9132b' })); this.reticle.matrixAutoUpdate = false; this.reticle.visible = false; scene.add(this.reticle);
  }

  select(c) {
    const app = this.app; c.updateMatrixWorld(); this.ray.ray.origin.setFromMatrixPosition(c.matrixWorld); this.ray.ray.direction.set(0, 0, -1).transformDirection(c.matrixWorld);
    if (this.mode === 'ar') {
      if (!this.placed) { if (!this.reticle.visible) return; this.placed = true; this.reticle.visible = false; this.table.position.setFromMatrixPosition(this.reticle.matrix);
        const me = app.camera.getWorldPosition(V(0, 0, 0)); this.table.rotation.y = Math.atan2(me.x - this.table.position.x, me.z - this.table.position.z); this.table.visible = true;
        this.tablePhones.forEach(p => { photo(p.userData.app.shots[0]).then(p.setShot); photo(p.userData.app.icon).then(p.setIcon); }); app.$('arText').textContent = 'Life size. Walk around them, and tap a phone to change its screen.'; return; }
      const h = this.ray.intersectObjects(this.tablePhones.map(p => p.userData.hit), false)[0]; if (!h) return;
      const p = h.object.userData.phone, u = p.userData; u.shot = (u.shot + 1) % 4; const n = u.shot; photo(u.app.shots[n]).then(t => { if (n === u.shot) p.setShot(t); }); app.$('arText').textContent = u.app.name; return;
    }
    const h = this.ray.intersectObject(this.panel, false)[0];
    if (h && h.uv.y < .28) { const x = h.uv.x * 1024; if (x < 242) app.go(-1); else if (x > 782) app.go(1); else app.act(); return; }
    app.tap(this.ray);
  }

  update(frame) {
    if (!this.mode) return; const { renderer } = this.app;
    if (this.mode === 'vr') {
      this.panel.visible = true;
      for (const c of this.hands) { const ax = c.userData.src?.gamepad?.axes; if (!ax || ax.length < 4) continue; const x = ax[2], y = ax[3], u = c.userData;
        if (Math.hypot(x, y) < .4) u.armed = true; else if (u.armed && Math.hypot(x, y) > .7) { u.armed = false; if (Math.abs(x) > Math.abs(y)) this.app.rig.rotateY(-Math.sign(x) * Math.PI / 6); else this.app.go(y < 0 ? 1 : -1); } }
    } else if (this.hit && !this.placed && frame) {
      const r = frame.getHitTestResults(this.hit)[0], pose = r?.getPose(renderer.xr.getReferenceSpace()); this.reticle.visible = !!pose; if (pose) this.reticle.matrix.fromArray(pose.transform.matrix);
    }
  }
}
