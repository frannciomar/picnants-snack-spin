// Som do jogo, todo sintetizado (WebAudio): efeitos, música alegre em camadas e ambiência. O narrador (voice.js) abaixa a música enquanto fala.
let ac, out, bus = {}, noiseB, amb, timer; const VOL = .75, MIX = { fx: .9, music: .34 }; let somOn = true, musOn = true;
export function initAudio() { if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); const cp = ac.createDynamicsCompressor(); cp.threshold.value = -15; cp.ratio.value = 8; out = ac.createGain(); out.gain.value = VOL; cp.connect(out); out.connect(ac.destination); const g = (v) => { const n = ac.createGain(); n.gain.value = v; n.connect(cp); return n; }; bus = { fx: g(somOn ? MIX.fx : 0), music: g(musOn ? MIX.music : 0), voice: g(.95) };
  const d = ac.createDelay(.6), fb = ac.createGain(), lp = ac.createBiquadFilter(), wet = ac.createGain(); d.delayTime.value = .21; fb.gain.value = .28; lp.type = 'lowpass'; lp.frequency.value = 2200; wet.gain.value = .22; bus.fx.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(cp);
  noiseB = ac.createBuffer(1, ac.sampleRate*2, ac.sampleRate); const a = noiseB.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random()*2 - 1; song.next = ac.currentTime + .1; timer = setInterval(pump, 70); }
