// The place: sky, reflective water, the portal you step through, the name,
// and the heartbeat trace that leads from stop to stop.
import * as T from './vendor/three.bundle.min.js';
import { INK, SERIF, PHONE, roundRect, textTexture, range } from './kit.js';

const NOISE = `
  float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
  float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.07+3.1;a*=.5;}return s;}`;
const SKY = NOISE + `
  vec3 skyCol(vec3 v,float t){
    float y=max(v.y,0.), ahead=pow(.5+.5*dot(normalize(v.xz+1e-5),vec2(0.,-1.)),2.6);
    vec3 hor=mix(vec3(.030,.016,.014),vec3(.86,.185,.036),ahead);
    vec3 mid=mix(vec3(.014,.011,.012),vec3(.092,.019,.012),ahead);
    vec3 c=mix(hor,mid,smoothstep(0.,.105,y));
    c=mix(c,vec3(.0065,.0055,.0075),smoothstep(.06,.62,y));
    float cl=smoothstep(.42,.78,fb(vec2(v.x*2.2/(y+.22)+t*.006,v.z*.9/(y+.22))))*smoothstep(.0,.05,y)*(1.-smoothstep(.22,.6,y));
    return mix(c,mix(vec3(.012,.009,.010),vec3(.40,.075,.024),ahead*(1.-smoothstep(.0,.3,y))),cl*.6);
  }`;

export class World {
  constructor(scene) {
    this.scene = scene;
    this.time = { value: 0 };
    this.root = new T.Group(); scene.add(this.root);
    this.hideInReflection = [];
    this.ripples = Array.from({ length: 12 }, () => new T.Vector3(0, 0, -99)); this.nextRipple = 0;
    scene.fog = new T.FogExp2('#0d0706', .0125);
    this.#sky(); this.#water(); this.#portal(); this.#name(); this.#dust();
  }

