// Källaren: kulvert, tvättstuga, bårhus, elterapi, isolering, förråd, reservverk och hisskorgen.
import { canvasTex } from './textures.js';

export function buildDown(k) {
  const { THREE, b, place, table, chair, bed, curtain, cabinet, solid, rr, R, solo, dec, sign, scrawl, lamp, mats, fl, blood, drag, hand, drawPlan, group, scene, range, Batch, gates, folder } = k;
  const P2 = Math.PI / 2, M4 = () => new THREE.Matrix4(), out = {};
  const free = (parent, x, y, z, fn, shadow = true) => { const q = new Batch(), g = new THREE.Group(); fn(q); for (const m of [...q.meshes(mats, { shadow }).children]) { m.matrixAutoUpdate = true; g.add(m); } g.position.set(x, y, z); parent.add(g); return g; };
  const wall = (x0, x1, z0, z1, h, mat = 'brick', col = 0x8a8a86) => { b.box(mat, (x0 + x1) / 2, h / 2, (z0 + z1) / 2, x1 - x0, h, z1 - z0, col); solid(x0, x1, z0, z1, true); };
  const jar = (q, x, y, z, kind) => { if (kind === 0) { q.cyl('flat', x, y + 0.06, z, 0.045, 0.12, 0x3a4a34, 10); q.cyl('flat', x, y + 0.127, z, 0.047, 0.016, 0x8a7a50, 10); } else if (kind === 1) { q.cyl('flat', x, y + 0.075, z, 0.032, 0.15, 0x4a2c14, 9); q.cyl('flat', x, y + 0.175, z, 0.011, 0.05, 0x4a2c14, 7); } else q.cyl('metal', x, y + 0.055, z, 0.05, 0.11, 0xb0a890, 10); };

  // ---- KULVERT
  for (const x of [9, 16, 22]) for (const z of [46.2, 48.4]) wall(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 2.5, 'brick', 0xb0aca0);
  for (const [z, y, r, c] of [[47.1, 2.34, 0.085, 0x8a8478], [47.34, 2.38, 0.05, 0x7a6a5c], [47.5, 2.37, 0.035, 0x7a6a5c]]) { b.tube('metal', [2, y, z], [30, y, z], r, c, 8); for (let x = 3; x < 30; x += 2.7) b.box('metal', x, y + 0.03, z, 0.05, 0.2, r * 2.6, 0x55524a); }
  for (const x of [6.7, 14.1, 21]) { b.add('metal', new THREE.TorusGeometry(0.1, 0.014, 6, 16).rotateX(P2), 0x9a3024, M4().makeTranslation(x, 2.2, 47.1)); b.cyl('metal', x, 2.25, 47.1, 0.012, 0.12, 0x9a9a90, 6); }
  place(10.7, 46.45, 0, 1.95, 0.62, q => { // bår med liksäck
    q.box('metal', 0, 0.72, 0, 1.9, 0.04, 0.58, 0xa0a49c); q.ball('cloth', 0, 0.83, 0, 0.3, 0x2c3028, 2.9, 0.42, 0.78, 16); q.ball('cloth', -0.72, 0.84, 0, 0.17, 0x2c3028, 1.1, 0.7, 0.9, 12); for (const x of [-0.4, 0.35]) q.box('flat', x, 0.86, 0, 0.05, 0.2, 0.5, 0x14120e);
    for (const x of [-0.75, 0.75]) for (const z of [-0.22, 0.22]) { q.tube('metal', [x, 0.12, z], [x * 0.6, 0.7, z], 0.016, 0xa0a49c); q.cyl('flat', x, 0.07, z, 0.07, 0.03, 0x1a1a18, 12); }
  });
  place(21.1, 48.12, 0, 1.1, 0.6, q => { q.box('metal', 0, 0.2, 0, 1.05, 0.03, 0.56, 0x8a8c84); for (const s of [-1, 1]) { q.box('cloth', 0, 0.52, s * 0.27, 1.02, 0.62, 0.02, 0xa8a48c); q.box('cloth', s * 0.51, 0.52, 0, 0.02, 0.62, 0.54, 0xa8a48c); for (const z of [-0.2, 0.2]) q.cyl('flat', s * 0.42, 0.08, z, 0.07, 0.03, 0x1a1a18, 12); } for (let i = 0; i < 5; i++) q.ball('cloth', rr(-0.3, 0.3), 0.72 + i * 0.02, rr(-0.12, 0.12), 0.18, 0xb8b0a0, 1.3, 0.55, 1, 10); });
  // spärren i öster: möbler som någon har staplat inifrån
  solid(26.6, 30, 46, 48.6, true);
  b.m.makeRotationFromEuler(new THREE.Euler(0.12, 0.2, 1.42)).setPosition(27.2, 0.62, 47.2); bed(false, 0x9a8a70)(b); b.m.makeRotationFromEuler(new THREE.Euler(-0.3, 1.9, 1.2)).setPosition(27.9, 1, 47.7); bed(false, 0x8a7a60)(b);
  b.m.makeRotationFromEuler(new THREE.Euler(0, 0.35, 0.1)).setPosition(27.3, 0, 48.1); cabinet(1, 1.9, 0.45, 2, 0x6a7268)(b); b.m.makeRotationFromEuler(new THREE.Euler(0.5, 0.6, 2.4)).setPosition(26.9, 1.5, 46.6); chair(0x8a7a64)(b); b.m.makeRotationFromEuler(new THREE.Euler(1.2, 0.2, 0.4)).setPosition(26.9, 0.3, 46.5); chair(0x9a8a74)(b); b.m.identity();
  b.box('wood', 28.6, 1.25, 47.3, 0.05, 2.4, 2.5, 0x4a4034);
  for (let i = 0; i < 26; i++) { const s = rr(0.02, 0.07); b.box('ceil', rr(2.4, 26.4), s * 0.3, R() < 0.5 ? rr(46.1, 46.5) : rr(48.05, 48.5), s, s * 0.6, s * rr(0.6, 1.4), 0x9a9688, rr(0, 1), rr(0, 3), 0); }

  // ---- TVÄTTSTUGA
  for (const x of [17.15, 18.65, 20.15]) place(x, 54.45, Math.PI, 1.2, 0.95, q => {
    q.box('metal', 0, 0.62, 0, 1.15, 1.2, 0.85, 0xa8b0aa); q.box('metal', 0, 0.06, 0, 1.2, 0.12, 0.9, 0x5a5e58); q.add('metal', new THREE.TorusGeometry(0.33, 0.045, 8, 26), 0xc8ccc4, M4().makeTranslation(0, 0.66, 0.44)); q.add('flat', new THREE.CircleGeometry(0.31, 26), 0x050606, M4().makeTranslation(0, 0.66, 0.436));
    q.box('flat', 0.36, 1.14, 0.43, 0.3, 0.09, 0.012, 0x20241f); for (let i = 0; i < 3; i++) q.add('flat', new THREE.CylinderGeometry(0.022, 0.022, 0.03, 10).rotateX(P2), 0xb8b4a0, M4().makeTranslation(0.27 + i * 0.09, 1.14, 0.445)); q.path('metal', [[-0.4, 1.2, -0.3], [-0.4, 2.1, -0.3], [-0.4, 2.1, -0.42]], 0.03, 0x8a8478, 8);
  });
  place(22.45, 53.2, -P2, 1.7, 0.65, q => { for (const x of [-0.8, 0.8]) q.box('metal', x, 0.5, 0, 0.08, 1, 0.6, 0x5a6a5c); for (const y of [0.8, 0.98]) q.add('cloth', new THREE.CylinderGeometry(0.09, 0.09, 1.5, 16).rotateZ(P2), 0xd8d0b8, M4().makeTranslation(0, y, 0)); q.box('wood', 0, 0.62, 0.2, 1.5, 0.03, 0.4, 0xa89070); q.add('metal', new THREE.TorusGeometry(0.2, 0.014, 6, 20).rotateY(P2), 0x7a3028, M4().makeTranslation(0.88, 0.88, 0)); });
  const sheetGeo = (() => { const g = new THREE.PlaneGeometry(1.75, 1.72, 26, 9).translate(0, -0.86, 0), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = -p.getY(i) / 1.72, f = Math.sin(x * 15 + 1) * 0.03 + Math.sin(x * 6.3) * 0.035; p.setZ(i, f * (0.25 + y)); const k2 = (0.62 + 0.38 * Math.sin(x * 15 + 2.3)) * (0.95 - y * 0.3); c[i * 3] = k2; c[i * 3 + 1] = k2 * (0.98 - y * 0.05); c[i * 3 + 2] = k2 * (0.94 - y * 0.12); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; })();
  const sheetMat = mats.cloth.clone(); sheetMat.side = THREE.DoubleSide; sheetMat.color.setHex(0x98948a); out.sheets = [];
  for (const [z, xs] of [[50.15, [21.3]], [51.15, [17.6, 19.6]], [52.2, [18.5, 20.6]], [53.25, [17.7, 19.9]]]) { b.tube('flat', [16.08, 2.2, z], [22.92, 2.2, z], 0.006, 0x8a8474, 5); for (const x of xs) { const m = new THREE.Mesh(sheetGeo, sheetMat); m.position.set(x, 2.2, z); m.castShadow = m.receiveShadow = true; m.swing = 0; m.ph = R() * 6; group.add(m); out.sheets.push(m); } }
  b.box('metal', 19.5, 0.006, 52, 0.5, 0.012, 0.5, 0x3a3c38); for (let i = -4; i <= 4; i++) b.box('flat', 19.5 + i * 0.05, 0.014, 52, 0.02, 0.004, 0.44, 0x050505);

  // ---- BÅRHUS: fackvägg 5 x 3
  const FX = i => 17.6 + i * 0.95, FY = j => 0.5 + j * 0.63; solid(17.05, 21.95, 40, 40.55, true);
  b.box('metal', 19.5, 1.1, 40.24, 4.9, 2.2, 0.48, 0x5c6664);
  const front = (q, x, y, z, n) => { q.box('metal', x, y, z, 0.86, 0.55, 0.03, 0x84908e); q.box('metal', x + 0.33, y, z + 0.035, 0.035, 0.2, 0.03, 0xe0e0d8); q.box('flat', x - 0.24, y + 0.13, z + 0.018, 0.2, 0.09, 0.006, 0xd8d0b4); for (let i = 0; i < 3; i++) q.box('flat', x - 0.24, y + 0.15 - i * 0.02, z + 0.022, 0.13 - (n * 7 + i) % 4 * 0.02, 0.005, 0.002, 0x2a2620); };
  out.drawers = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
    const open = (i === 3 && j === 1) || (i === 1 && j === 1); if (!open) { front(b, FX(i), FY(j), 40.5, i * 3 + j); continue; }
    b.box('flat', FX(i), FY(j), 40.484, 0.84, 0.53, 0.004, 0x020202);
    const g = free(group, FX(i), FY(j), 40.5, q => { front(q, 0, 0, 0, i * 3 + j); q.box('metal', 0, -0.2, -0.9, 0.76, 0.02, 1.75, 0xa8b0ac); for (const s of [-1, 1]) q.box('metal', s * 0.38, -0.17, -0.9, 0.015, 0.08, 1.75, 0x98a09c); if (i === 3) { q.ball('cloth', -0.05, -0.15, -0.55, 0.2, 0x8aa0b0, 1.3, 0.3, 1.2, 14); q.box('cloth', 0.02, -0.165, -0.95, 0.5, 0.045, 0.4, 0x9ab0bc, 0, 0.1, 0); } });
    g.visible = false; out.drawers.push({ g, x: FX(i), y: FY(j), z: 40.5, o: 0, to: 0, main: i === 3 }); g.visible = true;
  }
  place(19.4, 43.3, P2, 0.8, 2.1, q => { q.cyl('metal', 0, 0.42, 0, 0.12, 0.84, 0xb0b4b0, 16); q.cyl('metal', 0, 0.03, 0, 0.34, 0.06, 0x90948e, 20); q.box('metal', 0, 0.87, 0, 0.74, 0.05, 2.05, 0xd0d6d2); for (const x of [-1, 1]) q.box('metal', x * 0.36, 0.92, 0, 0.02, 0.06, 2.05, 0xc0c6c2); for (const z of [-1, 1]) q.box('metal', 0, 0.92, z * 1.01, 0.74, 0.06, 0.02, 0xc0c6c2); q.cyl('flat', 0, 0.898, 0.86, 0.035, 0.004, 0x050505, 12); });
  b.tube('metal', [19.4, 2.6, 43.3], [19.4, 2.12, 43.3], 0.02, 0xa0a49e, 8); b.cyl('metal', 19.4, 2.05, 43.3, 0.3, 0.12, 0x8a9c90, 22, 0.08);
  place(22.6, 41.9, -P2, 1.2, 0.55, q => { q.box('metal', 0, 0.84, 0, 1.2, 0.16, 0.55, 0xc8ccc4); q.box('flat', -0.2, 0.925, 0.02, 0.6, 0.01, 0.38, 0x20241f); q.path('metal', [[-0.2, 0.9, -0.22], [-0.2, 1.2, -0.22], [-0.2, 1.2, -0.02]], 0.015, 0xc0c0b8); for (const x of [-0.5, 0.5]) q.box('metal', x, 0.38, 0, 0.05, 0.76, 0.45, 0x8a8e88); });
  place(17, 42.6, P2, 0.9, 0.45, cabinet(0.9, 1.7, 0.45, 2, 0xb0b8b4), { tall: true }); place(22.3, 45.2, 0.4, 0.45, 0.45, chair(0x9a9a90));

  // ---- ELTERAPI
  place(12.6, 42.5, 0.35, 0.85, 2.05, q => { q.box('metal', 0, 0.5, 0, 0.72, 0.06, 1.95, 0xa8ada6); q.box('cloth', 0, 0.58, 0, 0.68, 0.12, 1.85, 0x5a4634); q.ball('cloth', 0, 0.68, -0.72, 0.17, 0x6a5440, 1.2, 0.5, 0.8, 12); for (const x of [-0.3, 0.3]) for (const z of [-0.85, 0.85]) q.tube('metal', [x, 0, z], [x, 0.5, z], 0.022, 0xa0a49c); for (const z of [-0.42, 0.1, 0.62]) { q.box('flat', 0, 0.645, z, 0.72, 0.012, 0.055, 0x1c120a); q.box('flat', 0.4, 0.42, z, 0.015, 0.42, 0.05, 0x1c120a, 0, 0, 0.1); q.box('metal', 0.1, 0.655, z, 0.06, 0.012, 0.07, 0xc8b070); } });
  place(13.95, 41.5, -0.25, 0.62, 0.5, q => { for (const y of [0.3, 0.78]) q.box('metal', 0, y, 0, 0.6, 0.02, 0.46, 0xb8bcb4); for (const x of [-0.27, 0.27]) for (const z of [-0.2, 0.2]) q.tube('metal', [x, 0.04, z], [x, 0.78, z], 0.012, 0xa8aca4); q.box('wood', -0.08, 0.9, -0.04, 0.36, 0.22, 0.28, 0x6a4a34); q.box('flat', -0.08, 0.91, 0.105, 0.32, 0.18, 0.01, 0x1c1c1a); q.add('flat', new THREE.CircleGeometry(0.055, 20), 0xd8d0b0, M4().makeTranslation(-0.16, 0.93, 0.112)); q.box('flat', -0.155, 0.945, 0.115, 0.006, 0.05, 0.002, 0x6a1010, 0, 0, 0.6); for (const x of [0, 0.05]) q.add('metal', new THREE.CylinderGeometry(0.014, 0.014, 0.03, 10).rotateX(P2), 0xc8c0a0, M4().makeTranslation(x, 0.93, 0.12)); q.path('flat', [[0.05, 0.85, 0.1], [0.2, 0.8, 0.18], [0.1, 0.795, 0.2], [0.24, 0.8, 0.05]], 0.006, 0x101010, 5); q.add('metal', new THREE.TorusGeometry(0.09, 0.008, 6, 20, 4.2), 0xb0b4ac, M4().makeRotationX(P2).setPosition(0.18, 0.8, 0.08)); });
  place(10.1, 45.45, 0, 1.3, 0.55, table(1.3, 0.55, 0.78, 0xa0a89c)); place(15.4, 41.2, -P2, 1.4, 0.42, cabinet(1.4, 1.75, 0.42, 3, 0xb0b8ac), { tall: true }); place(10.9, 43.9, P2, 0.12, 1.9, curtain(1.9, 1.85), { tall: true, blob: false }); place(14.9, 45.3, 2.5, 0.45, 0.45, chair(0x8a8a7a));

  // ---- ISOLERING: madrasserad cell i hörnet
  wall(2, 5.2, 43.3, 43.42, 2.6, 'brick', 0x9a968a); wall(5.1, 5.22, 40, 41.7, 2.6, 'brick', 0x9a968a); b.box('brick', 5.16, 2.4, 42.5, 0.12, 0.4, 1.7, 0x9a968a);
  const quilt = (o, u, n, len, h = 2.36) => { const f = (a, y) => (Math.abs(Math.sin(a / 0.59 * Math.PI) * Math.sin(y / 0.59 * Math.PI))) ** 0.35, us = range(0, len, 0.059), vs = range(0, h, 0.059), g = b.grid('cloth', [o[0], 0.06, o[1]], u, [0, 1, 0], us, vs, n, (p, a, y) => [a * 0.7, y * 0.7], (p, a, y) => { const q = 0.22 + 0.62 * f(a, y) * (0.55 + 0.45 * Math.min(1, y + 0.2)); return [q, q * 0.95, q * 0.8]; }), p = g.attributes.position; vs.forEach((y, j) => us.forEach((a, i) => { const m = j * us.length + i, d = f(a, y) * 0.085; p.setXYZ(m, p.getX(m) + n[0] * d, p.getY(m), p.getZ(m) + n[2] * d); })); g.computeVertexNormals(); };
  quilt([2.08, 40.09], [1, 0, 0], [0, 0, 1], 2.95); quilt([2.08, 43.29], [1, 0, 0], [0, 0, -1], 2.95); quilt([2.09, 40.09], [0, 0, 1], [1, 0, 0], 3.2);
  place(3, 42.55, P2, 0.95, 2.05, bed(true, 0x9a8a68)); place(7.6, 45.3, Math.PI, 1.1, 0.55, table(1.1, 0.55, 0.76, 0x9a8a74)); place(7.4, 44.5, 0.3, 0.45, 0.45, chair(0x8a7a64)); place(8.72, 44, -P2, 1.1, 0.42, cabinet(1.1, 1.8, 0.42, 3, 0x6a7a74), { tall: true });
  for (let i = 0; i < 9; i++) b.box('cloth', rr(3.4, 6.6), 0.008, rr(41, 44.6), rr(0.25, 0.7), 0.012, 0.055, 0xb8a890, 0, rr(0, 6), 0);

  // ---- FÖRRÅD
  const shelf = (len, q) => { for (const x of [-len / 2, 0, len / 2]) for (const z of [-0.19, 0.19]) q.box('metal', x, 1, z, 0.035, 2, 0.035, 0x6a7068); for (let s = 0; s < 4; s++) { const y = 0.14 + s * 0.6; q.box('wood', 0, y, 0, len, 0.028, 0.42, 0x8a7a64); if (s < 3) for (let x = -len / 2 + 0.14; x < len / 2 - 0.1;) { const r = R(); if (r < 0.2) { x += 0.2; continue; } if (r < 0.42) { const w = rr(0.24, 0.36); q.box('wood', x + w / 2 - 0.06, y + 0.14, 0, w, rr(0.2, 0.3), 0.34, 0xb09870, 0, rr(-0.1, 0.1), 0); x += w + 0.05; continue; } jar(q, x, y + 0.015, rr(-0.1, 0.12), R() * 3 | 0); x += 0.13; } } };
  for (const [x, z, l] of [[10.6, 51.3, 2.5], [12.5, 51.7, 2.2], [14.5, 52.3, 2.2]]) place(x, z, P2, l, 0.44, q => shelf(l, q), { tall: true });
  place(14, 54.5, 0, 2.4, 0.8, q => { q.add('metal', new THREE.CylinderGeometry(0.4, 0.4, 2.2, 22).rotateZ(P2), 0x7a4a34, M4().makeTranslation(0, 1, 0)); for (const s of [-1, 1]) { q.ball('metal', s * 1.1, 1, 0, 0.4, 0x7a4a34, 0.35, 1, 1, 18); q.box('metal', s * 0.7, 0.3, 0, 0.1, 0.62, 0.6, 0x4a4c46); } });
  dec(sign('ELDNINGSOLJA'), 14, 1.05, 54.09, 0.8, 0.17, 'n');
  const oil = 0x9a2c20; b.path('metal', [[12.9, 1, 54.5], [12.3, 1, 54.5], [12.3, 2.45, 54.5], [9, 2.45, 54.5], [7.6, 2.45, 54.5], [7.6, 2.45, 52.2], [5.1, 2.45, 52.2], [5.1, 1.1, 52.2]], 0.035, oil, 8); for (const p of [[12.3, 1, 54.5], [12.3, 2.45, 54.5], [7.6, 2.45, 54.5], [7.6, 2.45, 52.2], [5.1, 2.45, 52.2]]) b.ball('metal', ...p, 0.045, oil, 1, 1, 1, 10);
  b.tube('metal', [12.3, 1.25, 54.5], [12.3, 1.25, 54.32], 0.022, 0x9a9a90, 8);
  out.wheel = free(group, 12.3, 1.25, 54.3, q => { q.add('metal', new THREE.TorusGeometry(0.15, 0.017, 8, 28), 0xb83a28); for (let i = 0; i < 4; i++) q.tube('metal', [0, 0, 0], [Math.cos(i * P2) * 0.15, Math.sin(i * P2) * 0.15, 0], 0.011, 0xb83a28, 6); q.ball('metal', 0, 0, 0, 0.032, 0xd0c8b0, 1, 1, 1, 10); q.ball('metal', 0, 0.15, -0.012, 0.024, 0xe0d8c0, 1, 1, 1, 8); });

  // ---- RESERVVERK
  solid(3.95, 5.25, 50.95, 53.75, false); const gx = 4.6, gc = 0x4a6a5c; b.box('metal', gx, 0.09, 52.35, 1.25, 0.18, 2.8, 0x3c4440); b.box('metal', gx, 0.62, 51.9, 0.7, 0.9, 1.7, gc);
  for (let i = 0; i < 4; i++) { const z = 51.3 + i * 0.4; b.cyl('metal', gx, 1.2, z, 0.16, 0.34, 0x5a7a6a, 16); for (let j = 0; j < 4; j++) b.cyl('metal', gx, 1.08 + j * 0.07, z, 0.19, 0.018, 0x6a8a78, 16); b.path('metal', [[gx, 1.36, z], [gx - 0.3, 1.36, z], [gx - 0.3, 1.52, z]], 0.028, 0x7a5a44, 7); b.path('metal', [[gx + 0.14, 1.25, z], [gx + 0.34, 1.1, z]], 0.014, 0xb09050, 6); }
  b.tube('metal', [gx - 0.3, 1.52, 51.1], [gx - 0.3, 1.52, 52.9], 0.055, 0x6a4a38, 10); b.path('metal', [[gx - 0.3, 1.52, 52.9], [gx - 0.3, 2.9, 52.9]], 0.055, 0x6a4a38, 10);
  b.add('metal', new THREE.CylinderGeometry(0.42, 0.42, 0.75, 22).rotateX(P2), 0x5a625e, M4().makeTranslation(gx, 0.68, 53.35)); for (let i = 0; i < 6; i++) b.add('flat', new THREE.TorusGeometry(0.424, 0.008, 4, 24), 0x1a1c1a, M4().makeTranslation(gx, 0.68, 53.08 + i * 0.11));
  out.fly = free(group, gx, 0.72, 52.86, q => { q.add('metal', new THREE.TorusGeometry(0.4, 0.05, 10, 32), 0x7a8078); for (let i = 0; i < 5; i++) q.tube('metal', [0, 0, 0], [Math.cos(i * 1.257) * 0.4, Math.sin(i * 1.257) * 0.4, 0], 0.028, 0x7a8078, 7); q.ball('metal', 0, 0, 0, 0.08, 0x9aa098, 1, 1, 0.8, 12); });
  b.add('metal', new THREE.CylinderGeometry(0.05, 0.05, 0.1, 14).rotateX(P2), 0xb0b4b0, M4().makeTranslation(gx, 0.98, 51.02)); b.add('flat', new THREE.CylinderGeometry(0.03, 0.03, 0.012, 12).rotateX(P2), 0x050505, M4().makeTranslation(gx, 0.98, 50.965));
  place(2.35, 50.6, P2, 1.2, 0.36, q => { q.box('metal', 0, 1, 0, 1.15, 1.9, 0.34, 0x74807a); q.box('flat', 0, 1.35, 0.176, 0.95, 0.75, 0.01, 0x141512); for (const [x, y] of [[-0.28, 1.52], [0.02, 1.52], [-0.28, 1.2], [0.02, 1.2]]) { q.add('flat', new THREE.CircleGeometry(0.105, 22), 0xd0c8ac, M4().makeTranslation(x, y, 0.186)); q.box('flat', x - 0.02, y + 0.02, 0.19, 0.008, 0.09, 0.003, 0x501010, 0, 0, 0.9); } for (let i = 0; i < 4; i++) q.box('flat', 0.32, 1.12 + i * 0.13, 0.195, 0.05, 0.07, 0.03, 0x3a1410); }, { tall: true });
  for (const [x, z] of [[8.4, 49.2], [8.4, 49.85], [7.8, 49.25]]) place(x, z, 0, 0.58, 0.58, q => { q.cyl('metal', 0, 0.44, 0, 0.28, 0.88, x > 8 ? 0x7a3a2c : 0x3a5060, 20); for (const y of [0.3, 0.6]) q.cyl('metal', 0, y, 0, 0.29, 0.02, 0x5a4a3c, 20); });
  place(3, 54.6, Math.PI, 1.6, 0.6, table(1.6, 0.6, 0.86, 0x7a6a54)); for (let i = 0; i < 6; i++) b.box('metal', 2.5 + i * 0.17, 0.875, 54.55 + rr(-0.1, 0.1), 0.02, 0.014, rr(0.14, 0.26), 0xb0b4b0, 0, rr(-0.5, 0.5), 0);

  // ---- Lampor
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0x1a1712, fog: false }), redMat = new THREE.MeshBasicMaterial({ color: 0xff3a22, fog: false }), bg = [];
  const caged = (x, z, h) => { b.tube('flat', [x, h, z], [x, h - 0.22, z], 0.008, 0x101010, 5); b.cyl('metal', x, h - 0.25, z, 0.05, 0.07, 0x5a605a, 12); for (let i = 0; i < 6; i++) b.path('metal', [[x + Math.cos(i * 1.047) * 0.05, h - 0.28, z + Math.sin(i * 1.047) * 0.05], [x + Math.cos(i * 1.047) * 0.07, h - 0.36, z + Math.sin(i * 1.047) * 0.07], [x, h - 0.45, z]], 0.004, 0x5a605a, 4); bg.push(new THREE.SphereGeometry(0.038, 10, 8).translate(x, h - 0.34, z)); lamp('bulb', x, h - 0.5, z, 0xffd2a0, 7, 8, { on: false }); };
  for (const x of [5.5, 11, 17, 22.4]) caged(x, 47.7, 2.5); for (const [x, z, h] of [[6.6, 42.4, 2.6], [12.2, 44.4, 2.6], [19.6, 44.6, 2.6], [6.4, 50.6, 2.9], [12.4, 53.4, 2.6], [19, 50.4, 2.7], [18.6, 53.8, 2.7]]) caged(x, z, h);
  group.add(new THREE.Mesh(THREE.mergeGeometries(bg), bulbMat)); const red = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), redMat); red.position.set(24, 2.3, 48.42); group.add(red); b.cyl('metal', 24, 2.37, 48.44, 0.07, 0.04, 0x5a605a, 12);
  lamp('nod', 24, 2.12, 48.1, 0xff3418, 1.3, 6); lamp('panel', 2.9, 1.5, 50.6, 0x60ff90, 1.6, 4, { on: false });
  out.bulbMat = bulbMat;

  // ---- Skyltar, klotter, kritstreck
  for (const [t, x, z, n] of [['ISOLERING', 5.5, 46.085, 's'], ['ELTERAPI', 12.5, 46.085, 's'], ['BÅRHUS', 19.5, 46.085, 's'], ['RESERVVERK', 5.5, 48.515, 'n'], ['FÖRRÅD', 12.5, 48.515, 'n'], ['TVÄTTSTUGA', 19.5, 48.515, 'n']]) dec(sign(t), x, 2.29, z, 0.86, 0.17, n);
  dec(drawPlan(true), 25.35, 1.55, 48.515, 1.12, 0.7, 'n');
  dec(scrawl('TYST', 300, '#4a0d08'), 21, 1.5, 46.085, 1.5, 0.56, 's', { blend: true }); dec(scrawl('han hör dig andas', 190, '#20100a', false), 14.4, 1.45, 48.515, 1.8, 0.68, 'n', { blend: true }); dec(scrawl('JAG BLINKADE', 200, '#4a0d08'), 7, 1.55, 40.085, 2.3, 0.86, 's', { blend: true }); dec(scrawl('förlåt', 260, '#20100a', false), 17.2, 1.5, 48.685, 1.1, 0.42, 's', { blend: true });
  const tally = canvasTex(512, 256, (x, w, h) => { x.strokeStyle = '#cfc8b4'; x.lineCap = 'round'; for (let r = 0; r < 4; r++) for (let g = 0; g < 7; g++) for (let i = 0; i < 5; i++) { if (r === 3 && g * 5 + i > 22) break; x.globalAlpha = rr(0.4, 0.85); x.lineWidth = rr(2, 4); const a = 20 + g * 70, c = 14 + r * 60; x.beginPath(); if (i < 4) { x.moveTo(a + i * 11 + rr(-2, 2), c); x.lineTo(a + i * 11 + rr(-2, 2), c + 42); } else { x.moveTo(a - 6, c + 34); x.lineTo(a + 42, c + 8); } x.stroke(); } });
  dec(tally, 6.95, 0.95, 40.09, 1.5, 0.75, 's', { blend: true }); dec(tally, 5.235, 1.3, 40.9, 1.2, 0.6, 'e', { blend: true });
  fl(drag, 19.6, 47.3, 0.8, 3.2, 1.5); fl(blood, 19.2, 44.3, 1.4, 1.4, 0.7); fl(blood, 13.3, 43.6, 1, 1, 2); fl(drag, 5.6, 44.9, 0.7, 2.6, 0.1); fl(blood, 6.2, 49.4, 0.9, 0.9, 1.4);
  for (const [x, y, z, n, s] of [[18.75, 1.3, 46.085, 's', 0.22], [18.6, 1.05, 46.085, 's', 0.22], [6.3, 1.35, 46.085, 's', 0.22], [22.915, 1.2, 50.9, 'w', 0.22], [9.085, 1.3, 52.7, 'e', 0.22], [15.915, 1.15, 43.8, 'w', 0.22]]) dec(hand, x, y, z, s, s * 1.15, n, { blend: true });

  // ---- Hisskorgen. Lokalt origo mitt i korgen, öppningen mot -z.
  const cab = free(scene, 24, 0, 11.55, q => {
    q.box('metal', 0, -0.02, 0, 1.66, 0.05, 1.74, 0x4a4e4a); q.box('wood', 0, 2.36, 0, 1.66, 0.05, 1.74, 0x2c302c);
    for (const s of [-1, 1]) { q.box('wood', s * 0.82, 1.17, 0, 0.04, 2.36, 1.74, 0x343a35); for (const z of [-0.42, 0.42]) q.box('wood', s * 0.795, 1.55, z, 0.02, 1.2, 0.7, 0x434a44); q.box('metal', s * 0.785, 0.95, 0, 0.02, 0.05, 1.6, 0xb09860); q.box('wood', s * 0.69, 1.17, -0.85, 0.28, 2.36, 0.04, 0x343a35); }
    q.box('wood', 0, 1.17, 0.85, 1.66, 2.36, 0.04, 0x343a35); for (const x of [-0.4, 0.4]) q.box('wood', x, 1.55, 0.822, 0.7, 1.2, 0.02, 0x434a44); q.box('metal', 0, 0.95, 0.81, 1.6, 0.05, 0.02, 0xb09860); q.box('wood', 0, 2.24, -0.85, 1.12, 0.2, 0.04, 0x343a35);
    q.box('metal', 0.79, 1.36, -0.52, 0.02, 0.56, 0.24, 0xb8a878); for (let i = 0; i < 7; i++) q.box('flat', 0.777, 1.54 - i * 0.014, -0.52, 0.004, 0.006, 0.15, 0x14120e); // panel med högtalare
    q.add('metal', new THREE.CylinderGeometry(0.16, 0.19, 0.06, 20), 0x8a8674, M4().makeTranslation(0, 2.31, 0.1));
  });
  const cabLampMat = new THREE.MeshBasicMaterial({ color: 0x1a1712, fog: false }), dome = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 8, 0, 7, P2, P2), cabLampMat); dome.position.set(0, 2.29, 0.1); cab.add(dome);
  const btn = (t, y) => { const mat = new THREE.MeshBasicMaterial({ map: canvasTex(96, 96, x => { x.fillStyle = '#e8dcb4'; x.beginPath(); x.arc(48, 48, 44, 0, 7); x.fill(); x.strokeStyle = '#3a3020'; x.lineWidth = 5; x.stroke(); x.fillStyle = '#2a2014'; x.font = '700 60px "Barlow Condensed", Arial Narrow, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 48, 52); }), transparent: true, color: 0x55524a }), m = new THREE.Mesh(new THREE.CircleGeometry(0.03, 20), mat); m.position.set(0.776, y, -0.52); m.rotation.y = -P2; cab.add(m); return m; };
  const b1 = btn('1', 1.33), bK = btn('K', 1.23);
  const ind = document.createElement('canvas'); ind.width = 128; ind.height = 64; const indT = new THREE.CanvasTexture(ind); indT.colorSpace = THREE.SRGBColorSpace; const im = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1), new THREE.MeshBasicMaterial({ map: indT })); im.position.set(0, 2.24, -0.826); cab.add(im);
  const show = t => { const x = ind.getContext('2d'); x.fillStyle = '#120a04'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#ff9a3a'; x.font = '700 52px "Barlow Condensed", Arial Narrow, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 64, 35); indT.needsUpdate = true; }; show('');
  const grille = free(cab, -0.55, 0, -0.81, q => { for (let i = 0; i <= 9; i++) q.box('metal', i * 0.122, 1.06, 0, 0.018, 2.1, 0.022, 0x9a9888); for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) { const y = 0.12 + j * 0.42, a = i & 1 ? [0, 0.4] : [0.4, 0]; q.tube('metal', [i * 0.122, y + a[0], 0.012], [(i + 1) * 0.122, y + a[1], 0.012], 0.0055, 0x8a8878, 4); } });
  // schaktvägg med en bortglömd halvvåning
  const D = 9, shaft = new THREE.Group(); scene.add(shaft); shaft.visible = false;
  free(shaft, 0, 0, 0, q => {
    q.box('conc', 0, -0.2, -0.06, 1.4, 0.4, 0.1, 0x9a9a92); q.box('brick', 0, -1.3, -0.06, 1.4, 1.8, 0.1, 0xb0aca0); q.box('brick', 0, -5.7, -0.06, 1.4, 2.8, 0.1, 0xb0aca0); q.box('conc', 0, -2.24, -0.06, 1.4, 0.1, 0.12, 0x9a9a92); q.box('conc', 0, -4.36, -0.06, 1.4, 0.14, 0.12, 0x9a9a92);
    for (const s of [-1, 1]) q.box('brick', s * 0.66, -3.3, -0.65, 0.06, 2.2, 1.24, 0x807c72); q.box('wood', 0, -4.33, -0.65, 1.3, 0.06, 1.24, 0x6a5a48); q.box('brick', 0, -3.3, -1.26, 1.3, 2.2, 0.06, 0x807c72); q.box('conc', 0, -2.22, -0.65, 1.3, 0.06, 1.24, 0x4a4a46);
    q.m.makeScale(0.62, 0.62, 0.62).setPosition(-0.12, -4.3, -0.72); chair(0xb04a3c)(q); q.m.identity(); q.cyl('flat', 0.32, -4.24, -0.5, 0.022, 0.12, 0xd8ccb0, 10); q.box('flat', 0, -7.05, -0.005, 0.5, 0.004, 0.002, 0x101010);
  }, false);
  lamp('mellan', 24.3, -4, 10.2, 0xffa050, 2.4, 3.2, { on: false, flick: 1 });
  out.flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(64, 64, x => { const g = x.createRadialGradient(32, 38, 0, 32, 32, 30); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(0.3, 'rgba(255,170,70,.6)'); g.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); out.flame.position.set(0.32, -4.13, -0.5); out.flame.scale.set(0.09, 0.15, 1); out.flame.visible = false; shaft.add(out.flame);
  const txt = (t, y, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshLambertMaterial({ map: canvasTex(256, 256, x => { x.fillStyle = 'rgba(30,24,20,.8)'; x.font = '700 230px "Barlow Condensed", Arial Narrow, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 128, 140); for (let i = 0; i < 160; i++) x.clearRect(R() * 256, R() * 256, R() * 16, R() * 4); }), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(0, y, -0.008); shaft.add(m); }; txt('1', -1.2, 0.7); txt('K', -5.6, 0.7);
  const gate = (z, down) => { const g = { x0: 23.4, x1: 24.6, z0: z, z1: z + 0.12, shut: false, down, box: null }; g.box = g; gates.push(g); return g; };
  out.lift = { cab, grille, shaft, dome: cabLampMat, b1, bK, show, D, gUp: gate(10.68, false), gDown: gate(48.68, true), s: 0, lamp: lamp('cab', 24, 2.05, 11.6, 0xffc080, 3.4, 4.5, { on: false }) };
  // Korgens väggar är fasta hinder på båda planen
  for (const dz of [0, 38]) { solid(23, 23.2, 10.65 + dz, 12.5 + dz, false); solid(24.8, 25, 10.65 + dz, 12.5 + dz, false); solid(23, 25, 12.36 + dz, 12.6 + dz, false); solid(23.1, 23.45, 10.62 + dz, 10.78 + dz, false); solid(24.55, 24.9, 10.62 + dz, 10.78 + dz, false); }
  for (const s of [[23, 23.14], [24.86, 25]]) solid(s[0], s[1], 48.6, 50.6, true); solid(23, 25, 50.42, 50.6, true);
  return out;
}
