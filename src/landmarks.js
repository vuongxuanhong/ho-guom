import * as THREE from 'three';
import { Store, B, rr, rand, srand, pick, canvasTex } from './util.js?v=20604837';
import { lakeR, WATER_Y, GROUND_Y, ROAD, roadPt, roadFrame, roadR } from './layout.js?v=20604837';
import { vnRoof, vnRoofGeo, archGeo, archFrameGeo, railing, bez2 } from './shapes.js?v=20604837';
import { finalize, slab } from './ground.js?v=20604837';
import { signGeo } from './signs.js?v=20604837';
import { banyan, willow, shrub, topiary, streetTree } from './trees.js?v=20604837';

const V2 = (x, z) => new THREE.Vector2(x, z);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const shore = (th, d = 0) => { const r = lakeR(th) + d; return V2(r * Math.cos(th), r * Math.sin(th)); };
// find ring road inner kerb along a ray from point p in direction d
export function rayToRing(p, d, off) { for (let t = 0; t < 300; t += 0.2) { const x = p.x + d.x * t, z = p.y + d.y * t; const th = Math.atan2(z - ROAD.cz, x - ROAD.cx); if (Math.hypot(x - ROAD.cx, z - ROAD.cz) > roadR(th, off)) return t; } return 300; }

function ovalPoly(cx, cz, rx, rz, n = 48, wob = 0.06, seed = 0) {
  const p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const k = 1 + wob * Math.sin(3 * a + seed) + wob * 0.6 * Math.cos(5 * a + seed); p.push(V2(cx + Math.cos(a) * rx * k, cz + Math.sin(a) * rz * k)); } return p;
}
// island: stone wall from lake bed up to top, grass top
function island(st, b, poly, top, grassMat = 'grass') {
  st.push(grassMat, finalize(slab(poly, [], top, top + 1.7)));
  // wall ring of stone
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length]; const L = p.distanceTo(q);
    b.boxC(L + 0.15, top + 1.6 + 0.05, 0.5, (p.x + q.x) / 2, (top - 1.6) / 2, (p.y + q.y) / 2, 'mossy', 0xa49c88, 0, -Math.atan2(q.y - p.y, q.x - p.x), 0, 1);
    b.boxC(L + 0.2, 0.2, 0.7, (p.x + q.x) / 2, top + 0.05, (p.y + q.y) / 2, 'stone', 0xb8b2a6, 0, -Math.atan2(q.y - p.y, q.x - p.x), 0, 1);
  }
}

// ---------------- THÁP RÙA ----------------
function thapRua(b, st) {
  const W = 0xd3c39c, TRIM = 0xe2d6b6, DARK = 0x1e1d1a;
  const f = b.frame(-8, 0, 18, 0.12);
  const levels = [
    { w: 6.0, d: 4.4, h: 3.1, nl: 3, ns: 1, aw: 0.95, ah: 2.25 },
    { w: 4.7, d: 3.3, h: 2.4, nl: 2, ns: 1, aw: 0.8, ah: 1.75 },
    { w: 3.4, d: 2.4, h: 2.0, nl: 1, ns: 1, aw: 0.75, ah: 1.45 },
  ];
  let y = 0.6; // islet top
  // stepped plinth
  f.box(7.2, 0.35, 5.6, 0, y, 0, 'stone', 0xa39d90, 0, 1); y += 0.35;
  f.box(6.6, 0.25, 5.0, 0, y, 0, 'mossy', 0xc0b69c, 0, 1); y += 0.25;
  for (let li = 0; li < levels.length; li++) {
    const L = levels[li];
    f.box(L.w, L.h, L.d, 0, y, 0, 'mossy', W, 0, 1.5);
    // corner pilasters
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(0.3, L.h, 0.3, sx * (L.w / 2 - 0.05), y, sz * (L.d / 2 - 0.05), 'mossy', TRIM, 0, 1.5);
    // openings on 4 sides
    const sides = [[0, L.d / 2, 0, L.nl, L.w], [0, -L.d / 2, Math.PI, L.nl, L.w], [L.w / 2, 0, Math.PI / 2, L.ns, L.d], [-L.w / 2, 0, -Math.PI / 2, L.ns, L.d]];
    for (const [sx, sz, ry, n, len] of sides) {
      for (let k = 0; k < n; k++) {
        const off = n === 1 ? 0 : (k - (n - 1) / 2) * (len / n);
        const fx = sx + Math.cos(ry) * off, fz = sz - Math.sin(ry) * off;
        const yy = y + (li === 0 ? 0.05 : 0.25);
        const ah = L.ah;
        f.geo(archGeo(L.aw, ah, 0.06), 'std', DARK, fx + Math.sin(ry) * 0.01, yy, fz + Math.cos(ry) * 0.01, 0, ry, 0);
        f.geo(archFrameGeo(L.aw, ah, 0.13, 0.12), 'mossy', TRIM, fx + Math.sin(ry) * 0.03, yy, fz + Math.cos(ry) * 0.03, 0, ry, 0);
        // little keystone ornament above the arch
        f.boxC(0.16, 0.22, 0.1, fx + Math.sin(ry) * 0.06, yy + ah + 0.2, fz + Math.cos(ry) * 0.06, 'mossy', TRIM, 0, ry, 0);
      }
    }
    y += L.h;
    // cornice + parapet band
    f.box(L.w + 0.45, 0.14, L.d + 0.45, 0, y, 0, 'mossy', TRIM, 0, 1); y += 0.14;
    f.box(L.w + 0.25, 0.1, L.d + 0.25, 0, y, 0, 'mossy', 0xbfb393, 0, 1);
    if (li < levels.length - 1) {
      const N = levels[li + 1];
      // terrace parapet with small posts (lan can)
      const pw = L.w + 0.15, pd = L.d + 0.15;
      for (const [w, d, x, z] of [[pw, 0.12, 0, pd / 2], [pw, 0.12, 0, -pd / 2], [0.12, pd, pw / 2, 0], [0.12, pd, -pw / 2, 0]]) f.box(w, 0.38, d, x, y + 0.1, z, 'mossy', W, 0, 1);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(0.2, 0.55, 0.2, sx * pw / 2, y + 0.1, sz * pd / 2, 'mossy', TRIM);
      y += 0.1;
    } else y += 0.1;
  }
  // crown pavilion (lầu đỉnh)
  f.box(1.7, 0.2, 1.7, 0, y, 0, 'mossy', TRIM); y += 0.2;
  f.box(1.35, 1.25, 1.35, 0, y, 0, 'mossy', W, 0, 1);
  for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    f.geo(archGeo(0.5, 0.95, 0.05), 'std', DARK, Math.sin(ry) * 0.69, y + 0.1, Math.cos(ry) * 0.69, 0, ry, 0);
    f.geo(archFrameGeo(0.5, 0.95, 0.08, 0.08), 'mossy', TRIM, Math.sin(ry) * 0.7, y + 0.1, Math.cos(ry) * 0.7, 0, ry, 0);
  }
  y += 1.25;
  vnRoof(f, 0, y - 0.05, 0, 2.3, 2.3, 0.9, { mat: 'mossy', color: 0xa89c80, ridgeColor: 0xc8bc9c, curl: 0.35, sag: 0.25, ridge: 0.02, thick: 0.12, ends: false, uvTile: 1 });
  y += 0.85;
  // finial: lotus bud on stacked discs
  f.cylB(0.18, 0.22, 0.15, 10, 0, y, 0, 'mossy', TRIM); f.cylB(0.1, 0.16, 0.25, 10, 0, y + 0.15, 0, 'mossy', TRIM);
  f.sphere(0.13, 0, y + 0.5, 0, 'mossy', TRIM, 10, 8, 1, 1.5, 1);
  return { top: y + 0.65 };
}

