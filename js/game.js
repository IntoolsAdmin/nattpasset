import * as THREE from '../vendor/three.min.js';
import { makeMaterials, canvasTex } from './textures.js';
import { audio } from './audio.js';
import { buildLevel, ROOMS } from './level.js';
import { Monster } from './monster.js';
import { makeCellar } from './kallarspel.js';
import { Post } from './post.js';
import { VrMenu } from './vrmeny.js';
import { fuseMesh, batteryMesh, keyMesh, phoneBase, handset, lampMesh, musicBox, lever as leverMesh, torchMesh, handMesh, Watch, noteMesh, Hud, Label, NOTES } from './props.js';

const $ = id => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a), P2 = Math.PI / 2;
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// ---------- Inställningar
const app = window.nattApp; // finns bara i Windowsprogrammet
const framed = (() => { try { return self !== top; } catch { return true; } })(), quest = /OculusBrowser|Quest/i.test(navigator.userAgent), touchy = matchMedia('(pointer: coarse)').matches;
let vrOK = false, why = ''; try { vrOK = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr'); } catch { why = 'frame'; }
const ALL = [ // sista fältet: v = headset, f = skärm, a = Windowsprogrammet
  ['diff', 'Svårighet', [['lugn', 'Lugn'], ['normal', 'Normal'], ['mard', 'Mardröm']], 'vfa'],
  ['move', 'Förflyttning', [['smooth', 'Gå mjukt'], ['tele', 'Teleport']], 'v'],
  ['turn', 'Vridning', [['smooth', 'Mjuk'], ['fast', 'Mjuk, snabb'], ['slow', 'Mjuk, långsam'], ['snap', 'Stegvis']], 'v'],
  ['vig', 'Tunnelseende i rörelse', [[true, 'På'], [false, 'Av']], 'v'],
  ['seat', 'Spelar', [[false, 'Stående'], [true, 'Sittande']], 'v'],
  ['lum', 'Ljusstyrka', [[0.8, 'Mörk'], [1, 'Normal'], [1.45, 'Ljus']], 'vfa'],
  ['gfx', 'Grafik', [['hi', 'Hög'], ['lo', 'Låg']], 'fa'],
  ['sens', touchy ? 'Titthastighet' : 'Mushastighet', [[0.6, 'Låg'], [1, 'Normal'], [1.6, 'Hög']], 'fa'],
  ['full', 'Visas i', [[true, 'Helskärm'], [false, 'Fönster']], 'a'],
  ['soft', 'Blinkande ljus', [[false, 'Fullt'], [true, 'Dämpat']], 'vfa'],
  ['mic', 'Mikrofon', [[false, 'Av'], [true, 'Holm hör dig']], framed ? '' : 'vfa'], // inbäddade sidor får aldrig använda mikrofonen
];
const OPTS = ALL.filter(o => o[3].includes(app ? 'a' : vrOK ? 'v' : 'f') || (vrOK && !quest && !app && o[3].includes('f'))), BOPTS = vrOK && !app ? ALL.filter(o => o[3].includes('v')) : OPTS;
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* lagring saknas */ } } };
const set = { diff: 'normal', move: 'smooth', turn: 'smooth', vig: true, soft: false, seat: false, sens: 1, full: true, lum: 1, gfx: touchy ? 'lo' : 'hi', ...store.get('nattpasset'), mic: false };
if (set.v !== 3) { set.v = 3; set.turn = 'smooth'; } // stegvis vridning var förvalt i äldre versioner och upplevdes som hack
const stat = { ends: [], best: {}, notes: 0, ...store.get('nattpasset-stat') };
const optText = o => o[2].find(v => v[0] === set[o[0]])?.[1] ?? o[2][0][1];
let onSet = [];
function cycle(o) {
  const i = o[2].findIndex(v => v[0] === set[o[0]]); set[o[0]] = o[2][(i + 1) % o[2].length][0]; const { mic, ...keep } = set; store.set('nattpasset', keep); onSet.forEach(f => f());
  if (o[0] === 'mic') { if (!mic) audio.micOff(); else { audio.init(); audio.micOn().then(ok => { if (ok) return; set.mic = false; onSet.forEach(f => f()); $('note').textContent = 'Mikrofonen är inte tillgänglig här. Spelet fungerar lika bra utan.'; if (G.xr) hud.say('Mikrofonen är inte tillgänglig.', 3, { now: true }); }); } }
}
for (const o of OPTS) { const b = document.createElement('button'), s = document.createElement('span'), v = document.createElement('b'); b.type = 'button'; s.textContent = o[1]; b.append(s, v); b.onclick = () => cycle(o); onSet.push(() => { v.textContent = optText(o); }); $('set').append(b); }
onSet.forEach(f => f());
if (app) { app.setFull(set.full); onSet.push(() => app.setFull(set.full)); app.onFull(v => { if (v !== set.full) cycle(ALL.find(o => o[0] === 'full')); }); }

// ---------- Rendering
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
const scene = new THREE.Scene(); renderer.setClearColor(0, 1); scene.fog = new THREE.FogExp2(0x020304, 0.075);
const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.05, 60); camera.rotation.order = 'YXZ';
const rig = new THREE.Group(); rig.add(camera); scene.add(rig);
addEventListener('resize', () => { if (renderer.xr.isPresenting) return; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

const hemi = new THREE.HemisphereLight(0x6d86a0, 0x2a2620, 0.5); scene.add(hemi);
const pool = [0, 1].map(() => { const l = new THREE.PointLight(0xffffff, 0, 8, 2); scene.add(l); return l; });
const spot = new THREE.SpotLight(0xffe2b4, 0, 20, 0.66, 0.6, 1.6); scene.add(spot, spot.target);
spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = 0.12; spot.shadow.camera.far = 20; spot.shadow.bias = -0.0012; spot.shadow.normalBias = 0.012;
spot.map = canvasTex(256, 256, (x, w) => { // reflektorns ojämna ljuskägla
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); for (let i = 0; i <= 32; i++) { const o = i / 32, v = Math.round(255 * Math.max(0, Math.exp(-((o / 0.5) ** 1.9)) - 0.03 * o)); g.addColorStop(o, `rgb(${v},${v * 0.975 | 0},${v * 0.93 | 0})`); } x.fillStyle = g; x.fillRect(0, 0, w, w); // jämnt fall till svart, inga ringar och ingen kant
});

// Damm och hölje runt huvudet (toning och tunnelseende)
const DN = 220, dustG = new THREE.BufferGeometry(); dustG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DN * 3).map(() => Math.random() * 5), 3));
const dust = new THREE.Points(dustG, new THREE.ShaderMaterial({
  uniforms: { t: { value: 0 }, c: { value: V() }, p: { value: V() }, f: { value: V(0, 0, -1) }, k: { value: 0 }, lin: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'uniform float t,k;uniform vec3 c,p,f;varying float a;void main(){vec3 q=position+vec3(sin(t*.13+position.y*4.)*.4,-t*.018,cos(t*.11+position.x*5.)*.4);q=mod(q-c+2.5,5.)-2.5+c;vec3 d=q-p;float l=length(d);a=k*smoothstep(.88,.97,dot(d/l,f))*smoothstep(4.5,.6,l)*smoothstep(.12,.4,l);vec4 m=viewMatrix*vec4(q,1.);gl_PointSize=clamp(5.5/-m.z,1.,7.);gl_Position=projectionMatrix*m;}',
  fragmentShader: 'varying float a;uniform float lin;void main(){float r=length(gl_PointCoord-.5);vec3 c=vec3(1.,.9,.72)*a*smoothstep(.5,.1,r)*.55;gl_FragColor=vec4(mix(c,c*c,lin),1.);}' })); dust.frustumCulled = false; scene.add(dust);
const veil = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 16), new THREE.ShaderMaterial({
  uniforms: { f: { value: 1 }, v: { value: 0 }, w: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, side: THREE.BackSide,
  vertexShader: 'varying vec3 d,w0;void main(){d=position;w0=mat3(modelMatrix)*position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 d,w0;uniform float f,v,w;void main(){float a=acos(clamp(-normalize(d).z,-1.,1.)),h=normalize(w0).y;vec3 c=mix(vec3(.96,.74,.52),vec3(.34,.47,.6),smoothstep(-.02,.62,h));c=mix(c,vec3(.07,.1,.12),smoothstep(-.03,-.16,h));gl_FragColor=vec4(c*w,max(f,smoothstep(.36,.74,a)*v));}' })); veil.renderOrder = 990; veil.frustumCulled = false; camera.add(veil);
const fade = { v: 1, to: 1, sp: 2 }; let vig = 0;

// ---------- Värld
$('load').firstChild.style.width = '6%'; const ljud = audio.load();
await Promise.all(['40px "Reenie Beanie"', '40px "Special Elite"', '500 40px "Barlow Condensed"', '700 40px "Barlow Condensed"'].map(f => document.fonts.load(f, 'Åäö').catch(() => 0)));
const mats = await makeMaterials(p => { $('load').firstChild.style.width = 10 + p * 70 + '%'; });
const L = buildLevel(mats, scene), mon = new Monster(mats, scene), hud = new Hud(camera), label = new Label(scene), watch = new Watch(mats);
const lampOf = id => L.lamps.find(l => l.id === id), tubes = L.lamps.filter(l => l.id === 'tube'), doorOf = id => L.doors.find(d => d.id === id);
$('load').firstChild.style.width = '92%';

const hands = {}; for (const s of ['left', 'right']) { const g = new THREE.Group(), h = { side: s, g, mesh: handMesh(mats, s), pos: V(), fwd: V(0, 0, -1), vel: V(), was: V(), seen: false, sq: false, tr: false, held: null, btn: null, src: null }; g.add(h.mesh); g.visible = false; rig.add(g); hands[s] = h; }
const eye = { side: 'eye', pos: V(), fwd: V(), held: null, g: new THREE.Group() }; camera.add(eye.g); // "handen" på skärm

const FRESH = { fuses: 0, placed: 0, key: false, bat: 1, torchOn: true, half: false, power: false, fin: false, valve: 0, vev: false, vevIn: false, gen: 0, band: false, peace: false, zone: 'up', deaths: 0 };
const G = { mode: 'menu', xr: false, t: 0, torch: null, start: 0, read: new Set(), ...FRESH }, NOTE_N = Object.keys(NOTES).length;
const head = { pos: V(), fwd: V(0, 0, -1), up: V(0, 1, 0), yaw: 0 };

// ---------- Föremål
const things = [];
const add = (o) => { o.r ??= 0.16; o.on ??= () => true; things.push(o); return o; };
const glintTex = canvasTex(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,226,170,1)'); g.addColorStop(0.25, 'rgba(255,200,120,.35)'); g.addColorStop(1, 'rgba(255,180,90,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
const glint = (p, s = 0.16) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); m.position.copy(p); m.scale.setScalar(s); m.position.y += 0.02; scene.add(m); return m; };
const pickup = (id, mesh, x, y, z, rot, text, fn, r = 0.17) => {
  mesh.position.set(x, y, z); mesh.rotation.set(...rot); scene.add(mesh); const home = { p: mesh.position.clone(), q: mesh.quaternion.clone() }, gl = glint(home.p);
  const o = add({ id, pos: home.p, r, label: text, mesh, gl, taken: false, on: () => !o.taken && (o.need?.() ?? true), grab(h) { o.taken = true; gl.visible = false; hold(h, o); fn(o); }, drop() { mesh.visible = false; scene.add(mesh); }, reset(si) { if (o.spots) { o.si = si ?? (Math.random() * o.spots.length | 0); const [px, py, pz, ...r] = o.spots[o.si]; home.p.set(px, py, pz); home.q.setFromEuler(new THREE.Euler(...r)); gl.position.set(px, py + 0.02, pz); } o.taken = false; gl.visible = true; mesh.visible = true; scene.add(mesh); mesh.position.copy(home.p); mesh.quaternion.copy(home.q); } }); return o;
};
function hold(h, o) { give(h, o.mesh, h === eye ? [0.12, -0.16, -0.42] : [0, -0.005, -0.045], o.heldRot); }
// Lägger en sak i handen. I VR flyger den dit på ett ögonblick, så att det syns vad du tog även på håll.
const flying = [];
function give(h, m, p, r = [0, 0, 0]) {
  h.g.attach(m); const a = m.position.clone(), qa = m.quaternion.clone(); m.position.set(...p); m.rotation.set(...r); if (h === eye) return;
  for (let i = flying.length; i--;) if (flying[i].m === m) flying.splice(i, 1); flying.push({ m, g: h.g, t: 0, a, qa, b: m.position.clone(), qb: m.quaternion.clone() }); m.position.copy(a); m.quaternion.copy(qa);
}
function fly(dt) { for (let i = flying.length; i--;) { const f = flying[i]; f.t = Math.min(1, f.t + dt / 0.14); if (f.m.parent === f.g) { const k = f.t * f.t * (3 - 2 * f.t); f.m.position.lerpVectors(f.a, f.b, k); f.m.quaternion.slerpQuaternions(f.qa, f.qb, k); } if (f.t >= 1 || f.m.parent !== f.g) flying.splice(i, 1); } }

// Ficklampa
const torch = torchMesh(mats); torch.position.set(2.72, 0.797, 3.8); torch.rotation.y = 1.9; scene.add(torch);
const torchGl = glint(V(2.72, 0.82, 3.8), 0.24);
function giveTorch(h) {
  G.torch = h; h.g.add(torch); if (h === eye) torch.position.set(0.24, -0.23, -0.42); else torch.position.set(0, 0, -0.02); torch.rotation.set(0, 0, 0); torchGl.visible = false;
  if (h !== eye) { const o = hands[h.side === 'left' ? 'right' : 'left']; o.g.add(watch.g); watch.g.position.set(0, 0.045, 0.135); }
}
add({ id: 'torch', pos: V(2.72, 0.8, 3.8), r: 0.2, label: 'Ta ficklampan', on: () => !G.torch, grab(h) {
  giveTorch(h); audio.click(); buzz(h, 0.5, 60); G.keepHeld = true; if (ev.phone === 2) { ev.tip = true; return; } if (!ev.lampOut) killDesk(1.4); torchTip(); // mitt i samtalet får lampan och råden vänta
} });
const torchTip = () => { hud.say(G.xr ? 'Avtryckaren tänder och släcker ficklampan.' : 'F tänder och släcker ficklampan.', 4); hud.say('Hitta tre säkringar: badet, barnavdelningen, kapellet.', 5); };

