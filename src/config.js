// Medidas do tabuleiro e do ninho. 1 unidade = mais ou menos um cubo de comida.
export const COLS = 12, ROWS = 12, BUFFER = 6;
export const STEP = Math.PI * 2 / COLS;
export const R_IN = 1.3, R_OUT = 2.3, DEPTH = R_OUT - R_IN, RM = (R_IN + R_OUT) / 2; // raios medidos no meio de cada face
export const WK = 2 * Math.tan(STEP / 2);       // largura do cubo = WK * raio
export const H = 1.2;                           // altura de um andar
export const CEIL = 16.9;                       // altura do teto (abertura)
export const HOLE = 3;                          // meia largura da abertura quadrada
export const FLOOR = -1.4;                      // chão da câmara, por onde passam as coletoras
export const GY = 18, GTOP = GY + 1.5;          // altura do jardim e do gramado na beira do buraco
export const CHANCE = 3;                        // peças de chance no escuro
export const BASE_R = 2.42;                     // base giratória de 12 lados sob a pilha
export const COL_R = 1.27;                      // copo facetado: 12 faces, uma por coluna do tabuleiro
// distância do eixo até a face plana, no ângulo a (já no giro do copo)
export const facet = (a, r) => r / Math.cos(a - Math.round(a / STEP) * STEP);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