// ---------------- THÊ HÚC + NGỌC SƠN + THÁP BÚT ----------------
function ngocSon(b, st, M) {
  const RED = 0xb01c18, RED_D = 0x7c1410, YEL = 0xd8a648, COL = 0x8a2a18;
  const ic = V2(-7, -90);
  const poly = ovalPoly(ic.x, ic.y, 15, 10, 56, 0.07, 1.3);
  const top = 0.55;
  island(st, b, poly, top);
  // paved courtyard
  st.push('paver', finalize(slab(ovalPoly(ic.x + 1, ic.y + 0.5, 10.5, 6.5, 40, 0.03, 2), [], top + 0.06, 0.1)));

  // --- bridge endpoints ---
  const islandEnd = V2(ic.x + 14.4, ic.y - 1.0);
  const sth = Math.atan2(-106, 34); const sh = shore(sth, 0.2);
  const shoreEnd = sh;
  const mid = islandEnd.clone().add(shoreEnd).multiplyScalar(0.5);
  const dir = shoreEnd.clone().sub(islandEnd).normalize(); const perp = V2(-dir.y, dir.x);
  const ctrl = mid.clone().addScaledVector(perp, perp.y < 0 ? 5 : -5); // bow northward
  const P0 = V3(islandEnd.x, 0, islandEnd.y), P1 = V3(ctrl.x, 0, ctrl.y), P2 = V3(shoreEnd.x, 0, shoreEnd.y);
  const N = 60; const pts = []; const deckY = (t) => GROUND_Y + 0.3 + 1.6 * Math.sin(Math.PI * t);
  for (let i = 0; i <= N; i++) { const t = i / N; const p = bez2(P0, P1, P2, t); p.y = deckY(t); pts.push(p); }
  const len = pts.reduce((s, p, i) => i ? s + p.distanceTo(pts[i - 1]) : 0, 0);
  const bw = 2.8; // deck width
  const left = [], right = [];
  for (let i = 0; i <= N; i++) {
    const p = pts[i], q = pts[Math.min(N, i + 1)], o = pts[Math.max(0, i - 1)];
    const t = V2(q.x - o.x, q.z - o.z).normalize(); const n = V2(-t.y, t.x);
    left.push([p.x + n.x * bw / 2, p.y, p.z + n.y * bw / 2]); right.push([p.x - n.x * bw / 2, p.y, p.z - n.y * bw / 2]);
    if (i < N) {
      const seg = pts[i + 1].clone().sub(p); const L = seg.length();
      const yaw = -Math.atan2(seg.z, seg.x), pitch = Math.atan2(seg.y, Math.hypot(seg.x, seg.z));
      const m = p.clone().add(pts[i + 1]).multiplyScalar(0.5);
      b.boxC(L + 0.04, 0.12, bw, m.x, m.y + 0.06, m.z, 'wood', 0x9a3424, 0, yaw, pitch);   // planks
      b.boxC(L + 0.04, 0.32, bw + 0.3, m.x, m.y - 0.16, m.z, 'paint', RED, 0, yaw, pitch); // red fascia beam
    }
  }
  // railing every few samples with red lacquer
  const step = 3; const lp = left.filter((_, i) => i % step === 0), rp = right.filter((_, i) => i % step === 0);
  railing(b, lp, { h: 0.95, color: RED, mat: 'paint', bstep: 0.22 });
  railing(b, rp, { h: 0.95, color: RED, mat: 'paint', bstep: 0.22 });
  // piers: pairs of red posts under deck, every ~2.4 m, with cross beams
  const lights = [];
  for (let i = 3; i < N; i += 4) {
    const p = pts[i]; const l = left[i], r = right[i];
    for (const s of [l, r]) b.cyl(0.13, 0.13, p.y - WATER_Y + 0.5, 8, s[0] * 0.92 + p.x * 0.08, (p.y + WATER_Y - 0.5) / 2, s[2] * 0.92 + p.z * 0.08, 'paint', RED_D);
    b.rod([l[0], p.y - 0.4, l[2]], [r[0], p.y - 0.4, r[2]], 0.1, 'paint', RED_D);
  }
  // string of lamps along the rails (lit at night)
  for (let i = 0; i <= N; i += 2) for (const s of [left[i], right[i]]) b.sphere(0.06, s[0], s[1] + 1.0, s[2], 'bulb', 0xffe8b0, 6, 4);
  // --- Đắc Nguyệt lâu: 2-storey gate tower on the island at the bridge end ---
  const dirIn = V2(P0.x - P1.x, P0.z - P1.z).normalize();
  const gpos = islandEnd.clone().addScaledVector(dirIn, 2.2);
  const gry = -Math.atan2(dirIn.y, dirIn.x) + Math.PI / 2;
  const g = b.frame(gpos.x, top, gpos.y, gry);
  g.box(5, 0.3, 4, 0, 0, 0, 'stone', 0xa8a293);
  g.box(4.4, 3.2, 3.4, 0, 0.3, 0, 'plaster', YEL, 0, 1);
  g.geo(archGeo(1.6, 2.4, 3.5, false), 'std', 0x2a1a12, 0, 0.3, 0, 0, 0, 0);
  for (const s of [-1, 1]) g.geo(archGeo(0.6, 1.0, 3.5, false), 'std', 0x2a1a12, s * 1.55, 1.6, 0);
  g.box(4.8, 0.18, 3.8, 0, 3.5, 0, 'plaster', 0xe8d8b0);
  vnRoof(g, 0, 3.6, 0, 5.6, 4.6, 1.1, { curl: 0.55, ridge: 0.8 });
  g.box(3.0, 1.7, 2.4, 0, 4.4, 0, 'plaster', YEL, 0, 1);
  for (const s of [-1, 1]) for (const z of [-1.21, 1.21]) g.box(0.2, 1.7, 0.08, s * 0.9, 4.4, z, 'paint', COL);
  g.boxC(1.4, 0.55, 0.05, 0, 5.4, 1.23, 'paint', 0x2a2a2a); // hoành phi board
  vnRoof(g, 0, 6.1, 0, 4.0, 3.4, 1.1, { curl: 0.5, ridge: 0.5 });

  // --- main temple: three parallel halls (Đền Ngọc Sơn) ---
  const t = b.frame(ic.x - 2, top + 0.15, ic.y + 0.5, Math.PI / 2 + 0.15);
  const hall = (z, w, d, h, roofH) => {
    t.box(w + 0.6, 0.4, d + 0.6, 0, 0, z, 'stone', 0x9e988a);
    // columns in front verandah
    const nc = 6;
    for (let i = 0; i < nc; i++) { const x = -w / 2 + 0.4 + (w - 0.8) * i / (nc - 1); t.cylB(0.17, 0.19, h, 10, x, 0.4, z + d / 2 - 0.3, 'paint', COL); t.cylB(0.26, 0.26, 0.18, 8, x, 0.4, z + d / 2 - 0.3, 'stone', 0x9a948a); }
    t.box(w - 0.4, h, d - 1.2, 0, 0.4, z - 0.4, 'plaster', YEL, 0, 1);
    // red lattice doors
    for (let i = 0; i < 4; i++) { const x = -w / 2 + 1.4 + (w - 2.8) * i / 3; t.box(1.0, 2.0, 0.08, x, 0.45, z + d / 2 - 1.0, 'paint', 0x8a1e14); for (let k = 0; k < 5; k++) t.box(0.04, 1.6, 0.1, x - 0.4 + k * 0.2, 0.6, z + d / 2 - 0.96, 'paint', 0xc89a3a); }
    t.box(w + 0.1, 0.25, d + 0.1, 0, h + 0.4, z, 'paint', COL);
    vnRoof(t, 0, h + 0.6, z, w + 2.2, d + 2.2, roofH, { curl: 0.7, ridge: w / 2 - 0.4 });
  };
  hall(3.2, 9, 4.2, 2.9, 1.7);   // bái đường (front)
  hall(-1.0, 8, 3.6, 3.1, 1.8);   // trung từ
  hall(-5.0, 7, 3.4, 3.3, 1.8);   // hậu cung
  // incense urn & yard
  t.cylB(0.5, 0.35, 0.8, 10, 0, 0, 6.2, 'metal', 0x4a3a28); t.cylB(0.55, 0.55, 0.1, 10, 0, 0.8, 6.2, 'metal', 0x4a3a28);
  // Trấn Ba đình — small open pavilion on the south-west edge
  const p2 = b.frame(ic.x - 9.5, top, ic.y + 5.5, 0.3);
  p2.box(3.2, 0.3, 3.2, 0, 0, 0, 'stone', 0xa29c8e);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p2.cylB(0.12, 0.12, 2.3, 8, sx * 1.2, 0.3, sz * 1.2, 'paint', COL);
  vnRoof(p2, 0, 2.6, 0, 3.6, 3.6, 1.0, { curl: 0.6, ridge: 0.15 });

  // ---------- shore side: Đài Nghiên, Tháp Bút on Núi Độc Tôn, Nghi môn ----------
  const out = V2(1, -0.12).normalize();
  const tRing = rayToRing(shoreEnd, out, -ROAD.w / 2 - 5);
  const along = (d) => shoreEnd.clone().addScaledVector(out, d);
  const pry = -Math.atan2(out.y, out.x) + Math.PI / 2;
  // paved approach
  const apL = tRing + 5; const apC = along(apL / 2);
  b.box(apL, 0.06, 4.2, apC.x, GROUND_Y, apC.y, 'paver', 0xffffff, -Math.atan2(out.y, out.x), 1);
  // Đài Nghiên gate: arched gate carrying the ink-stone on three frogs
  const dn = along(4.5);
  const d = b.frame(dn.x, GROUND_Y, dn.y, pry);
  // arched gate: wall with a round arch opening (cửa cuốn)
  { const sh = new THREE.Shape(); sh.moveTo(-2.3, 0); sh.lineTo(2.3, 0); sh.lineTo(2.3, 3.4); sh.lineTo(-2.3, 3.4); sh.lineTo(-2.3, 0);
    const hole = new THREE.Path(); hole.moveTo(-0.9, 0.001); hole.lineTo(0.9, 0.001); hole.lineTo(0.9, 1.9); hole.absarc(0, 1.9, 0.9, 0, Math.PI, false); hole.lineTo(-0.9, 0.001); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: false, curveSegments: 12 }); g.translate(0, 0, -0.8); d.geo(g, 'mossy', 0xc2b89c); }
  d.geo(archFrameGeo(1.8, 2.8, 0.18, 1.7, false), 'stone', 0x9c968a, 0, 0, 0);
  d.box(4.9, 0.15, 1.9, 0, 3.4, 0, 'stone', 0xa8a090);
  for (const s of [-1, 1]) { d.box(0.5, 3.6, 0.5, s * 2.2, 0, 0.75, 'mossy', 0xb5ac94); d.box(0.5, 3.6, 0.5, s * 2.2, 0, -0.75, 'mossy', 0xb5ac94); }
  for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; d.sphere(0.25, Math.cos(a) * 0.45, 3.75, Math.sin(a) * 0.45, 'stone', 0x7e8070, 8, 6, 1, 0.7, 1.3); }
  d.geo(new THREE.SphereGeometry(0.85, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'stone', 0x8e8a7c, 0, 3.95, 0, Math.PI, 0, 0, 1, 0.45, 0.8); // half-peach inkstone
  d.box(1.5, 0.1, 1.1, 0, 3.95, 0, 'stone', 0x8e8a7c);
  // Núi Độc Tôn: rocky mound with shrubs
  const tb = along(12);
  const mound = b.frame(tb.x, GROUND_Y, tb.y, 0);
  for (let i = 0; i < 26; i++) { const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 4.2; const s = rr(0.8, 1.8) * (1 - r / 6); mound.geo(new THREE.DodecahedronGeometry(s, 0), 'stone', pick([0x7a776c, 0x86826f, 0x6d6a60]), Math.cos(a) * r, Math.max(0, 2.2 - r * 0.5) + rr(-0.3, 0.3), Math.sin(a) * r, rand() * 3, rand() * 3, 0, 1, 0.8, 1); }
  mound.box(4.5, 2.0, 4.5, 0, 0, 0, 'stone', 0x777366);
  for (let i = 0; i < 10; i++) { const a = rand() * Math.PI * 2, r = rr(2, 4.5); shrub(mound.frame(Math.cos(a) * r, Math.max(0, 2.2 - r * 0.45), Math.sin(a) * r), rr(0.4, 0.8), 0x456a2c, i); }
  // stone steps up the mound
  for (let k = 0; k < 6; k++) mound.box(1.6, 0.3, 0.5, -3.6 + k * 0.42, k * 0.3, 0, 'stone', 0x9a968a, 0, 1);
  // Tháp Bút: 5-tier square stone tower with brush tip
  const tw = mound.frame(0, 2.6, 0, pry);
  let y = 0; tw.box(2.0, 0.4, 2.0, 0, y, 0, 'mossy', 0x9c9886); y += 0.4;
  const tiers = [[1.5, 1.6], [1.32, 1.35], [1.15, 1.2], [0.98, 1.05], [0.82, 0.95]];
  tiers.forEach(([w, h], i) => {
    tw.box(w, h, w, 0, y, 0, 'mossy', 0xa49f8c, 0, 1);
    // carved panel on front (Tả Thanh Thiên on 3rd tier)
    if (i === 2) tw.boxC(0.32, 0.85, 0.04, 0, y + h / 2, w / 2 + 0.01, 'sign2', 0xffffff, 0, 0, 0);
    y += h; tw.box(w + 0.3, 0.12, w + 0.3, 0, y, 0, 'mossy', 0x8e8a78); y += 0.12;
  });
  tw.cylB(0.06, 0.36, 1.5, 12, 0, y, 0, 'mossy', 0x8a8674); // brush tip
  // Nghi môn: two tall pillars (trụ biểu) at the street
  const nm = along(tRing + 1.5);
  const ng = b.frame(nm.x, GROUND_Y, nm.y, pry);
  for (const s of [-1, 1]) {
    ng.box(0.75, 5.2, 0.75, s * 2.4, 0, 0, 'plaster', 0xe3c98a, 0, 1);
    ng.box(0.95, 0.4, 0.95, s * 2.4, 0, 0, 'stone', 0x9e988a);
    ng.box(1.0, 0.25, 1.0, s * 2.4, 5.2, 0, 'plaster', 0xd2b878);
    ng.cylB(0.2, 0.32, 0.5, 8, s * 2.4, 5.45, 0, 'plaster', 0xd2b878);
    ng.sphere(0.2, s * 2.4, 6.0, 0, 'plaster', 0xd2b878, 8, 6);
    ng.boxC(0.06, 3.0, 0.4, s * 2.4, 3.0, 0.39, 'paint', 0x2a2420); // couplet boards
  }
  ng.box(1.0, 2.4, 0.6, -3.6, 0, 0, 'plaster', 0xe3c98a); ng.box(1.0, 2.4, 0.6, 3.6, 0, 0, 'plaster', 0xe3c98a);
  // banyan & trees on the island
  return {
    pts, left, right, islandEnd, shoreEnd, ic, poly, top, out, tRing,
    thapBut: V3(tb.x, 0, tb.y), daiNghien: V3(dn.x, 0, dn.y), nghiMon: V3(nm.x, 0, nm.y), pry,
    trees: [
      { type: 'banyan', x: ic.x - 6, y: top, z: ic.y - 5, s: 0.85, ry: 1 },
      { type: 'banyan', x: ic.x + 8, y: top, z: ic.y + 5.5, s: 0.7, v: 1, ry: 2 },
      { type: 'banyan', x: ic.x - 11, y: top, z: ic.y + 1, s: 0.65, ry: 4 },
      { type: 'loc', x: ic.x + 10, y: top, z: ic.y - 6, s: 1, ry: 0.5 },
    ],
  };
}

