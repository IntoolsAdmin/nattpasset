// Elsa. Hon rör sig bara när ingen ser henne.
import * as THREE from '../vendor/three.min.js';
import { rng } from './textures.js';
import { Batch } from './level.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const g2 = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);

// Huvud: en sfär som trycks och dras till ett ansikte. Mörker i hålorna ligger i hörnfärgerna.
export function headGeometry(open) {
  const g = new THREE.SphereGeometry(0.1, 96, 80, -Math.PI / 2), p = g.attributes.position, col = new Float32Array(p.count * 3);
  const my = -0.6 - open * 0.08, mw = 0.21 + open * 0.02, mh = 0.035 + open * 0.31;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const nx = x / 0.1, ny = y / 0.1, front = Math.min(1, Math.max(0, z / 0.045));
    const ax = Math.abs(nx), jaw = Math.max(0, -ny - 0.1);
    x *= 0.79 - jaw * 0.27; z *= 1.02 - jaw * 0.06; y = y * 1.24 - jaw * (0.014 + open * 0.052);
    const tilt = ny + (ax - 0.36) * 0.35; // ögonhålorna sluttar utåt och nedåt
    const eye = g2(ax, tilt, 0.37, 0.12, 0.2, 0.17) * front, cheek = g2(ax, ny, 0.58, -0.17, 0.18, 0.11) * front, hollow = g2(ax, ny, 0.52, -0.55, 0.19, 0.26) * front, bag = g2(ax, ny, 0.35, -0.12, 0.2, 0.05) * front;
    const mouth = Math.min(1, 1.5 * g2(nx, ny, 0, my, mw, mh)) * front, rim = Math.max(0, g2(nx, ny, 0, my, mw * 1.5, mh * 1.28 + 0.02) - mouth) * front;
    const nose = g2(nx, ny, 0, -0.1, 0.075, 0.2) * front + 0.5 * g2(nx, ny, 0, -0.24, 0.13, 0.06) * front, nostril = g2(ax, ny, 0.06, -0.31, 0.03, 0.03) * front, brow = g2(ax, tilt, 0.34, 0.36, 0.28, 0.08) * front, temple = g2(ax, ny, 0.88, 0.32, 0.2, 0.3), wr = Math.sin(ny * 120 + ax * 9) * g2(nx, ny, 0, 0.52, 0.5, 0.12) * front;
    z += -eye * 0.036 + cheek * 0.012 - hollow * (0.014 + open * 0.01) - mouth * (0.03 + open * 0.045) + nose * 0.02 + brow * 0.01 + rim * 0.008 + bag * 0.003 + wr * 0.0012 - nostril * 0.004; x *= 1 - temple * 0.07 - hollow * 0.05;
    p.setXYZ(i, x, y, z);
    const dark = Math.min(1, Math.max(0, eye * 1.75 - 0.42) * 1.25), gum = Math.min(1, Math.max(0, mouth * 1.35 - 0.2)), br = Math.min(1, g2(ax, ny, 0.38, 0.05, 0.36, 0.33) * front * 0.95 + hollow * 0.6 + rim * 0.8 + g2(nx, ny, 0, -0.95, 0.5, 0.3) * 0.3);
    const drip = Math.max(0, Math.sin(nx * 62 + 1)) ** 3 * g2(ax, ny, 0.35, -0.32, 0.14, 0.34) * front * 0.75, k = (1 - dark * 0.992) * (1 - gum * 0.985) * (1 - nostril * 0.9) * (1 - drip);
    col[i * 3] = 0.62 * (1 - br * 0.6) * k; col[i * 3 + 1] = 0.62 * (1 - br * 0.76) * k; col[i * 3 + 2] = 0.6 * (1 - br * 0.7) * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  return g;
}

