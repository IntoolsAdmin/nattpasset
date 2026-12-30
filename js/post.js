// Bildbehandling för skärm: glöd, filmkorn, vinjett och mjukare mörker. Används aldrig i VR, där varje millisekund behövs.
import * as THREE from '../vendor/three.min.js';

const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';

export class Post {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new THREE.Scene(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.sc.add(this.q); this.n = 5; this.size = new THREE.Vector2();
    const mat = (fs, un, o = {}) => new THREE.ShaderMaterial({ uniforms: un, vertexShader: VS, fragmentShader: 'varying vec2 u;' + fs, depthTest: false, depthWrite: false, ...o });
    this.down = mat('uniform sampler2D t;uniform vec2 p;uniform float k;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.);c+=min(texture2D(t,u+o*p).rgb,vec3(3.2));}c*=.25;if(k>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.7,2.2,l);}gl_FragColor=vec4(c,1.);}', { t: { value: null }, p: { value: new THREE.Vector2() }, k: { value: 0 } });
    this.up = mat('uniform sampler2D t;uniform vec2 p;uniform float k;void main(){vec3 c=texture2D(t,u).rgb*4.;c+=2.*(texture2D(t,u+vec2(p.x,0.)).rgb+texture2D(t,u-vec2(p.x,0.)).rgb+texture2D(t,u+vec2(0.,p.y)).rgb+texture2D(t,u-vec2(0.,p.y)).rgb);c+=texture2D(t,u+p).rgb+texture2D(t,u-p).rgb+texture2D(t,u+vec2(p.x,-p.y)).rgb+texture2D(t,u+vec2(-p.x,p.y)).rgb;gl_FragColor=vec4(c*k/16.,1.);}', { t: { value: null }, p: { value: new THREE.Vector2() }, k: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true });
    this.fin = mat(`uniform sampler2D t,b;uniform float time,fear;uniform vec2 res;
      float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      void main(){vec2 d=u-.5;float r=dot(d,d);vec2 o=d*r*(.006+.02*fear);vec3 c=vec3(texture2D(t,u+o).r,texture2D(t,u).g,texture2D(t,u-o).b);c+=texture2D(b,u).rgb*.2;
      c*=mix(1.,smoothstep(.82,.08,r*(1.15+fear*.5)),.72);float l=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(l)*vec3(1.,.96,.93),.1+.3*fear);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec2 s=floor(u*res/1.35);float n=h(s+floor(time*24.)*vec2(17.,59.))+h(s*1.7+time)-1.;float y=dot(gl_FragColor.rgb,vec3(.33));gl_FragColor.rgb+=n*mix(.03,.012,smoothstep(0.,.6,y));}`, { t: { value: null }, b: { value: null }, time: { value: 0 }, fear: { value: 0 }, res: { value: new THREE.Vector2() } });
  }
  resize() {
    this.r.getDrawingBufferSize(this.size); const { x, y } = this.size; if (this.rt && this.rt.width === x && this.rt.height === y) return; this.dispose();
    const o = { type: THREE.HalfFloatType, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, depthBuffer: false }; this.rt = new THREE.WebGLRenderTarget(x, y, { ...o, depthBuffer: true, samples: 4 }); this.m = []; let w = x, h = y; for (let i = 0; i < this.n; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); this.m.push(new THREE.WebGLRenderTarget(w, h, o)); }
  }
  dispose() { this.rt?.dispose(); this.m?.forEach(m => m.dispose()); this.rt = null; }
  pass(mat, to) { this.q.material = mat; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  // over: lager som ritas ovanpå färdig bild (text och toning)
  render(scene, camera, { time, fear, over }) {
    const r = this.r; this.resize(); r.setRenderTarget(this.rt); r.render(scene, camera); const ac = r.autoClear, D = this.down.uniforms, U = this.up.uniforms; let src = this.rt;
    this.m.forEach((m, i) => { D.t.value = src.texture; D.p.value.set(0.5 / m.width, 0.5 / m.height); D.k.value = i ? 0 : 1; this.pass(this.down, m); src = m; }); r.autoClear = false;
    for (let i = this.n - 1; i > 0; i--) { const s = this.m[i]; U.t.value = s.texture; U.p.value.set(1 / s.width, 1 / s.height); U.k.value = 0.85; this.pass(this.up, this.m[i - 1]); }
    const F = this.fin.uniforms; F.t.value = this.rt.texture; F.b.value = this.m[0].texture; F.time.value = time % 60; F.fear.value += (fear - F.fear.value) * 0.05; F.res.value.copy(this.size); this.pass(this.fin, null);
    const mask = camera.layers.mask, sh = r.shadowMap.autoUpdate; camera.layers.set(over); r.shadowMap.autoUpdate = false; r.render(scene, camera); camera.layers.mask = mask; r.shadowMap.autoUpdate = sh; r.autoClear = ac;
  }
}