// ---------------- THỦY TẠ ----------------
function thuyTa(b, st) {
  const th = -2.0; const p = shore(th, 0); const inward = V2(-Math.cos(th), -Math.sin(th));
  const c = p.clone().addScaledVector(inward, 3);
  const ry = -Math.atan2(inward.y, inward.x) + Math.PI / 2; // local +z faces lake
  const f = b.frame(c.x, 0, c.y, ry);
  const YEL = 0xe6b84a, WH = 0xf4efe4;
  // deck on piers
  f.box(20, 0.35, 12, 0, GROUND_Y, 1, 'stone', 0xb8b0a0, 0, 1);
  for (let x = -9; x <= 9; x += 3) for (const z of [6.5, 2.5]) f.cylB(0.25, 0.25, 2.2, 8, x, WATER_Y - 1.5, z, 'stone', 0xa09888);
  // balustrade around terrace
  const bal = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0); const n = Math.floor(L / 0.32); for (let k = 0; k <= n; k++) { const t = k / n; f.cylB(0.06, 0.08, 0.7, 6, x0 + (x1 - x0) * t, GROUND_Y + 0.35, z0 + (z1 - z0) * t, 'plaster', WH); } f.box(Math.abs(x1 - x0) + 0.2, 0.12, Math.abs(z1 - z0) + 0.2, (x0 + x1) / 2, GROUND_Y + 1.05, (z0 + z1) / 2, 'plaster', WH); };
  bal(-10, 7, 10, 7); bal(-10, 0, -10, 7); bal(10, 0, 10, 7);
  // main building (rear part, on land)
  f.box(16, 4.2, 5.5, 0, GROUND_Y, -3.5, 'plaster', YEL, 0, 1);
  // arched openings with white frames facing lake
  for (let i = 0; i < 7; i++) { const x = -6.6 + i * 2.2; f.geo(archGeo(1.3, 3.0, 0.08, false), 'winLit', 0x998866, x, GROUND_Y + 0.35, -0.74); f.geo(archFrameGeo(1.3, 3.0, 0.18, 0.14), 'plaster', WH, x, GROUND_Y + 0.35, -0.7); }
  f.box(16.6, 0.3, 6.1, 0, GROUND_Y + 4.2, -3.5, 'plaster', WH);
  for (let x = -8; x <= 8; x += 0.4) f.cylB(0.05, 0.07, 0.6, 6, x, GROUND_Y + 4.5, -0.5, 'plaster', WH);
  f.box(16.4, 0.12, 0.2, 0, GROUND_Y + 5.1, -0.5, 'plaster', WH);
  // roof pavilion center
  f.box(6, 2.2, 4, 0, GROUND_Y + 4.5, -4, 'plaster', YEL, 0, 1);
  vnRoof(f, 0, GROUND_Y + 6.7, -4, 7.4, 5.2, 1.4, { curl: 0.35, ridge: 1.2 });
  // café umbrellas & tables on terrace
  for (let i = 0; i < 5; i++) {
    const x = -7.5 + i * 3.7, z = 3.6 + (i % 2) * 1.6;
    f.cylB(0.04, 0.04, 2.3, 6, x, GROUND_Y + 0.35, z, 'metal', 0xdddddd);
    f.geo(new THREE.ConeGeometry(1.5, 0.55, 8, 1, true), 'cloth', 0xf4f1ea, x, GROUND_Y + 2.55, z);
    f.cylB(0.45, 0.45, 0.04, 12, x, GROUND_Y + 1.05, z, 'plastic', 0xf2f2f2); f.cylB(0.04, 0.04, 0.7, 6, x, GROUND_Y + 0.35, z, 'metal', 0xcccccc);
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + i; f.box(0.42, 0.45, 0.42, x + Math.cos(a) * 0.85, GROUND_Y + 0.35, z + Math.sin(a) * 0.85, 'plastic', 0xe8e4dc); f.box(0.42, 0.45, 0.05, x + Math.cos(a) * 1.05, GROUND_Y + 0.8, z + Math.sin(a) * 1.05, 'plastic', 0xe8e4dc, -a + Math.PI / 2); }
  }
  return { c, ry, reserve: { x: c.x, z: c.y, r: 12 } };
}

