// Allt ljud i spelet. Riktiga inspelningar och datorgjort tal, i mappen ljud/ (källor i ljud/KALLOR.txt).
// Ljud i rummet går genom HRTF, så du hör varifrån det kommer.
import { FILER, BANK, SLINGA } from './ljudlista.js';
let ctx, master, dry, wet, toBig, toSmall, gen = null, mic = null, zone = 'up', rain = 0.5;
const buf = {}, sist = {}, ear = { x: 0, z: 0 }, rnd = (a, b) => a + Math.random() * (b - a);
// Styrkan för varje ljud. Alla klipp är lika starka från början, så här bestäms balansen mellan dem.
const V = { andas: 0.779, andas_lur: 0.356, aska_fjarran: 0.661, aska_nara: 1, barfota: 0.51, chock: 1.5, diesel: 0.401, diesel_start: 0.86, droppe: 0.547, elfel: 0.375, fack: 0.555, faglar: 0.88, flaska: 0.398, gnissel: 0.525, grat: 0.981, grind: 0.6, hiss_start: 0.646, hiss_stopp: 0.646, hissmotor: 0.646, hjarta: 0.564, jakt: 0.869, kallare: 0.544, kapp: 0.933, knack: 1.08, knapp: 0.361, knarr: 0.779, knarr_kort: 0.627, kross: 1.64, las: 0.535, lur_ner: 0.441, lur_upp: 0.373, lurbrus: 0.103, mullra: 0.757, nycklar: 0.375, nynna: 0.825, olja: 0.493, papper: 0.401, plask: 0.58, r_b1: 0.751, r_b2: 0.751, r_b3: 0.751, r_e1: 0.84, r_g1: 0.588, r_g2: 0.588, r_g3: 0.588, r_g4: 0.588, r_g5: 0.588, r_g6: 0.588, r_g7: 0.676, r_g8: 0.588, r_h1: 0.846, r_h2: 0.846, r_h3: 0.846, r_h4: 0.846, r_h5: 0.846, r_h6: 0.846, r_h7: 0.846, r_v1: 0.646, r_v2: 0.646, r_v3: 0.646, r_v4: 0.646, r_v5: 0.646, r_v6: 0.646, r_v7: 0.646, r_v8: 0.646, regn: 0.608, ringsignal: 0.856, ror: 0.798, sakring: 0.609, skrap: 0.835, skrik: 1.95, small: 1.2, sniff: 0.789, spak: 0.833, spanning: 0.759, speldosa: 0.898, steg_kakel: 0.347, steg_lino: 0.326, steg_metall: 0.37, steg_tra: 0.303, steg_vatten: 0.427, stovel: 0.72, strom: 0.729, strupe: 0.822, ta: 0.302, tyg: 0.281, vaggvisa: 0.817, vev: 0.676, vind: 0.608, vindpust: 0.629, vral: 1.39 };
const GOLV = { wood: 'steg_tra', tile: 'steg_kakel', metal: 'steg_metall', wet: 'steg_vatten' };
const REPLIK = {
  'Vaktrummet? Strömmen är bruten i hela huset.': 'r_b1', 'Elsa är inte i sin säng.': 'r_b2', 'Titta inte bort från henne. Vad du än gör, titta inte b': 'r_b3',
  'Vakt? Jag ser att hissen går.': 'r_h1', 'Holm är kvar där nere. Det var han som blinkade.': 'r_h2', 'Han ser ingenting längre. Men han hör allt.': 'r_h3', 'Rör dig långsamt. Stå still när han lyssnar.': 'r_h4',
  'Ljuset är tillbaka. Då vet hon var du är.': 'r_h5', 'Hon letar inte efter dig. Hon letar efter flickan.': 'r_h6', 'Har du hennes namnband? Lägg det i Majs säng.': 'r_h7', 'sov nu': 'r_e1',
};
const VISK = ['r_v2', 'r_v3', 'r_v4', 'r_v5', 'r_v6', 'r_v7', 'r_v8'], MUMMEL = ['r_g1', 'r_g2', 'r_g3', 'r_g4', 'r_g5', 'r_g6'];
const nytt = (k, n) => { let i = Math.random() * n | 0; if (n > 1 && i === sist[k]) i = (i + 1 + (Math.random() * (n - 1) | 0)) % n; return (sist[k] = i); }; // aldrig samma två gånger i rad