// Del av en figur: egen led med sina egna ytor
export const partOf = M => (parent, x, y, z, fn) => { const q = new THREE.Group(); q.position.set(x, y, z); parent.add(q); const b = new Batch(); fn?.(b); for (const m of [...b.meshes(M).children]) { m.matrixAutoUpdate = true; m.frustumCulled = false; q.add(m); } return q; };
// Lem som svarvad form nedåt längs y; smuts och blåmärken mörknar mot änden
export const limb = (b, prof, dirt = 0.5, flat = 0.86, z0 = 0, mat = 'flat', col = [1, 1, 1]) => {
  const pts = new THREE.SplineCurve(prof.map(([y, r]) => new THREE.Vector2(r, y))).getPoints(26).reverse(), g = new THREE.LatheGeometry(pts, 14), p = g.attributes.position, c = new Float32Array(p.count * 3), y0 = prof[0][0], y1 = prof.at(-1)[0];
  for (let i = 0; i < p.count; i++) { const t = (p.getY(i) - y0) / (y1 - y0), n = Math.sin(p.getY(i) * 41 + p.getX(i) * 60) * 0.12, k = Math.max(0.12, 0.74 - dirt * t ** 1.6 + n); c[i * 3] = k * col[0]; c[i * 3 + 1] = k * (0.97 - t * dirt * 0.2) * col[1]; c[i * 3 + 2] = k * (0.95 - t * dirt * 0.25) * col[2]; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); b.add(mat, g, 0, new THREE.Matrix4().makeScale(1, 1, flat).setPosition(0, 0, z0));
};

