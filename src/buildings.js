import * as THREE from 'three';
import { Store, B, rr, ri, rand, srand, pick } from './util.js?v=48e1af29';
import { ROAD, roadPt, roadFrame, roadR, GROUND_Y, BOARD, SW_OUT, RADIALS, ptInPoly } from './layout.js?v=48e1af29';
import { signGeo, SIGNS, NAMED, FACADES } from './signs.js?v=48e1af29';
const SHOP_SIGNS = SIGNS.findIndex(s => s.street);
import { vnRoof } from './shapes.js?v=48e1af29';

const WALL = [0xe9c46a, 0xeac07a, 0xe8b84a, 0xf0d890, 0xe8d9b5, 0xdcc6a0, 0xd9d4c4, 0xf2efe6, 0xc9d8cf, 0xe8c8b8, 0xb9cfd8, 0xe3b65a, 0xd8a860, 0xcfc5b0, 0xe2b04c, 0xf0c878];
const SHUTTER = [0x3f6b4a, 0x2f5a4a, 0x6b4a2f, 0x4a6b72, 0x5a3a22, 0x7a8a6a];

// ---- one tube house; local frame: x along street, facade at z=0 facing +z, ground y=0
export function tubeHouse(b, w, depth, floors, opt = {}) {
  const wall = opt.wall ?? pick(WALL);
  const sh = pick(SHUTTER);
  const fh = rr(3.3, 3.7); const gh = rr(3.6, 4.2); // floor heights
  const photo = opt.photo; // upper floors shown by a rectified street photo
  const H = photo ? gh + w * photo.aspect - 0.15 : gh + (floors - 1) * fh;
  const Hb = photo ? H - (H - gh) * (photo.top || 0) : H; // body top: photo's sky-keyed part stands free above it
  const old = photo ? false : opt.old ?? (floors <= 3 && rand() < 0.55);
  const detail = opt.detail ?? 1;
  const GOODS = [0xc0392b, 0x2e86c1, 0xf4d03f, 0x27ae60, 0xecf0f1, 0x8e44ad, 0xe67e22, 0x6d4c41];
  if (!detail) {
    b.box(w - 0.04, H, depth, 0, 0, -depth / 2, 'plaster', wall, 0, 2);
    b.box(w - 0.5, gh - 0.8, 0.05, 0, 0.1, 0.01, 'winLit', 0x8a7a68);
  } else {
    // upper body + rear part of ground floor; the shop is a real recess
    const R = rr(3.8, 6.5); // shop depth
    b.box(w - 0.04, Hb - gh + 0.2, depth, 0, gh - 0.2, -depth / 2, 'plaster', wall, 0, 2);
    b.box(w - 0.04, gh - 0.2, depth - R, 0, 0, -R - (depth - R) / 2, 'plaster', wall, 0, 2);
    const iw = w - 0.44; // interior width
    for (const s2 of [-1, 1]) b.box(0.2, gh - 0.2, R, s2 * (w / 2 - 0.12), 0, -R / 2, 'plaster', wall, 0, 2);
    const inner = pick([0xf2efe6, 0xe8f0f0, 0xf4ead8, 0xdfe8dc]);
    b.box(iw, gh - 0.2, 0.05, 0, 0, -R + 0.03, 'plaster', inner, 0, 2);             // back wall
    for (const s2 of [-1, 1]) b.box(0.03, gh - 0.2, R, s2 * (iw / 2 - 0.015), 0, -R / 2, 'plaster', inner, 0, 2);
    b.box(iw, 0.04, R, 0, 0.0, -R / 2, 'stone', pick([0xd8d0c0, 0xc8c0b4, 0xb8b0a0]), 0, 0.6); // floor tiles
    b.box(iw, 0.05, R, 0, gh - 0.25, -R / 2, 'plaster', 0xf4f2ee, 0, 2);             // ceiling
    // fluorescent tubes & a ceiling fan
    for (let k = 0; k < 2; k++) b.box(1.2, 0.05, 0.06, 0, gh - 0.32, -R * (0.3 + k * 0.4), 'bulb', 0xf4fbff);
    b.cylB(0.02, 0.02, 0.35, 5, iw * 0.25, gh - 0.62, -R * 0.5, 'metal', 0x555555); for (let k = 0; k < 3; k++) b.boxC(0.6, 0.015, 0.1, iw * 0.25 + Math.cos(k * 2.1) * 0.32, gh - 0.63, -R * 0.5 + Math.sin(k * 2.1) * 0.32, 'plastic', 0xeeeeee, 0, -k * 2.1, 0);
    // altar shelf (bàn thờ thần tài) with red light
    b.box(0.6, 0.35, 0.35, iw / 2 - 0.5, gh - 1.5, -R + 0.25, 'paint', 0x9a1a10); b.sphere(0.04, iw / 2 - 0.5, gh - 1.25, -R + 0.15, 'ledRed', 0xff3020, 6, 4);
    const kind = pick(['shop', 'shop', 'eat', 'bikes', 'clothes']);
    if (kind === 'shop') {
      for (const [x0, rot, L] of [[0, 0, iw - 0.2], [-iw / 2 + 0.25, Math.PI / 2, R - 0.6], [iw / 2 - 0.25, -Math.PI / 2, R - 0.6]]) {
        const sb = rot === 0 ? b.frame(0, 0, -R + 0.3) : b.frame(x0, 0, -R / 2 - 0.1, rot);
        for (let k = 0; k < 4; k++) {
          sb.box(L, 0.04, 0.4, 0, 0.5 + k * 0.6, 0, 'wood', 0x8a6a4a);
          for (let x = -L / 2 + 0.15; x < L / 2 - 0.15; x += rr(0.3, 0.6)) { const hh = rr(0.12, 0.42); sb.box(rr(0.12, 0.3), hh, rr(0.15, 0.3), x, 0.54 + k * 0.6, 0, 'plastic', pick(GOODS)); }
        }
      }
      b.box(1.6, 0.9, 0.5, -iw / 4, 0, -1.2, 'glass', 0x99aaaa); // glass counter
    } else if (kind === 'eat') {
      for (let k = 0; k < 3; k++) { const tz = -1.0 - k * 1.3; b.box(1.0, 0.04, 0.6, 0, 0.7, tz, 'plastic', 0xf2f2ee); b.box(0.06, 0.7, 0.06, 0, 0, tz, 'metal', 0xaaaaaa); for (const s2 of [-1, 1]) { b.box(0.3, 0.04, 0.3, s2 * 0.7, 0.42, tz, 'plastic', 0xd32f2f); b.box(0.04, 0.42, 0.04, s2 * 0.7, 0, tz, 'plastic', 0xd32f2f); } b.cylB(0.06, 0.06, 0.12, 8, 0.25, 0.74, tz, 'plastic', 0xe53935); b.cylB(0.06, 0.06, 0.1, 8, 0.1, 0.74, tz, 'stone', 0xffffff); }
      // phở cauldron and glass cabinet at the front
      b.cylB(0.32, 0.3, 0.55, 14, -iw / 2 + 0.6, 0.6, -0.6, 'chrome', 0xc8c8c8); b.box(0.9, 0.6, 0.6, -iw / 2 + 0.6, 0, -0.6, 'metal', 0x8a8a8a); b.box(0.9, 0.5, 0.5, -iw / 2 + 0.6, 1.15, -0.6, 'glass', 0xaabbbb);
    } else if (kind === 'bikes') {
      for (let k = 0; k < Math.floor(iw / 0.75); k++) b.box(0.5, 0.9, 1.7, -iw / 2 + 0.45 + k * 0.75, 0, -1.2 - (k % 2) * 0.3, 'paint', pick([0xc62828, 0x1a1a1a, 0xe0e0e0, 0x1565c0]));
    } else {
      b.rod([-iw / 2 + 0.1, 2.0, -0.8], [iw / 2 - 0.1, 2.0, -0.8], 0.02, 'chrome', 0xcccccc);
      for (let x = -iw / 2 + 0.3; x < iw / 2 - 0.2; x += 0.22) b.box(0.4, rr(0.7, 1.1), 0.05, x, 0.9, -0.8, 'cloth', pick([0xc2185b, 0xf8bbd0, 0xffffff, 0x283593, 0x00897b, 0xfdd835, 0xd32f2f]), 0, 1);
      b.box(iw - 0.4, 0.04, 0.4, 0, 1.6, -R + 0.3, 'wood', 0x8a6a4a);
    }
    // rolling shutter box & half-open shutter
    b.box(iw + 0.1, 0.35, 0.3, 0, gh - 0.95, 0.05, 'metal', 0x8a8d90);
    if (rand() < 0.35) b.box(iw, rr(0.4, 1.2), 0.04, 0, gh - 2.0, 0.05, 'corr', 0xb0b4b8);
    // step / threshold
    b.box(w, 0.12, 0.4, 0, 0, 0.2, 'stone', 0x8f8a80);
  }
  // shop sign board
  if (opt.shops) opt.shops.push({ w });
  const slot = opt.sign ?? ri(2, SHOP_SIGNS - 1);
  const sw = Math.min(w - 0.2, 6.5);
  if (opt.out) { opt.out.gh = gh; opt.out.sw = sw; }
  b.box(sw + 0.1, 0.95, 0.12, 0, gh - 1.0, 0.32, 'metal', 0x333333);
  b.geo(signGeo(slot, sw, 0.85), 'sign', 0xffffff, 0, gh - 0.525, 0.39);
  // awning sometimes
  if (detail && rand() < 0.35) {
    const col = pick([0x2e7d32, 0xc62828, 0x1565c0, 0xf9a825, 0x5d4037]);
    b.geo(new THREE.PlaneGeometry(w - 0.3, 1.6), 'cloth', col, 0, gh - 1.4, 1.1, -1.1, 0, 0);
  }
  // upper floors
  const nWin = w < 4.2 ? 1 : 2;
  if (photo) b.geo(new THREE.PlaneGeometry(w - 0.04, H - gh + 0.15), 'photo_' + photo.name, 0xffffff, 0, (gh + H) / 2 - 0.05, 0.03);
  for (let f = 1; f < (photo ? 0 : floors); f++) {
    const y0 = gh + (f - 1) * fh;
    const type = old ? 'old' : pick(['balc', 'balc', 'cage', 'flat', 'glass']);
    // floor slab band
    b.box(w, 0.2, 0.12, 0, y0 - 0.1, 0.06, 'plaster', 0xf2eee4);
    if (type === 'balc' || type === 'old' || type === 'cage') {
      const bd = type === 'old' ? 0.7 : rr(0.9, 1.2);
      b.box(w - 0.1, 0.16, bd, 0, y0, bd / 2, 'plaster', 0xeeeae0);
      if (type === 'cage') {
        // chuồng cọp: iron cage balcony
        const cc = pick([0x2a2a2a, 0x3a5a3a, 0x6a6a6a, 0xeeeeee]);
        for (let x = -w / 2 + 0.1; x <= w / 2 - 0.1; x += 0.14) b.rod([x, y0 + 0.16, bd], [x, y0 + fh - 0.25, bd], 0.012, 'metal', cc, 3);
        for (const yy of [0.16, 1.0, fh - 0.25]) b.rod([-w / 2 + 0.05, y0 + yy, bd], [w / 2 - 0.05, y0 + yy, bd], 0.02, 'metal', cc, 3);
        for (const s of [-1, 1]) for (let z = 0.15; z < bd; z += 0.14) b.rod([s * (w / 2 - 0.05), y0 + 0.16, z], [s * (w / 2 - 0.05), y0 + fh - 0.25, z], 0.012, 'metal', cc, 3);
        b.box(w - 0.1, 0.06, bd, 0, y0 + fh - 0.28, bd / 2, 'corr', 0x9aa0a4);
      } else if (type === 'old') {
        // ornate iron railing
        for (let x = -w / 2 + 0.15; x <= w / 2 - 0.15; x += 0.12) b.rod([x, y0 + 0.16, bd - 0.05], [x, y0 + 1.0, bd - 0.05], 0.012, 'metal', 0x2a2a2a, 3);
        b.rod([-w / 2 + 0.1, y0 + 1.0, bd - 0.05], [w / 2 - 0.1, y0 + 1.0, bd - 0.05], 0.03, 'metal', 0x2a2a2a, 4);
        for (const s of [-1, 1]) b.box(0.18, 0.35, 0.18, s * w * 0.18, y0 - 0.35, bd - 0.15, 'plaster', 0xeeeae0); // console brackets
      } else {
        // masonry/steel railing
        if (rand() < 0.5) b.box(w - 0.1, 1.0, 0.1, 0, y0 + 0.16, bd - 0.05, 'plaster', wall);
        else { for (let x = -w / 2 + 0.15; x <= w / 2 - 0.15; x += 0.11) b.rod([x, y0 + 0.16, bd - 0.05], [x, y0 + 1.05, bd - 0.05], 0.012, 'chrome', 0xdddddd, 3); b.rod([-w / 2 + 0.1, y0 + 1.05, bd - 0.05], [w / 2 - 0.1, y0 + 1.05, bd - 0.05], 0.03, 'chrome', 0xdddddd, 4); }
      }
      // pots with plants
      if (detail && rand() < 0.6) for (let k = 0; k < ri(1, 4); k++) { const x = rr(-w / 2 + 0.4, w / 2 - 0.4); b.cylB(0.15, 0.11, 0.25, 7, x, y0 + 0.16, bd - 0.25, 'plaster', pick([0x9a5a3a, 0x7a7a7a, 0xb06a4a])); b.sphere(rr(0.2, 0.35), x, y0 + 0.6, bd - 0.25, 'leaf', pick([0x3f7a2a, 0x5a8a30, 0x2f6a2a]), 6, 5); }
    }
    // windows / doors with shutters
    for (let k = 0; k < nWin; k++) {
      const x = nWin === 1 ? 0 : (k - 0.5) * w * 0.5;
      const dw = nWin === 1 ? Math.min(1.6, w * 0.45) : Math.min(1.3, w * 0.28), dh = type === 'flat' ? 1.6 : 2.4;
      const yb = y0 + (type === 'flat' ? 1.0 : 0.2);
      if (type === 'glass') { b.box(w - 0.6, fh - 0.9, 0.06, 0, y0 + 0.5, 0.03, rand() < 0.4 ? 'winLit' : 'winDark', 0x6a7a80); break; }
      const lit = rand() < 0.42;
      b.box(dw, dh, 0.05, x, yb, 0.02, lit ? 'winLit' : 'winDark', 0x777777);
      b.box(dw + 0.24, 0.12, 0.14, x, yb + dh, 0.07, 'plaster', 0xf6f2e8); // lintel
      if (old) b.box(dw + 0.3, 0.35, 0.1, x, yb + dh + 0.12, 0.05, 'plaster', 0xf6f2e8); // moulding
      // wooden louvered shutters, open (folded to sides) or closed
      const openSh = rand() < 0.7;
      for (const s of [-1, 1]) {
        const swx = openSh ? x + s * (dw / 2 + dw / 4 + 0.04) : x + s * dw / 4;
        const zz = openSh ? 0.08 : 0.07;
        b.box(dw / 2, dh, 0.05, swx, yb, zz, 'paint', sh);
        // louvres: one tilted quad per slat (2 triangles instead of a 12-triangle box)
        const slat = new THREE.PlaneGeometry(dw / 2 - 0.08, 0.045), sc = new THREE.Color(sh).multiplyScalar(0.8).getHex();
        for (let yy = 0.15; yy < dh - 0.1; yy += 0.12) b.geo(slat, 'paint', sc, swx, yb + yy, zz + 0.04, -0.7, 0, 0);
      }
    }
    // air conditioner unit
    if (detail && rand() < 0.45) { const ax = rr(-w / 2 + 0.6, w / 2 - 0.6); const ay = y0 + rr(1.9, 2.6); b.box(0.8, 0.55, 0.3, ax, ay, 0.2, 'plastic', 0xe6e6e2); b.cyl(0.2, 0.2, 0.02, 12, ax - 0.12, ay + 0.28, 0.36, 'metal', 0x555555, Math.PI / 2); }
  }
  // cornice / parapet & roof
  if (!photo) b.box(w, 0.3, 0.3, 0, H - 0.1, 0.1, 'plaster', 0xf4f0e6);
  if (photo) {
    b.box(w - 0.4, 0.06, depth - 0.3, 0, Hb + 0.02, -depth / 2, 'rough', 0x8a8478); // flat roof behind the photo
  } else if (old) {
    // pitched tile roof sloping to street
    const rf = b.frame(0, H + 0.1, -depth * 0.25);
    const g = new THREE.BoxGeometry(w, 0.12, depth * 0.62);
    rf.geo(g, 'roof', 0xffffff, 0, 0.9, -0.2, -0.32, 0, 0);
    rf.box(w, 1.6, depth * 0.55, 0, -0.1, -depth * 0.4, 'plaster', wall);
    b.box(w - 0.2, 0.7, 0.15, 0, H, 0.2, 'plaster', wall); // false front parapet
  } else {
    if (!photo) b.box(w, 0.9, 0.15, 0, H, 0.08, 'plaster', wall);
    b.box(w - 0.4, 0.06, depth - 0.3, 0, H + 0.02, -depth / 2, 'rough', 0x8a8478);
    // tum (stair head) with small tile roof or flat
    const tz = -depth * rr(0.35, 0.7);
    b.box(Math.min(w - 0.4, 3), 2.6, 3, 0, H, tz, 'plaster', wall);
    if (rand() < 0.5) { const rg = new THREE.BoxGeometry(Math.min(w - 0.2, 3.3), 0.1, 3.6); b.geo(rg, 'roof', 0xffffff, 0, H + 2.85, tz, 0.25, 0, 0); }
    // stainless water tank (bồn nước inox) — horizontal or vertical
    if (rand() < 0.85) {
      const tx = rr(-w / 2 + 0.8, w / 2 - 0.8), tzz = tz + rr(-0.6, 0.6);
      if (rand() < 0.6) { b.box(0.9, 0.6, 1.4, tx, H + 2.6, tzz, 'metal', 0x7a7a7a); b.cyl(0.55, 0.55, 1.7, 14, tx, H + 3.75, tzz, 'chrome', 0xd8dadc, Math.PI / 2, 0, 0); }
      else { b.cylB(0.55, 0.55, 1.6, 14, tx, H + 2.6, tzz, 'chrome', 0xd8dadc); b.sphere(0.55, tx, H + 4.2, tzz, 'chrome', 0xd8dadc, 12, 6, 1, 0.3, 1); }
    }
    if (rand() < 0.3) { // solar water heater
      const sx = rr(-w / 2 + 1, w / 2 - 1); b.geo(new THREE.BoxGeometry(1.4, 0.06, 1.8), 'glass', 0x1a2a40, sx, H + 1.2, -1.5, 0.6, 0, 0); b.cyl(0.18, 0.18, 1.5, 10, sx, H + 1.9, -2.2, 'chrome', 0xdddddd, 0, 0, Math.PI / 2);
    }
    // TV antenna / rooftop garden
    if (rand() < 0.3) { b.rod([0, H, -1], [0, H + 3, -1], 0.03, 'metal', 0x777777); b.rod([-0.6, H + 2.8, -1], [0.6, H + 2.8, -1], 0.015, 'metal', 0x777777); }
    if (rand() < 0.25) b.box(0.08, 1.0, w * 0.8, w / 2 - 0.3, H + 0.9, -2, 'metal', 0x444444);
  }
  // flag pole bracket on some facades
  if (detail && rand() < 0.22 && floors > 1) {
    const fy = gh + 0.6;
    b.rod([w / 2 - 0.4, fy, 0.1], [w / 2 - 0.4, fy + 1.6, 1.2], 0.02, 'metal', 0xcccccc, 4);
    b.geo(new THREE.PlaneGeometry(0.9, 0.6), 'flag', 0xffffff, w / 2 - 0.4, fy + 1.3, 1.0, -0.9, Math.PI / 2, 0);
  }
  return H;
}