export const audioCtx = () => ac, voiceBus = () => bus.voice;
export function setSom(v) { somOn = v; if (ac) bus.fx.gain.setTargetAtTime(v ? MIX.fx : 0, ac.currentTime, .03); }
export function setMusica(v) { musOn = v; if (ac) level(); }
let ducked = false, soft = false; const level = () => bus.music.gain.setTargetAtTime(!musOn ? 0 : MIX.music*(ducked ? .42 : 1)*(soft ? .4 : 1), ac.currentTime, .06);
export function duck(v) { ducked = v; if (ac) level(); } export function setSoft(v) { soft = v; if (ac) level(); }
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); });
const now = () => ac ? ac.currentTime : 0, hz = (m) => 440*Math.pow(2, (m - 69)/12);
function noise(t, dur, type, f0, f1, g, q = 1, to = bus.fx) { if (!ac) return; const s = ac.createBufferSource(); s.buffer = noiseB; s.loop = true; const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); const a = ac.createGain(); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(g, t + Math.min(.02, dur*.2)); a.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(a); a.connect(to); s.start(t, Math.random()); s.stop(t + dur + .02); }
function tone(t, dur, f0, f1, g, type = 'sine', to = bus.fx) { if (!ac) return; const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); const a = ac.createGain(); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(a); a.connect(to); o.start(t); o.stop(t + dur + .02); }
const bell = (t, m, g = .1, dur = .5, to) => { const f = hz(m); tone(t, dur, f, f, g, 'triangle', to); tone(t, dur*.4, f*2, f*2, g*.35, 'sine', to); tone(t, .05, f*4, f*4, g*.25, 'sine', to); };
const SCALE = [0,2,4,7,9], deg = (i) => 72 + SCALE[((i % 5) + 5) % 5] + 12*Math.floor(i/5); // pentatônica: nada desafina
export const sfx = {
  clink(v = 1) { const t = now(), f = 2300 + Math.random()*900; tone(t, .09, f, f*.98, .045*v, 'sine'); tone(t, .05, f*2.7, f*2.7, .02*v, 'sine'); },
  tick() { noise(now(), .035, 'bandpass', 2600, 1800, .10, 3); }, step() { noise(now(), .02, 'highpass', 5000, 4000, .012); },
  turn() { const t = now(); noise(t, .16, 'bandpass', 900, 2600, .14, 2); tone(t, .09, 420, 640, .06, 'triangle'); }, block() { tone(now(), .08, 190, 120, .12, 'triangle'); },
  lock(p = 1) { const t = now(); tone(t, .13, 150, 62, .34*p); noise(t, .12, 'bandpass', 2200, 700, .3*p, .8); }, drop() { noise(now(), .16, 'bandpass', 1400, 400, .16, 1.2); },
  chop(i = 0) { const t = now(); noise(t, .05, 'bandpass', 3400, 900, .22, 1.4); tone(t, .07, 330 + i*22, 170, .12, 'triangle'); }, thud(p = 1) { const t = now(); tone(t, .11, 170 + Math.random()*50, 70, .16*p); noise(t, .07, 'lowpass', 900, 240, .16*p); },
  // cada degrau do combo toca o mesmo arpejo mais agudo
  combo(step = 0, size = 1) { const t = now(), n = 3 + Math.min(4, size); for (let i = 0; i < n; i++) bell(t + i*.065, deg(Math.min(9, step) + i*(i > 2 ? 1 : 1)), .13, .45); if (size > 2) for (let i = 0; i < 6; i++) bell(t + .4 + i*.05, deg(8 + i), .05, .3); },
  pop(i = 0) { const t = now(); tone(t, .09, 300 + i*40, 720 + i*60, .10, 'sine'); },
  gift() { [0,1,2,3,4,5].forEach(i => bell(now() + i*.045, deg(5 + i), .08, .4)); },
  pimenta() { const t = now(); noise(t, .55, 'bandpass', 500, 3200, .4, .8); tone(t, .3, 160, 50, .4); }, mel() { const t = now(); tone(t, .7, 660, 330, .12, 'sine'); tone(t + .1, .7, 880, 440, .08, 'triangle'); }, soldada() { const t = now(); for (let i = 0; i < 4; i++) { tone(t + i*.09, .1, 130, 70, .3); noise(t + i*.09, .05, 'highpass', 3000, 2000, .1); } },
  warn() { const t = now(); tone(t, .22, 110, 70, .4); tone(t + .26, .2, 98, 62, .34); }, save() { [523, 784, 1047].forEach((f, i) => tone(now() + i*.07, .4, f, f, .08)); },
  lose() { const t = now(); [67, 64, 60, 55].forEach((m, i) => bell(t + i*.2, m, .14, .5)); }, hole() { noise(now(), 1.1, 'lowpass', 1600, 160, .3); }, ui() { const t = now(); tone(t, .07, 520, 900, .13); noise(t, .03, 'bandpass', 2500, 1500, .06, 2); }, no() { tone(now(), .12, 220, 160, .12, 'triangle'); },
};
// ---------- música: laço próprio de 8 compassos, saltitante ----------
const CH = [[48,64,67,72],[45,64,69,72],[41,65,69,72],[43,62,67,71],[48,64,67,72],[40,64,67,71],[41,65,69,72],[43,65,67,71]];
const MEL = [[76,,79,,81,79,,76],[72,,76,,74,,72,],[69,,72,74,76,,72,],[74,,71,,74,79,,],[84,,81,79,,76,79,],[76,,74,,71,,74,],[77,76,74,72,,74,76,],[79,,,74,79,,,]];
const song = { next: 0, step: 0 }, mood = { place: 'garden', combo: 0, danger: false, slow: false }; export function setMood(m) { Object.assign(mood, m); }
function pump() { if (!ac || ac.state !== 'running') return; if (song.next < ac.currentTime - .3) song.next = ac.currentTime + .05; while (song.next < ac.currentTime + .2) { const s = song.step % 8, bar = (song.step/8 | 0), i = bar % 8, half = (bar/8 | 0) % 2, c = CH[i], t = song.next + (s % 2 ? .022 : 0), to = bus.music, dk = mood.danger ? -3 : 0;
    if (s === 0 || s === 4 || s === 6 && i % 2) { const f = hz(c[0] + dk + (s === 4 ? 7 : 0)); tone(t, .3, f, f, .34, 'triangle', to); } // baixo
    if (s % 2 === 1 || s === 2) for (const m of [c[1], c[2]]) { const f = hz(m + dk); tone(t, .11, f, f, .075, 'square', to); } // ukulele de brinquedo
    const m = MEL[i][s]; if (m && !(half && i < 2 && mood.place !== 'garden')) bell(t, m + dk, half ? .13 : .16, .38, to); if (half && s % 2 === 0) bell(t, c[1 + (s/2) % 3] + 12 + dk, .05, .25, to);
    if (mood.place !== 'garden') { noise(t, .03, 'highpass', 7000, 6000, s % 2 ? .09 : .045, 1, to); if (s === 0 || s === 4) tone(t, .09, 130, 55, .30, 'sine', to); if (s === 2 || s === 6) noise(t, .07, 'bandpass', 1900, 1200, .14, 1, to); }
    if (mood.combo > 1) bell(t, deg(5 + (song.step*2 % 7)) + dk, .05 + Math.min(4, mood.combo)*.012, .18, to);
    song.next += (mood.slow ? 60/84 : 60/(mood.danger ? 138 : 122 + Math.min(5, mood.combo)*2))/2; song.step++; } }
export function ambience(kind) { mood.place = kind; if (!ac) return; if (amb) amb.on = false; const me = amb = { on: true }; (function chirp() { if (!me.on) return; const t = now(); if (kind === 'garden' && somOn && document.visibilityState === 'visible') { const n = 2 + Math.random()*4 | 0, f = 2300 + Math.random()*1800; for (let i = 0; i < n; i++) tone(t + i*.11, .08, f, f*(1.1 + Math.random()*.3), .022); } setTimeout(chirp, 900 + Math.random()*2800); })(); }
