// Comidas em cubo: texturas desenhadas por código, material e enfeites (folhas, palito, cobertura).
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/addons/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/addons/RoundedBoxGeometry.js';
import { clamp, lerp, smooth, STEP, WK, H, DEPTH, RM } from './config.js';
import { fbm, prng, worley } from './textures.js';
export const sunU = { value: 1 }, timeU = { value: 0 };
// j = cor do suco, top = enfeite, um = artigo + nome para as mensagens
export const FOODS = [
  { id: 'strawberry', j: [.90,.10,.09], top: 0 },
  { id: 'kiwi', j: [.42,.72,.08], top: -1 },
  { id: 'orange', j: [1.0,.46,.04], top: 1 },
  { id: 'watermelon', j: [.95,.16,.16], top: 2 },
  { id: 'bread', j: [.93,.72,.42], top: -1 },
  { id: 'cheese', j: [1.0,.74,.14], top: -1 },
  { id: 'sushi', j: [.97,.94,.88], top: -1 },
  { id: 'cake', j: [1.0,.55,.68], top: 3 },
  { id: 'sandwich', j: [.90,.66,.36], top: 4 },
  { id: 'blueberry', j: [.26,.28,.72], top: -1 },
];
export const POOLS = [[0,2,3,4,5], [0,1,2,3,4,5,6], [0,1,2,3,4,5,6,7], [0,1,2,3,4,5,6,7,8,9]]; // por nível
export const poolFor = (lv) => POOLS[Math.min(lv, POOLS.length - 1)];

