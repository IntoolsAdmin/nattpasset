// Lösa föremål: ficklampa, händer, säkringar, lappar, klocka och text i synfältet.
import * as THREE from '../vendor/three.min.js';
import { Batch } from './level.js';
import { canvasTex, wrapText } from './textures.js';

const P2 = Math.PI / 2;
export const made = (mats, fn, shadow = true) => { const b = new Batch(), g = new THREE.Group(); fn(b); for (const m of [...b.meshes(mats, { shadow }).children]) { m.matrixAutoUpdate = true; g.add(m); } return g; };

export const fuseMesh = mats => made(mats, b => { b.cyl('metal', 0, 0, 0, 0.026, 0.1, 0xf4efe0, 16); for (const s of [-1, 1]) { b.cyl('metal', 0, s * 0.058, 0, 0.029, 0.026, 0xe0a850, 16); b.box('metal', 0, s * 0.085, 0, 0.012, 0.04, 0.026, 0xe0a850); } b.cyl('flat', 0, 0, 0, 0.0268, 0.03, 0xa02a1c, 16); });
export const batteryMesh = mats => made(mats, b => { for (const s of [-1, 1]) { b.cyl('flat', s * 0.019, 0, 0, 0.017, 0.06, 0x2a5a86, 14); b.cyl('flat', s * 0.019, 0.022, 0, 0.0173, 0.016, 0xd8b040, 14); b.cyl('metal', s * 0.019, 0.034, 0, 0.006, 0.008, 0xd0d0d0, 8); } });
export const keyMesh = mats => made(mats, b => { b.add('metal', new THREE.TorusGeometry(0.022, 0.005, 8, 18).rotateX(P2), 0xe8b860); b.tube('metal', [0, 0, 0.022], [0, 0, 0.1], 0.0045, 0xe8b860, 8); b.box('metal', 0.011, 0, 0.09, 0.02, 0.005, 0.016, 0xe8b860); b.box('flat', -0.05, -0.002, -0.03, 0.05, 0.004, 0.034, 0xb8a888); });
export const phoneBase = mats => made(mats, b => { const body = new THREE.CylinderGeometry(0.118, 0.152, 0.062, 4, 1).rotateY(Math.PI / 4).toNonIndexed(); body.computeVertexNormals(); body.setIndex([...Array(body.attributes.position.count).keys()]); b.box('flat', 0, 0.005, 0, 0.222, 0.01, 0.222, 0x161615); b.add('flat', body, 0x161615, new THREE.Matrix4().setPosition(0, 0.04, 0)); b.cyl('flat', 0, 0.075, 0.02, 0.056, 0.012, 0x2a2a28, 22); b.cyl('flat', 0, 0.083, 0.02, 0.024, 0.006, 0xc8c0a8, 16); for (let i = 0; i < 10; i++) b.cyl('flat', Math.cos(i * 0.55) * 0.042, 0.082, 0.02 + Math.sin(i * 0.55) * 0.042, 0.0075, 0.003, 0x0a0a0a, 8); for (const s of [-1, 1]) b.box('flat', s * 0.05, 0.085, -0.06, 0.018, 0.04, 0.05, 0x161615); });
export const handset = mats => made(mats, b => { b.tube('flat', [-0.09, 0.012, 0], [0.09, 0.012, 0], 0.015, 0x1c1c1a, 10); for (const s of [-1, 1]) { b.cyl('flat', s * 0.095, -0.004, 0, 0.031, 0.036, 0x1c1c1a, 16, 0.024); b.cyl('flat', s * 0.095, -0.024, 0, 0.026, 0.004, 0x0a0a0a, 14); } });
export const lampMesh = mats => made(mats, b => { b.cyl('metal', 0, 0.012, 0, 0.085, 0.024, 0x4a6a58, 20); b.path('metal', [[0, 0.02, 0], [-0.03, 0.3, -0.02], [0.02, 0.44, 0.06]], 0.009, 0x9a9a90, 8); b.add('metal', new THREE.CylinderGeometry(0.03, 0.1, 0.12, 22, 1, true), 0x4a6a58, new THREE.Matrix4().makeRotationX(-0.35).setPosition(0.03, 0.44, 0.09)); b.add('metal', new THREE.CylinderGeometry(0.028, 0.097, 0.118, 22, 1, true).scale(-1, 1, 1), 0xe8dcc0, new THREE.Matrix4().makeRotationX(-0.35).setPosition(0.03, 0.44, 0.09)); });
export const musicBox = mats => made(mats, b => { b.box('wood', 0, 0.04, 0, 0.17, 0.08, 0.13, 0xb06a4a); b.box('wood', 0, 0.12, -0.075, 0.17, 0.12, 0.012, 0xb06a4a, -0.3); b.box('flat', 0, 0.081, 0, 0.15, 0.003, 0.11, 0x5a1a20); b.cyl('metal', 0, 0.1, 0, 0.004, 0.04, 0xd8c080, 6); b.cyl('cloth', 0, 0.112, 0, 0.022, 0.025, 0xf0d8d8, 12, 0.004); b.ball('flat', 0, 0.132, 0, 0.008, 0xe0c8b0); });
export const lever = mats => made(mats, b => { b.tube('metal', [0, 0, 0], [0, 0, -0.2], 0.014, 0xb0b4b0, 10); b.tube('flat', [0, 0, -0.17], [0, 0, -0.3], 0.023, 0xa02a1c, 14); b.ball('flat', 0, 0, -0.3, 0.025, 0xa02a1c, 1, 1, 1, 14); b.cyl('metal', 0, 0, 0, 0.03, 0.07, 0x808480, 14); });