// ---------------- THÁP HÒA PHONG ----------------
function hoaPhong(b) {
  const x = 68, z = 32; const f = b.frame(x, GROUND_Y, z, 0.1);
  const C = 0x8c6a52, C2 = 0x9e7c60;
  // stone platform with low fence
  f.box(10, 0.4, 10, 0, 0, 0, 'stone', 0xa29c90, 0, 1);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; const fr = f.frame(0, 0.4, 0, a); for (let k = -4; k <= 4; k++) if (Math.abs(k) > 0 || i % 2) fr.box(0.15, 0.6, 0.15, k * 1.15, 0, 4.8, 'stone', 0x8e8a80); fr.box(9.4, 0.1, 0.12, 0, 0.55, 4.8, 'stone', 0x8e8a80); }
  let y = 0.4;
  const tiers = [[5.0, 4.2], [4.0, 3.2], [3.1, 2.6]];
  tiers.forEach(([w, h], i) => {
    f.box(w, h, w, 0, y, 0, 'brick', C, 0, 1);
    for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const aw = w * 0.36, ah = h * 0.62;
      f.geo(archGeo(aw, ah, 0.06, false), 'std', 0x1a1612, Math.sin(ry) * (w / 2 + 0.01), y + 0.25, Math.cos(ry) * (w / 2 + 0.01), 0, ry, 0);
      f.geo(archFrameGeo(aw, ah, 0.18, 0.16), 'mossy', 0xb09a80, Math.sin(ry) * (w / 2 + 0.05), y + 0.25, Math.cos(ry) * (w / 2 + 0.05), 0, ry, 0);
      // Hán character panel above arch
      f.boxC(aw * 0.9, 0.45, 0.05, Math.sin(ry) * (w / 2 + 0.03), y + h - 0.45, Math.cos(ry) * (w / 2 + 0.03), 'mossy', 0xc0aa88, 0, ry, 0);
    }
    y += h;
    // eave with curled corners
    vnRoof(f, 0, y - 0.15, 0, w + 1.4, w + 1.4, 0.75, { mat: 'roof', color: 0x9a8a7a, ridgeColor: 0x7e6e5e, curl: 0.45, ridge: 0.0, sag: 0.4, thick: 0.15, ends: false });
    y += 0.35;
  });
  // top spire
  f.box(1.6, 1.0, 1.6, 0, y, 0, 'brick', C2); y += 1.0;
  f.geo(new THREE.ConeGeometry(1.3, 1.8, 4, 1), 'roof', 0x8a7a6a, 0, y + 0.9, 0, 0, Math.PI / 4, 0);
  f.cylB(0.05, 0.12, 1.0, 6, 0, y + 1.6, 0, 'mossy', 0x9a8a70);
  return { pos: V3(x, 0, z), top: y + 2.5, reserve: { x, z, r: 7 } };
}

