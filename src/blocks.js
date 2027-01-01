// Cubos de comida no tabuleiro: 1 chamada de desenho por conjunto (+ enfeites); o shader põe cada cubo na sua face do copo.
import * as THREE from 'three';
import { FOODS, foodMat, wrapDepth, topMat, topDepth, topGeos, cubeGeo, furGeo, furMat, HAIRY, VWRAP_SRC, sunU, timeU } from './foods.js';
export { sunU, timeU };
class Inst { constructor(geo, mat, max, depth) { const g = this.g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); for (const k of ['aP','aC','aD']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(max*4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); this[k] = a; } g.instanceCount = 0; this.max = max; this.n = 0; this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; if (depth) { this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.customDepthMaterial = depth; } }
  add(u, v, roll, sc, f, seed, glow, sq, tp) { if (this.n >= this.max) return; const i = this.n++; this.aP.setXYZW(i, u, v, roll, sc); this.aC.setXYZW(i, f, seed, glow, 0); this.aD.setXYZW(i, sq, tp, 0, 0); }
  end() { this.g.instanceCount = this.n; this.aP.needsUpdate = this.aC.needsUpdate = this.aD.needsUpdate = true; this.mesh.visible = this.n > 0; } }
export class BlockMesh {
  constructor(max, ghost) { this.mesh = new THREE.Group(); this.c = new Inst(cubeGeo(ghost ? 1 : 3, .095), ghost ? ghostMat() : foodMat(true), max, ghost ? null : wrapDepth()); this.mesh.add(this.c.mesh); if (ghost) this.c.mesh.renderOrder = 3; this.t = ghost ? [] : topGeos().map(g => { const i = new Inst(g, topMat(true), max, topDepth()); this.mesh.add(i.mesh); return i; }); if (!ghost) { this.h = new Inst(furGeo(), furMat(true), Math.min(max, 80)); this.h.mesh.receiveShadow = true; this.mesh.add(this.h.mesh); } this.cells = []; }
  begin() { this.c.n = 0; if (this.h) this.h.n = 0; for (const t of this.t) t.n = 0; this.cells.length = 0; }
  // u,v em casas; roll em radianos; sq = achatar; tp = enfeite aberto (0 deitado, 1 em pé)
  add(u, v, roll, sc, f, seed, glow = 0, sq = 0, tp = 1) { this.c.add(u, v, roll, sc, f, seed, glow, sq, 0); this.cells.push([u, v, roll]); if (f === HAIRY && this.h) this.h.add(u, v, roll, sc, f, seed, glow, sq, 0); const k = FOODS[f]?.top; if (this.t.length && k >= 0) this.t[k].add(u, v, roll, sc, f, seed, glow, sq, tp); }
  end() { this.c.end(); this.h?.end(); for (const t of this.t) t.end(); }
}
function ghostMat() { return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: timeU },
  vertexShader: VWRAP_SRC + `varying vec3 vL, vN; void main(){ vL=position; vN=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(wrapP(position),1.); }`,
  fragmentShader: `varying vec3 vL, vN; uniform float uTime; void main(){ vec3 a=abs(vL); vec3 n=abs(vN); float e=n.z>.7?max(a.x,a.y):(n.x>.7?max(a.y,a.z):max(a.x,a.z)); float k=smoothstep(.38,.46,e); float g=.09+.80*k; gl_FragColor=vec4(vec3(1.,.86,.52)*g*(.8+.2*sin(uTime*4.)),1.); }` }); }
