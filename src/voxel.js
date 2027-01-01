// Peças do cenário em blocos: cada conjunto é uma InstancedMesh de cubos de quinas suaves.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/addons/RoundedBoxGeometry.js';
import { fbm, soil, normalFrom, canvasTex } from './textures.js';
let S; export const soilTex = () => S ??= soil();
const cache = {};
// textura cinza com relevo, tingida pela cor de cada bloco: fibra (madeira/palha), folha, pano
export function grain(kind, size = 256) { if (cache[kind]) return cache[kind]; const h = new Float32Array(size*size), c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), im = g.createImageData(size, size);
  for (let j = 0, o = 0; j < size; j++) for (let i = 0; i < size; i++, o++) { const u = i/size, v = j/size; let k; if (kind === 'fibra') k = fbm(u, v*.06, 48, 3, 5)*.7 + fbm(u, v, 5, 3, 8)*.3; else if (kind === 'pano') k = .5 + .25*Math.sin(i*Math.PI/2)*Math.sin(j*Math.PI/2) + (fbm(u, v, 24, 3, 15) - .5)*.5; else k = fbm(u, v, 26, 4, 31)*.6 + fbm(u*2, v*.3, 40, 2, 12)*.4; h[o] = k; const q = 255*Math.min(1, .62 + k*.5); im.data.set([q, q, q, 255], o*4); }
  g.putImageData(im, 0, 0); return cache[kind] = { map: canvasTex(c), normalMap: normalFrom(h, size, kind === 'pano' ? 1.2 : 2.4) }; }
export function voxMat(kind, o = {}) { const t = kind === 'terra' ? soilTex() : kind ? grain(kind) : {}; const m = new THREE.MeshStandardMaterial({ map: t.map || null, normalMap: t.normalMap || null, roughness: .95, envMapIntensity: .6, ...o });
  if (t.map) { m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_INSTANCING\n vec3 iq=instanceMatrix[3].xyz; vMapUv=vMapUv*.55+fract(vec2(iq.x*.37+iq.z*.23,iq.y*.41+iq.z*.31));\n #ifdef USE_NORMALMAP\n vNormalMapUv=vMapUv;\n #endif\n#endif'); }; m.customProgramCacheKey = () => 'vx' + kind; } return m; }
const Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Sc = new THREE.Vector3(), C = new THREE.Color();
export class Vox { constructor() { this.m = []; this.c = []; }
  add(x, y, z, sx, sy, sz, col, rx = 0, ry = 0, rz = 0) { Mx.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), Sc.set(sx, sy, sz)); this.m.push(...Mx.elements); C.set(col); this.c.push(C.r, C.g, C.b); return this; }
  mesh(mat, { rad = .07, cast = true, seg = 1 } = {}) { const n = this.m.length/16, o = new THREE.InstancedMesh(rad ? new RoundedBoxGeometry(1, 1, 1, seg, rad) : new THREE.BoxGeometry(1, 1, 1), mat, n); o.instanceMatrix.array.set(this.m); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.c), 3); o.frustumCulled = false; o.castShadow = cast; o.receiveShadow = true; if (rad && rad < .2) o.userData.lo = CUBE ??= new THREE.BoxGeometry(1, 1, 1); return o; } }
let CUBE;
// qualidade baixa: troca as peças de canto arredondado pelas de canto reto (e volta)
export const simplify = (root, on) => root.traverse(m => { const u = m.userData; if (u.ant) m.geometry = u.ant(on); else if (u.lo) { u.hi ??= m.geometry; m.geometry = on ? u.lo : u.hi; } });
export const shade = (c, k) => new THREE.Color(c).multiplyScalar(k);