// ---------------- BƯU ĐIỆN HÀ NỘI ----------------
function buuDien(b) {
  const f = b.frame(112, GROUND_Y, 34, 0); // faces west (-x) toward lake
  const C = 0xd8cfbc, FIN = 0xc8bea8;
  const L = 44, D = 22, H = 15;
  f.box(D, H, L, 0, 0, 0, 'plaster', C, 0, 1);
  // vertical fins & windows on west facade
  for (let k = 0; k < 22; k++) {
    const z = -L / 2 + 1 + k * (L - 2) / 21;
    f.box(0.5, H - 3.5, 0.35, -D / 2 - 0.25, 3.5, z, 'plaster', FIN);
    if (k < 21) for (let fl = 0; fl < 3; fl++) f.boxC(0.06, 2.4, 1.4, -D / 2 - 0.02, 5.2 + fl * 3.4, z + (L - 2) / 42, rand() < 0.5 ? 'winLit' : 'winDark', 0x777777);
  }
  f.box(1.0, 0.6, L + 1, -D / 2 - 0.3, H - 0.6, 0, 'plaster', 0xe6decc); // cornice
  // ground floor: arcade / glass
  f.box(0.3, 3.2, L, -D / 2 - 0.1, 0, 0, 'glass', 0x556066);
  for (let k = 0; k < 12; k++) f.box(0.7, 3.4, 0.7, -D / 2 - 0.6, 0, -L / 2 + 1 + k * (L - 2) / 11, 'plaster', 0xe2dac8);
  f.box(2.6, 0.5, L, -D / 2 - 1.2, 3.4, 0, 'plaster', 0xe6decc); // canopy
  f.geo(signGeo(0, 14, 1.1), 'sign', 0xffffff, -D / 2 - 2.52, 3.65, 0, 0, -Math.PI / 2, 0);
  // clock tower at north end
  const t = f.frame(-D / 2 + 3.5, 0, -L / 2 + 3.5, 0); const faces = [];
  t.box(7, H + 9, 7, 0, 0, 0, 'plaster', 0xe0d8c6, 0, 1);
  for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    t.geo(new THREE.CylinderGeometry(1.7, 1.7, 0.2, 32), 'plaster', 0xf8f6ee, Math.sin(ry) * 3.55, H + 5.5, Math.cos(ry) * 3.55, Math.PI / 2, ry, 0);
    t.geo(new THREE.TorusGeometry(1.7, 0.12, 6, 32), 'metal', 0x2a2a2a, Math.sin(ry) * 3.62, H + 5.5, Math.cos(ry) * 3.62, 0, ry, 0);
    // hour marks are baked; the dial and the moving hands are made by makeClock()
    const hf = t.frame(Math.sin(ry) * 3.72, H + 5.5, Math.cos(ry) * 3.72, ry); faces.push(hf.m.clone());
    for (let h = 0; h < 12; h++) { const a = h / 12 * Math.PI * 2; hf.boxC(0.08, 0.25, 0.03, Math.sin(a) * 1.45, Math.cos(a) * 1.45, 0, 'metal', 0x222222, 0, 0, -a); }
  }
  t.box(7.6, 0.6, 7.6, 0, H + 9, 0, 'plaster', 0xeee6d4);
  t.cylB(0.06, 0.06, 4, 6, 0, H + 9.6, 0, 'metal', 0x888888); // flag pole
  t.boxC(0.02, 1.0, 1.5, 0, H + 13.0, 0.75, 'flag', 0xffffff);
  return { faces, reserve: { x: 112, z: 34, hw: D / 2 + 3, hd: L / 2 + 1 } };
}

