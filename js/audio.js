// Allt ljud syntetiseras med Web Audio. Ljud i rummet går genom HRTF, så du hör varifrån det kommer.
let ctx, master, dry, wet, toBig, toSmall, noiseBuf, brownBuf, engineBuf, drumBuf, gen = null, mic = null;
const VOW = { a: [740, 1120, 2500], å: [400, 720, 2400], o: [350, 640, 2300], u: [320, 1600, 2250], e: [430, 2050, 2600], i: [300, 2250, 3000], y: [290, 2050, 2500], ä: [620, 1720, 2500], ö: [420, 1520, 2350] };
const rnd = (a, b) => a + Math.random() * (b - a);

export const audio = {
  ready: false,
  init() {
    if (ctx) { ctx.resume(); return; }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.95;
    // Hård begränsare sist: skrämmande ska det vara, men aldrig skadligt högt
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 14; comp.attack.value = 0.002; comp.release.value = 0.18;
    const out = ctx.createGain(); out.gain.value = 0.72; master.connect(comp).connect(out).connect(ctx.destination);
    this.bed = ctx.createGain(); this.bed.connect(master);
    dry = ctx.createGain(); dry.connect(master);
    // Två rumsklanger: stort och ekande, eller litet och dött. Rummet du står i avgör blandningen.
    const sr = ctx.sampleRate, room = (len, pow, hi, lo, g) => { const c = ctx.createConvolver(), ir = ctx.createBuffer(2, sr * len | 0, sr), w = ctx.createGain(); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; lp += (Math.random() * 2 - 1 - lp) * (hi + (lo - hi) * t); d[i] = lp * Math.pow(1 - t, pow); } } c.buffer = ir; w.gain.value = g; c.connect(w).connect(master); const inn = ctx.createGain(); inn.connect(c); return inn; };
    wet = ctx.createGain(); toBig = room(2.6, 3, 0.5, 0.07, 0.6); toSmall = room(0.55, 2.4, 0.4, 0.12, 0.5); toBig.gain.value = 0.7; toSmall.gain.value = 0.4; wet.connect(toBig); wet.connect(toSmall);
    noiseBuf = ctx.createBuffer(1, sr * 3, sr); const n = noiseBuf.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    brownBuf = ctx.createBuffer(1, sr * 6, sr); const b = brownBuf.getChannelData(0); let l = 0;
    for (let i = 0; i < b.length; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = l * 3.5; }
    // Dieselmotor och trummor som korta slingor
    const loop = (len, fn) => { const q = ctx.createBuffer(1, sr * len | 0, sr), d = q.getChannelData(0); fn(d); return q; };
    engineBuf = loop(1, d => { const amp = [1, 0.72, 0.9, 0.66, 0.96, 0.7, 0.86, 0.62]; let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, k = t * 8 | 0, u = t * 8 - k, q = u / 8; lp += (Math.random() * 2 - 1 - lp) * 0.09; d[i] = amp[k] * (Math.sin(q * 2 * Math.PI * 58) * Math.exp(-q * 26) * 0.8 + lp * Math.exp(-q * 34) * 2.2) + lp * 0.16 + Math.sin(t * 2 * Math.PI * 100) * 0.05; } });
    drumBuf = loop(1.76, d => { let lp = 0; const hits = [[0, 1], [0.22, 0.45], [0.44, 0.8], [0.88, 1], [1.1, 0.45], [1.32, 0.7], [1.54, 0.6]]; for (let i = 0; i < d.length; i++) { const t = i / sr; lp += (Math.random() * 2 - 1 - lp) * 0.12; let v = 0; for (const [h, a] of hits) if (t >= h) { const q = t - h; v += a * (Math.sin(2 * Math.PI * (44 * q + 3.2 * (1 - Math.exp(-q * 22)))) * Math.exp(-q * 9) + lp * 1.6 * Math.exp(-q * 50)); } d[i] = v * 0.7; } });
    this.ready = true;
    this._ambience();
  },
  suspend() { ctx?.suspend(); },
  resume() { ctx?.resume(); },

  listener(p, f, u) {
    if (!ctx) return;
    const L = ctx.listener;
    if (L.positionX) {
      L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z;
      L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z;
      L.upX.value = u.x; L.upY.value = u.y; L.upZ.value = u.z;
    } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); }
  },

  // utgång: rumslig om pos finns, annars direkt i huvudet
  out(pos, rev = 0.5, ref = 1.2, boost = 1) {
    const g = ctx.createGain(), s = ctx.createGain(); s.gain.value = rev; g.gain.value = boost;
    if (pos) {
      const p = ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = 1.1;
      p.positionX ? (p.positionX.value = pos.x, p.positionY.value = pos.y, p.positionZ.value = pos.z) : p.setPosition(pos.x, pos.y, pos.z);
      g.gain.value = 2.6 * boost; g.connect(p); p.connect(dry); p.connect(s); g.panner = p;
    } else { g.connect(dry); g.connect(s); }
    s.connect(wet);
    if (pos && this.blocked?.(pos)) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 750; f.Q.value = 0.3; g.disconnect(); g.connect(f).connect(g.panner); g.gain.value *= 0.85; } // bakom vägg
    return g;
  },
  move(g, pos) { const p = g?.panner; if (p?.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; } else p?.setPosition(pos.x, pos.y, pos.z); },

  noise(o, { t = 0, dur = 0.2, type = 'lowpass', f = 800, f2 = f, q = 1, vol = 0.5, a = 0.005, buf = noiseBuf }) {
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), T = ctx.currentTime + t;
    s.buffer = buf; s.loop = true; fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f, T); fl.frequency.exponentialRampToValueAtTime(Math.max(20, f2), T + dur);
    g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(vol, T + a); g.gain.exponentialRampToValueAtTime(0.0001, T + dur);
    s.connect(fl).connect(g).connect(o); s.start(T, Math.random() * 2); s.stop(T + dur + 0.05);
  },
  tone(o, { t = 0, dur = 0.3, type = 'sine', f = 220, f2 = f, vol = 0.3, a = 0.004 }) {
    const s = ctx.createOscillator(), g = ctx.createGain(), T = ctx.currentTime + t;
    s.type = type; s.frequency.setValueAtTime(f, T); s.frequency.exponentialRampToValueAtTime(Math.max(10, f2), T + dur);
    g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(vol, T + a); g.gain.exponentialRampToValueAtTime(0.0001, T + dur);
    s.connect(g).connect(o); s.start(T); s.stop(T + dur + 0.05);
  },

  _ambience() {
    const s = ctx.createBufferSource(); s.buffer = brownBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220;
    const g = ctx.createGain(); g.gain.value = 0.085; s.connect(f).connect(g).connect(this.bed); s.start();
    this.drone = ctx.createGain(); this.drone.gain.value = 0.035; const df = ctx.createBiquadFilter(); df.type = 'lowpass'; df.frequency.value = 240;
    for (const [hz, d] of [[41.2, 0], [43.7, 5], [61.9, -7], [87.3, 3]]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz; o.detune.value = d; o.connect(df); o.start();
    }
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 90; lfo.connect(lg).connect(df.frequency); lfo.start();
    df.connect(this.drone).connect(this.bed);
    // regn mot tak och rutor
    const r = ctx.createBufferSource(), rl = ctx.createBiquadFilter(), rh = ctx.createBiquadFilter(); r.buffer = noiseBuf; r.loop = true; rh.type = 'highpass'; rh.frequency.value = 500; rl.type = 'lowpass'; rl.frequency.value = 2600; this.rainF = rl; this.rainG = ctx.createGain(); this.rainG.gain.value = 0.012; r.connect(rh).connect(rl).connect(this.rainG).connect(this.bed); r.start();
    // jaktpuls
    const dr = ctx.createBufferSource(); dr.buffer = drumBuf; dr.loop = true; this.drum = ctx.createGain(); this.drum.gain.value = 0; dr.connect(this.drum).connect(this.bed); dr.start();
  },
  tension(v) { this.drone?.gain.setTargetAtTime(0.035 + v * 0.1, ctx.currentTime, 0.8); },

  chase(v) { this.drum?.gain.setTargetAtTime(v * 0.34, ctx.currentTime, v ? 0.35 : 1.2); },
  // Vilket rum du är i: ekar det, hörs regnet?
  setRoom(big, rain) { if (!ctx) return; const T = ctx.currentTime; toBig.gain.setTargetAtTime(big, T, 0.3); toSmall.gain.setTargetAtTime(1 - big * 0.8, T, 0.3); this.rainG.gain.setTargetAtTime(0.034 * rain, T, 0.5); this.rainF.frequency.setTargetAtTime(500 + 3400 * rain, T, 0.5); },
  setZone() {},
  step(run, surface, k = 1) {
    if (!ctx) return; const o = this.out(null, 0.35);
    const v = (run ? 0.42 : 0.24) * k;
    this.tone(o, { f: surface === 'wood' ? 105 : 78, f2: 46, dur: 0.12, vol: v });
    this.noise(o, { f: surface === 'tile' ? 2600 : 1100, f2: 300, dur: 0.09, vol: v * 0.7 });
    if (surface === 'metal') this.tone(o, { f: 310, f2: 290, dur: 0.25, vol: v * 0.3 }); if (surface === 'wet') { this.noise(o, { t: 0.02, type: 'bandpass', f: 1700, f2: 700, q: 1.6, dur: 0.13, vol: v * 0.8 }); if (Math.random() < 0.4) this.tone(o, { t: 0.1, f: rnd(700, 1100), f2: 1700, dur: 0.05, vol: v * 0.25 }); }
    if (surface === 'wood' && k > 0.7 && Math.random() < 0.14) this.creak(null, 0.25);
  },
  // Nakna fötter: hennes steg, det du ska vara rädd för
  bare(pos, fast) {
    if (!ctx) return; const o = this.out(pos, 0.7, 1.6);
    this.noise(o, { f: 1900, f2: 420, dur: 0.07, vol: fast ? 1 : 0.7 }); this.tone(o, { f: 92, f2: 55, dur: 0.09, vol: 0.55 });
  },
  creak(pos, vol = 0.6, dur = rnd(0.5, 1.1)) {
    if (!ctx) return; const o = this.out(pos, 0.7, 1.5, pos ? 2.6 : 1), T = ctx.currentTime;
    const s = ctx.createOscillator(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    s.type = 'sawtooth'; b.type = 'bandpass'; b.Q.value = 9; b.frequency.value = rnd(700, 1100);
    s.frequency.setValueAtTime(rnd(50, 75), T);
    for (let t = 0; t < dur; t += 0.05) { s.frequency.linearRampToValueAtTime(rnd(45, 130), T + t); b.frequency.linearRampToValueAtTime(rnd(600, 1500), T + t); }
    g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(vol, T + 0.08); g.gain.setValueAtTime(vol * 0.8, T + dur * 0.7); g.gain.linearRampToValueAtTime(0.0001, T + dur);
    s.connect(b).connect(g).connect(o); s.start(); s.stop(T + dur + 0.05);
  },
  slam(pos) {
    if (!ctx) return; const o = this.out(pos, 1.2, 3);
    this.tone(o, { f: 95, f2: 32, dur: 0.6, vol: 0.7 }); this.noise(o, { f: 2400, f2: 120, dur: 0.35, vol: 0.7 }); this.noise(o, { t: 0.07, f: 900, f2: 200, dur: 0.2, vol: 0.5 });
  },
  clunk(pos, big) {
    if (!ctx) return; const o = this.out(pos, 0.8, 2);
    this.tone(o, { type: 'square', f: big ? 70 : 240, f2: big ? 38 : 120, dur: big ? 0.5 : 0.08, vol: big ? 0.45 : 0.16 });
    this.noise(o, { type: 'bandpass', f: 2300, q: 3, dur: 0.07, vol: 0.7 });
  },
  pick() { if (!ctx) return; const o = this.out(null, 0.2); this.noise(o, { type: 'bandpass', f: 1800, q: 2, dur: 0.06, vol: 0.4 }); this.tone(o, { t: 0.03, f: 880, dur: 0.12, vol: 0.07 }); },
  click() { if (!ctx) return; const o = this.out(null, 0.15); this.noise(o, { type: 'bandpass', f: 3200, q: 4, dur: 0.03, vol: 0.6 }); },
  paper() { if (!ctx) return; const o = this.out(null, 0.1); for (let i = 0; i < 4; i++) this.noise(o, { t: i * 0.05, type: 'highpass', f: rnd(2500, 5000), dur: 0.07, vol: 0.16 }); },
  splash(pos) { if (!ctx) return; const o = this.out(pos, 0.6, 1.2, 2.2); for (let i = 0; i < 5; i++) this.noise(o, { t: i * 0.06, type: 'bandpass', f: rnd(500, 1500), f2: rnd(200, 500), q: 3, dur: 0.25, vol: 0.7 }); },
  drip(pos) { if (!ctx) return; const o = this.out(pos, 1.1, 1.5, 1.6); this.tone(o, { f: rnd(900, 1300), f2: 2100, dur: 0.05, vol: 0.32 }); this.tone(o, { t: 0.055, f: 700, f2: 1500, dur: 0.06, vol: 0.18 }); },
  bang(pos) { if (!ctx) return; const o = this.out(pos, 1.4, 2.5); for (const f of [143, 217, 391, 618]) this.tone(o, { f, f2: f * 0.96, dur: rnd(0.8, 1.8), vol: 0.12 }); this.noise(o, { f: 1500, f2: 100, dur: 0.2, vol: 0.6 }); },

  heart(v) { if (!ctx) return; const o = this.out(null, 0); this.tone(o, { f: 62, f2: 36, dur: 0.16, vol: 0.9 * v }); this.tone(o, { t: 0.2, f: 54, f2: 32, dur: 0.18, vol: 0.65 * v }); },
  // Torrt klickande från strupen
  rattle(pos, vol = 0.8) {
    if (!ctx) return; const o = this.out(pos, 0.5, 1.3, 5); let t = 0; const n = 10 + (Math.random() * 14 | 0);
    for (let i = 0; i < n; i++) { this.noise(o, { t, type: 'bandpass', f: rnd(500, 1300), q: 7, dur: 0.035, vol: vol * rnd(0.7, 1.8), a: 0.001 }); t += rnd(0.028, 0.085) * (1 + i / n); }
  },
  breath(pos, vol = 0.5) {
    if (!ctx) return; const o = this.out(pos, 0.3, 0.9, 2.8);
    this.noise(o, { type: 'bandpass', f: 700, f2: 1300, q: 2.2, dur: 0.9, a: 0.45, vol }); this.noise(o, { t: 1, type: 'bandpass', f: 1000, f2: 380, q: 2.4, dur: 1.3, a: 0.2, vol: vol * 1.2 });
  },
  whisper(pos, vol = 0.45) {
    if (!ctx) return; const o = this.out(pos, 0.6, 1, 3); let t = 0;
    for (let i = 0; i < 7; i++) {
      const d = rnd(0.1, 0.24); this.noise(o, { t, type: 'bandpass', f: rnd(600, 1100), f2: rnd(500, 1500), q: 6, dur: d, a: 0.03, vol: vol * 1.6 });
      this.noise(o, { t, type: 'bandpass', f: rnd(2000, 3400), q: 5, dur: d * 0.8, a: 0.03, vol }); t += d + rnd(0, 0.08);
    }
  },
  sting(v = 1) {
    if (!ctx) return; const o = this.out(null, 0.9);
    for (const f of [392, 415, 440, 466, 988, 1046]) this.tone(o, { type: 'sawtooth', f: f * 0.92, f2: f * 1.06, dur: rnd(1.1, 1.9), vol: 0.075 * v, a: 0.012 });
    this.tone(o, { f: 58, f2: 28, dur: 1.4, vol: 0.9 * v }); this.noise(o, { type: 'highpass', f: 2600, dur: 0.5, vol: 0.16 * v });
  },
  scream() {
    if (!ctx) return; const o = this.out(null, 0.7), T = ctx.currentTime, D = 1.5;
    const sh = ctx.createWaveShaper(), c = new Float32Array(257); for (let i = 0; i < 257; i++) c[i] = Math.tanh((i / 128 - 1) * 5); sh.curve = c;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(0.42, T + 0.03); g.gain.setValueAtTime(0.42, T + 1); g.gain.linearRampToValueAtTime(0.0001, T + D);
    for (const [f, d] of [[620, 0], [655, 9], [930, -12], [1240, 6]]) {
      const s = ctx.createOscillator(), v = ctx.createOscillator(), vg = ctx.createGain(); s.type = 'sawtooth'; s.detune.value = d;
      s.frequency.setValueAtTime(f * 0.6, T); s.frequency.exponentialRampToValueAtTime(f * 1.35, T + 0.18); s.frequency.exponentialRampToValueAtTime(f * 0.8, T + D);
      v.frequency.value = rnd(22, 38); vg.gain.value = f * 0.11; v.connect(vg).connect(s.frequency); s.connect(sh); s.start(); v.start(); s.stop(T + D); v.stop(T + D);
    }
    sh.connect(g).connect(o); this.noise(o, { type: 'bandpass', f: 2200, f2: 1100, q: 0.8, dur: 1.4, vol: 0.55, a: 0.02 }); this.tone(o, { f: 70, f2: 26, dur: 1.5, vol: 1 });
  },
  ring(pos) {
    if (!ctx) return; const o = this.out(pos, 0.6, 1.4, 1.9);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) for (const f of [1270, 1690, 2540]) this.tone(o, { t: r * 0.75 + i * 0.05, f, dur: 0.09, vol: 0.075 });
  },
  // Telefonluren: brus och någon som andas
  line(pos) {
    if (!ctx) return null; const o = this.out(pos, 0.05, 0.35);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 0.8; g.gain.value = 0.12;
    s.connect(f).connect(g).connect(o); s.start(); const iv = setInterval(() => this.breath(pos, 0.5), 2600);
    return { move: p => this.move(o, p), stop: () => { clearInterval(iv); try { s.stop(); } catch { /* redan stoppad */ } } };
  },
  // Egen liten vaggvisa i moll, speldosan saktar in mot slutet
  musicbox(pos) {
    if (!ctx) return; const o = this.out(pos, 0.9, 1.6, 2.6), m = [76, 72, 69, 71, 72, 69, 64, 0, 65, 69, 72, 71, 68, 64, 69, 0, 76, 72, 69, 77, 76, 72, 71, 68, 69]; let t = 0;
    m.forEach((n, i) => { const f = 440 * 2 ** ((n - 57) / 12) * (1 - i * 0.0012); if (n) { this.tone(o, { t, f, dur: 1.1, vol: 0.13 }); this.tone(o, { t, f: f * 3.01, dur: 0.35, vol: 0.035 }); } t += 0.27 + i * i * 0.0011; });
    return t;
  },
  buzz(pos) { if (!ctx) return; const o = this.out(pos, 0.4, 2); this.tone(o, { type: 'sawtooth', f: 100, dur: 0.35, vol: 0.16 }); this.noise(o, { type: 'highpass', f: 4000, dur: 0.1, vol: 0.3 }); },
  powerUp() { if (!ctx) return; const o = this.out(null, 0.8); this.tone(o, { type: 'sawtooth', f: 28, f2: 100, dur: 2.6, vol: 0.28, a: 0.6 }); this.tone(o, { type: 'sawtooth', f: 42, f2: 150, dur: 2.4, vol: 0.14, a: 0.7 }); },
  dawn() { if (!ctx) return; const o = this.out(null, 1); [220, 277.2, 329.6, 440, 554.4].forEach((f, i) => this.tone(o, { t: i * 0.35, f, dur: 6, vol: 0.09, a: 1.4 })); },

  // ---------- Oväder
  thunder(d = 1) { // d 0 = rakt ovanför, 1 = långt bort
    if (!ctx) return; const o = this.out(null, 0.8), f = 1 - d * 0.6; o.gain.value *= 1.9; if (d < 0.35) { this.noise(o, { type: 'highpass', f: 1800, f2: 900, dur: 0.32, vol: 0.5 * f, a: 0.001 }); this.noise(o, { t: 0.05, f: 3000, f2: 200, dur: 0.6, vol: 0.6 * f, a: 0.002 }); }
    let t = d < 0.35 ? 0.1 : 0; for (let i = 0; i < 5; i++) { this.noise(o, { t, buf: brownBuf, f: rnd(180, 420) * f + 60, f2: 45, dur: rnd(1.6, 3.4), vol: rnd(0.5, 1) * f, a: rnd(0.05, 0.4) }); t += rnd(0.25, 0.9); } this.tone(o, { f: 42, f2: 24, dur: 2.6, vol: 0.4 * f, a: 0.2 });
  },

  // ---------- Röster: en liten formantsyntes som följer texten bokstav för bokstav
  voice(text, pos, dur = 3, { pitch = 176, phone = true, vol = 1, rough = 0 } = {}) {
    if (!ctx) return null; const o = this.out(pos, phone ? 0.12 : 0.6, phone ? 0.6 : 1.2, phone ? 1.5 : 1.8), T0 = ctx.currentTime + 0.05, seg = [];
    for (const c of text.toLowerCase()) { if (VOW[c]) seg.push(['v', c, 1]); else if ('sz'.includes(c)) seg.push(['s', 5200, 0.7]); else if ('fvh'.includes(c)) seg.push(['s', c === 'h' ? 1300 : 3600, 0.4, c === 'v' ? 0.5 : 0]); else if ('ptkbdgcx'.includes(c)) seg.push(['p', { p: 900, b: 700, t: 3800, d: 3000 }[c] ?? 1900, 0.55]); else if ('mn'.includes(c)) seg.push(['n', [260, 1200, 2300], 0.6]); else if ('lrj'.includes(c)) seg.push(['n', c === 'l' ? [340, 1150, 2600] : c === 'r' ? [420, 1350, 1750] : [290, 2200, 2900], 0.5]); else if (',.?!'.includes(c)) seg.push(['q', 0, 2.2]); else if (c === ' ') seg.push(['q', 0, 0.25]); }
    if (!seg.length) return o; const tot = seg.reduce((a, b) => a + b[2], 0), u = Math.min(0.135, dur * 0.86 / tot), T1 = T0 + tot * u + 0.2;
    const saw = ctx.createOscillator(), vib = ctx.createOscillator(), vg = ctx.createGain(), gv = ctx.createGain(), ns = ctx.createBufferSource(), ga = ctx.createGain(), ff = ctx.createBiquadFilter(), gf = ctx.createGain(), sum = ctx.createGain(); saw.type = 'sawtooth'; vib.frequency.value = rough ? 31 : 5.2; vg.gain.value = rough ? pitch * 0.16 * rough : pitch * 0.012; vib.connect(vg).connect(saw.frequency); ns.buffer = noiseBuf; ns.loop = true; gv.gain.value = 0; ga.gain.value = 0; gf.gain.value = 0; ff.type = 'bandpass'; ff.Q.value = 1.4;
    const F = [0, 1, 2].map(i => { const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.Q.value = [6, 11, 13][i]; f.frequency.value = [450, 1500, 2500][i]; g.gain.value = [1.1, 0.9, 0.5][i]; gv.connect(f); ga.connect(f); f.connect(g).connect(sum); return f; }); saw.connect(gv); ns.connect(ga); ns.connect(ff).connect(gf).connect(sum);
    let end = sum; if (phone) { const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), sh = ctx.createWaveShaper(), c = new Float32Array(129); for (let i = 0; i < 129; i++) c[i] = Math.tanh((i / 64 - 1) * 2.6); sh.curve = c; hp.type = 'highpass'; hp.frequency.value = 420; lp.type = 'lowpass'; lp.frequency.value = 2900; end.connect(hp).connect(sh).connect(lp); end = lp; }
    const vo = ctx.createGain(); vo.gain.value = (phone ? 1.15 : 0.7) * vol; end.connect(vo).connect(o); let t = T0; const set = (p, v, k = 0.014) => p.setTargetAtTime(v, t, k);
    seg.forEach(([k, x, w, extra], i) => { const d = w * u, fall = 1 - i / seg.length * 0.24, f0 = pitch * fall * (1 + 0.09 * Math.sin(i * 0.9) + (k === 'v' && i % 5 === 1 ? 0.1 : 0)); set(saw.frequency, f0, 0.03);
      if (k === 'v' || k === 'n') { (k === 'v' ? VOW[x] : x).forEach((f, j) => set(F[j].frequency, f * (pitch < 120 ? 0.88 : 1.06), 0.018)); set(gv.gain, k === 'v' ? 0.5 : 0.22); set(ga.gain, k === 'v' ? 0.05 + rough * 0.12 : 0.02); set(gf.gain, 0); }
      else if (k === 's') { set(ff.frequency, x, 0.006); set(gf.gain, 0.34); set(gv.gain, extra ? 0.14 : 0); set(ga.gain, 0); } else if (k === 'p') { set(gv.gain, 0, 0.008); set(ga.gain, 0); set(gf.gain, 0, 0.006); gf.gain.setTargetAtTime(0.5, t + d * 0.6, 0.003); gf.gain.setTargetAtTime(0, t + d * 0.6 + 0.014, 0.01); ff.frequency.setTargetAtTime(x, t, 0.004); } else { set(gv.gain, 0, 0.02); set(ga.gain, 0); set(gf.gain, 0); } t += d; });
    set(gv.gain, 0); set(ga.gain, 0); set(gf.gain, 0); for (const n of [saw, vib, ns]) { n.start(T0); n.stop(T1); }
    if (phone) { this.noise(o, { type: 'bandpass', f: 1800, q: 0.7, dur: T1 - T0 + 0.1, vol: 0.05, a: 0.03 }); } return o;
  },

  // ---------- Holm
  holm(pos, kind) {
    if (!ctx) return;
    if (kind === 'mumble') { const l = ['var är du', 'jag hör dig', 'inte blunda', 'står du där', 'stå stilla nu', 'elsa, är det du']; this.voice(l[Math.random() * l.length | 0], pos, 1.9, { pitch: 82, phone: false, rough: 0.6, vol: 0.85 }); return; }
    const o = this.out(pos, 0.7, 1.5, 1.6);
    if (kind === 'huh') { this.voice('hmö?', pos, 0.5, { pitch: 104, phone: false, rough: 0.5, vol: 1.1 }); return; }
    if (kind === 'sniff') { for (let i = 0; i < 3; i++) this.noise(o, { t: i * 0.42, type: 'bandpass', f: 900, f2: 2100, q: 2, dur: 0.26, a: 0.14, vol: 0.7 }); return; }
    const T = ctx.currentTime, D = 1.25, sh = ctx.createWaveShaper(), c = new Float32Array(257), g = ctx.createGain(), f = ctx.createBiquadFilter(); for (let i = 0; i < 257; i++) c[i] = Math.tanh((i / 128 - 1) * 6); sh.curve = c; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(500, T); f.frequency.linearRampToValueAtTime(980, T + 0.22); f.frequency.linearRampToValueAtTime(520, T + D);
    g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(0.75, T + 0.06); g.gain.setValueAtTime(0.7, T + 0.75); g.gain.linearRampToValueAtTime(0.0001, T + D);
    for (const [hz, d] of [[88, 0], [92, 14], [131, -9]]) { const s = ctx.createOscillator(), v = ctx.createOscillator(), vg = ctx.createGain(); s.type = 'sawtooth'; s.detune.value = d; s.frequency.setValueAtTime(hz * 0.8, T); s.frequency.linearRampToValueAtTime(hz * 1.7, T + 0.25); s.frequency.linearRampToValueAtTime(hz * 0.9, T + D); v.frequency.value = rnd(24, 34); vg.gain.value = hz * 0.22; v.connect(vg).connect(s.frequency); s.connect(sh); s.start(); v.start(); s.stop(T + D); v.stop(T + D); }
    sh.connect(f).connect(g).connect(o); this.noise(o, { type: 'bandpass', f: 1500, f2: 800, q: 0.8, dur: 1.1, vol: 0.5, a: 0.04 });
  },
  boot(pos, run) { if (!ctx) return; const o = this.out(pos, 0.8, 1.7, 1.25); this.tone(o, { f: 82, f2: 38, dur: 0.14, vol: run ? 0.9 : 0.6 }); this.noise(o, { f: 1300, f2: 260, dur: 0.1, vol: run ? 0.8 : 0.5 }); this.noise(o, { t: 0.05, type: 'bandpass', f: 2100, f2: 900, q: 1.4, dur: 0.12, vol: 0.25 }); },
  tap(pos) { if (!ctx) return; const o = this.out(pos, 0.9, 1.6, 1.3); this.noise(o, { type: 'bandpass', f: 1500, q: 5, dur: 0.05, vol: 0.9, a: 0.001 }); this.tone(o, { f: 610, f2: 520, dur: 0.07, vol: 0.3 }); },
  keys(pos) { if (!ctx) return; const o = this.out(pos, 0.6, 1.3, 1); for (let i = 0; i < 6; i++) this.tone(o, { t: rnd(0, 0.22), f: rnd(3100, 6400), dur: rnd(0.05, 0.16), vol: 0.055 }); },

  // ---------- Hiss, reservverk och prylar
  gate(pos) { if (!ctx) return; const o = this.out(pos, 0.9, 1.6); let t = 0; for (let i = 0; i < 17; i++) { this.noise(o, { t, type: 'bandpass', f: rnd(1300, 2900), q: 5, dur: 0.06, vol: rnd(0.35, 0.7) }); this.tone(o, { t, f: rnd(420, 900), dur: 0.09, vol: 0.05 }); t += 0.05 + i * 0.0035; } },
  motor(pos) {
    if (!ctx) return null; const o = this.out(pos, 0.7, 2, 0.8), g = ctx.createGain(), f = ctx.createBiquadFilter(), T = ctx.currentTime; f.type = 'lowpass'; f.frequency.value = 420; g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(0.075, T + 1.1);
    const src = [[49, 'sawtooth'], [98.6, 'triangle'], [147, 'sawtooth']].map(([hz, ty]) => { const s = ctx.createOscillator(); s.type = ty; s.frequency.setValueAtTime(hz * 0.55, T); s.frequency.linearRampToValueAtTime(hz, T + 1.3); s.connect(f); s.start(); return s; }); f.connect(g).connect(o);
    const n = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain(); n.buffer = noiseBuf; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 700; nf.Q.value = 0.8; ng.gain.value = 0.1; n.connect(nf).connect(ng).connect(g); n.start();
    let on = true; const iv = setInterval(() => { if (ctx.state !== 'running') return; this.noise(o, { type: 'bandpass', f: rnd(500, 1100), q: 4, dur: 0.08, vol: rnd(0.12, 0.3) }); if (Math.random() < 0.22) this.creak(pos, 0.3, 0.8); }, 640);
    return { out: o, stop: () => { if (!on) return; on = false; clearInterval(iv); const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.12); for (const s of [...src, n]) s.stop(t + 0.8); } };
  },
  squeak(pos) { if (!ctx) return; const o = this.out(pos, 0.8, 1.4); this.tone(o, { type: 'sawtooth', f: rnd(900, 1300), f2: rnd(1500, 2100), dur: rnd(0.16, 0.32), vol: 0.26, a: 0.04 }); this.noise(o, { type: 'bandpass', f: 1600, q: 8, dur: 0.2, vol: 0.9 }); },
  oil(pos) { if (!ctx) return; const o = this.out(pos, 0.7, 1.6); for (let i = 0; i < 16; i++) this.tone(o, { t: i * 0.13 + rnd(0, 0.08), f: rnd(120, 230), f2: rnd(260, 420), dur: 0.12, vol: rnd(0.12, 0.3) }); this.noise(o, { f: 500, f2: 260, dur: 2.6, vol: 0.35, a: 0.4 }); },
  crank(pos, k = 0) { if (!ctx) return; const o = this.out(pos, 0.9, 1.9); this.noise(o, { type: 'bandpass', f: 1900, q: 4, dur: 0.05, vol: 0.9, a: 0.001 }); this.tone(o, { type: 'square', f: 130 + k * 60, f2: 70, dur: 0.1, vol: 0.22 }); this.noise(o, { t: 0.06, f: 300 + k * 500, f2: 120, dur: 0.24, vol: 0.5 + k * 0.5 }); },
  genStart(pos, now) {
    if (!ctx || gen) return; const o = this.out(pos, 0.9, 3.2, 0.9), s = ctx.createBufferSource(), g = ctx.createGain(), T = ctx.currentTime; s.buffer = engineBuf; s.loop = true; s.playbackRate.setValueAtTime(now ? 1 : 0.32, T); s.playbackRate.linearRampToValueAtTime(1.04, T + 2.4); g.gain.setValueAtTime(now ? 0.7 : 0.25, T); g.gain.linearRampToValueAtTime(0.8, T + 2); s.connect(g).connect(o); s.start(); gen = { s, g };
    if (!now) { this.noise(o, { f: 900, f2: 80, dur: 0.9, vol: 1 }); this.tone(o, { f: 60, f2: 30, dur: 1, vol: 0.9 }); }
  },
  genStop() { if (!gen) return; try { gen.s.stop(); } catch { /* redan stoppad */ } gen = null; },
  drawer(pos) { if (!ctx) return; const o = this.out(pos, 1, 1.6); this.noise(o, { type: 'bandpass', f: 420, f2: 900, q: 1.6, dur: 0.75, vol: 0.7, a: 0.08 }); for (let i = 0; i < 6; i++) this.noise(o, { t: 0.08 + i * 0.1, type: 'bandpass', f: rnd(1400, 2400), q: 6, dur: 0.03, vol: 0.3 }); this.tone(o, { t: 0.72, f: 190, f2: 150, dur: 0.5, vol: 0.2 }); },
  glassTap(pos) { if (!ctx) return; const o = this.out(pos, 0.5, 1.2); this.tone(o, { f: 2380, dur: 0.12, vol: 0.12 }); this.tone(o, { f: 4110, dur: 0.07, vol: 0.08 }); this.noise(o, { type: 'bandpass', f: 3000, q: 4, dur: 0.03, vol: 0.4 }); },
  glass(pos) { if (!ctx) return; const o = this.out(pos, 1.1, 2.4, 1.2); this.noise(o, { type: 'highpass', f: 2600, f2: 4200, dur: 0.22, vol: 1, a: 0.001 }); this.noise(o, { type: 'bandpass', f: 1300, q: 1.2, dur: 0.12, vol: 0.8, a: 0.001 }); for (let i = 0; i < 18; i++) this.tone(o, { t: rnd(0.02, 0.6) ** 1.4, f: rnd(2200, 7200), dur: rnd(0.05, 0.24), vol: rnd(0.03, 0.09) }); },
  cloth(pos) { if (!ctx) return; const o = this.out(pos, 0.3, 1); this.noise(o, { type: 'bandpass', f: 1200, f2: 2300, q: 0.8, dur: 0.45, a: 0.12, vol: 0.3 }); },

  // Frid: samma vaggvisa, men i dur och hela vägen fram
  lullaby(pos) {
    if (!ctx) return 0; const o = this.out(pos, 1, 3, 2.2), m = [76, 73, 69, 71, 73, 69, 64, 0, 66, 69, 73, 71, 69, 0, 69, 73, 76, 78, 76, 73, 71, 73, 69, 0, 81]; let t = 0; m.forEach((n, i) => { if (n) { const f = 440 * 2 ** ((n - 57) / 12); this.tone(o, { t, f, dur: 1.5, vol: 0.12 }); this.tone(o, { t, f: f * 3.01, dur: 0.4, vol: 0.03 }); if (i % 4 === 0) this.tone(o, { t, f: f / 4, dur: 2, vol: 0.09, a: 0.03 }); } t += 0.34 + (i > 19 ? 0.12 : 0); }); return t;
  },

  // ---------- Mikrofon (frivillig): Holm hör om du pratar. Ljudet lämnar aldrig enheten och sparas inte.
  async micOn() { if (mic || !ctx) return !!mic; try { const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } }), a = ctx.createAnalyser(); a.fftSize = 512; ctx.createMediaStreamSource(st).connect(a); mic = { st, a, d: new Float32Array(512) }; return true; } catch { return false; } },
  micOff() { mic?.st.getTracks().forEach(t => t.stop()); mic = null; },
  micLevel() { if (!mic) return 0; mic.a.getFloatTimeDomainData(mic.d); let s = 0; for (const v of mic.d) s += v * v; return Math.min(1, Math.sqrt(s / mic.d.length) * 4); },
};
