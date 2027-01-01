// Artes da interface, renderizadas no Blender (refs/arte/bloco3d). Os originais são os PNG de assets/ui/; o jogo carrega as cópias leves de assets/ui/webp/.
// Usa o que a lista manifest.json citar; o que faltar aparece em texto ou com o desenho simples de icons.js.
const have = {}, size = {}, keep = [];
// degraus de perspectiva (src/persp.js): o arquivo sem sufixo é o 3, visto de cima; o que faltar usa o degrau mais próximo
export const SFX = { 3: '', 2: '_p2', 1: '_p1', 0: '_z', '-1': '_m1', '-2': '_m2', '-3': '_t' };
export function setLv(e, L) { const n = e.dataset.n; let b = n, d = 99; for (const k in SFX) { const q = Math.abs(k - L) + Math.abs(k)*.01; if (have[n + SFX[k]] && q < d) { d = q; b = n + SFX[k]; } } if (!have[b] || e.src === have[b]) return; /* sem a arte ainda: fica como está, e late.done acerta o degrau quando ela chega */ e.src = have[b]; if (e.dataset.mw) { const [w, h] = size[b], k = Math.min(e.dataset.mw/w, e.dataset.mh/h); e.width = w*k; e.height = h*k; } }
export const hasArt = (n) => !!have[n];
// teto de tamanho dos títulos durante o jogo (largura, altura): os altos, de duas linhas, ganham um pouco mais de altura
export const titleBox = (n) => [Math.min(innerWidth*.66, 380), innerHeight*(size[n]?.[1]/size[n]?.[0] > .5 ? .185 : .15)];
export function titleImg(n, maxW, maxH) { const [w, h] = size[n], k = Math.min(maxW/w, maxH/h); return `<img class="art tt" data-n="${n}" data-mw="${maxW}" data-mh="${maxH}" src="${have[n]}" alt="${n.replace(/^[a-z]+_/, '').replace(/_/g, ' ')}" width="${(w*k).toFixed(1)}" height="${(h*k).toFixed(1)}" draggable="false">`; }
// largura de um número em letras 3D, para altura 1
export const numW = (s) => [...String(s)].reduce((a, c) => { const z = size['num_' + (SIGN[c] || c)]; return a + (z ? z[0]/z[1] - .09 : .6); }, 0);
export const artImg = (n, cls = 'art') => `<img class="${cls}" data-n="${n}" src="${have[n]}" alt="" draggable="false">`;
// palavra de botão em letras de comida; número em letras 3D
export const word = (n, t) => hasArt('word_' + n) ? artImg('word_' + n, 'wd') : `<span data-art="word_${n}" data-c="wd">${t}</span>`;
const SIGN = { '+': 'plus', ',': 'comma', x: 'x' };
// alto = números do alto da tela: a câmera do render fica embaixo deles e mostra a face de baixo (arquivos _t)
export const num = (s, alto = false) => hasArt(alto ? 'num_0_t' : 'num_0') ? `<span class="num" aria-label="${s}">${[...String(s)].map(c => artImg('num_' + (SIGN[c] || c) + (alto ? '_t' : ''), '')).join('')}</span>` : String(s);
// troca na hora os desenhos já em tela quando a arte termina de chegar
function fill(n) { document.querySelectorAll(`[data-art="${n}"]`).forEach(e => { e.outerHTML = artImg(n, e.dataset.c ?? 'px art'); }); }
const one = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => { i.decode?.().catch(() => {}); size[n] = [i.naturalWidth, i.naturalHeight]; have[n] = i.src; keep.push(i); fill(n); ok(); }; i.onerror = ok; i.src = './assets/ui/webp/' + n + '.webp'; });
// primeiro a arte que o jogo precisa para abrir; os outros degraus de perspectiva chegam depois, sem segurar o início
const LATE = /^(btn|painel|icon|num|title|word)_?.*_(p1|p2|z|m1|m2)(_on)?$|^btn_(verde|cinza)_t|^icon_(sound|music|voice).*_t$/; export const late = {};
export const artReady = fetch('./assets/ui/manifest.json').then(r => r.ok ? r.json() : []).then(async (L) => { L = L.map(f => f.replace('.png', '')).filter(n => n !== 'logo'); await Promise.all(L.filter(n => !LATE.test(n)).map(one)); Promise.all(L.filter(n => LATE.test(n)).map(one)).then(() => late.done?.()); }).catch(() => {});
