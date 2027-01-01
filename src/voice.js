// Narrador. Toca assets/voz/<arquivo> quando a lista.json traz a chave; se não, usa a voz do próprio aparelho (en-US).
// lista.json: ["yummy.mp3", "tasty.mp3"]. O nome do arquivo sem extensão é a chave.
import { audioCtx, voiceBus, duck } from './audio.js';
export const PHRASES = { picnic: 'Picnic time!', yummy: 'Yummy!', tasty: 'Tasty!', juicy: 'Juicy!', delicious: 'Delicious!', feast: 'What a feast!', fresh: 'Fresh!', crunchy: 'Crunchy!', fruity: 'Fruity!', cheesy: 'Cheesy!', spicy: 'Spicy!', honey: 'Sweet as honey!', march: 'Ants, march!', surprise: 'Surprise!', ohno: 'Oh no, ants!', again: 'Try again!', saved: 'Phew! Sunshine!' };
let on = true, cur = null, wait = null, voice = null, files = {}, bufs = {}; export const said = [];
// os arquivos descem logo na abertura: a primeira fala já sai sem atraso
const raw = {}, get = (key) => raw[key] ??= fetch('./assets/voz/' + files[key] + '?v=2').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(e => { delete raw[key]; throw e; });
const ready = fetch('./assets/voz/lista.json').then(r => r.json()).then(l => { for (const f of l) files[f.replace(/\.\w+$/, '')] = f; for (const k in files) get(k).catch(() => {}); }).catch(() => {});
// deixa todas as falas com o mesmo volume percebido (média só dos trechos com voz)
const load = async (ac, key) => { const b = await ac.decodeAudioData((await get(key)).slice(0)), d = b.getChannelData(0), W = b.sampleRate*.05 | 0, e = []; for (let i = 0; i + W <= d.length; i += W) { let s = 0; for (let k = i; k < i + W; k++) s += d[k]*d[k]; e.push(s/W); } const m = Math.max(...e), q = e.filter(v => v > m*.03), rms = Math.sqrt(q.reduce((a, v) => a + v, 0)/(q.length || 1)); return { b, g: Math.min(1.7, Math.max(.45, .13/(rms || .13))) }; };
const synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
function pick() { const v = synth?.getVoices().filter(v => /^en[-_]US/i.test(v.lang)) || []; const best = ['Samantha', 'Ava', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Allison', 'Zoe']; voice = best.map(n => v.find(x => x.name.startsWith(n))).find(Boolean) || v.find(x => x.default) || v[0] || null; }
if (synth) { pick(); synth.addEventListener?.('voiceschanged', pick); }
export function setVoice(v) { on = v; if (!v) hush(); }
export function hush() { wait = null; if (cur) { const c = cur; cur = null; clearTimeout(c.tm); try { c.src?.stop(); } catch {} if (c.utt) synth.cancel(); duck(false); } }
// p = importância. Nunca fala por cima: guarda só a fala mais importante e descarta se demorar.
export function speak(key, p = 1) { if (!on || !PHRASES[key] || document.hidden) return; if (cur) { if (!wait || p >= wait.p) wait = { key, p, t: performance.now() }; return; } start(key); }
async function start(key) { const me = cur = { key }; said.push(key); if (said.length > 60) said.shift(); const end = () => { if (cur !== me) return; clearTimeout(me.tm); cur = null; duck(false); const w = wait; wait = null; if (w && performance.now() - w.t < 1800) start(w.key); }; me.tm = setTimeout(end, 2600); duck(true);
  await Promise.race([ready, new Promise(r => setTimeout(r, 400))]); if (cur !== me) return; const ac = audioCtx();
  if (files[key]) { if (!ac) return end(); try { const f = bufs[key] ??= await load(ac, key); if (cur !== me) return; const s = me.src = ac.createBufferSource(), g = ac.createGain(); g.gain.value = f.g; s.buffer = f.b; s.connect(g); g.connect(voiceBus()); s.onended = end; clearTimeout(me.tm); me.tm = setTimeout(end, f.b.duration*1000 + 500); s.start(); } catch { end(); } return; } // com arquivo, a voz do aparelho nunca entra
  if (!synth) return end(); const u = me.utt = new SpeechSynthesisUtterance(PHRASES[key]); u.lang = 'en-US'; if (voice) u.voice = voice; u.rate = 1.05; u.pitch = 1.45; u.volume = 1; u.onend = u.onerror = end; synth.speak(u); }
