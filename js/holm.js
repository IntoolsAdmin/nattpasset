// Holm, nattvakten som blinkade. Han ser ingenting, men han hör dig.
import * as THREE from '../vendor/three.min.js';
import { rng } from './textures.js';
import { partOf, limb, headGeometry } from './monster.js';

const M4 = () => new THREE.Matrix4(), lerp = (a, b, t) => a + (b - a) * t;

export class Holm {
  constructor(mats, scene) {
    this.root = new THREE.Group(); this.root.visible = false; scene.add(this.root);
    const cloth = mats.cloth.clone(); cloth.side = THREE.DoubleSide; const part = partOf({ flat: mats.skin, cloth, wood: mats.flat, metal: mats.metal }), U = [0.13, 0.16, 0.24], boot = 0x14110e;
    this.hip = part(this.root, 0, 0.96, 0);
    // ben: lår, vad och känga
    this.legs = [-1, 1].map(s => {
      const up = part(this.hip, s * 0.1, 0, 0, b => limb(b, [[0.04, 0.085], [-0.05, 0.098], [-0.2, 0.086], [-0.38, 0.072], [-0.47, 0.07]], 0.2, 1, 0, 'cloth', U));
      const lo = part(up, 0, -0.45, 0, b => { limb(b, [[0.03, 0.068], [-0.05, 0.07], [-0.2, 0.066], [-0.36, 0.064], [-0.42, 0.074]], 0.5, 1, 0, 'cloth', U); b.ball('wood', 0, -0.455, 0.05, 0.055, boot, 0.95, 0.85, 2.3, 14); b.box('wood', 0, -0.49, 0.05, 0.1, 0.03, 0.27, 0x0a0908); b.cyl('wood', 0, -0.4, 0, 0.062, 0.1, boot, 14); });
      return { up, lo };
    });
    this.spine = part(this.hip, 0, 0, 0);
    // uniformsrock med skört, knappar och bälte
    part(this.spine, 0, 0, 0, b => {
      const g = new THREE.CylinderGeometry(1, 1, 1, 40, 22, true, Math.PI), p = g.attributes.position, uv = g.attributes.uv, c = new Float32Array(p.count * 3), r = rng(5), hem = Array.from({ length: 41 }, () => r()); hem[40] = hem[0];
      for (let i = 0; i < p.count; i++) {
        const t = 0.5 - p.getY(i), th = Math.atan2(p.getX(i), p.getZ(i)), y = 0.6 - t * (0.94 + (t > 0.95 ? hem[i % 41] * 0.06 : 0)), sh = Math.min(1, t / 0.13);
        const w = lerp(0.07, 0.232, Math.sqrt(sh)) - 0.045 * Math.exp(-(((t - 0.58) / 0.13) ** 2)) + Math.max(0, t - 0.62) * 0.2, d = lerp(0.075, 0.142, Math.sqrt(sh)) - 0.022 * Math.exp(-(((t - 0.58) / 0.13) ** 2)) + Math.max(0, t - 0.62) * 0.24;
        const f = Math.max(0, t - 0.6) * (0.05 * Math.sin(th * 9) + 0.03 * Math.sin(th * 17)) + 0.004 * Math.sin(th * 13 + t * 26); p.setXYZ(i, Math.sin(th) * (w + f), y, Math.cos(th) * (d + f)); uv.setXY(i, uv.getX(i) * 1.5, t);
        const front = Math.cos(th) > 0, slit = front && Math.abs(Math.sin(th)) < 0.05 ? 0.25 : 1, bl = front ? Math.min(1, 1.4 * Math.exp(-(((Math.sin(th) - 0.05) / 0.4) ** 2) - ((t - 0.16) / 0.14) ** 2)) * (0.6 + 0.4 * Math.sin(th * 21 + t * 40)) : 0, k = (0.95 - t * 0.35) * slit * (1 - bl * 0.6);
        c[i * 3] = k * (U[0] + bl * 0.07); c[i * 3 + 1] = k * U[1] * (1 - bl * 0.5); c[i * 3 + 2] = k * U[2] * (1 - bl * 0.6);
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); b.add('cloth', g);
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.ball('metal', s * 0.045, 0.45 - i * 0.1, 0.143 - Math.abs(i - 3.4) * 0.004, 0.011, 0xc8a850, 1, 1, 0.5, 8);
      b.add('wood', new THREE.CylinderGeometry(0.192, 0.198, 0.05, 28, 1, true).scale(1, 1, 0.64), 0x1a1208, M4().makeTranslation(0, 0.055, 0)); b.box('metal', 0, 0.055, 0.129, 0.055, 0.045, 0.012, 0xb09850);
      b.add('metal', new THREE.TorusGeometry(0.045, 0.004, 6, 18), 0xb0b0a8, M4().makeRotationY(0.9).setPosition(0.17, 0, 0.07)); for (let i = 0; i < 4; i++) b.box('metal', 0.165 + i * 0.008, -0.075 - i * 0.004, 0.07 + i * 0.006, 0.012, 0.07, 0.004, 0xa8a89c, 0, 0.5 * i, 0.12 * i);
      for (const s of [-1, 1]) { b.box('wood', s * 0.155, 0.555, 0, 0.12, 0.012, 0.075, 0x1c2238, 0, 0, s * -0.22); b.ball('metal', s * 0.2, 0.555, 0, 0.012, 0xc8a850, 1, 1, 1, 8); } // axelklaffar
      b.add('cloth', new THREE.CylinderGeometry(0.072, 0.088, 0.06, 20, 1, true), 0x2c3448, M4().makeTranslation(0, 0.6, 0.004));
    });
    this.arms = [-1, 1].map(s => {
      const up = part(this.spine, s * 0.215, 0.5, 0, b => { limb(b, [[0.05, 0.03], [0.02, 0.062], [-0.08, 0.06], [-0.22, 0.052], [-0.33, 0.05]], 0.15, 1, 0, 'cloth', U); });
      const lo = part(up, 0, -0.31, 0, b => {
        limb(b, [[0.03, 0.05], [-0.05, 0.05], [-0.18, 0.045], [-0.27, 0.047]], 0.3, 1, 0, 'cloth', U); b.ball('flat', 0, -0.33, 0, 0.045, 0x9a8c78, 0.6, 1.25, 1, 12);
        for (let i = 0; i < 5; i++) { const th = i === 4, z = -0.03 + i * 0.019, L = th ? 0.045 : [0.055, 0.066, 0.068, 0.06][i], cl = s > 0 ? 0.7 : 0.25, a = [0, th ? -0.32 : -0.37, th ? 0.04 : z], c = [s * -0.014 * cl, a[1] - L, a[2] + (th ? 0.03 : (i - 1.5) * 0.008)], d = [s * -0.05 * cl, c[1] - L * (1 - cl * 0.7), c[2]]; b.tube('flat', a, c, 0.0105, 0x8a7a68, 7, 0.009); b.ball('flat', ...c, 0.0105, 0x7a6858, 1, 1, 1, 7); b.tube('flat', c, d, 0.009, 0x6a5848, 7, 0.006); }
      });
      return { s, up, lo };
    });
    // batongen han känner sig fram med
    this.baton = part(this.arms[1].lo, -0.02, -0.4, 0, b => { b.tube('wood', [0, 0.05, -0.06], [0, -0.12, 0.62], 0.017, 0x17100a, 10, 0.013); b.ball('wood', 0, 0.05, -0.06, 0.02, 0x17100a, 1, 1, 1, 8); });
    this.neck = part(this.spine, 0, 0.6, 0.01, b => { b.tube('flat', [0, -0.05, 0], [0, 0.12, 0.012], 0.055, 0xa89a88, 14, 0.048); });
    this.head = part(this.neck, 0, 0.225, 0.035, b => {
      // smutsigt bandage runt ögonen, varv på varv
      for (let i = 0; i < 5; i++) { const y = 0.002 + i * 0.015, g = new THREE.CylinderGeometry(1, 1, 0.021, 34, 1, true), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let j = 0; j < p.count; j++) { const x = p.getX(j), z = p.getZ(j), hy = (y + p.getY(j)) / 0.124, rr = Math.sqrt(Math.max(0.2, 1 - hy * hy)), w = 1 + Math.sin(j * 2.1 + i * 3) * 0.012; p.setXYZ(j, x * 0.0865 * rr * w, p.getY(j) + x * 0.007 * (i % 2 ? 1 : -1), z * 0.108 * rr * w); const eye = Math.exp(-(((Math.abs(x) - 0.4) / 0.2) ** 2)) * (z > 0 ? 1 : 0) * Math.exp(-(((i - 1.4) / 1.5) ** 2)), k = 0.62 + (i % 2) * 0.08; c[j * 3] = k * (1 - eye * 0.72); c[j * 3 + 1] = k * 0.9 * (1 - eye * 0.93); c[j * 3 + 2] = k * 0.74 * (1 - eye * 0.95); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); b.add('cloth', g, 0, M4().makeTranslation(0, y, 0)); }
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.tube('flat', [s * 0.035 + i * 0.006, 0.002, 0.098], [s * 0.036 + i * 0.007, -0.05 - i * 0.02, 0.088], 0.0024, 0x2a0604, 5, 0.001); // mörka strimmor
      b.path('cloth', [[0.03, 0.03, -0.105], [0.05, -0.04, -0.125], [0.045, -0.16, -0.12]], 0.009, 0xb0a48c, 6); b.path('cloth', [[0.01, 0.03, -0.107], [-0.01, -0.06, -0.13], [0, -0.2, -0.135]], 0.008, 0xa89c84, 6);
      for (const s of [-1, 1]) { b.ball('flat', s * 0.083, -0.012, -0.012, 0.024, 0x9a8a78, 0.42, 1.25, 0.85, 10); b.ball('flat', s * 0.09, -0.012, -0.008, 0.012, 0x2a1810, 0.35, 1.1, 0.8, 8); }
      // skärmmössa på sned
      const h = M4().makeRotationFromEuler(new THREE.Euler(-0.06, 0, 0.1)).setPosition(0, 0.095, -0.004), add = (mat, g, c) => b.add(mat, g, c, h.clone()); add('cloth', new THREE.CylinderGeometry(0.094, 0.09, 0.04, 28).scale(1, 1, 1.18), 0x2c3448); add('cloth', new THREE.SphereGeometry(0.128, 28, 10, 0, 7, 0, P2).scale(1, 0.34, 1.12).translate(0, 0.02, 0.004), 0x343e56); add('wood', new THREE.CylinderGeometry(0.0945, 0.0915, 0.014, 28).scale(1, 1, 1.19).translate(0, -0.013, 0), 0x0a0a0c);
      const v = new THREE.CylinderGeometry(0.1, 0.13, 0.012, 24, 1, false, -1.1, 2.2).scale(1, 1, 1.12); add('wood', v.rotateX(0.24).translate(0, -0.018, 0.022), 0x0a0a0c); add('metal', new THREE.SphereGeometry(0.014, 10, 8).translate(0, 0.016, 0.11), 0xc8a850);
    });
    const mk = o => { const g = headGeometry(o), c = g.attributes.color, p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), st = Math.exp(-(((y + 0.075) / 0.04) ** 2)) * (p.getZ(i) > -0.01 ? 0.42 : 0); c.setXYZ(i, c.getX(i) * (1 - st) * 1.04, c.getY(i) * (1 - st * 0.95) * 0.93, c.getZ(i) * (1 - st * 0.9) * 0.8); } const m = new THREE.Mesh(g, mats.skin); m.castShadow = true; m.frustumCulled = false; m.scale.set(1.08, 1, 1.02); this.head.add(m); return m; };
    this.shut = mk(0.1); this.open = mk(0.85); this.open.visible = false;
    this.ph = 0; this.k = 0; this.turn = 0; this.yaw = 0; this.t = 0; this.anim(0, 0, 'listen');
  }
  // Allt rörs varje bildruta: gång, lyssnande, sökande arm. mode: walk, listen, chase, rage, grab
  anim(dt, v, mode) {
    this.t += dt; const t = this.t, run = mode === 'chase', stride = run ? 1.5 : 1.05; this.ph += dt * v / stride * Math.PI * 2; const mv = Math.min(1, v / 0.7); this.k += (mv - this.k) * Math.min(1, dt * 7); const k = this.k, p = this.ph, A = run ? 0.62 : 0.36;
    const e = Math.min(1, dt * 8) || 1, to = (o, a, x) => { o.rotation[a] += (x - o.rotation[a]) * e; };
    this.legs.forEach(({ up, lo }, i) => { const q = p + i * Math.PI, s = Math.sin(q); up.rotation.x = -s * A * k - (run ? 0.14 : 0.05) * k; lo.rotation.x = Math.max(0, Math.cos(q)) * (run ? 1.15 : 0.62) * k + 0.1; });
    this.hip.position.y = 0.955 - Math.abs(Math.sin(p)) * 0.022 * k - (run ? 0.05 : 0); this.hip.rotation.z = Math.sin(p) * 0.045 * k; this.hip.rotation.y = Math.sin(p) * 0.1 * k;
    const lis = mode === 'listen', turn = lis ? Math.sin(t * 0.9) * 0.75 + Math.sin(t * 0.37) * 0.3 : 0;
    to(this.spine, 'x', run ? 0.36 : mode === 'rage' ? -0.12 + Math.sin(t * 9) * 0.1 : lis ? 0.16 : 0.2); to(this.spine, 'y', lis ? turn * 0.35 : 0); to(this.neck, 'y', turn * 0.8); to(this.neck, 'z', lis ? 0.32 * Math.sign(Math.sin(t * 0.45)) : run ? Math.sin(t * 13) * 0.12 : Math.sin(p * 0.5) * 0.08); to(this.neck, 'x', run ? -0.34 : mode === 'rage' ? -0.5 : 0.06);
    const [l, r] = this.arms, tap = Math.max(0, Math.sin(p)) * k;
    if (mode === 'grab') { for (const a of this.arms) { a.up.rotation.set(-1.35, 0, a.s * -0.12); a.lo.rotation.set(-0.5, 0, 0); } this.spine.rotation.set(0.24, 0, 0); this.neck.rotation.set(-0.24, 0, 0.2); }
    else if (run || mode === 'rage') { for (const a of this.arms) { to(a.up, 'x', mode === 'rage' ? -2.5 + Math.sin(t * 11 + a.s) * 0.3 : -1.3 + Math.sin(p + a.s) * 0.2); to(a.up, 'z', a.s * (mode === 'rage' ? 0.25 : 0.1)); to(a.lo, 'x', mode === 'rage' ? -1.3 : -0.35); } }
    else { to(l.up, 'x', lis ? -0.45 : -0.95 + Math.sin(t * 1.7) * 0.16); to(l.up, 'z', -0.12 + Math.sin(t * 1.3) * 0.14); to(l.lo, 'x', lis ? -1.5 : -0.4); to(r.up, 'x', -0.42 - tap * 0.12); to(r.up, 'z', 0.1 + Math.sin(p) * 0.22 * k); to(r.lo, 'x', -0.22 + tap * 0.12); }
    this.open.visible = run || mode === 'rage' || mode === 'grab'; this.shut.visible = !this.open.visible;
  }
  pose(n) { this.anim(0, 0, n === 'grab' ? 'grab' : 'listen'); }
  faceTo(x, z, k = 1) { const w = Math.atan2(x - this.root.position.x, z - this.root.position.z), d = Math.atan2(Math.sin(w - this.yaw), Math.cos(w - this.yaw)); this.yaw += d * k; this.root.rotation.y = this.yaw; }
  get pos() { return this.root.position; }
  headPos(o = new THREE.Vector3()) { this.root.updateWorldMatrix(true, true); return this.head.getWorldPosition(o); }
  show(x, z) { this.root.position.set(x, 0, z); this.root.visible = true; }
  hide() { this.root.visible = false; }
}
const P2 = Math.PI / 2;
