// O que fica guardado entre visitas: recorde, quantas de cada comida já saíram (álbum) e os botões de som.
export const MEDALS = [40, 150, 400]; // bronze, prata e ouro de cada comida
const KEY = 'picnants.snackspin.v1' + (typeof location !== 'undefined' && location.search.includes('debug') ? '.debug' : '');
const num = (x) => Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0;
export const save = { food: Array(10).fill(0), best: 0, som: true, musica: true, voz: true };
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* modo privado */ } }
try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); if (Array.isArray(o.food)) save.food = save.food.map((_, i) => num(o.food[i])); save.best = num(o.best); for (const k of ['som', 'musica', 'voz']) save[k] = o[k] !== false; if (o.stars) store(); /* apaga o resto das fases antigas */ } catch { /* sem armazenamento: vale só para esta visita */ }