export const audio = {
  ready: false, loops: {},
  // Hämtar ljudfilerna. De första räcker till inledningen, resten kommer medan du läser startsidan.
  async load(steg = () => {}) {
    const dec = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 48000), klar = new Set();
    const en = async k => {
      for (let n = 0; n < 4; n++) try {
        const r = await fetch(new URL(`../ljud/ljud${k}.mp3`, import.meta.url)); if (!r.ok) throw r.status;
        const a = await r.arrayBuffer(), d = await new Promise((ja, nej) => dec.decodeAudioData(a, ja, nej)?.catch?.(nej)), x = d.getChannelData(0), R = d.sampleRate;
        let m = 0, i = 0; for (let j = 0; j < R * 0.24; j++) if (Math.abs(x[j]) > m) { m = Math.abs(x[j]); i = j; } // en knäpp först i filen visar exakt var den börjar
        for (const [namn, lista] of Object.entries(BANK)) lista.forEach(([f, t, l], v) => { if (f !== k) return; const b = new AudioBuffer({ length: Math.round(l * R), numberOfChannels: 1, sampleRate: R }), a0 = Math.round(i + (t - 0.1) * R); b.copyToChannel(x.subarray(a0, a0 + b.length), 0); (buf[namn] ??= [])[v] = b; });
        klar.add(k); steg(klar.size / FILER); this._loops(); return;
      } catch { await new Promise(q => setTimeout(q, 400 * 3 ** n)); }
    };
    const forst = Promise.all([en(0), en(1)]); this.allt = forst.then(async () => { for (let k = 2; k < FILER; k += 2) await Promise.all([en(k), k + 1 < FILER && en(k + 1)]); return klar.size === FILER; });
    return forst;
  },
  init() {
    if (ctx) { ctx.resume(); return; }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.95;
    // Hård begränsare sist: skrämmande ska det vara, men aldrig skadligt högt
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 14; comp.attack.value = 0.002; comp.release.value = 0.18;
    const out = ctx.createGain(); out.gain.value = 0.72; master.connect(comp).connect(out).connect(ctx.destination);
    this.bed = ctx.createGain(); this.bed.connect(master); dry = ctx.createGain(); dry.connect(master);
    // Två rumsklanger: stort stenrum och litet dämpat. Rummet du står i avgör blandningen.
    // Basen klingar längst och diskanten dör först, med tidiga studsar från väggarna, som i ett riktigt hus.
    const R = ctx.sampleRate, rum = (T, forst, g) => {
      const c = ctx.createConvolver(), n = T * 1.05 * R | 0, ir = ctx.createBuffer(2, n, R), a = 1 - Math.exp(-2 * Math.PI * 320 / R), b = 1 - Math.exp(-2 * Math.PI * 2300 / R), h = 1 - Math.exp(-2 * Math.PI * 7000 / R), w = ctx.createGain(), inn = ctx.createGain();
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch); let l = 0, m = 0, u = 0;
        for (let i = forst * R | 0; i < n; i++) { const t = i / R, x = Math.random() * 2 - 1, k = Math.min(1, (t - forst) * 40); l += (x - l) * a; m += (x - m) * b; u += (x - u) * h; d[i] = k * (l * 2.4 * Math.exp(-6 * t / T) + (m - l) * Math.exp(-6.9 * t / (T * 0.85)) + (u - m) * 0.55 * Math.exp(-6.9 * t / (T * 0.42))); }
        for (let i = 0; i < 9; i++) d[(forst + rnd(0.2, 1) ** 2 * 0.075 * Math.min(1, T)) * R | 0] += (Math.random() < 0.5 ? -1 : 1) * rnd(0.25, 0.6);
      }
      c.buffer = ir; w.gain.value = g; inn.connect(c); c.connect(w).connect(master); return inn;
    };
    wet = ctx.createGain(); toBig = rum(2.5, 0.014, 0.6); toSmall = rum(0.5, 0.004, 0.5); toBig.gain.value = 0.7; toSmall.gain.value = 0.4; wet.connect(toBig); wet.connect(toSmall);
    // Bakgrunden: mullret i huset, spänningen när hon är nära, regn, vind, källarluft och jaktpuls
    for (const n of ['mullra', 'spanning', 'regn', 'vind', 'kallare', 'jakt']) { const g = ctx.createGain(); g.gain.value = 0; this.loops[n] = { g }; g.connect(this.bed); }
    this.rainF = ctx.createBiquadFilter(); this.rainF.type = 'lowpass'; this.rainF.frequency.value = 2600; this.loops.regn.g.disconnect(); this.loops.regn.g.connect(this.rainF).connect(this.bed);
    this.ready = true; this._loops(); this.tension(0); this.setZone(zone);
  },
  // Startar bakgrundsslingorna när deras filer har kommit. Två förskjutna kopior, en i varje öra, ger bredd.
  _loops() {
    if (ctx) for (const [n, L] of Object.entries(this.loops)) if (!L.on && buf[n]?.[0]) { L.on = true; const [a, b] = SLINGA[n];
      for (const [pan, k] of n === 'jakt' ? [[0, 0]] : [[-0.8, 0], [0.8, 0.46]]) { const s = ctx.createBufferSource(), p = ctx.createStereoPanner?.(); s.buffer = buf[n][0]; s.loop = true; s.loopStart = a; s.loopEnd = b; if (p) { p.pan.value = pan; s.connect(p).connect(L.g); } else s.connect(L.g); s.start(0, a + (b - a) * k); } }
  },
  _bed(n, v, k = 0.6) { this.loops[n]?.g.gain.setTargetAtTime(v * (V[n] ?? 1), ctx.currentTime, k); },
  suspend() { ctx?.suspend(); },
  resume() { ctx?.resume(); },

  listener(p, f, u) {
    ear.x = p.x; ear.z = p.z; if (!ctx) return;
    const L = ctx.listener;
    if (L.positionX) {
      L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z;
      L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z;
      L.upX.value = u.x; L.upY.value = u.y; L.upZ.value = u.z;
    } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); }
  },

  // Utgång: rumslig om pos finns, annars direkt i huvudet. Långt bort blir ljudet dovare och får mer eko.
  out(pos, rev = 0.5, ref = 1.2, boost = 1) {
    const g = ctx.createGain(), s = ctx.createGain(); g.gain.value = boost; s.gain.value = rev; s.connect(wet);
    if (!pos) { g.connect(dry); g.connect(s); return g; }
    const p = ctx.createPanner(), d = Math.hypot(pos.x - ear.x, pos.z - ear.z), vagg = this.blocked?.(pos); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = 1.1;
    p.positionX ? (p.positionX.value = pos.x, p.positionY.value = pos.y, p.positionZ.value = pos.z) : p.setPosition(pos.x, pos.y, pos.z);
    g.gain.value = 2.6 * boost * (vagg ? 0.85 : 1); s.gain.value = rev * (ref / (ref + 1.1 * Math.max(0, d - ref))) ** 0.6; let fr = g;
    if (vagg || d > 3) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.3; f.frequency.value = vagg ? 720 : Math.max(2400, 18000 * Math.exp(-d / 13)); g.connect(f); fr = f; }
    fr.connect(p); fr.connect(s); p.connect(dry); g.panner = p; return g;
  },
  move(g, pos) { const p = g?.panner; if (p?.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; } else p?.setPosition(pos.x, pos.y, pos.z); },

  // Spelar en variant av ett ljud. vary = hur mycket tonhöjden får skilja mellan gångerna.
  play(o, namn, { t = 0, vol = 1, rate = 1, vary = 0.05, i, dur, in: a = 0, ut = 0.12, loop } = {}) {
    const B = buf[namn]?.filter(Boolean); if (!ctx || !B?.length) return null;
    const s = ctx.createBufferSource(), g = ctx.createGain(), T = ctx.currentTime + t, b = B[i ?? nytt(namn, B.length)] ?? B[0], v = Math.max(0.0001, vol * (V[namn] ?? 1)), r = rate * (1 + rnd(-vary, vary));
    s.buffer = b; s.playbackRate.value = r; if (a) { g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(v, T + a); } else g.gain.setValueAtTime(v, T);
    if (loop) { s.loop = true; [s.loopStart, s.loopEnd] = SLINGA[namn]; } s.connect(g).connect(o); s.start(T, loop ? s.loopStart : 0);
    if (dur && dur < b.duration / r) { g.gain.setValueAtTime(v, T + dur - ut); g.gain.linearRampToValueAtTime(0, T + dur); s.stop(T + dur + 0.02); }
    return { s, g, v, stop(k = 0.15) { const n = ctx.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, k); try { s.stop(n + k * 6); } catch { /* redan slut */ } } };
  },

  // ---------- Bakgrund
  tension(v) { if (!ctx) return; this._bed('mullra', 0.4 + v * 0.6, 0.8); this._bed('spanning', v < 0.2 ? 0 : v * v, 0.9); },
  chase(v) { if (ctx) this._bed('jakt', v, v ? 0.35 : 1.2); },
  setRoom(big, r) { rain = r; if (!ctx) return; const T = ctx.currentTime; toBig.gain.setTargetAtTime(big, T, 0.3); toSmall.gain.setTargetAtTime(1 - big * 0.8, T, 0.3); this.rainF.frequency.setTargetAtTime(500 + 5200 * r, T, 0.5); this._vader(); },
  setZone(z) { zone = z; if (ctx) { this._bed('kallare', z === 'down' ? 1 : 0, 1.2); this._vader(); } },
  _vader() { this._bed('regn', rain, 0.5); this._bed('vind', zone === 'down' ? 0.12 : 0.35 + rain * 0.65, 0.9); },

  // ---------- Steg
  step(run, golv, k = 1) {
    if (!ctx) return; this.play(this.out(null, 0.35), GOLV[golv] ?? 'steg_lino', { vol: (run ? 1.6 : 1) * k, rate: run ? 1.05 : 1, vary: 0.07 });
    if (golv === 'wood' && k > 0.7 && Math.random() < 0.14) this.play(this.out(null, 0.4), 'knarr_kort', { t: 0.06, vol: 0.4, vary: 0.12 });
  },
  bare(pos, fort) { if (ctx) this.play(this.out(pos, 0.7, 1.6), 'barfota', { vol: fort ? 1.4 : 1, rate: fort ? 1.05 : 0.97, vary: 0.06 }); }, // hennes steg, det du ska vara rädd för
  boot(pos, run) { if (ctx) this.play(this.out(pos, 0.8, 1.7), 'stovel', { vol: run ? 1.45 : 1, rate: run ? 1.04 : 0.97, vary: 0.06 }); },
  tap(pos) { if (ctx) this.play(this.out(pos, 0.9, 1.6), 'kapp', { vary: 0.03 }); },
  keys(pos) { if (ctx) this.play(this.out(pos, 0.6, 1.3), 'nycklar', { vary: 0.04 }); },

  // ---------- Huset
  creak(pos, vol = 0.6, dur) { if (ctx) this.play(this.out(pos, 0.7, 1.5), !pos || dur < 0.75 ? 'knarr_kort' : 'knarr', { vol: vol / 0.6, vary: 0.1 }); },
  slam(pos) { if (ctx) this.play(this.out(pos, 1.2, 3), 'small'); },
  clunk(pos, stor) { if (ctx) this.play(this.out(pos, 0.8, 2), stor ? 'spak' : 'las'); },
  fuse(pos) { if (ctx) this.play(this.out(pos, 0.5, 1.4), 'sakring'); },
  drip(pos) { if (ctx) this.play(this.out(pos, 0.8, 1.5), 'droppe', { vary: 0.12 }); },
  splash(pos) { if (ctx) this.play(this.out(pos, 0.6), 'plask'); },
  bang(pos) { if (ctx) this.play(this.out(pos, 1.3, 2.5), 'ror', { vary: 0.08 }); },
  knock(pos) { if (ctx) this.play(this.out(pos, 1, 2), 'knack'); },
  scrape(pos) { if (ctx) this.play(this.out(pos, 1, 1.8), 'skrap', { vary: 0.08 }); },
  gust() { if (ctx) this.play(this.out(null, 0.5), 'vindpust', { vary: 0.12 }); },
  buzz(pos) { if (ctx) this.play(this.out(pos, 0.4, 2), 'elfel'); },
  powerUp() { if (ctx) this.play(this.out(null, 0.6), 'strom', { vary: 0 }); },
  dawn() { if (ctx) this.play(this.out(null, 0.2), 'faglar', { vary: 0 }); },
  thunder(d = 1) { if (ctx) this.play(this.out(null, 0.25), d < 0.35 ? 'aska_nara' : 'aska_fjarran', { vol: 1.2 - d * 0.6, vary: 0.08 }); }, // d 0 = rakt ovanför, 1 = långt bort

  // ---------- Saker i handen
  pick() { if (ctx) this.play(this.out(null, 0.15), 'ta'); },
  click() { if (ctx) this.play(this.out(null, 0.12), 'knapp'); },
  paper() { if (ctx) this.play(this.out(null, 0.1), 'papper'); },
  cloth(pos) { if (ctx) this.play(this.out(pos, 0.3, 1), 'tyg'); },
  glassTap(pos) { if (ctx) this.play(this.out(pos, 0.5), 'flaska'); },
  glass(pos) { if (ctx) this.play(this.out(pos, 1.1, 2.4), 'kross'); },
  drawer(pos) { if (ctx) this.play(this.out(pos, 0.8, 1.6), 'fack'); },
  // Speldosan och vaggvisan ger tillbaka hur länge de spelar
  musicbox(pos) { if (!ctx) return 0; this.play(this.out(pos, 0.7, 1.6), 'speldosa', { vary: 0 }); return 12.1; },
  lullaby(pos) { if (!ctx) return 0; this.play(this.out(pos, 0.9, 3), 'vaggvisa', { vary: 0 }); return 9.1; },

  // ---------- Du och Elsa
  heart(v) { if (ctx) this.play(this.out(null, 0), 'hjarta', { vol: v, vary: 0.02 }); },
  rattle(pos, vol = 0.8) { if (ctx) this.play(this.out(pos, 0.5, 1.3), 'strupe', { vol, vary: 0.08 }); },
  breath(pos, vol = 0.5) { if (ctx) this.play(this.out(pos, 0.3, 0.9), 'andas', { vol: vol / 0.55, vary: 0.06 }); },
  whisper(pos, vol = 0.45) { if (ctx) this.play(this.out(pos, 0.6, 1), VISK[nytt('visk', VISK.length)], { vol: vol / 0.45, vary: 0.04 }); },
  hum(pos) { if (ctx) this.play(this.out(pos, 1, 1.6), 'nynna', { vary: 0.02 }); },
  cry(pos) { if (ctx) this.play(this.out(pos, 1, 1.6), 'grat', { vary: 0.02 }); },
  sting(v = 1) { if (ctx) this.play(this.out(null, 0.5), 'chock', { vol: v, vary: 0.04 }); },
  scream() { if (ctx) this.play(this.out(null, 0.5), 'skrik', { vary: 0.03 }); },

  // ---------- Telefon och röster
  ring(pos) { if (ctx) this.play(this.out(pos, 0.6, 1.4), 'ringsignal', { vary: 0 }); },
  handset(pos, upp) { if (ctx) this.play(this.out(pos, 0.3, 1), upp ? 'lur_upp' : 'lur_ner'); },
  line(pos) { // luren: brus, och någon som andas
    if (!ctx) return null; const o = this.out(pos, 0.03, 0.35), b = this.play(o, 'lurbrus', { vary: 0, loop: true, in: 0.05 }), a = this.play(o, 'andas_lur', { vary: 0, t: 0.3 });
    return { move: p => this.move(o, p), stop: () => { b?.stop(0.02); a?.stop(0.02); } };
  },
  voice(text, pos) {
    if (!ctx) return null; const id = REPLIK[text.replace(/^– /, '')]; if (!id) return null;
    const lur = id[2] === 'b', o = this.out(pos, lur ? 0.03 : 0.35, lur ? 0.5 : 1.3); const r = this.play(o, id, { vary: 0 }); o.stop = () => r?.stop(0.02); return o;
  },

  // ---------- Holm
  holm(pos, vad) {
    if (!ctx) return; const o = this.out(pos, 0.7, 1.5);
    if (vad === 'mumble') this.play(o, MUMMEL[nytt('mummel', MUMMEL.length)], { vary: 0.03 }); else if (vad === 'huh') this.play(o, Math.random() < 0.5 ? 'r_g7' : 'r_g8', { vary: 0.05 }); else if (vad === 'sniff') this.play(o, 'sniff'); else this.play(o, 'vral', { vary: 0.05 });
  },

  // ---------- Hiss och reservverk
  gate(pos, upp) { if (ctx) this.play(this.out(pos, 0.8, 1.6), 'grind', { i: upp ? 0 : 1, rate: 1.15, dur: 1.75, ut: 0.3 }); },
  motor(pos) {
    if (!ctx) return null; const o = this.out(pos, 0.5, 2); this.play(o, 'hiss_start'); const m = this.play(o, 'hissmotor', { loop: true, in: 1.2, vary: 0, t: 0.25 });
    let on = true; const iv = setInterval(() => { if (on && ctx.state === 'running' && Math.random() < 0.6) this.play(o, Math.random() < 0.7 ? 'knarr_kort' : 'gnissel', { vol: rnd(0.15, 0.4), rate: 0.8, vary: 0.15 }); }, 1900);
    return { out: o, stop: () => { if (!on) return; on = false; clearInterval(iv); m?.stop(0.12); this.play(o, 'hiss_stopp'); } };
  },
  squeak(pos) { if (ctx) this.play(this.out(pos, 0.7, 1.4), 'gnissel', { vary: 0.08 }); },
  oil(pos) { if (ctx) this.play(this.out(pos, 0.6, 1.6), 'olja'); },
  crank(pos, k = 0) { if (!ctx) return; const o = this.out(pos, 0.8, 1.9); this.play(o, 'vev', { rate: 0.92 + k * 0.2 }); if (k > 0.25) this.play(o, 'diesel_start', { t: 0.08, vol: k * 0.8, rate: 0.6 + k * 0.3, dur: 0.25 + k * 0.4, ut: 0.2, in: 0.02 }); }, // hostar till när det nästan tar
  genStart(pos, redan) { if (!ctx || gen) return; const o = this.out(pos, 0.6, 3.2); if (!redan) this.play(o, 'diesel_start', { vary: 0 }); gen = this.play(o, 'diesel', { loop: true, vary: 0, t: redan ? 0 : 1.6, in: redan ? 0.1 : 2 }) ?? { stop() {} }; },
  genStop() { gen?.stop(0.05); gen = null; },

  // ---------- Mikrofon (frivillig): Holm hör om du pratar. Ljudet lämnar aldrig enheten och sparas inte.
  async micOn() { if (mic || !ctx) return !!mic; try { const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } }), a = ctx.createAnalyser(); a.fftSize = 512; ctx.createMediaStreamSource(st).connect(a); mic = { st, a, d: new Float32Array(512) }; return true; } catch { return false; } },
  micOff() { mic?.st.getTracks().forEach(t => t.stop()); mic = null; },
  micLevel() { if (!mic) return 0; mic.a.getFloatTimeDomainData(mic.d); let s = 0; for (const v of mic.d) s += v * v; return Math.min(1, Math.sqrt(s / mic.d.length) * 4); },
};