// Säkringar, nyckel, batterier
const fuseFx = { bath() { if (items.fBath.pos.x > 21.5) audio.splash(items.fBath.pos); }, child() { ev.music = 0.8; }, chapel() { ev.chapel = 1.6; } };
const gotFuse = k => () => { G.fuses++; audio.pick(); hud.say(G.fuses < 3 ? `Säkring ${G.fuses} av 3.` : 'Alla tre. Ta dem till elcentralen.', 3.5, { now: true }); fuseFx[k](); if (G.fuses + G.placed === 1) director.wake(k === 'child' ? 9 : 5); save(); };
const items = {
  fBath: pickup('fBath', fuseMesh(mats), 22.15, 0.53, 3.35, [1.3, 0.4, 0.5], 'Ta säkringen', gotFuse('bath'), 0.22),
  fChild: pickup('fChild', fuseMesh(mats), 21.72, 0.63, 15.5, [P2, 0, 0.6], 'Ta säkringen', gotFuse('child')),
  fChapel: pickup('fChapel', fuseMesh(mats), 26.5, 0.975, 2.92, [P2, 0, 1.2], 'Ta säkringen', gotFuse('chapel')),
  key: pickup('key', keyMesh(mats), 15.95, 0.878, 4.02, [0, 0.8, 0], 'Ta kapellnyckeln', () => { G.key = true; audio.pick(); hud.say('Kapellnyckeln.', 2.5, { now: true }); save(); }),
};
[[10.35, 1.18, 7.35], [10.1, 0.67, 16.15], [6.7, 1.115, 14.4], [28.45, 0.882, 11.05], [18.32, 0.955, 6.42], [7.25, 0.8, 45.42], [3.45, 0.9, 54.5], [22.55, 0.965, 41.55]].forEach(([x, y, z], i) => pickup('b' + i, batteryMesh(mats), x, y, z, [P2, 0, i], 'Ta batterier', () => { G.bat = Math.min(1, G.bat + 0.4); audio.pick(); hud.say('Nya batterier.', 2, { now: true }); }));
// Gömställena slumpas varje omgång
items.fBath.spots = [[22.15, 0.53, 3.35, 1.3, 0.4, 0.5], [20.5, 0.27, 3.2, P2, 0, 0.7], [18.33, 0.955, 5.28, P2, 0, 0.3]];
items.fChild.spots = [[21.72, 0.63, 15.5, P2, 0, 0.6], [18.3, 0.555, 15.75, P2, 0, 1], [16.5, 1.03, 12.18, P2, 0, 0.2], [22.5, 0.555, 11.55, P2, 0, 0.5]];
items.fChapel.spots = [[26.5, 0.975, 2.92, P2, 0, 1.2], [24.5, 0.49, 5.26, P2, 0, 1.4], [28.7, 0.49, 6.2, P2, 0, 0.4]];
items.key.spots = [[15.95, 0.878, 4.02, 0, 0.8, 0], [14.2, 0.955, 4.62, 0, 2, 0], [17.58, 0.92, 5.38, 0, 1, 0]];
for (const o of things) if (o.mesh) o.heldRot = o.id === 'key' ? [0, 0, P2] : [0, 0, 0];

// Lappar: läs i handen, läggs tillbaka när du släpper
for (const [k, n] of Object.entries(NOTES)) {
  const m = noteMesh(n), p = V(...n.pos), back = () => { scene.add(m); m.position.copy(p); m.rotation.set(-P2, 0, n.ry); }; back();
  add({ id: 'n_' + k, pos: p, r: 0.2, label: 'Läs lappen', mesh: m, isNote: true, grab(h) { G.read.add(k); audio.paper(); give(h, m, h === eye ? [0, 0, -0.36] : [h.side === 'left' ? 0.1 : -0.1, 0.13, -0.06], [h === eye ? 0 : -0.5, 0, 0]); m.material.emissiveIntensity = 0.16; }, drop() { audio.paper(); m.material.emissiveIntensity = 0.02; back(); }, reset() { back(); } });
}

// Telefon, skrivbordslampa, speldosa
const pb = phoneBase(mats); pb.position.set(1.86, 0.765, 3.62); pb.rotation.y = 0.25; scene.add(pb);
const hs = handset(mats), hsHome = () => { scene.add(hs); hs.position.set(1.86, 0.868, 3.56); hs.rotation.set(0, 0.25, 0); }; hsHome();
const dl = lampMesh(mats); dl.position.set(2.08, 0.765, 3.36); dl.rotation.y = 0.2; scene.add(dl);
const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd9a0, fog: false })); bulb.position.set(2.13, 1.18, 3.47); scene.add(bulb); lampOf('desk').pos.set(2.15, 1.12, 3.52);
// Telefonen ringer tills du svarar. Luren sitter kvar i handen även om du släpper knappen, och bryts samtalet
// ringer de upp igen och fortsätter där de slutade. ev.phone: 0 tyst, 1 ringer, 2 samtal, 3 klart
let line = null, lineV = null; const cradle = V(1.86, 0.87, 3.56), CALL = 11.4;
add({ id: 'phone', pos: cradle, r: 0.2, get label() { return ev.phone === 2 ? 'Lägg på' : 'Svara'; }, on: () => ev.phone === 1 || ev.phone === 2,
  can: (h, d) => ev.phone === 1 || (h === ev.ph && G.t - ev.ansT > 1.5 && (h === eye || (ev.away && d < 0.2))),
  grab(h) { G.keepHeld = true; if (ev.phone === 2) { hangUp(); return; } ev.phone = 2; ev.ph = h; ev.ansT = G.t; ev.away = false; ev.call ??= 0; if (h === eye) give(h, hs, [-0.3, -0.2, -0.4], [0, 0.3, 1.2]); else give(h, hs, [0, 0, -0.02], [0, 0, P2]); hud.clear(); audio.handset(head.pos, true); line = audio.line(head.pos); },
  reset() { line?.stop(); lineV?.stop?.(); line = lineV = null; hsHome(); } });
function hangUp(why = 'Samtalet bröts. De ringer upp igen.') {
  hsHome(); audio.handset(cradle); line?.stop(); lineV?.stop?.(); line = lineV = null; ev.ph = null;
  if (ev.call < CALL - 0.4) { const i = LINES.findIndex(([t, , d]) => ev.call < t + d - 0.3); ev.call = LINES[i < 0 ? 2 : i][0] - 0.5; ev.phone = 1; ev.ringT = 2.5; if (why) hud.say(why, 3, { now: true }); if (ev.tip) { ev.tip = false; if (!ev.lampOut) killDesk(1.4); torchTip(); } return; }
  ev.phone = 3; if (!ev.lampOut) killDesk(0.5); if (ev.tip) { ev.tip = false; torchTip(); }
}
const mb = musicBox(mats); mb.position.set(21.45, 0.6, 15.72); mb.rotation.y = Math.PI + 0.3; scene.add(mb);

// Ljusen på altaret
const wax = new THREE.Group(), flames = []; for (const [x, z, h] of [[-0.62, -0.1, 0.24], [-0.5, 0.06, 0.15], [0.52, 0.02, 0.2], [0.66, -0.12, 0.28], [0.38, -0.16, 0.12]]) {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, h, 12), new THREE.MeshPhongMaterial({ color: 0xd8ccb0, emissive: 0x3a1c08 })); c.position.set(26.5 + x, 0.945 + h / 2, 2.72 + z); wax.add(c);
  const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintTex, color: 0xffc070, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); f.position.set(26.5 + x, 0.985 + h, 2.72 + z); f.scale.set(0.1, 0.16, 1); wax.add(f); flames.push(f);
} scene.add(wax);

// Elskåp och huvudspak
const slots = [26.2, 26.5, 26.8].map(x => { const m = fuseMesh(mats); m.position.set(x, 1.45, 16.27); m.scale.setScalar(1.25); m.visible = false; scene.add(m); return m; });
add({ id: 'box', pos: V(26.5, 1.45, 16.24), r: 0.42, get label() { return G.fuses > 0 ? 'Sätt i säkring' : 'Elskåp'; }, on: () => G.placed < 3, grab(h) {
  if (!G.fuses) { audio.click(); hud.say(`Det saknas ${3 - G.placed === 1 ? 'en säkring' : 3 - G.placed === 2 ? 'två säkringar' : 'tre säkringar'}.`, 3, { now: true }); return; }
  G.fuses--; slots[G.placed].visible = true; G.placed++; audio.fuse(this.pos); buzz(h, 0.7, 70); if (G.placed === 3) hud.say('Dra ner huvudspaken.', 4, { now: true }); save();
} });
const lev = leverMesh(mats); lev.position.set(27.45, 1.4, 16.36); scene.add(lev); let levA = 0; const levPos = V();
const setLever = a => { levA = a; lev.rotation.x = 0.95 - a * 1.9; levPos.set(27.45, 1.4 + Math.sin(0.95 - a * 1.9) * 0.27, 16.36 - Math.cos(0.95 - a * 1.9) * 0.27); }; setLever(0);
let levAuto = false;
add({ id: 'lever', pos: levPos, r: 0.24, label: 'Dra spaken', on: () => !G.half, grab(h) { if (G.placed < 3) { audio.clunk(levPos); hud.say('Inget händer. Säkringarna saknas.', 3, { now: true }); this.dead = true; return; } this.dead = false; this.y0 = h.pos.y + levA * 0.45; if (h === eye) levAuto = true; },
  hold(h) { if (!this.dead && !G.half && h !== eye) { setLever(clamp((this.y0 - h.pos.y) / 0.45)); if (levA > 0.93) halfOn(); } }, drop() { if (!G.half && !levAuto) setLever(0); } });
add({ id: 'exit', pos: V(4, 1.05, 16.45), r: 0.42, label: 'Ytterdörren', on: () => G.mode === 'play', grab(h) { buzz(h, 0.6, 90); if (!G.power) { audio.clunk(this.pos); audio.creak(this.pos, 0.3, 0.3); hud.say(G.half ? 'Ellåset går på reservkraften. Den startas i källaren.' : 'Ellåset är låst. Det behöver ström.', 3.5, { now: true }); } else win(); } });

// Dörrar: greppa handtaget och dra, eller klicka
const hp = V();
for (const D of L.doors) {
  D.say = () => { if (D.id === 'guard' && !G.torch) return 'Kolmörkt där ute. Ta ficklampan på skrivbordet.'; if (D.locked) return G.key ? '' : 'Låst. Kirurgen har nyckeln.'; return ''; };
  const pos = V(), upd = () => { const r = D.w - 0.12; pos.set(D.hx + Math.cos(D.angle) * r, 1.03, D.hz - D.s * Math.sin(D.angle) * r); }; D.upd = upd; upd();
  add({ id: 'd_' + D.id, pos, r: 0.24, isDoor: true, get label() { return D.locked ? (G.key ? 'Lås upp' : 'Låst') : D.angle < 0.4 ? 'Öppna' : 'Stäng'; }, grab(h) {
    const m = D.say(); if (m) { audio.clunk(pos); buzz(h, 0.4, 60); hud.say(m, 3, { now: true }); this.dead = true; return; } this.dead = false;
    if (D.locked) { D.locked = false; audio.clunk(pos); hud.say('Kapellet är upplåst.', 2.5, { now: true }); save(); }
    if (h === eye) { D.target = D.angle < 0.4 ? 1.5 : 0; audio.creak(pos); return; } D.held = true; this.off = this.ang(h) - D.angle; this.a0 = D.angle; this.moved = 0; this.last = D.angle;
  }, ang: h => Math.atan2(-(h.pos.z - D.hz) * D.s, h.pos.x - D.hx), hold(h) { if (this.dead || h === eye) return; const a = clamp(this.ang(h) - this.off, 0, D.max); D.target = a; this.moved = Math.max(this.moved, Math.abs(a - this.a0)); if (Math.abs(a - this.last) > 0.35) { this.last = a; audio.creak(pos, 0.45, 0.45); buzz(h, 0.2, 30); } },
  drop() { D.held = false; if (!this.dead && this.moved !== undefined && this.moved < 0.07) { D.target = D.angle < 0.4 ? 1.5 : 0; audio.creak(pos); } this.moved = undefined; } });
}