// ---------- texturas (camadas: corte, lado, topo) ----------
const N = 256;
function layers() {
  const col = new Uint8Array(N*N*4*30), nor = new Uint8Array(N*N*4*30), h = new Float32Array(N*N);
  const f1 = new Float32Array(N*N), f2 = new Float32Array(N*N), f3 = new Float32Array(N*N); for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o++) { f1[o] = fbm(i/N, j/N, 4, 4, 3); f2[o] = fbm(i/N, j/N, 32, 3, 9); f3[o] = fbm(i/N, j/N, 14, 3, 27); }
  const wA = worley(N, 13, 4), wB = worley(N, 34, 6), wC = worley(N, 7, 11), wP = worley(N, 15, 21), wQ = worley(N, 56, 5), r = prng(8), spr = []; for (let i = 0; i < 26; i++) spr.push([r(), r(), r()*3.14, r()*5 | 0]);
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], mul = (a, k) => [a[0]*k, a[1]*k, a[2]*k];
  const at = (u, v) => (clamp(v*N | 0, 0, N-1))*N + clamp(u*N | 0, 0, N-1);
  const edge = (u, v) => Math.min(u, v, 1-u, 1-v), box = (u, v, cu, cv, hw, hh, s = .012) => smooth(s, -s, Math.max(Math.abs(u-cu)-hw, Math.abs(v-cv)-hh));
  // sementes em xadrez: devolve distância e posição dentro da casa
  const seeds = (u, v, n) => { const y = v*n, row = Math.floor(y), x = u*n + (row & 1)*.5, cx = x - Math.floor(x) - .5, cy = y - row - .5; return [cx, cy]; };
  // cada função devolve [cor, altura, aspereza]
  const straw = (u, v, o, top) => { const [cx, cy] = seeds(u, v, 5), d = Math.hypot(cx*1.15, cy), pit = smooth(.36, .10, d), sd = smooth(.135, .10, Math.hypot(cx*1.7, cy*.95)); let c = mix([206, 12, 18], [236, 34, 24], f1[o]*1.2); if (!top) c = mix(c, [246, 74, 44], smooth(.86, 1, v)*.5); c = mul(c, 1 - pit*.34); c = mix(c, mix([236, 186, 84], [190, 120, 40], f2[o]), sd); return [c, .62 - pit*.55 + sd*.42 + f1[o]*.12, sd ? .4 : .20]; };
  const kiwiIn = (u, v, o) => { const x = u-.5, y = v-.5, d = Math.pow(Math.pow(Math.abs(x), 2.8) + Math.pow(Math.abs(y), 2.8), 1/2.8), a = Math.atan2(y, x), ray = .5 + .5*Math.sin(a*34 + f3[o]*3); let c = mix([150, 200, 40], [104, 164, 22], smooth(.12, .42, d)); c = mix(c, [186, 222, 84], ray*.4*smooth(.12, .22, d)); c = mix(c, [240, 240, 198], smooth(.15, .09, d)); const k = a/6.2832*22, kk = k - Math.floor(k) - .5, off = (Math.floor(k) & 1)*.05, sd = smooth(.030, .021, Math.hypot(kk*d*.285*1.5, (d - .225 - off)*.55)); c = mix(c, [24, 18, 12], sd); return [c, .5 + ray*.08 + sd*.3 - smooth(.15, .1, d)*.06, sd ? .25 : .22]; };
  const kiwiSkin = (u, v, o) => { const fz = clamp(f2[o]*.7 + smooth(.5, .1, wQ.d1[o])*.4); return [mix([84, 54, 22], [164, 122, 64], fz), .3 + fz*.6, .95]; };
  const orange = (u, v, o) => { const d = wP.d1[o], p = smooth(.34, .08, d), b = smooth(.28, .5, d), q = smooth(.32, .1, wB.d1[o])*(1 - p); let c = mix([240, 112, 0], [255, 150, 14], f1[o]); c = mix(c, [255, 184, 62], b*.42); c = mix(c, [186, 70, 0], clamp(p*.62 + q*.22)); return [c, .62 - p*.62 - q*.2 + b*.34 + f1[o]*.1, .36 + p*.25]; };
  const orangeIn = (u, v, o) => { const x = u-.5, y = v-.5, d = Math.pow(Math.pow(Math.abs(x), 4) + Math.pow(Math.abs(y), 4), .25), a = Math.atan2(y, x)/6.2832*10 + .5, k = Math.abs(a - Math.round(a)), w = smooth(.055, .03, k*Math.hypot(x, y)*.63*2) , cen = smooth(.07, .05, d), rim = smooth(.425, .445, d), pi = Math.max(w, cen, smooth(.41, .425, d)); let c = mix([255, 150, 10], [255, 186, 50], f3[o]); c = mix(c, [255, 236, 196], pi); c = mix(c, [246, 122, 4], smooth(.465, .48, d)); return [c, .6 - pi*.18 + f3[o]*.22*(1-pi), pi ? .5 : .16]; };
  const melon = (u, v, o) => { const w = Math.sin((u + (f1[o]-.5)*.16)*6.2832*3.5 + Math.sin(v*21 + f1[o]*9)*.42), s = smooth(-.05, .45, w + (f3[o]-.5)*1.1); const g = f2[o]; return [mul(mix([146, 196, 74], [22, 74, 28], s), .9 + g*.2), .5 + f1[o]*.1 + g*.22 - s*.1, .27]; };
  const melonTop = (u, v, o) => { const x = u-.5, y = v-.5, a = Math.atan2(y, x), w = Math.sin(a*8 + (f1[o]-.5)*5), s = smooth(-.05, .45, w + (f3[o]-.5)); return [mix([146, 196, 74], [22, 74, 28], s*smooth(.05, .16, Math.hypot(x, y))), .5, .24]; };
  const melonIn = (u, v, o) => { const e = edge(u, v); let c = mix([232, 38, 44], [250, 84, 74], f3[o]); c = mix(c, [250, 214, 190], smooth(.10, .07, e)); c = mix(c, [206, 228, 150], smooth(.07, .045, e)); c = mix(c, [30, 92, 34], smooth(.03, .018, e)); let sd = 0; for (const [a, b, q] of [[.32,.35,.4],[.66,.30,-.5],[.5,.55,0],[.28,.68,-.3],[.72,.67,.5],[.5,.24,.1]]) { const x = u-a, y = v-b, X = x*Math.cos(q)+y*Math.sin(q), Y = -x*Math.sin(q)+y*Math.cos(q); sd = Math.max(sd, smooth(.036, .028, Math.hypot(X*1.5, Y*.85))); } c = mix(c, [26, 14, 10], sd); return [c, .5 + f3[o]*.24*(e > .1 ? 1 : 0) + sd*.3, sd ? .15 : .2]; };
  const crust = (u, v, o) => { const e = edge(u, v); let c = mix([232, 164, 78], [186, 104, 36], clamp(f1[o]*1.1 + smooth(.55, 1, v)*.45 - .12)); c = mix(c, [246, 208, 140], smooth(.30, .12, v)*.55); c = mul(c, .92 + f2[o]*.16); c = mix(c, [150, 78, 26], smooth(.09, 0, e)*.45); const q = smooth(.26, .08, wB.d1[o])*smooth(.35, .6, f3[o]); c = mul(c, 1 - q*.22); return [c, .5 + f1[o]*.24 + f2[o]*.3 - q*.3, .66]; };
  const crustTop = (u, v, o) => { let c = mix([206, 124, 46], [160, 80, 26], f1[o]*1.1), g = 0; for (const q of [-.32, 0, .32]) g = Math.max(g, smooth(.075, .02, Math.abs((u - .5) - (v - .5)*.45 - q) + (f3[o]-.5)*.05)*smooth(.06, .14, edge(u, v))); c = mix(c, [252, 226, 172], g); const fl = smooth(.58, .72, f2[o])*.5; c = mix(c, [255, 246, 226], fl*(1-g)); return [c, .72 - g*.5 + f2[o]*.12, .66]; };
  const crumb = (u, v, o) => { const e = edge(u, v), p = smooth(.34, .16, wA.d1[o])*smooth(.4, .55, f3[o] + .06), q = smooth(.3, .1, wB.d1[o])*.5; let c = mix([255, 240, 204], [246, 218, 164], f1[o]); c = mul(c, 1 - p*.22 - q*.10); c = mix(c, [184, 104, 38], smooth(.085, .06, e)); return [c, .7 - p*.6 - q*.3, .85]; };
  const hol = [[.27,.70,.135],[.70,.76,.085],[.62,.36,.155],[.24,.27,.075],[.88,.52,.06],[.44,.55,.045],[.86,.17,.07]];
  const cheese = (H0, k) => (u, v, o) => { let c = mix([255, 200, 44], [252, 180, 20], f1[o]), d = 0, rm = 0; for (const [a, b, q] of H0) { const t = Math.hypot(u-a, v-b); d = Math.max(d, smooth(q, q*.72, t)); rm = Math.max(rm, smooth(.02, .0, Math.abs(t - q*1.02))); } c = mix(mul(c, k), [198, 122, 4], d*.85); c = mix(c, [255, 224, 110], rm*.5*(1-d)); const q = smooth(.22, .08, wB.d1[o])*(1 - d); c = mul(c, 1 - q*.12); return [c, .8 - d*.75 + f3[o]*.07 - q*.13, .38]; };
  const nori = (u, v, o) => { const s = f2[o]*.6 + f3[o]*.4; return [mix([10, 22, 16], [38, 62, 42], s), .4 + f2[o]*.4, .42]; };
  const rice = (o) => { const e = smooth(.02, .16, wA.d2[o] - wA.d1[o]); return [mix([212, 206, 188], [255, 253, 246], e), .25 + e*.55, .38]; };
  const sushi = (u, v, o) => { const e = edge(u, v); if (e < .085) return nori(u, v, o); let q = rice(o); const m = box(u, v, .5, .5, .235, .235, .01); if (m > .02) { let c, hh = .8; if (v > .5) { const st = smooth(.35, .5, Math.abs(((u*1.0 + v*.55)*7 % 1) - .5)); c = mix([255, 126, 74], [255, 208, 180], st*.8); } else if (u < .5) c = mix([176, 206, 84], [122, 170, 54], smooth(.27, .5, u)); else { c = mix([214, 238, 178], [58, 132, 56], smooth(.70, .725, u)); } const gp = Math.max(smooth(.016, .004, Math.abs(v-.5)), v < .5 ? smooth(.016, .004, Math.abs(u-.5)) : 0); c = mul(c, 1 - gp*.55); hh -= gp*.5; q = [mix(q[0], c, m), lerp(q[1], hh, m), .22]; } q[0] = mul(q[0], 1 - smooth(.115, .085, e)*.4); return q; };
  const sponge = (u, v, o) => { const jam = box(u, v, .5, .30, 1, .045, .012), p = smooth(.3, .12, wB.d1[o]); let c = mix([255, 224, 150], [240, 190, 104], f1[o]); c = mul(c, 1 - p*.18); c = mix(c, [206, 24, 52], jam); return [c, .5 - p*.3 + jam*.16, jam ? .2 : .85]; };
  const SP = [[255,255,255],[255,214,60],[80,190,250],[130,220,90],[250,80,90]], cakeTop = (u, v, o) => { let c = mix([255, 138, 176], [255, 168, 200], f1[o]), hh = .5 + f1[o]*.2; for (const [a, b, q, k] of spr) { const x = u - .05 - a*.9, y = v - .05 - b*.9, X = x*Math.cos(q)+y*Math.sin(q), Y = -x*Math.sin(q)+y*Math.cos(q), s = smooth(.004, -.004, Math.max(Math.abs(X)-.034, Math.abs(Y)-.011)); if (s > 0) { c = mix(c, SP[k], s); hh += s*.4; } } return [c, hh, .24]; };
  const icing = (u, v, o) => [mix([255, 132, 172], [255, 170, 202], f1[o]), .45 + f3[o]*.35, .24];
  const cakeIn = (u, v, o) => { const q = sponge(u, v, o), m = box(u, v, .5, .62, 1, .05, .012), e = Math.min(u, 1-u, 1-v) + Math.sin((u + v)*31)*.008, k = smooth(.105, .085, e); return [mix(mix(q[0], [255, 250, 240], m), icing(u, v, o)[0], k), lerp(q[1] + m*.15, .8, k), k > .5 ? .24 : m ? .4 : q[2]]; };
  const sand = (u, v, o) => { const w = (k, a) => Math.sin(u*6.2832*k + a)*.012; let c, hh = .6, ro = .7; const dark = (d) => 1 - smooth(.03, 0, d)*.42; if (v > .70 || v < .22) { const t = v > .5 ? (v-.70)/.30 : v/.22, c0 = mix([255, 234, 190], [244, 206, 144], f1[o]), ed = v > .5 ? smooth(.72, .84, t) : smooth(.2, .1, t); c = mix(c0, [186, 110, 44], ed); hh = .75 - smooth(.3, .1, wB.d1[o])*.25*(1-ed); if (v > .5) c = mul(c, dark(v - .70)); } else if (v > .585 + w(5, 0)) { c = mix([88, 168, 40], [172, 216, 84], f3[o]*1.1); hh = .95 + w(5, 0)*6; ro = .32; c = mul(c, dark(.70 - v)); } else if (v > .465) { c = mix([222, 40, 26], [246, 92, 60], f3[o]); hh = .65; ro = .2; c = mul(c, dark(.585 + w(5, 0) - v)); } else if (v > .375 + w(3, 1)) { c = [255, 196, 36]; hh = .85; ro = .35; } else { c = mix([244, 150, 146], [226, 112, 116], f1[o]); hh = .6; ro = .32; c = mul(c, dark(.375 + w(3, 1) - v)); } return [c, hh, ro]; };
  const sandTop = (u, v, o) => { const e = edge(u, v); let c = mix([250, 214, 150], [222, 160, 84], f1[o]*1.2); const g = smooth(.04, .015, Math.abs(((u + v)*3 % 1) - .5)*.33); c = mix(c, [140, 74, 24], g*.6*smooth(.05, .12, e)); c = mix(c, [176, 100, 38], smooth(.09, .05, e)); return [c, .6 + f2[o]*.2 - g*.2, .75]; };
  const berry = (star) => (u, v, o) => { const x = u-.5, y = v-.5, d = Math.hypot(x, y), a = Math.atan2(y, x), bloom = smooth(.34, .72, f1[o])*.75; let c = mix([34, 42, 122], [122, 142, 214], bloom), hh = .6; if (star) { const R = .15 + .085*Math.pow(Math.abs(Math.cos(a*2.5)), 1.2), m = smooth(R + .012, R - .012, d), i = smooth(.115, .09, d); c = mix(c, [24, 26, 74], m*.9); c = mix(c, [92, 88, 128], i*.75); hh += m*.32 - i*.5; } return [c, hh, lerp(.32, .6, bloom)]; };
  const berryIn = (u, v, o) => { const e = edge(u, v), d = Math.hypot(u-.5, v-.5); let c = mix([236, 226, 244], [190, 160, 222], smooth(.04, .34, d + (f3[o]-.5)*.2)); c = mix(c, [112, 62, 156], smooth(.2, .08, e)); c = mix(c, [36, 40, 116], smooth(.07, .05, e)); let sd = 0; for (let k = 0; k < 7; k++) { const a = k*.8976 + .3; sd = Math.max(sd, smooth(.026, .016, Math.hypot(u - .5 - Math.cos(a)*.17, v - .5 - Math.sin(a)*.17))); } c = mix(c, [92, 54, 74], sd); return [c, .5 + f3[o]*.2 + sd*.2, .22]; };
  const strawIn = (u, v, o) => { const x = u-.5, y = v-.5, d = Math.pow(Math.pow(Math.abs(x), 3) + Math.pow(Math.abs(y), 3), 1/3), a = Math.atan2(y, x), ray = Math.pow(.5 + .5*Math.sin(a*20), 3); let c = mix([255, 232, 214], [250, 104, 90], smooth(.05, .28, d)); c = mix(c, [226, 24, 26], smooth(.26, .44, d)); c = mix(c, [255, 214, 200], ray*.45*smooth(.12, .2, d)*smooth(.42, .34, d)); return [c, .5 + ray*.1 + f3[o]*.12, .2]; };
  const kF = (u, v, o) => { const e = edge(u, v), k = smooth(.095, .075, e), a = kiwiIn(u, v, o); if (k <= 0) return a; const b = kiwiSkin(u, v, o); return [mix(mix(a[0], [214, 226, 150], .6), b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; };
  const rind = (u, v, o) => { const s = f2[o]; return [mix([240, 178, 46], [204, 132, 22], clamp(f1[o]*.9 + s*.25)), .5 + s*.22 + f1[o]*.1, .5]; };
  const cheeseIn = (u, v, o) => { const a = cheese(hol, 1)(u, v, o), k = smooth(.055, .035, edge(u, v)); return [mix(a[0], rind(u, v, o)[0], k), a[1], a[2]]; };
  // por comida: [corte (frente e verso), lados e base, topo]. Só a frente e o verso mostram o miolo; o resto é casca ou cobertura
  const side0 = (u,v,o) => straw(u,v,o,0), F = [
    [strawIn, side0, (u,v,o) => straw(u,v,o,1)], [kF, kiwiSkin, kiwiSkin], [orangeIn, orange, orange], [melonIn, melon, melonTop],
    [crumb, crust, crustTop], [cheeseIn, rind, rind], [sushi, nori, nori], [cakeIn, icing, cakeTop], [sand, sandTop, sandTop], [berryIn, berry(0), berry(1)] ];
  const NK = [4.2, 3, 3.2, 1.9, 3, 4.5, 3, 3.2, 3.2, 2.6]; let L = 0;
  for (let f = 0; f < 10; f++) for (let k = 0; k < 3; k++, L++) { const fn = F[f][k], b = L*N*N*4;
    if (k && F[f][k-1] === fn) { const p = b - N*N*4; col.copyWithin(b, p, b); nor.copyWithin(b, p, b); continue; }
    for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o++) { const q = fn((i+.5)/N, (j+.5)/N, o), p = b + o*4; col[p] = clamp(q[0][0], 0, 255); col[p+1] = clamp(q[0][1], 0, 255); col[p+2] = clamp(q[0][2], 0, 255); col[p+3] = q[2]*255; h[o] = q[1]; }
    const kN = NK[f]; for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o++) { const l = h[j*N + Math.max(0, i-1)], rr = h[j*N + Math.min(N-1, i+1)], d = h[Math.max(0, j-1)*N + i], u = h[Math.min(N-1, j+1)*N + i], x = (l-rr)*kN, y = (d-u)*kN, m = 1/Math.hypot(x, y, 1), p = b + o*4; nor[p] = (x*m*.5+.5)*255; nor[p+1] = (y*m*.5+.5)*255; nor[p+2] = (m*.5+.5)*255; nor[p+3] = clamp(h[o])*255; } }
  const mk = (d, srgb) => { const t = new THREE.DataArrayTexture(d, N, N, 30); t.format = THREE.RGBAFormat; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  return { c: mk(col, true), n: mk(nor, false) };
}
let TX; const tx = () => TX ??= layers();