export function torchMesh(mats) {
  const g = made(mats, b => {
    b.tube('flat', [0, 0, 0.1], [0, 0, -0.07], 0.0185, 0x2e312e, 18); for (let i = 0; i < 6; i++) b.tube('flat', [0, 0, 0.09 - i * 0.022], [0, 0, 0.08 - i * 0.022], 0.0195, 0x101010, 18);
    b.tube('flat', [0, 0, -0.07], [0, 0, -0.105], 0.0185, 0x3a3d3a, 20, 0.033); b.tube('flat', [0, 0, -0.105], [0, 0, -0.13], 0.034, 0x3a3d3a, 20); b.box('flat', 0, 0.02, -0.01, 0.012, 0.008, 0.026, 0xa02a1c);
  }, false);
  g.lens = new THREE.Mesh(new THREE.CircleGeometry(0.03, 22).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: 0xfff0d0, fog: false })); g.lens.position.z = -0.1315; g.add(g.lens);
  return g;
}

// Handskar i två lägen: öppen och knuten
export function handMesh(mats, side) {
  const col = 0x33281f, dk = 0x1e1712, cuff = 0x3a4a56, s = side === 'left' ? 1 : -1;
  const make = fist => made(mats, b => {
    b.ball('flat', 0, -0.004, 0.012, 0.042, col, 0.62, 1.02, 1.12, 16); b.tube('flat', [0, -0.002, 0.045], [0, 0, 0.075], 0.029, col, 14, 0.032); b.tube('cloth', [0, 0, 0.065], [0, 0.004, 0.24], 0.041, cuff, 16, 0.052);
    for (let i = 0; i < 4; i++) {
      const y = 0.03 - i * 0.0205, L = [0.036, 0.041, 0.038, 0.03][i], r = 0.0108 - (i === 3 ? 0.0014 : 0), a = [0, y, -0.026];
      const c = fist ? [s * 0.012, y, -0.026 - L] : [s * 0.004, y, -0.03 - L], d = fist ? [s * 0.042, y, -0.034 - L * 0.75] : [s * 0.016, y - 0.001, -0.03 - L * 1.9], e = fist ? [s * 0.038, y, -0.012] : [s * 0.034, y - 0.002, -0.028 - L * 2.5];
      b.tube('flat', a, c, r, col, 9); b.ball('flat', ...c, r, dk, 1, 1, 1, 9); b.tube('flat', c, d, r * 0.95, col, 9); b.ball('flat', ...d, r * 0.93, dk, 1, 1, 1, 9); b.tube('flat', d, e, r * 0.9, col, 9); b.ball('flat', ...e, r * 0.88, col, 1, 1, 1, 9);
    }
    const t = fist ? [[s * 0.018, 0.026, 0.014], [s * 0.036, 0.042, -0.018], [s * 0.032, 0.036, -0.052]] : [[s * 0.018, 0.026, 0.014], [s * 0.038, 0.052, -0.012], [s * 0.044, 0.064, -0.045]];
    b.path('flat', t, 0.0118, col, 9); b.ball('flat', ...t[1], 0.0122, dk, 1, 1, 1, 9); b.ball('flat', ...t[2], 0.0112, col, 1, 1, 1, 9);
  });
  const g = new THREE.Group(); g.openH = make(false); g.fist = make(true); g.fist.visible = false; g.add(g.openH, g.fist); return g;
}

