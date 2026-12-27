import * as THREE from 'three';
import { Store, B, rr, rand, srand, pick, vnoise } from './util.js?v=27ca3b94';

const _c = new THREE.Color();
function blobGeo(r, sx = 1, sy = 1, sz = 1, seed = 0, detail = 2) {
  const g = new THREE.IcosahedronGeometry(r, detail);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 0.75 + 0.5 * vnoise(x * 1.3 + seed, y * 1.3 + z * 0.7 + seed * 2);
    p.setXYZ(i, x * n * sx, y * n * sy, z * n * sz);
  }
  g.computeVertexNormals();
  return g;
}
// leaf cards scattered on ellipsoid surface
function leafCards(b, cx, cy, cz, rx, ry, rz, n, size, color, mat = 'leafCard') {
  for (let i = 0; i < n; i++) {
    const u = rand() * Math.PI * 2, v = Math.acos(rr(-0.6, 1));
    const nx = Math.sin(v) * Math.cos(u), ny = Math.cos(v), nz = Math.sin(v) * Math.sin(u);
    const k = rr(0.85, 1.08);
    _c.set(color).offsetHSL(rr(-0.02, 0.02), rr(-0.08, 0.05), rr(-0.07, 0.06));
    b.geo(new THREE.PlaneGeometry(size, size), mat, _c.getHex(), cx + nx * rx * k, cy + ny * ry * k, cz + nz * rz * k, rr(-1.2, 1.2), u, rr(0, 3));
  }
}

// ---- tree templates (local origin at trunk base) ----
export function streetTree(b, { h = 12, crown = 4.5, lean = 0, color = 0x6a9438, white = true, seed = 1 } = {}) {
  const trunkH = h * 0.5;
  const mid = [Math.sin(lean) * trunkH * 0.45 + rr(-0.2, 0.2), trunkH * 0.5, rr(-0.2, 0.2)];
  const top = [Math.sin(lean) * trunkH, trunkH, rr(-0.3, 0.3)];
  const tr = 0.26 * h / 12 + 0.07;
  b.rod([0, 0, 0], mid, tr, 'bark', 0xffffff, 9); b.rod(mid, top, tr * 0.85, 'bark', 0xffffff, 9);
  b.sphere(tr * 0.95, mid[0], mid[1], mid[2], 'bark', 0xffffff, 8, 6);
  b.cylB(tr * 1.6, tr * 1.25, 0.3, 9, 0, 0, 0, 'bark', 0xffffff); // root flare
  if (white) b.cylB(tr * 1.12, tr * 1.18, 1.1, 10, 0, 0.12, 0, 'plaster', 0xf4f2ec); // vôi quét gốc
  const cy = trunkH + crown * 0.55;
  const nb = 4;
  for (let i = 0; i < nb; i++) {
    const a = (i / nb) * Math.PI * 2 + seed + rr(-0.3, 0.3);
    const e = [top[0] + Math.cos(a) * crown * 0.55, cy + rr(-0.3, 0.6), top[2] + Math.sin(a) * crown * 0.55];
    b.rod(top, e, tr * 0.5, 'bark', 0xffffff, 6);
    b.rod(e, [e[0] + Math.cos(a + 0.8) * crown * 0.35, e[1] + 1.0, e[2] + Math.sin(a + 0.8) * crown * 0.35], tr * 0.25, 'bark', 0xffffff, 4);
  }
  // canopy: cluster of small bumpy blobs within an ellipsoid crown
  const nc = 13;
  for (let i = 0; i < nc; i++) {
    const u = rand() * Math.PI * 2, v = Math.acos(rr(-0.5, 1)), d = i === 0 ? 0 : rr(0.45, 0.85);
    const x = top[0] + Math.sin(v) * Math.cos(u) * crown * d, z = top[2] + Math.sin(v) * Math.sin(u) * crown * d, y = cy + Math.cos(v) * crown * 0.55 * d;
    const r = crown * rr(0.32, 0.45) * (i === 0 ? 1.5 : 1);
    _c.set(color).offsetHSL(rr(-0.015, 0.015), rr(-0.05, 0.05), rr(-0.07, 0.03));
    b.geo(blobGeo(r, 1, 0.8, 1, seed * 7 + i, 1), 'leaf', _c.getHex(), x, y, z);
    leafCards(b, x, y, z, r * 1.02, r * 0.84, r * 1.02, 16, 1.0, color);
  }
}

