// The circuit: a bright studio sky, a polished white floor, the track with its
// kerbs, the start gantry with five lights, and the finish line.
import * as T from './vendor/three.bundle.min.js';
import { SERIF, label, textTexture, smooth, range } from './kit.js';

const V = (x, y, z) => new T.Vector3(x, y, z);
const SKY = `vec3 skyCol(float y){ return mix(vec3(.955,.96,.968),vec3(.74,.755,.785),smoothstep(0.,.95,max(y,0.))); }`;
const END = `#include <tonemapping_fragment>
        #include <colorspace_fragment>`;

export class World {
  constructor(scene) {
    this.scene = scene; this.time = { value: 0 };
    this.root = new T.Group(); scene.add(this.root);
    this.hideInReflection = [];
    scene.fog = new T.FogExp2('#f7f8fa', .0105);
    this.#sky(); this.#floor(); this.#gantry();
  }

  #sky() {
    const m = this.sky = new T.Mesh(new T.SphereGeometry(400, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false,
      vertexShader: `varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 d; ${SKY} void main(){ gl_FragColor=vec4(skyCol(normalize(d).y),1.);
        ${END}
      }` }));
    m.renderOrder = -10; m.frustumCulled = false; this.root.add(m);
  }

  // A polished floor: a plain mirror with no distortion, so it is always sharp.
  #floor() {
    const floor = this.floor = new T.Reflector(new T.PlaneGeometry(700, 700), { textureWidth: 512, textureHeight: 512, multisample: 4, clipBias: .001,
      shader: { name: 'Floor', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uRef: { value: 1 } },
        vertexShader: `uniform mat4 textureMatrix; varying vec4 c; varying vec3 w;
          void main(){ c=textureMatrix*vec4(position,1.); w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `uniform sampler2D tDiffuse; uniform float uRef; varying vec4 c; varying vec3 w; ${SKY}
          void main(){ vec3 v=cameraPosition-w; float d=length(v); v/=d;
            vec3 r=uRef>.5?texture2D(tDiffuse,c.xy/c.w).rgb:skyCol(v.y);
            vec3 col=mix(vec3(.90,.905,.915),r,.16+.34*pow(1.-max(v.y,0.),3.));
            gl_FragColor=vec4(mix(col,skyCol(0.),smoothstep(40.,220.,d)),1.);
            ${END}
          }` } });
    floor.rotation.x = -Math.PI / 2; this.root.add(floor);
    const reflect = floor.onBeforeRender;
    floor.onBeforeRender = (r, s, c) => {
      const live = !r.xr.isPresenting && !this.cheap; floor.material.uniforms.uRef.value = live ? 1 : 0; if (!live) return;
      const seen = this.hideInReflection.map(o => o.visible);
      this.hideInReflection.forEach(o => { o.visible = false; }); reflect.call(floor, r, s, c); this.hideInReflection.forEach((o, i) => { o.visible = seen[i]; });
    };
  }
  // Reflection detail follows the screen, so it stays sharp on dense displays.
  resize(w, h) { const k = this.soft ? .35 : .7; this.floor.getRenderTarget().setSize(Math.round(w * k), Math.round(h * k)); }

  // The start line: the name across the top, five pairs of lights beneath it.
  #gantry() {
    const g = this.gantry = new T.Group(); g.position.z = -11; this.root.add(g);
    const ink = new T.MeshStandardMaterial({ color: '#131316', roughness: .5, metalness: .2 }), box = (w, h, d, x, y, z, m = ink) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
    for (const s of [-1, 1]) { box(.34, 6.5, .34, s * 6.1, 3.25, 0); box(.9, .3, .9, s * 6.1, .15, 0); }
    box(12.54, 1.5, .4, 0, 5.75, 0); box(12.54, .1, .42, 0, 4.95, 0, new T.MeshBasicMaterial({ color: '#d9132b' }));
    const { t, w, h } = textTexture('NEESARG DARJI', { size: 1.34, font: SERIF, color: '#ffffff', align: 'center', px: 220 });
    const n = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); n.position.set(0, 5.76, .215); g.add(n);
    this.lamps = []; const disc = new T.CircleGeometry(.2, 32), rim = new T.RingGeometry(.2, .235, 32), dark = new T.MeshBasicMaterial({ color: '#3a3a40' });
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.8)'); gr.addColorStop(.35, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const halo = new T.CanvasTexture(c);
    for (let i = 0; i < 5; i++) {
      const X = (i - 2) * 1.02; box(.72, 1.24, .3, X, 4.2, 0); const m = new T.MeshBasicMaterial({ color: '#2a2a2e', fog: false }), hm = new T.MeshBasicMaterial({ map: halo, color: '#ff1a2e', transparent: true, opacity: 0, depthWrite: false, fog: false });
      for (const Y of [4.49, 3.93]) { const d = new T.Mesh(disc, m), r = new T.Mesh(rim, dark), a = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), hm); d.position.set(X, Y, .16); r.position.copy(d.position); a.position.set(X, Y, .18); g.add(d, r, a); }
      this.lamps.push({ m, hm });
    }
    this.lights(0);
  }
  // How many of the five are lit.
  lights(n) { this.lamps.forEach((l, i) => { l.m.color.set(i < n ? '#ff1226' : '#2a2a2e'); l.hm.opacity = i < n ? .75 : 0; }); }

  // Asphalt, edge lines and kerbs in one ribbon along the route.
  track(points) {
    const curve = this.route = new T.CatmullRomCurve3(points, false, 'catmullrom', .5); curve.arcLengthDivisions = 1200; const len = curve.getLength(), n = 900, W = 5.6, pos = [], uv = [], bend = [], idx = [];
    const tan = Array.from({ length: n + 1 }, (_, i) => curve.getTangentAt(i / n));
    for (let i = 0; i <= n; i++) {
      const p = curve.getPointAt(i / n), k = tan[i], a = tan[Math.max(0, i - 14)], b = tan[Math.min(n, i + 14)], c = Math.abs(a.x * b.z - a.z * b.x);
      for (const s of [-1, 1]) { pos.push(p.x - k.z * W * s, .008, p.z + k.x * W * s); uv.push(W * s, i / n * len); bend.push(smooth(.045, .11, c)); }
      if (i < n) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('bend', new T.Float32BufferAttribute(bend, 1)); g.setIndex(idx);
    const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: { uL: { value: len } },
      vertexShader: `attribute float bend; varying vec2 q; varying float b,d; varying vec3 w; void main(){ q=uv; b=bend; w=position; vec4 m=modelViewMatrix*vec4(position,1.); d=length(m.xyz); gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying vec2 q; varying float b,d; varying vec3 w; uniform float uL;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
        float band(float x,float a,float e){ float f=fwidth(x)+1e-4; return smoothstep(a-f,a+f,x)*(1.-smoothstep(e-f,e+f,x)); }
        void main(){
          float x=abs(q.x), s=q.y;
          float near=smoothstep(26.,3.,d), grain=(vn(w.xz*38.)-.5)*.09*near+(vn(w.xz*vec2(1.3,.5))-.5)*.05;
          vec3 c=vec3(.235,.238,.25)*(1.+grain*2.2);
          c*=1.-.34*exp(-pow((x-.78)/.26,2.))*(.6+.4*vn(vec2(q.x*9.,s*.35)));           // rubber laid down
          c=mix(c,vec3(.93),band(x,4.32,4.5));
          float seg=fract(s/2.2), f=fwidth(s/2.2)+1e-4, r=smoothstep(.5-f,.5+f,seg)-smoothstep(1.-f,1.,seg)+smoothstep(f,0.,seg)*0.;
          vec3 kerb=mix(vec3(.94),vec3(.68,.008,.03),r); float kw=mix(4.5,5.5,b);
          c=mix(c,kerb,band(x,4.5,kw)*step(.02,b));
          // Grid boxes, then the chequered line at each end of the lap.
          float z=w.z, t=step(z,9.)*step(-9.6,z);
          float bx=band(abs(q.x-0.),1.25,1.37)*band(mod(z+7.2,7.6),0.,1.1)+band(abs(q.x),0.,1.37)*band(mod(z+7.2,7.6),0.,.12); c=mix(c,vec3(.93),clamp(bx,0.,1.)*t);
          float line=band(z,-11.5,-10.3)+band(z,-159.6,-157.2); vec2 k=floor(vec2(q.x,z)/.6); c=mix(c,mix(vec3(.02),vec3(.95),mod(k.x+k.y,2.)),line*step(x,4.32));
          float f1=fwidth(x), a=1.-smoothstep(max(kw,4.5)-f1,max(kw,4.5)+f1,x); if(b<.02) a=1.-smoothstep(4.5-f1,4.5+f1,x);
          a*=.95*step(0.,s);
          c=mix(c,vec3(.93,.935,.945),1.-exp(-d*d*.00011));
          gl_FragColor=vec4(c,a);
          ${END}
        }` }));
    m.renderOrder = -5; m.frustumCulled = false; this.root.add(m); this.hideInReflection.push(m);

    // Trackside: braking boards before each stop and low marker posts for a sense of speed.
    const posts = new T.InstancedMesh(new T.BoxGeometry(.09, .62, .09), new T.MeshStandardMaterial({ color: '#ffffff', roughness: .6 }), 150), o = new T.Object3D(); let c = 0;
    for (let i = 0; i < 75; i++) { const u = (i + .5) / 75, p = curve.getPointAt(u), k = curve.getTangentAt(u); for (const s of [-1, 1]) { o.position.set(p.x - k.z * 6.5 * s, .31, p.z + k.x * 6.5 * s); o.updateMatrix(); posts.setMatrixAt(c, o.matrix); posts.setColorAt(c, new T.Color(i % 5 ? '#e2e3e7' : '#d9132b')); c++; } }
    posts.frustumCulled = false; this.root.add(posts);
  }

  board(text, x, z, yaw = 0) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; const p = new T.Mesh(new T.BoxGeometry(1.15, .72, .06), new T.MeshStandardMaterial({ color: '#131316', roughness: .6 })); p.position.y = 1.15; const s = new T.Mesh(new T.BoxGeometry(.07, .9, .05), p.material); s.position.y = .45;
    const l = label(text, { size: .5, font: SERIF, color: '#ffffff', align: 'center', px: 100 }); l.position.set(0, 1.15, .035); g.add(p, s, l); this.root.add(g);
  }

  finish(z) {
    const g = new T.Group(); g.position.z = z; this.root.add(g); const c = document.createElement('canvas'); c.width = 40; c.height = 4; const x = c.getContext('2d');
    for (let i = 0; i < 40; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#ffffff' : '#131316'; x.fillRect(i, j, 1, 1); }
    const t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; t.generateMipmaps = true; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const b = new T.Mesh(new T.BoxGeometry(12.5, 1.25, .3), new T.MeshBasicMaterial({ map: t })); b.position.y = 5.9; g.add(b);
    for (const s of [-1, 1]) { const p = new T.Mesh(new T.BoxGeometry(.3, 6.5, .3), new T.MeshStandardMaterial({ color: '#131316', roughness: .5 })); p.position.set(s * 6.1, 3.25, 0); g.add(p); }
  }

  // Tyre smoke: a small pool of soft sprites.
  smoke(p, n = 1) {
    if (!this.puffs) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); this.puffs = Array.from({ length: 36 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: t, color: '#c9cbd1', transparent: true, opacity: 0, depthWrite: false })); s.visible = false; s.userData.v = V(0, 0, 0); this.root.add(s); this.hideInReflection.push(s); return s; }); this.puff = 0; }
    while (n--) { const s = this.puffs[this.puff++ % 36]; s.visible = true; s.position.copy(p).add(V(range(-.2, .2), .1, range(-.2, .2))); s.userData.v.set(range(-.8, .8), range(.3, 1), range(.3, 1.6)); s.userData.age = 0; }
  }

  update(t, dt, camera) {
    this.time.value = t; this.sky.position.copy(camera.getWorldPosition(V(0, 0, 0))).setY(0);
    this.puffs?.forEach(s => { if (!s.visible) return; const a = s.userData.age += dt; s.position.addScaledVector(s.userData.v, dt); s.scale.setScalar(.6 + a * 2.6); s.material.opacity = .3 * Math.max(0, 1 - a / 1.3) ** 1.6; if (a > 1.3) s.visible = false; });
  }
}
