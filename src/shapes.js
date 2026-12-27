// reusable procedural shapes: Vietnamese curved roofs, arches, balusters, rails
import * as THREE from 'three';
import { B } from './util.js?v=48e1af29';

// Curved hip roof (mái đao cong). Footprint W x D (incl. overhang), height H.
// sag: concavity, curl: corner lift (m), thick: slab thickness
export function vnRoofGeo(W, D, H, { sag = 0.35, curl = 0.6, thick = 0.18, ridge = null, nx = 28, nz = 16, uvTile = 1 } = {}) {
  const hw = W / 2, hd = D / 2;
  const rl = ridge !== null ? ridge : Math.max(0, hw - hd); // half ridge length
  const pos = [], uv = [], idx = [];
  const Y = (x, z) => {
    const ax = Math.abs(x), az = Math.abs(z);
    // distance-to-eave fraction (0 at ridge,1 at eave)
    const ux = rl < hw ? Math.max(0, ax - rl) / (hw - rl) : 0;
    const uz = az / hd;
    const u = Math.min(1, Math.max(ux, uz));
    let y = H * (1 - u) ; // straight
    y -= H * sag * Math.sin(Math.PI * u) * 0.5; // concave
    // corner curl: near both eaves
    const cx = Math.max(0, (ax - (hw - hd * 0.9)) / (hd * 0.9)), cz = uz;
    const k = Math.pow(Math.min(1, cx), 2.2) * Math.pow(cz, 2.2);
    y += curl * k;
    return y;
  };
  const surf = (off, flip) => {
    const base = pos.length / 3;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = -hw + W * i / nx, z = -hd + D * j / nz;
      pos.push(x, Y(x, z) + off, z); uv.push(x / uvTile, z / uvTile + (Y(x, z)) / uvTile);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = base + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      if (!flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
  };
  surf(0, false); surf(-thick, true);
  // edge band
  const n = nx + 1;
  const edge = (ids) => {
    const top = 0, bot = (nx + 1) * (nz + 1);
    for (let k = 0; k < ids.length - 1; k++) { const a = ids[k], b = ids[k + 1]; idx.push(a, b, a + bot, b, b + bot, a + bot); }
  };
  const ring = [];
  for (let i = 0; i <= nx; i++) ring.push(i);
  for (let j = 1; j <= nz; j++) ring.push(j * n + nx);
  for (let i = nx - 1; i >= 0; i--) ring.push(nz * n + i);
  for (let j = nz - 1; j >= 0; j--) ring.push(j * n);
  edge(ring);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  g.userData.Y = Y;
  return g;
}

// roof with ridge beam and curled dragon-ish ends; returns top y of ridge
export function vnRoof(b, x, y, z, W, D, H, opt = {}) {
  const { mat = 'roof', color = 0xb89484, ridgeColor = 0xa08a70, ry = 0, curl = 0.6, sag = 0.35, ends = true } = opt;
  const f = b.frame(x, y, z, ry);
  const g = vnRoofGeo(W, D, H, { ...opt, curl, sag });
  f.geo(g, mat, color);
  const hd = D / 2, hw = W / 2; const rl = opt.ridge !== undefined && opt.ridge !== null ? opt.ridge : Math.max(0, hw - hd);
  // ridge
  if (rl > 0.05) {
    f.box(rl * 2 + 0.3, 0.28, 0.28, 0, H - 0.08, 0, 'stone', ridgeColor);
    if (ends) for (const s of [-1, 1]) {
      // curled ridge end (đầu kìm)
      f.torus(0.2, 0.07, s * (rl + 0.12), H + 0.2, 0, 'stone', ridgeColor, 0, 0, s > 0 ? -0.6 : Math.PI * 0.6 - 0.6 + Math.PI * 0.4, 6, 10, Math.PI * 1.1);
    }
  }
  // hip ridges toward corners, ending in upturned đao
  const Y = g.userData.Y;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const pts = [];
    for (let k = 0; k <= 6; k++) {
      const t = k / 6; const xx = sx * (rl + (hw - rl) * t), zz = sz * hd * t;
      pts.push([xx, Y(xx, zz) + 0.12, zz]);
    }
    for (let k = 0; k < pts.length - 1; k++) f.rod(pts[k], pts[k + 1], 0.065, 'stone', ridgeColor, 5);
    const e = pts[pts.length - 1];
    f.rod(e, [e[0] + sx * 0.18, e[1] + 0.32, e[2] + sz * 0.18], 0.05, 'stone', ridgeColor, 5);
  }
  return y + H;
}

// pointed (gothic) arch outline shape, width w, height h (spring at h - w*0.7)
export function pointedArchShape(w, h, pointed = true) {
  const s = new THREE.Shape(); const r = w / 2;
  const spring = h - (pointed ? w * 0.75 : r);
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, spring);
  if (pointed) {
    // two arcs meeting at apex
    s.quadraticCurveTo(r, spring + w * 0.55, 0, h);
    s.quadraticCurveTo(-r, spring + w * 0.55, -r, spring);
  } else s.absarc(0, spring, r, 0, Math.PI, false);
  s.lineTo(-r, 0);
  return s;
}
export function archGeo(w, h, depth, pointed = true) {
  const g = new THREE.ExtrudeGeometry(pointedArchShape(w, h, pointed), { depth, bevelEnabled: false, curveSegments: 8 });
  g.translate(0, 0, -depth / 2);
  return g;
}
// arch frame (ring) = outer arch minus inner arch
export function archFrameGeo(w, h, t, depth, pointed = true) {
  const s = pointedArchShape(w + 2 * t, h + t, pointed);
  const inner = pointedArchShape(w, h, pointed);
  s.holes.push(new THREE.Path(inner.getPoints(16).reverse()));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 8 });
  g.translate(0, 0, -depth / 2);
  return g;
}

// railing along a list of points [x,y,z]: posts + top rail + balusters
export function railing(b, pts, { h = 1.0, post = 0.12, mat = 'paint', color = 0xa01818, step = 1.5, bal = 0.15, bstep = 0.18, rail = 0.08 } = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], c = pts[i + 1];
    const dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2]; const L = Math.hypot(dx, dz);
    b.rod([a[0], a[1] + h, a[2]], [c[0], c[1] + h, c[2]], rail, mat, color, 6);
    b.rod([a[0], a[1] + 0.12, a[2]], [c[0], c[1] + 0.12, c[2]], rail * 0.7, mat, color, 6);
    const nb = Math.max(1, Math.floor(L / bstep));
    for (let k = 1; k < nb; k++) { const t = k / nb; const x = a[0] + dx * t, y = a[1] + dy * t, z = a[2] + dz * t; b.rod([x, y + 0.12, z], [x, y + h, z], bal * 0.25, mat, color, 4); }
  }
  for (const p of pts) b.box(post, h + 0.12, post, p[0], p[1], p[2], mat, color);
}

// simple polyline sampler
export function bez2(p0, p1, p2, t) { const u = 1 - t; return new THREE.Vector3().addScaledVector(p0, u * u).addScaledVector(p1, 2 * u * t).addScaledVector(p2, t * t); }