// Anslagstavla med inställningar, så att allt går att ändra med headsetet på
const board = document.createElement('canvas'); board.width = 640; const BR = 72, BH = 84 + BOPTS.length * BR + 14; board.height = BH; const boardT = new THREE.CanvasTexture(board); boardT.colorSpace = THREE.SRGBColorSpace;
const drawBoard = () => { const x = board.getContext('2d'); x.fillStyle = '#d6cfb4'; x.fillRect(0, 0, 640, BH); x.fillStyle = '#1b2a22'; x.fillRect(0, 0, 640, 84); x.fillStyle = '#e9e2cc'; x.textBaseline = 'middle'; x.font = '700 50px "Barlow Condensed", Arial Narrow, sans-serif'; x.fillText('Inställningar', 28, 46); BOPTS.forEach((o, i) => { const y = 84 + BR / 2 + i * BR; x.fillStyle = i & 1 ? '#cbc3a5' : '#d6cfb4'; x.fillRect(0, y - BR / 2, 640, BR); x.fillStyle = '#1b2a22'; x.font = '500 38px "Barlow Condensed", Arial Narrow, sans-serif'; x.fillText(o[1], 28, y); x.fillStyle = '#5f7a68'; x.beginPath(); x.roundRect(420, y - 28, 196, 56, 8); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 38px "Barlow Condensed", Arial Narrow, sans-serif'; x.fillText(optText(o), 518, y + 2); x.textAlign = 'left'; }); boardT.needsUpdate = true; };
drawBoard(); onSet.push(drawBoard); onSet.push(() => { rig.position.y = seatY(); });
const bm = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.72 * BH / 640), new THREE.MeshLambertMaterial({ map: boardT, color: 0x9a9a9a, emissive: 0xffffff, emissiveMap: boardT, emissiveIntensity: 0.05 })); bm.position.set(0.088, 1.42, 6.5); bm.rotation.y = P2; scene.add(bm);
BOPTS.forEach((o, i) => add({ id: 'o' + i, pos: V(0.1, 1.42 + (BH / 2 - 84 - BR / 2 - i * BR) / 640 * 0.72, 6.5 - (518 - 320) / 640 * 0.72), r: 0.045, label: '', grab(h) { cycle(o); audio.click(); buzz(h, 0.3, 30); } }));
const seatY = () => G.xr && set.seat ? 0.42 : 0;

// ---------- Teleport
const teleLine = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(40 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xffdc96, transparent: true, opacity: 0.7, fog: false })); teleLine.frustumCulled = false; teleLine.visible = false; scene.add(teleLine);
const teleRing = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.26, 32).rotateX(-P2), new THREE.MeshBasicMaterial({ color: 0xffdc96, transparent: true, opacity: 0.8, fog: false })); teleRing.visible = false; scene.add(teleRing);
const tele = { on: false, ok: false, x: 0, z: 0 };
function teleAim(h) {
  const a = teleLine.geometry.attributes.position, p = h.pos.clone(), v = h.fwd.clone().multiplyScalar(5.2); tele.ok = false; let n = 0;
  for (; n < 40; n++) { a.setXYZ(n, p.x, p.y, p.z); const q = p.clone(); p.addScaledVector(v, 0.035); v.y -= 9.8 * 0.035; if (!L.los(q.x, q.z, p.x, p.z)) { n++; break; } if (p.y <= 0.01) { a.setXYZ(n, p.x, 0.02, p.z); n++; const lz = p.z > 30 ? p.z - 38 : p.z; tele.ok = (L.nav.free(L.nav.cell(p.x, p.z)) || (p.x > 23.5 && p.x < 24.5 && lz > 10.5 && lz < 12.2 && !L.gates.some(g => g.shut && g.down === p.z > 30))) && L.los(head.pos.x, head.pos.z, p.x, p.z); break; } }
  tele.x = p.x; tele.z = p.z; a.needsUpdate = true; teleLine.geometry.setDrawRange(0, n); teleLine.visible = true; teleRing.visible = tele.ok; teleRing.position.set(p.x, 0.02, p.z); teleLine.material.color.set(tele.ok ? 0xffdc96 : 0xa03020);
}

// ---------- Kropp, vibration, belysning
function buzz(h, i = 0.4, ms = 40) { try { h?.src?.gamepad?.hapticActuators?.[0]?.pulse(i, ms)?.catch?.(() => 0); } catch { /* saknas */ } }
const buzzAll = (i, ms) => { buzz(hands.left, i, ms); buzz(hands.right, i, ms); };
function readHead() {
  rig.updateMatrixWorld(true); if (renderer.xr.isPresenting) renderer.xr.updateCamera(camera); else camera.updateMatrixWorld(true);
  const e = camera.matrixWorld.elements; head.pos.set(e[12], e[13], e[14]); head.fwd.set(-e[8], -e[9], -e[10]).normalize(); head.up.set(e[4], e[5], e[6]).normalize();
  // när man tittar rakt ner eller upp används huvudets ovansida för riktningen
  const f = Math.hypot(head.fwd.x, head.fwd.z) > 0.25 ? head.fwd : head.up.clone().multiplyScalar(head.fwd.y > 0 ? -1 : 1); head.yaw = Math.atan2(-f.x, -f.z);
}
function turnRig(a) { const c = Math.cos(a), s = Math.sin(a), x = rig.position.x - head.pos.x, z = rig.position.z - head.pos.z; rig.position.x = head.pos.x + x * c + z * s; rig.position.z = head.pos.z - x * s + z * c; rig.rotation.y += a; readHead(); }
function putPlayer(x, z, yaw) { if (!G.xr) { look.y = yaw; look.p = 0; crouch = false; camera.rotation.set(0, yaw, 0); rig.rotation.y = 0; } readHead(); if (G.xr) turnRig(angDiff(yaw, head.yaw)); rig.position.x += x - head.pos.x; rig.position.z += z - head.pos.z; rig.position.y = seatY(); readHead(); stepAcc = 0; }

const flick = { next: 8, seq: [], t: 0, off: false, k: 1 };
function updateFlicker(dt) {
  const fin = G.fin && G.mode === 'play';
  if (flick.seq.length) { flick.t -= dt; if (flick.t <= 0) { flick.seq.shift(); flick.off = flick.seq.length ? flick.seq[0][0] : false; flick.t = flick.seq[0]?.[1] ?? 0; if (flick.off && flick.seq[0][2]) onDark(); if (!flick.seq.length && !set.soft) audio.click(); } }
  else if (!fin && (flick.next -= dt) < 0) { const near = director.phase === 'hunt' && mon.root.visible && dist2D(mon.pos, head.pos) < 9; if (G.torch && !G.peace) startFlicker(near ? rnd(0.18, 0.42) : rnd(0.06, 0.16)); flick.next = near ? rnd(2.4, 5) : rnd(14, 38) * (G.bat < 0.15 ? 0.3 : 1); }
  const want = flick.off ? 0 : 1; flick.k += (want - flick.k) * (set.soft ? Math.min(1, dt * 7) : 1);
}
function startFlicker(d) { flick.seq = set.soft ? [[true, d + 0.35, true]] : [[true, 0.05], [false, 0.07], [true, 0.04], [false, 0.1], [true, d, true]]; flick.off = true; flick.t = flick.seq[0][1]; if (set.soft) onDark(); }
function onDark() { // ögonblicket då hon får röra sig fast du tittar rakt på henne
  if (G.mode === 'menu') { menuPose(); return; } if (G.mode !== 'play' || !mon.root.visible) return;
  if (ev.glimpse === 1) { ev.glimpse = 2; mon.hide(); audio.whisper(V(head.pos.x + 3, 1.6, head.pos.z), 0.3); return; }
  if (director.phase !== 'hunt') return;
  if (director.seenAcc > director.patience && dist2D(mon.pos, head.pos) > 1.4) { director.vanish(); return; }
  const d = dist2D(mon.pos, head.pos); if (d > 1.25) director.advance(Math.min(d - 1.1, 0.45 + G.collected * 0.16)); nextPose(d);
}
const dist2D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

const tPos = V(), tFwd = V(0, 0, -1), q0 = new THREE.Quaternion(); let torchK = 0, sway = null, near = 1;
let hitD = 3, aimK = 1; const DRAIN = { lugn: 0.6, normal: 1, mard: 1.35 };
function glare(dt) { // ögonen vänjer sig: lampan dämpas mot nära ytor så att inget bränner ut
  const h = Math.hypot(tFwd.x, tFwd.z) || 1e-3; let d = L.ray(tPos.x, tPos.z, tFwd.x / h, tFwd.z / h, 9) / h; if (tFwd.y < -0.02) d = Math.min(d, tPos.y / -tFwd.y); if (tFwd.y > 0.02) d = Math.min(d, (2.8 - tPos.y) / tFwd.y); if (cellar.lift.g > 0.5 && cellar.inCab()) d = Math.min(d, 0.95); hitD = d;
  if (tFwd.y < -0.3) d = Math.min(d, Math.max(0.3, (tPos.y - 0.5) / -tFwd.y)); for (const m of [mon, cellar.holm]) if (m.root.visible) d = Math.min(d, Math.max(0.5, Math.hypot(m.pos.x - tPos.x, m.pos.z - tPos.z)));
  near += (clamp((d / 2.2) ** 1.7, 0.05, 1) - near) * Math.min(1, dt * 5); return near;
}
// Åskan: ljus genom fönstren, max två blinkningar per blixt
const storm = { next: 11, t: 9, k: 0, room: 0, sil: null, n: 0 }, WINR = { corridor: 0.7, chapel: 1, lobby: 0.5, ward: 1, child: 1, guard: 0.15, archive: 0.1, op: 0.12, bath: 0.1, elec: 0.05 };
{ const t = canvasTex(128, 256, x => { x.fillStyle = '#020303'; x.filter = 'blur(2px)'; x.beginPath(); x.ellipse(64, 40, 17, 24, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(44, 40); x.quadraticCurveTo(34, 90, 30, 112); x.lineTo(98, 112); x.quadraticCurveTo(94, 90, 84, 40); x.fill(); x.beginPath(); x.moveTo(26, 256); x.quadraticCurveTo(20, 110, 40, 92); x.lineTo(88, 92); x.quadraticCurveTo(108, 110, 102, 256); x.fill(); for (const s of [-1, 1]) { x.lineWidth = 9; x.strokeStyle = '#020303'; x.beginPath(); x.moveTo(64 + s * 34, 112); x.lineTo(64 + s * 46, 70); x.lineTo(64 + s * 44, 34); x.stroke(); for (let i = -2; i < 3; i++) { x.lineWidth = 2.4; x.beginPath(); x.moveTo(64 + s * 44, 36); x.lineTo(64 + s * 44 + i * 4, 16 + Math.abs(i) * 3); x.stroke(); } } });
  storm.sil = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.5), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, depthWrite: false })); storm.sil.visible = false; L.up.add(storm.sil); }
function strike(sil) {
  storm.t = 0; storm.n++; const w = L.windows.map(w => { const h = w.d === 'h', x = h ? w.at : w.c, z = h ? w.c : w.at; return { w, x, z, h, d: Math.hypot(x - head.pos.x, z - head.pos.z) }; }).sort((a, b) => a.d - b.d); storm.w = w[0]; const delay = rnd(0.35, 2.6); storm.boom = delay; storm.far = delay / 2.6;
  const c = w.find(q => q.d < 9 && L.los(head.pos.x, head.pos.z, q.x + (q.h ? 0 : q.w.inward * 0.3), q.z + (q.h ? q.w.inward * 0.3 : 0))); storm.show = null;
  if (c && G.mode === 'play' && !G.peace && (sil ?? (storm.n > 2 && Math.random() < 0.3))) { const q = c.w; storm.sil.position.set(c.x - (c.h ? 0 : q.inward * 0.07), q.y0 + 0.72, c.z - (c.h ? q.inward * 0.07 : 0)); storm.sil.rotation.y = c.h ? (q.inward < 0 ? Math.PI : 0) : q.inward * P2; storm.show = true; }
}
function updateStorm(dt) {
  if (G.zone === 'down') { if ((storm.next -= dt) < 0) { storm.next = rnd(25, 60); audio.thunder(1); } storm.k = 0; return; }
  if ((storm.next -= dt) < 0) { storm.next = rnd(17, 46); strike(); } storm.t += dt; const t = storm.t, sw = (a, b) => t > a && t < b ? 1 - (t - a) / (b - a) : 0; storm.k = set.soft ? Math.min(1, t / 0.25) * Math.max(0, 1 - t / 1.3) * 0.5 : Math.max(sw(0, 0.1), 0.85 * sw(0.17, 0.62)); if (G.peace) storm.k *= 0.3;
  if (storm.boom > 0 && (storm.boom -= dt) <= 0) audio.thunder(storm.far); const k = storm.k; storm.sil.visible = !!storm.show && k > 0.12; L.skyMat.color.setScalar(1 + k * 4.5); L.patchMat.color.setRGB(0.012 + k * 0.42, 0.025 + k * 0.5, 0.042 + k * 0.62); L.skyMat.userData.t.value = G.t; storm.room = WINR[G.mode === 'menu' ? 'corridor' : L.roomAt(head.pos.x, head.pos.z)] ?? 0;
}
function updateLights(dt) {
  if (G.mode === 'menu') { tPos.set(9.2, 1.35, 9.7); tFwd.set(1, -0.02 + Math.sin(G.t * 0.5) * 0.02, -0.07 + Math.sin(G.t * 0.37) * 0.03).normalize(); torchK = flick.k; }
  else {
    torch.updateWorldMatrix(true, false); torch.getWorldPosition(tPos); torch.getWorldQuaternion(q0); const f = V(0, 0, -1).applyQuaternion(q0);
    if (G.torch === eye) { sway ??= f.clone(); sway.lerp(f, Math.min(1, dt * 14)).normalize(); tFwd.copy(sway); } else tFwd.copy(f);
    const b = G.bat > 0.25 ? 1 : 0.42 + G.bat * 2.3; torchK = G.torch && G.torchOn ? b * flick.k : 0;
    if (G.torch && G.torchOn && G.mode === 'play') G.bat = Math.max(0, G.bat - dt / 440 * (DRAIN[set.diff] ?? 1));
  }
  spot.position.copy(tPos).addScaledVector(tFwd, 0.12); spot.target.position.copy(tPos).addScaledVector(tFwd, 5); spot.target.updateMatrixWorld(); aimK += (0.3 + 0.7 * clamp((hitD - 0.5) / 3.7, 0, 1) - aimK) * Math.min(1, dt * 7); spot.intensity = 64 * torchK * aimK * glare(dt); // dämpas nära ytor så att inget bränner ut
  const u = dust.material.uniforms; u.t.value = G.t; u.c.value.copy(head.pos); u.p.value.copy(tPos); u.f.value.copy(tFwd); u.k.value = torchK; torch.lens.material.color.setRGB(1, 0.92, 0.76).multiplyScalar(0.06 + torchK * 1.6);
  // de två närmaste tända lamporna får ljuskällorna
  const riding = cellar.lift.busy && cellar.lift.ph === 'move', l = L.lamps.filter(l => l.on && l.k > 0.02 && (!riding || l.id === 'cab' || l.id === 'mellan')).map(l => [l, l.pos.distanceTo(head.pos)]).sort((a, b) => a[1] - b[1]);
  pool.forEach((p, i) => { const e = l[i]; if (!e || e[1] > e[0].dist + 7) { p.intensity = 0; return; } const [m, d] = e; p.position.copy(m.pos); p.color.copy(m.color); p.distance = m.dist; p.intensity = m.power * m.k * clamp((m.dist + 7 - d) / 4) * (m.flick ? 0.82 + 0.18 * Math.sin(G.t * 11) * Math.sin(G.t * 7.3) : 1); });
  if (storm.k > 0.02 && storm.w && storm.w.d < 11 && storm.room > 0.1) { const p = pool[1], w = storm.w; p.position.set(w.x + (w.h ? 0 : w.w.inward * 0.5), 1.9, w.z + (w.h ? w.w.inward * 0.5 : 0)); p.color.setHex(0xa8c8ff); p.distance = 13; p.intensity = storm.k * 26; }
  if (G.mode === 'dead') { // kallt ljus rakt i ansiktet på den som tog dig
    spot.intensity *= 0.15; const p = pool[0], t = ev.dieT; p.position.copy(head.pos).addScaledVector(head.up, 0.16).addScaledVector(head.fwd, -0.02); p.color.setHex(0xdfe8ee); p.distance = 4; p.intensity = t < 1.25 ? (set.soft ? 0.5 : 0.44 + Math.random() * 0.24) * (killer === mon ? 1.2 : 2) : 0; pool[1].intensity = 0;
  }
  flames.forEach((f, i) => { f.visible = lampOf('altar').on; f.scale.set(0.09, 0.15 + Math.sin(G.t * 9 + i * 2) * 0.018, 1); }); bulb.material.color.setHex(lampOf('desk').on ? 0xffd9a0 : 0x2a241c);
}

