import * as THREE from 'three';
import { B, Store, rr, rand, srand } from './util.js?v=9fa16408';
import { BOARD, WATER_Y, GROUND_Y, lakeR, lakePts, ROAD, roadR, roadPt, roadFrame, RADIALS, SW_OUT, SW_IN, sampleClosed } from './layout.js?v=9fa16408';

// strip mesh between two point lists (same length), y values, uv along length
function stripGeo(A, Bp, yA, yB, closed = true, uvMode = 'world') {
  const n = A.length, pos = [], uv = [], idx = [];
  for (let i = 0; i < n; i++) {
    pos.push(A[i].x, yA, A[i].y, Bp[i].x, yB, Bp[i].y);
    uv.push(A[i].x, -A[i].y, Bp[i].x, -Bp[i].y);
  }
  if (uvMode === 'wall') { // u = length along, v = height
    let s = 0; uv.length = 0;
    for (let i = 0; i < n; i++) { if (i) s += A[i].distanceTo(A[i - 1]); uv.push(s, yA, s, yB); }
  }
  const m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) { const j = (i + 1) % n; idx.push(i * 2, j * 2, i * 2 + 1, i * 2 + 1, j * 2, j * 2 + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function fixNormalsUp(g) { // make sure faces point up (flip winding if needed)
  g.computeVertexNormals();
  const n = g.attributes.normal; let s = 0; for (let i = 0; i < n.count; i++) s += n.getY(i);
  if (s < 0) { const idx = g.index.array; for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } g.computeVertexNormals(); }
  return g;
}
function wallFix(g, outward) { // flip wall so normals face 'outward' fn(x,z)->vector
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal; const ox = outward(p.getX(0), p.getZ(0));
  if (n.getX(0) * ox.x + n.getZ(0) * ox.y < 0) { const idx = g.index.array; for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } g.computeVertexNormals(); }
  return g;
}
// extruded slab from 2D polygon (Vector2 in x,z), top at yTop, thickness
function slab(poly, holes, yTop, thick) {
  const sh = new THREE.Shape(poly.map(p => new THREE.Vector2(p.x, -p.y)));
  for (const h of holes || []) sh.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p.x, -p.y))));
  const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2); g.translate(0, yTop - thick, 0);
  // uvs: top in world coords (shape coords), sides along
  return g;
}

export function offsetLake(d, n = 360) { return sampleClosed(th => lakeR(th) + d, n); }

// board perimeter helpers
function boardParam(p) { // perimeter parameter of a point on boundary, clockwise from (x0,z0)
  const { x0, x1, z0, z1 } = BOARD; const W = x1 - x0, H = z1 - z0; const e = 0.01;
  if (Math.abs(p.y - z0) < e) return p.x - x0;
  if (Math.abs(p.x - x1) < e) return W + (p.y - z0);
  if (Math.abs(p.y - z1) < e) return W + H + (x1 - p.x);
  return 2 * W + H + (z1 - p.y);
}
function rayToBoard(p, d) {
  const { x0, x1, z0, z1 } = BOARD; let t = 1e9;
  if (d.x > 1e-6) t = Math.min(t, (x1 - p.x) / d.x); if (d.x < -1e-6) t = Math.min(t, (x0 - p.x) / d.x);
  if (d.y > 1e-6) t = Math.min(t, (z1 - p.y) / d.y); if (d.y < -1e-6) t = Math.min(t, (z0 - p.y) / d.y);
  return p.clone().addScaledVector(d, t);
}

export function radialGeom(r) {
  const f = roadFrame(r.th, ROAD.w / 2);
  const dir = f.n.clone(); const perp = new THREE.Vector2(-dir.y, dir.x);
  return { f, dir, perp };
}

