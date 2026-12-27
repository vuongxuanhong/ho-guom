import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- deterministic random ----------
let _seed = 1234567;
export function srand(s) { _seed = s >>> 0; }
export function rand() { _seed = (_seed * 1664525 + 1013904223) >>> 0; return _seed / 4294967296; }
export const rr = (a, b) => a + (b - a) * rand();
export const ri = (a, b) => Math.floor(rr(a, b + 1));
export const pick = (arr) => arr[Math.floor(rand() * arr.length)];
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const smooth = (t) => t * t * (3 - 2 * t);

// value noise 2D
function hash2(x, y) { let h = x * 374761393 + y * 668265263; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = smooth(xf), v = smooth(yf);
  return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), u), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v);
}
export function fbm(x, y, o = 4) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2; a *= 0.5; } return s; }

// ---------- geometry store with merged buckets ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
const _col = new THREE.Color();

export class Store {
  constructor() { this.buckets = new Map(); }
  push(mat, geo) {
    if (!this.buckets.has(mat)) this.buckets.set(mat, []);
    this.buckets.get(mat).push(geo);
  }
  // build meshes; mats: {key: Material}
  build(mats, { shadows = true, name = '' } = {}) {
    const g = new THREE.Group(); g.name = name;
    for (const [k, arr] of this.buckets) {
      if (!arr.length) continue;
      const geo = mergeGeometries(arr, false);
      const mesh = new THREE.Mesh(geo, mats[k] || mats.std);
      mesh.castShadow = shadows && !(mats[k] && mats[k].userData.noShadow);
      mesh.receiveShadow = true;
      mesh.name = name + ':' + k;
      g.add(mesh);
    }
    return g;
  }
  // merged geometry per material -> instanced meshes
  instanced(mats, matrices, { shadows = true, name = '' } = {}) {
    const g = new THREE.Group(); g.name = name;
    for (const [k, arr] of this.buckets) {
      if (!arr.length || !matrices.length) continue;
      const geo = mergeGeometries(arr, false);
      const im = new THREE.InstancedMesh(geo, mats[k] || mats.std, matrices.length);
      matrices.forEach((m, i) => im.setMatrixAt(i, m));
      im.castShadow = shadows && !(mats[k] && mats[k].userData.noShadow); im.receiveShadow = true;
      im.computeBoundingSphere();
      im.name = name + ':' + k;
      g.add(im);
    }
    return g;
  }
}

function prep(geo, color, m) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  g.applyMatrix4(m);
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  _col.set(color);
  for (let i = 0; i < n; i++) { c[i * 3] = _col.r; c[i * 3 + 1] = _col.g; c[i * 3 + 2] = _col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.morphAttributes = {};
  return g;
}

// box with uvs in world units (u,v = meters / tile)
export function boxGeo(w, h, d, tile = 1) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / tile, uv.getY(k) * dims[f][1] / tile);
  }
  return g;
}

// Builder: a transform frame writing into a Store
export class B {
  constructor(store, m) { this.store = store; this.m = m ? m.clone() : new THREE.Matrix4(); }
  frame(x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) {
    _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e);
    _m.compose(_v.set(x, y, z), _q, _s.set(s, s, s));
    return new B(this.store, this.m.clone().multiply(_m));
  }
  frameS(x, y, z, ry, sx, sy, sz) {
    _e.set(0, ry, 0); _q.setFromEuler(_e);
    _m.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz));
    return new B(this.store, this.m.clone().multiply(_m));
  }
  // add geometry with local transform
  geo(g, mat, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e);
    _m.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz));
    const m = this.m.clone().multiply(_m);
    this.store.push(mat, prep(g, color, m));
    return this;
  }
  // box centered xz, bottom at y
  box(w, h, d, x, y, z, mat, color, ry = 0, tile = 1) {
    return this.geo(boxGeo(w, h, d, tile), mat, color, x, y + h / 2, z, 0, ry, 0);
  }
  // box centered on all axes, with rotation
  boxC(w, h, d, x, y, z, mat, color, rx = 0, ry = 0, rz = 0, tile = 1) {
    return this.geo(boxGeo(w, h, d, tile), mat, color, x, y, z, rx, ry, rz);
  }
  cyl(rt, rb, h, seg, x, y, z, mat, color, rx = 0, ry = 0, rz = 0, open = false) {
    return this.geo(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), mat, color, x, y, z, rx, ry, rz);
  }
  // cylinder from bottom y
  cylB(rt, rb, h, seg, x, y, z, mat, color) { return this.cyl(rt, rb, h, seg, x, y + h / 2, z, mat, color); }
  sphere(r, x, y, z, mat, color, ws = 10, hs = 8, sx = 1, sy = 1, sz = 1) {
    return this.geo(new THREE.SphereGeometry(r, ws, hs), mat, color, x, y, z, 0, 0, 0, sx, sy, sz);
  }
  torus(r, t, x, y, z, mat, color, rx = 0, ry = 0, rz = 0, rs = 8, ts = 20, arc = Math.PI * 2) {
    return this.geo(new THREE.TorusGeometry(r, t, rs, ts, arc), mat, color, x, y, z, rx, ry, rz);
  }
  // tube/rod between two points
  rod(a, b, r, mat, color, seg = 6) {
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
    const len = A.distanceTo(Bv); if (len < 1e-5) return this;
    const g = new THREE.CylinderGeometry(r, r, len, seg, 1, true);
    const dir = Bv.clone().sub(A).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const mid = A.add(Bv).multiplyScalar(0.5);
    const m = this.m.clone().multiply(new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)));
    this.store.push(mat, prep(g, color, m));
    return this;
  }
  // curved roof slab: pitched roof along x with upturned ends; w along x, d along z
  rawGeo(g, mat, color) { this.store.push(mat, prep(g, color, this.m)); return this; }
}

// ---------- canvas textures ----------
export function canvasTex(w, h, draw, { repeat = true, srgb = true, aniso = 8 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

export function noiseFill(ctx, w, h, base, amp, scale = 1) {
  const img = ctx.getImageData(0, 0, w, h); const d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const n = (Math.random() - 0.5) * amp + (fbm(x / (16 * scale), y / (16 * scale), 3) - 0.5) * amp * 1.2;
    d[i] = clamp(d[i] + n, 0, 255); d[i + 1] = clamp(d[i + 1] + n, 0, 255); d[i + 2] = clamp(d[i + 2] + n, 0, 255);
  }
  ctx.putImageData(img, 0, 0);
}