// ---------- geometria ----------
export const cubeGeo = (() => { const c = {}; return (seg = 3, rad = .095) => { const k = seg + '_' + rad; if (!c[k]) { const g = c[k] = new RoundedBoxGeometry(1, 1, 1, seg, rad); g.deleteAttribute('uv'); } return c[k]; }; })();
const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n*3), q = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([q.r, q.g, q.b], i*3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const bar = (w, h, d, c, f) => { const g = new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d)*.22); g.deleteAttribute('uv'); f?.(g); return paint(g, c); };
let TOPS; export function topGeos() { if (TOPS) return TOPS; const leaf = (a, L, w, up, c) => [0, 1, 2].map(i => bar(w*(1 - i*.27), .035, L/3 + .02, i % 2 ? c : new THREE.Color(c).offsetHSL(0, 0, .02), g => { g.rotateX(-[.15, .55, .2][i]*up); g.translate(0, .525 + [0, .05, .115][i]*up, .07 + L/3*(i + .5)); g.rotateY(a); }));
  const M = (a) => mergeGeometries(a.map(g => g.index ? g.toNonIndexed() : g));
  return TOPS = [
    M([...[.3, 1.55, 2.8, 4.1, 5.3].flatMap((a, i) => leaf(a, .36, .17, 1 + (i%2)*.35, 0x4c8f22)), bar(.075, .24, .075, 0x6da838, g => g.translate(0, .61, 0))]),
    M([bar(.12, .06, .12, 0x5d7a2a, g => g.translate(0, .52, 0)), ...leaf(1.1, .38, .22, 1.3, 0x2f7a26)]),
    M([bar(.09, .16, .09, 0x7c8a3a, g => g.translate(0, .57, 0)), bar(.09, .08, .24, 0x8a9a44, g => g.translate(0, .65, .08)), bar(.08, .13, .08, 0x7c8a3a, g => g.translate(0, .72, .18))]),
    M([bar(.52, .10, .52, 0xfff6ea, g => g.translate(0, .54, 0)), bar(.34, .10, .34, 0xfffaf2, g => { g.rotateY(.5); g.translate(0, .62, 0); }), bar(.22, .20, .22, 0xd0101c, g => g.translate(0, .76, 0))]),
    M([bar(.045, .42, .045, 0xe2bd7c, g => g.translate(0, .70, 0)), bar(.20, .17, .20, 0x8aa32c, g => g.translate(0, .72, 0)), bar(.09, .03, .09, 0xc8321c, g => g.translate(0, .82, 0))]),
  ]; }