// ---------- Syns hon?
const chest = V(), toM = V();
function monsterSeen() {
  if (!mon.root.visible) return false; chest.set(mon.pos.x, 1.25, mon.pos.z); toM.copy(chest).sub(head.pos); const d = toM.length(); toM.divideScalar(d); mon.inView = false;
  const half = G.xr ? 0.87 : Math.min(1.1, Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.max(1, camera.aspect)) + 0.06);
  if (Math.acos(clamp(toM.dot(head.fwd), -1, 1)) > half + 0.16 / d) return false;
  const px = -toM.z * 0.2, pz = toM.x * 0.2; if (!L.los(head.pos.x, head.pos.z, mon.pos.x, mon.pos.z) && !L.los(head.pos.x, head.pos.z, mon.pos.x + px, mon.pos.z + pz) && !L.los(head.pos.x, head.pos.z, mon.pos.x - px, mon.pos.z - pz)) return false;
  mon.inView = true; if (flick.off || fin.dark) return false; if (d < 2.3) return true;
  if (storm.k > 0.35 && storm.room > 0.6) return true;
  if (torchK > 0.15) { const a = chest.clone().sub(tPos), l = a.length(); if (l < 17 && a.dot(tFwd) / l > 0.86) return true; }
  return L.lamps.some(m => m.on && m.k > 0.3 && m.pos.distanceTo(chest) < m.dist * 0.65 && L.los(m.pos.x, m.pos.z, mon.pos.x, mon.pos.z));
}
function nextPose(d) { const p = d < 2.2 ? ['lunge', 'reach', 'lunge', 'back'] : d < 5 ? ['reach', 'peek', 'tilt', 'lunge', 'cover'] : ['idle', 'tilt', 'peek', 'idle', 'cover', 'back']; let n; do n = p[Math.random() * p.length | 0]; while (n === mon.current); mon.pose(n); }

// ---------- Regissören: växlar mellan lugn och jakt
const ev = {}, fin = { dark: false, t: 0, grace: 0 };
const EPACE = { lugn: 0.78, normal: 1, mard: 1.24 }, CLOSE = { lugn: 5, normal: 3.8, mard: 2.7 };
const director = {
  phase: 'dormant', timer: 0, seenAcc: 0, unseen: 0, patience: 9, hunt: 0, stall: 0, tick: 0, stepA: 0, closeT: 0, lastSting: -9, sound: 0, floodT: 0,
  reset() { this.phase = 'dormant'; this.timer = this.seenAcc = this.unseen = this.hunt = this.stall = this.closeT = 0; this.lastSting = -9; },
  wake(s) { if (ev.glimpse < 2) { ev.glimpse = 2; mon.hide(); } this.phase = 'calm'; this.timer = s; },
  spawn(minD = 7, maxD = 15) {
    const n = L.nav; n.flood(head.pos.x, head.pos.z); const c = [];
    for (let k = 0; k < 500; k++) { const i = Math.random() * n.NX * 60 | 0; // bara övre planet
      if (n.blocked[i] || n.dist[i] < minD || n.dist[i] > maxD) continue; const [x, z] = n.pos(i); if (L.roomAt(x, z) === 'guard') continue; const dx = x - head.pos.x, dz = z - head.pos.z, d = Math.hypot(dx, dz), ahead = (dx * head.fwd.x + dz * head.fwd.z) / d, vis = L.los(head.pos.x, head.pos.z, x, z); if (vis && ahead > 0.3) continue; c.push([ahead + (vis ? 0.4 : 0) + Math.random() * 0.8, x, z]); if (c.length > 24) break; }
    if (!c.length) return false; c.sort((a, b) => a[0] - b[0]); const [, x, z] = c[0]; mon.show(x, z, 'idle'); mon.faceTo(head.pos.x, head.pos.z);
    this.phase = 'hunt'; this.seenAcc = 0; this.unseen = 0; this.hunt = 0; this.closeT = 0; this.patience = rnd(7, 12); this.stall = 1.2; Math.random() < 0.5 ? audio.rattle(V(x, 1.6, z), 1) : audio.whisper(V(x, 1.6, z), 0.7); return true;
  },
  vanish() { mon.hide(); this.phase = 'calm'; this.timer = Math.max(9, rnd(20, 36) - G.collected * 5); audio.whisper(V(mon.pos.x, 1.6, mon.pos.z), 0.5); ev.relief = 2; },
  // går en sträcka längs avståndsfältet, öppnar dörrar i vägen
  advance(len) {
    const n = L.nav, p = mon.pos; let left = len;
    while (left > 0.001) {
      const d = dist2D(p, head.pos); if (d < 0.62) break; let tx, tz;
      if (d < 1.3 && L.los(p.x, p.z, head.pos.x, head.pos.z)) { tx = head.pos.x; tz = head.pos.z; }
      else { let c = n.cell(p.x, p.z); if (!n.free(c)) c = n.nearest(p.x, p.z); let b = c, bd = n.dist[c]; const i = c % n.NX; for (const o of [1, -1, n.NX, -n.NX, n.NX + 1, n.NX - 1, -n.NX + 1, -n.NX - 1]) { const a = c + o; if (a < 0 || a >= n.blocked.length || n.blocked[a] || Math.abs(a % n.NX - i) > 1) continue; if (Math.abs(o) > 2 && (n.blocked[c + Math.sign(o) * n.NX] || n.blocked[c + (o - Math.sign(o) * n.NX)])) continue; if (n.dist[a] < bd) { bd = n.dist[a]; b = a; } } if (b === c || bd > 1e8) break;[tx, tz] = n.pos(b); }
      const dx = tx - p.x, dz = tz - p.z, l = Math.hypot(dx, dz); if (l < 1e-4) break; const s = Math.min(left, l, 0.12), nx = p.x + dx / l * s, nz = p.z + dz / l * s;
      const D = L.doors.find(D => Math.abs(D.angle) < 0.6 && nx > D.box.x0 - 0.1 && nx < D.box.x1 + 0.1 && Math.abs(nz - D.hz) < 0.4 && (p.z - D.hz) * (head.pos.z - D.hz) <= 0.35); if (D && !D.held) { if (D.locked) break; D.target = 1.45; audio.creak(V((D.box.x0 + D.box.x1) / 2, 1.2, D.hz), 1, 1.3); this.stall = 1.1; break; }
      p.x = nx; p.z = nz; left -= s; this.stepA += s; if (this.stepA > 0.52) { this.stepA = 0; audio.bare(p, len > 0.3); }
    }
    mon.faceTo(head.pos.x, head.pos.z);
  },
  update(dt) {
    if (G.zone === 'down' || G.peace) return; if (this.phase === 'calm') { if (!ev.busy) this.timer -= dt * (player.running ? 2 : 1); if (this.timer <= 0) { if (!this.spawn()) this.timer = 2; } audio.tension(0.15); return; }
    if (this.phase !== 'hunt') { audio.tension(0); return; }
    const seen = monsterSeen(), d = dist2D(mon.pos, head.pos), fi = G.fin; this.hunt += dt; this.d = d; if ((this.floodT -= dt) <= 0) { this.floodT = 0.25; L.nav.flood(head.pos.x, head.pos.z); }
    audio.tension(clamp(1.1 - d / 10)); this.stall -= dt;
    if (seen) {
      if (this.unseen > 1 && d < 5.5 && G.t - this.lastSting > 6) { this.lastSting = G.t; audio.sting(clamp(1.25 - d / 7, 0.35, 1)); buzzAll(0.9, 160); flick.next = Math.min(flick.next, rnd(1.2, 2.4)); }
      this.unseen = 0; this.seenAcc += dt; this.closeT = d < 1.45 ? this.closeT + dt : Math.max(0, this.closeT - dt); if (this.closeT > (CLOSE[set.diff] ?? 3.8) && !fi) return caught();
      if ((this.sound -= dt) < 0 && d < 4) { audio.breath(mon.headPos(), 0.55); this.sound = rnd(2.4, 4); } return;
    }
    this.unseen += dt; if (!fi && this.seenAcc > this.patience && this.unseen > 0.6 && !mon.inView && d > 1.5) return this.vanish();
    if (!fi && this.hunt > 85 && !mon.inView && d > 4) return this.vanish();
    if (d < 0.98 && this.unseen > 0.55 && !flick.off && L.los(mon.pos.x, mon.pos.z, head.pos.x, head.pos.z)) return caught();
    if ((this.sound -= dt) < 0) { d < 3.2 ? audio.breath(mon.headPos(), 0.9) : Math.random() < 0.7 ? audio.rattle(mon.headPos(), 1) : audio.whisper(mon.headPos(), 0.6); this.sound = d < 3.2 ? 2 : rnd(4, 9); }
    if (this.stall > 0 || flick.off && !fi) return; const pd = L.nav.dist[L.nav.cell(mon.pos.x, mon.pos.z)] ?? d;
    let v = (fi ? 2.4 : (0.8 + G.collected * 0.15) * (pd > 8 ? 1.8 : d < 2.8 ? 0.5 : 1) * (player.running ? 1.3 : crouch ? 0.85 : 1)) * (EPACE[set.diff] ?? 1);
    this.tick += dt; const T = mon.inView ? 0.34 : 0.1; if (this.tick >= T) { const s = Math.min(this.tick, 0.5); this.tick = 0; this.advance(v * s); if (mon.inView || Math.random() < 0.06) nextPose(d); }
  },
};

