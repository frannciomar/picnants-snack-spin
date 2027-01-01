// O que fica guardado entre visitas: recorde, quantas de cada comida já saíram (álbum) e os botões de som.
export const MEDALS = [40, 150, 400]; // bronze, prata e ouro de cada comida
const KEY = 'picnants.snackspin.v1' + (typeof location !== 'undefined' && location.search.includes('debug') ? '.debug' : '');
const num = (x) => Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0;
export const save = { food: Array(10).fill(0), best: 0, som: true, musica: true, voz: true, graf: '' /* qualidade escolhida: low, medium ou high; vazio = automática */ };
const KS = ['som', 'musica', 'voz']; let base = null; // o que já estava gravado na última vez que esta aba leu ou gravou
const copy = () => ({ food: [...save.food], som: save.som, musica: save.musica, voz: save.voz, graf: save.graf }), graf = (x) => ['low', 'medium', 'high'].includes(x) ? x : '';
// duas abas abertas: soma ao que está gravado só o que esta aba fez de novo, e o recorde é sempre o maior
export function store() { try { const s = localStorage.getItem(KEY); let o = null; try { o = JSON.parse(s); } catch { /* gravação estragada: vale o que esta aba sabe */ } if (base && o && Array.isArray(o.food)) { save.food = save.food.map((n, i) => num(o.food[i]) + Math.max(0, n - base.food[i])); save.best = Math.max(save.best, num(o.best)); for (const k of KS) if (save[k] === base[k]) save[k] = o[k] !== false; if (save.graf === base.graf) save.graf = graf(o.graf); } localStorage.setItem(KEY, JSON.stringify(save)); base = copy(); } catch { /* modo privado */ } }
try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); if (Array.isArray(o.food)) save.food = save.food.map((_, i) => num(o.food[i])); save.best = num(o.best); for (const k of KS) save[k] = o[k] !== false; save.graf = graf(o.graf); base = copy(); if (o.stars) store(); /* apaga o resto das fases antigas */ } catch { /* sem armazenamento: vale só para esta visita */ }