// pelinhos do kiwi: fios finos (um triângulo cada) que nascem na casca e seguem a curva das quinas. Na frente e atrás só na beirada marrom, para não cobrir a polpa
let FUR; export function furGeo() { if (FUR) return FUR; const r = prng(77), P = [], NR = [], C = [], R = .095, A = .5 - R, v = THREE.Vector3, p = new v(), n = new v(), d = new v(), s = new v(), root = new THREE.Color(0x6a4620), tip = new THREE.Color(0xe0b978), lo = new THREE.Color(), hi = new THREE.Color();
  const hair = (x, y, z) => { p.set(clamp(x, -A, A), clamp(y, -A, A), clamp(z, -A, A)); n.set(x, y, z).sub(p).normalize(); p.addScaledVector(n, R - .004); const L = .050 + r()*.040, w = .011 + r()*.005; d.set(r() - .5, r() - .62, r() - .5).multiplyScalar(.7).add(n).normalize(); s.set(r() - .5, r() - .5, r() - .5).cross(d).normalize().multiplyScalar(w); const k = .8 + r()*.35; lo.copy(root).multiplyScalar(k); hi.copy(tip).multiplyScalar(k); P.push(p.x - s.x, p.y - s.y, p.z - s.z, p.x + s.x, p.y + s.y, p.z + s.z, p.x + d.x*L, p.y + d.y*L, p.z + d.z*L); for (const c of [lo, lo, hi]) { C.push(c.r, c.g, c.b); NR.push(n.x, n.y, n.z); } };
  const M = 9; for (const [a, b, c] of [[0, 1, 2], [2, 1, 0], [0, 2, 1]]) for (const g of [-.5, .5]) for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const q = [0, 0, 0]; q[a] = (i + r())/M - .5; q[b] = (j + r())/M - .5; q[c] = g; if (c === 2) { if (Math.max(Math.abs(q[0]), Math.abs(q[1])) < .415) continue; } hair(...q); }
  for (let e = 0; e < 4; e++) for (const g of [-.47, .47]) for (let i = 0; i < 18; i++) { const t = (i + r())/18 - .5, o = e & 1 ? .47 : -.47; e < 2 ? hair(t, o, g) : hair(o, t, g); } // reforço nas quinas da frente e de trás: é onde o contorno felpudo aparece
  const G = FUR = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(NR, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return G; }
