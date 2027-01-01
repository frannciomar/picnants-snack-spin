// Regras puras do jogo (sem nada de visual). Tabuleiro circular: a coluna 11 encosta na 0.
import { COLS, ROWS, BUFFER } from './config.js';
export const SHAPES = {
  //  tamanho 2 e 3
  D: { box: 2, c: [[0,0],[1,0]] },
  I3:{ box: 3, c: [[0,1],[1,1],[2,1]] },
  V3:{ box: 2, c: [[0,0],[1,0],[0,1]] },
  // tamanho 4
  Q: { box: 2, c: [[0,0],[1,0],[0,1],[1,1]] },
  T: { box: 3, c: [[0,1],[1,1],[2,1],[1,2]] },
  L: { box: 3, c: [[0,1],[1,1],[2,1],[2,2]] },
  J: { box: 3, c: [[0,1],[1,1],[2,1],[0,2]] },
  S: { box: 3, c: [[0,1],[1,1],[1,2],[2,2]] },
  Z: { box: 3, c: [[0,2],[1,2],[1,1],[2,1]] },
  // tamanho 5
  P: { box: 3, c: [[0,1],[1,1],[0,2],[1,2],[2,1]] },
  B: { box: 3, c: [[0,1],[1,1],[2,1],[1,2],[2,2]] },
  U: { box: 3, c: [[0,1],[1,1],[2,1],[0,2],[2,2]] },
  V: { box: 3, c: [[0,0],[1,0],[2,0],[0,1],[0,2]] },
};
export const LEVELS = [
  { at: 0,  t: .95, pool: ['D','I3','V3','D','V3'] },
  { at: 3,  t: .85, pool: ['D','I3','V3','Q','T','L'] },
  { at: 7,  t: .74, pool: ['D','I3','V3','Q','T','L','J','S','Z'] },
  { at: 12, t: .64, pool: ['I3','V3','Q','T','L','J','S','Z','P','U'] },
  { at: 18, t: .55, pool: ['I3','V3','Q','T','L','J','S','Z','P','B','U','V'] },
  { at: 25, t: .46, pool: ['I3','V3','Q','T','L','J','S','Z','P','B','U','V'] },
  { at: 34, t: .38, pool: ['I3','V3','Q','T','L','J','S','Z','P','B','U','V'] },
  { at: 45, t: .31, pool: ['I3','V3','Q','T','L','J','S','Z','P','B','U','V'] },
];
export const GROUP = 6; // cubos iguais encostados que estouram juntos
export const mod = (c) => ((c % COLS) + COLS) % COLS;
// Giro em torno do centro da caixa. dir=1 é horário para quem olha de frente.
export function cellsOf(key, rot) {
  const s = SHAPES[key], m = (s.box - 1) / 2;
  return s.c.map(([x, y]) => { let u = x - m, v = y - m;
    for (let i = 0; i < ((rot % 4) + 4) % 4; i++) [u, v] = [v, -u];
    return [Math.round(u + m), Math.round(v + m)]; });
}
export class Board {
  constructor() { this.h = ROWS + BUFFER; this.g = Array.from({ length: this.h }, () => Array(COLS).fill(null)); }
  at(c, r) { return r < 0 ? {} : r >= this.h ? null : this.g[r][mod(c)]; }
  // p = {key, rot, col, row}: canto inferior esquerdo da caixa
  cells(p) { return cellsOf(p.key, p.rot).map(([x, y]) => [mod(p.col + x), p.row + y]); }
  fits(p) { return this.cells(p).every(([c, r]) => r >= 0 && !this.at(c, r)); }
  dropRow(p) { const q = { ...p }; while (this.fits({ ...q, row: q.row - 1 })) q.row--; return q.row; }
  tryRotate(p, dir = 1) {
    for (const [dc, dr] of [[0,0],[1,0],[-1,0],[0,1],[1,1],[-1,1],[2,0],[-2,0],[0,-1],[0,2]]) {
      const q = { ...p, rot: p.rot + dir, col: p.col + dc, row: p.row + dr }; if (this.fits(q)) return q; }
    return null;
  }
  lock(p, data) { for (const [c, r] of this.cells(p)) if (r < this.h) this.g[r][c] = data(c, r); }
  full() { const o = []; for (let r = 0; r < this.h; r++) if (this.g[r].every(Boolean)) o.push(r); return o; }
  remove(rows) { for (const r of [...rows].sort((a, b) => b - a)) { this.g.splice(r, 1); this.g.push(Array(COLS).fill(null)); } }
  // grupos de comidas iguais encostadas com pelo menos min cubos
  groups(min) { const seen = new Set(), out = []; for (let r = 0; r < this.h; r++) for (let c = 0; c < COLS; c++) { const q0 = this.g[r][c]; if (!q0 || seen.has(c + r*COLS)) continue; const st = [[c, r]], g = []; seen.add(c + r*COLS); while (st.length) { const [x, y] = st.pop(); g.push([x, y]); for (const [a, b] of [[mod(x+1), y], [mod(x-1), y], [x, y+1], [x, y-1]]) { if (b < 0 || b >= this.h || seen.has(a + b*COLS)) continue; const q = this.g[b][a]; if (q && q.f === q0.f) { seen.add(a + b*COLS); st.push([a, b]); } } } if (g.length >= min) out.push(g); } return out; }
  // tira as casas e desce o que estava em cima de cada uma; move(q, n) avisa quanto cada cubo desceu
  collapse(cells, move) { const by = {}; for (const [c, r] of cells) (by[c] ??= new Set()).add(r); for (const c in by) { let w = 0; for (let r = 0; r < this.h; r++) { if (by[c].has(r)) { this.g[r][c] = null; continue; } const q = this.g[r][c]; if (r !== w) { this.g[w][c] = q; this.g[r][c] = null; if (q) move?.(q, r - w); } w++; } } }
  // soldada: fecha todos os buracos
  settle(move) { const gaps = []; for (let c = 0; c < COLS; c++) { const h = this.colHeight(c); for (let r = 0; r < h; r++) if (!this.g[r][c]) gaps.push([c, r]); } this.collapse(gaps, move); return gaps.length; }
  height() { for (let r = this.h - 1; r >= 0; r--) if (this.g[r].some(Boolean)) return r + 1; return 0; }
  colHeight(c) { for (let r = this.h - 1; r >= 0; r--) if (this.at(c, r)) return r + 1; return 0; }
}
export class Bag {
  constructor() { this.b = []; }
  next(level) { if (!this.b.length || this.lv !== level) { this.lv = level; this.b = [...LEVELS[level].pool];
      for (let i = this.b.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [this.b[i], this.b[j]] = [this.b[j], this.b[i]]; } }
    const k = this.b.pop(); return { key: k, n: SHAPES[k].c.length }; }
}
export const levelFor = (lines) => { let l = 0; LEVELS.forEach((v, i) => { if (lines >= v.at) l = i; }); return l; };
// segundos por andar: desce em curva contínua entre um nível e outro, e continua um pouco depois do último
export const dropTime = (p) => { const i = levelFor(p), a = LEVELS[i], b = LEVELS[i+1]; return b ? a.t + (b.t - a.t)*(p - a.at)/(b.at - a.at) : Math.max(.22, a.t - (p - a.at)*.003); };
// guia de encaixe (a marca de onde a peça vai cair). auto: inteira no começo, some aos poucos entre GUIDE_FADE[0] e [1] do andamento da partida, e volta fraquinha no aperto
export const GUIDES = ['auto', 'always', 'off'], GUIDE_FADE = [8, 20], GUIDE_DANGER = .35;
export const guideAt = (mode, p, danger) => { if (mode !== 'auto') return mode === 'always' ? 1 : 0; const t = Math.min(1, Math.max(0, (p - GUIDE_FADE[0])/(GUIDE_FADE[1] - GUIDE_FADE[0]))); return Math.max(1 - t*t*(3 - 2*t), danger ? GUIDE_DANGER : 0); };
export const POINTS = [0, 100, 300, 600, 1200, 2000];