export function buildGround(scene, M) {
  srand(11);
  const st = new Store(); const b = new B(st);
  const hw = ROAD.w / 2;
  const { x0, x1, z0, z1 } = BOARD;

  // base asphalt over whole board (roads)
  const boardRect = [new THREE.Vector2(x0, z0), new THREE.Vector2(x1, z0), new THREE.Vector2(x1, z1), new THREE.Vector2(x0, z1)];
  st.push('asphalt', finalize(slab(boardRect, [offsetLake(0)], 0, 2.2)));

  // ---- city blocks (sectors between radial streets) ----
  const rad = RADIALS.map(r => ({ ...r, ...radialGeom(r) })).sort((a, b) => a.th - b.th);
  const N = rad.length;
  const blocks = [];
  for (let i = 0; i < N; i++) {
    const A = rad[i], Bq = rad[(i + 1) % N];
    // start: left side of A (toward increasing angle)
    const sA = A.f.p.clone().addScaledVector(A.perp, A.w / 2 * Math.sign(A.perp.dot(roadFrame(A.th + 0.01, hw).p.clone().sub(A.f.p))));
    const sB = Bq.f.p.clone().addScaledVector(Bq.perp, -Bq.w / 2 * Math.sign(Bq.perp.dot(roadFrame(Bq.th + 0.01, hw).p.clone().sub(Bq.f.p))));
    let thA = Math.atan2(sA.y - ROAD.cz, sA.x - ROAD.cx), thB = Math.atan2(sB.y - ROAD.cz, sB.x - ROAD.cx);
    if (thB < thA) thB += Math.PI * 2;
    const poly = [];
    const steps = Math.max(4, Math.ceil((thB - thA) / 0.01));
    for (let k = 0; k <= steps; k++) poly.push(roadPt(thA + (thB - thA) * k / steps, hw));
    const eB = rayToBoard(sB, Bq.dir); const eA = rayToBoard(sA, A.dir);
    poly.push(eB);
    // walk board boundary from eB back (counter direction) to eA
    const per = 2 * ((x1 - x0) + (z1 - z0));
    let pB = boardParam(eB), pA = boardParam(eA);
    const corners = [[x0, z0, 0], [x1, z0, x1 - x0], [x1, z1, (x1 - x0) + (z1 - z0)], [x0, z1, 2 * (x1 - x0) + (z1 - z0)]];
    // polygon goes ring (ccw in angle = clockwise on screen?) -> boundary from eB to eA increasing param
    // walk board boundary backwards (decreasing param) from eB to eA
    let lo = pA; if (lo > pB) lo -= per;
    const cs = [...corners.map(c => [c[0], c[1], c[2] - per]), ...corners].filter(c => c[2] < pB && c[2] > lo).sort((a, b) => b[2] - a[2]);
    for (const c of cs) poly.push(new THREE.Vector2(c[0], c[1]));
    poly.push(eA);
    blocks.push(poly);
  }
  for (const poly of blocks) {
    const g = slab(poly, [], GROUND_Y, 0.6);
    st.push('tile', prepRaw(g));
  }
  // kerb stones along outer ring edge (granite strip)
  // ---- inner park slab with lake hole ----
  const ringIn = []; for (let i = 0; i < 400; i++) ringIn.push(roadPt(i / 400 * Math.PI * 2, -hw));
  const lakeEdge = offsetLake(0);
  st.push('paver', prepRaw(slab(ringIn, [lakeEdge], GROUND_Y, 0.4)));
  // granite kerb top strips on both road edges
  const ringOut = []; for (let i = 0; i < 400; i++) ringOut.push(roadPt(i / 400 * Math.PI * 2, hw));
  const kIn = ringIn.map((p, i) => roadPt(i / 400 * Math.PI * 2, -hw - 0.3));
  st.push('stone', prepRaw(fixNormalsUp(stripGeo(ringIn, kIn, GROUND_Y + 0.005, GROUND_Y + 0.005))));

  // lake retaining wall & coping
  const lakeIn = offsetLake(0); const lakeCope = offsetLake(0.6);
  const wall = wallFix(stripGeo(lakeIn, lakeIn, -1.6, GROUND_Y + 0.12, true, 'wall'), (x, z) => new THREE.Vector2(-x, -z));
  st.push('mossy', prepRaw(wall));
  st.push('stone', prepRaw(fixNormalsUp(stripGeo(offsetLake(-0.15), lakeCope, GROUND_Y + 0.12, GROUND_Y + 0.12))));
  st.push('stone', prepRaw(wallFix(stripGeo(lakeCope, lakeCope, GROUND_Y, GROUND_Y + 0.12, true, 'wall'), (x, z) => new THREE.Vector2(x, z))));
  // lake bed
  st.push('rough', finalize(slab(lakeEdge, [], -1.6, 0.1), 0x2c3326));

  // ---- lawns in park ----
  const lawnSegs = [];
  const gaps = [-1.74, -1.2, -2.1, -2.75, 3.1, 2.35, 1.58, 1.12, 0.78, -0.55, -0.15, 0.75, 1.9, -2.45, 2.75, -0.95];
  const excl = [[-1.2, -1.0], [0.36, 0.5], [-2.15, -1.92], [-1.8, -1.62]]; // Tháp Bút/Đền, Hòa Phong, Thủy Tạ, north square
  const pathW = 0.045;
  let ths = []; for (let k = 0; k < 720; k++) ths.push(-Math.PI + k / 720 * Math.PI * 2);
  const isGap = th => gaps.some(g => Math.abs(Math.atan2(Math.sin(th - g), Math.cos(th - g))) < pathW) || excl.some(e => th > e[0] && th < e[1]);
  let cur = [];
  for (const th of ths) { if (isGap(th)) { if (cur.length > 2) lawnSegs.push(cur); cur = []; } else cur.push(th); }
  if (cur.length > 2) lawnSegs.push(cur);
  const lawnPolys = [];
  for (const seg of lawnSegs) {
    const inner = seg.map(th => { const r = lakeR(th) + 4.5; return new THREE.Vector2(r * Math.cos(th), r * Math.sin(th)); });
    const outer = seg.map(th => { // point on road inner ring along the same direction from lake centre
      const d = new THREE.Vector2(Math.cos(th), Math.sin(th));
      // march
      let t = lakeR(th) + 5; for (; t < 400; t += 0.25) { const x = d.x * t, z = d.y * t; const tt = Math.atan2(z - ROAD.cz, x - ROAD.cx); if (Math.hypot(x - ROAD.cx, z - ROAD.cz) > roadR(tt, -hw - SW_IN)) break; }
      return d.multiplyScalar(t);
    });
    // skip if too thin
    const poly = [...inner, ...outer.reverse()];
    if (inner[0].distanceTo(outer[outer.length - 1]) < 2) continue;
    lawnPolys.push(poly);
    st.push('grass', prepRaw(slab(poly, [], GROUND_Y + 0.12, 0.2)));
    // stone kerb ring around lawn
    const pl = [...poly, poly[0]];
    for (let i = 0; i < pl.length - 1; i++) {
      const p = pl[i], q = pl[i + 1]; const L = p.distanceTo(q); if (L < 0.01) continue;
      b.boxC(L + 0.02, 0.2, 0.12, (p.x + q.x) / 2, GROUND_Y + 0.08, (p.y + q.y) / 2, 'stone', 0xc8c4bc, 0, -Math.atan2(q.y - p.y, q.x - p.x), 0, 1);
    }
  }

  // ---- road markings ----
  for (let i = 0; i < 400; i += 1) {
    if (i % 3 === 0) continue;
    const t0 = i / 400 * Math.PI * 2, t1 = (i + 0.55) / 400 * Math.PI * 2;
    const p = roadPt(t0, 0), q = roadPt(t1, 0); const L = p.distanceTo(q);
    b.boxC(L, 0.02, 0.15, (p.x + q.x) / 2, 0.01, (p.y + q.y) / 2, 'line', 0xe8e8e0, 0, -Math.atan2(q.y - p.y, q.x - p.x), 0);
  }
  // zebra crossings at radial mouths
  for (const r of rad) {
    for (let k = -Math.floor(r.w / 1.2); k <= Math.floor(r.w / 1.2); k++) {
      // crossing across radial street just outside ring
      const c = r.f.p.clone().addScaledVector(r.dir, 2.5).addScaledVector(r.perp, k * 0.55);
      if (Math.abs(k * 0.55) > r.w / 2 - 0.4) continue;
      b.boxC(3, 0.02, 0.32, c.x, 0.01, c.y, 'line', 0xeeeeea, 0, -Math.atan2(r.dir.y, r.dir.x), 0);
    }
    // crossing across the ring road at radial
    const fr = roadFrame(r.th, 0);
    for (let k = -4; k <= 4; k++) {
      const c = fr.p.clone().addScaledVector(fr.t, k * 0.6);
      b.boxC(0.34, 0.02, ROAD.w - 1, c.x, 0.012, c.y, 'line', 0xeeeeea, 0, -Math.atan2(fr.t.y, fr.t.x), 0);
    }
    // centre dashes on radial
    for (let s = 8; s < 300; s += 6) {
      const c = r.f.p.clone().addScaledVector(r.dir, s);
      if (c.x < BOARD.x0 + 1 || c.x > BOARD.x1 - 1 || c.y < BOARD.z0 + 1 || c.y > BOARD.z1 - 1) break;
      b.boxC(3, 0.02, 0.14, c.x, 0.01, c.y, 'line', 0xe8e4c8, 0, -Math.atan2(r.dir.y, r.dir.x), 0);
    }
  }

  // ---- plinth (diorama board) ----
  const frameW = 6;
  b.box(x1 - x0 + frameW * 2, 10, z1 - z0 + frameW * 2, (x0 + x1) / 2, -12.0, (z0 + z1) / 2, 'wood', 0x5a3420, 0, 3);
  // table legs
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(5, 6, 5, sx * (x1 - 10), -23.5 + 6, sz * (z1 - 10), 'wood', 0x3a2214);
  // brass edge trim
  for (const [w, d, x, z] of [[x1 - x0 + frameW * 2 + 0.6, 0.6, 0, z0 - frameW], [x1 - x0 + frameW * 2 + 0.6, 0.6, 0, z1 + frameW], [0.6, z1 - z0 + frameW * 2, x0 - frameW, 0], [0.6, z1 - z0 + frameW * 2, x1 + frameW, 0]])
    b.box(w, 0.6, d, x, -2.4, z, 'metal', 0xb08a3c);
  // board top margin (dark felt) between frame and city
  for (const [w, d, x, z] of [[x1 - x0 + frameW * 2, frameW, 0, z0 - frameW / 2], [x1 - x0 + frameW * 2, frameW, 0, z1 + frameW / 2], [frameW, z1 - z0, x0 - frameW / 2, 0], [frameW, z1 - z0, x1 + frameW / 2, 0]])
    b.box(w, 0.25, d, x, -2.0, z, 'wood', 0x4a2a18, 0, 3);

  const g = st.build(M, { name: 'ground' });
  scene.add(g);
  return { blocks, rad, lawnPolys };
}

// make raw geometry acceptable for Store (non-indexed + color attr + uv in metres)
function prepRaw(g) { g.userData.raw = true; return finalize(g); }
const _c = new THREE.Color();
function finalize(g, color = 0xffffff) {
  let h = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(h.attributes)) if (!['position', 'normal', 'uv'].includes(k)) h.deleteAttribute(k);
  if (!h.attributes.normal) h.computeVertexNormals();
  const n = h.attributes.position.count; const c = new Float32Array(n * 3); _c.set(color);
  for (let i = 0; i < n; i++) { c[i * 3] = _c.r; c[i * 3 + 1] = _c.g; c[i * 3 + 2] = _c.b; }
  h.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return h;
}
export { finalize, stripGeo, slab, fixNormalsUp, wallFix };