export const HAIRY = 1; // kiwi

// ---------- material ----------
const HEAD_F = 'varying vec4 vF; varying vec3 vL, vNl, vBx, vBy, vBz; uniform highp sampler2DArray uFC, uFN; uniform float uSun, uTime;\n';
const BODY_F = `
  vec3 fw=pow(abs(normalize(vNl)),vec3(7.)); fw/=fw.x+fw.y+fw.z; float fl=floor(vF.x+.5)*3., lz=fl, lx=fl+1., ly=vNl.y>0.?fl+2.:fl+1.; // corte só na frente e no verso (z); no copo, z aponta para fora
  vec2 qz=clamp(vL.xy+.5,.004,.996), qx=clamp(vL.zy+.5,.004,.996), qy=clamp(vL.xz+.5,.004,.996);
  vec4 fc=texture(uFC,vec3(qz,lz))*fw.z+texture(uFC,vec3(qx,lx))*fw.x+texture(uFC,vec3(qy,ly))*fw.y;
  vec4 nz=texture(uFN,vec3(qz,lz)), nx=texture(uFN,vec3(qx,lx)), ny=texture(uFN,vec3(qy,ly)); vec3 nl=normalize(vNl); float fh=nz.a*fw.z+nx.a*fw.x+ny.a*fw.y;
  nz.xy=nz.xy*2.-1.; nx.xy=nx.xy*2.-1.; ny.xy=ny.xy*2.-1.; nl=normalize(nl+vec3(nz.x,nz.y,0.)*fw.z+vec3(0.,nx.y,nx.x)*fw.x+vec3(ny.x,0.,ny.y)*fw.y);
  vec3 al=abs(vL); float mx=max(al.x,max(al.y,al.z)), mn=min(al.x,min(al.y,al.z)), e2=al.x+al.y+al.z-mx-mn; float ao=1.-smoothstep(.38,.5,e2)*.36;
  diffuseColor.rgb=fc.rgb*ao*(.62+.38*smoothstep(0.,.55,fh))*(.95+.10*fract(vF.y*7.3));`;