// live clock on the post-office tower: a dial that glows at night and hands driven by the real time
function makeClock(scene, faces) {
  const dialMat = new THREE.MeshStandardMaterial({ color: 0xf8f6ee, roughness: 0.75, emissive: 0xfff0c8, emissiveIntensity: 0 });
  const handMat = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.45, metalness: 0.4 });
  const secMat = new THREE.MeshStandardMaterial({ color: 0xb3261e, roughness: 0.5 });
  const hand = (w, len, tail, d) => { const g = new THREE.BoxGeometry(w, len + tail, d); g.translate(0, (len - tail) / 2, 0); return g; };
  const gH = hand(0.17, 0.92, 0.2, 0.04), gM = hand(0.11, 1.38, 0.24, 0.035), gS = hand(0.035, 1.42, 0.32, 0.02);
  const gHub = new THREE.CylinderGeometry(0.11, 0.11, 0.16, 16).rotateX(Math.PI / 2), gDial = new THREE.CircleGeometry(1.6, 48);
  const sets = faces.map(m => {
    const g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.copy(m);
    const mk = (geo, mat, z) => { const o = new THREE.Mesh(geo, mat); o.position.z = z; g.add(o); return o; };
    mk(gDial, dialMat, -0.055);
    const h = mk(gH, handMat, 0.04), mi = mk(gM, handMat, 0.08), sc = mk(gS, secMat, 0.11); mk(gHub, handMat, 0.06);
    scene.add(g); return { h, mi, sc };
  });
  return {
    update(d, night) {
      const sec = d.getSeconds(), min = d.getMinutes() + sec / 60, hr = (d.getHours() % 12) + min / 60;
      for (const o of sets) { // rotation about the dial normal; clockwise as seen from the street
        o.h.rotation.z = -hr / 12 * Math.PI * 2; o.mi.rotation.z = -min / 60 * Math.PI * 2; o.sc.rotation.z = -sec / 60 * Math.PI * 2;
      }
      dialMat.emissiveIntensity = night * 0.85;
    },
  };
}