// ---------- Händelser
function resetEv() { for (const k in ev) delete ev[k]; Object.assign(ev, { phone: 0, ringT: 3, call: 0, ph: null, ringAt: -9, glimpse: 0, music: 0, chapel: 0, amb: 9, lampOut: false, dieT: 0, winT: 0, drip: 2, rings: 0, relief: 0, busy: false }); fin.dark = false; fin.t = 0; fin.grace = 0; }
function killDesk(delay) { ev.lampOut = true; ev.deskT = delay; }
const LINES = [[0.8, '– Vaktrummet? Strömmen är bruten i hela huset.', 3.4], [4.6, '– Elsa är inte i sin säng.', 2.8], [8, '– Titta inte bort från henne. Vad du än gör, titta inte b', 3.6]];
function updateEvents(dt) {
  const room = L.roomAt(head.pos.x, head.pos.z);
  if (ev.phone <= 1 && G.half) ev.phone = 3; // för sent: strömmen är redan tillbaka
  if (ev.phone <= 1) {
    const here = room === 'guard'; if ((ev.ringT -= dt) < 0 && (here || (!G.collected && G.zone === 'up'))) { // hörs ut i korridoren tills du hittat något
      ev.phone = 1; ev.rings++; ev.ringAt = G.t; audio.ring(V(1.86, 0.85, 3.6)); ev.ringT = here ? 3.4 : 7.5;
      if (here && ev.rings % 4 === 1 && !hud.cur) { hud.say(G.xr ? 'Svara: peka på luren och tryck på greppknappen.' : touchy ? 'Titta på telefonen och tryck på Ta.' : 'Titta på telefonen och tryck E.', 5); if (G.xr && ev.rings === 1) hud.say('B eller Y öppnar menyn.', 4); }
    } if (ev.phone === 1) hs.position.y = 0.868 + (G.t - ev.ringAt < 1.4 ? Math.abs(Math.sin(G.t * 60)) * 0.003 : 0);
  }
  if (ev.phone === 2) { const a = ev.call; ev.call += dt; for (const [t, s, d] of LINES) if (a < t && ev.call >= t) { hud.say(s, d, { now: true }); hs.getWorldPosition(hp); lineV = audio.voice(s, hp, d); } hs.getWorldPosition(hp); line?.move(hp); audio.move(lineV, hp); if (ev.ph !== eye && ev.ph.pos.distanceTo(cradle) > 0.35) ev.away = true; if (ev.call > CALL) hangUp(); else if (dist2D(head.pos, cradle) > 2.8) hangUp('Sladden räcker inte längre. De ringer upp igen.'); }
  if (ev.deskT > 0 && (ev.deskT -= dt) <= 0) { lampOf('desk').on = false; audio.buzz(lampOf('desk').pos); audio.slam(V(12, 1.5, 9)); if (!G.torch) hud.say('Ta ficklampan på skrivbordet.', 4); }
  // första skymten: någon står i månljuset längst bort
  if (ev.glimpse === 0 && G.torch && room === 'corridor') { ev.glimpse = 1; ev.gT = 5.5; mon.show(27.9, 9.3, 'idle'); mon.faceTo(0, 9.3); }
  if (ev.glimpse === 1) { const look1 = head.fwd.x > 0.75 && room === 'corridor'; if (look1) ev.gT -= dt; if ((ev.gT < 0 || head.pos.x > 11) && !flick.seq.length) { audio.sting(0.45); startFlicker(0.4); } if (room !== 'corridor' && !look1 && G.t > 0) { ev.glimpse = 2; mon.hide(); } }
  if (ev.music > 0 && (ev.music -= dt) <= 0) { ev.musicEnd = audio.musicbox(mb.position) || 12; }
  if (ev.musicEnd > 0) { ev.musicEnd -= dt; mb.children[0].parent.rotation.y += dt * 0.02; if (ev.musicEnd <= 0) audio.whisper(V(18, 1.5, 12), 0.7); }
  if (ev.chapel > 0 && (ev.chapel -= dt) <= 0) { lampOf('altar').on = false; const D = doorOf('chapel'); audio.breath(null, 0.8); if (head.pos.z < 7 && !D.held) { D.target = 0; D.slam = true; } ev.ch2 = 2.5; }
  if (ev.ch2 > 0 && (ev.ch2 -= dt) <= 0 && room === 'chapel' && director.phase !== 'hunt') { // hon sitter redan bakom dig
    const x = head.pos.x > 26.5 ? 24.6 : 28.4; L.nav.flood(head.pos.x, head.pos.z); mon.show(26.5, 7, 'cover'); const vis = monsterSeen(); if (vis || dist2D(mon.pos, head.pos) < 3) mon.hide(); else { director.phase = 'hunt'; Object.assign(director, { seenAcc: 0, unseen: 1.5, hunt: 0, closeT: 0, patience: rnd(6, 9), stall: 3 }); mon.faceTo(head.pos.x, head.pos.z); audio.rattle(V(26.5, 1.6, 7), 1.2); } void x; }
  if (levAuto) { setLever(clamp(levA + dt * 1.9)); if (levA >= 1) { levAuto = false; halfOn(); } }
  if (ev.peaceT !== undefined) updatePeace(dt); if (G.zone === 'down') return; rooms(dt, room);
  // husets egna ljud
  if ((ev.amb -= dt) < 0 && !G.peace) {
    ev.amb = rnd(9, 24); const a = rnd(0, 6.3), pt = r => V(head.pos.x + Math.cos(a) * r, rnd(0.5, 2.8), head.pos.z + Math.sin(a) * r), p = pt(rnd(5, 10)), far = pt(rnd(9, 13)), n = G.fuses + G.placed;
    const alt = [() => audio.creak(p, 0.7), () => audio.creak(p, 0.5), () => audio.bang(p), () => { audio.bare(p); setTimeout(() => audio.bare(p), 420); setTimeout(() => audio.bare(p), 800); }, () => audio.knock(far), () => audio.gust()];
    if (n) alt.push(() => audio.whisper(p, 0.35), () => audio.scrape(far)); if (n && !G.fin && G.t > (ev.song ?? 0)) alt.push(...Array(3).fill(() => { ev.song = G.t + 100; ev.amb += 8; Math.random() < 0.6 ? audio.hum(far) : audio.cry(far); })); // hon nynnar eller gråter någonstans i huset
    alt[Math.random() * alt.length | 0]();
  }
  if ((ev.drip -= dt) < 0) { ev.drip = rnd(1.2, 3.4); if (head.pos.x > 13) audio.drip(V(20.5, 0.7, 3.1)); }
}
const sees = (x, y, z, cos = 0.55) => { hp.set(x - head.pos.x, y - head.pos.y, z - head.pos.z); const d = hp.length(); return hp.dot(head.fwd) / d > cos && L.los(head.pos.x, head.pos.z, x, z); };
function rooms(dt, room) {
  // liket under lakanet: när du sett det och vänt dig bort är sängen tom
  if (L.body.visible) { const b = L.body.position, d = Math.hypot(b.x - head.pos.x, b.z - head.pos.z), s = sees(b.x, 0.8, b.z, 0.72); if (s && d < 4.2) ev.bodySeen = (ev.bodySeen || 0) + dt; if (ev.bodySeen > 1.1 && !sees(b.x, 0.8, b.z, 0.2) && (ev.bodyT = (ev.bodyT || 0) + dt) > 1.4) { L.body.visible = false; audio.creak(b, 0.9, 0.7); for (let i = 0; i < 5; i++) setTimeout(() => audio.bare(V(b.x - 0.4 - i * 0.35, 0.1, 14.2 - i * 0.5)), 700 + i * 330); } }
  if (room !== 'child' && Math.abs(head.pos.x - 19.5) > 5) return;
  // dockorna följer dig, men aldrig när du ser på
  for (const g of L.dolls) if (!sees(g.position.x, g.position.y + 0.25, g.position.z)) g.rotation.y = Math.atan2(head.pos.x - g.position.x, head.pos.z - g.position.z);
  if (room === 'child') { if (ev.rock === undefined) ev.rock = 1; } if (items.fChild.taken && ev.rock > 0 && ev.rock < 2) ev.rock = 2.4;
  if (ev.rock > 0) { ev.rock = Math.max(0, ev.rock - dt * 0.11); const p = Math.sin(G.t * 3.1); L.horse.rotation.x = p * 0.13 * Math.min(1, ev.rock); if ((ev.rockT = (ev.rockT || 0) - dt) < 0) { ev.rockT = 1.01; audio.creak(L.horse.position, 0.28 * Math.min(1, ev.rock), 0.35); } }
}
function halfOn() { // säkringarna räcker till hissen, men inte till ellåset
  if (G.half) return; G.half = true; setLever(1); audio.clunk(levPos, true); audio.powerUp(); buzzAll(1, 260); mon.hide(); cellar.power(); if (!G.torch) return;
  hud.say('Hissen har ström, men ellåset är dött.', 3.5, { now: true }); hud.say('Reservverket finns i källaren.', 4); director.wake(rnd(11, 18)); save();
}
function finale() { G.fin = true; director.phase = 'final'; fin.t = 3; fin.grace = 3.4; fin.dark = false; tubes.forEach(l => { l.on = true; l.k = 0; }); audio.powerUp(); lampOf('exit').power = 4; hud.say('Ytterdörren är öppen. Spring till entrén!', 4, { now: true }); if (G.band) hud.say('Eller ge Elsa det hon letar efter.', 4); }
// Namnbandet i rätt säng: hon får frid
function peace() {
  G.peace = true; G.fin = false; ev.peaceT = 0; mon.hide(); director.phase = 'peace'; fin.dark = false; flick.seq = []; flick.off = false; audio.tension(0); const o = things.find(o => o.id === 'band'); scene.add(o.mesh); o.mesh.position.set(16.93, 0.6, 15.42); o.mesh.rotation.set(0, 0.5, 0); o.mesh.visible = true; tubes.forEach(l => { l.on = false; }); L.tubeMat.color.setHex(0x15171a); hud.clear(); save();
}
function updatePeace(dt) {
  const a = ev.peaceT, t = ev.peaceT += dt, at = x => a < x && t >= x; if (at(0.9)) ev.lull = audio.lullaby(mb.position); if (at(2.4)) { flick.seq = [[true, set.soft ? 0.9 : 0.6]]; flick.off = true; flick.t = flick.seq[0][1]; }
  if (at(2.7)) { const c = [[18.75, 14.75], [16.55, 14.1], [17.9, 13.5]].sort((p, q) => Math.abs(Math.hypot(p[0] - head.pos.x, p[1] - head.pos.z) - 1.9) - Math.abs(Math.hypot(q[0] - head.pos.x, q[1] - head.pos.z) - 1.9))[0]; mon.show(...c, 'tilt'); mon.faceTo(17, 15.8); }
  if (at(4)) hud.say('Hon ser dig inte längre. Hon ser på sängen.', 4.5, { mid: false }); if (at(10.6)) { audio.voice('sov nu', mon.headPos(), 1.6, { pitch: 205, phone: false, vol: 0.5 }); hud.say('– Sov nu.', 2.6); }
  if (at(14)) { flick.seq = [[true, set.soft ? 1.1 : 0.8]]; flick.off = true; flick.t = flick.seq[0][1]; } if (at(14.4)) { mon.hide(); hud.say('Huset är tyst. Gå hem.', 4.5); lampOf('exit').power = 4; }
}
function updateFinale(dt) {
  if (!G.fin || G.zone === 'down') return; if (fin.grace > 0) { fin.grace -= dt; if (fin.grace <= 0 && G.mode === 'play') { if (director.spawn(3, 6.5)) { director.stall = 0.8; audio.scream(); } else fin.grace = 0.4; } }
  fin.t -= dt; if (fin.t < 0) { fin.dark = !fin.dark; fin.t = fin.dark ? rnd(0.35, 0.8) : rnd(0.7, 1.9); if (fin.dark) { audio.buzz(V(head.pos.x + 1, 2.8, 9.3)); if (mon.root.visible) nextPose(dist2D(mon.pos, head.pos)); } }
  const w = fin.dark ? 0 : 1, sp = set.soft ? 3 : 30; tubes.forEach((l, i) => { const f = set.soft ? 1 : Math.random() < 0.06 ? 0.5 : 1; l.k += (w * f * (i === 3 ? 0.4 : 1) - l.k) * Math.min(1, dt * sp); }); const k = tubes[0].k; L.tubeMat.color.setRGB(0.08 + k * 1.1, 0.09 + k * 1.2, 0.1 + k * 1.3); flick.k = fin.dark ? (set.soft ? 0.35 : 0) : 1;
}

let killer = mon;
function caught(who = mon) {
  if (G.mode !== 'play') return; killer = who; G.mode = 'dead'; G.deaths++; ev.dieT = 0; dropAll(); hud.clear(); if (who !== mon) mon.hide(); who.pose('grab'); who.root.visible = true; who === mon ? audio.scream() : (audio.holm(null, 'roar'), audio.scream()); buzzAll(1, 900); teleLine.visible = teleRing.visible = false; label.hide(); audio.chase(0);
}
function updateDead(dt) {
  ev.dieT += dt; const t = ev.dieT, y = head.yaw, m = killer, d = (m === mon ? 0.78 : 0.84) - Math.min(0.3, t * 0.9), j = set.soft ? 0.004 : 0.014;
  if (t < 1.25) { m.root.position.set(head.pos.x - Math.sin(y) * d + rnd(-j, j), 0, head.pos.z - Math.cos(y) * d + rnd(-j, j)); m.faceTo(head.pos.x, head.pos.z); m.root.position.y = 0; const h = m.headPos(hp); m.root.position.x += head.pos.x - Math.sin(y) * d - h.x + rnd(-j, j); m.root.position.z += head.pos.z - Math.cos(y) * d - h.z + rnd(-j, j); m.root.position.y = head.pos.y - 0.02 - h.y; m.neck.rotation.z = 0.2 + Math.sin(t * 38) * (set.soft ? 0.03 : 0.13); }
  if (t > 1.05) { fade.to = 1; fade.sp = 9; } if (t > 1.7 && !ev.dieMsg) { ev.dieMsg = true; m.hide(); hud.say(m === mon ? (G.deaths === 1 ? 'Hon tog dig. Släpp henne inte med blicken.' : 'Hon tog dig igen.') : 'Holm hörde dig. Smyg, och stå still när han lyssnar.', 2.6, { now: true, mid: true }); }
  if (t > 4.1) { ev.dieMsg = false; m.root.position.y = 0; G.mode = 'play'; G.bat = Math.max(G.bat, 0.5); fade.to = 0; fade.sp = 1.4; if (G.zone === 'down') cellar.respawn(true); else if (G.fin) { putPlayer(24, 11.5, 0); director.phase = 'final'; fin.grace = 4; fin.t = 2; fin.dark = false; } else { putPlayer(2.5, 5.6, Math.PI); director.wake(rnd(14, 22)); } }
}
function win() {
  if (G.mode !== 'play') return; G.mode = 'won'; $('st').hidden = true; ev.winT = 0; mon.hide(); director.phase = 'dormant'; dropAll(); audio.slam(V(4, 1, 16.6)); audio.dawn(); audio.tension(0); fade.to = 1; fade.sp = 1.1; veil.material.uniforms.w.value = 1; label.hide(); fin.dark = false;
  const s = Math.round(G.t - G.start), T = s => `${s / 60 | 0} min ${s % 60} s`, id = G.peace ? 'frid' : 'vakt', best = stat.best[set.diff], first = !stat.ends.includes(id); if (first) stat.ends.push(id); if (!best || s < best) stat.best[set.diff] = s; stat.notes = Math.max(stat.notes, G.read.size); store.set('nattpasset-stat', stat); store.set('nattpasset-spar', null); showStat(); hud.clear(); const say = (t, d) => hud.say(t, d, { mid: true });
  if (G.peace) { say('Regnet har slutat. Det ljusnar.', 3.4); say('Elsa och Maj Lindgren ligger begravda bredvid varandra på Gråvikens kyrkogård.', 5.5); say('Någon har lagt en röd filt där.', 4); } else { say('Morgonluft.', 2.5); say('Skiftbyte kl. 06.00. Ny nattvakt från i kväll: du.', 4.5); say('I ett fönster på barnavdelningen står någon kvar och letar.', 4.5); }
  say(`Slut ${G.peace ? 2 : 1} av 2: ${G.peace ? 'Förlåten' : 'Ny nattvakt'}`, 4.5); say(`${T(s)}${!best || s < best ? ', din bästa tid' : ''}. Tagen ${G.deaths} ${G.deaths === 1 ? 'gång' : 'gånger'}. ${G.read.size} av ${NOTE_N} lappar lästa.`, 6); say(G.xr ? 'Tryck på avtryckaren för att spela igen.' : touchy ? 'Tryck för att spela igen.' : 'Klicka för att spela igen.', 1e6);
}