function patchFood(s, wrap) { const t = tx(); Object.assign(s.uniforms, { uFC: { value: t.c }, uFN: { value: t.n }, uSun: sunU, uTime: timeU });
  s.fragmentShader = s.fragmentShader.replace('void main() {', HEAD_F + 'void main() {').replace('#include <map_fragment>', BODY_F).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(fc.a,.05,1.);')
    .replace('#include <normal_fragment_maps>', 'normal=normalize(vBx*nl.x+vBy*nl.y+vBz*nl.z);')
    .replace('#include <emissivemap_fragment>', `vec3 vd=normalize(vViewPosition); float thin=pow(1.-abs(dot(vd,normal)),2.5);
      totalEmissiveRadiance+=diffuseColor.rgb*(.07+.30*thin)*(.12+uSun*(.35+.65*smoothstep(-.5,.5,vL.y)));
      float gl=vF.z; float ring=smoothstep(.34,.5,e2); totalEmissiveRadiance+=vec3(1.,.93,.70)*gl*(.18+.9*ring);`); }
const VWRAP = `attribute vec4 aP; attribute vec4 aC; attribute vec4 aD;
  vec3 dirW(vec3 n){ float c=cos(aP.z), s=sin(aP.z); n=vec3(n.x*c-n.y*s, n.x*s+n.y*c, n.z); float a=aP.x*${STEP.toFixed(6)}; float ca=cos(a), sa=sin(a); return vec3(ca*n.x+sa*n.z, n.y, -sa*n.x+ca*n.z); }
  vec3 wrapP(vec3 q){ float c=cos(aP.z), s=sin(aP.z); vec3 k=q*aP.w; k=vec3(k.x*c-k.y*s, k.x*s+k.y*c, k.z); k.y=(k.y+.5)*(1.-aD.x)-.5; k.x*=.975+aD.x*.02; k.y*=.98; k.z*=.98; float a=aP.x*${STEP.toFixed(6)}; float r=${RM.toFixed(4)}+k.z*${DEPTH.toFixed(4)}; float l=k.x*r*${WK.toFixed(6)}; float ca=cos(a), sa=sin(a); return vec3(ca*l+sa*r, (aP.y+k.y)*${H.toFixed(4)}, -sa*l+ca*r); }\n`;
