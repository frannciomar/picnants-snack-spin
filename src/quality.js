// Qualidade gráfica: Low, Medium e High trocam na hora. Quem pesa é o número de pixels; depois vêm o desfoque, as sombras e os cantos arredondados.
import { save, store } from './save.js';
export const NAMES = ['low', 'medium', 'high'];
// dpr = teto de resolução; taps/msaa = desfoque; sh = tamanho das sombras e a cada quantos quadros elas mudam; simple = peças de canto reto; grass = parte da grama
export const Q = { low: { dpr: 1.2, post: false, sh: 768, every: 3, simple: true, grass: .4 }, medium: { dpr: 1.5, post: true, taps: 12, msaa: 2, sh: 1024, every: 2, simple: false, grass: .7 }, high: { dpr: 2, post: true, taps: 22, msaa: 4, sh: 1536, every: 1, simple: false, grass: 1 } };
// palpite para aparelho fraco: placa, memória e núcleos. Quem não diz nada (iPhone) começa em High e o medidor de quadros desce se precisar
export function guess(gl, coarse) { let g = ''; try { const e = gl.getExtension('WEBGL_debug_renderer_info'); g = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { /* escondida */ }
  const mem = navigator.deviceMemory || 0, cores = navigator.hardwareConcurrency || 0, apple = /apple/i.test(g); if (/swiftshader|llvmpipe|software|basic render/i.test(g) || /mali-(4|t)\d|mali-g(31|51)\b|adreno\D*[2-5]\d\d\b|powervr|videocore|tegra/i.test(g) || mem && mem <= 2 || coarse && !apple && cores && cores <= 4) return 'low';
  return /mali-g(52|57|68)\b|adreno\D*6[01]\d\b|intel.*(hd|uhd) graphics/i.test(g) || mem && mem <= 4 && !apple || coarse && !apple && cores && cores <= 6 ? 'medium' : 'high'; }
let now = 'high', put = null, auto = 'high', low = 0, from = null, stuck = false;
export const level = () => now;
const set = (n) => { now = n; put?.(Q[n], n); };
export function startQuality(gl, coarse, apply) { put = apply; auto = guess(gl, coarse); set(NAMES.includes(save.graf) ? save.graf : auto); }
// escolha de quem joga: fica guardada e vale mais que o automático
export function choose(n) { save.graf = n; store(); if (n !== now) set(n); }
// sem escolha feita, cada dois segundos seguidos abaixo de 46 quadros descem um nível; se nem no Low melhorar, o limite é do aparelho (economia de bateria) e a imagem boa volta
export function watch(fps) { if (save.graf || stuck) return; if (fps >= 46) { low = 0; return; } if (++low < 2) return; low = 0; from ??= [now, fps]; if (now !== 'low') return set(NAMES[NAMES.indexOf(now) - 1]); stuck = true; if (from[0] !== 'low' && fps < from[1]*1.12) set(from[0]); }
