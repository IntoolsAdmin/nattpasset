// Menyn inne i VR: en tavla framför dig som du pekar på med handkontrollen.
import * as THREE from '../vendor/three.min.js';
const W = 1280, H = 940, SW = 1.72, SH = SW * H / W, F = '"Barlow Condensed", Arial Narrow, sans-serif';
export class VrMenu {
  constructor(rig, { opts, text, cycle, goal, resume, restart, leave, buzz }) {
    Object.assign(this, { rig, opts, text, cycle, goal, resume, restart, leave, buzz }); this.open = false; this.sure = false; this.hot = null; this.key = '';
    this.c = document.createElement('canvas'); this.c.width = W; this.c.height = H; this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.generateMipmaps = true; this.tex.minFilter = THREE.LinearMipmapLinearFilter; this.tex.anisotropy = 4;
    const flat = o => new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, ...o });
    this.g = new THREE.Group(); this.g.visible = false; this.m = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), flat({ map: this.tex })); this.m.renderOrder = 2000; this.g.add(this.m); rig.add(this.g);
    this.rays = {}; for (const s of ['left', 'right']) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 1, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, -0.5), flat({ color: 0xffdc96, opacity: 0.55 })), d = new THREE.Mesh(new THREE.CircleGeometry(0.011, 20), flat({ color: 0xffffff })); l.renderOrder = 2001; d.renderOrder = 2002; l.visible = d.visible = false; l.frustumCulled = d.frustumCulled = false; rig.add(l); this.g.add(d); this.rays[s] = { l, d, hit: null, was: true }; }
    const R = this.items = [{ id: 'go', x: 48, y: 168, w: 380, h: 104 }, { id: 'new', x: 48, y: 292, w: 380, h: 84 }, { id: 'out', x: 48, y: 396, w: 380, h: 84 }];
    const n = opts.length, rh = Math.min(78, 700 / n); opts.forEach((o, i) => R.push({ id: 'o' + i, o, x: 476, y: 168 + i * rh, w: 756, h: rh - 8 }));
  }
  show(head) { // rakt framför blicken, i ögonhöjd, och kvar där
    this.open = true; this.sure = false; this.hot = null; this.key = ''; const y = head.yaw - this.rig.rotation.y, p = this.rig.worldToLocal(head.pos.clone()); this.g.position.set(p.x - Math.sin(y) * 1.5, Math.max(1, p.y - 0.06), p.z - Math.cos(y) * 1.5); this.g.rotation.set(0, y, 0); this.g.visible = true; this.g.updateMatrixWorld(true); for (const r of Object.values(this.rays)) r.was = true; this.draw();
  }
  hide() { this.open = false; this.g.visible = false; for (const r of Object.values(this.rays)) r.l.visible = r.d.visible = false; }
  // o, q: handens läge i spelarens rum. down: avtryckare eller grepp.
  point(side, h, o, q, down) {
    const r = this.rays[side], inv = this.g.quaternion.clone().invert(), lo = o.clone().sub(this.g.position).applyQuaternion(inv), d = new THREE.Vector3(0, 0, -1).applyQuaternion(q).applyQuaternion(inv), t = d.z < -0.01 ? -lo.z / d.z : -1; r.hit = null; let len = 1.2;
    if (t > 0) { const x = lo.x + d.x * t, y = lo.y + d.y * t; if (Math.abs(x) < SW / 2 && Math.abs(y) < SH / 2) { len = t; const px = (x / SW + 0.5) * W, py = (0.5 - y / SH) * H; r.hit = this.items.find(i => px >= i.x && px <= i.x + i.w && py >= i.y && py <= i.y + i.h) ?? null; r.d.position.set(x, y, 0.004); r.d.visible = true; } else r.d.visible = false; } else r.d.visible = false;
    r.l.visible = true; r.l.position.copy(o); r.l.quaternion.copy(q); r.l.scale.z = len; if (r.hit && r.hit.id !== r.last) this.buzz(h, 0.2, 12); r.last = r.hit?.id;
    const edge = down && !r.was; r.was = down; if (edge && r.hit) { this.buzz(h, 0.5, 35); this.pick(r.hit); }
  }
  pick(i) {
    if (i.id === 'go') { this.resume(); return; } if (i.id === 'out') { this.leave(); return; }
    if (i.id === 'new') { if (this.sure) { this.restart(); return; } this.sure = true; this.draw(); return; } this.sure = false; this.cycle(i.o); this.draw();
  }
  update() { const k = Object.values(this.rays).map(r => r.hit?.id ?? '').join(); if (k !== this.key) { this.key = k; this.draw(); } }
  draw() {
    const x = this.c.getContext('2d'), hot = new Set(Object.values(this.rays).map(r => r.hit?.id)); x.clearRect(0, 0, W, H); x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = 'rgba(7,11,9,.95)'; x.beginPath(); x.roundRect(0, 0, W, H, 26); x.fill(); x.strokeStyle = '#4e6a58'; x.lineWidth = 3; x.stroke();
    x.fillStyle = '#e9e2cc'; x.font = '64px "Special Elite", "Courier New", monospace'; x.fillText('Pausat', 48, 88); x.font = `500 34px ${F}`; x.fillStyle = '#b8b49c'; this._wrap(x, this.goal(), 476, 84, 756, 40);
    for (const i of this.items) {
      const h = hot.has(i.id), T = i.y + i.h / 2 + 2; x.beginPath(); x.roundRect(i.x, i.y, i.w, i.h, 8);
      if (i.o) { x.fillStyle = h ? '#24352c' : '#121a16'; x.fill(); x.lineWidth = h ? 4 : 2; x.strokeStyle = h ? '#ffdc96' : '#3c5346'; x.stroke(); x.font = `500 36px ${F}`; x.fillStyle = '#e9e2cc'; x.fillText(i.o[1], i.x + 22, T); x.textAlign = 'right'; x.font = `700 36px ${F}`; x.fillStyle = '#ffdc96'; x.fillText(this.text(i.o), i.x + i.w - 22, T); x.textAlign = 'left'; continue; }
      const main = i.id === 'go'; x.fillStyle = main ? (h ? '#d9543f' : '#c23e2b') : h ? '#24352c' : '#121a16'; x.fill(); x.lineWidth = h ? 4 : 2; x.strokeStyle = h ? '#ffdc96' : main ? '#c23e2b' : '#5f7a68'; x.stroke(); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = `700 ${main ? 46 : 38}px ${F}`; x.fillText({ go: 'Fortsätt', new: this.sure ? 'Säker? Tryck igen' : 'Börja om', out: 'Avsluta spelet' }[i.id], i.x + i.w / 2, T); x.textAlign = 'left';
    }
    x.font = `500 30px ${F}`; [['Vänster spak', 'gå, in för att springa'], ['Höger spak', 'vrid dig'], ['Greppknapp', 'ta, håll, öppna'], ['Avtryckare', 'ficklampa'], ['A eller X', 'visa uppdraget'], ['B eller Y', 'meny']].forEach(([a, b], n) => { x.fillStyle = '#ffdc96'; x.fillText(a, 48, 536 + n * 42); x.fillStyle = '#d8d0b8'; x.fillText(b, 206, 536 + n * 42); });
    x.fillStyle = '#b8b49c'; x.font = `500 30px ${F}`; x.fillText('Peka och tryck på avtryckaren. Spelet sparas av sig självt längs vägen.', 48, H - 44); this.tex.needsUpdate = true;
  }
  _wrap(x, s, px, y, w, lh) { const L = ['']; for (const o of s.split(' ')) { const t = L.at(-1) ? L.at(-1) + ' ' + o : o; if (x.measureText(t).width > w && L.at(-1)) L.push(o); else L[L.length - 1] = t; } L.slice(0, 3).forEach((t, i) => x.fillText(t, px, y + (i - (Math.min(3, L.length) - 1) / 2) * lh)); }
}
