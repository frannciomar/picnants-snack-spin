// Texturas procedurais (nenhum arquivo externo).
import * as THREE from 'three';
import { clamp, lerp, smooth } from './config.js';
export function prng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const lat = {};
function lattice(n, seed) { const k = n + '_' + seed; if (!lat[k]) { const r = prng(seed * 7919 + n), a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = r(); lat[k] = a; } return lat[k]; }
function vnoise(u, v, n, seed) { const L = lattice(n, seed), x = u * n, y = v * n, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy), x0 = ((xi % n) + n) % n, x1 = (x0 + 1) % n, y0 = ((yi % n) + n) % n, y1 = (y0 + 1) % n;
  return lerp(lerp(L[y0*n+x0], L[y0*n+x1], a), lerp(L[y1*n+x0], L[y1*n+x1], a), b); }
export function fbm(u, v, n, oct, seed = 1) { let s = 0, a = .5, t = 0; for (let i = 0; i < oct; i++) { s += a * vnoise(u, v, n, seed + i); t += a; a *= .5; n *= 2; } return s / t; }
export function worley(size, n, seed) { // devolve d1, d2 e id da célula, repetível
  const r = prng(seed), px = new Float32Array(n*n), py = new Float32Array(n*n); for (let i = 0; i < n*n; i++) { px[i] = r(); py[i] = r(); }
  const d1 = new Float32Array(size*size), d2 = new Float32Array(size*size), id = new Int32Array(size*size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const x = i / size * n, y = j / size * n, xi = x | 0, yi = y | 0; let a = 9, b = 9, k = 0;
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const cx = (xi + p + n) % n, cy = (yi + q + n) % n, c = cy*n+cx, dx = xi + p + px[c] - x, dy = yi + q + py[c] - y, d = dx*dx + dy*dy; if (d < a) { b = a; a = d; k = c; } else if (d < b) b = d; }
    const o = j*size+i; d1[o] = Math.sqrt(a); d2[o] = Math.sqrt(b); id[o] = k; }
  return { d1, d2, id };
}
export function tex(size, fn, srgb, rep = 1) { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), im = g.createImageData(size, size), d = im.data;
  for (let j = 0, o = 0; j < size; j++) for (let i = 0; i < size; i++, o += 4) { const q = fn(i, j); d[o] = q[0]; d[o+1] = q[1]; d[o+2] = q[2]; d[o+3] = q[3] ?? 255; }
  g.putImageData(im, 0, 0); return canvasTex(c, srgb, rep); }
export function canvasTex(c, srgb = true, rep = 1) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
export function normalFrom(h, size, k, rep) { return tex(size, (i, j) => { const l = h[j*size+(i+size-1)%size], r = h[j*size+(i+1)%size], u = h[((j+size-1)%size)*size+i], d = h[((j+1)%size)*size+i]; let x = (l - r) * k, y = (d - u) * k; const m = 1 / Math.hypot(x, y, 1); return [(x*m*.5+.5)*255, (y*m*.5+.5)*255, (m*.5+.5)*255]; }, false, rep); }

export function soil(size = 512) {
  const h = new Float32Array(size*size), w = worley(size, 26, 3), w2 = worley(size, 9, 8), peb = new Float32Array(size*size);
  for (let j = 0, o = 0; j < size; j++) for (let i = 0; i < size; i++, o++) { const u = i/size, v = j/size;
    const f = fbm(u, v, 5, 6, 2), g = fbm(u, v, 40, 3, 20), crumb = clamp(1 - w.d1[o] * 1.5);
    const stone = (w2.id[o] % 13 === 0) ? smooth(.26, .16, w2.d1[o]) : 0; peb[o] = stone;
    h[o] = f * .9 + crumb * .32 * (.4 + g) + g * .18 + stone * .35; }
  const map = tex(size, (i, j) => { const o = j*size+i, u = i/size, v = j/size, t = clamp((h[o] - .45) * 1.35), hue = fbm(u, v, 3, 3, 40), g = fbm(u, v, 90, 2, 55);
    let r = lerp(48, 138, t), gg = lerp(31, 99, t), b = lerp(20, 66, t); r = lerp(r, r * 1.12, hue); b = lerp(b, b * .8, hue);
    const s = peb[o], sh = 120 + g * 70; r = lerp(r, sh, s); gg = lerp(gg, sh * .93, s); b = lerp(b, sh * .82, s); const n = .84 + g * .32; return [r*n, gg*n, b*n]; }, true);
  return { map, normalMap: normalFrom(h, size, 5) };
}
export function chitin(size = 256) { const w = worley(size, 30, 12), h = new Float32Array(size*size); for (let o = 0; o < h.length; o++) h[o] = smooth(0, .4, w.d1[o]) * .5 + fbm((o%size)/size, (o/size|0)/size, 8, 4, 31) * .6; return normalFrom(h, size, 1.6, 2); }
export function label() { // rótulo de papel velho, inventado (limão)
  const W = 2048, HH = 768, c = document.createElement('canvas'); c.width = W; c.height = HH; const g = c.getContext('2d'), r = prng(21);
  g.fillStyle = '#e8d9b0'; g.fillRect(0, 0, W, HH); g.fillStyle = '#2f6b4a'; g.fillRect(0, 60, W, 26); g.fillRect(0, HH-86, W, 26); g.fillStyle = '#c8452f'; g.fillRect(0, 98, W, 8); g.fillRect(0, HH-106, W, 8);
  for (let k = 0; k < 2; k++) { const x = 300 + k * 1024; g.save(); g.translate(x, 385); g.rotate(-.25); g.fillStyle = '#efc62f'; g.beginPath(); g.ellipse(0, 0, 150, 108, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(148, 0, 30, 20, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-40, -44, 60, 24, -.3, 0, 7); g.fill(); g.fillStyle = '#3f8a4c'; g.beginPath(); g.ellipse(-150, -70, 78, 30, .6, 0, 7); g.fill(); g.restore();
    g.fillStyle = '#7a2f1d'; g.font = 'italic 700 150px Georgia, serif'; g.textAlign = 'center'; g.fillText('Limonada', x + 520, 400); g.font = '600 54px Georgia, serif'; g.fillText('do quintal', x + 520, 490); }
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${90+r()*60|0},${60+r()*30|0},20,${r()*.09})`; const q = 2 + r()*26; g.beginPath(); g.arc(r()*W, r()*HH, q, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; const im = 220; for (let e = 0; e < 2; e++) for (let i = 0; i <= im; i++) { const u = i / im, d = 8 + 95 * Math.pow(fbm(u, e * .3, 6, 5, 60 + e), 2) + (vnoise(u, .2, 5, 90 + e) > .72 ? 150 * vnoise(u, .5, 40, 91) : 0); g.beginPath(); g.rect(i/im*W - 1, e ? HH - d : 0, W/im + 3, d); g.fill(); }
  for (let i = 0; i < 7; i++) { const x = r()*W, y = r()*HH; for (let k = 0; k < 14; k++) { g.beginPath(); g.arc(x + (r()-.5)*90, y + (r()-.5)*60, 4 + r()*20, 0, 7); g.fill(); } }
  g.globalCompositeOperation = 'source-over'; return canvasTex(c);
}
export function soft() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return canvasTex(c); }
