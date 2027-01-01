// Formiga articulada: 1 malha com 27 ossos, passada procedural (as patas plantam no chão ou na coluna, mesmo girando).
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/addons/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/addons/RoundedBoxGeometry.js';
import { chitin } from './textures.js';
import { clamp, lerp, smooth, damp } from './config.js';
const V = THREE.Vector3, UP = new V(0, 1, 0);
// castas: quanto maior a peça, mais forte a formiga
export const KINDS = {
  2: { s: .58, head: 1.10, mand: .85, thor: .86, leg: .85, gas: .86, red: [.62,.20,.030], dark: [.16,.040,.010], amber: [.95,.55,.12] },
  3: { s: .70, head: 1.12, mand: 1.0, thor: 1.0, leg: 1.0, gas: .95, red: [.42,.075,.022], dark: [.085,.018,.010], amber: [.90,.42,.09] },
  4: { s: .84, head: 1.20, mand: 1.2, thor: 1.16, leg: 1.25, gas: .98, red: [.21,.035,.018], dark: [.040,.012,.010], amber: [.80,.30,.06] },
  5: { s: .95, head: 1.44, mand: 1.5, thor: 1.36, leg: 1.55, gas: 1.0, red: [.085,.022,.022], dark: [.018,.010,.012], amber: [.85,.22,.03] },
};
// Formiga em blocos: cada parte é uma caixa de quinas suaves presa a um osso.
let LOD = false, BX = []; // as formigas de fundo usam caixas simples
function box(P, bone, c, x, y, z, w, h, d) { BX.push([bone, x, y, z, w/2, h/2, d/2]); let g = LOD ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * .20); g.translate(x, y, z); if (g.index) g = g.toNonIndexed(); const n = g.attributes.position.count, a = new Float32Array(n*3), N = g.attributes.normal; for (let i = 0; i < n; i++) { const k = .80 + .30 * clamp(N.getY(i) * .5 + .5); a.set([c[0]*k, c[1]*k, c[2]*k], i*3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); const si = new Uint16Array(n*4), sw = new Float32Array(n*4); for (let i = 0; i < n; i++) { si[i*4] = bone; sw[i*4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); P.push(g); }
export const LEG = { fem: .80, tib: .82, tar: .40 };
const B = { body: 0, head: 1, gas: 2, mL: 3, mR: 4, sL: 5, fL: 6, sR: 7, fR: 8, leg: 9 };
export const PARTS = ['corpo','cabeça','abdome','mandíbula E','mandíbula D','antena E','antena E2','antena D','antena D2'];
const cache = {};
function build(n, lod) { const id = n + (lod ? 'l' : ''); if (cache[id]) return cache[id]; LOD = lod; BX = []; const K = KINDS[n], P = [], T = K.thor, HH = K.head, G = K.gas, L = K.leg, m = K.mand, red = K.red, dark = K.dark, mix = (t) => red.map((x, i) => lerp(x, dark[i], t)), amber = K.amber, th = .55 + T*.45;
  // tórax, cintura
  box(P, B.body, mix(.05), 0, .07, .16, .60*T, .50*th, .70); box(P, B.body, mix(.2), 0, .05, -.38, .44*T, .38*th, .50); box(P, B.body, mix(.55), 0, .01, -.71, .26, .28, .32); box(P, B.body, mix(.7), 0, 0, -.98, .21, .23, .32); box(P, B.body, mix(.5), 0, .01, .58, .24, .24, .30); box(P, B.body, mix(.4), 0, .07 + .25*th, .12, .22*T, .05, .40);
  // abdome: placas escuras com faixas claras entre elas
  box(P, B.gas, amber, 0, .04, -.66, .66*G, .54, 1.06); for (const [z, w, h, d] of [[-.24, .72, .60, .30], [-.62, .90, .74, .36], [-1.00, .76, .62, .30], [-1.25, .42, .38, .28]]) box(P, B.gas, mix(.72), 0, .04, z, w*G, h, d);
  // nós das juntas: cada um fica no eixo do osso e entra nos dois lados, então a junta não abre ao girar
  box(P, B.gas, mix(.6), 0, .01, -.07, .27, .29, .34); box(P, B.head, mix(.5), 0, 0, .0, .27, .27, .27);
  // cabeça quadrada, olhos com brilho
  const hw = .39*HH, hh = .28*(.6 + HH*.4); box(P, B.head, mix(.08), 0, .03, .33, hw*2, hh*2, .60); box(P, B.head, mix(.45), 0, -.06, .66, hw*1.15, hh*1.05, .14); box(P, B.head, mix(.3), 0, .03 + hh, .26, hw*.7, .05, .34);
  for (const s of [-1, 1]) { box(P, B.head, [.012,.010,.014], s*hw*.98, .10, .42, .16, .26, .26); box(P, B.head, [1.6,1.6,1.6], s*(hw*.98 + .062), .17, .49, .05, .075, .075); box(P, B.head, mix(.5), s*.15, .05 + hh, .56, .12, .10, .12); }
  // mandíbulas em L
  for (const s of [-1, 1]) { const b = s < 0 ? B.mL : B.mR; box(P, b, mix(.55), s*.03*m, 0, .13*m, .13*m, .13*m, .30*m); box(P, b, mix(.8), s*.02*m, 0, .33*m, .10*m, .11*m, .18*m); box(P, b, mix(.95), -s*.05*m, 0, .37*m, .12*m, .09*m, .08*m); }
  // antenas em cotovelo, feitas de cubinhos
  for (const b of [B.sL, B.sR]) { box(P, b, mix(.2), 0, 0, .30, .058, .058, .64); box(P, b, mix(.45), 0, 0, 0, .10, .10, .10); box(P, b + 1, mix(.3), 0, 0, 0, .088, .088, .088); for (let i = 0; i < 4; i++) box(P, b + 1, mix(.3 + (i%2)*.25), 0, 0, .10 + i*.20, .064 + i*.012, .064 + i*.012, .215); }
  // pernas
  for (let i = 0; i < 6; i++) { const b = B.leg + i*3; box(P, b, mix(.4), 0, 0, .0, .17*L, .17*L, .17*L); box(P, b, mix(.12), 0, 0, .39, .125*L, .135*L, .80); box(P, b + 1, mix(.45), 0, 0, 0, .145*L, .145*L, .145*L); box(P, b + 1, mix(.25), 0, 0, .41, .088*L, .088*L, .80); box(P, b + 2, mix(.5), 0, 0, 0, .105*L, .105*L, .105*L); box(P, b + 2, mix(.55), 0, 0, .18, .066, .066, .38); box(P, b + 2, mix(.75), 0, 0, LEG.tar - .05, .12, .07, .10); }
  const g = mergeGeometries(P); g.boundingSphere = new THREE.Sphere(new V(), 4); g.userData.boxes = BX; /* para a verificação de juntas */ LOD = false; return cache[id] = g; }
let mat; function material() { if (mat) return mat; mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .46, metalness: 0, clearcoat: .8, clearcoatRoughness: .26, normalMap: chitin(), normalScale: new THREE.Vector2(.35, .35), envMapIntensity: 1 });
  mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    float fr = pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.5); totalEmissiveRadiance += vColor.rgb * vec3(1.5,.75,.35) * fr * 1.1 * uLight; diffuseColor.rgb *= 1.;`).replace('void main() {', 'uniform float uLight;\nvoid main() {'); s.uniforms.uLight = antLight; }; return mat; }
export const antLight = { value: 1 };

const hipL = [[.21, -.10, .30], [.21, -.13, .02], [.18, -.12, -.28]], homeL = [[1.10, 0, .92], [1.26, 0, .02], [1.12, 0, -1.02]];
const t1 = new V(), t2 = new V(), t3 = new V(), dir = new V(), pole = new V(), side = new V(), knee = new V(), ank = new V(), m1 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), inv = new THREE.Matrix4();
const bx = new V(), by = new V(), bz = new V();
function aim(bone, from, to, up) { bz.copy(to).sub(from).normalize(); bx.crossVectors(up, bz); if (bx.lengthSq() < 1e-6) bx.set(1, 0, 0); bx.normalize(); by.crossVectors(bz, bx); m1.makeBasis(bx, by, bz); bone.position.copy(from); bone.quaternion.setFromRotationMatrix(m1); }

export class Ant {
  static simple = false; // qualidade baixa: todas com as caixas simples
  // surf: { plant(world, out) -> ponto preso à superfície ; world(local, out) -> posição atual no mundo ; normal(world, out) }
  constructor(n, surf, lod = false, s = 0) { this.n = n; this.K = KINDS[n]; this.s = s || this.K.s; this.surf = surf; this.group = new THREE.Group(); this.group.scale.setScalar(this.s); this.bones = [];
    for (let i = 0; i < 27; i++) this.bones.push(new THREE.Bone()); const b = this.bones; this.group.add(b[0]); b[0].add(b[1], b[2]); b[1].add(b[3], b[4], b[5], b[7]); b[5].add(b[6]); b[7].add(b[8]); for (let i = 9; i < 27; i++) this.group.add(b[i]);
    const h = this.K.head; b[1].position.set(0, .02, .66); b[2].position.set(0, 0, -1.04); b[3].position.set(-.17*h, -.08, .71); b[4].position.set(.17*h, -.08, .71); const ay = .08 + .28*(.6 + h*.4); b[5].position.set(-.15, ay, .56); b[7].position.set(.15, ay, .56); b[6].position.set(0, 0, .61); b[8].position.set(0, 0, .61);
    this.mesh = new THREE.SkinnedMesh(build(n, lod || Ant.simple), material()); this.mesh.userData.ant = (on) => build(n, lod || on); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.group.add(this.mesh);
    this.mesh.bind(new THREE.Skeleton(b, b.map(() => new THREE.Matrix4())), new THREE.Matrix4());
    this.feet = []; for (let i = 0; i < 6; i++) this.feet.push({ s: i % 2 ? 1 : -1, k: i >> 1, loc: null, from: new V(), t: 1, sw: false, w: new V(), n: new V(0, 1, 0), g: ((i >> 1) + i) % 2 });
    this.grip = [null, null]; this.t = Math.random() * 100; this.ride = .56; this.pitch = 0; this.roll = 0; this.yaw = 0; this.headYaw = 0; this.headRoll = 0; this.headPitch = 0; this.bite = .25; this.excite = 0; this.effort = 0; this.panic = 0; this.prev = null; this.vel = new V(); this.gs = 0; this.gy = 0; this.lift = 0; this.up = 0; }
  // posição da boca no mundo
  mouth(out) { this.group.updateWorldMatrix(true, true); return out.set(0, -.08, .71 + .43 * this.K.mand).applyMatrix4(this.bones[1].matrixWorld); }
  reach() { return (.66 + .71 + .43 * this.K.mand) * this.s; } // do centro do corpo até a ponta da mandíbula
  resetFeet() { for (const f of this.feet) f.loc = null; this.prev = null; }
  update(dt) {
    const g = this.group, b = this.bones, s = this.s; this.t += dt; const T = this.t; g.updateMatrixWorld();
    if (!this.prev) this.prev = g.position.clone(); if (dt > 0) { t1.copy(g.position).sub(this.prev).divideScalar(dt); if (t1.length() > 60) t1.setLength(60); this.vel.lerp(t1, 1 - Math.exp(-14 * dt)); this.prev.copy(g.position); }
    const sp = this.vel.length();
    // corpo
    const moving = clamp(sp / 2), bob = Math.sin(T * (8 + moving * 14)) * .018 * (.4 + moving) + Math.sin(T * 2.1) * .012; this.lift = damp(this.lift, this.excite * .12, 6, dt);
    b[0].position.set(Math.sin(T * 9) * .012 * moving, this.ride + bob + this.lift + this.excite * Math.abs(Math.sin(T * 9)) * .16, 0); b[0].rotation.set(this.pitch + Math.sin(T*1.7)*.012, this.yaw, this.roll + Math.sin(T * (4 + moving*9)) * .03 * moving);
    this.gs = damp(this.gs, -this.yaw * .9 + Math.sin(T * 1.9) * .05, 7, dt); b[2].rotation.set(.10 + this.effort * -.22 + Math.sin(T * 1.3) * .035 + this.excite * Math.sin(T * 12) * .22, this.gs, 0);
    b[1].rotation.set(this.headPitch + Math.sin(T * 2.3) * .015, this.headYaw + this.panic*Math.sin(T * 9) * .22, this.headRoll);
    b[3].rotation.set(0, -this.bite, 0); b[4].rotation.set(0, this.bite, 0);
    for (const [i, sd] of [[5, -1], [7, 1]]) { const p = T * (3.1 + moving * 3) + sd * 1.3, q = T * 7.3 + sd * 2.1, sn = this.sniff || 0, pn = this.panic, f1 = pn*Math.sin(T*21 + sd*1.9), f2 = pn*Math.sin(T*26 + sd*.7); b[i].rotation.set(sn * (.26 + .16 * Math.sin(T * 15 + sd * 1.7)) + lerp(-.62, -1.62, this.up) + Math.sin(p) * .22 + Math.sin(q) * .05 - this.effort * .2 + f1*.42, sd * (lerp(.95, .60, this.up) + Math.sin(p * .73) * .22 + f2*.28), 0); b[i+1].rotation.set(-sn * .35 + lerp(.95, .62, this.up) + Math.sin(p * 1.21 + .8) * .34 + Math.sin(q * 1.3) * .07 + f2*.4, sd * (-.35 + Math.sin(p * .9) * .3), 0); }
    b[0].updateMatrixWorld(true); inv.copy(g.matrixWorld).invert();
    // patas
    const thr = .34 * s * (1 + clamp(sp * .10, 0, 1.0)), swT = clamp(.17 / (1 + sp * .45), .055, .17); let busy = [0, 0]; for (const f of this.feet) if (f.sw) busy[f.g]++;
    for (let i = 0; i < 6; i++) { const f = this.feet[i], h = homeL[f.k], hp = hipL[f.k]; const grip = f.k === 0 && this.grip[f.s < 0 ? 0 : 1];
      if (grip) { if (!f.held) { f.held = true; f.gl = (f.w.lengthSq() > .01 ? f.w : grip).clone().applyMatrix4(inv); f.gw = new V(); } f.ht = (f.ht || 0) + dt; f.gl.lerp(t1.copy(grip).applyMatrix4(inv), 1 - Math.exp(-26 * dt)); f.gw.copy(f.gl).applyMatrix4(g.matrixWorld); /* suaviza no espaço da formiga: descendo rápido, a garra não fica para trás */ const r0 = Math.hypot(f.gw.x, f.gw.z), r1 = Math.hypot(grip.x, grip.z); if (r0 < r1) { const q = lerp(r0, r1, Math.min(1, f.ht / .1)) / (r0 || 1); f.gw.x *= q; f.gw.z *= q; } f.w.copy(f.gw); f.loc = null; f.sw = false; }
      else { f.held = false; f.ht = 0; t1.set(f.s * h[0] * lerp(1, 1.12, this.K.leg - 1), 0, h[2]).applyMatrix4(g.matrixWorld); const lead = Math.min(clamp(swT * 1.2, 0, .2), .5*s/(sp + .01)); t1.addScaledVector(this.vel, lead); this.surf.plant(t1, t2);
        if (!f.loc) { f.loc = t2.clone(); f.t = 1; f.sw = false; }
        this.surf.world(f.loc, t3); this.surf.world(t2, t1); const d = t3.distanceTo(t1), perto = f.s*side.copy(t3).applyMatrix4(inv).x < (f.k === 1 ? .55 : .74) && d > .10*s; // pé que ficou sob a cabeça ou o abdome numa curva: dá o passo já
        if (!f.sw && ((d > thr && !busy[1 - f.g]) || d > thr * 2.4 || perto)) { f.sw = true; f.t = 0; f.from.copy(t3); busy[f.g]++; }
        if (!f.sw && this.excite > .5 && f.k === 0) { /* braços no ar */ }
        if (f.sw) { f.t += dt / swT; f.loc.copy(t2); if (f.t >= 1) { f.sw = false; f.w.copy(t1); } else { const e = f.t * f.t * (3 - 2 * f.t); this.surf.normal(t1, f.n); f.w.lerpVectors(f.from, t1, e).addScaledVector(f.n, Math.sin(f.t * Math.PI) * .26 * s); if (f.k !== 1) f.w.addScaledVector(side.setFromMatrixColumn(g.matrixWorld, 0), f.s * Math.sin(f.t * Math.PI) * .22); /* o passo abre para fora */ } } else f.w.copy(t3); 
        if (this.excite > .3 && f.k === 0) { t1.set(f.s * (1.12 + .22 * Math.sin(T * 11 + f.s)), 1.25 + .35 * Math.sin(T * 13 + f.s * 2), 1.15).applyMatrix4(g.matrixWorld); f.w.lerp(t1, smooth(.3, .8, this.excite)); } }
      // cinemática inversa no espaço da formiga
      t2.copy(f.w).applyMatrix4(inv); t1.set(f.s * hp[0] * lerp(1, this.K.thor, .8), hp[1], hp[2]).applyMatrix4(b[0].matrix);
      side.set(f.s, 0, (f.k - 1) * -.35).normalize(); ank.copy(t2).add((grip ? t3.set(f.s*.34, .22, -.14) : t3.set(0, .36, 0).addScaledVector(side, -.13)).setLength(LEG.tar + .02)); // na carga o braço vem de fora, contornando a cabeça
      dir.copy(ank).sub(t1); let d = dir.length(); const mx = (LEG.fem + LEG.tib) * .995; if (d > mx) { ank.copy(t1).addScaledVector(dir, mx / d); d = mx; } dir.normalize();
      pole.set(f.s*(grip ? 1.5 : f.k === 1 ? .55 : .95), grip ? .25 : 1, f.k === 1 ? 0 : f.k ? .15 : -.25); pole.addScaledVector(dir, -pole.dot(dir)).normalize(); // joelho para cima e para fora, longe da cabeça e do abdome
      const x = (d*d + LEG.fem*LEG.fem - LEG.tib*LEG.tib) / (2*d), y = Math.sqrt(Math.max(0, LEG.fem*LEG.fem - x*x)); knee.copy(t1).addScaledVector(dir, x).addScaledVector(pole, y);
      const o = 9 + i * 3; aim(b[o], t1, knee, pole); aim(b[o+1], knee, ank, pole); aim(b[o+2], ank, t2, UP); }
  }
  dispose() { this.group.removeFromParent(); this.mesh.skeleton.dispose(); }
}