export function banyan(b, { h = 14, crown = 8, color = 0x557d32, seed = 3 } = {}) {
  // massive trunk with buttresses and aerial roots (cây si / đa)
  b.cylB(1.0, 1.6, h * 0.35, 9, 0, 0, 0, 'bark', 0xe0d8d0);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + seed; b.rod([Math.cos(a) * 1.9, 0, Math.sin(a) * 1.9], [Math.cos(a) * 0.6, h * 0.3, Math.sin(a) * 0.6], 0.35, 'bark', 0xd8d0c8, 6); }
  const top = h * 0.35;
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + seed * 0.7; const L = crown * rr(0.4, 0.6);
    const end = [Math.cos(a) * L, top + h * rr(0.22, 0.32), Math.sin(a) * L];
    b.rod([0, top - 0.5, 0], end, 0.38, 'bark', 0xd8d4cc, 6);
    b.rod(end, [end[0] * 1.4, end[1] + 2, end[2] * 1.4], 0.2, 'bark', 0xd8d4cc, 5);
    // hanging aerial roots
    for (let k = 0; k < 4; k++) { const t = rr(0.4, 1); const x = end[0] * t, z = end[2] * t, y = top + (end[1] - top) * t; b.rod([x, y, z], [x + rr(-0.2, 0.2), y - rr(2, y - 0.3), z + rr(-0.2, 0.2)], 0.05, 'bark', 0xbab0a4, 4); }
  }
  for (let i = 0; i < 22; i++) {
    const a = rand() * Math.PI * 2, d = i === 0 ? 0 : crown * Math.sqrt(rand()) * 0.85;
    const x = Math.cos(a) * d, z = Math.sin(a) * d, y = top + h * 0.34 + (1 - d / crown) * 2.5 + rr(-0.8, 0.8);
    const r = crown * rr(0.24, 0.34);
    _c.set(color).offsetHSL(rr(-0.015, 0.015), rr(-0.05, 0.05), rr(-0.07, 0.03));
    b.geo(blobGeo(r, 1, 0.75, 1, seed * 3 + i, 1), 'leaf', _c.getHex(), x, y, z);
    leafCards(b, x, y, z, r * 1.02, r * 0.78, r * 1.02, 14, 1.2, color);
  }
}

export function willow(b, { h = 8, lean = 0.35, color = 0x9cbc4a, seed = 5 } = {}) {
  // liễu rủ: leaning trunk toward water (+x local), drooping strands
  const top = [Math.sin(lean) * h * 0.6, h * 0.62, 0];
  b.rod([0, 0, 0], top, 0.22, 'bark', 0xd0c8be, 7);
  b.cylB(0.3, 0.38, 0.3, 7, 0, 0, 0, 'bark', 0xd0c8be);
  const cx = top[0], cy = top[1] + 1.2;
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + seed; b.rod(top, [cx + Math.cos(a) * 2.2, cy + rr(0.3, 1.2), Math.sin(a) * 2.2], 0.08, 'bark', 0xd0c8be, 4); }
  b.geo(blobGeo(2.4, 1.15, 0.55, 1.15, seed), 'leaf', _c.set(color).offsetHSL(0, 0, -0.08).getHex(), cx, cy + 0.6, 0);
  leafCards(b, cx, cy + 0.6, 0, 2.6, 1.3, 2.6, 16, 1.2, color);
  const n = 90;
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * 3.2;
    const x = cx + Math.cos(a) * d, z = Math.sin(a) * d; const L = rr(2.2, Math.min(4.8, cy + 0.4 - 0.6)) * (1 - d / 8);
    const y0 = cy + 0.9 - d * 0.25;
    _c.set(color).offsetHSL(rr(-0.02, 0.03), 0, rr(-0.08, 0.08));
    b.geo(new THREE.PlaneGeometry(0.45, L), 'leafStrand', _c.getHex(), x, y0 - L / 2, z, 0, rand() * Math.PI, 0);
  }
}

export function shrub(b, r = 0.8, color = 0x3f6a2a, seed = 0) {
  b.geo(blobGeo(r, 1, 0.75, 1, seed, 1), 'leaf', color, 0, r * 0.6, 0);
  leafCards(b, 0, r * 0.6, 0, r, r * 0.75, r, 8, 0.7, color);
}
// trimmed round bush/ hedge ball
export function topiary(b, r = 0.6, color = 0x3d6b2a) { b.geo(blobGeo(r, 1, 0.85, 1, 3, 2), 'leaf', color, 0, r * 0.85, 0); }

// build instanced forest from placement list [{type, x,z, ry, s}]
export function plantTrees(scene, M, list) {
  const groups = new THREE.Group(); groups.name = 'trees';
  const kinds = {
    street: [{ h: 13, crown: 4.8, seed: 1 }, { h: 15, crown: 5.2, color: 0x5f8a34, seed: 2 }, { h: 11, crown: 4.2, color: 0x739e3e, seed: 4 }],
    streetNW: [{ h: 12, crown: 4.2, seed: 7, white: false, color: 0x6a9a3a }, { h: 10, crown: 3.8, color: 0x5d8a36, seed: 8, white: false }],
    banyan: [{ h: 13, crown: 7.5, seed: 3 }, { h: 15, crown: 8.5, seed: 9, color: 0x4e7530 }],
    willow: [{ h: 8, seed: 5 }, { h: 9, lean: 0.45, seed: 6, color: 0xa4c050 }, { h: 7.5, lean: 0.5, seed: 12 }],
    loc: [{ h: 7, crown: 3.6, lean: 0.45, color: 0x5a8a34, seed: 11, white: false }, { h: 6, crown: 3.2, lean: 0.6, color: 0x648f38, seed: 13, white: false }],
  };
  for (const [kind, vars] of Object.entries(kinds)) {
    vars.forEach((opt, vi) => {
      const items = list.filter(t => t.type === kind && (t.v ?? 0) % vars.length === vi);
      if (!items.length) return;
      srand(100 + vi * 13 + kind.length);
      const st = new Store(); const b = new B(st);
      if (kind === 'banyan') banyan(b, opt); else if (kind === 'willow') willow(b, opt); else streetTree(b, opt);
      const mats = items.map(t => new THREE.Matrix4().compose(new THREE.Vector3(t.x, t.y ?? 0.15, t.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, t.ry ?? 0, 0)), new THREE.Vector3(t.s ?? 1, t.s ?? 1, t.s ?? 1)));
      groups.add(st.instanced(M, mats, { name: kind + vi }));
    });
  }
  scene.add(groups);
  return groups;
}