export class Monster {
  constructor(mats, scene) {
    this.root = new THREE.Group(); this.root.visible = false; scene.add(this.root);
    this.skin = mats.skin;
    this.hairMat = new THREE.MeshPhongMaterial({ color: 0x0c0a09, shininess: 50, specular: 0x24221f, side: THREE.DoubleSide });
    this.cloth = mats.cloth.clone(); this.cloth.side = THREE.DoubleSide;
    const M = { flat: this.skin, cloth: this.cloth, wood: mats.flat }, sk = 0xc0bcb0, dk = 0x6a5a50;
    const part = partOf(M);
    // ben och fötter
    this.legs = [-1, 1].map(s => part(this.root, s * 0.085, 0.92, 0, b => {
      limb(b, [[0, 0.062], [-0.2, 0.05], [-0.4, 0.036], [-0.45, 0.041], [-0.5, 0.035], [-0.6, 0.039], [-0.78, 0.025], [-0.86, 0.027], [-0.895, 0.02]], 0.62);
      b.ball('flat', 0, -0.888, 0.055, 0.036, 0x5a4c42, 1, 0.75, 2.6, 12); for (let i = 0; i < 5; i++) b.ball('flat', -0.026 + i * 0.013, -0.9, 0.145 - Math.abs(i - 1) * 0.006, 0.0095, 0x3a3028, 1, 1, 1.5, 7);
    }));
    this.spine = part(this.root, 0, 0.92, 0);
    // nattlinne med veck och trasig fåll
    this.gown = part(this.spine, 0, 0, 0, b => {
      const g = new THREE.CylinderGeometry(1, 1, 1, 44, 26, true, Math.PI), p = g.attributes.position, uv = g.attributes.uv, c = new Float32Array(p.count * 3), r = rng(9), hem = Array.from({ length: 45 }, () => r());
      hem[44] = hem[0];
      for (let i = 0; i < p.count; i++) {
        const t = 0.5 - p.getY(i), th = Math.atan2(p.getX(i), p.getZ(i)), k = i % 45, y = 0.5 - t * (1.06 + hem[k] * 0.17 * (t > 0.9 ? 1 : 0));
        const w = t < 0.12 ? 0.065 + t * 0.9 : 0.173 + (t - 0.12) * 0.09 + Math.max(0, t - 0.5) * 0.11, dp = t < 0.12 ? 0.078 + t * 0.24 : 0.107 + (t - 0.12) * 0.09 + Math.max(0, t - 0.5) * 0.12;
        const f = t * t * (0.03 * Math.sin(th * 7 + 1) + 0.022 * Math.sin(th * 13 + t * 3) + 0.012 * Math.sin(th * 23)) + 0.004 * Math.sin(th * 11 + t * 18);
        p.setXYZ(i, Math.sin(th) * (w + f), y, Math.cos(th) * (dp + f) ); uv.setXY(i, uv.getX(i) * 1.3, t);
        const chest = Math.min(1, 1.5 * Math.exp(-(((Math.sin(th) + 0.1) / 0.55) ** 2) - ((t - 0.2) / 0.2) ** 2) * (Math.cos(th) > 0 ? 1 : 0)) * (0.7 + 0.3 * Math.sin(th * 9 + t * 30)), run = Math.max(0, Math.sin(th * 17) * 0.8) * Math.exp(-(((t - 0.45) / 0.22) ** 2)) * (Math.cos(th) > 0 ? 1 : 0), dirt = Math.max(0, (t - 0.55) / 0.45) ** 1.5, bl = Math.min(1, chest + run * 0.8);
        c[i * 3] = 0.66 * (1 - dirt * 0.78) * (1 - bl * 0.72); c[i * 3 + 1] = 0.66 * (1 - dirt * 0.82) * (1 - bl * 0.965); c[i * 3 + 2] = 0.6 * (1 - dirt * 0.86) * (1 - bl * 0.965);
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); b.add('cloth', g);
    });
    this.chest = part(this.spine, 0, 0.44, 0, b => {
      b.ball('flat', 0, -0.02, -0.005, 0.12, sk, 1.12, 0.8, 0.56, 14); for (const s of [-1, 1]) { b.tube('flat', [s * 0.02, 0.06, 0.04], [s * 0.15, 0.065, 0], 0.011, 0xb0aca0, 8); b.ball('flat', s * 0.166, 0.04, 0, 0.036, sk, 1.1, 1, 1, 12); }
    });
    // långa armar, två fingerleder per finger
    this.arms = [-1, 1].map(s => {
      const up = part(this.chest, s * 0.178, 0.04, 0, b => {
        limb(b, [[0.03, 0.02], [0, 0.036], [-0.08, 0.031], [-0.2, 0.0245], [-0.33, 0.021], [-0.37, 0.027], [-0.395, 0.022]], 0.3);
        // kort trasig ärm döljer axelleden
        const g = new THREE.CylinderGeometry(1, 1, 1, 22, 7, true, Math.PI), p = g.attributes.position, c = new Float32Array(p.count * 3), r = rng(31 + s);
        const hem = Array.from({ length: 23 }, () => r()); hem[22] = hem[0];
        for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i), th = Math.atan2(p.getX(i), p.getZ(i)), w = t < 0.3 ? 0.006 + 0.05 * Math.sqrt(t / 0.3) : 0.054 + t * 0.012 + Math.sin(th * 5 + s) * 0.006 * t; p.setXYZ(i, Math.sin(th) * w - s * 0.004, 0.092 - t * (0.225 + (t > 0.95 ? hem[i % 23] * 0.05 : 0)), Math.cos(th) * w * 0.95); const k = 0.5 - t * 0.2 - (t > 0.8 ? 0.12 : 0); c[i * 3] = k; c[i * 3 + 1] = k * 0.97; c[i * 3 + 2] = k * 0.88; }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); b.add('cloth', g);
      });
      const lo = part(up, 0, -0.37, 0, b => {
        limb(b, [[0.03, 0.018], [0, 0.0265], [-0.05, 0.025], [-0.14, 0.0255], [-0.28, 0.0175], [-0.36, 0.0155], [-0.39, 0.019], [-0.42, 0.016]], 0.45); b.ball('flat', 0, -0.435, 0, 0.034, 0x6a6054, 0.5, 1.3, 0.98, 12);
        for (let i = 0; i < 5; i++) { const z = -0.03 + i * 0.0155, th = i === 4, L = th ? 0.055 : [0.07, 0.085, 0.09, 0.08][i], a = [0, th ? -0.42 : -0.46, th ? 0.03 : z], c = [s * -0.012, a[1] - L, a[2] + (th ? 0.035 : (i - 1.5) * 0.01)], d = [s * -0.04, c[1] - L * 0.95, c[2] + (th ? 0.01 : (i - 1.5) * 0.004)]; b.tube('flat', a, c, 0.0085, 0x5c5248, 7, 0.0068); b.ball('flat', ...c, 0.0082, dk, 1, 1, 1, 7); b.tube('flat', c, d, 0.0068, 0x3a3028, 7, 0.0045); b.tube('flat', d, [d[0] - s * 0.012, d[1] - 0.026, d[2]], 0.0045, 0x120e0c, 6, 0.0008); }
      });
      return { s, up, lo };
    });
    this.neck = part(this.chest, 0, 0.06, 0, b => { b.tube('flat', [0, -0.03, 0], [0, 0.135, -0.02], 0.041, sk, 14, 0.032); for (const s of [-1, 1]) b.tube('flat', [s * 0.03, -0.02, 0.026], [s * 0.021, 0.1, 0.004], 0.0065, 0xa8a498, 6); });
    this.head = part(this.neck, 0, 0.235, 0.022);
    const mk = o => { const m = new THREE.Mesh(headGeometry(o), this.skin); m.castShadow = true; m.frustumCulled = false; this.head.add(m); return m; };
    this.shut = mk(0.16); this.open = mk(1); this.open.visible = false;
    // små blänk långt in i ögonhålorna
    const eg = new THREE.SphereGeometry(0.0042, 8, 6); this.eyeMat = new THREE.MeshBasicMaterial({ color: 0x9a968a });
    for (const s of [-1, 1]) { const e = new THREE.Mesh(eg, this.eyeMat); e.position.set(s * 0.0292, 0.0135, 0.0655); this.head.add(e); }
    const tb = new Batch(), tooth = (x, y, z, w, h, up) => tb.add('wood', new THREE.CylinderGeometry(up ? w * 0.5 : w * 0.34, up ? w * 0.34 : w * 0.5, h, 6), [0.3, 0.24, 0.13], new THREE.Matrix4().makeRotationZ(x * 6 * (up ? 1 : -1)).setPosition(x, y, z));
    for (let i = -4; i <= 4; i++) { const q = i * i, j = Math.sin(i * 7.3) * 0.0016; tooth(i * 0.0046, -0.0655 - q * 0.00085 + j, 0.0705 - q * 0.0011, 0.0062, 0.0145 + j * 2, true); if (Math.abs(i) < 4) tooth(i * 0.0046, -0.1515 + q * 0.0011 + j, 0.05 - q * 0.0009, 0.0056, 0.0125, false); }
    this.teeth = new THREE.Group(); for (const m of [...tb.meshes(M).children]) { m.frustumCulled = false; this.teeth.add(m); } this.head.add(this.teeth); this.teeth.visible = false;
    this.head.add(this._hair());
    this.pose('idle'); this.yaw = 0;
  }

  _hair() {
    const r = rng(77), P = [], I = [], N = []; let n = 0;
    const strand = (th, w, len, front) => {
      const q = [], up = r() * 0.5 + 0.35, bend = (r() - 0.5) * 0.05;
      for (let i = 0; i <= 9; i++) {
        const t = i / 9; let R, y;
        if (t < 0.34) { const a = up + (Math.PI * 0.5 - up) * (t / 0.34); R = Math.sin(a) * 0.092; y = Math.cos(a) * 0.137 + 0.004; } else { const u = (t - 0.34) / 0.66; R = 0.092 + Math.sin(u * 3) * 0.014 + u * 0.012; y = 0.004 - u * len; }
        q.push([Math.sin(th + bend * t * 6) * R * 0.93, y, Math.cos(th + bend * t * 6) * R * 1.12 - 0.004 + (front ? 0.008 : 0)]);
      }
      const tx = Math.cos(th), tz = -Math.sin(th);
      q.forEach(([x, y, z], i) => { const ww = w * (i > 6 ? (10 - i) / 4 : 1) * 0.5, j = (r() - 0.5) * 0.006; P.push(x - tx * ww + j, y, z - tz * ww, x + tx * ww, y, z + tz * ww + j); const nx = Math.sin(th), nz = Math.cos(th); N.push(nx - tx * 0.5, 0.35, nz - tz * 0.5, nx + tx * 0.5, 0.35, nz + tz * 0.5); if (i) { const b = n + i * 2; I.push(b - 2, b - 1, b, b, b - 1, b + 1); } }); n += q.length * 2;
    };
    for (let i = 0; i < 190; i++) { const th = 0.86 + r() * (Math.PI * 2 - 1.72); strand(th, 0.016 + r() * 0.016, 0.3 + r() * 0.26, false); }
    for (const [th, l] of [[0.8, 0.36], [0.72, 0.28], [0.86, 0.4], [0.62, 0.2], [-0.84, 0.42], [-0.76, 0.36], [-0.68, 0.4], [-0.6, 0.33], [-0.5, 0.38], [-0.4, 0.26]]) strand(th, 0.0105, l, true);
    for (const [th, l] of [[-0.3, 0.3], [-0.12, 0.2], [0.14, 0.25], [0.4, 0.17]]) strand(th, 0.0042, l, true);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.normalizeNormals();
    const m = new THREE.Mesh(g, this.hairMat); m.castShadow = true; m.frustumCulled = false;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.0985, 24, 16, 0, Math.PI * 2, 0, 1.2), this.hairMat); cap.scale.set(0.87, 1.29, 1.07); cap.rotation.x = -0.24; cap.position.set(0, 0.002, -0.002); cap.frustumCulled = false;
    const grp = new THREE.Group(); grp.add(m, cap); return grp;
  }

  // Posernas vinklar: ryggrad x,z · nacke x,y,z · armar [axel x, axel z, armbåge x] · ben [vänster, höger]
  pose(name) {
    const j = () => (Math.random() - 0.5) * 0.16;
    const P = {
      idle: { sp: [0.1, 0], n: [0.34, 0, 0.12], a: [[0.02, 0.09, -0.12], [0.05, 0.08, -0.16]], l: [0, 0.02] },
      tilt: { sp: [0.05, 0.07], n: [0.08, 0.1, 0.78], a: [[0.05, 0.1, -0.1], [-0.05, 0.12, -0.35]], l: [0.05, -0.04] },
      peek: { sp: [0.3, -0.14], n: [-0.18, -0.2, -0.5], a: [[-0.35, 0.14, -0.9], [0.1, 0.16, -0.3]], l: [-0.12, 0.1] },
      reach: { sp: [0.32, 0.05], n: [-0.24, 0, 0.3], a: [[-1.42, 0.05, -0.2], [0.18, 0.16, -0.45]], l: [-0.13, 0.12] },
      lunge: { sp: [0.46, 0], n: [-0.42, 0, -0.18], a: [[-1.75, 0.18, -0.3], [-1.6, 0.14, -0.45]], l: [-0.15, 0.15], open: true },
      cover: { sp: [0.16, 0], n: [0.3, 0, 0], a: [[-0.42, -0.2, -2.42], [-0.42, -0.2, -2.42]], l: [0.02, -0.02] },
      back: { sp: [-0.24, 0.1], n: [-0.55, 0, 0.4], a: [[0.3, 0.3, -0.12], [0.36, 0.34, -0.1]], l: [0.06, -0.1], open: true },
      grab: { sp: [0.2, 0], n: [-0.2, 0, 0.16], a: [[-1.42, 0.34, -0.42], [-1.36, 0.36, -0.5]], l: [-0.12, 0.12], open: true },
    }[name];
    this._drape(P.sp[0]); this.current = name; this.spine.rotation.set(P.sp[0] + j() * 0.4, 0, P.sp[1] + j() * 0.4); this.neck.rotation.set(P.n[0], P.n[1] + j(), P.n[2] + j());
    this.arms.forEach(({ s, up, lo }, i) => { const [x, z, e] = P.a[i]; up.rotation.set(x + j() * 0.7, 0, s * z); lo.rotation.set(e + j() * 0.5, 0, 0); }); this.legs.forEach((l, i) => l.rotation.set(P.l[i], 0, 0));
    this.open.visible = this.teeth.visible = !!P.open; this.shut.visible = !P.open;
  }
  // Linnet hänger rakt ner från höften även när ryggen lutar
  _drape(lean) {
    const g = this.gown.children[0].geometry, p = g.attributes.position; this.base ??= p.array.slice();
    for (let i = 0; i < p.count; i++) { const y = this.base[i * 3 + 1], z = this.base[i * 3 + 2], a = y < 0.12 ? -lean * 0.95 * Math.min(1, (0.12 - y) / 0.3) : 0, c = Math.cos(a), s = Math.sin(a); p.setY(i, y * c - z * s); p.setZ(i, y * s + z * c); }
    p.needsUpdate = true;
  }
  faceTo(x, z) { this.yaw = Math.atan2(x - this.root.position.x, z - this.root.position.z); this.root.rotation.y = this.yaw; }
  get pos() { return this.root.position; }
  headPos(o = V(0, 0, 0)) { this.root.updateWorldMatrix(true, true); return this.head.getWorldPosition(o); }
  show(x, z, pose = 'idle') { this.root.position.set(x, 0, z); this.root.visible = true; this.pose(pose); }
  hide() { this.root.visible = false; }
}