// generic filler block (inner city) — low detail
function fillerBlock(b, w, d, h) {
  const wall = pick(WALL);
  b.box(w, h, d, 0, 0, 0, 'plaster', wall, 0, 2);
  // window rows on 4 sides: emissive strips (cheap)
  const fl = Math.floor(h / 3.4);
  for (let f = 1; f < fl; f++) {
    const y = f * 3.4 + 0.9;
    for (const [L, x, z, ry] of [[w, 0, d / 2, 0], [w, 0, -d / 2, Math.PI], [d, w / 2, 0, Math.PI / 2], [d, -w / 2, 0, -Math.PI / 2]]) {
      const n = Math.max(1, Math.floor(L / 2.6));
      for (let k = 0; k < n; k++) { if (rand() < 0.3) continue; const off = (k - (n - 1) / 2) * (L / n); b.boxC(1.1, 1.5, 0.05, x + Math.cos(ry) * off + Math.sin(ry) * 0.02, y + 0.75, z - Math.sin(ry) * off + Math.cos(ry) * 0.02, rand() < 0.4 ? 'winLit' : 'winDark', 0x777777, 0, ry, 0); }
    }
  }
  if (rand() < 0.4) { b.box(w * 0.98, 0.12, d * 0.9, 0, h + 1.1, 0, 'roof', 0xffffff); b.box(w, 1.1, d * 0.85, 0, h, 0, 'plaster', wall); }
  else { b.box(w, 0.7, d, 0, h, 0, 'plaster', 0xe4ddcc); b.box(w - 0.4, 0.75, d - 0.4, 0, h, 0, 'rough', 0x80796e); if (rand() < 0.8) b.cyl(0.5, 0.5, 1.5, 10, rr(-w / 3, w / 3), h + 1.6, rr(-d / 3, d / 3), 'chrome', 0xd8dadc, Math.PI / 2); }
}

