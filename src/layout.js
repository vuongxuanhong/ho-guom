// Layout of Hồ Gươm diorama. Units ~ metres, x = east, z = south (north = -z).
import * as THREE from 'three';

export const BOARD = { x0: -200, x1: 200, z0: -260, z1: 260 };
export const WATER_Y = -0.7;
export const GROUND_Y = 0.15; // pavement level, road at 0

// lake outline (polar around origin)
export function lakeR(th) {
  const a = 56, b = 134;
  const c = Math.cos(th), s = Math.sin(th);
  let r = 1 / Math.sqrt((c * c) / (a * a) + (s * s) / (b * b));
  r *= 1 + 0.05 * Math.sin(2 * th + 0.6) + 0.035 * Math.cos(3 * th + 0.3) + 0.02 * Math.sin(5 * th);
  return r;
}
export function sampleClosed(fr, n, cx = 0, cz = 0) {
  const pts = [];
  for (let i = 0; i < n; i++) { const th = (i / n) * Math.PI * 2; const r = fr(th); pts.push(new THREE.Vector2(cx + r * Math.cos(th), cz + r * Math.sin(th))); }
  return pts;
}
export const lakePts = sampleClosed(lakeR, 360);

// road ring centreline: superellipse
export const ROAD = { a: 82, b: 168, n: 3.0, cx: 6, cz: -2, w: 11 };
export function roadR(th, off = 0) {
  const { a, b, n } = ROAD; const A = a + off, Bb = b + off;
  const c = Math.abs(Math.cos(th)), s = Math.abs(Math.sin(th));
  return Math.pow(Math.pow(c / A, n) + Math.pow(s / Bb, n), -1 / n);
}
export function roadPt(th, off = 0) { const r = roadR(th, off); return new THREE.Vector2(ROAD.cx + r * Math.cos(th), ROAD.cz + r * Math.sin(th)); }
export function roadRing(off, n = 400) { const p = []; for (let i = 0; i < n; i++) p.push(roadPt((i / n) * Math.PI * 2, off)); return p; }

// tangent/normal of the ring at angle
export function roadFrame(th, off = 0) {
  const p = roadPt(th, off), q = roadPt(th + 0.002, off);
  const t = q.clone().sub(p).normalize();
  const nrm = new THREE.Vector2(t.y, -t.x); // outward for ccw param (x=cos, z=sin) -> check sign
  // ensure outward
  const out = p.clone().sub(new THREE.Vector2(ROAD.cx, ROAD.cz));
  if (nrm.dot(out) < 0) nrm.multiplyScalar(-1);
  return { p, t, n: nrm };
}

// radial streets leaving the ring: [angle (rad), name, width]
export const RADIALS = [
  { th: -1.74, w: 9, name: 'Hàng Đào' },       // north
  { th: -1.2, w: 8, name: 'Cầu Gỗ' },          // north-east... actually Hàng Bè/Cầu Gỗ
  { th: -2.1, w: 8, name: 'Hàng Gai' },        // north-west
  { th: -2.75, w: 8, name: 'Hàng Trống' },     // west-north
  { th: 3.1, w: 9, name: 'Nhà Thờ' },          // west
  { th: 2.35, w: 9, name: 'Tràng Thi' },       // south-west
  { th: 1.58, w: 10, name: 'Bà Triệu' },       // south
  { th: 1.12, w: 10, name: 'Tràng Tiền' },     // south-east
  { th: 0.78, w: 8, name: 'Đinh Lễ' },        // east
  { th: -0.55, w: 9, name: 'Lò Sũ' },          // east-north
];
// sidewalk widths
export const SW_OUT = 4.5;   // building-side sidewalk
export const SW_IN = 5;      // park-side sidewalk

// key landmark positions
export const POS = {
  thapRua: new THREE.Vector3(-8, 0, 18),
  ngocSon: new THREE.Vector3(4, 0, -94),
  thapBut: null, // computed in landmarks
  thuyTa: null,
  hoaPhong: null,
};

export function ptInPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, zi = poly[i].y, xj = poly[j].x, zj = poly[j].y;
    if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) inside = !inside;
  }
  return inside;
}
export function inLake(x, z, margin = 0) { const th = Math.atan2(z, x); return Math.hypot(x, z) < lakeR(th) + margin; }
// inside ring at offset (from road centre)
export function insideRing(x, z, off) {
  const dx = x - ROAD.cx, dz = z - ROAD.cz; const th = Math.atan2(dz, dx);
  return Math.hypot(dx, dz) < roadR(th, off);
}
