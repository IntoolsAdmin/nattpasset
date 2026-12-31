// Källarens regler: hissfärden, Holm som hör dig, flaskor att kasta, oljekran, vev, bårhus och reservverk.
import * as THREE from '../vendor/three.min.js';
import { Holm } from './holm.js';
import { made } from './props.js';

const DZ = 38, P2 = Math.PI / 2;
const WAY = [[3.2, 47.3], [7.6, 47.3], [12.5, 47.3], [17.8, 47.3], [21.5, 47], [25.6, 47.4], [6.4, 44.2], [12.2, 44.9], [17.4, 44.7], [21.3, 44.2], [7.2, 50.8], [7.2, 53.8], [11.6, 53.8], [13.5, 50], [17.2, 49.6], [22, 51.6]];
const HEAR = { lugn: 0.72, normal: 1, mard: 1.3 }, PACE = { lugn: 0.86, normal: 1, mard: 1.14 };
const GEN = { x: 4.6, y: 0.98, z: 50.9 };

export function makeCellar(c) {
  const { G, L, V, rnd, clamp, set, audio, hud, head, ev, flick, director, mon, add, pickup, mats, scene, buzz, buzzAll, putPlayer, rig, lampOf, caught, save, dist2D, eye, readHead } = c;
  const K = L.K, lf = K.lift, n = L.nav, holm = new Holm(mats, scene), f = new Float32Array(n.dist.length), tmp = V();
  const bulbs = L.lamps.filter(l => l.id === 'bulb'), say = (t, d = 3.5) => hud.say(t, d, { now: true });
  const H = { on: false, st: 'patrol', t: 0, tx: 0, tz: 0, lure: 0, lost: 0, deaf: 0, half: 0, wait: 0, snd: 0, hint: 0, v: 0, d: 99, arrived: false, mercy: 0 };

  // ---------- Holm: går på känsel, lyssnar, jagar det senaste han hörde
  const go = (x, z) => { H.tx = x; H.tz = z; H.arrived = false; n.flood(x, z, f); };
  function roam() {
    const w = WAY.filter(([x, z]) => Math.hypot(x - holm.pos.x, z - holm.pos.z) > 3.5 && Math.hypot(x - head.pos.x, z - head.pos.z) > 2.2); let pick = w;
    if (Math.random() < ({ lugn: 0.2, normal: 0.4, mard: 0.6 }[set.diff] ?? 0.4)) pick = w.sort((a, b) => Math.hypot(a[0] - head.pos.x, a[1] - head.pos.z) - Math.hypot(b[0] - head.pos.x, b[1] - head.pos.z)).slice(0, 5);
    const [x, z] = pick[Math.random() * pick.length | 0]; H.st = 'patrol'; go(x, z);
  }
  function hear(x, z, r, kind = 'step') {
    if (!H.on || G.zone !== 'down' || G.mode !== 'play' || lift.busy || H.deaf > 0 || H.st === 'rage') return; const p = holm.pos, d = Math.hypot(x - p.x, z - p.z), e = L.los(x, z, p.x, p.z) ? d : d * 1.4 + 0.8;
    r *= (HEAR[set.diff] ?? 1) * (1 - Math.min(0.45, H.mercy * 0.09)); if (G.power && Math.hypot(x - 4.6, z - 52.3) < 9) r *= 0.5; if (e > r) return;
    if (kind === 'glass') { H.st = 'go'; H.lure = 5; H.lost = 0; go(x, z); audio.holm(holm.headPos(), 'huh'); return; }
    if (H.lure > 0 && e > 2.2) return; if (H.st === 'chase') { go(x, z); H.lost = 0; return; }
    if (kind !== 'door' && ((e < r * 0.42 && e < 4.6) || e < 1.5)) { H.st = 'chase'; H.lost = 0; H.wait = set.diff === 'mard' ? 0.35 : 0.7; go(x, z); audio.holm(holm.headPos(), 'roar'); audio.sting(clamp(1.2 - d / 8, 0.3, 1)); buzzAll(0.9, 160); }
    else { if (H.st !== 'go') { audio.holm(holm.headPos(), 'huh'); H.wait = Math.max(H.wait, 0.7); } H.st = 'go'; go(x, z); }
    if (H.hint < 2 && G.t - (H.hintT ?? -99) > 25) { H.hintT = G.t; H.hint++; say(H.hint === 1 ? 'Han hörde dig. Flytta dig tyst och stå still.' : 'Kasta något så att han går dit i stället.', 4); }
  }
  function move(dt, v) {
    const p = holm.pos, d = Math.hypot(H.tx - p.x, H.tz - p.z); if (H.arrived || d < 0.28) { H.arrived = true; return 0; } if (H.wait > 0) { H.wait -= dt; return 0; }
    let gx = H.tx, gz = H.tz; if (!(d < 1.6 && L.los(p.x, p.z, gx, gz))) { let a = n.next(p.x, p.z, f); if (a < 0) { H.arrived = true; return 0; } [gx, gz] = n.pos(a); const b = n.next(gx, gz, f); if (b >= 0) { const q = n.pos(b); gx = (gx + q[0]) / 2; gz = (gz + q[1]) / 2; } } else if (!n.free(n.cell(gx, gz)) && d < 0.75) { H.arrived = true; return 0; }
    const l = Math.hypot(gx - p.x, gz - p.z) || 1, s = Math.min(l, v * dt), nx = p.x + (gx - p.x) / l * s, nz = p.z + (gz - p.z) / l * s, D = L.doors.find(D => D.down && Math.abs(D.angle) < 0.75 && Math.abs(nz - D.hz) < 0.55 && nx > D.box.x0 - 0.15 && nx < D.box.x1 + 0.15 && (p.z - D.hz) * ((gz - D.hz) || (H.tz - D.hz)) < 0.3);
    if (D && !D.held) { if (D.target < 1) { D.target = 1.5; audio.creak(V((D.box.x0 + D.box.x1) / 2, 1.2, D.hz), 1.1, 1); } holm.faceTo(gx, gz, Math.min(1, dt * 7)); return 0; }
    p.x = nx; p.z = nz; holm.faceTo(gx, gz, Math.min(1, dt * 6)); return v;
  }
  function updateHolm(dt) {
    if (!H.on || G.zone !== 'down') return; const k = PACE[set.diff] ?? 1, d = H.d = dist2D(holm.pos, head.pos); H.lure -= dt; H.deaf -= dt; let v = 0, mode = 'walk';
    const near = d < 1.25 && L.los(holm.pos.x, holm.pos.z, head.pos.x, head.pos.z), grip = H.st === 'chase' && H.wait <= 0 && near; if (grip) { H.tx = head.pos.x; H.tz = head.pos.z; H.arrived = false; H.lost = 0; } // inom armlängd: han trevar efter dig
    if (H.st === 'patrol') { v = move(dt, (G.power ? 1.25 : 0.95) * k); if (H.arrived) { H.st = 'listen'; H.t = rnd(2.4, 4.4); } }
    else if (H.st === 'go') { v = move(dt, 1.55 * k); if (H.arrived) { H.st = 'listen'; H.t = 4.6; audio.holm(holm.headPos(), 'sniff'); } }
    else if (H.st === 'chase') { v = move(dt, 2.65 * k); mode = H.wait > 0 ? 'rage' : 'chase'; if (H.arrived) { mode = 'listen'; H.lost += dt; if (H.lost > 0.8) { H.st = 'listen'; H.t = 4; audio.holm(holm.headPos(), 'sniff'); } } }
    else if (H.st === 'rage') { if (!H.said && H.wait < 1.4) { H.said = 1; say('Han kommer. Stå still, bredvid verket!', 4); } if (H.arrived) { H.t -= dt; if (H.said === 1) { H.said = 2; say('Nu! Spring till hissen, bullret döljer dig!', 4); } } v = H.arrived ? 0 : move(dt, 2.5 * k); mode = H.arrived ? 'rage' : 'chase'; if (H.arrived && (H.snd -= dt) < 0) { H.snd = 2.6; audio.holm(holm.headPos(), 'roar'); audio.bang(V(6, 1, 52.6)); } if (H.t < 0) roam(); }
    else { mode = 'listen'; if ((H.t -= dt) < 0) roam(); }
    if (mode === 'walk' && v === 0) mode = 'listen'; H.v = v; holm.anim(dt, v, mode);
    const st = Math.floor(holm.ph / Math.PI); if (st !== H.half && v > 0) { H.half = st; audio.boot(holm.pos, v > 2); if (v < 2 && st % 2 === 0) audio.tap(tmp.set(holm.pos.x + Math.sin(holm.yaw) * 0.7, 0.4, holm.pos.z + Math.cos(holm.yaw) * 0.7)); else if (Math.random() < 0.5) audio.keys(holm.pos); }
    if (H.st !== 'rage' && (H.snd -= dt) < 0) { H.snd = d < 3.5 ? rnd(2.2, 3.4) : rnd(6, 11); d < 3.5 || Math.random() < 0.5 ? audio.breath(holm.headPos(), 0.8) : audio.holm(holm.headPos(), 'mumble'); }
    if (near && d < (grip ? 0.95 : H.st === 'rage' ? 0.5 : 0.66)) caught(holm);
  }

  // ---------- Hissen
  const lift = { at: 'up', busy: false, ph: '', t: 0, s: 0, v: 0, dir: 1, g: 1, gTo: 1, swapped: false, first: true, lines: null, lt: 0, motor: null, recess: 0 };
  const spk = () => V(24.77, 1.45, 11.03 + (lift.at === 'down' ? DZ : 0)), inCab = () => { const z = head.pos.z - (lift.at === 'down' ? DZ : 0); return head.pos.x > 23.2 && head.pos.x < 24.8 && z > 10.82 && z < 12.5; };
  const place = () => { const dz = lift.at === 'down' ? DZ : 0; lf.cab.position.set(24, 0, 11.55 + dz); lf.shaft.position.set(24, lift.s, 10.62 + dz); lf.lamp.pos.set(24, 2.05, 11.6 + dz); };
  const zone = z => { G.zone = z; L.up.visible = z === 'up'; L.down.visible = z === 'down'; audio.setZone(z); };
  function ride(dir) {
    if (lift.busy) return; Object.assign(lift, { busy: true, ph: 'close', t: 0, dir, v: 0, swapped: false, gTo: 1 }); (lift.at === 'up' ? lf.gUp : lf.gDown).shut = true; audio.gate(spk()); lf.show(dir > 0 ? '▼' : '▲');
    if (dir > 0 && lift.first) { director.phase = 'script'; mon.hide(); } else if (G.zone === 'up') { director.phase = 'script'; mon.hide(); } H.on = false;
  }
  const call = l => { lift.lines = l; lift.lt = 0; audio.click(); };
  const SCARE = [[0.9, 8.42, 'back'], [2.5, 9.35, 'tilt'], [4, 10.24, 'reach']];
  function updateLift(dt) {
    // lampan i korgen och grinden
    lf.lamp.on = G.half; lf.lamp.k = flick.off && lift.busy ? 0 : 0.9 + Math.sin(G.t * 23) * 0.03; const w = G.half ? lf.lamp.k : 0.08; lf.dome.color.setRGB(1.1 * w, 0.86 * w, 0.56 * w); for (const b of [lf.b1, lf.bK]) b.material.color.setScalar(G.half ? 1 : 0.28);
    const dg = lift.gTo - lift.g; if (Math.abs(dg) > 0.001) { lift.g += Math.sign(dg) * Math.min(Math.abs(dg), dt / 1.5); if (Math.abs(lift.gTo - lift.g) < 0.002) audio.clunk(spk()); } lf.grille.scale.x = 0.13 + lift.g * 0.87;
    if (lift.lines) { const a = lift.lt; lift.lt += dt; for (const [t, s, d] of lift.lines) if (a < t && lift.lt >= t) { hud.say(s, d, { now: true }); audio.voice(s, spk(), d); } if (lift.lt > lift.lines.at(-1)[0] + lift.lines.at(-1)[2]) lift.lines = null; }
    if (!lift.busy) return; const a = lift.t; lift.t += dt;
    if (lift.ph === 'close') {
      const scare = lift.dir > 0 && lift.first; if (scare) SCARE.forEach(([t, z, p], i) => { if (a < t && lift.t >= t) { flick.seq = [[true, set.soft ? 0.7 : 0.36], [false, 0.1]]; flick.off = true; flick.t = flick.seq[0][1]; mon.show(24 + (i === 2 ? 0.05 : 0), z, p); i ? mon.faceTo(24, 11.6) : mon.faceTo(24, 2); if (i) { audio.sting(0.35 + i * 0.3); buzzAll(0.5 + i * 0.2, 140); } else audio.whisper(V(24, 1.6, 8.6), 0.8); if (i === 2) audio.rattle(V(24, 1.6, 10.3), 1.4); } });
      if (lift.t > (scare ? 5.4 : 2)) { lift.ph = 'move'; lift.t = 0; lift.motor = audio.motor(spk()); lf.shaft.visible = true; lift.s = lift.dir > 0 ? 0 : lf.D; if (scare) call([[0.3, '– Vakt? Jag ser att hissen går.', 2.8], [3.4, '– Holm är kvar där nere. Det var han som blinkade.', 3.5], [7.2, '– Han ser ingenting längre. Men han hör allt.', 3.4], [10.9, '– Rör dig långsamt. Stå still när han lyssnar.', 3.4]]);
        else if (lift.dir < 0 && G.power && !G.peace) call([[0.5, '– Ljuset är tillbaka. Då vet hon var du är.', 3.3], [4.2, '– Hon letar inte efter dig. Hon letar efter flickan.', 3.6], ...(G.band ? [[8.2, '– Har du hennes namnband? Lägg det i Majs säng.', 4]] : [])]); }
    } else if (lift.ph === 'move') {
      const left = lift.dir > 0 ? lf.D - lift.s : lift.s, want = Math.max(0.08, Math.min(0.64, left * 1.1)); lift.v += (want - lift.v) * Math.min(1, dt * 1.6); lift.s = clamp(lift.s + lift.dir * lift.v * dt, 0, lf.D);
      if (!lift.swapped && (lift.dir > 0 ? lift.s > 6.6 : lift.s < 6.6)) { lift.swapped = true; const d = lift.dir > 0 ? DZ : -DZ; lift.at = lift.dir > 0 ? 'down' : 'up'; L.up.position.y = 0; L.down.position.y = 0; zone(lift.at); mon.hide(); mon.root.position.y = 0; rig.position.z += d; readHead(); audio.move(lift.motor?.out, spk()); }
      place(); const g = lift.at === 'up' ? L.up : L.down; g.position.y = lift.at === 'up' ? lift.s : lift.s - lf.D; if (lift.at === 'up' && lift.dir > 0 && mon.root.visible) { mon.root.position.y = lift.s; if (lift.s > 2.5) { mon.hide(); mon.root.position.y = 0; } }
      // halvvåningen: en docka på väg ner, hon själv på väg upp
      const inR = lift.s > 2.1 && lift.s < 4.9; lampOf('mellan').on = inR && lift.dir > 0; lampOf('mellan').pos.set(24.3, lift.s - 4.05, 10.2); K.flame.visible = inR && lift.dir > 0; if (inR && lift.dir < 0 && G.power && !G.peace && lift.at === 'up') { if (!mon.root.visible) { mon.show(24, 10.05, 'reach'); mon.faceTo(24, 11.6); audio.breath(V(24, 1.5, 10.2), 1); } mon.root.position.y = lift.s - 4.3; if (lift.s < 3.3 && !lift.recess) { lift.recess = 1; audio.sting(0.9); buzzAll(1, 220); flick.seq = [[true, 0.5]]; flick.off = true; flick.t = 0.5; } if (lift.recess && flick.off && lift.s < 3.1) { mon.hide(); } } else if (lift.dir < 0 && mon.root.visible) { mon.hide(); mon.root.position.y = 0; }
      if (left < 0.004) { g.position.y = 0; L.up.position.y = L.down.position.y = 0; lf.shaft.visible = false; lift.motor?.stop(); lift.motor = null; buzzAll(0.6, 90); lift.ph = 'open'; lift.t = 0; lift.gTo = 0; audio.gate(spk(), true); lf.show(lift.at === 'down' ? 'K' : '1'); lampOf('mellan').on = false; K.flame.visible = false; mon.hide(); mon.root.position.y = 0; }
    } else if (lift.t > 1.3) { (lift.at === 'up' ? lf.gUp : lf.gDown).shut = false; lift.busy = false; arrive(); }
  }
  function arrive() {
    if (lift.at === 'down') { const first = lift.first; lift.first = false; startHolm(first ? 7 : 3); if (!G.power) { hud.say(first ? 'Reservverket ligger längst bort till vänster i kulverten.' : 'Starta reservverket.', 4.5); if (first) hud.say(G.xr ? 'För spaken lite för att smyga, eller huka dig.' : c.touchy ? 'Dra lite för att smyga.' : 'C hukar dig. Då går du nästan ljudlöst.', 4.5); } }
    else if (G.power) c.finale(); else director.wake(rnd(10, 18));
    save();
  }
  function startHolm(deaf) { H.on = true; const far = head.pos.x > 14 ? [3.4, 47.3] : [21.5, 47]; holm.show(...far); H.st = 'listen'; H.t = rnd(1.5, 3); H.lure = 0; H.deaf = deaf; H.snd = 4; H.arrived = false; }

  add({ id: 'grind', pos: V(24, 1.1, 10.72), r: 0.3, label: 'Hissen', on: () => !G.half, grab() { audio.clunk(this.pos); say('Hissen står still. Ingen ström.', 3); } });
  const bpos = [V(), V()]; add({ id: 'hissK', pos: bpos[0], r: 0.13, label: 'Källaren', on: () => G.half && lift.at === 'up' && !lift.busy, grab(h) { press1(h, 1); } }); add({ id: 'hiss1', pos: bpos[1], r: 0.13, label: 'Plan 1', on: () => G.half && lift.at === 'down' && !lift.busy, grab(h) { press1(h, -1); } });
  function press1(h, d) { audio.click(); buzz(h, 0.5, 50); if (!inCab()) { say('Gå in i hissen först.', 2.5); return; } ride(d); }

  // ---------- Oljekran och vev: vrid för hand i VR, på skärm räcker ett klick
  const wheelPos = V(12.3, 1.25, 54.28); let wa = 0, sq = 0; const angle = (h, x, y) => Math.atan2(h.pos.y - y, h.pos.x - x), dA = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  add({ id: 'kran', auto: true, pos: wheelPos, r: 0.24, label: 'Öppna oljekranen', on: () => G.valve < 1, grab(h) { this.a = angle(h, 12.3, 1.25); }, hold(h, dt) {
    let d; if (h === eye) { d = dt * 2.6; if (head.pos.distanceTo(wheelPos) > 2.2) { eye.held = null; return; } } else { const a = angle(h, 12.3, 1.25); d = Math.abs(dA(a, this.a)); wa += 0; this.a = a; if (h.pos.distanceTo(wheelPos) > 0.5) { h.held = null; return; } }
    if (G.valve >= 1) return; wa += d; K.wheel.rotation.z = -wa; G.valve = Math.min(1, G.valve + d / (Math.PI * 3.2)); if ((sq += d) > 0.9) { sq = 0; audio.squeak(wheelPos); buzz(h, 0.35, 40); hear(head.pos.x, head.pos.z, 6.5, 'work'); }
    if (G.valve >= 1) { H.mercy = 0; audio.oil(wheelPos); say(G.vevIn || G.vev ? 'Oljan rinner. Veva igång reservverket.' : 'Oljan rinner. Nu behövs startveven.', 4); if (h === eye) eye.held = null; save(); } } });
  const vevGeo = q => { q.tube('metal', [0, 0, 0.07], [0, 0, -0.03], 0.02, 0xc0c4bc, 12); q.tube('metal', [0, 0, -0.02], [0, -0.19, -0.02], 0.014, 0xc0c4bc, 10); q.tube('metal', [0, -0.19, -0.02], [0, -0.19, -0.06], 0.012, 0xc0c4bc, 8); q.tube('flat', [0, -0.19, -0.05], [0, -0.19, -0.17], 0.02, 0x8a3a28, 12); };
  const vev = pickup('vev', made(mats, vevGeo), 3.1, 0.64, 42.1, [P2, 0, 0.6], 'Ta startveven', () => { G.vev = true; audio.pick(); audio.clunk(vev.pos); say(G.valve >= 1 ? 'Startveven. Nu till reservverket.' : 'Startveven. Reservverket behöver också olja från förrådet.', 4.5); hear(vev.pos.x, vev.pos.z, 5, 'door'); }); vev.heldRot = [0.5, 0, 0];
  vev.spots = [[3.1, 0.64, 42.1, P2, 0, 0.6], [13.85, 0.82, 41.62, P2, 0, 2.2], [20.1, 0.93, 43.35, P2, 0, 1.1]];
  const fast = made(mats, vevGeo); fast.position.set(GEN.x, GEN.y, GEN.z); fast.visible = false; L.down.add(fast); const hp2 = V(GEN.x, GEN.y, GEN.z); let ca = 0, clack = 0, held = false;
  add({ id: 'verk', auto: true, pos: hp2, r: 0.26, get label() { return G.vevIn ? 'Veva' : G.vev ? 'Sätt i veven' : 'Reservverk'; }, on: () => !G.power, grab(h) {
    if (!G.vevIn) { if (!G.vev) { audio.clunk(hp2); say('Startveven saknas. Den ligger någonstans här nere.', 3.5); this.dead = true; return; } G.vevIn = true; fast.visible = true; audio.clunk(hp2); buzz(h, 0.6, 60); this.dead = true; if (G.valve < 1) say('Verket är torrt. Öppna oljekranen i förrådet.', 3.8); else say(G.xr ? 'Greppa veven och snurra. Det hörs.' : c.touchy ? 'Tryck på Ta igen för att veva. Det hörs.' : 'Klicka igen för att veva. Det hörs.', 3.5); save(); return; }
    if (G.valve < 1) { this.dead = true; audio.crank(hp2); say('Verket är torrt. Öppna oljekranen i förrådet.', 3.8); return; } this.dead = false; this.a = angle(h, GEN.x, GEN.y); },
  hold(h, dt) { if (this.dead) { if (h === eye) eye.held = null; return; } if (G.power) return; let d; if (h === eye) { d = dt * 5.6; if (head.pos.distanceTo(hp2) > 2.2) { eye.held = null; return; } ca += d; } else { const a = angle(h, GEN.x, GEN.y), q = dA(a, this.a); this.a = a; d = Math.min(0.5, Math.abs(q)); ca += q; if (Math.hypot(h.pos.x - GEN.x, h.pos.y - GEN.y) > 0.6 || Math.abs(h.pos.z - GEN.z) > 0.5) { h.held = null; return; } }
    held = true; G.gen = Math.min(1, G.gen + d / (Math.PI * 2 * 6.2)); if ((clack += d) > Math.PI * 0.9) { clack = 0; audio.crank(hp2, G.gen); buzz(h, 0.3 + G.gen * 0.5, 45); hear(head.pos.x, head.pos.z, 13, 'work'); } if (G.gen >= 1) { if (h === eye) eye.held = null; genOn(); } } });
  function genOn() {
    G.power = true; G.vevIn = true; H.mercy = 0; audio.genStart(V(4.6, 1, 52.3)); lampOf('panel').on = true; bulbs.forEach(l => { l.on = true; l.k = 0; }); buzzAll(1, 500); say('Reservverket går. Ytterdörren har fått ström.', 3.2); H.st = 'rage'; H.t = 8; H.said = 0; H.deaf = 0; H.lure = 0; go(7.2, 52.9); H.wait = 2.6; H.snd = 1; audio.holm(holm.headPos(), 'roar'); save();
  }

  // ---------- Bårhusets lådor och namnbandet
  const bandGeo = q => { q.add('flat', new THREE.TorusGeometry(0.026, 0.0035, 6, 26).scale(1, 1, 2.2).rotateX(P2), 0xd8ccb0); q.box('flat', 0, 0, 0.027, 0.036, 0.013, 0.003, 0xe8e0c8); for (let i = 0; i < 3; i++) q.box('flat', -0.008 + i * 0.008, 0, 0.029, 0.005, 0.006, 0.0012, 0x1c2440); };
  const band = pickup('band', made(mats, bandGeo), 20.45, 1.02, 41, [0, 0.4, 0], 'Ta namnbandet', () => { G.band = true; audio.pick(); hud.say('Ett namnband. MAJ LINDGREN, 4 ÅR.', 4, { now: true }); hud.say('Hennes säng står kvar på barnavdelningen.', 4); }); band.r = 0.2;
  K.drawers.forEach((d, i) => { const pos = V(d.x + 0.33, d.y, d.z + 0.05); d.pos = pos; add({ id: 'lada' + i, thru: true, pos, r: 0.22, get label() { return d.to ? 'Skjut in' : 'Dra ut'; }, grab(h) { this.z0 = h.pos.z - d.o; this.m = 0; if (h === eye) { d.to = d.to ? 0 : 0.85; audio.drawer(pos); hear(d.x, 41, 5, 'door'); if (d.to && !d.main) knock(); } else { audio.drawer(pos); hear(d.x, 41, 4, 'door'); } }, hold(h) { if (h === eye) return; const o = clamp(h.pos.z - this.z0, 0, 0.85); this.m = Math.max(this.m, Math.abs(o - d.o)); if (o > 0.4 && d.o <= 0.4 && !d.main) knock(); d.o = d.to = o; }, drop(h) { if (h !== eye && this.m < 0.05) d.to = d.o > 0.4 ? 0 : 0.85; } }); });
  function knock() { if (ev.knock) return; ev.knock = 1; const p = V(19.5, 0.6, 40.6); setTimeout(() => { if (G.mode !== 'play') return; audio.bang(p); audio.slam(p); buzzAll(0.9, 150); hear(19.5, 41, 7, 'work'); }, 900); }
  const crib = V(17, 0.72, 15.5); add({ id: 'sang', thru: true, pos: crib, r: 0.3, label: 'Lägg namnbandet i sängen', on: () => G.band && !G.peace && G.zone === 'up', grab(h) { buzz(h, 0.4, 60); c.peace(); } });

  // ---------- Flaskor att kasta
  const flask = q => { q.cyl('flat', 0, 0, 0, 0.034, 0.15, 0x4a2c14, 12); q.cyl('flat', 0, 0.09, 0, 0.034, 0.03, 0x4a2c14, 12, 0.013); q.cyl('flat', 0, 0.125, 0, 0.0125, 0.045, 0x4a2c14, 9); q.cyl('flat', 0, 0.01, 0, 0.0348, 0.06, 0xc0b490, 12); };
  const bottles = [[10.6, 0.845, 50.35], [10.55, 0.845, 52.3], [12.5, 0.845, 51], [14.5, 0.845, 53.1], [17.35, 1.3, 54.4], [22.3, 0.72, 52.6], [9.75, 0.86, 45.42], [7.95, 0.84, 45.3], [21.6, 0.08, 46.4], [8.55, 0.08, 48.2]].map(([x, y, z], i) => {
    const m = made(mats, flask), home = V(x, y, z), o = add({ id: 'fl' + i, pos: m.position, r: 0.15, label: 'Ta flaskan', mesh: m, keep: true, state: 0, on: () => o.state === 0, grab(h) { o.state = 1; h.g.add(m); if (h === eye) m.position.set(-0.26, -0.24, -0.5); else m.position.set(0, 0, -0.03); m.rotation.set(0, 0, 0); audio.glassTap(home); if (!ev.throwHint) { ev.throwHint = 1; say(G.xr ? 'Släpp greppet i svingen för att kasta.' : c.touchy ? 'Tryck på Ta för att kasta.' : 'Klicka för att kasta flaskan.', 3.5); } },
      drop(h) { if (o.state !== 1) return; const p = m.getWorldPosition(V()); scene.add(m); m.position.copy(p); o.state = 2; o.vel = h === eye ? head.fwd.clone().multiplyScalar(9.5).add(V(0, 1.7, 0)) : h.vel.clone().multiplyScalar(1.6); if (h === eye) p.copy(head.pos).addScaledVector(head.fwd, 0.25), m.position.copy(p); }, reset() { scene.add(m); m.position.copy(home); m.rotation.set(0, i, 0); m.visible = true; o.state = 0; } }); o.reset(); return o; });
  const SH = 26, shards = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.02), new THREE.MeshPhongMaterial({ color: 0x5a3418, shininess: 90, specular: 0x998866 }), SH), sh = Array.from({ length: SH }, () => ({ p: V(), v: V(), r: V() })); shards.visible = false; shards.frustumCulled = false; scene.add(shards); let shT = 0; const sm = new THREE.Matrix4(), se = new THREE.Euler(), sq4 = new THREE.Quaternion(), one = V(1, 1, 1);
  function smash(p, v) { audio.glass(p); shards.visible = true; shT = 2.4; for (const s of sh) { s.p.copy(p); s.v.set(rnd(-1.6, 1.6), rnd(0.4, 2.6), rnd(-1.6, 1.6)).addScaledVector(v, -0.08); s.r.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); } hear(p.x, p.z, 17, 'glass'); }
  function updateBottles(dt) {
    for (const o of bottles) if (o.state === 2) { const p = o.mesh.position, q = p.clone(); o.vel.y -= 9.8 * dt; p.addScaledVector(o.vel, dt); o.mesh.rotation.x += dt * 9; const wall = !L.los(q.x, q.z, p.x, p.z) || L.colliders.some(b => p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1 && p.y < 0.8), hitH = H.on && Math.hypot(p.x - holm.pos.x, p.z - holm.pos.z) < 0.32 && p.y < 1.9; if (wall || hitH || p.y < 0.05 || p.y > 2.6) { if (wall || hitH) p.copy(q); p.y = Math.max(0.05, p.y); if (o.vel.length() < 1.6 && !hitH) { p.y = 0.08; o.state = 0; audio.glassTap(p); hear(p.x, p.z, 4, 'door'); } else { o.state = 3; o.mesh.visible = false; smash(p, o.vel); } } }
    if (shT > 0) { shT -= dt; sh.forEach((s, i) => { if (s.p.y > 0.012 || s.v.y > 0) { s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); if (s.p.y < 0.012) { s.p.y = 0.012; s.v.set(s.v.x * 0.3, Math.abs(s.v.y) > 1 ? -s.v.y * 0.3 : 0, s.v.z * 0.3); if (!s.v.y) s.v.set(0, 0, 0); } } sm.compose(s.p, sq4.setFromEuler(se.set(s.r.x + s.p.y * 9, s.r.y, s.r.z)), one); shards.setMatrixAt(i, sm); }); shards.instanceMatrix.needsUpdate = true; if (shT <= 0) shards.visible = false; }
  }

  // Göm det som ligger bakom väggar, för att spara ritning i headsetet
  function cull() {
    const x = head.pos.x, z = head.pos.z, r = L.roomAt(x, z), at = (a, b) => Math.hypot(x - a, z - b); const tv = r === 'tvatt' || at(19.5, 48.6) < 7, ba = r === 'bar' || at(19.5, 46) < 6;
    for (const m of K.sheets) m.visible = tv; for (const d of K.drawers) d.g.visible = ba; lf.cab.visible = lift.busy || Math.hypot(x - 24, z - lf.cab.position.z) < 12;
  }

  // ---------- Lakan, bårhus, lampor
  let bk = 0, mic = 0;
  function update(dt) {
    updateLift(dt); const dz = lift.at === 'down' ? DZ : 0; bpos[0].set(24.77, 1.23, 11.03 + dz); bpos[1].set(24.77, 1.33, 11.03 + dz);
    fast.rotation.z = ca; if (G.vevIn) hp2.set(GEN.x + Math.sin(ca) * 0.19, GEN.y - Math.cos(ca) * 0.19, GEN.z - 0.1); else hp2.set(GEN.x, GEN.y, GEN.z); if (!held && !G.power && G.gen > 0) G.gen = Math.max(0, G.gen - dt * 0.09); held = false;
    if (G.zone !== 'down') return; updateHolm(dt); updateBottles(dt); const room = L.roomAt(head.pos.x, head.pos.z);
    const want = G.power ? 1 : 0; bk += (want * (Math.random() < 0.02 && !set.soft ? 0.4 : 1) - bk) * Math.min(1, dt * (set.soft ? 1.5 : 4)); bulbs.forEach(l => { l.k = bk; }); K.bulbMat.color.setRGB(0.1 + bk * 1.4, 0.09 + bk * 1.05, 0.07 + bk * 0.6); if (G.power) K.fly.rotation.z += dt * 17; else if (G.gen > 0) K.fly.rotation.z = ca * 1.5;
    for (const m of K.sheets) { const dx = head.pos.x - m.position.x, d = head.pos.z - m.position.z, hx = holm.pos.x - m.position.x, hd = holm.pos.z - m.position.z, near = Math.abs(dx) < 0.95 && Math.abs(d) < 0.42, by = H.on && Math.abs(hx) < 0.95 && Math.abs(hd) < 0.42; const to = near ? -Math.sign(d || 1) * 0.55 * (1 - Math.abs(d) / 0.5) : by ? -Math.sign(hd || 1) * 0.4 : 0; if (near && !m.was) { audio.cloth(m.position); } m.was = near; m.swing += (to - m.swing) * Math.min(1, dt * (near ? 9 : 2.2)); m.rotation.x = m.swing + Math.sin(G.t * 0.9 + m.ph) * 0.022; }
    K.drawers.forEach(d => { d.o += clamp(d.to - d.o, -dt * 0.9, dt * 0.9); d.g.position.z = d.z + d.o; d.pos.z = d.z + 0.05 + d.o; if (d.main && !band.taken) { band.pos.z = band.mesh.position.z = band.gl.position.z = 40.15 + d.o; } }); band.need = () => K.drawers.find(d => d.main).o > 0.55; if (!band.need()) band.gl.visible = band.mesh.visible = false; else if (!band.taken) band.gl.visible = band.mesh.visible = true;
    // fötterna under lakanet
    if (!ev.sheet && room === 'tvatt' && !G.power) { ev.sheet = 1; mon.show(18.6, 52.55, 'idle'); mon.faceTo(18.6, 48); } if (ev.sheet === 1) { const d = dist2D(mon.pos, head.pos); if (d < 1.9 || room !== 'tvatt' || head.pos.z > 52.4) { ev.sheet = 2; if (room === 'tvatt') { flick.seq = [[true, set.soft ? 0.8 : 0.45]]; flick.off = true; flick.t = flick.seq[0][1]; audio.whisper(V(18.6, 1.6, 52.6), 0.9); K.sheets.filter(m => Math.abs(m.position.z - 52.2) < 0.1).forEach(m => { m.swing = 0.5; }); } mon.hide(); } }
    if (G.valve < 1 && (ev.drop2 = (ev.drop2 ?? 2) - dt) < 0) { ev.drop2 = rnd(1.4, 4); audio.drip(V(rnd(4, 26), 0.2, 47.3)); }
    if ((ev.amb2 = (ev.amb2 ?? 12) - dt) < 0 && H.st !== 'chase') { ev.amb2 = rnd(13, 30); const a = rnd(0, 6.3), r = rnd(8, 13), p = V(head.pos.x + Math.cos(a) * r, rnd(0.4, 2.4), head.pos.z + Math.sin(a) * r); [() => audio.bang(p), () => audio.scrape(p), () => audio.gust(), () => audio.creak(p, 0.6), () => audio.cry(p)][Math.random() * 5 | 0](); }
    if (set.mic && audio.micLevel) { const l = audio.micLevel(); mic = Math.max(l, mic - dt * 2); if (l > 0.16 && (ev.micT = (ev.micT ?? 0) - dt) < 0) { ev.micT = 0.5; hear(head.pos.x, head.pos.z, 3 + l * 14, 'voice'); if (!ev.micSaid && H.d < 9) { ev.micSaid = 1; say('Han hör din röst.', 3); } } }
  }
  function reset() {
    H.on = false; H.st = 'patrol'; H.mercy = 0; H.hint = 0; H.hintT = -99; holm.hide(); lift.motor?.stop(); Object.assign(lift, { at: 'up', busy: false, ph: '', s: 0, g: 1, gTo: 1, first: true, lines: null, motor: null, recess: 0 }); lf.gUp.shut = true; lf.gDown.shut = true; lf.shaft.visible = false; L.up.position.y = L.down.position.y = 0; K.flame.visible = false; lampOf('mellan').on = false; lf.show(''); place(); zone('up');
    K.wheel.rotation.z = 0; wa = 0; ca = 0; fast.visible = false; bk = 0; K.drawers.forEach(d => { d.o = d.to = 0; d.g.position.z = d.z; }); shT = 0; shards.visible = false; audio.genStop(); mic = 0;
  }
  // Efter laddning eller när man blivit tagen
  function restore() {
    if (G.half) { lift.gTo = lift.g = 0; lf.gUp.shut = false; lf.show('1'); } if (G.vevIn) fast.visible = true; if (G.power) { audio.genStart(V(4.6, 1, 52.3), true); lampOf('panel').on = true; bulbs.forEach(l => { l.on = true; }); bk = 1; }
    if (G.zone === 'down') { lift.first = false; lift.at = 'down'; lf.gDown.shut = false; lf.show('K'); place(); zone('down'); }
  }
  function respawn(died) { if (died) { H.mercy++; bottles.forEach(o => { if (o.state === 3) o.reset(); }); } putPlayer(24, 49.3, 0); startHolm(6 + Math.min(6, H.mercy * 1.5)); H.t = 2; }
  return { cull, H, holm, lift, hear, update, reset, restore, respawn, ride, genOn, bottles, inCab, power: () => { lift.gTo = 0; lf.gUp.shut = false; lf.show('1'); audio.gate(spk(), true); } };
}