export class Watch {
  constructor(mats) {
    this.g = made(mats, b => { b.box('flat', 0, 0, 0, 0.062, 0.012, 0.044, 0x101210); b.box('flat', 0, -0.03, 0, 0.082, 0.05, 0.022, 0x1c1814); }, false);
    this.c = document.createElement('canvas'); this.c.width = 256; this.c.height = 176; this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.056, 0.0385).rotateX(-P2), new THREE.MeshBasicMaterial({ map: this.t, fog: false })); f.position.y = 0.0066; this.g.add(f); this.k = '';
  }
  draw(clock, bat, fuses, key, loud = -1) {
    const k = [clock, Math.ceil(bat * 10), fuses, key, Math.round(loud * 9)].join(); if (k === this.k) return; this.k = k;
    const x = this.c.getContext('2d'); x.fillStyle = '#04100a'; x.fillRect(0, 0, 256, 176); x.fillStyle = bat < 0.2 ? '#ff6a4a' : '#7fe0a0'; x.strokeStyle = x.fillStyle; x.textBaseline = 'middle';
    x.font = '700 74px "Barlow Condensed", Arial Narrow, sans-serif'; x.fillText(clock, 14, 44); x.lineWidth = 4; x.strokeRect(16, 92, 150, 26); x.fillRect(166, 99, 7, 12); const n = Math.ceil(bat * 10); for (let i = 0; i < n; i++) x.fillRect(21 + i * 14.2, 97, 11, 16);
    if (loud >= 0) { x.fillStyle = '#7fe0a0'; x.font = '700 32px "Barlow Condensed", Arial Narrow, sans-serif'; x.fillText('LJUD', 14, 152); for (let i = 0; i < 9; i++) { x.globalAlpha = i < Math.round(loud * 9) ? 1 : 0.18; x.fillStyle = i > 5 ? '#ff6a4a' : '#7fe0a0'; x.fillRect(84 + i * 17, 138, 12, 26); } x.globalAlpha = 1; this.t.needsUpdate = true; return; }
    x.fillStyle = '#e8c070'; x.strokeStyle = '#6a5a34'; for (let i = 0; i < 3; i++) { x.beginPath(); x.roundRect(16 + i * 34, 134, 22, 32, 5); i < fuses ? x.fill() : x.stroke(); }
    if (key) { x.strokeStyle = '#e8c070'; x.beginPath(); x.arc(190, 150, 9, 0, 7); x.moveTo(199, 150); x.lineTo(232, 150); x.lineTo(232, 162); x.stroke(); } this.t.needsUpdate = true;
  }
}

