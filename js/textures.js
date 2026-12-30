// Alla ytor i spelet ritas här i kod: färg + höjdkarta -> normalkarta.
import * as THREE from '../vendor/three.min.js';

const N = 512, M = N - 1;

// Fröad slump så att sanatoriet ser likadant ut varje gång.
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Sömlöst brus som tabell: slås upp med heltal, därför snabbt även på Quest 2.
function noiseTable(freq, octaves, seed) {
  const out = new Float32Array(N * N), r = rng(seed);
  let amp = 1, total = 0;
  for (let o = 0; o < octaves; o++, freq *= 2, amp *= 0.5) {
    const g = new Float32Array(freq * freq).map(() => r());
    const step = N / freq;
    for (let y = 0; y < N; y++) {
      const fy = y / step, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), y1 = (y0 + 1) % freq;
      for (let x = 0; x < N; x++) {
        const fx = x / step, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % freq;
        const a = g[y0 * freq + x0], b = g[y0 * freq + x1], c = g[y1 * freq + x0], d = g[y1 * freq + x1];
        out[y * N + x] += amp * (a + (b - a) * sx + (c - a + (a - b - c + d) * sx) * sy);
      }
    }
    total += amp;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

let big, mid, fine;
const at = (t, x, y) => t[((y | 0) & M) * N + ((x | 0) & M)];
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

function build(fn, strength, repeatT = true, wet = false) {
  const col = document.createElement('canvas'); col.width = col.height = N;
  const nor = document.createElement('canvas'); nor.width = nor.height = N;
  const cc = col.getContext('2d'), nc = nor.getContext('2d');
  const ci = cc.createImageData(N, N), ni = nc.createImageData(N, N), h = new Float32Array(N * N), p = [0, 0, 0, 0, 0];
  const sp = wet && document.createElement('canvas'); let sc, si; if (sp) { sp.width = sp.height = N; sc = sp.getContext('2d'); si = sc.createImageData(N, N); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    fn(x, y, p);
    const i = y * N + x, j = i * 4;
    ci.data[j] = p[0]; ci.data[j + 1] = p[1]; ci.data[j + 2] = p[2]; ci.data[j + 3] = 255;
    h[i] = p[3];
    if (sp) { si.data[j] = si.data[j + 1] = si.data[j + 2] = p[4] * 255; si.data[j + 3] = 255; }
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, j = i * 4;
    const dx = (h[y * N + ((x + 1) & M)] - h[y * N + ((x - 1) & M)]) * strength;
    const dy = (h[((y + 1) & M) * N + x] - h[((y - 1) & M) * N + x]) * strength;
    const l = 1 / Math.hypot(dx, dy, 1);
    ni.data[j] = 127.5 - dx * l * 127.5; ni.data[j + 1] = 127.5 + dy * l * 127.5; ni.data[j + 2] = 127.5 + l * 127.5; ni.data[j + 3] = 255;
  }
  cc.putImageData(ci, 0, 0); nc.putImageData(ni, 0, 0);
  const mk = (c, srgb) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping; t.wrapT = repeatT ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    t.anisotropy = 4;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  if (sp) sc.putImageData(si, 0, 0);
  return { map: mk(col, true), normalMap: mk(nor, false), ...(sp ? { specularMap: mk(sp, false) } : {}) };
}

const recipes = {
  // 3 x 3 m: grön oljefärg nertill, gulnad puts upptill, flagor, fukt och sprickor
  wall(x, y, p) {
    const h = 3 * (1 - y / N), a = at(big, x, y), b = at(mid, x + 91, y + 40), f = at(fine, x, y);
    const green = h < 1.25 + (f - 0.5) * 0.01;
    let r = green ? 74 : 168, g = green ? 94 : 162, c = green ? 80 : 138, z = 0.5 + f * 0.08;
    const peel = sm(0.6, 0.612, a * 0.72 + b * 0.28 + sm(0.8, 0, h) * 0.07 + sm(2.3, 3, h) * 0.05);
    r = mix(r, 126, peel); g = mix(g, 118, peel); c = mix(c, 104, peel); z -= peel * 0.32;
    if (Math.abs(h - 1.25) < 0.022) { r *= 0.42; g *= 0.42; c *= 0.42; }
    const drip = at(mid, x * 2, y * 0.12 + 200), run = sm(0.52, 0.75, drip) * sm(0.1, 2.9, h) * 0.55;
    const mould = sm(0.75, 0.0, h) * sm(0.35, 0.7, b) * 0.75;
    const d = (1 - run) * (1 - mould) * (0.78 + f * 0.4);
    // sprickor bara där putsen redan är svag, annars ser de ut som klotter
    const crack = Math.abs(at(big, x + 211, y + 77) + (b - 0.5) * 0.03 - 0.47), weak = sm(0.5, 0.62, at(big, x + 60, y + 330));
    const k = 1 - 0.62 * weak * sm(0.0052, 0.001, crack); z -= (1 - k) * 0.45;
    p[0] = r * d * k; p[1] = g * d * k * (1 + mould * 0.08); p[2] = c * d * k * 0.96; p[3] = z;
  },
  // 2,4 x 2,4 m kakel
  tile(x, y, p) {
    const tx = x & 31, ty = y & 31, ix = x >> 5, iy = y >> 5, id = (Math.imul(ix * 73 + iy * 151 + 7, 2654435761) >>> 20);
    const e = Math.min(tx, ty, 31 - tx, 31 - ty), a = at(big, x, y), b = at(mid, x, y), f = at(fine, x, y);
    const v = 0.88 + (id % 17) / 120, gone = id % 41 === 3, chip = id % 13 === 5 && tx + ty < 11;
    let z = sm(0, 3, e) * 0.9 + (id % 5) * 0.03, r = 176 * v, g = 180 * v, c = 166 * v;
    if (e < 1) { r = 92; g = 86; c = 74; }
    if (gone || chip) { r = 96 + f * 40; g = 88 + f * 36; c = 76 + f * 30; z = f * 0.4; }
    const dirt = 1 - sm(0.42, 0.86, a * 0.7 + b * 0.3) * 0.72 - (e < 3 ? 0.08 : 0), rust = sm(0.62, 0.8, at(mid, x * 1.5 + 300, y * 0.09 + 90)) * sm(0.45, 0.6, a);
    p[0] = r * dirt * mix(1, 0.86, rust); p[1] = g * dirt * mix(1, 0.62, rust); p[2] = c * dirt * mix(1, 0.42, rust); p[3] = z;
  },
  // 2 x 2 m rutig linoleum
  lino(x, y, p) {
    const e = Math.min(x & 127, y & 127, 127 - (x & 127), 127 - (y & 127)), dark = ((x >> 7) + (y >> 7)) & 1;
    const a = at(big, x, y), b = at(mid, x, y), f = at(fine, x, y), worn = sm(0.5, 0.75, a);
    let r = dark ? 44 : 138, g = dark ? 52 : 130, c = dark ? 47 : 108;
    r = mix(r, 88, worn * 0.65); g = mix(g, 80, worn * 0.65); c = mix(c, 66, worn * 0.65);
    const d = (0.55 + 0.6 * f) * (1 - sm(0.55, 0.8, b) * 0.6) * (e < 1.5 ? 0.45 : 1);
    p[0] = r * d; p[1] = g * d; p[2] = c * d; p[3] = sm(0, 3, e) * 0.35 + f * 0.12 - worn * 0.1;
  },
  // 2 x 2 m golvplank
  planks(x, y, p) {
    const w = 51.2, i = Math.floor(x / w), ex = Math.min(x - i * w, (i + 1) * w - x), off = (i * 197) & M;
    const cut = Math.min((y + off) & 255, 255 - ((y + off) & 255)), seg = (y + off) >> 8;
    const g = at(mid, x * 5 + i * 60, y * 0.3 + off), f = at(fine, x * 2, y * 0.5), a = at(big, x, y);
    const v = (0.62 + (((i * 5 + seg * 3) * 31) % 13) / 34) * (0.55 + g * 0.8) * (1 - sm(0.5, 0.75, a) * 0.5), gap = ex < 1.6 || cut < 1.2;
    p[0] = 122 * v * (gap ? 0.2 : 1); p[1] = 88 * v * (gap ? 0.2 : 1); p[2] = 60 * v * (gap ? 0.2 : 1); p[3] = gap ? 0 : 0.6 + g * 0.3 + f * 0.1;
  },
  // 2 x 2 m kalkat tegel som flagnat
  brick(x, y, p) {
    const row = y >> 5, ox = (x + (row & 1) * 32) & M, bx = ox & 63, by = y & 31, e = Math.min(bx, by, 63 - bx, 31 - by), id = Math.imul((ox >> 6) * 57 + row * 131 + 3, 2654435761) >>> 20;
    const a = at(big, x, y), b = at(mid, x, y), f = at(fine, x, y), v = 0.8 + (id % 19) / 55, joint = 1 - sm(0.6, 2.6, e + (f - 0.5) * 1.6);
    const raw = sm(0.545, 0.575, a * 0.72 + b * 0.28 + (id % 7) * 0.007), run = sm(0.55, 0.78, at(mid, x * 2.3 + 40, y * 0.1 + 60)) * 0.5;
    const kalk = 0.82 + b * 0.36; let r = mix(118 * kalk, 86 * v, raw), g = mix(117 * kalk, 68 * v, raw), c = mix(104 * kalk, 57 * v, raw); r = mix(r, raw > 0.5 ? 80 : 104, joint); g = mix(g, raw > 0.5 ? 75 : 101, joint); c = mix(c, raw > 0.5 ? 67 : 88, joint);
    const d = (0.7 + f * 0.45) * (1 - run); p[0] = r * d; p[1] = g * d * (1 - run * 0.1); p[2] = c * d * (1 - run * 0.2); p[3] = (1 - joint) * 0.62 - raw * 0.16 + f * 0.14 + (id % 5) * 0.02;
  },
  // 2,5 x 2,5 m betonggolv med vattenpölar
  conc(x, y, p) {
    const a = at(big, x, y), b = at(mid, x, y), f = at(fine, x, y), wet = sm(0.515, 0.56, a * 0.85 + b * 0.15), crack = Math.abs(at(big, x + 190, y + 310) + (b - 0.5) * 0.05 - 0.5), k = 1 - 0.6 * sm(0.006, 0.001, crack) * (1 - wet);
    const d = (0.55 + f * 0.6) * (0.75 + b * 0.5) * k * (1 - wet * 0.58); p[0] = 104 * d; p[1] = 101 * d; p[2] = 92 * d; p[3] = wet > 0.5 ? 0.3 : 0.42 + f * 0.22 - (1 - k) * 0.4; p[4] = 0.06 + wet * 0.94;
  },
  ceil(x, y, p) {
    const a = at(big, x, y), b = at(mid, x, y), f = at(fine, x, y);
    const ring = sm(0.045, 0, Math.abs(a - 0.6)) * 0.55, wet = sm(0.6, 0.72, a) * 0.35, peel = sm(0.6, 0.61, b * 0.7 + a * 0.3);
    const d = (0.7 + f * 0.4) * (1 - ring) * (1 - wet);
    p[0] = 138 * d * mix(1, 0.7, peel); p[1] = 130 * d * mix(1 - ring * 0.2, 0.66, peel); p[2] = 112 * d * mix(1 - ring * 0.4, 0.6, peel); p[3] = 0.5 - peel * 0.35 + f * 0.1;
  },
  wood(x, y, p) {
    const g = at(mid, x * 4, y * 0.22), f = at(fine, x * 2, y * 0.4), a = at(big, x, y);
    const v = (0.5 + g * 0.7 + f * 0.15) * (1 - sm(0.52, 0.8, a) * 0.45);
    p[0] = 158 * v; p[1] = 122 * v; p[2] = 88 * v; p[3] = g * 0.7;
  },
  metal(x, y, p) {
    const a = at(big, x, y), b = at(mid, x, y), f = at(fine, x, y), rust = sm(0.55, 0.6, a * 0.45 + b * 0.55), d = 0.75 + f * 0.35;
    p[0] = mix(168, 88 + b * 40, rust) * d; p[1] = mix(172, 54 + b * 26, rust) * d; p[2] = mix(160, 34 + b * 8, rust) * d; p[3] = 0.6 - rust * 0.3 + f * rust * 0.5;
  },
  cloth(x, y, p) {
    const a = at(big, x, y), b = at(mid, x, y), f = at(fine, x, y), weave = ((x >> 1) + (y >> 1)) & 1 ? 1 : 0.92;
    const st = sm(0.54, 0.72, a), fold = at(mid, x * 1.5, y * 0.2), d = weave * (0.6 + fold * 0.55) * (0.85 + f * 0.25);
    p[0] = mix(178, 104, st) * d; p[1] = mix(172, 78, st) * d; p[2] = mix(154, 54, st) * d; p[3] = fold * 0.9 + b * 0.2;
  },
  // hud: fläckig, ådrad och torr
  skin(x, y, p) {
    const a = at(big, x, y), b = at(mid, x, y), f = at(fine, x, y), vein = Math.max(0, 1 - Math.abs(at(big, x + 140, y + 60) + (b - 0.5) * 0.12 - 0.5) / 0.016), blot = sm(0.5, 0.68, b * 0.6 + a * 0.4), pore = sm(0.62, 0.75, f);
    const d = 0.72 + f * 0.36;
    p[0] = mix(mix(206, 136, blot), 104, vein * 0.55) * d; p[1] = mix(mix(202, 108, blot), 112, vein * 0.5) * d; p[2] = mix(mix(184, 98, blot), 122, vein * 0.45) * d; p[3] = 0.5 + vein * 0.22 - pore * 0.25 + f * 0.2;
  },
};

export async function makeMaterials(onProgress) {
  big = noiseTable(4, 5, 11); mid = noiseTable(16, 4, 23); fine = noiseTable(64, 3, 37);
  const spec = {
    wall: { s: 2.6 }, tile: { s: 1.6, shine: 60, sp: 0x6a7068 }, lino: { s: 2, shine: 34, sp: 0x34342e }, planks: { s: 1.6, shine: 14, sp: 0x1c1812 },
    ceil: { s: 2.4 }, wood: { s: 1.8, shine: 22, sp: 0x241c14 }, metal: { s: 2.2, shine: 40, sp: 0x55585a }, cloth: { s: 1.8 }, brick: { s: 2.4 }, conc: { s: 1.7, shine: 90, sp: 0xb0b8b8, wet: true }, skin: { s: 1.5, shine: 26, sp: 0x1c1f1e },
  };
  const mats = {}, names = Object.keys(spec);
  for (let i = 0; i < names.length; i++) {
    const k = names[i], o = spec[k], t = build(recipes[k], o.s, k !== 'wall', o.wet);
    mats[k] = o.shine
      ? new THREE.MeshPhongMaterial({ ...t, shininess: o.shine, specular: o.sp, vertexColors: true })
      : new THREE.MeshLambertMaterial({ ...t, vertexColors: true });
    onProgress?.((i + 1) / names.length);
    await new Promise(r => setTimeout(r));
  }
  // Enfärgat material för småsaker; färgen ligger i hörnpunkterna.
  mats.flat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 30, specular: 0x0b0b0b });
  mats.glow = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  big = mid = fine = null;
  return mats;
}

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function wrapText(x, text, maxW) {
  const out = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const w of para.split(' ')) {
      const t = line ? line + ' ' + w : w;
      if (x.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
    }
    out.push(line);
  }
  return out;
}