const patchWrap = (s) => { s.vertexShader = s.vertexShader.replace('void main() {', VWRAP + 'varying vec4 vF; varying vec3 vL, vNl, vBx, vBy, vBz;\nvoid main() {\n vL=position; vNl=normal; vF=aC; vBx=normalMatrix*dirW(vec3(1.,0.,0.)); vBy=normalMatrix*dirW(vec3(0.,1.,0.)); vBz=normalMatrix*dirW(vec3(0.,0.,1.));')
  .replace('#include <begin_vertex>', 'vec3 transformed=wrapP(position);').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal=dirW(objectNormal);'); };
// versão solta: InstancedMesh comum, atributo aF = [comida, semente, brilho], aT = afunilamento
const patchPlain = (s) => { s.vertexShader = s.vertexShader.replace('void main() {', `attribute vec3 aF; attribute float aT; varying vec4 vF; varying vec3 vL, vNl, vBx, vBy, vBz;\nvoid main() {
  vF=vec4(aF,0.); vNl=normal; vL=position; mat3 fim=mat3(modelViewMatrix)*mat3(instanceMatrix); vBx=normalize(fim[0]); vBy=normalize(fim[1]); vBz=normalize(fim[2]);`).replace('#include <begin_vertex>', 'vec3 transformed=position; if(aT>1.5) transformed.y*=1.+(aT-2.)*position.z; else transformed.x*=1.+aT*position.z;'); };
let mW, mP, dW, tW, tP, dT;
export function foodMat(wrap) { if (wrap) { if (!mW) { mW = new THREE.MeshStandardMaterial({ envMapIntensity: .95 }); mW.onBeforeCompile = (s) => { patchFood(s); patchWrap(s); }; mW.customProgramCacheKey = () => 'fw'; } return mW; }
  if (!mP) { mP = new THREE.MeshStandardMaterial({ envMapIntensity: .95 }); mP.onBeforeCompile = (s) => { patchFood(s); patchPlain(s); }; mP.customProgramCacheKey = () => 'fp'; } return mP; }
export const wrapDepth = () => { if (!dW) { dW = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dW.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('void main() {', VWRAP + 'void main() {').replace('#include <begin_vertex>', 'vec3 transformed=wrapP(position);'); }; } return dW; };
const FLAT = 'vec3 tq=position; float op=aD.y; tq.y=.504+(tq.y-.504)*mix(.045,1.,op); tq.xz*=mix(.55,1.,smoothstep(0.,.5,op));';
export function topMat(wrap) { const base = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, envMapIntensity: .8 }); const em = (s) => { s.uniforms.uSun = sunU; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uSun;\nvoid main() {').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*.16*uSun;'); };
  if (wrap) { if (!tW) { tW = base(); tW.onBeforeCompile = (s) => { em(s); s.vertexShader = s.vertexShader.replace('void main() {', VWRAP + 'void main() {').replace('#include <begin_vertex>', FLAT + ' vec3 transformed=wrapP(tq);').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal=dirW(objectNormal);'); }; tW.customProgramCacheKey = () => 'tw'; } return tW; }
  if (!tP) { tP = base(); tP.onBeforeCompile = em; tP.customProgramCacheKey = () => 'tp'; } return tP; }
let fW, fP; export function furMat(wrap) { const mk = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, envMapIntensity: .8, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.uniforms.uSun = sunU; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uSun;\nvoid main() {').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*.14*uSun;'); if (wrap) s.vertexShader = s.vertexShader.replace('void main() {', VWRAP + 'void main() {').replace('#include <begin_vertex>', 'vec3 transformed=wrapP(position);').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal=dirW(objectNormal);'); }; m.customProgramCacheKey = () => wrap ? 'pw' : 'pp'; return m; }; return wrap ? fW ??= mk() : fP ??= mk(); }
export const topDepth = () => { if (!dT) { dT = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dT.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('void main() {', VWRAP + 'void main() {').replace('#include <begin_vertex>', FLAT + ' vec3 transformed=wrapP(tq);'); }; } return dT; };
export const VWRAP_SRC = VWRAP;

// Conjunto de cubos soltos (jardim e efeitos). add(matriz, comida, semente, brilho, enfeite, afunilamento)
export class FoodSet {
  constructor(max, seg = 3, rad = .095, tops = false) { const g = cubeGeo(seg, rad).clone(); this.a = new THREE.InstancedBufferAttribute(new Float32Array(max*3), 3); g.setAttribute('aF', this.a); this.tp = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); g.setAttribute('aT', this.tp); this.mesh = new THREE.InstancedMesh(g, foodMat(false), max); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.count = 0; if (seg > 1) { const l = cubeGeo(1, rad).clone(); l.setAttribute('aF', this.a); l.setAttribute('aT', this.tp); this.mesh.userData.lo = l; } this.max = max; this.n = 0; this.group = new THREE.Group(); this.group.add(this.mesh);
    if (tops) this.tops = topGeos().map(q => { const m = new THREE.InstancedMesh(q, topMat(false), tops); m.count = 0; m.frustumCulled = false; m.castShadow = true; this.group.add(m); return m; }); }
  // só cria os pelinhos se aparecer um kiwi no conjunto
  hair(m) { const h = this.fur ??= (() => { const q = new THREE.InstancedMesh(furGeo(), furMat(false), Math.min(this.max, 48)); q.count = 0; q.frustumCulled = false; q.receiveShadow = true; this.group.add(q); return q; })(); if (h.count < h.instanceMatrix.count) h.setMatrixAt(h.count++, m); }
  begin() { this.n = 0; if (this.fur) this.fur.count = 0; this.tops?.forEach(t => t.count = 0); }
  add(m, f, seed = 0, glow = 0, top = false, taper = 0) { if (this.n >= this.max) return; const i = this.n++; this.mesh.setMatrixAt(i, m); this.a.setXYZ(i, f, seed, glow); this.tp.setX(i, taper); if (f === HAIRY) this.hair(m); if (top && this.tops && FOODS[f].top >= 0) { const t = this.tops[FOODS[f].top]; if (t.count < t.instanceMatrix.count) t.setMatrixAt(t.count++, m); } }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = true; this.a.needsUpdate = this.tp.needsUpdate = true; if (this.fur) { this.fur.visible = this.fur.count > 0; this.fur.instanceMatrix.needsUpdate = true; } this.tops?.forEach(t => { t.visible = t.count > 0; t.instanceMatrix.needsUpdate = true; }); }
}
