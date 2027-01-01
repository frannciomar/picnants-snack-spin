// Perspectiva da interface: a câmera fica na altura do meio da tela. Abaixo do meio se vê a face de cima das peças, acima a de baixo, e perto do meio quase nada.
// São 7 degraus, de 3 (pé da tela) a -3 (alto); cada peça recebe o seu em data-lv, e o CSS e os desenhos acompanham. Menu e placar têm degrau fixo no HTML.
import { setLv, late } from './art.js'; import { shots } from './icons.js';
// posição de verdade na tela, sem contar a animação de entrada: -1 no alto, 0 no meio, 1 no pé
function at(e) { let y = e.offsetHeight/2; for (let p = e; p; p = p.offsetParent) y += p.offsetTop; for (let p = e.parentElement; p; p = p.parentElement) y -= p.scrollTop; return y/(innerHeight/2) - 1; }
const ease = (t) => Math.max(-1, Math.min(1, t/.5)), lvOf = (e) => Math.round(3*ease(at(e))) || 0;
export function persp(root = document) {
  root.querySelectorAll('.sheet:not(.out) .panel,.sheet:not(.out) button,#tip .aviso,#msg .aviso').forEach(e => { if (e.offsetHeight) e.dataset.lv = lvOf(e); });
  root.querySelectorAll('.sheet:not(.out) img[data-n]').forEach(e => { const b = e.closest('button,.pts'); setLv(e, b?.dataset.lv ?? lvOf(b || e)); });
  const h = document.querySelector('#tip img'); if (h?.dataset.n) setLv(h, h.parentNode.dataset.lv ?? 3);
  root.querySelectorAll('.sheet:not(.out) .fig>div').forEach(e => { const v = ease(at(e)), i = e.querySelector('img'), s = shots.at?.(Math.round(v*2) || 0, +i.dataset.f); e.style.setProperty('--e', v.toFixed(2)); if (s && i.src !== s) i.src = s; });
}
let q = 0; const soon = () => { q ||= requestAnimationFrame(() => { q = 0; persp(); }); };
// o cartão ainda cresce quando as imagens chegam ou o recorde desce de linha
const grow = new ResizeObserver(soon); export const follow = (e) => { grow.disconnect(); grow.observe(e); };
addEventListener('resize', soon); document.addEventListener('scroll', soon, true); late.done = soon;