export function noteMesh({ text, hand }) {
  const tex = canvasTex(700, 940, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#e2d9bc'); g.addColorStop(1, '#c4b68e'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 130; i++) { x.fillStyle = `rgba(110,76,30,${Math.random() * 0.09})`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, Math.random() * 60, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(80,60,30,.25)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2 + 3); x.stroke();
    x.fillStyle = hand ? '#1c2440' : '#1c1a16'; let fs = hand ? 66 : 38, lines; const lh = hand ? 0.94 : 1.34;
    do { x.font = `${fs}px ${hand ? '"Reenie Beanie", cursive' : '"Special Elite", "Courier New", monospace'}`; lines = wrapText(x, text, w - 112); fs--; } while (lines.length * fs * lh > h - 120);
    lines.forEach((l, i) => x.fillText(l, 56, 92 + i * (fs + 1) * lh));
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.235, 0.316), new THREE.MeshLambertMaterial({ map: tex, color: 0xb4b4b4, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.02 }));
  m.receiveShadow = true; return m;
}

// Text som följer blicken: undertexter och uppdrag
export class Hud {
  constructor(cam) {
    this.c = document.createElement('canvas'); this.c.width = 1024; this.c.height = 300; this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.41), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); this.m.position.set(0, -0.36, -1.5); this.m.renderOrder = 1000; this.m.material.opacity = 0; this.m.visible = false; cam.add(this.m);
    this.q = []; this.t = 0; this.big = false;
  }
  say(text, dur = 4, o = {}) { if (o.now) { this.q = []; this.t = 0; } this.q.push({ text, dur, ...o }); }
  clear() { this.q = []; this.t = 0; }
  update(dt) {
    if (this.t > 0) { this.t -= dt; if (this.t <= 0) this.cur = null; }
    if (this.t <= 0 && this.q.length) { this.cur = this.q.shift(); this.t = this.cur.dur; this._draw(this.cur.text); this.m.position.y = this.cur.mid ? 0 : -0.36; }
    if (!this.cur?.mid) this.m.position.y += ((this.low ? -0.66 : -0.36) - this.m.position.y) * Math.min(1, dt * 6);
    const o = this.m.material, want = this.t > 0.35 ? 1 : 0; o.opacity += (want - o.opacity) * Math.min(1, dt * 8); this.m.visible = o.opacity > 0.01;
  }
  _draw(text) {
    const x = this.c.getContext('2d'), w = 1024; x.clearRect(0, 0, w, 300); let fs = 58, l; do { x.font = `500 ${fs}px "Barlow Condensed", Arial Narrow, sans-serif`; l = wrapText(x, text, 960); fs -= 2; } while (l.length * fs * 1.14 > 280);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; l.forEach((s, i) => { const y = 150 + (i - (l.length - 1) / 2) * fs * 1.16; x.lineWidth = 11; x.strokeStyle = 'rgba(0,0,0,.85)'; x.strokeText(s, 512, y); x.fillStyle = '#f0ead8'; x.fillText(s, 512, y); }); this.tex.needsUpdate = true;
  }
}