// ---------------- NHÀ THỜ LỚN ----------------
function nhaTho(b) {
  const f = b.frame(-160, GROUND_Y, 32, Math.PI / 2); // front faces +x (east)
  const C = 0x76716a, D = 0x4e4a45;
  // nave
  f.box(16, 16, 40, 0, 0, -14, 'mossy', C, 0, 1);
  { const sh = new THREE.Shape([new THREE.Vector2(-8.6, 0), new THREE.Vector2(8.6, 0), new THREE.Vector2(0, 7)]); const g = new THREE.ExtrudeGeometry(sh, { depth: 40, bevelEnabled: false }); g.translate(0, 0, -20); f.geo(g, 'roof', 0x6a5a52, 0, 16, -14); }
  for (let k = 0; k < 7; k++) { f.box(1.4, 12, 1.0, -8.5, 0, -30 + k * 5.5, 'mossy', D); f.box(1.4, 12, 1.0, 8.5, 0, -30 + k * 5.5, 'mossy', D); for (const sx of [-1, 1]) f.geo(archGeo(1.6, 6.5, 0.2), 'std', 0x262830, sx * 8.05, 4, -27.2 + k * 5.5, 0, sx * Math.PI / 2, 0); }
  // façade block between towers
  f.box(10, 20, 4, 0, 0, 6, 'mossy', C, 0, 1);
  // gable with cross
  f.geo(new THREE.CylinderGeometry(0.01, 6, 4, 3, 1), 'mossy', C, 0, 21.2, 6, 0, 0, Math.PI / 2, 1, 1, 0.5);
  f.box(0.3, 2.4, 0.3, 0, 23, 6, 'stone', 0x3a3a3a); f.box(1.4, 0.3, 0.3, 0, 24.4, 6, 'stone', 0x3a3a3a);
  // rose window
  f.geo(new THREE.CylinderGeometry(2.0, 2.0, 0.3, 24), 'std', 0x20222a, 0, 13.5, 8.0, Math.PI / 2, 0, 0);
  f.geo(new THREE.TorusGeometry(2.1, 0.25, 6, 24), 'mossy', 0x8a857c, 0, 13.5, 8.1, 0, 0, 0);
  // three pointed portals
  for (const x of [-3, 0, 3]) { const w = x === 0 ? 2.2 : 1.6, h = x === 0 ? 5 : 4; f.geo(archGeo(w, h, 0.1), 'std', 0x1a1816, x, 0, 8.03); f.geo(archFrameGeo(w, h, 0.3, 0.3), 'mossy', 0x8a857c, x, 0, 8.1); }
  // twin square towers with flat crenellated tops
  for (const s of [-1, 1]) {
    const tx = s * 7.5;
    f.box(5.5, 31, 5.5, tx, 0, 6, 'mossy', C, 0, 1.2);
    for (let k = 0; k < 4; k++) { const y = 8 + k * 5.5; f.geo(archGeo(1.2, 3.2, 0.1), 'std', 0x1a1816, tx, y, 8.78); f.geo(archFrameGeo(1.2, 3.2, 0.2, 0.2), 'mossy', 0x8a857c, tx, y, 8.82); }
    // bell openings
    f.geo(archGeo(1.8, 4.0, 5.7), 'std', 0x141414, tx, 24, 6);
    f.box(6.2, 0.5, 6.2, tx, 31, 6, 'mossy', D);
    for (let k = 0; k < 4; k++) for (let m = 0; m < 4; m++) if (k === 0 || k === 3 || m === 0 || m === 3) f.box(0.7, 1.0, 0.7, tx - 2.6 + k * 1.73, 31.5, 6 - 2.6 + m * 1.73, 'mossy', D);
    // buttress
    f.box(1.2, 18, 1.2, tx + s * 2.9, 0, 8.4, 'mossy', D, 0, 1);
  }
  // forecourt
  f.box(26, 0.08, 18, 0, 0, 18, 'paver', 0xffffff, 0, 1);
  return { reserve: { x: -160 + 10, z: 32, hw: 22, hd: 16 } };
}

// ---------------- HÀM CÁ MẬP & Đông Kinh Nghĩa Thục square ----------------
function hamCaMap(b) {
  const f = b.frame(20, GROUND_Y, -200, 0); // faces south (+z)
  f.box(46, 0.06, 18, 0, 0, 12, 'paver', 0xffffff, 0, 1); // square
  // building: curved glass front (jaw)
  const shape = new THREE.Shape(); shape.moveTo(-20, -8); shape.lineTo(20, -8); shape.lineTo(20, 2);
  shape.quadraticCurveTo(0, 7, -20, 2); shape.lineTo(-20, -8);
  const g = new THREE.ExtrudeGeometry(shape, { depth: 14, bevelEnabled: false, curveSegments: 16 });
  g.rotateX(-Math.PI / 2);
  f.geo(g, 'glass', 0x6a8088, 0, 3.5, 0);
  // floor bands
  for (let k = 0; k < 4; k++) { const sg = new THREE.ExtrudeGeometry(shape, { depth: 0.35, bevelEnabled: false, curveSegments: 16 }); sg.rotateX(-Math.PI / 2); f.geo(sg, 'plaster', 0xe8e4dc, 0, 3.5 + k * 3.5, 0, 0, 0, 0, 1.01, 1, 1.01); }
  f.box(40, 3.5, 13, 0, 0, -1.5, 'plaster', 0xd8d2c6, 0, 1);
  f.box(39, 3.3, 0.1, 0, 0.1, 5.0, 'winLit', 0x998877);
  // rooftop billboard frame
  f.box(26, 4.5, 0.4, 0, 17.6, -2.2, 'metal', 0x444444); f.geo(signGeo(1, 25.6, 4.2), 'sign', 0xffffff, 0, 19.85, -1.98);
  for (const x of [-11, 0, 11]) f.box(0.3, 4.5, 0.3, x, 17.5, -2.6, 'metal', 0x555555);
  return { reserve: { x: 20, z: -198, hw: 24, hd: 12 } };
}

// ---------------- TRÀNG TIỀN PLAZA ----------------
function trangTien(b) {
  const th = 1.33; const fr = roadFrame(th, ROAD.w / 2 + 4.5);
  const c = fr.p.clone().addScaledVector(fr.n, 16);
  const ry = -Math.atan2(fr.n.y, fr.n.x) - Math.PI / 2; // local +z toward ring
  const f = b.frame(c.x, GROUND_Y, c.y, ry);
  const W = 0xf2eee6;
  f.box(34, 14, 26, 0, 0, 0, 'plaster', W, 0, 1);
  // rounded corner rotunda
  f.cylB(7, 7, 16, 24, 0, 0, 13, 'plaster', W);
  f.geo(new THREE.SphereGeometry(7.2, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), 'plaster', 0xe0dcd2, 0, 16, 13, 0, 0, 0, 1, 0.45, 1);
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; if (Math.sin(a) < -0.3) continue; f.cylB(0.35, 0.4, 9, 10, Math.cos(a) * 7.2, 3.5, 13 + Math.sin(a) * 7.2, 'plaster', 0xfaf8f2); }
  for (let fl = 0; fl < 3; fl++) for (let k = 0; k < 9; k++) { const x = -15 + k * 3.7; f.boxC(1.8, 2.6, 0.08, x, 4.6 + fl * 3.5, 13.02, fl === 0 ? 'glass' : (rand() < 0.5 ? 'winLit' : 'winDark'), 0x889090); }
  for (let k = 0; k < 10; k++) f.box(0.7, 14, 0.5, -16.8 + k * 3.72, 0, 13.1, 'plaster', 0xfaf8f2);
  f.box(35, 0.8, 27, 0, 14, 0, 'plaster', 0xe4e0d6);
  f.box(32, 3.2, 0.15, 0, 0, 13.2, 'glass', 0x445055);
  return { reserve: { x: c.x, z: c.y, r: 22 } };
}

