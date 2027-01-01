// Sanatoriet: planlösning, väggar, möbler, dörrar, kollision och navigering.
import * as THREE from '../vendor/three.min.js';
import { rng, canvasTex } from './textures.js';
import { buildDown } from './kallare.js';

export const H = 3, T = 0.08, DZ = 38; // källaren ligger 38 m bort i samma plan, hissen flyttar dig dit
export const LIFT = { x: 24, z: 11.55, D: 9 };
const R = rng(1974);
const rr = (a, b) => a + R() * (b - a);

// Rum: x0,x1,z0,z1. Norr är -z.
export const ROOMS = {
  corridor: { r: [0, 30, 8, 10.6], wall: 'wall', floor: 'lino', name: 'KORRIDOR', snd: 'lino' },
  guard: { r: [0, 5, 3, 8], wall: 'wall', floor: 'planks', name: 'VAKTRUM', snd: 'wood', tint: [1.05, 0.98, 0.86] },
  archive: { r: [5, 11, 2, 8], wall: 'wall', floor: 'lino', name: 'JOURNALARKIV', snd: 'lino', tint: [1, 0.95, 0.85] },
  op: { r: [11, 18, 2, 8], wall: 'tile', floor: 'tile', name: 'OPERATION', snd: 'tile' },
  bath: { r: [18, 23, 2, 8], wall: 'tile', floor: 'tile', name: 'BAD', snd: 'tile', tint: [0.86, 1, 0.96] },
  chapel: { r: [23, 30, 2, 8], wall: 'wall', floor: 'planks', name: 'KAPELL', snd: 'wood', tint: [1.05, 0.88, 0.78] },
  lobby: { r: [0, 8, 10.6, 16.6], wall: 'wall', floor: 'lino', name: 'ENTRÉ', snd: 'lino' },
  ward: { r: [8, 16, 10.6, 16.6], wall: 'wall', floor: 'lino', name: 'SAL A', snd: 'lino', tint: [0.95, 0.98, 1] },
  child: { r: [16, 23, 10.6, 16.6], wall: 'wall', floor: 'planks', name: 'BARNAVDELNING', snd: 'wood', tint: [1.05, 1, 0.9] },
  lift: { r: [23.1, 24.9, 10.6, 12.5], name: 'HISS', snd: 'metal', bare: true },
  elec: { r: [23, 30, 10.6, 16.6], wall: 'ceil', floor: 'ceil', name: 'ELCENTRAL', snd: 'tile', tint: [0.72, 0.72, 0.72] },
  // ---- källaren
  kulvert: { r: [2, 30, 46, 48.6], h: 2.5, wall: 'brick', floor: 'conc', name: 'KULVERT', snd: 'wet', down: true },
  iso: { r: [2, 9, 40, 46], h: 2.6, wall: 'brick', floor: 'conc', name: 'ISOLERING', snd: 'tile', down: true, tint: [1, 0.96, 0.86] },
  terapi: { r: [9, 16, 40, 46], h: 2.6, wall: 'tile', floor: 'tile', name: 'ELTERAPI', snd: 'tile', down: true, tint: [0.9, 1, 0.92] },
  bar: { r: [16, 23, 40, 46], h: 2.6, wall: 'tile', floor: 'tile', name: 'BÅRHUS', snd: 'tile', down: true, tint: [0.8, 0.94, 1] },
  verk: { r: [2, 9, 48.6, 55], h: 2.9, wall: 'brick', floor: 'conc', name: 'RESERVVERK', snd: 'tile', down: true, tint: [0.95, 0.88, 0.8] },
  forrad: { r: [9, 16, 48.6, 55], h: 2.6, wall: 'brick', floor: 'conc', name: 'FÖRRÅD', snd: 'tile', down: true },
  tvatt: { r: [16, 23, 48.6, 55], h: 2.7, wall: 'brick', floor: 'conc', name: 'TVÄTTSTUGA', snd: 'wet', down: true, tint: [0.9, 0.98, 1] },
  lift2: { r: [23.1, 24.9, 48.6, 50.5], name: 'HISS', snd: 'metal', bare: true, down: true },
};

// Väggar med öppningar. h = längs x (c är z), v = längs z (c är x).
const door = (at, w = 1, extra = {}) => ({ at, w, y0: 0, y1: 2.12, ...extra });
const win = (at, w = 1.3, y0 = 0.95, y1 = 2.4) => ({ at, w, y0, y1, window: true });
const WALLS = [
  { d: 'h', c: 2, a: 5, b: 30, o: [win(24.6, 0.9, 1, 2.75), win(28.4, 0.9, 1, 2.75)] },
  { d: 'h', c: 3, a: 0, b: 5, o: [] },
  { d: 'h', c: 8, a: 0, b: 30, o: [door(2.5, 1, { id: 'guard', s: 1 }), door(8, 1, { id: 'archive', s: 1, start: 0.5 }), door(14.5, 1.7), door(20.5, 1, { id: 'bath', s: 1, start: 0.35 }), door(26.5, 1, { id: 'chapel', s: 1, locked: true })] },
  { d: 'h', c: 10.6, a: 0, b: 30, o: [door(4, 3.2, { y1: 2.5 }), door(12, 1, { id: 'ward', s: -1 }), door(19.5, 1, { id: 'child', s: -1 }), door(24, 1.1, { lift: true }), door(26.5, 1, { id: 'elec', s: -1 })] },
  { d: 'h', c: 16.6, a: 0, b: 30, o: [door(4, 1.7, { exit: true }), win(10.1), win(13.6), win(20.2)] },
  { d: 'v', c: 0, a: 3, b: 16.6, o: [win(9.3)] },
  { d: 'v', c: 5, a: 2, b: 8, o: [] },
  { d: 'v', c: 11, a: 2, b: 8, o: [door(5, 1.2)] },
  { d: 'v', c: 18, a: 2, b: 8, o: [] },
  { d: 'v', c: 23, a: 2, b: 8, o: [] },
  { d: 'v', c: 30, a: 2, b: 16.6, o: [win(9.3, 1.5, 0.8, 2.5)] },
  { d: 'v', c: 8, a: 10.6, b: 16.6, o: [] },
  { d: 'v', c: 16, a: 10.6, b: 16.6, o: [door(14, 1.2)] },
  { d: 'v', c: 23, a: 10.6, b: 16.6, o: [door(13.6, 1.1)] },
  // ---- källaren
  { d: 'h', c: 40, a: 2, b: 23, o: [], down: true },
  { d: 'h', c: 46, a: 2, b: 30, o: [door(5.5, 1, { id: 'iso', s: 1, start: 0.6 }), door(12.5, 1.3), door(19.5, 1, { id: 'bar', s: 1 })], down: true },
  { d: 'h', c: 48.6, a: 2, b: 30, o: [door(5.5, 1, { id: 'verk', s: -1 }), door(12.5, 1.3), door(19.5, 1, { id: 'tvatt', s: -1, start: 0.45 }), door(24, 1.1, { lift: true })], down: true },
  { d: 'h', c: 55, a: 2, b: 23, o: [], down: true },
  { d: 'v', c: 2, a: 40, b: 55, o: [], down: true },
  { d: 'v', c: 9, a: 40, b: 46, o: [door(41.4, 1.1)], down: true },
  { d: 'v', c: 16, a: 40, b: 46, o: [door(44.6, 1.1)], down: true },
  { d: 'v', c: 23, a: 40, b: 46, o: [], down: true },
  { d: 'v', c: 9, a: 48.6, b: 55, o: [door(53.6, 1.1)], down: true },
  { d: 'v', c: 16, a: 48.6, b: 55, o: [door(50.6, 1.1)], down: true },
  { d: 'v', c: 23, a: 48.6, b: 55, o: [], down: true },
  { d: 'v', c: 30, a: 46, b: 48.6, o: [], down: true },
];

const UV = { wall: 1 / 3, tile: 1 / 2.4, lino: 0.5, planks: 0.5, ceil: 1 / 3, wood: 1 / 1.1, metal: 1 / 1.4, cloth: 1 / 1.3, flat: 1, glow: 1, brick: 0.5, conc: 0.4 };
// Långsam variation över hela huset så att ytorna inte upprepar sig synligt
const grime = (x, y, z) => 0.8 + 0.2 * Math.sin(x * 1.13 + z * 0.71 + 1.7) * Math.sin(z * 1.37 - x * 0.43 + y * 0.9) + 0.09 * Math.sin(x * 3.1 + y * 2.3 + z * 2.7);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Samlar geometri per material så att hela huset blir en handfull ritanrop.
export class Batch {
  constructor() { this.g = {}; this.m = new THREE.Matrix4(); }
  add(mat, geo, col = 0xffffff, local) {
    if (local) geo.applyMatrix4(local);
    geo.applyMatrix4(this.m);
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) geo.deleteAttribute(k);
    if (!geo.attributes.color) {
      const c = Array.isArray(col) ? { r: col[0], g: col[1], b: col[2] } : mat === 'flat' || mat === 'glow' ? new THREE.Color(col) : new THREE.Color().setHex(col, THREE.LinearSRGBColorSpace), n = geo.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    geo.clearGroups();
    (this.g[mat] ??= []).push(geo);
    return geo;
  }
  box(mat, x, y, z, w, h, d, col, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, s = UV[mat], ou = R(), ov = R();
    const dim = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = f * 4; i < f * 4 + 4; i++) {
      let u = uv.getX(i) * dim[f][0] * s, v = uv.getY(i) * dim[f][1] * s;
      if (mat === 'wood' && dim[f][0] > dim[f][1]) [u, v] = [v, u];
      uv.setXY(i, u + ou, v + ov);
    }
    return this.add(mat, g, col, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
  }
  tube(mat, a, b, r, col, seg = 6, r2 = r) {
    const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), l = p.distanceTo(q), g = new THREE.CylinderGeometry(r2, r, l, seg, 1);
    const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()));
    return this.add(mat, g, col, m.setPosition(p.add(q).multiplyScalar(0.5)));
  }
  path(mat, pts, r, col, seg = 6) { for (let i = 1; i < pts.length; i++) this.tube(mat, pts[i - 1], pts[i], r, col, seg); }
  ball(mat, x, y, z, r, col, sx = 1, sy = 1, sz = 1, seg = 10) { return this.add(mat, new THREE.SphereGeometry(r, seg, Math.max(6, seg * 0.7 | 0)), col, new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z)); }
  cyl(mat, x, y, z, r, h, col, seg = 14, r2 = r) { return this.add(mat, new THREE.CylinderGeometry(r2, r, h, seg), col, new THREE.Matrix4().makeTranslation(x, y, z)); }
  // rutnät med egen färg per hörn (inbakad skuggning i hörn och vinklar)
  grid(mat, o, u, v, us, vs, n, uvf, colf) {
    const P = [], NN = [], U = [], C = [], I = [], w = us.length;
    for (const b of vs) for (const a of us) {
      const p = [o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b, o[2] + u[2] * a + v[2] * b];
      P.push(...p); NN.push(...n); U.push(...uvf(p, a, b)); C.push(...colf(p, a, b));
    }
    const ax = new THREE.Vector3(...u).cross(new THREE.Vector3(...v)), flip = ax.dot(new THREE.Vector3(...n)) < 0;
    for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < w - 1; i++) {
      const a = j * w + i, b = a + 1, c = a + w, d = c + 1;
      flip ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    return this.add(mat, g);
  }
  meshes(mats, { shadow = true } = {}) {
    const out = new THREE.Group();
    for (const [k, l] of Object.entries(this.g)) {
      const m = new THREE.Mesh(THREE.mergeGeometries(l), mats[k]);
      m.name = k; m.castShadow = shadow && k !== 'glow'; m.receiveShadow = k !== 'glow'; m.matrixAutoUpdate = false; out.add(m);
    }
    return out;
  }
}