// ---------- Källaren
const cellar = makeCellar({ G, L, V, rnd, clamp, set, audio, hud, head, ev, flick, director, mon, add, pickup, mats, scene, buzz, buzzAll, putPlayer, rig, lampOf, caught, save: () => save(), dist2D, eye, readHead, touchy, finale, peace, give });

// ---------- Autospar vid varje framsteg
const SAVED = ['fuses', 'placed', 'key', 'bat', 'half', 'power', 'valve', 'vev', 'vevIn', 'band', 'deaths', 'zone'];
function save() { if (G.mode !== 'play' || !G.torch || cellar.lift.busy && cellar.lift.ph !== 'open' || G.peace) return; const o = { v: 2, t: Math.round(G.t - G.start), read: [...G.read], items: {}, diff: set.diff, open: !doorOf('chapel').locked, ev: { sheet: ev.sheet ? 2 : 0, knock: ev.knock, throwHint: ev.throwHint, body: L.body.visible } }; for (const k of SAVED) o[k] = G[k]; if (o.valve < 1) o.valve = 0; o.call = ev.phone === 3 ? null : ev.call; for (const i of things) if (i.gl) o.items[i.id] = [i.taken, i.si]; store.set('nattpasset-spar', o); G.prog = G.t; }
function load(o) {
  for (const k of SAVED) G[k] = o[k] ?? FRESH[k]; G.read = new Set(o.read); G.start = G.t - o.t; for (const i of things) if (i.gl && o.items[i.id]) { const [t, si] = o.items[i.id]; i.reset(si); if (t) { i.taken = true; i.mesh.visible = i.gl.visible = false; } }
  Object.assign(ev, { phone: o.call == null || G.half ? 3 : 1, call: o.call ?? 0, ringT: 4, glimpse: 2, lampOut: true, sheet: o.ev.sheet || undefined, knock: o.ev.knock, throwHint: o.ev.throwHint }); L.body.visible = o.ev.body; if (!L.body.visible) ev.bodyT = 9; lampOf('desk').on = false; if (o.items.fChapel?.[0]) lampOf('altar').on = false; doorOf('chapel').locked = !o.open; slots.forEach((s, i) => { s.visible = i < G.placed; }); if (G.half) setLever(1); giveTorch(G.xr ? hands.right : eye);
  if (G.zone === 'down') G.placeAt = [24, 49.4, 0]; else if (G.half) G.placeAt = [24, 11.5, 0]; cellar.restore(); if (G.zone === 'down') cellar.respawn(); else if (G.power) { finale(); fin.grace = 5; } else if (G.collected) director.wake(rnd(16, 24)); hud.say(goal(), 5);
}
// Vad ska göras nu? Visas i pausen och som påminnelse om man kört fast
function goal() {
  if (G.peace) return 'Gå ut genom ytterdörren.'; if (!G.torch) return ev.phone === 1 ? 'Svara i telefonen. Ta sedan ficklampan på skrivbordet.' : 'Ta ficklampan på skrivbordet.';
  if (!G.half) return G.placed === 3 ? 'Dra ner huvudspaken i elcentralen.' : G.collected < 3 ? `Hitta säkringarna, ${G.collected} av 3: ${[['fBath', 'badet'], ['fChild', 'barnavdelningen'], ['fChapel', 'kapellet']].filter(([k]) => !items[k].taken).map(a => a[1]).join(', ')}.` : 'Sätt säkringarna i elskåpet längst bort i korridoren.';
  if (G.power) return G.zone === 'down' ? 'Ta hissen upp.' : G.band ? 'Spring till ytterdörren. Eller lägg namnbandet i Majs säng.' : 'Spring till ytterdörren i entrén.';
  if (G.zone === 'up') return 'Ta hissen ner till källaren.'; if (G.valve < 1) return 'Öppna oljekranen i förrådet. Följ det röda röret.'; if (!G.vev) return 'Hitta startveven i cellen, elterapin eller bårhuset.'; return G.vevIn ? 'Veva igång reservverket.' : 'Sätt veven i reservverket.';
}

// ---------- Start och omstart
const collectedDesc = { get() { return this.half ? 3 : this.fuses + this.placed; }, set() {}, configurable: true }; Object.defineProperty(G, 'collected', collectedDesc);
function dropAll() { if (ev.phone === 2) hangUp(''); for (const h of [hands.left, hands.right, eye]) if (h.held) { const o = h.held; h.held = null; o.drop?.(h); } }
function newGame(from = null) {
  dropAll(); Object.assign(G, FRESH, { start: G.t, mode: 'play', prog: G.t, placeAt: null }); G.read = new Set(); if (G.torch) { scene.add(torch); torch.position.set(2.72, 0.797, 3.8); torch.rotation.set(0, 1.9, 0); G.torch = null; torchGl.visible = true; watch.g.removeFromParent(); }
  L.lamps.forEach(l => { l.on = l.startOn; l.k = 1; }); things.forEach(o => o.reset?.()); L.body.visible = true; L.horse.rotation.x = 0; L.dolls.forEach(g => { g.rotation.y = g.home; }); slots.forEach(s => { s.visible = false; }); cullT = 0; setLever(0); levAuto = false; lampOf('exit').power = 1.6; L.tubeMat.color.setHex(0x15171a); L.doors.forEach(D => { D.angle = D.target = D.start; D.locked = D.startLocked; D.slam = false; });
  mon.hide(); mon.root.position.y = 0; director.reset(); resetEv(); cellar.reset(); flick.seq = []; flick.off = false; flick.k = 1; flick.next = 25; hud.clear(); veil.material.uniforms.w.value = 0; fade.v = 1; fade.to = 0; fade.sp = 0.7; crouch = false; if (from) { load(from); if (G.xr) hud.say('B eller Y öppnar menyn.', 4); } G.place = 3;
}
function menuPose() { const d = rnd(13.4, 15.4); mon.show(d, rnd(8.9, 9.7), ['idle', 'tilt', 'peek', 'cover', 'back', 'reach'][Math.random() * 6 | 0]); mon.faceTo(9, 9.5); }
function toMenu() { G.mode = 'menu'; dropAll(); cellar.reset(); audio.chase(0); audio.tension(0); showStat(); $('st').hidden = true; label.hide(); hud.clear(); veil.material.uniforms.w.value = 0; L.lamps.forEach(l => { l.on = l.startOn; }); L.tubeMat.color.setHex(0x15171a); fin.dark = false; rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); camera.position.set(8.6, 1.55, 9.45); camera.rotation.set(0, -P2 + 0.34, 0); fade.v = 1; fade.to = 0; fade.sp = 1; mon.root.position.y = 0; menuPose(); flick.next = 3; $('menu').hidden = false; $('x').hidden = $('touch').hidden = true; for (const h of Object.values(hands)) h.g.visible = false; torch.visible = !G.torch; }
function begin(xr) { G.xr = xr; torch.visible = true; audio.init(); $('menu').hidden = true; $('x').hidden = xr; $('touch').hidden = xr || !touchy; camera.position.set(0, xr ? 1.6 : 1.64, 0); camera.rotation.set(0, 0, 0); if (G.torch) { scene.add(torch); } $('st').hidden = xr; const sv = useSave ? store.get('nattpasset-spar') : null; if (sv?.diff) { set.diff = sv.diff; onSet.forEach(f => f()); } newGame(sv?.v === 2 ? sv : null); }

// ---------- Greppa och släppa
// Lösa saker går att ta en bit ifrån: nära handen räcker det att vara i närheten, längre bort pekar du.
const isItem = o => o.item ??= !!o.mesh || o.id === 'torch' || o.id === 'phone';
function nearest(h) {
  let b = null, bd = 1e9; for (const o of things) {
    if (!o.on() || (o.isNote && o.mesh.parent !== scene && o.mesh.parent !== L.down)) continue; const dx = o.pos.x - h.pos.x, dy = o.pos.y - h.pos.y, dz = o.pos.z - h.pos.z, d = Math.hypot(dx, dy, dz); let s = 1e9;
    if (o.can ? !o.can(h, d) : h === ev.ph && h !== eye) continue; const it = isItem(o), al = dx * h.fwd.x + dy * h.fwd.y + dz * h.fwd.z, off = Math.sqrt(Math.max(0, d * d - al * al));
    if (h === eye) { if (d < 2.1 && al > 0 && off < o.r * 0.8 + (it ? 0.09 : 0.05) * d) s = off + d * 0.12; } else if (d < o.r + (it ? 0.11 : o.r < 0.1 ? 0 : 0.04)) s = it ? d - 0.08 : d;
    else if (al > 0 && al < (it ? 2.2 : 1.1) && off < (it ? 0.1 + 0.1 * al : Math.min(0.13, o.r))) s = 0.45 + off * 1.5 + al * 0.3; if (o === h.near) s -= 0.06; // det du redan siktar på sitter kvar
    if (s < bd && (d < 0.35 || L.los(h.pos.x, h.pos.z, o.pos.x, o.pos.z, it) || o.isDoor || o.thru || ['exit', 'box', 'lever'].includes(o.id))) { bd = s; b = o; }
  } return b;
}
function press(h, btn) {
  if (G.mode === 'won') { if (ev.winT > (G.peace ? 13 : 11)) newGame(); return true; } if (G.mode !== 'play' || h.held) return false; const o = nearest(h) ?? (h.near?.on() && (h.near.can?.(h, h.pos.distanceTo(h.near.pos)) ?? h !== ev.ph) ? h.near : null); if (!o) return false; h.near = null;
  h.btn = btn; h.held = o; G.keepHeld = false; o.grab(h); buzz(h, 0.45, 35); if (G.keepHeld) { h.held = null; } return true;
}
function release(h) { if (h.held) { const o = h.held; h.held = null; o.drop?.(h); } }
function toggleTorch() { if (!G.torch || G.mode !== 'play') return; G.torchOn = !G.torchOn; audio.click(); }

