// Artes da interface. Os originais são os PNG de assets/ui/; o jogo carrega as cópias leves de assets/ui/webp/. Se um PNG mudar, refazer a cópia:
// cwebp -q 88 -alpha_q 95 -resize 700 0 X.png -o webp/X.webp   (176 nos ícones e poderes)
// Usa o que a lista manifest.json citar; o que faltar continua com o desenho do próprio jogo.
const NAMES = ['combo_yummy','combo_tasty','combo_juicy','combo_delicious','combo_feast','combo_fresh','combo_crunchy','combo_fruity','combo_cheesy','combo_spicy','combo_honey','title_picnic_time','title_oh_no','title_new_record','title_rush','icon_play','icon_pause','icon_sound_on','icon_sound_off','icon_music','icon_voice','icon_album','icon_settings','icon_home','icon_retry','icon_trophy','power_pepper','power_honey','power_soldier'];
const have = {}; export const hasArt = (n) => !!have[n];
const size = {};
// teto de tamanho dos títulos durante o jogo (largura, altura): os altos, de duas linhas ou com a formiga em pé, ganham um pouco mais de altura
export const titleBox = (n) => [Math.min(innerWidth*.58, 380), innerHeight*(size[n]?.[1]/size[n]?.[0] > .6 ? .20 : .18)];
export function titleImg(n, maxW, maxH) { const [w, h] = size[n], k = Math.min(maxW/w, maxH/h); return `<img class="art tt" src="${have[n]}" alt="${n.replace(/^[a-z]+_/, '').replace(/_/g, ' ')}" width="${(w*k).toFixed(1)}" height="${(h*k).toFixed(1)}" draggable="false">`; }
export const artImg = (n, cls = 'art') => `<img class="${cls}" src="${have[n]}" alt="" draggable="false">`;
// troca na hora os desenhos já em tela quando a arte termina de chegar
function fill(n) { document.querySelectorAll(`[data-art="${n}"]`).forEach(e => { e.outerHTML = artImg(n, 'px art'); }); }
const one = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => { i.decode?.().catch(() => {}); size[n] = [i.naturalWidth, i.naturalHeight]; have[n] = i.src; keep.push(i); fill(n); ok(); }; i.onerror = ok; i.src = './assets/ui/webp/' + n + '.webp'; }), keep = [];
export const artReady = fetch('./assets/ui/manifest.json').then(r => r.ok ? r.text() : '').then(t => Promise.all(NAMES.filter(n => new RegExp(`\\b${n}\\b`).test(t)).map(one))).catch(() => {});
