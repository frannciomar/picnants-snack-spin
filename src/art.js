// Artes da interface, renderizadas no Blender (refs/arte/bloco3d). Os originais são os PNG de assets/ui/; o jogo carrega as cópias leves de assets/ui/webp/.
// Usa o que a lista manifest.json citar; o que faltar aparece em texto ou com o desenho simples de icons.js.
const have = {}, size = {}, keep = []; export const hasArt = (n) => !!have[n];
// teto de tamanho dos títulos durante o jogo (largura, altura): os altos, de duas linhas, ganham um pouco mais de altura
export const titleBox = (n) => [Math.min(innerWidth*.66, 380), innerHeight*(size[n]?.[1]/size[n]?.[0] > .5 ? .185 : .15)];
export function titleImg(n, maxW, maxH) { const [w, h] = size[n], k = Math.min(maxW/w, maxH/h); return `<img class="art tt" src="${have[n]}" alt="${n.replace(/^[a-z]+_/, '').replace(/_/g, ' ')}" width="${(w*k).toFixed(1)}" height="${(h*k).toFixed(1)}" draggable="false">`; }
// largura de um número em letras 3D, para altura 1
export const numW = (s) => [...String(s)].reduce((a, c) => { const z = size['num_' + (SIGN[c] || c)]; return a + (z ? z[0]/z[1] - .09 : .6); }, 0);
export const artImg = (n, cls = 'art') => `<img class="${cls}" src="${have[n]}" alt="" draggable="false">`;
// palavra de botão em letras de comida; número em letras 3D
export const word = (n, t) => hasArt('word_' + n) ? artImg('word_' + n, 'wd') : `<span data-art="word_${n}" data-c="wd">${t}</span>`;
const SIGN = { '+': 'plus', ',': 'comma', x: 'x' };
// alto = números do alto da tela: a câmera do render fica embaixo deles e mostra a face de baixo (arquivos _t)
export const num = (s, alto = false) => hasArt(alto ? 'num_0_t' : 'num_0') ? `<span class="num" aria-label="${s}">${[...String(s)].map(c => artImg('num_' + (SIGN[c] || c) + (alto ? '_t' : ''), '')).join('')}</span>` : String(s);
// troca na hora os desenhos já em tela quando a arte termina de chegar
function fill(n) { document.querySelectorAll(`[data-art="${n}"]`).forEach(e => { e.outerHTML = artImg(n, e.dataset.c ?? 'px art'); }); }
const one = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => { i.decode?.().catch(() => {}); size[n] = [i.naturalWidth, i.naturalHeight]; have[n] = i.src; keep.push(i); fill(n); ok(); }; i.onerror = ok; i.src = './assets/ui/webp/' + n + '.webp'; });
export const artReady = fetch('./assets/ui/manifest.json').then(r => r.ok ? r.json() : []).then(L => Promise.all(L.map(f => f.replace('.png', '')).filter(n => n !== 'logo').map(one))).catch(() => {});