// ---------- Styrning
const keys = {}, look = { y: 0, p: 0 }, player = { running: false }, touch = { mx: 0, my: 0, run: false }; let crouch = false, crouchK = 0, loud = 0, stepAcc = 0, snapReady = true;
addEventListener('keydown', e => { if (e.repeat) return; keys[e.code] = true; if (G.mode === 'menu' || G.xr) return; if (e.code === 'KeyE') useEye(); if (e.code === 'KeyF') toggleTorch(); if (e.code === 'KeyC' && G.mode === 'play') crouch = !crouch; if (e.code === 'Tab') { e.preventDefault(); if (G.mode === 'play') hud.say(goal(), 4, { now: true }); } if (e.code === 'Escape') pause(); });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
function useEye() { if (eye.held) { release(eye); return; } press(eye); const o = eye.held; if (o && !o.isNote && !o.keep && !o.auto && o.id !== 'phone') { if (o.mesh) setTimeout(() => { if (eye.held === o) release(eye); }, 700); else release(eye); } }
addEventListener('mousemove', e => { if (document.pointerLockElement && G.mode !== 'menu') { const k = 0.0022 * set.sens; look.y -= e.movementX * k; look.p = clamp(look.p - e.movementY * k, -1.45, 1.45); } });
$('c').addEventListener('mousedown', () => { if (G.xr || G.mode === 'menu' || touchy) return; if (!document.pointerLockElement) { lockMouse(); return; } useEye(); });
// Paus. Webbläsaren släpper musen på Esc och nekar ny låsning i drygt en sekund, därför flera försök.
let lockN = 0;
async function lockMouse() { const n = ++lockN; for (let i = 0; i < 8 && n === lockN && !document.pointerLockElement; i++) { try { await $('c').requestPointerLock(); return; } catch { await new Promise(r => setTimeout(r, 300)); } } }
function pause() { if (G.paused || G.xr || G.mode === 'menu') return; G.paused = true; lockN++; audio.suspend(); document.exitPointerLock?.(); $('goal').textContent = G.mode === 'play' ? goal() : ''; $('pause').hidden = false; $('x').hidden = true; $('res').focus(); }
function unpause() { G.paused = false; $('pause').hidden = true; }
$('res').onclick = () => { unpause(); $('x').hidden = false; audio.resume(); last = performance.now(); if (!touchy) lockMouse(); };
$('home').onclick = () => { unpause(); toMenu(); };
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) pause(); });
{ // pekskärm: vänster halva går, höger halva tittar
  const ids = {}; const c = $('c'); c.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || G.mode === 'menu') return; if (G.mode === 'won') { press(eye); return; } ids[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, l: e.clientX < innerWidth / 2 }; });
  c.addEventListener('pointermove', e => { const t = ids[e.pointerId]; if (!t) return; if (t.l) { touch.mx = clamp((e.clientX - t.x0) / 60, -1, 1); touch.my = clamp((e.clientY - t.y0) / 60, -1, 1); touch.run = Math.hypot(e.clientX - t.x0, e.clientY - t.y0) > 105; } else { look.y -= (e.clientX - t.x) * 0.0055; look.p = clamp(look.p - (e.clientY - t.y) * 0.0055, -1.45, 1.45); } t.x = e.clientX; t.y = e.clientY; });
  for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => { if (ids[e.pointerId]?.l) { touch.mx = touch.my = 0; touch.run = false; } delete ids[e.pointerId]; }); $('tl').onclick = toggleTorch; $('tg').onclick = useEye; $('tp').onclick = pause; $('tc').onclick = () => { if (G.mode === 'play') crouch = !crouch; };
}
function walk(mx, mz, run, dt) {
  const l = Math.hypot(mx, mz), low = G.xr ? !set.seat && head.pos.y - rig.position.y < 1.18 : crouch; if (run && l > 0.3 && !G.xr) crouch = false; player.running = run && l > 0.3 && !low; const p = { x: head.pos.x, z: head.pos.z };
  const sp = (player.running ? 3.05 : low ? 0.95 : 1.75) * Math.min(1, l); if (l > 0.12 && G.mode === 'play') { const v = sp / l * dt, s = Math.sin(head.yaw), c = Math.cos(head.yaw); p.x += (mx * c + mz * s) * v; p.z += (-mx * s + mz * c) * v; }
  L.push(p, 0.2); const dx = p.x - head.pos.x, dz = p.z - head.pos.z; rig.position.x += dx; rig.position.z += dz; head.pos.x = p.x; head.pos.z = p.z;
  const m = l > 0.12 ? Math.hypot(dx, dz) : 0, hush = sp < 1.05, r = hush ? 1.3 : player.running ? 11 : 4.8; stepAcc += m; if (stepAcc > (player.running ? 1 : hush ? 0.55 : 0.72)) { stepAcc = 0; audio.step(player.running, L.inLift(head.pos.x, head.pos.z) ? 'metal' : ROOMS[L.roomAt(head.pos.x, head.pos.z)].snd, hush ? 0.3 : 1); loud = Math.max(loud, r / 11); cellar.hear(head.pos.x, head.pos.z, r); }
  vig += ((G.xr && set.vig ? Math.max(m > 0.001 ? 1 : 0, Math.min(0.7, Math.abs(turnV) * 0.5)) : 0) - vig) * Math.min(1, dt * 7); if (!G.xr && m > 0) bob += m * 7.5;
}
let bob = 0;
// Ett sken på det du siktar på, och i VR en svag stråle från handen när det är en bit bort
const markGl = glint(V(), 0.3), beam = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)), new THREE.LineBasicMaterial({ color: 0xffdc96, transparent: true, opacity: 0.22, fog: false, depthWrite: false })); beam.frustumCulled = false; markGl.visible = beam.visible = false; scene.add(beam);
function mark(o, h) {
  markGl.visible = !!o && isItem(o) && !(o.id === 'phone' && ev.phone === 2); if (markGl.visible) { markGl.position.copy(o.pos); markGl.position.y += 0.02; markGl.material.opacity = 0.55 + Math.sin(G.t * 7) * 0.2; }
  beam.visible = markGl.visible && h !== eye && h.pos.distanceTo(o.pos) > 0.34; if (beam.visible) { const a = beam.geometry.attributes.position; a.setXYZ(0, h.pos.x, h.pos.y, h.pos.z); a.setXYZ(1, o.pos.x, o.pos.y, o.pos.z); a.needsUpdate = true; }
}
function inputFlat(dt) {
  camera.rotation.set(look.p, look.y, 0); pad(dt); crouchK += ((crouch ? 1 : 0) - crouchK) * Math.min(1, dt * 9); camera.position.y = 1.64 - crouchK * 0.62 + Math.sin(bob) * 0.016; readHead(); eye.pos.copy(head.pos); eye.fwd.copy(head.fwd);
  const k = (a, b) => (keys[a] || keys[b] ? 1 : 0); walk(k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + touch.mx, k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp') + touch.my, !!(keys.ShiftLeft || keys.ShiftRight || gp.run || (touch.run && !crouch)), dt); touch.mx -= gp.x; touch.my -= gp.y; gp.x = gp.y = 0;
}
// Handkontroll på skärm: spakarna går och tittar, A/X tar, B hukar, Y tänder, RT springer
const gp = { x: 0, y: 0, run: false, b: [] };
function pad(dt) {
  gp.run = false; const g = navigator.getGamepads?.().find?.(g => g && g.mapping === 'standard'); if (!g) return; const dz = v => Math.abs(v) < 0.16 ? 0 : v, b = g.buttons.map(b => b.pressed), hit = i => b[i] && !gp.b[i]; gp.x = dz(g.axes[0]); gp.y = dz(g.axes[1]); touch.mx += gp.x; touch.my += gp.y; const k = 2.4 * set.sens * dt; look.y -= dz(g.axes[2]) * k; look.p = clamp(look.p - dz(g.axes[3]) * k * 0.7, -1.45, 1.45); gp.run = b[7] || b[10];
  if (hit(0) || hit(2)) { if (G.mode === 'won') press(eye); else useEye(); } if (hit(1)) crouch = !crouch; if (hit(3)) toggleTorch(); if (hit(9)) pause(); gp.b = b;
}
const mtx = new THREE.Matrix4(), scl = V(), TURN = { slow: 1.15, smooth: 1.95, fast: 2.9 }; let turnV = 0;
function evenDt(ses, dt) { const T = 1 / (ses.frameRate || 0); return isFinite(T) ? Math.min(0.05, Math.max(1, Math.round(dt / T)) * T) : dt; }
function inputXR(frame, dt) {
  const ses = renderer.xr.getSession(), ref = renderer.xr.getReferenceSpace(); readHead(); if (!ses || !ref) return; let mx = 0, mz = 0, run = false, turnTo = 0, wantMenu = false; const edges = [];
  for (const h of Object.values(hands)) h.g.visible = false;
  for (const src of ses.inputSources) {
    const h = hands[src.handedness]; if (!h || !src.gripSpace) continue; const gp = frame.getPose(src.gripSpace, ref), rp = frame.getPose(src.targetRaySpace, ref); if (!gp || !rp) continue;
    h.src = src; h.g.visible = true; mtx.fromArray(rp.transform.matrix).decompose(h.g.position, h.g.quaternion, scl); const p = gp.transform.position; h.g.position.set(p.x, p.y, p.z);
    const g = src.gamepad; if (!g) continue; const tr = (g.buttons[0]?.value ?? 0) > (h.tr ? 0.25 : 0.5), sq = (g.buttons[1]?.value ?? 0) > (h.sq ? 0.2 : 0.4), /* greppet släpper inte för en liten darrning */ ax = g.axes[2] ?? 0, ay = g.axes[3] ?? 0;
    if (tr !== h.tr) edges.push([h, 'tr', tr]); if (sq !== h.sq) edges.push([h, 'sq', sq]); h.tr = tr; h.sq = sq; h.mesh.openH.visible = !(sq || h.held || G.torch === h || ev.ph === h); h.mesh.fist.visible = !h.mesh.openH.visible;
    const by = !!g.buttons[5]?.pressed || !!g.buttons[12]?.pressed, ax2 = !!g.buttons[4]?.pressed; if (by && !h.by) wantMenu = true; if (ax2 && !h.ax && G.mode === 'play') hud.say(goal(), 4, { now: true }); h.by = by; h.ax = ax2;
    if (src.handedness === 'left') { if (set.move === 'smooth') { mx = ax; mz = ay; } if (g.buttons[3]?.pressed) h.run = true; if (Math.hypot(ax, ay) < 0.3) h.run = false; run = !!h.run; }
    else {
      if (set.turn !== 'snap') { const a = Math.abs(ax); turnTo = a > 0.15 ? -Math.sign(ax) * ((a - 0.15) / 0.85) ** 1.4 * TURN[set.turn] : 0; } else if (Math.abs(ax) > 0.65) { if (snapReady) { snapReady = false; turnRig(-Math.sign(ax) * Math.PI / 6); } } else if (Math.abs(ax) < 0.35) snapReady = true;
    }
    if (set.move === 'tele' && G.mode === 'play' && (src.handedness === 'left' || Math.abs(ax) < 0.5)) { if (ay < -0.6) { tele.on = src.handedness; } else if (tele.on === src.handedness && Math.hypot(ax, ay) < 0.35) { tele.on = false; teleLine.visible = teleRing.visible = false; if (tele.ok) { rig.position.x += tele.x - head.pos.x; rig.position.z += tele.z - head.pos.z; fade.v = Math.max(fade.v, 0.85); audio.step(false, 'lino'); readHead(); } } }
  }
  // Mjuk vridning: fart upp och ner på en tiondel, och exakt lika stora steg per visad bild även när klockan darrar
  const tdt = evenDt(ses, dt); turnV += (turnTo - turnV) * (1 - Math.exp(-tdt * (turnTo ? 13 : 20))); if (!turnTo && Math.abs(turnV) < 0.02) turnV = 0; if (turnV) turnRig(turnV * tdt);
  walk(mx, mz, run, dt); rig.updateMatrixWorld(true);
  for (const h of Object.values(hands)) if (h.g.visible) { h.g.getWorldPosition(h.pos); h.fwd.set(0, 0, -1).applyQuaternion(h.g.getWorldQuaternion(q0)); h.pos.addScaledVector(h.fwd, 0.03); if (h.seen && dt > 0.001) { const v = V().subVectors(h.pos, h.was).divideScalar(dt); h.vel.lerp(v.clampLength(0, 12), 0.55); } h.was.copy(h.pos); h.seen = true; } else { h.seen = false; h.vel.set(0, 0, 0); }
  for (const [h, b, down] of edges) {
    if (down) { if (b === 'tr' && h === G.torch && G.mode === 'play') toggleTorch(); else if (!press(h, b) && b === 'sq') h.want = 0.5; }
    else if (h.held && h.btn === b) release(h); else if (b === 'sq' && h === ev.ph && ev.away && G.t - ev.ansT > 1.5 && h.pos.distanceTo(cradle) < 0.2) hangUp();
  }
  for (const h of Object.values(hands)) if (h.want > 0) { h.want = h.sq && !h.held && h.g.visible ? h.want - dt : 0; if (h.want > 0 && nearest(h) && press(h, 'sq')) h.want = 0; } // kramade du en halv sekund för tidigt tas saken ändå
  if (tele.on) teleAim(hands[tele.on]);
  if (wantMenu) openMenu();
}
// ---------- Menyn i VR: världen står still medan den är uppe
const vrMenu = new VrMenu(rig, { opts: BOPTS, text: optText, cycle, goal: () => (G.mode === 'play' ? goal() : ''), buzz, resume: closeMenu, restart() { closeMenu(); newGame(); }, leave() { closeMenu(); renderer.xr.getSession()?.end(); } });
function openMenu() { if (vrMenu.open || G.mode === 'menu') return; G.paused = true; turnV = 0; tele.on = false; teleLine.visible = teleRing.visible = false; label.hide(); audio.suspend(); hud.m.visible = false; vrMenu.show(head); veil.material.uniforms.f.value = Math.max(0.55, fade.v); veil.material.uniforms.v.value = 0; veil.visible = true; }
function closeMenu() { if (!vrMenu.open) return; vrMenu.hide(); G.paused = false; audio.resume(); last = performance.now(); for (const h of Object.values(hands)) { h.tr = h.nowTr ?? false; if (!h.held) h.sq = h.nowSq ?? false; h.by = true; h.seen = false; } }
function menuXR(frame) {
  const ses = renderer.xr.getSession(), ref = renderer.xr.getReferenceSpace(); if (!ses || !ref || !frame) return; let close = false;
  for (const src of ses.inputSources) {
    const h = hands[src.handedness]; if (!h || !src.gripSpace) continue; const gp = frame.getPose(src.gripSpace, ref), rp = frame.getPose(src.targetRaySpace, ref); if (!gp || !rp) continue;
    h.src = src; mtx.fromArray(rp.transform.matrix).decompose(h.g.position, h.g.quaternion, scl); const o = h.g.position.clone(), p = gp.transform.position; h.g.position.set(p.x, p.y, p.z); h.g.visible = true;
    const g = src.gamepad; h.nowTr = (g?.buttons[0]?.value ?? 0) > 0.5; h.nowSq = (g?.buttons[1]?.value ?? 0) > 0.5; const by = !!g?.buttons[5]?.pressed || !!g?.buttons[12]?.pressed; if (by && !h.by) close = true; h.by = by;
    vrMenu.point(src.handedness, h, o, h.g.quaternion, h.nowTr || !!g?.buttons[4]?.pressed); if (!vrMenu.open) return;
  }
  if (close) closeMenu(); else vrMenu.update();
}

// ---------- Ljudbild och status på skärmen
const ACOU = { corridor: [0.9, 0.5], guard: [0.12, 0.5], archive: [0.2, 0.3], op: [0.75, 0.25], bath: [0.8, 0.3], chapel: [0.95, 0.95], lobby: [0.8, 0.7], ward: [0.6, 1], child: [0.4, 1], elec: [0.5, 0.35], lift: [0.05, 0.1], lift2: [0.05, 0], kulvert: [1, 0.03], iso: [0.3, 0], terapi: [0.7, 0], bar: [0.85, 0], verk: [0.6, 0], forrad: [0.3, 0], tvatt: [0.75, 0.04] }; let acou = '';
audio.blocked = p => Math.hypot(p.x - head.pos.x, p.z - head.pos.z) > 1 && !L.los(head.pos.x, head.pos.z, p.x, p.z);
function mood() {
  const r = L.roomAt(head.pos.x, head.pos.z); if (r !== acou && audio.ready) { acou = r; audio.setRoom(...ACOU[r]); }
  const H = cellar.H; if (G.zone === 'down') { audio.tension(H.on ? clamp(1.15 - H.d / 8) : 0.1); audio.chase(H.on && H.st === 'chase' ? 1 : H.on && H.st === 'rage' ? 0.6 : 0); } else audio.chase(G.fin ? 0.9 : 0);
}
let stK = ''; function status() { const b = Math.ceil(G.bat * 10), n = G.zone === 'down' ? Math.round(loud * 10) : -1, k = [b, G.collected, G.half, G.key, n, crouch, G.torch, G.vev, G.vevIn, G.band, G.peace].join(); if (k === stK) return; stK = k; $('tc').setAttribute('aria-pressed', crouch); $('st').classList.toggle('low', b < 3); $('sb').style.width = b * 10 + '%'; $('sbat').hidden = !G.torch; $('sn').hidden = n < 0; $('snl').style.width = Math.max(0, n) * 10 + '%'; $('sf').textContent = [G.torch && !G.half ? `Säkringar ${G.collected} av 3` : '', G.key && !G.half ? 'Kapellnyckel' : '', G.vev && !G.vevIn ? 'Startvev' : '', G.band && !G.peace ? 'Majs namnband' : '', crouch ? 'Hukar' : ''].filter(Boolean).join(' · '); }

// ---------- Rita bara det som är i närheten
let cullT = 0; const far = [...L.decals.map(o => [o, 13]), ...L.dolls.map(o => [o, 9]), [L.horse, 11], ...[pb, dl, bulb, bm, mb, wax, lev, ...slots].map(o => [o, 9]), ...L.doors.map(D => [D.g, 17]), ...things.filter(o => o.isNote).map(o => [o.mesh, 8])]; const extra = new Map(slots.map((s, i) => [s, () => i < G.placed]));
const loose = o => o.parent !== scene && o.parent !== L.up && o.parent !== L.down;
function cull() { for (const [o, r] of far) o.visible = (loose(o) || Math.hypot((o === wax ? 26.5 : o.position.x) - head.pos.x, (o === wax ? 2.7 : o.position.z) - head.pos.z) < r) && (extra.get(o)?.() ?? true); for (const o of things) if (o.mesh && o.gl && !o.taken) o.mesh.visible = o.pos.distanceTo(head.pos) < 9 && (o.need?.() ?? true); if (ev.phone !== 2) hs.visible = pb.visible; for (const o of things) if (o.gl) o.gl.visible = !o.taken && o.pos.distanceTo(head.pos) < 9 && (o.need?.() ?? true); for (const o of cellar.bottles) if (o.state === 0) o.mesh.visible = o.pos.distanceTo(head.pos) < 10; cellar.cull(); }

// ---------- Ritning: med bildbehandling på skärm, rakt på i VR
const OVER = 3, overlay = [veil, hud.m, label.s]; let post = null, flatN = 0, flatT = 0, tooSlow = 0, fancy = null;
function draw() {
  const hi = !G.xr && !renderer.xr.isPresenting && set.gfx === 'hi' && tooSlow < 2;
  if (hi !== fancy) { fancy = hi; overlay.forEach(o => o.layers.set(hi ? OVER : 0)); dust.material.uniforms.lin.value = hi ? 1 : 0; if (!hi) { post?.dispose(); renderer.setRenderTarget(null); } }
  if (!hi) { renderer.render(scene, camera); return; } post ??= new Post(renderer); post.render(scene, camera, { time: G.t, over: OVER, fear: G.mode === 'dead' ? 1 : G.mode === 'play' ? fearK : 0 });
}
let fearK = 0; const pixels = () => Math.min(devicePixelRatio, tooSlow ? 1 : 1.75);
const lum = () => { renderer.toneMappingExposure = 1.15 * set.lum; }; lum(); onSet.push(lum, () => { if (set.gfx === 'hi') tooSlow = 0; });
function flatPerf(ms) { // svag dator: först lägre upplösning, sedan enklare grafik
  if (G.xr || G.mode !== 'play' || set.gfx !== 'hi' || ms > 250 || document.hidden) return; flatN++; flatT += ms; if (flatN < 150) return; if (flatT / flatN > 27 && tooSlow < 2) { tooSlow++; renderer.setPixelRatio(pixels()); renderer.setSize(innerWidth, innerHeight); } flatN = flatT = 0;
}

// ---------- Huvudslinga
let last = 0, heartT = 0, slow = 0, frames = 0, tier = 0;
function perf(ms) { // sänker skuggkvaliteten om headsetet inte hinner med: tappade bilder märks mest när man vrider sig
  if (!G.xr || G.mode !== 'play' || ms > 120) return; const T = 1000 / (renderer.xr.getSession()?.frameRate || 72); frames++; if (ms > T * 1.5) slow++; if (frames < 220) return;
  if (slow > (tier ? 40 : 18) && tier < 2) { tier++; if (tier === 1) { spot.shadow.mapSize.set(256, 256); spot.shadow.map?.dispose(); spot.shadow.map = null; dust.visible = false; } else spot.castShadow = false; } frames = slow = 0;
}
let errs = 0;
function tick(now, frame) {
  const raw = now - last; last = now; if (G.paused) { if (vrMenu.open) try { menuXR(frame); } catch (e) { if (errs++ < 5) console.error(e); } draw(); return; } const ses = renderer.xr.getSession(); if (ses && ses.visibilityState !== 'visible') { renderer.render(scene, camera); return; }
  const dt = clamp(raw / 1000, 0, 0.05); perf(raw); flatPerf(raw); try { step(dt, frame); } catch (e) { if (errs++ < 5) console.error(e); } draw(); // ett enstaka fel får aldrig frysa bilden
}
function step(dt, frame) {
  G.t += dt; updateStorm(dt);
  if (G.mode === 'menu') { camera.position.z = 9.45 + Math.sin(G.t * 0.4) * 0.05; readHead(); updateFlicker(dt); }
  else {
    if (G.xr && frame) inputXR(frame, dt); else if (!G.xr) inputFlat(dt); else readHead();
    if (G.place > 0 && (!G.xr || frame?.getViewerPose(renderer.xr.getReferenceSpace()))) { G.place--; putPlayer(...(G.placeAt ?? [2.45, 5, 0])); }
    for (const h of [hands.left, hands.right, eye]) h.held?.hold?.(h, dt); fly(dt);
    for (const D of L.doors) { const d = D.target - D.angle; if (Math.abs(d) > 0.001) { const s = (D.held ? 9 : D.slam ? 14 : 1.5) * dt; D.angle += Math.abs(d) < s ? d : Math.sign(d) * s; if (D.slam && Math.abs(D.target - D.angle) < 0.01) { D.slam = false; audio.slam(V((D.box.x0 + D.box.x1) / 2, 1.2, D.hz)); buzzAll(0.8, 120); } } D.g.rotation.y = D.angle * D.s; D.upd(); }
    if (G.mode === 'play') { updateFlicker(dt); updateEvents(dt); updateFinale(dt); director.update(dt); cellar.update(dt); mood(); if (G.t - G.prog > 150) { G.prog = G.t; hud.say(goal(), 5); } } else if (G.mode === 'dead') { updateDead(dt); flick.off = false; flick.k = 1; } else ev.winT += dt;
    // markera det som går att ta i
    if (G.mode === 'play') { let o = null, from = null; for (const h of G.xr ? [hands.left, hands.right] : [eye]) { if (G.xr && !h.g.visible || h.held) continue; const n = nearest(h); if (n && n !== h.near && G.xr) buzz(h, 0.25, 18); if (n) { h.near = n; h.nearT = G.t; } else if (G.t - (h.nearT ?? 0) > 0.2) h.near = null; if (n && (!o || h !== G.torch)) { o = n; from = h; } } if (o?.label) label.show(G.xr || touchy ? o.label : `E  ${o.label}`, o.pos, head.pos.distanceTo(o.pos)); else label.hide(); mark(o, from); } else mark();
    const near = G.zone === 'down' ? (cellar.H.on ? clamp(1.1 - cellar.H.d / 7) : 0) : director.phase === 'hunt' && mon.root.visible ? clamp(1.15 - (director.d ?? 9) / 8) : 0; fearK = near; if (near > 0.05 && G.mode === 'play' && (heartT -= dt) < 0) { heartT = 1.15 - near * 0.62; audio.heart(near); if (near > 0.5) buzzAll(0.16, 30); }
    const m = 133 + ((G.t - G.start) / 60 | 0); watch.draw(`0${m / 60 | 0}:${String(m % 60).padStart(2, '0')}`, G.bat, G.fuses + G.placed, G.key, G.zone === 'down' ? loud : -1); loud = Math.max(0, loud - dt * 0.9); if (!G.xr) status();
  }
  const pu = 0.85 + Math.sin(G.t * 3.2) * 0.3; for (const o of things) if (o.gl?.visible) o.gl.material.opacity = 0.42 * pu; torchGl.material.opacity = 0.6 * pu;
  if ((cullT -= dt) < 0) { cullT = 0.2; cull(); }
  updateLights(dt); hud.low = [hands.left, hands.right, eye].some(h => h.held?.isNote); hud.update(dt); const df = fade.to - fade.v; fade.v += Math.abs(df) < fade.sp * dt ? df : Math.sign(df) * fade.sp * dt; veil.material.uniforms.f.value = clamp(fade.v); veil.material.uniforms.v.value = vig * 0.96; veil.visible = fade.v > 0.003 || vig > 0.02;
  hemi.intensity = (G.zone === 'down' ? 0.56 + (G.power ? 0.16 : 0) : 0.5 + (G.fin ? tubes[0].k * 0.35 : 0) + (G.peace ? 0.25 : 0)) + storm.k * storm.room * 0.9; audio.listener(head.pos, head.fwd, head.up);
}

// ---------- Startsidan
const kd = $('keys'), showKeys = xr => { kd.replaceChildren(); for (const [a, b] of xr ? [['Vänster spak', 'gå, lite för att smyga, tryck in för att springa'], ['Höger spak', 'vrid dig'], ['Greppknapp', 'ta det du pekar på, och öppna dörrar'], ['Avtryckare', 'ficklampa av och på'], ['A eller X', 'visa uppdraget'], ['B eller Y', 'meny, paus och inställningar']] : touchy ? [['Vänster halva', 'dra för att gå, långt för att springa'], ['Höger halva', 'dra för att titta']] : [['W A S D', 'gå, håll Skift för att springa'], ['Mus', 'titta'], ['E eller klick', 'ta och öppna'], ['F', 'ficklampa'], ['C', 'huka och smyg'], ['Tab', 'visa uppdraget'], ['Esc', 'paus'], ...(app ? [['F11', 'helskärm av och på']] : [])]) { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = a; d.textContent = b; kd.append(t, d); } };
let useSave = true;
function showStat() { // sparat spel, bästa tid och hittade slut
  const o = store.get('nattpasset-spar'), ok = o?.v === 2; $('sv').hidden = !ok; if (ok) { const where = o.zone === 'down' ? 'källaren' : o.half ? 'hissen' : 'vaktrummet'; $('svt').textContent = useSave ? `Fortsätter från ${where}, ${Math.max(1, Math.round(o.t / 60))} min in.` : 'Börjar om från början.'; $('svb').textContent = useSave ? 'Nytt spel i stället' : 'Fortsätt sparat spel'; }
  const b = stat.best[set.diff], n = stat.ends.length; $('rec').hidden = !n; $('rec').textContent = `Slut hittade: ${n} av 2.` + (b ? ` Bästa tid (${optText(ALL[0]).toLowerCase()}): ${b / 60 | 0} min ${b % 60} s.` : '') + (stat.notes ? ` Lappar: ${stat.notes} av ${NOTE_N}.` : '');
}
$('svb').onclick = () => { useSave = !useSave; showStat(); }; onSet.push(showStat);
$('vr').disabled = !vrOK; showKeys(vrOK);
$('note').textContent = vrOK ? '' : framed || why ? 'VR är avstängt när spelet visas inuti en annan sida. Öppna spelets egen adress i Meta Quest Browser för att spela i VR.' : location.hostname === '127.0.0.1' ? 'Inget headset hittades. Anslut det med Meta Quest Link och ladda sedan om sidan.' : quest ? 'Webbläsaren ger inte spelet VR-åtkomst. Kontrollera att adressen börjar med https.' : 'För VR: öppna den här adressen i Meta Quest Browser på headsetet och välj Starta i VR.';
if (app) {
  $('vr').disabled = false; $('vr').className = ''; $('vr').textContent = 'VR med Quest Link'; $('flat').className = 'go'; $('flat').textContent = 'Spela'; $('play').prepend($('flat')); showKeys(false);
  $('note').textContent = 'VR öppnas i Microsoft Edge. Anslut headsetet till datorn med Quest Link först.';
  for (const id of ['quit', 'quit2']) { $(id).hidden = false; $(id).onclick = () => app.quit(); }
}
async function startVR() {
  if (app) { $('note').textContent = await app.vr() ? 'Spelet öppnas i Edge. Välj Starta i VR där, och låt det här fönstret vara öppet.' : 'Edge kunde inte öppnas.'; return; }
  $('vr').disabled = true; audio.init();
  try {
    const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['bounded-floor'] });
    s.addEventListener('end', () => { closeMenu(); audio.suspend(); G.xr = false; toMenu(); $('vr').disabled = false; camera.fov = 68; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
    s.addEventListener('visibilitychange', () => { s.visibilityState === 'visible' ? G.paused || audio.resume() : audio.suspend(); });
    spot.shadow.mapSize.set(512, 512); spot.shadow.map?.dispose(); spot.shadow.map = null; await renderer.xr.setSession(s); renderer.xr.setFoveation(1);
    if (s.supportedFrameRates?.includes?.(72)) s.updateTargetFrameRate(72).catch(() => 0); last = performance.now(); begin(true); useSave = true;
  } catch (e) { $('vr').disabled = false; $('note').textContent = 'VR kunde inte startas: ' + e.message; }
}
$('vr').onclick = startVR; $('flat').onclick = () => { audio.init(); begin(false); useSave = true; if (!touchy) lockMouse(); showKeys(false); };
document.addEventListener('visibilitychange', () => { document.hidden ? audio.suspend() : G.paused || audio.resume(); });

const seenT = new Set(); scene.traverse(o => { for (const m of [o.material].flat()) if (m) for (const k of ['map', 'normalMap', 'emissiveMap']) if (m[k] && !seenT.has(m[k])) { seenT.add(m[k]); renderer.initTexture(m[k]); } });
toMenu(); resetEv(); mon.pose('lunge'); renderer.compile(scene, camera); menuPose(); step(0.016); draw();
await Promise.race([ljud, new Promise(q => setTimeout(q, 15000))]); // telefonen och stegen ska finnas från början
$('load').hidden = true; $('play').hidden = false; last = performance.now(); renderer.setAnimationLoop(tick);
if (/[#&]test/.test(location.hash)) window.T = { draw, G, L, mon, director, head, rig, camera, renderer, scene, things, hands, eye, ev, fin, flick, look, press, release, putPlayer, begin, step, win, caught, halfOn, finale, peace, cellar, storm, strike, save, load, newGame, goal, store, stat, toMenu, giveTorch, walk, audio, hangUp, mark, markGl, beam, flying, get crouch() { return crouch; }, set crouch(v) { crouch = v; }, set, THREE, fade, spot, hemi, monsterSeen, keys, nearest, hud, vrMenu, openMenu, closeMenu };