export function buildCity(scene, M, ground, lm) {
  srand(777);
  // geometry is merged per 100 m cell so the renderer can skip cells outside the view (and the shadow camera)
  const cells = new Map();
  const at = (x, y, z, ...r) => { const k = Math.floor(x / 100) + ',' + Math.floor(z / 100); if (!cells.has(k)) cells.set(k, new B(new Store())); return cells.get(k).frame(x, y, z, ...r); };
  const b = { frame: at };
  const hw = ROAD.w / 2; const front = hw + SW_OUT;
  const reserve = lm.reserve || [];
  const inReserve = (x, z, pad = 0) => reserve.some(r => r.r !== undefined ? Math.hypot(x - r.x, z - r.z) < r.r + pad : (Math.abs(x - r.x) < r.hw + pad && Math.abs(z - r.z) < r.hd + pad));
  const radials = ground.rad;
  const nearRadial = (x, z, pad) => radials.some(r => { const dx = x - r.f.p.x, dz = z - r.f.p.y; const along = dx * r.dir.x + dz * r.dir.y; const across = Math.abs(dx * r.perp.x + dz * r.perp.y); return along > -30 && across < r.w / 2 + pad; });
  const houses = []; // footprints for later street furniture (facade lines)
  const facades = [];

  // ---- along the ring ----
  let th = -Math.PI; const ringLen = (a, b2) => roadPt(a, front).distanceTo(roadPt(b2, front));
  // real shops: house number -> distance from the street's start (numbers rise away from the lake's
  // northern end; frontages compressed to ~4.8 m per number pair on the ring, ~3.4 m on the side streets)
  const RING = { 'Đinh Tiên Hoàng': [-1.74, 1, 34], 'Hàng Khay': [1.12, 1, 8], 'Lê Thái Tổ': [-2.1, -1, 8] }; // [start angle, direction, metres before no. 1] — DTH starts past the Đông Kinh Nghĩa Thục square
  const ringT = [];
  for (const n of NAMED) {
    const R0 = RING[n.street]; if (!R0) continue;
    const d = R0[2] + (Math.ceil(n.no / 2) - 1) * 4.8;
    let a = R0[0], acc = 0; while (acc < d) { const a2 = a + R0[1] * 0.002; acc += ringLen(a, a2); a = a2; }
    ringT.push({ n, p: roadPt(a, front), used: false });
  }
  for (const f of FACADES) {
    const R0 = RING[f.street]; if (!R0) continue;
    const d = R0[2] + (Math.ceil(f.no / 2) - 1) * 4.8;
    let a = R0[0], acc = 0; while (acc < d) { const a2 = a + R0[1] * 0.002; acc += ringLen(a, a2); a = a2; }
    ringT.push({ n: f, photo: f, p: roadPt(a, front), used: false });
  }
  const radT = new Map(); // 'street|side' -> sorted targets {s, sign|photo}
  const addRT = (street, no, item) => {
    const side = no % 2 ? -1 : 1, k = street + '|' + side;
    if (!radT.has(k)) radT.set(k, []);
    radT.get(k).push({ s: Math.min(85, 18 + (Math.ceil(no / 2) - 1) * 3.4), ...item });
  };
  for (const n of NAMED) if (!RING[n.street]) addRT(n.street, n.no, { sign: n.slot });
  for (const f of FACADES) if (f.street && !RING[f.street]) addRT(f.street, f.no, { photo: f });
  for (const a of radT.values()) a.sort((x, y) => x.s - y.s);
  const placed = [];
  const ringHouses = [];
  while (th < Math.PI) {
    const w = rr(3.6, 6.5);
    // advance angle by width
    let th2 = th; while (ringLen(th, th2) < w && th2 < Math.PI + 0.2) th2 += 0.0005;
    const mid = (th + th2) / 2; const fr = roadFrame(mid, front);
    const p = fr.p; const inward = fr.n.clone().multiplyScalar(-1);
    const depth = rr(13, 17);
    const cx = p.x + fr.n.x * depth / 2, cz = p.y + fr.n.y * depth / 2;
    if (!nearRadial(p.x, p.y, 4.5 + SW_OUT) && !inReserve(p.x, p.y, 2) && !inReserve(cx, cz, 0) && p.x > BOARD.x0 + 3 && p.x < BOARD.x1 - 3 && p.y > BOARD.z0 + 3 && p.y < BOARD.z1 - 3) {
      const ry = Math.atan2(inward.x, inward.y); // local +z -> inward
      const floors = ri(2, 6) + (rand() < 0.15 ? 2 : 0);
      let tg = null; for (const t of ringT) if (!t.used && t.p.distanceTo(p) < w / 2 + 16 && (!tg || t.p.distanceTo(p) < tg.p.distanceTo(p))) tg = t;
      if (tg) { tg.used = true; placed.push(tg.photo ? tg.photo.name : tg.n.t); }
      const out = {};
      const H = tubeHouse(b.frame(p.x, GROUND_Y, p.y, ry), w, depth, floors, tg ? { sign: tg.n.slot, photo: tg.photo, out } : { out });
      ringHouses.push({ p: p.clone(), ry, named: !!tg, ...out });
      houses.push({ x: p.x, z: p.y, ry, w, depth, H }); facades.push({ p: p.clone(), n: inward.clone(), t: fr.t.clone(), w });
    }
    th = th2;
  }
  // ring shops that found no house in passing: put their board on the nearest house still carrying a generic one
  for (const t of ringT) {
    if (t.used || t.photo) continue;
    let best = null; for (const h of ringHouses) if (!h.named && (!best || h.p.distanceTo(t.p) < best.p.distanceTo(t.p))) best = h;
    if (!best || best.p.distanceTo(t.p) > 40) continue;
    best.named = true; t.used = true; placed.push(t.n.t);
    b.frame(best.p.x, GROUND_Y, best.p.y, best.ry).geo(signGeo(t.n.slot, best.sw, 0.85), 'sign', 0xffffff, 0, best.gh - 0.525, 0.4);
  }
  // ---- the row of houses facing Quảng trường Đông Kinh Nghĩa Thục (north edge) ----
  if (lm.squareRow) {
    const { x0, x1, z } = lm.squareRow; const row = FACADES.filter(f => f.square).sort((a, c) => a.square - c.square);
    let x = x0; const startPhotos = x0 + 6; let k = 0;
    while (x < x1 - 3) {
      const f = x >= startPhotos ? row[k] : null; const w = f ? f.w : rr(4, 6);
      if (x + w > x1) break;
      const depth = rr(12, 15), cx = x + w / 2;
      const H = tubeHouse(b.frame(cx, GROUND_Y, z, 0), w, depth, ri(3, 5), f ? { photo: f, sign: f.slot, detail: 1 } : { detail: 1 });
      houses.push({ x: cx, z, ry: 0, w, depth, H }); facades.push({ p: new THREE.Vector2(cx, z), n: new THREE.Vector2(0, 1), t: new THREE.Vector2(1, 0), w });
      if (f) { placed.push(f.name); k++; }
      x += w;
    }
  }
  // ---- along radial streets ----
  for (const r of radials) {
    for (const side of [-1, 1]) {
      let s = 18;
      const off = r.w / 2 + SW_OUT;
      const pend = (radT.get(r.name + '|' + side) || []).map(t => ({ ...t }));
      while (s < 400) {
        let w = rr(3.6, 6);
        const ph = pend.find(t => t.photo && t.s <= s + w);
        if (ph) w = ph.photo.w || 4.9;
        const p = r.f.p.clone().addScaledVector(r.dir, s + w / 2).addScaledVector(r.perp, side * off);
        if (p.x < BOARD.x0 + 4 || p.x > BOARD.x1 - 4 || p.y < BOARD.z0 + 4 || p.y > BOARD.z1 - 4) break;
        const n = r.perp.clone().multiplyScalar(-side); // facade faces the street
        const depth = rr(11, 15);
        const cx = p.x - n.x * depth / 2, cz = p.y - n.y * depth / 2;
        const otherRad = radials.some(o => o !== r && (() => { const dx = cx - o.f.p.x, dz = cz - o.f.p.y; const al = dx * o.dir.x + dz * o.dir.y; return al > -5 && Math.abs(dx * o.perp.x + dz * o.perp.y) < o.w / 2 + depth / 2 + 5; })());
        if (!inReserve(p.x, p.y, 1) && !inReserve(cx, cz, 0) && !otherRad) {
          const ry = Math.atan2(n.x, n.y);
          const far = s > 90;
          const opt = { detail: far ? 0 : 1 };
          if (ph) { opt.photo = ph.photo; opt.sign = ph.photo.slot; opt.detail = 1; pend.splice(pend.indexOf(ph), 1); placed.push(ph.photo.name); }
          else { const sg = pend.find(t => t.sign !== undefined && t.s <= s + w); if (sg) { opt.sign = sg.sign; pend.splice(pend.indexOf(sg), 1); placed.push(SIGNS[sg.sign].t); } }
          const H = tubeHouse(b.frame(p.x, GROUND_Y, p.y, ry), w, depth, ri(2, 5) + (rand() < 0.1 ? 2 : 0), opt);
          houses.push({ x: p.x, z: p.y, ry, w, depth, H }); facades.push({ p: p.clone(), n: n.clone(), t: r.dir.clone(), w, radial: true, s });
        }
        s += w;
      }
    }
  }
  // ---- interior filler ----
  const occupied = (x, z, rad) => houses.some(h => Math.hypot(x - (h.x - Math.sin(h.ry) * h.depth / 2), z - (h.z - Math.cos(h.ry) * h.depth / 2)) < rad + h.depth * 0.6);
  for (let x = BOARD.x0 + 6; x < BOARD.x1 - 6; x += 9) for (let z = BOARD.z0 + 6; z < BOARD.z1 - 6; z += 9) {
    const jx = x + rr(-1.5, 1.5), jz = z + rr(-1.5, 1.5);
    const thc = Math.atan2(jz - ROAD.cz, jx - ROAD.cx);
    if (Math.hypot(jx - ROAD.cx, jz - ROAD.cz) < roadR(thc, front + 14)) continue;
    if (!ground.blocks.some(poly => ptInPoly(jx, jz, poly))) continue;
    if (nearRadial(jx, jz, SW_OUT + 9)) continue;
    if (inReserve(jx, jz, 4)) continue;
    if (occupied(jx, jz, 5)) continue;
    fillerBlock(b.frame(jx, GROUND_Y, jz, rr(-0.1, 0.1)), rr(7.5, 9), rr(7.5, 9), rr(8, 20));
  }
  const g = new THREE.Group(); g.name = 'city';
  for (const cb of cells.values()) for (const m of cb.store.build(M, { name: 'city' }).children.slice()) g.add(m);
  scene.add(g);
  return { houses, facades, placed, missed: [...ringT.filter(t => !t.used).map(t => t.n.t)] };
}