const range = (a, b, step) => { const n = Math.max(1, Math.round((b - a) / step)), o = []; for (let i = 0; i <= n; i++) o.push(a + (b - a) * i / n); return o; };

export function buildLevel(mats, scene) {
  const up = new THREE.Group(), down = new THREE.Group(); scene.add(up, down); down.visible = false;
  const bU = new Batch(), bD = new Batch(), colliders = [], tall = [], doors = [], windows = [], lamps = [], decals = [], gates = [];
  let b = bU, Z = up, blobs = []; const zone = d => { b = d ? bD : bU; Z = d ? down : up; };
  const solid = (x0, x1, z0, z1, isTall) => { const c = { x0, x1, z0, z1 }; colliders.push(c); if (isTall) tall.push(c); return c; };

  // ---- Väggar: kollision ur WALLS, synliga ytor per rum
  for (const w of WALLS) {
    let p = w.a - T;
    const seg = (a, e) => { if (e - a > 0.01) w.d === 'h' ? solid(a, e, w.c - T, w.c + T, true) : solid(w.c - T, w.c + T, a, e, true); };
    for (const o of [...w.o].filter(o => !o.window).sort((m, n) => m.at - n.at)) { seg(p, o.at - o.w / 2); p = o.at + o.w / 2; }
    seg(p, w.b + T);
  }
  for (const [key, room] of Object.entries(ROOMS)) {
    if (room.bare) continue; zone(room.down); const [x0, x1, z0, z1] = room.r, t = room.tint || [1, 1, 1], H1 = room.h ?? H;
    const sides = [['h', z0, x0, x1, 1], ['h', z1, x0, x1, -1], ['v', x0, z0, z1, 1], ['v', x1, z0, z1, -1]];
    for (const [d, c, a, e, s] of sides) {
      const ops = WALLS.filter(w => w.d === d && Math.abs(w.c - c) < 0.01).flatMap(w => w.o).filter(o => o.at > a && o.at < e).sort((m, n) => m.at - n.at);
      const o = d === 'h' ? [0, 0, c + s * T] : [c + s * T, 0, 0], u = d === 'h' ? [1, 0, 0] : [0, 0, 1], n = d === 'h' ? [0, 0, s] : [s, 0, 0];
      const uo = key.length * 0.37 + c * 0.13, k = UV[room.wall];
      const colf = (p, l, y) => { const q = Math.min(l - a, e - l), f = (0.42 + 0.58 * smooth(0, 0.55, y)) * (0.5 + 0.5 * smooth(0, 0.5, H1 - y)) * (0.55 + 0.45 * smooth(0, 0.6, q)) * grime(p[0], y, p[2]); return [f * t[0], f * t[1], f * t[2]]; };
      const uvf = (p, l, y) => [l * (room.wall === 'wall' ? 0.27 : k) + uo, y * k];
      const rows = (y0, y1) => [y0, ...[0.12, 0.35, 0.7, 1.4, 2.2, 2.6, 2.85].filter(y => y > y0 + 0.02 && y < y1 - 0.02), y1];
      const put = (l0, l1, y0, y1) => { if (l1 - l0 > 0.01 && y1 - y0 > 0.01) b.grid(room.wall, o, u, [0, 1, 0], range(l0, l1, 0.6), rows(y0, y1), n, uvf, colf); };
      let p = a + T;
      for (const q of ops) { put(p, q.at - q.w / 2, 0, H1); put(q.at - q.w / 2, q.at + q.w / 2, q.y1, H1); put(q.at - q.w / 2, q.at + q.w / 2, 0, q.y0); p = q.at + q.w / 2; }
      put(p, e - T, 0, H1);
      // golvlist
      const skirt = (l0, l1) => { if (l1 - l0 < 0.05) return; const m = (l0 + l1) / 2, len = l1 - l0; d === 'h' ? b.box('wood', m, 0.055, c + s * (T + 0.012), len, 0.11, 0.024, 0x55504a) : b.box('wood', c + s * (T + 0.012), 0.055, m, 0.024, 0.11, len, 0x55504a); };
      if (room.wall === 'wall') { p = a + T; for (const q of ops.filter(q => !q.window)) { skirt(p, q.at - q.w / 2 - 0.08); p = q.at + q.w / 2 + 0.08; } skirt(p, e - T); }
    }
    const ao = p => { const q = Math.min(p[0] - x0, x1 - p[0], p[2] - z0, z1 - p[2]), f = (0.42 + 0.58 * smooth(0, 0.7, q)) * grime(p[0], p[1], p[2]); return [f * t[0], f * t[1], f * t[2]]; };
    const xs = [x0, x0 + 0.3, ...range(x0 + 0.8, x1 - 0.8, 1.2), x1 - 0.3, x1], zs = [z0, z0 + 0.3, ...range(z0 + 0.8, z1 - 0.8, 1.2), z1 - 0.3, z1], fk = UV[room.floor]; if (key === 'elec') { xs.push(24.92); zs.push(12.52); xs.sort((a, b) => a - b); zs.sort((a, b) => a - b); }
    const fg = b.grid(room.floor, [0, 0, 0], [1, 0, 0], [0, 0, 1], xs, zs, [0, 1, 0], p => [p[0] * fk, p[2] * fk], ao);
    if (key === 'elec') { const q = fg.attributes.position, ix = [...fg.index.array], keep = []; for (let i = 0; i < ix.length; i += 3) { const t = ix.slice(i, i + 3), mx = t.reduce((m, j) => m + q.getX(j), 0) / 3, mz = t.reduce((m, j) => m + q.getZ(j), 0) / 3; if (mx > 24.92 || mz > 12.52) keep.push(...t); } fg.setIndex(keep); } // hål för hisschaktet
    b.grid(room.down ? 'brick' : 'ceil', [0, H1, 0], [1, 0, 0], [0, 0, 1], xs, zs, [0, -1, 0], p => [p[0] / 3 + 0.2, p[2] / 3], p => ao(p).map(v => v * (room.down ? 0.55 : 0.8)));
  }

  // ---- Karmar, dörrar, fönster
  for (const w of WALLS) for (const o of w.o) {
    zone(w.down); const L = (l, y, len, h, dep, col, m = 'wood') => w.d === 'h' ? b.box(m, l, y, w.c, len, h, dep, col) : b.box(m, w.c, y, l, dep, h, len, col);
    const dep = 0.22, f = 0.07, hh = o.y1 - o.y0, frameCol = w.down || o.lift ? 0x4c5450 : 0x6a675c;
    L(o.at - o.w / 2 - f / 2 + 0.02, o.y0 + hh / 2, f, hh, dep, frameCol); L(o.at + o.w / 2 + f / 2 - 0.02, o.y0 + hh / 2, f, hh, dep, frameCol); L(o.at, o.y1 + f / 2 - 0.02, o.w + f * 2 - 0.04, f, dep, frameCol);
    if (o.window) {
      L(o.at, o.y0, o.w + 0.16, 0.05, 0.34, 0x8a877c);
      for (const q of [-1 / 6, 1 / 6]) L(o.at + o.w * q, o.y0 + hh / 2, 0.035, hh, 0.05, frameCol);
      L(o.at, o.y0 + hh * 0.62, o.w, 0.035, 0.05, frameCol);
      windows.push({ ...o, d: w.d, c: w.c, inward: w.d === 'h' ? (w.c < 9 ? 1 : -1) : (w.c < 9 ? 1 : -1) });
    } else if (o.id) {
      const g = new THREE.Group(), db = new Batch(), W = o.w - 0.04, col = o.id === 'chapel' ? 0x7a5a48 : w.down ? 0x6c7a78 : 0x9aa090;
      db.box('wood', W / 2, 1.045, 0, W, 2.07, 0.045, col);
      for (const [cy, ch] of [[0.5, 0.75], [1.5, 0.85]]) for (const s of [-1, 1]) {
        for (const [px, py, pw, ph] of [[W / 2, cy + ch / 2, W * 0.7, 0.03], [W / 2, cy - ch / 2, W * 0.7, 0.03], [W * 0.15, cy, 0.03, ch], [W * 0.85, cy, 0.03, ch]]) db.box('wood', px, py, s * 0.026, pw, ph, 0.016, 0x7c8074);
      }
      db.box('wood', W / 2, 0.16, 0.024, W * 0.9, 0.2, 0.008, 0x3a3a38); db.box('wood', W / 2, 0.16, -0.024, W * 0.9, 0.2, 0.008, 0x3a3a38);
      const hb = new Batch();
      for (const s of [-1, 1]) { hb.box('metal', W - 0.09, 1.02, s * 0.027, 0.05, 0.2, 0.012, 0xb8a070); hb.tube('metal', [W - 0.09, 1.05, s * 0.03], [W - 0.09, 1.05, s * 0.075], 0.011, 0xb8a070); hb.tube('metal', [W - 0.09, 1.05, s * 0.07], [W - 0.22, 1.045, s * 0.07], 0.012, 0xb8a070, 8); }
      const m1 = db.meshes(mats), m2 = hb.meshes(mats, { shadow: false });
      for (const m of [...m1.children, ...m2.children]) { m.matrixAutoUpdate = true; g.add(m); }
      g.position.set(o.at - o.w / 2 + 0.02, 0, w.c); Z.add(g);
      const D = { id: o.id, g, s: o.s, locked: !!o.locked, startLocked: !!o.locked, angle: o.start || 0, start: o.start || 0, target: o.start || 0, vel: 0, w: W, hx: o.at - o.w / 2, hz: w.c, box: { x0: o.at - o.w / 2, x1: o.at + o.w / 2, z0: w.c - 0.06, z1: w.c + 0.06 }, max: 1.75, held: false, down: !!w.down };
      doors.push(D);
    }
  }
  zone(false);
  // Brandport mitt i korridoren bryter siktlinjen
  for (const [z, l] of [[8.32, 0.64], [10.28, 0.64]]) { b.box('metal', 16, 1.5, z, 0.14, 3, l, 0x8a8f84); solid(15.93, 16.07, z - l / 2, z + l / 2, true); }
  b.box('metal', 16, 2.66, 9.3, 0.14, 0.68, 1.4, 0x8a8f84);

  // ---- Möbelhjälp: place() flyttar origo, kollision roteras i kvartsvarv
  const place = (x, z, ry, w, d, fn, { tall: tl = false, solidOn = true, blob = true, y = 0 } = {}) => {
    b.m.makeRotationY(ry).setPosition(x, y, z); fn(b); b.m.identity();
    const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), W = w * c + d * s, D = w * s + d * c;
    if (solidOn) solid(x - W / 2, x + W / 2, z - D / 2, z + D / 2, tl);
    if (blob) blobs.push([x, z, w + 0.35, d + 0.35, ry]);
  };
  const P2 = Math.PI / 2;
  const table = (w, d, h, col = 0xc8b8a0) => q => {
    q.box('wood', 0, h - 0.02, 0, w, 0.04, d, col); q.box('wood', 0, h - 0.09, 0, w - 0.1, 0.1, d - 0.1, 0x8a7a68);
    for (const x of [-1, 1]) for (const z of [-1, 1]) q.box('wood', x * (w / 2 - 0.07), (h - 0.04) / 2, z * (d / 2 - 0.07), 0.055, h - 0.04, 0.055, 0x9a8a78);
  };
  const chair = (col = 0xb0a08a) => q => {
    q.box('wood', 0, 0.45, 0, 0.42, 0.035, 0.42, col);
    for (const x of [-1, 1]) { q.box('wood', x * 0.18, 0.225, 0.18, 0.035, 0.45, 0.035, col); q.box('wood', x * 0.18, 0.46, -0.19, 0.035, 0.92, 0.035, col); }
    for (const y of [0.62, 0.74, 0.86]) q.box('wood', 0, y, -0.19, 0.34, 0.06, 0.02, col);
  };
  const bed = (pillow = true, mat = 0xd8d2c0) => q => {
    const c = 0xb8bab0;
    for (const z of [-0.98, 0.98]) {
      const h = z < 0 ? 1.02 : 0.8;
      for (const x of [-0.43, 0.43]) q.tube('metal', [x, 0, z], [x, h, z], 0.02, c);
      q.tube('metal', [-0.43, h, z], [0.43, h, z], 0.02, c); q.tube('metal', [-0.43, 0.42, z], [0.43, 0.42, z], 0.016, c);
      for (let i = -3; i <= 3; i++) q.tube('metal', [i * 0.105, 0.42, z], [i * 0.105, h, z], 0.008, c, 5);
    }
    for (const x of [-0.43, 0.43]) q.box('metal', x, 0.4, 0, 0.035, 0.05, 1.96, c);
    q.box('cloth', 0, 0.5, 0, 0.84, 0.16, 1.9, mat);
    if (pillow) { q.ball('cloth', 0, 0.62, -0.7, 0.26, 0xe0dccc, 1.15, 0.34, 0.72, 12); }
    q.box('cloth', 0.02, 0.585, 0.5, 0.88, 0.03, 0.8, 0x9aa09a, 0.02, 0.05, 0.01); q.box('cloth', 0.45, 0.4, 0.55, 0.02, 0.38, 0.66, 0x9aa09a, 0, 0.04, 0.05);
  };
  const curtain = (len, h = 1.95) => q => { // vågigt draperi längs z
    const us = range(-len / 2, len / 2, 0.07), W = z => Math.sin(z * 26) * 0.035 + Math.sin(z * 11 + 1) * 0.03;
    for (const s of [1, -1]) {
      q.grid('cloth', [0, 0, 0], [0, 0, 1], [0, 1, 0], us, [0.2, 0.9, 1.6, h], [s, 0, 0], (p, a, y) => [a * 0.9, y * 0.7], (p, a, y) => { const f = 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(a * 26 + (s > 0 ? 0 : Math.PI))); return [f * 0.72, f * 0.8, f * 0.74]; });
    }
    q.tube('metal', [0, h + 0.03, -len / 2 - 0.05], [0, h + 0.03, len / 2 + 0.05], 0.012, 0xa0a0a0);
    for (const z of [-len / 2, len / 2]) q.tube('metal', [0, h + 0.03, z], [0, H, z], 0.008, 0xa0a0a0, 5);
    const l = q.g.cloth, inv = q.m.clone().invert();
    for (const g of l.slice(-2)) { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(inv); v.x += W(v.z) * (1.15 - v.y / h * 0.4); v.applyMatrix4(q.m); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); }
  };
  const radiator = q => { for (let i = -5; i <= 5; i++) q.box('metal', i * 0.085, 0.42, 0, 0.06, 0.56, 0.09, 0xc8c8b8); q.tube('metal', [-0.5, 0.2, 0], [0.5, 0.2, 0], 0.02, 0xa0a090); };
  const cabinet = (w, h, d, n, col = 0x9aa298) => q => {
    q.box('metal', 0, h / 2, 0, w, h, d, col);
    for (let i = 0; i < n; i++) { const x = -w / 2 + w * (i + 0.5) / n; q.box('metal', x, h / 2, d / 2 + 0.006, w / n - 0.03, h - 0.08, 0.014, 0xaab0a4); q.box('flat', x + w / n * 0.32, h * 0.52, d / 2 + 0.025, 0.02, 0.12, 0.02, 0x3a3830); for (let j = 0; j < 4; j++) q.box('flat', x, h - 0.2 - j * 0.045, d / 2 + 0.014, w / n * 0.5, 0.012, 0.006, 0x151512); }
  };
  const folder = [0x6a4a34, 0x7a6a4a, 0x4a5648, 0x5a3a34, 0x8a7c60, 0x3c4450];

  const solo = (x, y, z, ry, fn) => { const q = new Batch(), g = new THREE.Group(); fn(q); for (const m of [...q.meshes(mats).children]) { m.matrixAutoUpdate = true; g.add(m); } g.position.set(x, y, z); g.rotation.y = ry; Z.add(g); return g; };
  // ---- VAKTRUM
  place(2.5, 3.55, 0, 1.7, 0.75, q => {
    table(1.7, 0.75, 0.76)(q); q.box('wood', 0.58, 0.45, 0, 0.42, 0.56, 0.66, 0xa89880); for (let i = 0; i < 3; i++) q.box('flat', 0.58, 0.26 + i * 0.18, 0.345, 0.12, 0.018, 0.02, 0x8a7a50);
    q.box('flat', -0.02, 0.765, 0.02, 0.7, 0.006, 0.46, 0x2c3a30); // skrivunderlägg
    q.cyl('flat', 0.33, 0.81, -0.22, 0.04, 0.09, 0xb8b4a4, 12); q.cyl('flat', 0.33, 0.853, -0.22, 0.034, 0.005, 0x20140c, 12);
    for (let i = 0; i < 4; i++) q.box('flat', 0.68, 0.78 + i * 0.032, -0.14, 0.24, 0.03, 0.32, folder[i], 0, rr(-0.15, 0.15), 0);
  });
  place(3.75, 4.6, 0.7, 0.45, 0.45, chair()); place(0.62, 4.25, 0, 0.95, 2.05, bed(true, 0xb8a888));
  place(4.68, 5.4, -P2, 1.2, 0.45, cabinet(1.2, 1.9, 0.45, 3), { tall: true }); place(4.75, 7.1, -P2, 1, 0.16, radiator);
  // ---- JOURNALARKIV
  const shelf = len => q => {
    for (const z of [-len / 2, 0, len / 2]) for (const x of [-0.18, 0.18]) q.box('metal', x, 1.05, z, 0.035, 2.1, 0.035, 0x7a8078);
    for (let s = 0; s < 5; s++) {
      const y = 0.12 + s * 0.46; q.box('metal', 0, y, 0, 0.4, 0.025, len, 0x8a9088);
      if (s < 4) for (let z = -len / 2 + 0.05; z < len / 2 - 0.12;) {
        if (R() < 0.13) { z += rr(0.1, 0.4); continue; }
        if (R() < 0.12) { const w = 0.32; if (z + w < len / 2) q.box('wood', 0, y + 0.13, z + w / 2, 0.32, 0.23, w - 0.03, 0xc0a880, 0, rr(-0.1, 0.1), 0); z += w; continue; }
        const w = rr(0.03, 0.075), h = rr(0.27, 0.36); q.box('flat', rr(-0.02, 0.02), y + 0.015 + h / 2, z + w / 2, 0.3, h, w - 0.004, folder[R() * 6 | 0], R() < 0.12 ? 0.18 : 0, 0, 0); z += w;
      }
    }
  };
  place(6.35, 4.3, 0, 0.42, 3.2, shelf(3.2), { tall: true }); place(8, 4, 0, 0.42, 3, shelf(3), { tall: true }); place(9.65, 3.4, 0, 0.42, 1.9, shelf(1.9), { tall: true });
  place(5.55, 7.3, 0, 0.75, 0.9, table(0.75, 0.9, 0.74)); place(10.4, 7.35, 0, 0.9, 0.6, cabinet(0.9, 1.15, 0.6, 2));
  for (let i = 0; i < 26; i++) b.box('flat', rr(5.4, 10.7), 0.004 + i * 0.0004, rr(2.4, 7.5), 0.21, 0.002, 0.297, [0.42, 0.39, 0.3], 0, rr(0, 6.3), 0);
  // ---- OPERATION
  place(14.5, 4.6, P2, 0.75, 2, q => {
    q.cyl('metal', 0, 0.4, 0, 0.13, 0.8, 0xb0b4b0, 16); q.cyl('metal', 0, 0.03, 0, 0.36, 0.06, 0x90948e, 20);
    q.box('metal', 0, 0.84, 0, 0.6, 0.06, 1.9, 0xc0c4c0); q.box('cloth', 0, 0.9, 0.25, 0.56, 0.07, 1.36, 0x8a5a48); q.box('cloth', 0, 0.94, -0.7, 0.4, 0.08, 0.36, 0x7a4a3c, 0.15, 0, 0);
    for (const z of [-0.2, 0.45]) q.box('flat', 0, 0.945, z, 0.6, 0.01, 0.06, 0x2a1a10); for (const x of [-1, 1]) q.box('flat', x * 0.36, 0.75, -0.2, 0.02, 0.36, 0.05, 0x2a1a10, 0, 0, x * 0.12);
  });
  b.tube('metal', [14.5, 3, 4.6], [14.5, 2.45, 4.6], 0.035, 0xa0a49e, 8); b.path('metal', [[14.5, 2.45, 4.6], [14.95, 2.35, 4.6], [14.95, 2.12, 4.6]], 0.025, 0xa0a49e, 8);
  b.cyl('metal', 14.95, 2.08, 4.6, 0.42, 0.12, 0xb8bcb6, 24, 0.2); for (let i = 0; i < 6; i++) b.cyl('flat', 14.95 + Math.cos(i * 1.047) * 0.24, 2.015, 4.6 + Math.sin(i * 1.047) * 0.24, 0.085, 0.02, 0x8a9490, 14);
  place(15.95, 4.1, 0.2, 0.6, 0.42, q => { q.box('metal', 0, 0.86, 0, 0.6, 0.02, 0.42, 0xd0d4d0); for (const x of [-1, 1]) for (const z of [-1, 1]) q.tube('metal', [x * 0.27, 0.05, z * 0.18], [x * 0.27, 0.86, z * 0.18], 0.012, 0xb0b4b0); q.box('metal', 0, 0.3, 0, 0.56, 0.015, 0.38, 0xb0b4b0); for (let i = 0; i < 7; i++) q.box('metal', -0.22 + i * 0.05, 0.876, 0.06, 0.009, 0.006, rr(0.12, 0.2), 0xe0e4e0, 0, rr(-0.2, 0.2), 0); });
  place(12.6, 2.36, 0, 1.6, 0.42, cabinet(1.6, 1.75, 0.42, 3, 0xc0c4bc), { tall: true }); place(17.62, 5.2, -P2, 0.9, 0.5, q => { q.box('metal', 0, 0.82, 0, 0.9, 0.18, 0.5, 0xd8dcd4); q.box('flat', 0, 0.905, 0.02, 0.74, 0.012, 0.36, 0x30342e); q.path('metal', [[0, 0.9, -0.2], [0, 1.15, -0.2], [0, 1.15, -0.03]], 0.014, 0xc0c0b8); q.tube('metal', [0, 0, -0.1], [0, 0.75, -0.1], 0.035, 0x9a9a92); });
  for (const [x, z] of [[12.1, 7.3], [12.45, 7.45]]) place(x, z, 0, 0.26, 0.26, q => { q.cyl('metal', 0, 0.6, 0, 0.11, 1.2, z > 7.4 ? 0x607a6a : 0x8a5a4a, 14); q.ball('metal', 0, 1.2, 0, 0.11, 0x9a9a8a); q.cyl('flat', 0, 1.36, 0, 0.03, 0.1, 0x807040, 8); });
  // ---- BAD
  const tub = water => q => {
    const pr = [[0.22, 0.14], [0.34, 0.2], [0.41, 0.42], [0.44, 0.6], [0.47, 0.62], [0.46, 0.64], [0.4, 0.62], [0.36, 0.4], [0.28, 0.22], [0.001, 0.2]].map(p => new THREE.Vector2(...p));
    q.add('metal', new THREE.LatheGeometry(pr, 24), 0xe8e8dc, new THREE.Matrix4().makeScale(0.82, 1, 1.75));
    for (const x of [-1, 1]) for (const z of [-1, 1]) q.ball('flat', x * 0.2, 0.08, z * 0.5, 0.07, 0x4a4030, 0.8, 1.2, 0.8, 8);
    q.path('metal', [[0.1, 0.62, -0.82], [0.1, 0.9, -0.82], [0.1, 0.9, -0.62]], 0.018, 0xb0a070); q.path('metal', [[-0.1, 0.62, -0.82], [-0.1, 0.86, -0.82], [-0.1, 0.86, -0.7]], 0.014, 0xb0a070);
    if (water) q.add('flat', new THREE.CircleGeometry(0.4, 24).rotateX(-P2), 0x050403, new THREE.Matrix4().makeScale(0.82, 1, 1.75).setPosition(0, 0.52, 0));
  };
  place(18.85, 3.05, 0, 0.78, 1.65, tub(false)); place(20.5, 3.05, 0, 0.78, 1.65, tub(false)); place(22.15, 3.05, 0, 0.78, 1.65, tub(true));
  place(19.68, 3.05, 0, 0.12, 1.8, curtain(1.8), { tall: true, blob: false }); place(21.32, 3.05, 0, 0.12, 1.8, curtain(1.8), { tall: true, blob: false });
  for (const z of [5.3, 6.4]) {
    place(18.3, z, P2, 0.55, 0.42, q => { q.ball('metal', 0, 0.82, 0, 0.28, 0xe0e0d6, 1, 0.42, 0.78, 14); q.box('metal', 0, 0.4, -0.06, 0.14, 0.7, 0.14, 0xd0d0c6); q.path('metal', [[0, 0.88, -0.18], [0, 1.02, -0.18], [0, 1.02, -0.05]], 0.012, 0xb0a880); });
    b.box('flat', 18.1, 1.55, z, 0.02, 0.62, 0.46, 0x1c2422); b.box('wood', 18.095, 1.55, z, 0.02, 0.7, 0.54, 0x7a746a);
  }
  // ---- KAPELL
  place(26.5, 2.75, 0, 1.8, 0.7, q => { q.box('wood', 0, 0.46, 0, 1.7, 0.92, 0.6, 0xa08468); q.box('cloth', 0, 0.935, 0, 1.84, 0.02, 0.72, 0xd8d0bc); q.box('cloth', 0, 0.76, 0.355, 0.7, 0.36, 0.012, 0x8a3428); q.box('flat', 0, 0.75, 0.364, 0.04, 0.22, 0.006, 0xa88a40); q.box('flat', 0, 0.79, 0.364, 0.14, 0.04, 0.006, 0xa88a40); });
  b.box('wood', 26.5, 2.02, 2.13, 0.11, 1.3, 0.07, 0x5a3c28); b.box('wood', 26.5, 2.32, 2.13, 0.72, 0.11, 0.07, 0x5a3c28);
  const pew = q => { q.box('wood', 0, 0.44, 0.02, 2.1, 0.045, 0.4, 0xa07c58); q.box('wood', 0, 0.76, 0.24, 2.1, 0.5, 0.035, 0xa07c58, 0.12, 0, 0); for (const x of [-1.03, 1.03]) q.box('wood', x, 0.46, 0.04, 0.05, 0.92, 0.5, 0x8a6a4a); };
  for (const z of [4.35, 5.3, 6.25]) for (const x of [24.55, 28.45]) place(x, z, 0, 2.15, 0.52, pew);
  // ---- KORRIDOR
  place(10.3, 8.5, 0, 1.95, 0.66, q => {
    q.box('metal', 0, 0.76, 0, 1.9, 0.04, 0.6, 0xb0b4ac); q.box('cloth', 0, 0.82, 0, 1.84, 0.09, 0.56, 0xb8b0a0); q.box('cloth', 0.3, 0.62, 0.31, 0.8, 0.44, 0.015, 0xa09a88, 0.06, 0, 0.03);
    for (const x of [-0.75, 0.75]) for (const z of [-0.24, 0.24]) { q.tube('metal', [x, 0.12, z], [x * 0.6, 0.74, z], 0.016, 0xa0a49c); q.cyl('flat', x, 0.07, z, 0.07, 0.03, 0x1a1a18, 12); }
    for (const x of [-0.3, -0.05]) q.box('flat', x, 0.872, 0, 0.05, 0.008, 0.62, 0x2a1c12);
  });
  place(17.75, 10.1, 0.5, 0.62, 0.8, q => { // rullstol
    for (const x of [-0.3, 0.3]) { q.add('metal', new THREE.TorusGeometry(0.29, 0.016, 6, 26), 0x9a9c96, new THREE.Matrix4().makeRotationY(P2).setPosition(x, 0.3, -0.08)); for (let i = 0; i < 6; i++) q.tube('metal', [x, 0.3, -0.08], [x, 0.3 + Math.sin(i * 1.047) * 0.28, -0.08 + Math.cos(i * 1.047) * 0.28], 0.004, 0x9a9c96, 4); q.tube('metal', [x * 0.85, 0.5, -0.2], [x * 0.85, 1, -0.28], 0.014, 0x9a9c96); q.tube('metal', [x * 0.85, 1, -0.28], [x * 0.85, 1.02, -0.4], 0.016, 0x201c18); q.tube('metal', [x * 0.85, 0.5, 0.2], [x * 0.7, 0.1, 0.42], 0.013, 0x9a9c96); q.box('wood', x * 0.92, 0.72, 0, 0.05, 0.025, 0.36, 0x5a4030); q.box('metal', x * 0.5, 0.12, 0.44, 0.15, 0.015, 0.18, 0x9a9c96); }
    q.box('cloth', 0, 0.5, 0, 0.5, 0.03, 0.42, 0x4a4238); q.box('cloth', 0, 0.76, -0.23, 0.5, 0.46, 0.025, 0x4a4238, -0.12, 0, 0);
  });
  place(21.5, 10.3, 0, 1.6, 0.42, q => { for (let i = 0; i < 4; i++) q.box('wood', 0, 0.44, -0.15 + i * 0.1, 1.6, 0.03, 0.08, 0xa08868); for (const x of [-0.65, 0.65]) q.box('metal', x, 0.22, 0, 0.04, 0.44, 0.36, 0x606460); });
  place(23.4, 8.75, 0, 0.6, 0.6, q => { const m = q.m.clone(); q.m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-1.45, 0.5, 0)).setPosition(0, 0.2, 0.2)); chair(0x9a8a74)(q); q.m.copy(m); });
  place(6.1, 10.42, Math.PI, 1, 0.16, radiator, { blob: false }); place(28.6, 8.18, 0, 1, 0.16, radiator, { blob: false });
  for (const [z, y, r] of [[8.28, 2.82, 0.05], [8.42, 2.88, 0.03]]) for (const [x0, x1] of [[0.1, 15.9], [16.1, 29.9]]) { b.tube('metal', [x0, y, z], [x1, y, z], r, 0x8a8478, 8); for (let x = x0 + 1; x < x1; x += 2.4) b.box('metal', x, y + 0.03, z, 0.05, 0.16, r * 2.6, 0x6a665c); }
  for (let i = 0; i < 40; i++) { const s = rr(0.02, 0.075); b.box('ceil', rr(0.4, 29.6), s * 0.3, R() < 0.5 ? rr(8.15, 8.7) : rr(9.9, 10.45), s, s * 0.6, s * rr(0.6, 1.4), 0xb0a898, rr(0, 1), rr(0, 3), rr(0, 1)); }
  for (let i = 0; i < 12; i++) b.box('flat', rr(1, 29), 0.005 + i * 0.0004, rr(8.4, 10.2), 0.21, 0.002, 0.297, [0.4, 0.37, 0.28], 0, rr(0, 6.3), 0);
  // ---- ENTRÉ
  place(6.7, 13.6, 0, 0.75, 3, q => { q.box('wood', 0, 0.52, 0, 0.6, 1.04, 2.9, 0x9a7a5a); q.box('wood', -0.02, 1.06, 0, 0.75, 0.05, 3, 0xb0906c); for (let i = -4; i <= 4; i++) q.box('wood', -0.305, 0.52, i * 0.32, 0.015, 0.94, 0.03, 0x6a5038); });
  for (const z of [12.3, 12.95, 13.6]) place(0.5, z, P2, 0.5, 0.5, chair(0x9a8468)); place(0.6, 15.9, 0, 0.5, 0.5, q => { q.cyl('wood', 0, 0.2, 0, 0.17, 0.4, 0x8a5a44, 14, 0.23); for (let i = 0; i < 9; i++) q.path('flat', [[0, 0.35, 0], [Math.cos(i * 0.7) * 0.12, rr(0.8, 1.1), Math.sin(i * 0.7) * 0.12], [Math.cos(i * 0.7) * rr(0.25, 0.4), rr(0.7, 1.2), Math.sin(i * 0.7) * rr(0.25, 0.4)]], 0.007, 0x2c2418, 4); });
  // ytterdörrar
  for (const s of [-1, 1]) { b.box('wood', 4 + s * 0.425, 1.045, 16.6, 0.83, 2.07, 0.06, 0x5c6a5c); b.box('flat', 4 + s * 0.425, 1.5, 16.565, 0.42, 0.7, 0.012, 0x0c1214); for (const [w, h, dx, dy] of [[0.48, 0.03, 0, 0.36], [0.48, 0.03, 0, -0.36], [0.03, 0.74, 0.22, 0], [0.03, 0.74, -0.22, 0], [0.02, 0.7, 0, 0]]) b.box('wood', 4 + s * 0.425 + dx, 1.5 + dy, 16.558, w, h, 0.02, 0x4a564a); b.tube('metal', [4 + s * 0.1, 0.9, 16.5], [4 + s * 0.1, 1.2, 16.5], 0.016, 0xc0a868, 8); }
  solid(3.15, 4.85, 16.5, 16.7, true);
  // ---- SAL A
  for (const x of [9.2, 11.05, 12.85, 14.75]) place(x, 15.45, Math.PI, 0.95, 2.05, bed(x !== 12.85)); for (const x of [9.2, 14.9]) place(x, 11.75, 0, 0.95, 2.05, bed());
  place(11.95, 15.3, 0, 0.12, 2, curtain(2), { tall: true, blob: false }); place(13.8, 15.3, 0, 0.12, 1.9, curtain(1.9), { tall: true, blob: false });
  for (const [x, z] of [[10.1, 16.2], [15.6, 11.2]]) place(x, z, 0, 0.42, 0.4, q => { q.box('wood', 0, 0.32, 0, 0.42, 0.64, 0.4, 0xb8b0a0); q.box('flat', 0, 0.46, x < 12 ? -0.206 : 0.206, 0.1, 0.02, 0.015, 0x302c24); });
  place(8.7, 13.5, 0, 0.3, 0.3, q => { q.tube('metal', [0, 0.05, 0], [0, 1.9, 0], 0.014, 0xb0b4ac); for (let i = 0; i < 4; i++) q.tube('metal', [0, 0.08, 0], [Math.cos(i * P2) * 0.22, 0.03, Math.sin(i * P2) * 0.22], 0.012, 0xb0b4ac); q.tube('metal', [-0.14, 1.88, 0], [0.14, 1.88, 0], 0.01, 0xb0b4ac); q.ball('flat', 0.13, 1.68, 0, 0.07, 0x5a2018, 0.8, 1.6, 0.5); q.path('flat', [[0.13, 1.56, 0], [0.18, 1.1, 0.05], [0.12, 0.7, 0.1]], 0.004, 0x5a2018, 4); });
  const body = solo(12.85, 0.585, 15.45, Math.PI, q => {
    const n = (a, c, w) => Math.exp(-(((a - c) / w) ** 2)), hgt = (x, z) => { const e = 1 - smooth(0.24, 0.42, Math.abs(x)); return e * (0.2 * n(z, -0.76, 0.12) * n(x, 0, 0.12) + 0.19 * n(z, -0.32, 0.34) * n(x, 0, 0.24) + 0.13 * n(z, 0.3, 0.5) * (n(x, 0.09, 0.09) + n(x, -0.09, 0.09)) + 0.15 * n(z, 0.78, 0.1) * (n(x, 0.1, 0.075) + n(x, -0.1, 0.075))) + 0.012 * Math.sin(z * 21 + x * 9) * e; };
    const g = q.grid('cloth', [0, 0, 0], [1, 0, 0], [0, 0, 1], range(-0.45, 0.45, 0.03), range(-0.98, 0.98, 0.035), [0, 1, 0], p => [p[0] * 0.8, p[2] * 0.8], p => { const d = 1 - 0.7 * n(p[2], -0.76, 0.16) * n(p[0], 0.03, 0.12); return [1.05 * (0.4 + 0.6 * d), 1.05 * d, d]; });
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, hgt(x, z) + 0.012 - smooth(0.42, 0.45, Math.abs(x)) * 0.12); } g.computeVertexNormals();
  });
  // ---- BARNAVDELNING
  const crib = q => { const c = 0xd0c8b0; for (const x of [-0.32, 0.32]) for (const z of [-0.58, 0.58]) q.box('wood', x, 0.5, z, 0.045, 1, 0.045, c); for (const y of [0.42, 0.92]) { for (const x of [-0.32, 0.32]) q.box('wood', x, y, 0, 0.03, 0.04, 1.15, c); for (const z of [-0.58, 0.58]) q.box('wood', 0, y, z, 0.62, 0.04, 0.03, c); } for (const x of [-0.32, 0.32]) for (let i = -5; i <= 5; i++) q.tube('wood', [x, 0.42, i * 0.1], [x, 0.92, i * 0.1], 0.008, c, 5); for (const z of [-0.58, 0.58]) for (let i = -2; i <= 2; i++) q.tube('wood', [i * 0.11, 0.42, z], [i * 0.11, 0.92, z], 0.008, c, 5); q.box('cloth', 0, 0.48, 0, 0.6, 0.09, 1.1, 0xc8c0a8); };
  place(17, 15.85, 0, 0.7, 1.25, crib); b.box('cloth', 17, 0.55, 15.62, 0.57, 0.06, 0.84, 0xa83226); b.box('cloth', 17, 0.572, 16.0, 0.575, 0.03, 0.12, 0xe0d8c8); b.box('cloth', 17, 0.55, 16.22, 0.36, 0.07, 0.22, 0xd8d0bc); // Majs säng: röd filt, orörd place(18.3, 15.85, 0, 0.7, 1.25, crib); place(22.5, 11.4, 0, 0.7, 1.25, crib);
  const dolls = [], doll = (x, y, z, ry, dress = 0x7a3a3a) => { const g = solo(x, y, z, ry, b => { b.cyl('cloth', 0, 0.1, 0, 0.085, 0.2, dress, 10, 0.035); b.ball('flat', 0, 0.255, 0, 0.062, 0xd8c4ac, 1, 1.1, 0.95, 14); b.ball('flat', 0, 0.275, -0.014, 0.066, 0x2a1a10, 1.02, 1, 0.95, 12); for (const s of [-1, 1]) { b.ball('flat', s * 0.023, 0.26, 0.054, 0.0125, 0x040404); b.tube('flat', [s * 0.03, 0.18, 0], [s * 0.09, 0.09, 0.04], 0.012, 0xd8c4ac); b.tube('flat', [s * 0.035, 0.03, 0.04], [s * 0.045, 0.012, 0.17], 0.016, 0xd8c4ac); } b.box('flat', 0, 0.226, 0.055, 0.02, 0.004, 0.006, 0x50100c); }); g.home = ry; dolls.push(g); };
  blobs.push([19.3, 13.9, 0.6, 1.2, 0.6]); solid(18.95, 19.65, 13.5, 14.3);
  const horse = solo(19.3, 0, 13.9, 0.6, q => { // gunghäst
    const c = 0xb09878; for (const x of [-0.13, 0.13]) { const pts = []; for (let i = -6; i <= 6; i++) pts.push([x, 0.02 + i * i * 0.0052, i * 0.085]); q.path('wood', pts, 0.016, 0x8a3a30); for (const z of [-0.24, 0.24]) q.tube('wood', [x * 0.6, 0.45, z * 0.8], [x, 0.08, z * 1.2], 0.022, c); }
    q.ball('wood', 0, 0.5, 0, 0.15, c, 0.85, 0.95, 2.1, 14); q.tube('wood', [0, 0.54, 0.24], [0, 0.82, 0.4], 0.075, c, 10, 0.055); q.ball('wood', 0, 0.85, 0.46, 0.075, c, 0.8, 0.9, 1.7, 12); for (const s of [-1, 1]) { q.ball('flat', s * 0.052, 0.88, 0.45, 0.015, 0x050505); q.tube('wood', [s * 0.035, 0.92, 0.38], [s * 0.045, 0.99, 0.36], 0.018, c, 6, 0.004); } for (let i = 0; i < 6; i++) q.tube('flat', [0, 0.9 - i * 0.05, 0.36 - i * 0.03], [0, 0.88 - i * 0.055, 0.28 - i * 0.035], 0.02, 0x241a12, 5); q.box('cloth', 0, 0.64, -0.02, 0.24, 0.03, 0.22, 0x7a2a24); q.path('flat', [[0, 0.56, -0.3], [0, 0.5, -0.42], [0, 0.3, -0.46]], 0.025, 0x241a12, 6);
  });
  place(21.5, 15.6, 0, 0.9, 0.6, table(0.9, 0.6, 0.6, 0xc8a888)); place(22.35, 15.2, -0.8, 0.36, 0.36, q => { q.m.scale(new THREE.Vector3(0.75, 0.68, 0.75)); chair(0xb04a3c)(q); }); place(20.6, 15.1, 1.2, 0.36, 0.36, q => { q.m.scale(new THREE.Vector3(0.75, 0.68, 0.75)); chair(0x4a6a7a)(q); });
  doll(17, 0.525, 15.95, Math.PI, 0x7a3a3a); doll(22.32, 0.32, 15.22, -1.9, 0x3a4a5a); doll(20.63, 0.32, 15.12, 2.2, 0x8a7a5a);
  place(16.5, 11.6, P2, 1.4, 0.36, q => { q.box('wood', 0, 0.5, 0, 1.4, 1, 0.34, 0xb8a080); for (let i = 0; i < 3; i++) q.box('flat', -0.46 + i * 0.46, 0.5, 0.172, 0.4, 0.86, 0.01, 0x241a12); });
  for (let i = 0; i < 4; i++) doll(16.5, 1, 11.1 + i * 0.32, P2, [0x5a5a3a, 0x7a3a3a, 0x3a4a5a, 0x6a4a6a][i]);
  const bc = [0xa84a3c, 0x4a6a80, 0xb89a4a, 0x587a50]; for (let i = 0; i < 12; i++) b.box('wood', rr(18.4, 21.2), 0.045 + (i === 3 ? 0.09 : 0), rr(12.4, 15), 0.09, 0.09, 0.09, bc[i % 4], 0, rr(0, 3), 0);
  b.ball('flat', 18.4, 0.13, 12.2, 0.13, 0x8a3028, 1, 1, 1, 18);
  // ---- ELCENTRAL
  for (const z of [12.2, 13.5, 14.8]) place(29.45, z, -P2, 1.15, 0.7, q => { q.box('metal', 0, 1, 0, 1.12, 2, 0.7, 0x7c8a80); q.box('metal', 0, 1.25, 0.356, 0.9, 1, 0.014, 0x8a988c); for (let i = 0; i < 7; i++) q.box('flat', 0, 0.3 + i * 0.06, 0.354, 0.8, 0.02, 0.012, 0x141614); for (const x of [-0.25, 0.25]) { q.cyl('flat', x, 1.5, 0.36, 0.001, 0.001, 0x101010); q.add('flat', new THREE.CylinderGeometry(0.1, 0.1, 0.03, 20).rotateX(P2), 0xc8c4b0, new THREE.Matrix4().makeTranslation(x, 1.5, 0.37)); q.box('flat', x, 1.53, 0.388, 0.008, 0.08, 0.004, 0x301010, 0, 0, 0.7); } q.box('flat', 0, 1.02, 0.368, 0.22, 0.19, 0.006, 0xc8a020); q.box('flat', 0, 1.02, 0.373, 0.03, 0.12, 0.004, 0x101010, 0, 0, 0.3); }, { tall: true });
  place(24.15, 15.55, 0, 1.2, 1.2, q => { q.cyl('metal', 0, 1, 0, 0.55, 1.9, 0x8a6a58, 22); q.ball('metal', 0, 1.95, 0, 0.55, 0x8a6a58, 1, 0.4, 1, 20); q.tube('metal', [0, 2.1, 0], [0, 3, 0], 0.07, 0x7a6a5c, 10); q.path('metal', [[0.4, 1.7, 0.2], [0.9, 1.7, 0.2], [0.9, 2.7, 0.2], [1.4, 2.7, 0.2]], 0.045, 0x7a6a5c, 8); q.box('flat', 0.1, 0.55, -0.53, 0.34, 0.3, 0.07, 0x1c1a18); }, { tall: true });
  place(28.2, 11.05, 0, 1.4, 0.6, table(1.4, 0.6, 0.85, 0x9a8a74)); for (const y of [2.6, 2.75, 2.86]) b.tube('metal', [25.5, y, 16.35], [29.9, y, 16.35], 0.03, 0x6a6a62, 8);
  // elskåpets kropp; hål och spak läggs till i game.js
  b.box('metal', 26.5, 1.45, 16.43, 0.92, 0.95, 0.18, 0x74807a); b.box('flat', 26.5, 1.45, 16.335, 0.8, 0.82, 0.01, 0x14120f); b.box('metal', 25.72, 1.45, 16.2, 0.03, 0.95, 0.6, 0x74807a);
  for (const x of [26.2, 26.5, 26.8]) { if (x !== 26.5) b.path('flat', [[x, 1.9, 16.42], [x, 2.6, 16.36]], 0.012, 0x141414, 6); b.box('flat', x, 1.45, 16.325, 0.13, 0.32, 0.02, 0x2a2824); for (const y of [1.33, 1.57]) b.box('metal', x, y, 16.305, 0.075, 0.035, 0.05, 0xc89860); }
  b.box('metal', 27.45, 1.4, 16.45, 0.3, 0.62, 0.14, 0x74807a); b.box('flat', 27.45, 1.4, 16.375, 0.07, 0.42, 0.012, 0x0c0c0c);
  // hisschaktets utsida
  b.box('ceil', 24.96, 1.5, 11.6, 0.1, 3, 2, 0x9a9a94); b.box('ceil', 24, 1.5, 12.62, 2, 3, 0.1, 0x9a9a94); solid(24.86, 25.02, 10.6, 12.7, true); solid(23, 25.02, 12.44, 12.68, true); solid(23, 23.18, 10.6, 12.6, true);
  // lysrörsarmaturer
  const fix = []; for (const x of [2.5, 7.5, 12.4, 18.6, 23, 27.6]) fix.push([x, 9.3, 0]); fix.push([4, 13.6, 0], [26.5, 13.4, 1]);
  for (const [x, z, ry] of fix) { b.m.makeRotationY(ry * P2).setPosition(x, 0, z); b.box('metal', 0, 2.96, 0, 1.3, 0.06, 0.2, 0xb0b0a4); b.m.identity(); }
  for (const [x, z] of [[2.5, 5.6], [8, 6.4], [21, 5.6], [12, 13.4], [19.5, 13.5]]) { b.tube('flat', [x, 3, z], [x, 2.55, z], 0.006, 0x101010, 4); b.cyl('metal', x, 2.5, z, 0.17, 0.12, 0x6a7a6c, 18, 0.04); b.ball('flat', x, 2.44, z, 0.04, 0x5a564a); }

  up.add(b.meshes(mats));
  const tubeMat = new THREE.MeshBasicMaterial({ color: 0x15171a, fog: false }), tubes = [];
  for (const [x, z, ry] of fix) { const g = new THREE.CylinderGeometry(0.02, 0.02, 1.18, 8).rotateZ(P2).rotateY(ry * P2); for (const o of [-0.05, 0.05]) { const h = g.clone(); ry ? h.translate(x + o, 2.915, z) : h.translate(x, 2.915, z + o); tubes.push(h); } }
  up.add(new THREE.Mesh(THREE.mergeGeometries(tubes), tubeMat));

  // ---- Fönster med natthimmel och grenar, plus månljus på golvet
  const sky = canvasTex(512, 512, (x, w, h) => {
    const g = x.createRadialGradient(330, 130, 8, 330, 130, 520); g.addColorStop(0, '#cfe0ea'); g.addColorStop(0.06, '#9db9cb'); g.addColorStop(0.3, '#4c687f'); g.addColorStop(1, '#131f2c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#070b10'; x.lineCap = 'round';
    const br = (a, c, an, l, t) => { if (t < 0.7) return; const e = a + Math.cos(an) * l, f = c + Math.sin(an) * l; x.lineWidth = t; x.beginPath(); x.moveTo(a, c); x.lineTo(e, f); x.stroke(); for (let i = 0; i < 2 + (R() < 0.4); i++) br(e, f, an + rr(-0.65, 0.65), l * rr(0.68, 0.86), t * 0.66); };
    br(120, 520, -1.35, 120, 22); br(420, 520, -1.75, 90, 13);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(6,9,10,${R() * 0.35})`; x.fillRect(R() * w, R() * h, R() * 3, R() * 22); }
    const v = x.createLinearGradient(0, h * 0.5, 0, h); v.addColorStop(0, 'rgba(5,8,8,0)'); v.addColorStop(1, 'rgba(5,8,8,.85)'); x.fillStyle = v; x.fillRect(0, 0, w, h);
  });
  const skyMat = new THREE.MeshBasicMaterial({ map: sky, fog: false }), wg = [], pg = []; skyMat.userData.t = { value: 0 };
  skyMat.onBeforeCompile = q => { // regn som rinner på rutorna
    q.uniforms.rt = skyMat.userData.t; q.fragmentShader = 'uniform float rt;float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}\n' + q.fragmentShader.replace('#include <map_fragment>', `
      vec2 u=vMapUv;float dr=0.;for(int i=0;i<2;i++){float s=i==0?26.:44.;vec2 g=vec2(u.x*s,u.y*(i==0?3.:5.));float c=floor(g.x),sp=.16+.5*h1(vec2(c,float(i)));g.y+=rt*sp+h1(vec2(c,7.))*9.;float r=floor(g.y),x0=.3+.4*h1(vec2(c,r));vec2 f=vec2(fract(g.x)-x0-.08*sin(g.y*7.+c),fract(g.y));float on=step(.45,h1(vec2(c+3.,r)));dr+=on*(smoothstep(.13,.03,abs(f.x))*smoothstep(.0,.25,f.y)*smoothstep(1.,.3,f.y)*.55+smoothstep(.2,.02,length(vec2(f.x,(f.y-.12)*(i==0?.28:.24)*2.))));}
      vec4 sampledDiffuseColor=texture2D(map,u+vec2(dr*.018,-dr*.035));diffuseColor*=sampledDiffuseColor;diffuseColor.rgb*=1.+dr*.9;`); };
  for (const w of windows) {
    const hh = w.y1 - w.y0, g = new THREE.PlaneGeometry(w.w, hh), back = -w.inward * 0.09;
    if (w.d === 'h') { if (w.inward < 0) g.rotateY(Math.PI); g.translate(w.at, w.y0 + hh / 2, w.c + back); } else { g.rotateY(w.inward * P2); g.translate(w.c + back, w.y0 + hh / 2, w.at); }
    wg.push(g);
    const l = new THREE.PlaneGeometry(w.w * 1.25, 2.1).rotateX(-P2); if (w.d === 'v') l.rotateY(P2);
    w.d === 'h' ? l.translate(w.at + 0.25, 0.012, w.c + w.inward * 1.75) : l.translate(w.c + w.inward * 1.75, 0.012, w.at + 0.2); pg.push(l);
  }
  const skyMesh = new THREE.Mesh(THREE.mergeGeometries(wg), skyMat); up.add(skyMesh);
  const patch = canvasTex(128, 128, (x) => { x.filter = 'blur(5px)'; x.fillStyle = '#fff'; for (let i = 0; i < 3; i++) for (const [y, h] of [[14, 34], [54, 60]]) x.fillRect(18 + i * 32, y, 27, h); });
  const patchMat = new THREE.MeshBasicMaterial({ map: patch, color: 0x1c2c3a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); up.add(Object.assign(new THREE.Mesh(THREE.mergeGeometries(pg), patchMat), { renderOrder: 1 }));

  // ---- Mjuka kontaktskuggor under möblerna
  const bt = canvasTex(64, 64, x => { x.filter = 'blur(6px)'; x.fillStyle = '#000'; x.fillRect(12, 12, 40, 40); });
  const shade = () => { Z.add(new THREE.Mesh(THREE.mergeGeometries(blobs.map(([x, z, w, d, ry]) => new THREE.PlaneGeometry(w * 1.2, d * 1.2).rotateX(-P2).rotateY(ry).translate(x, 0.008, z))), new THREE.MeshBasicMaterial({ map: bt, transparent: true, opacity: 0.8, depthWrite: false }))); blobs = []; }; shade();

  // ---- Skyltar, klotter, teckningar, utrymningsplan
  const dec = (tex, x, y, z, w, h, n, { rough = false, blend = false } = {}) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: !blend }));
    m.position.set(x, y, z); m.rotation.y = { s: 0, n: Math.PI, e: P2, w: -P2 }[n]; m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; Z.add(m); decals.push(m); return m;
  };
  const sign = t => canvasTex(512, 112, (x, w, h) => { x.fillStyle = '#d8d2bc'; x.fillRect(0, 0, w, h); x.strokeStyle = '#1d2a24'; x.lineWidth = 6; x.strokeRect(9, 9, w - 18, h - 18); x.fillStyle = '#18231e'; x.font = '700 66px "Barlow Condensed", Arial Narrow, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h / 2 + 4); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(70,45,20,${R() * 0.3})`; x.beginPath(); x.arc(R() * w, R() * h, R() * 14, 0, 7); x.fill(); } });
  const sg = (k, x, z, n) => dec(sign(ROOMS[k].name), x, 2.36, z, 0.92, 0.2, n);
  sg('guard', 2.5, 8.085, 's'); sg('archive', 8, 8.085, 's'); sg('op', 14.5, 8.085, 's'); sg('bath', 20.5, 8.085, 's'); sg('chapel', 26.5, 8.085, 's');
  dec(sign('ENTRÉ'), 4, 2.72, 10.515, 0.92, 0.2, 'n'); sg('ward', 12, 10.515, 'n'); sg('child', 19.5, 10.515, 'n'); sg('elec', 26.5, 10.515, 'n'); dec(sign('HISS'), 24, 2.36, 10.515, 0.6, 0.13, 'n');
  dec(sign('ELSKÅP'), 26.5, 2.12, 16.5, 0.5, 0.11, 'n');
  const drawPlan = dn => canvasTex(1024, 640, (x, w, h) => { const rooms = Object.entries(ROOMS).filter(([, q]) => !q.down === !dn), dz = dn ? DZ : 0;
    x.fillStyle = '#d9d2b8'; x.fillRect(0, 0, w, h); x.fillStyle = '#1b2a22'; x.font = '700 44px "Barlow Condensed", Arial Narrow, sans-serif'; x.fillText(dn ? 'GRÅVIKENS SANATORIUM · KÄLLARE' : 'GRÅVIKENS SANATORIUM · PLAN 1', 40, 62);
    const S = 31, X = v => 46 + v * S, Y = v => 60 + (v - dz) * S; x.lineWidth = 6; x.strokeStyle = '#1b2a22'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const [k, q] of [...rooms.filter(e => !e[1].bare), ...rooms.filter(e => e[1].bare)]) { const [a, b2, c, d] = q.r; x.fillStyle = k === 'elec' || k === 'verk' ? '#c9a23a' : q.bare ? '#b9c4cc' : k === 'guard' ? '#9db59a' : '#e8e2cc'; x.fillRect(X(a), Y(c), (b2 - a) * S, (d - c) * S); x.strokeRect(X(a), Y(c), (b2 - a) * S, (d - c) * S); }
    for (const q of WALLS) for (const o of q.o) if (!o.window && !q.down === !dn) { x.fillStyle = '#e8e2cc'; const l = o.w * S; q.d === 'h' ? x.fillRect(X(o.at) - l / 2, Y(q.c) - 5, l, 10) : x.fillRect(X(q.c) - 5, Y(o.at) - l / 2, 10, l); }
    x.fillStyle = '#1b2a22'; for (const [k, q] of rooms) { let [a, b2, c, d] = q.r; if (k === 'elec') c = 12.6; let f = 34; do x.font = `500 ${f--}px "Barlow Condensed", Arial Narrow, sans-serif`; while (x.measureText(q.name).width > (b2 - a) * S - 16); x.fillText(q.name, X((a + b2) / 2), Y((c + d) / 2)); }
    x.fillStyle = '#a02a1c'; x.font = '700 30px "Barlow Condensed", Arial Narrow, sans-serif'; if (!dn) x.fillText('UT ▼', X(4), Y(16.6) - 24);
  }), plan = drawPlan(false);
  dec(plan, 3.75, 1.6, 7.915, 1.12, 0.7, 'n'); dec(plan, 5.6, 1.62, 8.085, 1.12, 0.7, 's'); dec(plan, 17.4, 1.62, 8.085, 1.12, 0.7, 's');
  const scrawl = (text, size, col, drips = true) => canvasTex(1024, 384, (x, w, h) => { x.fillStyle = col; x.font = `${size}px "Reenie Beanie", cursive`; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const [i, l] of text.split('\n').entries()) for (let k = 0; k < 4; k++) { x.save(); x.translate(w / 2 + rr(-3, 3), h * (text.includes('\n') ? 0.27 + i * 0.44 : 0.45) + rr(-3, 3)); x.rotate(rr(-0.02, 0.02)); x.fillText(l, 0, 0); x.restore(); } if (drips) { const im = x.getImageData(0, 0, w, h).data; for (let i = 0; i < 90; i++) { const a = R() * w | 0, c = R() * h * 0.8 | 0; if (im[(c * w + a) * 4 + 3] > 90) { const l = rr(20, 130), t = rr(2, 5); x.fillRect(a, c, t, l); x.beginPath(); x.arc(a + t / 2, c + l, t * 0.8, 0, 7); x.fill(); } } } });
  dec(scrawl('TITTA INTE BORT', 190, '#4a0d08'), 22.915, 1.65, 6.3, 2.6, 0.98, 'w', { blend: true });
  dec(scrawl('hon står still\nnär du ser henne', 170, '#2a0906', false), 13.2, 1.62, 10.515, 1.7, 0.64, 'n', { blend: true });
  dec(scrawl('BAKOM DIG', 230, '#4a0d08'), 28.6, 1.7, 7.915, 2, 0.75, 'n', { blend: true });
  const hand = canvasTex(256, 256, x => { x.fillStyle = 'rgba(70,12,8,.86)'; x.filter = 'blur(1.4px)'; x.beginPath(); x.ellipse(128, 160, 34, 40, 0, 0, 7); x.fill(); [[-34, 118, -0.35, 38], [-14, 88, -0.1, 48], [10, 84, 0.06, 50], [32, 98, 0.25, 42], [52, 150, 0.95, 30]].forEach(([a, c, r, l]) => { x.save(); x.translate(128 + a, c); x.rotate(r); x.beginPath(); x.ellipse(0, 0, 8.5, l * 0.66, 0, 0, 7); x.fill(); x.restore(); }); x.filter = 'blur(3px)'; x.globalAlpha = 0.5; x.fillRect(100, 180, 12, 76); x.fillRect(134, 185, 16, 71); });
  for (const [x, y, z, n, s] of [[21.4, 1.35, 8.085, 's', 0.24], [21.62, 1.1, 8.085, 's', 0.24], [22.0, 0.8, 8.085, 's', 0.24], [15.92, 1.3, 13.1, 'w', 0.22], [16.085, 1.2, 14.95, 'e', 0.2], [25.75, 1.25, 8.085, 's', 0.22], [11.085, 1.4, 5.95, 'e', 0.22]]) dec(hand, x, y, z, s, s * 1.15, n, { blend: true });
  const kid = i => canvasTex(256, 200, (x, w, h) => {
    x.fillStyle = '#cfc6a8'; x.fillRect(0, 0, w, h); x.lineWidth = 4; x.lineCap = 'round'; const fig = (a, s, col, tallF) => { x.strokeStyle = col; x.beginPath(); x.arc(a, 150 - s * 70, 11 * s + 3, 0, 7); x.moveTo(a, 150 - s * 55); x.lineTo(a, 150 - s * 10); x.lineTo(a - 10 * s, 170); x.moveTo(a, 150 - s * 10); x.lineTo(a + 10 * s, 170); x.moveTo(a - 18 * s, 150 - s * (tallF ? 12 : 40)); x.lineTo(a, 150 - s * 45); x.lineTo(a + 18 * s, 150 - s * (tallF ? 12 : 40)); x.stroke(); };
    if (i === 0) { fig(60, 0.7, '#3a5a8a'); fig(100, 0.6, '#8a3a2a'); fig(190, 1.6, '#111', true); x.fillStyle = '#111'; for (let k = 0; k < 40; k++) x.fillRect(172 + R() * 34, 20 + R() * 60, 3, 22); }
    if (i === 1) { x.strokeStyle = '#6a5a2a'; x.strokeRect(40, 60, 90, 110); x.fillStyle = '#111'; x.fillRect(60, 80, 24, 90); x.fillStyle = '#b01a10'; x.fillRect(66, 96, 4, 4); x.fillRect(75, 96, 4, 4); fig(200, 0.7, '#3a7a4a'); }
    if (i === 2) { x.fillStyle = '#111'; x.beginPath(); x.ellipse(128, 100, 62, 76, 0, 0, 7); x.fill(); x.fillStyle = '#cfc6a8'; x.beginPath(); x.ellipse(105, 84, 13, 17, 0, 0, 7); x.ellipse(151, 84, 13, 17, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(128, 136, 17, 28, 0, 0, 7); x.fill(); }
    x.fillStyle = '#222'; x.font = '30px "Reenie Beanie", cursive'; x.fillText(['jag mamma tant Elsa', 'hon bor i väggen', 'ELSA'][i], 14, 194);
  });
  dec(kid(0), 17.6, 1.35, 10.685, 0.42, 0.33, 's'); dec(kid(1), 18.3, 1.5, 10.685, 0.42, 0.33, 's'); dec(kid(2), 21.1, 1.42, 10.685, 0.42, 0.33, 's');
  const blood = canvasTex(512, 512, x => { x.fillStyle = '#2a0705'; x.filter = 'blur(2px)'; for (let i = 0; i < 70; i++) { const a = R() * 6.3, d = R() ** 2 * 190; x.globalAlpha = rr(0.5, 0.95); x.beginPath(); x.ellipse(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, rr(4, 60) * (1 - d / 240), rr(4, 50) * (1 - d / 240), a, 0, 7); x.fill(); } });
  const drag = canvasTex(256, 1024, x => { x.filter = 'blur(3px)'; for (let i = 0; i < 34; i++) { x.strokeStyle = `rgba(42,8,5,${rr(0.15, 0.6)})`; x.lineWidth = rr(3, 16); x.beginPath(); const a = rr(40, 216); x.moveTo(a, rr(0, 120)); x.bezierCurveTo(a + rr(-30, 30), 340, a + rr(-30, 30), 680, a + rr(-20, 20), rr(860, 1024)); x.stroke(); } });
  const fl = (tex, x, z, w, d, ry) => { const m = dec(tex, x, 0.014, z, w, d, 's', { blend: true }); m.matrixAutoUpdate = true; m.rotation.set(-P2, 0, ry); };
  fl(blood, 14.9, 5.6, 1.7, 1.7, 0.3); fl(blood, 21.9, 4.7, 1.2, 1.2, 1); fl(drag, 20.6, 8.9, 0.8, 3.4, 0.2); fl(drag, 13.4, 12.3, 0.8, 3.2, 1.2); fl(blood, 27.6, 14.9, 1.3, 1.3, 2);
  // stannad klocka 02:13
  dec(canvasTex(256, 256, x => { x.fillStyle = '#d6d0b8'; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.fill(); x.strokeStyle = '#222'; x.lineWidth = 9; x.stroke(); x.lineWidth = 5; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.beginPath(); x.moveTo(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); x.lineTo(128 + Math.sin(a) * 110, 128 - Math.cos(a) * 110); x.stroke(); } const hd = (a, l, w) => { x.lineWidth = w; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); x.stroke(); }; hd((2 + 13 / 60) * Math.PI / 6, 56, 10); hd(13 * Math.PI / 30, 86, 6); }), 2.5, 2.1, 3.1, 0.34, 0.34, 's');
  // utgångsskylt
  const exitMat = new THREE.MeshBasicMaterial({ map: canvasTex(256, 96, (x, w, h) => { x.fillStyle = '#0b3a22'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8ffd8'; x.font = '700 68px "Barlow Condensed", Arial Narrow, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('UTGÅNG', w / 2, h / 2 + 4); }), fog: false });
  const ex = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.21), exitMat); ex.position.set(4, 2.36, 16.5); ex.rotation.y = Math.PI; up.add(ex);

  // ---- Lampor i rummet; de närmaste två får riktiga ljuskällor
  const lamp = (id, x, y, z, color, power, dist, o = {}) => { const l = { id, pos: new THREE.Vector3(x, y, z), color: new THREE.Color(color), power, dist, on: true, k: 1, flick: 0, startOn: true, ...o }; l.startOn = l.on; lamps.push(l); return l; };
  lamp('desk', 1.98, 1.16, 3.5, 0xffb060, 5.5, 6); lamp('exit', 4, 2.25, 16.2, 0x40ff90, 1.6, 6); lamp('altar', 26.5, 1.3, 2.85, 0xff8a38, 4.2, 6.5, { flick: 1 });
  for (const [x, z] of fix) lamp('tube', x, 2.75, z, 0xcfe2ff, 11, 9, { on: false });

  dec(canvasTex(256, 96, x => { x.fillStyle = '#d8cfae'; x.fillRect(0, 0, 256, 96); x.strokeStyle = '#8a3a2c'; x.lineWidth = 6; x.strokeRect(8, 8, 240, 80); x.fillStyle = '#7a2a20'; x.font = '78px "Reenie Beanie", cursive'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Maj', 128, 50); }), 17, 1.28, 16.515, 0.34, 0.13, 'n');
  // ---- Källaren möbleras i egen fil
  zone(true);
  const K = buildDown({ THREE, b, place, table, chair, bed, curtain, cabinet, solid, rr, R, solo, dec, sign, scrawl, lamp, mats, fl, blood, drag, hand, drawPlan, group: down, scene, range, Batch, gates, folder });
  shade(); down.add(b.meshes(mats)); zone(false);

  // ---- Navigering: rutnät där hennes bredd får plats
  const C = 0.25, NX = 120, NZ = 212, Z0 = 2, blocked = new Uint8Array(NX * NZ), rad = 0.2, dist = new Float32Array(NX * NZ);
  const inLift = (x, z) => [ROOMS.lift, ROOMS.lift2].some(({ r }) => x > r[0] - 0.1 && x < r[1] + 0.1 && z > r[2] && z < r[3] + 0.1);
  const inRoom = (x, z) => Object.values(ROOMS).some(({ r }) => x > r[0] && x < r[1] && z > r[2] && z < r[3]) || doorAt(x, z);
  const doorAt = (x, z) => WALLS.some(w => w.o.some(o => !o.window && !o.exit && (w.d === 'h' ? Math.abs(z - w.c) < 0.2 && Math.abs(x - o.at) < o.w / 2 : Math.abs(x - w.c) < 0.2 && Math.abs(z - o.at) < o.w / 2)));
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = (i + 0.5) * C, z = Z0 + (j + 0.5) * C; blocked[j * NX + i] = !inRoom(x, z) || inLift(x, z) || colliders.some(c => x > c.x0 - rad && x < c.x1 + rad && z > c.z0 - rad && z < c.z1 + rad) ? 1 : 0; }
  const nav = {
    cell: (x, z) => { const i = Math.floor(x / C), j = Math.floor((z - Z0) / C); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; },
    pos: c => [(c % NX + 0.5) * C, Z0 + (Math.floor(c / NX) + 0.5) * C],
    free: c => c >= 0 && !blocked[c], blocked, dist, NX, NZ,
    // nästa ruta nedför ett avståndsfält, -1 om man är framme
    next(x, z, f) {
      let c = nav.cell(x, z); if (!nav.free(c)) c = nav.nearest(x, z); let b = -1, bd = f[c]; const i = c % NX;
      for (const o of [1, -1, NX, -NX, NX + 1, NX - 1, -NX + 1, -NX - 1]) { const a = c + o; if (a < 0 || a >= blocked.length || blocked[a] || Math.abs(a % NX - i) > 1) continue; if (Math.abs(o) > 2 && (blocked[c + Math.sign(o) * NX] || blocked[c + (o - Math.sign(o) * NX)])) continue; if (f[a] < bd) { bd = f[a]; b = a; } }
      return bd > 1e8 ? -1 : b;
    },
    nearest(x, z) { let best = -1, bd = 1e9; for (let c = 0; c < blocked.length; c++) if (!blocked[c]) { const [a, d] = nav.pos(c), q = (a - x) ** 2 + (d - z) ** 2; if (q < bd) { bd = q; best = c; } } return best; },
    // Avståndsfält från spelaren; hon går alltid nedför
    flood(x, z, dist = nav.dist) {
      let s = nav.cell(x, z); if (!nav.free(s)) s = nav.nearest(x, z);
      dist.fill(1e9); dist[s] = 0; const lock = doors.filter(d => d.locked).map(d => d.box), q = [s]; let h = 0;
      while (h < q.length) {
        const c = q[h++], i = c % NX, j = (c / NX) | 0;
        for (const [di, dj, w] of DIRS) {
          const a = i + di, b2 = j + dj; if (a < 0 || b2 < 0 || a >= NX || b2 >= NZ) continue; const n = b2 * NX + a;
          if (blocked[n] || (w > 1 && (blocked[j * NX + a] || blocked[b2 * NX + i]))) continue;
          const nd = dist[c] + w * C; if (nd < dist[n] - 1e-4) { if (lock.length) { const [px, pz] = nav.pos(n); if (lock.some(l => px > l.x0 && px < l.x1 && Math.abs(pz - (l.z0 + l.z1) / 2) < 0.2)) continue; } dist[n] = nd; q.push(n); }
        }
      }
    },
  };
  const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

  const hit = (c, ax, az, bx, bz) => { let t0 = 0, t1 = 1; for (const [a, d, l, h2] of [[ax, bx - ax, c.x0, c.x1], [az, bz - az, c.z0, c.z1]]) { if (Math.abs(d) < 1e-6) { if (a < l || a > h2) return false; } else { let p = (l - a) / d, q = (h2 - a) / d; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); if (t0 > t1) return false; } } return true; };
  // over: det du siktar på står ovanpå en möbel, och då skymmer inte möbeln själv
  const los = (ax, az, bx, bz, over) => !tall.some(c => hit(c, ax, az, bx, bz) && !(over && bx > c.x0 && bx < c.x1 && bz > c.z0 && bz < c.z1)) && !doors.some(d => Math.abs(d.angle) < 0.3 && hit(d.box, ax, az, bx, bz));
  // Skjuter ut en cirkel ur väggar och möbler
  const push = (p, r) => {
    for (let k = 0; k < 3; k++) for (let i = 0; i < colliders.length + doors.length + gates.length; i++) {
      const j = i - colliders.length, D = j >= doors.length ? gates[j - doors.length] : j >= 0 ? doors[j] : null; if (D && (j >= doors.length ? !D.shut : Math.abs(D.angle) > 0.45)) continue; const c = D ? D.box : colliders[i];
      const qx = Math.max(c.x0, Math.min(p.x, c.x1)), qz = Math.max(c.z0, Math.min(p.z, c.z1)), dx = p.x - qx, dz = p.z - qz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-9) { const d = Math.sqrt(d2), m = (r - d) / d; p.x += dx * m; p.z += dz * m; } else { const l = [p.x - c.x0 + r, c.x1 - p.x + r, p.z - c.z0 + r, c.z1 - p.z + r], n = l.indexOf(Math.min(...l)); if (n === 0) p.x = c.x0 - r; else if (n === 1) p.x = c.x1 + r; else if (n === 2) p.z = c.z0 - r; else p.z = c.z1 + r; }
    }
  };
  const roomAt = (x, z) => { for (const [k, { r }] of Object.entries(ROOMS)) if (x >= r[0] && x < r[1] && z >= r[2] && z < r[3]) return k; return 'corridor'; };
  // Hur långt når en stråle innan den träffar vägg, hög möbel eller stängd dörr
  const ray = (x, z, dx, dz, max) => { let best = max; const test = c => { let t0 = 0, t1 = best; for (const [a, d, l, h] of [[x, dx, c.x0, c.x1], [z, dz, c.z0, c.z1]]) { if (Math.abs(d) < 1e-6) { if (a < l || a > h) return; } else { let p = (l - a) / d, q = (h - a) / d; if (p > q) [p, q] = [q, p]; if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 > t1) return; } } best = t0; }; for (const c of tall) test(c); for (const d of doors) if (Math.abs(d.angle) < 0.3) test(d.box); return best; };
  return { ray, doors, lamps, nav, los, push, roomAt, tubeMat, colliders, tall, decals, dolls, horse, body, up, down, gates, inLift, skyMat, patchMat, windows, K, doll };
}
