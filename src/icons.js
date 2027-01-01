// Ícones: comidas e formiga fotografadas do próprio jogo; o resto desenhado em bloquinhos.
import * as THREE from 'three';
import { FOODS, FoodSet } from './foods.js'; import { hasArt, artImg } from './art.js';
const PAL = { Y: '#ffd21e', y: '#ff9f0a', W: '#ffffff', K: '#4a2203', R: '#f0322c', r: '#a8141a', G: '#4fae2c', g: '#2f7a18', B: '#2f8fe0', b: '#1c5fa8', H: '#ffb21c', h: '#d97a06', P: '#ff7ab0', N: '#8a4a1c', n: '#5e2f0e', C: '#ffe9b8', S: '#9aa4b0' };
const ART = {
  pimenta: ['......GG.','.....GG..','...RRRR..','..RWRRR..','..RRRRr..','..RRRrr..','.RRRrr...','RRRrr....','rrr......'],
  mel: ['..NNNNN..','.CCCCCCC.','..HHHHH..','.HWHHHHH.','HHWHHHHhH','HHHHHHHhH','HHHHHHhhH','.HHHHhhh.','..hhhhh..'],
  soldada: ['.K.....K.','..K...K..','..RRRRR..','.RRRRRRR.','RRWRRRWRR','RRKRRRKRR','RRRRRRRRR','.NrrrrrN.','..N...N..'],
  pausa: ['.WWW.WWW.','.WWW.WWW.','.WWW.WWW.','.WWW.WWW.','.WWW.WWW.','.WWW.WWW.','.WWW.WWW.'],
  som: ['....W....','...WW..W.','WWWWW.W.W','WWWWW...W','WWWWW.W.W','...WW..W.','....W....'], musica: ['...WWWWWW','...WWWWWW','...W....W','...W....W','...W....W','.WWW..WWW','WWWW.WWWW','.WW...WW.'],
  voz: ['.WWWWWWW.','WWWWWWWWW','WWbWbWbWW','WWWWWWWWW','.WWWWWWW.','..WW.....','.WW......'], 
  album: ['WWWW.WWWW','WWWW.WWWW','WWWW.WWWW','.........','WWWW.WWWW','WWWW.WWWW','WWWW.WWWW'],
  engrenagem: ['...WWW...','.WWWWWWW.','.WWWWWWW.','WWWW.WWWW','WWW...WWW','WWWW.WWWW','.WWWWWWW.','.WWWWWWW.','...WWW...'], 
  jogar: ['.WW.....','.WWWW...','.WWWWWW.','.WWWWWWW','.WWWWWWW','.WWWWWW.','.WWWW...','.WW.....'],
  casa: ['....W....','...WWW...','..WWWWW..','.WWWWWWW.','WWWWWWWWW','.WWWWWWW.','.WWW.WWW.','.WWW.WWW.'],
  denovo: ['..WWWW..W','.WW..WW.W','WW....WWW','W....WWWW','W........','WW.....W.','.WW...WW.','..WWWWW..'],
  mudo: ['....W....','...WW....','WWWWW.R.R','WWWWW..R.','WWWWW.R.R','...WW....','....W....'],
  junta: ['RRR.RRR..','RrR.RrR..','RRR.RRR..','.........','RRR.RRR..','RrR.RrR..','RRR.RRR..'],
  coroa: ['Y...Y...Y','YY.YYY.YY','YYYYYYYYY','YRYYBYYRY','YYYYYYYYY','yyyyyyyyy'],
};
const PNG = { jogar: 'icon_play', pausa: 'icon_pause', som: 'icon_sound_on', mudo: 'icon_sound_off', musica: 'icon_music', voz: 'icon_voice', album: 'icon_album', engrenagem: 'icon_settings', casa: 'icon_home', denovo: 'icon_retry', coroa: 'icon_trophy', pimenta: 'power_pepper', mel: 'power_honey', soldada: 'power_soldier' };
export const icon = (k) => { if (hasArt(PNG[k])) return artImg(PNG[k], 'px art'); const a = ART[k], w = a[0].length, h = a.length, s = Math.max(w, h); let o = ''; a.forEach((l, y) => [...l].forEach((c, x) => { if (c !== '.') o += `<rect x="${x + (s-w)/2}" y="${y + (s-h)/2}" width="1.03" height="1.03" fill="${PAL[c]}"/>`; })); return `<svg class="px"${PNG[k] ? ` data-art="${PNG[k]}"` : ''} viewBox="0 0 ${s} ${s}" shape-rendering="crispEdges" aria-hidden="true">${o}</svg>`; };
export const shots = { food: [] };
// fotografa cada comida num alvo pequeno, com a mesma luz do jardim
export function shoot(renderer, env) { const N = 144, rt = new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType, samples: 4 }), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 50), buf = new Uint16Array(N*N*4), cv = document.createElement('canvas'), g = cv.getContext('2d'), f = THREE.DataUtils.fromHalfFloat; cv.width = cv.height = N; sc.environment = env; sc.environmentIntensity = .9; const sun = new THREE.DirectionalLight(0xfff2dc, 2.6); sun.position.set(3, 6, 5); sc.add(sun); const old = renderer.getRenderTarget(), ca = renderer.getClearAlpha(), cc = renderer.getClearColor(new THREE.Color()), au = renderer.shadowMap.autoUpdate; renderer.setClearColor(0, 0);
  const snap = () => { renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, N, N, buf); const im = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = ((N-1-y)*N + x)*4, b = (y*N + x)*4, al = Math.min(1, f(buf[a+3])); for (let c = 0; c < 3; c++) { const v = al > 0 ? f(buf[a+c])/al*1.12 : 0; im.data[b+c] = 255*Math.pow(Math.min(1, v/(1 + v*.18)), 1/2.2); } im.data[b+3] = al*255; } g.putImageData(im, 0, 0); return cv.toDataURL(); };
  const set = new FoodSet(1, 3, .095, 1); sc.add(set.group); const m = new THREE.Matrix4().makeRotationY(-.6); cam.position.set(0, 2.3, 4.6); cam.lookAt(0, .13, 0); for (let i = 0; i < FOODS.length; i++) { set.begin(); set.add(m, i, .4, 0, true); set.end(); shots.food[i] = snap(); } sc.remove(set.group);
  renderer.setRenderTarget(old); renderer.setClearColor(cc, ca); rt.dispose(); return shots; }