// Liten etikett som svävar vid det du kan ta i
export class Label {
  constructor(scene) { this.c = document.createElement('canvas'); this.c.width = 512; this.c.height = 96; this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthTest: false, fog: false, toneMapped: false })); this.s.scale.set(0.3, 0.056, 1); this.s.renderOrder = 900; this.s.visible = false; scene.add(this.s); this.k = ''; }
  show(text, pos, dist) { if (text !== this.k) { this.k = text; const x = this.c.getContext('2d'); x.clearRect(0, 0, 512, 96); x.font = '700 50px "Barlow Condensed", Arial Narrow, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 10; x.lineJoin = 'round'; x.strokeStyle = 'rgba(0,0,0,.85)'; x.strokeText(text, 256, 50); x.fillStyle = '#ffdc96'; x.fillText(text, 256, 50); this.tex.needsUpdate = true; } this.s.position.copy(pos); this.s.position.y += 0.1; const k = Math.max(0.5, Math.min(1.2, dist)); this.s.scale.set(0.3 * k, 0.056 * k, 1); this.s.visible = true; }
  hide() { this.s.visible = false; }
}

export const NOTES = {
  pass: { pos: [2.3, 0.773, 3.68], ry: 0.12, text: 'NATTPASS 14/11 1974\nGråvikens sanatorium\n\nVid strömavbrott:\n1. Sätt tre säkringar i elskåpet. Elcentralen ligger längst bort i korridoren.\n2. Dra ner huvudspaken. Då går hissen.\n3. Starta reservverket i källaren. Först då släpper ellåset på ytterdörren.\n\nReservsäkringar finns i badet, på barnavdelningen och i kapellet.\n\nKapellet är låst. Kirurgen har nyckeln i operationssalen.\n\n/ Föreståndaren' },
  journal: { pos: [5.55, 0.745, 7.25], ry: 1.4, text: 'JOURNAL 0317\nElsa L., 31 år\n\n3/9  Patienten sover inte. Står upp hela nätterna med ansiktet mot väggen.\n\n19/9  Syster Britt svär på att patienten flyttar sig när ingen ser på. Vi satte en vakt vid sängen.\n\n20/9  Vakten blinkade.' },
  britt: { pos: [9.15, 0.61, 15.1], ry: 0.3, hand: true, text: 'Hon går bara när det är mörkt eller när man vänder ryggen till.\n\nLys på henne. Backa undan. Till slut ger hon sig av.\n\nSpring inte i onödan, hon hör det.\n\nOch spara på batteriet.\n\n/ Britt' },
  barn: { pos: [21.2, 0.608, 15.62], ry: -0.3, hand: true, text: 'tant Elsa sjunger för oss när lampan är släckt\n\nhon säger att hon letar efter nån som kan stanna\n\nhon säger att det är du' },
  bat: { pos: [6.62, 1.092, 13.1], ry: 1.5, text: '14/11 kl. 01.50\n\nAlla patienter är flyttade till fastlandet.\n\nUtom en.\n\nHon stod i korridoren när sista båten gick, och ingen ville gå in och hämta henne.\n\nLås dörrarna. Lämna ljuset på.' },
  holm: { pos: [7.75, 0.785, 45.28], ry: 2.9, hand: true, text: 'De sa att jag skulle titta på henne hela natten.\n\nJag blinkade. Bara en gång.\n\nNär jag såg upp satt hon på golvet hos flickan, och det var för sent för alla.\n\nNu behöver jag inga ögon.\nJag hör dig ändå.\n\n/ Holm' },
  liggare: { pos: [22.55, 0.945, 42.2], ry: -1.4, text: 'BÅRHUSET\nLiggare 1974\n\n20/9  Maj Lindgren, 4 år. Lunginflammation. Avled kl. 03.10. Ingen satt hos henne.\n\nMellersta raden, fjärde facket från vänster.\n\nNamnbandet ligger kvar. Modern har bett om det varje dag.\n\nModern: Elsa Lindgren, sal A.' },
  verk: { pos: [2.62, 0.892, 54.62], ry: 3.0, text: 'RESERVVERKET\n\n1. Öppna oljekranen på tanken i förrådet. Följ det röda röret.\n2. Sätt startveven i verket.\n3. Veva tills det går av sig självt.\n\nVeven är borta igen. Holm tar den och lägger den ifrån sig: i cellen, i elterapin, i bårhuset.\n\nVEVA INTE OM HAN ÄR NÄRA. DET HÖRS I HELA KÄLLAREN.' },
  brev: { pos: [10.35, 0.803, 45.42], ry: 3.3, hand: true, text: 'Till den som kommer hit\n\nElsa är inte ond. Hon ville sitta hos Maj, och vi band fast henne i sängen.\n\nHon letar inte efter dig. Hon letar efter sin flicka.\n\nLägg något av Majs i hennes säng på barnavdelningen. Den med röd filt, vid väggen.\n\n/ Britt' },
};