// ---------------- ĐỀN BÀ KIỆU (gate across the road from Tháp Bút) ----------------
function baKieu(b) {
  const z = -108; // across Đinh Tiên Hoàng
  const fr = roadFrame(Math.atan2(z - ROAD.cz, 80 - ROAD.cx), ROAD.w / 2 + 4.6);
  const ry = -Math.atan2(fr.n.y, fr.n.x) - Math.PI / 2;
  const c = fr.p.clone().addScaledVector(fr.n, 1.0);
  const f = b.frame(c.x, GROUND_Y, c.y, ry);
  const Y = 0xe2b860;
  for (const s of [-1, 1]) { f.box(0.9, 5.5, 0.9, s * 3.2, 0, 0, 'plaster', Y); f.cylB(0.25, 0.4, 0.6, 8, s * 3.2, 5.5, 0, 'plaster', 0xd4a850); f.box(2.2, 3.0, 0.5, s * 4.8, 0, 0, 'plaster', Y); vnRoof(f, s * 4.8, 3.0, 0, 2.6, 1.2, 0.5, { curl: 0.3, ridge: 0.8, ends: false }); }
  f.box(5.6, 3.6, 0.6, 0, 0, 0, 'plaster', Y);
  f.geo(archGeo(2.2, 3.0, 0.7, false), 'std', 0x2a1810, 0, 0, 0);
  vnRoof(f, 0, 3.6, 0, 6.6, 2.0, 0.9, { curl: 0.45, ridge: 2.4 });
  // temple behind
  f.box(10, 4, 8, 0, 0, -7, 'plaster', Y, 0, 1);
  vnRoof(f, 0, 4.1, -7, 12, 10, 2.2, { curl: 0.7, ridge: 3.0 });
  return { reserve: { x: c.x + fr.n.x * 5, z: c.y + fr.n.y * 5, r: 8 } };
}

export function buildLandmarks(scene, M) {
  srand(42);
  const st = new Store(); const b = new B(st);
  // Hán characters plaque on Tháp Bút: 寫青天
  const hanTex = canvasTex(128, 340, (c, w, h) => { c.fillStyle = '#8e8a7a'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a2a24'; c.textAlign = 'center'; c.font = 'bold 92px "Noto Serif CJK SC", serif'; ['寫', '青', '天'].forEach((ch, i) => c.fillText(ch, w / 2, 100 + i * 105)); }, { repeat: false });
  M.sign2 = new THREE.MeshStandardMaterial({ map: hanTex, roughness: 0.9, vertexColors: true });
  // red flag with yellow star
  const flagTex = canvasTex(256, 170, (c, w, h) => { c.fillStyle = '#da251d'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffde00'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 22 : 56, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } c.fill(); }, { repeat: false });
  M.flag = new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.9, vertexColors: true });

  // islet of Tháp Rùa
  const ruaPoly = ovalPoly(-8, 18, 9.5, 7.2, 40, 0.08, 0.4);
  island(st, b, ruaPoly, 0.6);
  const rua = thapRua(b, st);
  const ns = ngocSon(b, st, M);
  const tt = thuyTa(b, st);
  const hp = hoaPhong(b);
  const bd = buuDien(b); const clock = makeClock(scene, bd.faces);
  const nt = nhaTho(b);
  const hcm = hamCaMap(b);
  const trt = trangTien(b);
  const bk = baKieu(b);
  const g = st.build(M, { name: 'landmarks' });
  scene.add(g);

  // night accent lights: uplights on Tháp Rùa, Tháp Bút, Hòa Phong, bridge
  const spots = [];
  const addSpot = (from, to, color, I, angle = 0.5, dist = 40) => {
    const s = new THREE.SpotLight(color, 0, dist, angle, 0.6, 1.2); s.visible = false; s.position.copy(from); s.target.position.copy(to); scene.add(s, s.target); spots.push({ s, I }); return s;
  };
  addSpot(V3(-8 + 9, 0.8, 18 + 7), V3(-8, 6, 18), 0xffcf80, 260, 0.45);
  addSpot(V3(-8 - 9, 0.8, 18 - 6), V3(-8, 6, 18), 0xffcf80, 200, 0.45);
  addSpot(ns.thapBut.clone().add(V3(-6, 1, 3)), ns.thapBut.clone().add(V3(0, 7, 0)), 0xffe0b0, 180, 0.4);
  addSpot(V3(hp.pos.x - 7, 1, hp.pos.z + 5), V3(hp.pos.x, 7, hp.pos.z), 0xffd090, 220, 0.5);
  const bm = ns.pts[30];
  addSpot(V3(bm.x - 8, 1, bm.z + 10), V3(bm.x, 2, bm.z), 0xff5040, 160, 0.6);
  addSpot(V3(ns.ic.x + 2, 9, ns.ic.y + 12), V3(ns.ic.x, 3, ns.ic.y), 0xffc070, 120, 0.7);

  const trees = [...ns.trees,
    { type: 'willow', x: -8 + 7, y: 0.6, z: 18 + 4, ry: -0.6, s: 0.8 },
    { type: 'loc', x: -8 - 6, y: 0.6, z: 18 - 3, ry: 2.5, s: 0.8 },
  ];
  return {
    rua, ns, tt, hp, trees, clock,
    reserve: [tt.reserve, hp.reserve, bd.reserve, nt.reserve, hcm.reserve, trt.reserve, bk.reserve],
    setNight(n) { for (const { s, I } of spots) { s.intensity = n * I; s.visible = n > 0.05; } },
  };
}