  #sky() {
    const m = this.sky = new T.Mesh(new T.SphereGeometry(400, 48, 32), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, uniforms: { uT: this.time },
      vertexShader: `varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 d; uniform float uT; ${SKY}
        void main(){
          vec3 v=normalize(d); vec3 c=skyCol(v,uT);
          vec2 g=vec2(atan(v.z,v.x)*90.,asin(clamp(v.y,-1.,1.))*90.), id=floor(g); float s=h21(id);
          vec2 o=fract(g)-.5-(vec2(h21(id+7.),h21(id+13.))-.5)*.6;
          c+=step(.955,s)*smoothstep(.11,0.,length(o))*smoothstep(.10,.5,v.y)*(1.-smoothstep(.85,.97,v.y))*(.45+.35*sin(uT*1.4+s*900.))*vec3(1.,.93,.85);
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }));
    m.renderOrder = -10; m.frustumCulled = false; this.root.add(m);
  }

  #water() {
    const size = PHONE ? 512 : 1024;
    const water = this.water = new T.Reflector(new T.PlaneGeometry(700, 700), {
      textureWidth: size, textureHeight: size, multisample: PHONE ? 0 : 4, clipBias: .001,
      shader: { name: 'Water', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
        uT: { value: 0 }, uRef: { value: 1 }, uR: { value: this.ripples } },
        vertexShader: `uniform mat4 textureMatrix; varying vec4 c; varying vec3 w;
          void main(){ c=textureMatrix*vec4(position,1.); w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `uniform sampler2D tDiffuse; uniform float uT,uRef; uniform vec3 uR[12]; varying vec4 c; varying vec3 w; ${SKY}
          float wave(vec2 p){return vn(p*.55+uT*vec2(.16,.11))+.5*vn(p*1.7-uT*vec2(.2,.26))+.2*vn(p*4.6+uT*.5);}
          void main(){
            vec2 p=w.xz; vec3 v=cameraPosition-w; float dist=length(v); v/=dist;
            float e=.07,a=wave(p); vec2 g=vec2(wave(p+vec2(e,0.))-a,wave(p+vec2(0.,e))-a)/e*.42/(1.+dist*.04);
            float crest=0.;
            for(int i=0;i<12;i++){ float age=uT-uR[i].z; if(age<0.||age>5.) continue;
              vec2 q=p-uR[i].xy; float d=length(q)+1e-4, x=d-age*1.9, k=exp(-age*.95)*exp(-x*x*5.);
              g+=q/d*cos(x*11.)*k*1.5; crest+=max(sin(x*11.),0.)*k; }
            vec3 n=normalize(vec3(-g.x*.12,1.,-g.y*.12));
            vec3 r=reflect(-v,n); r.y=abs(r.y);
            vec2 uv=c.xy/c.w+g*vec2(.022,.045);
            vec3 refl=uRef>.5?texture2D(tDiffuse,uv).rgb:skyCol(r,uT);
            float fr=.20+.80*pow(1.-max(dot(n,v),0.),2.6);
            vec3 col=vec3(.0045,.0038,.0042)+refl*fr*.92+vec3(1.,.34,.12)*crest*.16;
            vec3 far=skyCol(normalize(vec3(-v.x,.004,-v.z)),uT);
            col=mix(col,far,smoothstep(60.,230.,dist));
            gl_FragColor=vec4(col,1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }` } });
    water.rotation.x = -Math.PI / 2; this.root.add(water);
    water.material.uniforms.uT = this.time; water.material.uniforms.uR.value = this.ripples;
    const reflect = water.onBeforeRender;
    water.onBeforeRender = (r, s, c) => {
      const live = !r.xr.isPresenting && !this.cheap; water.material.uniforms.uRef.value = live ? 1 : 0;
      if (!live) return;
      const seen = this.hideInReflection.map(o => o.visible);
      this.hideInReflection.forEach(o => { o.visible = false; });
      reflect.call(water, r, s, c);
      this.hideInReflection.forEach((o, i) => { o.visible = seen[i]; });
    };
  }

  ripple(x, z) { this.ripples[this.nextRipple].set(x, z, this.time.value); this.nextRipple = (this.nextRipple + 1) % 12; }

  // A phone seven metres tall. Until you step through it, the world only
  // exists inside its screen: a black wall with a phone-shaped hole.
  #portal() {
    const g = this.portal = new T.Group(), h = 7, w = 3.4, r = .52; g.position.set(0, 3.2, 9);
    const rim = roundRect(w + .3, h + .3, r + .14); rim.holes.push(roundRect(w, h, r));
    const frame = new T.Mesh(new T.ExtrudeGeometry(rim, { depth: .3, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 5, curveSegments: 24 }).translate(0, 0, -.15),
      new T.MeshStandardMaterial({ color: '#2a2625', metalness: .6, roughness: .62 }));
    const line = roundRect(w + .05, h + .05, r + .02); line.holes.push(roundRect(w - .015, h - .015, r));
    this.rimLight = new T.Mesh(new T.ShapeGeometry(line, 20).translate(0, 0, .212), new T.MeshBasicMaterial({ color: new T.Color(2.6, .62, .16), fog: false, side: T.DoubleSide }));
    const wall = new T.Shape([[-90, -60], [90, -60], [90, 60], [-90, 60]].map(p => new T.Vector2(...p))); wall.holes.push(roundRect(w + .1, h + .1, r));
    this.mask = new T.Mesh(new T.ShapeGeometry(wall, 20), new T.MeshBasicMaterial({ color: '#0a0908', fog: false, toneMapped: false, transparent: true }));
    this.mask.renderOrder = 5;
    g.add(frame, this.rimLight, this.mask); this.root.add(g);
  }

  #name() {
    const g = this.name = new T.Group(); this.root.add(g);
    const build = tall => {
      g.clear();
      const { t, w, h } = textTexture(tall ? 'Neesarg\nDarji' : 'Neesarg Darji', { size: tall ? 2.5 : 3.3, font: SERIF, color: '#ffffff', align: 'center', lead: .98, px: 300 });
      const geo = new T.PlaneGeometry(w, h), N = 18;
      for (let i = 0; i < N; i++) {
        const k = i / (N - 1);
        const m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: t, alphaTest: .5, alphaToCoverage: true, fog: false,
          color: i === N - 1 ? new T.Color(INK).multiplyScalar(.86) : new T.Color(.95, .22, .05).multiplyScalar(.10 + .5 * k * k) }));
        m.position.z = -(1 - k) * 1.1; g.add(m);
      }
      g.position.set(0, tall ? 5.9 : 5.1, -14);
    };
    this.layoutName = tall => { if (this.tall !== tall) { this.tall = tall; build(tall); } };
  }

  #dust() {
    const n = PHONE ? 260 : 620, p = new Float32Array(n * 3), s = new Float32Array(n);
    for (let i = 0; i < n; i++) { p.set([range(-45, 45), range(.2, 12), range(-185, 5)], i * 3); s[i] = range(0, 50); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('s', new T.BufferAttribute(s, 1));
    const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: this.time },
      vertexShader: `attribute float s; uniform float uT; varying float a; void main(){ vec3 p=position; p.x+=sin(uT*.15+s)*1.6; p.y+=sin(uT*.22+s*3.)*.7;
        vec4 mv=modelViewMatrix*vec4(p,1.); a=(.25+.75*pow(.5+.5*sin(uT*.8+s*9.),3.))*smoothstep(60.,15.,-mv.z)*smoothstep(.6,2.5,-mv.z); gl_PointSize=min(42./-mv.z,9.); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.5,.22)*a*smoothstep(.5,.0,d),1.); }` }));
    m.frustumCulled = false; this.root.add(m); this.hideInReflection.push(m);
  }

  // An ECG trace laid on the water along the route. A pulse runs down it.
  guide(curve) {
    const len = curve.getLength(), n = 4200, pos = [], s = [], idx = [], w = .022;
    const beat = x => { const t = ((x % 9) + 9) % 9; const b = (c, r, a) => a * Math.max(0, 1 - Math.abs(t - c) / r);
      return b(3.2, .32, .14) + b(4.05, .13, -.2) + b(4.3, .16, 1.15) + b(4.58, .15, -.42) + b(5.4, .45, .22); };
    const at = i => { const d = i / n, p = curve.getPointAt(d), k = curve.getTangentAt(d), b = beat(d * len); return new T.Vector2(p.x - k.z * b, p.z + k.x * b); };
    let a = at(0);
    for (let i = 0; i <= n; i++) {
      const b = at(Math.min(i + 1, n)), q = b.clone().sub(a); if (q.lengthSq() < 1e-9) q.set(0, -1); q.normalize();
      pos.push(a.x - q.y * w, .025, a.y + q.x * w, a.x + q.y * w, .025, a.y - q.x * w); s.push(i / n * len, i / n * len);
      if (i < n) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } a = b;
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('s', new T.Float32BufferAttribute(s, 1)); g.setIndex(idx);
    const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: this.time },
      vertexShader: `attribute float s; varying float vs,vd; void main(){ vs=s; vec4 m=modelViewMatrix*vec4(position,1.); vd=-m.z; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `uniform float uT; varying float vs,vd; void main(){ float x=mod(uT*9.-vs,27.); float p=exp(-x*.42);
        gl_FragColor=vec4(vec3(1.,.27,.07)*(.20+2.3*p)*exp(-vd*.028),1.); }` }));
    m.frustumCulled = false; this.root.add(m); this.hideInReflection.push(m);
  }

  update(t, camera) { this.time.value = t; this.sky.position.copy(camera.getWorldPosition(new T.Vector3())).setY(0); }
}
