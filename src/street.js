import * as THREE from 'three';
import { Store, B, rr, ri, rand, srand, pick, canvasTex, clamp } from './util.js?v=48e1af29';
import { lakeR, ROAD, roadPt, roadFrame, roadR, GROUND_Y, BOARD, SW_OUT, SW_IN, WATER_Y } from './layout.js?v=48e1af29';
import { plantTrees } from './trees.js?v=48e1af29';
import { signGeo, SIGNS } from './signs.js?v=48e1af29';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mat4 = (x, y, z, ry = 0, s = 1, rz = 0) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz, 'YXZ')), V3(s, s, s));
const yawTo = (dx, dz) => Math.atan2(dx, dz); // local +z -> (dx,dz)

// ---------------- object templates (local origin on ground, facing +z) ----------------
function lampHoGuom(b) {
  // cast-iron lake lamp: fluted base, slim post, 3 globes
  const C = 0x1f2a24;
  b.cylB(0.26, 0.32, 0.5, 8, 0, 0, 0, 'metal', C);
  b.cylB(0.16, 0.22, 0.3, 8, 0, 0.5, 0, 'metal', C);
  b.cylB(0.07, 0.1, 3.0, 8, 0, 0.8, 0, 'metal', C);
  b.torus(0.1, 0.03, 0, 2.0, 0, 'metal', C, Math.PI / 2);
  b.cylB(0.1, 0.07, 0.25, 8, 0, 3.8, 0, 'metal', C);
  for (const s of [-1, 1]) {
    // curled arm
    b.torus(0.32, 0.03, s * 0.32, 3.9, 0, 'metal', C, 0, 0, s > 0 ? 0 : Math.PI, 5, 10, Math.PI);
    b.cylB(0.05, 0.08, 0.12, 8, s * 0.64, 3.9, 0, 'metal', C);
    b.sphere(0.2, s * 0.64, 4.2, 0, 'bulb', 0xfff4e0, 12, 10);
  }
  b.cylB(0.05, 0.08, 0.15, 8, 0, 4.05, 0, 'metal', C);
  b.sphere(0.24, 0, 4.42, 0, 'bulb', 0xfff4e0, 12, 10);
  b.cylB(0.0, 0.05, 0.15, 6, 0, 4.66, 0, 'metal', C);
}
function benchStone(b) {
  b.box(1.9, 0.12, 0.48, 0, 0.36, 0, 'stone', 0xb2aea4);
  for (const s of [-1, 1]) b.box(0.18, 0.36, 0.4, s * 0.7, 0, 0, 'stone', 0x9e9a90);
  b.box(1.9, 0.38, 0.1, 0, 0.5, -0.22, 'stone', 0xb2aea4); // backrest
  b.boxC(0.12, 0.05, 0.42, 0.85, 0.44, 0, 'stone', 0x9e9a90);
}
function binLake(b) { // green bin with dome lid
  b.cylB(0.25, 0.22, 0.75, 12, 0, 0, 0, 'plastic', 0x2e7d4f);
  b.sphere(0.26, 0, 0.75, 0, 'plastic', 0x2e7d4f, 12, 6, 1, 0.5, 1);
  b.box(0.2, 0.08, 0.05, 0, 0.82, 0.24, 'std', 0x111111);
}
function binWheel(b) { // orange wheeled bin
  b.box(0.6, 0.9, 0.7, 0, 0.1, 0, 'plastic', 0xe8851e);
  b.box(0.64, 0.07, 0.74, 0, 1.0, 0, 'plastic', 0xd8761a);
  for (const s of [-1, 1]) b.cyl(0.1, 0.1, 0.06, 10, s * 0.25, 0.1, -0.3, 'plastic', 0x222222, 0, 0, Math.PI / 2);
  b.rod([-0.3, 0.95, -0.38], [0.3, 0.95, -0.38], 0.02, 'plastic', 0xd8761a);
}
function motorbike(b, col, scooter) {
  const BLK = 0x161616, CH = 0xcfd2d4, GREY = 0x6a6a6a;
  const r = scooter ? 0.23 : 0.28, fz = 0.64, rz = -0.6;
  const E = (rx, ry, rzz, x, y, z, m, c, tilt = 0) => b.geo(new THREE.SphereGeometry(1, 8, 5), m, c, x, y, z, tilt, 0, 0, rx, ry, rzz);
  for (const z of [fz, rz]) { // tyres + rims + hub
    b.torus(r, 0.065, 0, r + 0.065, z, 'rough', 0x141414, 0, Math.PI / 2, 0, 4, 12);
    b.cyl(r * 0.72, r * 0.72, 0.09, 8, 0, r + 0.065, z, 'metal', 0x8c8c8c, 0, 0, Math.PI / 2);
    b.cyl(0.07, 0.07, 0.16, 8, 0, r + 0.065, z, 'chrome', CH, 0, 0, Math.PI / 2);
  }
  const ay = r + 0.065;
  // fork (two tubes) & steering
  for (const s2 of [-1, 1]) b.rod([s2 * 0.07, ay, fz], [s2 * 0.06, 0.92, fz - 0.2], 0.022, 'chrome', CH, 6);
  b.geo(new THREE.TorusGeometry(r + 0.1, 0.05, 4, 8, Math.PI * 0.55), 'paint', col, 0, ay, fz, 0, Math.PI / 2, Math.PI * 0.2, 1.3, 1, 1); // front mudguard
  if (scooter) {
    E(0.19, 0.42, 0.13, 0, 0.66, fz - 0.24, 'paint', col, -0.38);         // front leg shield
    E(0.17, 0.1, 0.12, 0, 0.98, fz - 0.17, 'paint', col);                  // handlebar cowl
    b.boxC(0.3, 0.06, 0.52, 0, 0.33, 0.05, 'rough', BLK);                  // floorboard
    E(0.16, 0.17, 0.56, 0, 0.62, -0.32, 'paint', col, 0.1);                  // rear body
    E(0.14, 0.05, 0.42, 0, 0.79, -0.28, 'rough', BLK, 0.08);                // seat
    E(0.08, 0.15, 0.22, 0.12, 0.3, -0.45, 'metal', GREY);                  // engine/CVT case
    b.rod([-0.14, 0.28, -0.45], [-0.15, 0.36, -0.85], 0.045, 'chrome', CH, 8); // exhaust
  } else {
    b.rod([0, 0.95, fz - 0.2], [0, 0.55, 0.05], 0.045, 'paint', col, 8);   // underbone tube
    E(0.13, 0.28, 0.12, 0, 0.62, 0.3, 'paint', col, -0.5);                 // leg shield
    E(0.16, 0.09, 0.15, 0, 0.99, fz - 0.17, 'paint', col);                 // headlamp nacelle
    b.boxC(0.2, 0.22, 0.32, 0, 0.36, -0.02, 'metal', GREY);                 // engine
    b.cyl(0.08, 0.08, 0.24, 10, 0, 0.42, 0.12, 'metal', 0x9a9a9a, 0.5);     // cylinder head
    E(0.15, 0.17, 0.42, 0, 0.66, -0.4, 'paint', col, 0.1);                 // side covers
    E(0.14, 0.055, 0.36, 0, 0.84, -0.33, 'rough', BLK, 0.06);              // seat
    b.boxC(0.03, 0.08, 0.6, 0.11, 0.33, -0.33, 'paint', BLK);               // chain guard
    b.rod([-0.13, 0.27, 0.0], [-0.15, 0.36, -0.88], 0.04, 'chrome', CH, 8);
  }
  b.rod([-0.33, 1.02, fz - 0.18], [0.33, 1.02, fz - 0.18], 0.016, 'chrome', CH, 6); // handlebar
  for (const s2 of [-1, 1]) {
    b.cyl(0.024, 0.024, 0.12, 8, s2 * 0.36, 1.02, fz - 0.18, 'rough', BLK, 0, 0, Math.PI / 2);
    b.rod([s2 * 0.2, 1.04, fz - 0.2], [s2 * 0.27, 1.3, fz - 0.22], 0.008, 'metal', BLK, 4);
    E(0.06, 0.035, 0.012, s2 * 0.28, 1.32, fz - 0.22, 'chrome', 0x8899aa);
  }
  E(0.06, 0.045, 0.02, 0, 0.98, fz - 0.03, 'chrome', 0xf4f4f0);            // headlight lens
  E(0.06, 0.03, 0.03, 0, 0.74, -0.88, 'paint', 0xb81818);                  // tail light
  b.boxC(0.19, 0.13, 0.008, 0, 0.56, -0.86, 'plastic', 0xf2f2f2, 0.15);   // plate
  b.boxC(0.22, 0.025, 0.18, 0, 0.76, -0.8, 'metal', BLK);                  // rear rack
  b.rod([0.1, 0.25, -0.15], [0.2, 0.0, -0.2], 0.015, 'metal', BLK, 4);     // side stand
}
function stoolPlastic(b, col) {
  b.box(0.3, 0.03, 0.3, 0, 0.27, 0, 'plastic', col);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.geo(new THREE.BoxGeometry(0.04, 0.28, 0.04), 'plastic', col, sx * 0.12, 0.13, sz * 0.12, sz * 0.12, 0, -sx * 0.12);
  b.box(0.26, 0.04, 0.02, 0, 0.08, 0.13, 'plastic', col); b.box(0.26, 0.04, 0.02, 0, 0.08, -0.13, 'plastic', col);
}
function teaTable(b) {
  b.box(0.6, 0.03, 0.4, 0, 0.42, 0, 'plastic', pick([0x1e5fb4, 0xc0392b, 0x2e7d32]));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.04, 0.42, 0.04, sx * 0.26, 0, sz * 0.16, 'plastic', 0x1e5fb4);
  // kettle, glasses, sunflower seed plate
  b.cylB(0.07, 0.08, 0.14, 10, -0.15, 0.45, 0, 'chrome', 0xd8d8d8); b.rod([-0.08, 0.53, 0], [-0.02, 0.58, 0], 0.012, 'chrome', 0xd8d8d8);
  for (let k = 0; k < 3; k++) b.cylB(0.028, 0.024, 0.08, 8, 0.05 + k * 0.08, 0.45, 0.08, 'glass', 0xd8b870);
  b.cylB(0.09, 0.09, 0.015, 12, 0.15, 0.45, -0.08, 'plastic', 0xeeeeee);
  b.box(0.12, 0.05, 0.08, 0.15, 0.465, -0.08, 'rough', 0x3a2a1a);
}
function flowerBike(b) {
  const F = 0x222222;
  for (const z of [0.55, -0.55]) b.torus(0.33, 0.025, 0, 0.35, z, 'rough', 0x111111, 0, Math.PI / 2, 0, 5, 20);
  b.rod([0, 0.35, -0.55], [0, 0.6, -0.15], 0.02, 'metal', F); b.rod([0, 0.6, -0.15], [0, 0.82, 0.45], 0.02, 'metal', F);
  b.rod([0, 0.35, 0.55], [0, 0.95, 0.45], 0.02, 'metal', F); b.rod([0, 0.35, 0.0], [0, 0.6, -0.15], 0.02, 'metal', F); b.rod([0, 0.35, 0], [0, 0.82, 0.45], 0.02, 'metal', F);
  b.rod([-0.25, 0.98, 0.43], [0.25, 0.98, 0.43], 0.015, 'metal', F); b.box(0.12, 0.05, 0.22, 0, 0.82, -0.22, 'rough', 0x222222);
  // big rear baskets and front basket bursting with flowers
  const cols = [0xd81b60, 0xffeb3b, 0xffffff, 0xff7043, 0xe53935, 0xba68c8, 0xffb3c6];
  for (const s of [-1, 1]) {
    b.box(0.32, 0.4, 0.55, s * 0.28, 0.45, -0.55, 'wood', 0xb08a50);
    for (let k = 0; k < 14; k++) { b.sphere(rr(0.05, 0.09), s * 0.28 + rr(-0.13, 0.13), rr(0.9, 1.3), -0.55 + rr(-0.24, 0.24), 'std', pick(cols), 6, 4); b.rod([s * 0.28 + rr(-0.1, 0.1), 0.8, -0.55 + rr(-0.2, 0.2)], [s * 0.28 + rr(-0.15, 0.15), rr(1.0, 1.3), -0.55 + rr(-0.25, 0.25)], 0.008, 'leaf', 0x3a7a2a, 3); }
  }
  b.box(0.4, 0.25, 0.3, 0, 0.98, 0.62, 'wood', 0xb08a50);
  for (let k = 0; k < 10; k++) b.sphere(rr(0.05, 0.08), rr(-0.15, 0.15), rr(1.28, 1.45), 0.62 + rr(-0.12, 0.12), 'std', pick(cols), 6, 4);
}
function cyclo(b) {
  const F = 0x2a2a2a, Y = 0xe8c64a;
  // two front wheels + passenger seat, rear wheel + rider saddle
  for (const s of [-1, 1]) { b.torus(0.32, 0.03, s * 0.42, 0.33, 0.55, 'rough', 0x111111, 0, Math.PI / 2, 0, 5, 18); for (let k = 0; k < 6; k++) b.rod([s * 0.42, 0.33, 0.55], [s * 0.42, 0.33 + Math.cos(k) * 0.3, 0.55 + Math.sin(k) * 0.3], 0.006, 'chrome', 0xcccccc, 3); }
  b.torus(0.33, 0.03, 0, 0.34, -1.05, 'rough', 0x111111, 0, Math.PI / 2, 0, 5, 18);
  b.box(0.95, 0.12, 0.65, 0, 0.5, 0.55, 'paint', Y);         // seat base
  b.box(0.95, 0.12, 0.5, 0, 0.62, 0.6, 'cloth', 0x8a1a1a);   // cushion
  b.boxC(0.95, 0.55, 0.08, 0, 0.92, 0.25, 'paint', Y, -0.25); // backrest
  for (const s of [-1, 1]) b.box(0.06, 0.25, 0.6, s * 0.48, 0.62, 0.55, 'paint', Y);
  b.box(0.6, 0.06, 0.35, 0, 0.18, 1.0, 'metal', F); // footrest
  // folded hood
  b.geo(new THREE.CylinderGeometry(0.5, 0.5, 0.96, 12, 1, true, 0, Math.PI * 0.6), 'cloth', 0x1a3a7a, 0, 0.95, 0.2, 0, 0, Math.PI / 2);
  b.rod([0, 0.5, 0.25], [0, 0.85, -0.9], 0.03, 'metal', F); b.rod([0, 0.34, -1.05], [0, 0.85, -0.9], 0.03, 'metal', F);
  b.box(0.18, 0.07, 0.28, 0, 0.88, -0.92, 'rough', 0x222222); b.rod([-0.3, 1.0, 0.15], [0.3, 1.0, 0.15], 0.02, 'metal', F);
}
function elecPole(b) {
  // tapered concrete pole + cross arms + cable coil + transformer box
  b.geo(new THREE.CylinderGeometry(0.11, 0.2, 9, 4), 'plaster', 0xa8a49a, 0, 4.5, 0, 0, Math.PI / 4, 0);
  b.box(1.4, 0.1, 0.1, 0, 7.6, 0, 'metal', 0x555555); b.box(1.0, 0.1, 0.1, 0, 8.4, 0, 'metal', 0x555555);
  for (const x of [-0.6, -0.2, 0.2, 0.6]) b.cylB(0.04, 0.05, 0.12, 6, x, 7.7, 0, 'plastic', 0xeeeeee);
  b.torus(0.35, 0.06, 0, 6.6, 0.15, 'rough', 0x151515, Math.PI / 2, 0, 0, 5, 12); // cable coil
  b.torus(0.28, 0.05, 0, 6.3, -0.12, 'rough', 0x151515, Math.PI / 2 + 0.3, 0, 0, 5, 12);
  b.box(0.35, 0.5, 0.18, 0, 3.0, 0.18, 'metal', 0x8a8e90); // meter box
  b.box(0.08, 0.6, 0.02, 0, 2.2, 0.2, 'plaster', 0xf0f0f0); // stuck adverts
  // street lamp arm
  b.rod([0, 7.0, 0], [0, 7.6, 1.6], 0.04, 'metal', 0x777777); b.boxC(0.25, 0.1, 0.5, 0, 7.55, 1.8, 'metal', 0x666666); b.boxC(0.2, 0.03, 0.4, 0, 7.49, 1.8, 'bulb', 0xfff0c0);
}
function trafficLight(b) {
  const Y = 0xe8c838;
  b.cylB(0.07, 0.09, 3.2, 8, 0, 0, 0, 'paint', Y);
  b.box(0.3, 0.9, 0.22, 0, 2.8, 0.12, 'paint', 0x1a1a1a);
  b.cyl(0.08, 0.08, 0.04, 10, 0, 3.5, 0.24, 'ledRed', 0xff3020, Math.PI / 2);
  b.cyl(0.08, 0.08, 0.04, 10, 0, 3.25, 0.24, 'std', 0x5a4a10, Math.PI / 2);
  b.cyl(0.08, 0.08, 0.04, 10, 0, 3.0, 0.24, 'std', 0x103a20, Math.PI / 2);
  for (const y of [3.55, 3.3, 3.05]) b.box(0.24, 0.03, 0.1, 0, y, 0.27, 'paint', 0x1a1a1a);
}
function xeDien(b) {
  const W = 0xf2f2f0;
  for (const [x, z] of [[-0.62, 1.2], [0.62, 1.2], [-0.62, -1.3], [0.62, -1.3]]) b.cyl(0.28, 0.28, 0.2, 14, x, 0.28, z, 'rough', 0x151515, 0, 0, Math.PI / 2);
  b.box(1.4, 0.35, 3.6, 0, 0.35, 0, 'paint', W);
  b.boxC(1.35, 0.6, 0.5, 0, 0.9, 1.65, 'paint', W, 0.25); // front cowl
  for (let k = 0; k < 3; k++) { b.box(1.3, 0.1, 0.55, 0, 0.75, 0.7 - k * 0.9, 'cloth', 0x6a2a1a); b.box(1.3, 0.55, 0.08, 0, 0.8, 0.43 - k * 0.9, 'cloth', 0x6a2a1a); }
  for (const [x, z] of [[-0.65, 1.4], [0.65, 1.4], [-0.65, -1.7], [0.65, -1.7]]) b.cylB(0.03, 0.03, 1.4, 6, x, 0.7, z, 'chrome', 0xcccccc);
  b.box(1.5, 0.08, 3.4, 0, 2.1, -0.15, 'paint', W);
  b.box(1.3, 0.04, 0.02, 0, 1.3, 1.6, 'glass', 0x445566);
}
function hydrant(b) { b.cylB(0.13, 0.15, 0.7, 10, 0, 0, 0, 'paint', 0xc62828); b.sphere(0.13, 0, 0.7, 0, 'paint', 0xc62828, 10, 6); for (const s of [-1, 1]) b.cyl(0.05, 0.05, 0.12, 8, s * 0.16, 0.5, 0, 'chrome', 0xbbbbbb, 0, 0, Math.PI / 2); }
function planter(b) { b.cylB(0.45, 0.35, 0.55, 12, 0, 0, 0, 'stone', 0xb8b0a0); b.sphere(0.45, 0, 0.85, 0, 'leaf', 0x3f6f2a, 10, 8, 1, 0.8, 1); for (let k = 0; k < 6; k++) b.sphere(0.06, rr(-0.3, 0.3), rr(0.95, 1.15), rr(-0.3, 0.3), 'std', pick([0xe91e63, 0xffeb3b, 0xff5722]), 6, 4); }
function streetNameSign(b, slot) { // blue street plate on post
  b.cylB(0.04, 0.04, 2.9, 8, 0, 0, 0, 'metal', 0x666666);
  b.box(1.32, 0.42, 0.04, 0, 2.55, 0, 'metal', 0x1a3a8a);
  b.geo(signGeo(slot, 1.26, 0.36), 'sign', 0xffffff, 0, 2.76, 0.025);
  b.geo(signGeo(slot, 1.26, 0.36), 'sign', 0xffffff, 0, 2.76, -0.025, 0, Math.PI, 0);
}

// ---------------- light pool decal texture ----------------
function poolTex() { return canvasTex(128, 128, (c, w, h) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,200,130,1)'); g.addColorStop(0.35, 'rgba(255,170,90,0.5)'); g.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, { repeat: false }); }

export function buildStreet(scene, M, ground, lm, city) {
  srand(2024);
  const P = {}; const add = (k, m) => (P[k] = P[k] || []).push(m);
  const trees = [...lm.trees];
  const hw = ROAD.w / 2;
  const rad = ground.rad;
  const reserve = lm.reserve;
  const ns = lm.ns;
  const nearRad = (x, z, pad) => rad.some(r => { const dx = x - r.f.p.x, dz = z - r.f.p.y; const al = dx * r.dir.x + dz * r.dir.y; return al > -40 && Math.abs(dx * r.perp.x + dz * r.perp.y) < r.w / 2 + pad; });
  const inRes = (x, z, pad = 0) => reserve.some(r => r.r !== undefined ? Math.hypot(x - r.x, z - r.z) < r.r + pad : (Math.abs(x - r.x) < r.hw + pad && Math.abs(z - r.z) < r.hd + pad));
  // Tháp Bút approach exclusion
  const apA = new THREE.Vector2(ns.shoreEnd.x, ns.shoreEnd.y), apB = new THREE.Vector2(ns.nghiMon.x, ns.nghiMon.z);
  const nearApproach = (x, z, pad = 5) => { const ab = apB.clone().sub(apA); const t = clamp(new THREE.Vector2(x, z).sub(apA).dot(ab) / ab.lengthSq(), 0, 1); return apA.clone().addScaledVector(ab, t).distanceTo(new THREE.Vector2(x, z)) < pad; };
  const blocked = (x, z, pad = 1) => inRes(x, z, pad) || nearApproach(x, z, 7 + pad) || Math.hypot(x - apA.x, z - apA.y) < 9 || Math.hypot(x - lm.hp.pos.x, z - lm.hp.pos.z) < 8 + pad;
  const lamps = []; // world positions of lamp heads (for pools & lights)

  // ---- lake promenade: arc-length walk around the lake ----
  const lakeAt = (th, d) => { const r = lakeR(th) + d; return new THREE.Vector2(r * Math.cos(th), r * Math.sin(th)); };
  let th = -Math.PI, k = 0;
  while (th < Math.PI) {
    let th2 = th; const p0 = lakeAt(th, 0); while (lakeAt(th2, 0).distanceTo(p0) < 4.2 && th2 < Math.PI + 0.1) th2 += 0.0008;
    const p = lakeAt(th, 0); const inward = new THREE.Vector2(-Math.cos(th), -Math.sin(th));
    const ry = yawTo(inward.x, inward.y); // +z faces the lake
    const q = (d) => lakeAt(th, d);
    if (!blocked(p.x, p.y, 2) && !blocked(q(3).x, q(3).y, 1)) {
      const m = k % 6;
      if (m === 0) { const a = q(1.3); trees.push({ type: rand() < 0.65 ? 'willow' : 'loc', x: a.x, z: a.y, ry: Math.atan2(-inward.y, inward.x) + rr(-0.3, 0.3), s: rr(0.85, 1.1), v: ri(0, 3) }); }
      if (m === 3) { const a = q(3.3); trees.push({ type: rand() < 0.3 ? 'banyan' : 'street', x: a.x, z: a.y, ry: rand() * 6, s: rr(0.85, 1.2), v: ri(0, 3) }); }
      if (m === 1 || m === 4) { const a = q(1.6); add('bench', mat4(a.x, GROUND_Y, a.y, ry + Math.PI)); }
      if (m === 2 && k % 12 === 2) { const a = q(2.0); add('binLake', mat4(a.x, GROUND_Y, a.y, ry)); }
      if (k % 4 === 2) { const a = q(3.9); add('lampHG', mat4(a.x, GROUND_Y, a.y, ry)); lamps.push(V3(a.x, 4.3, a.y)); }
    }
    th = th2; k++;
  }
  // ---- park-side sidewalk along the ring (inner) ----
  const ringWalk = (off, step, fn) => { let t = -Math.PI; let i = 0; while (t < Math.PI) { let t2 = t; const a = roadPt(t, off); while (roadPt(t2, off).distanceTo(a) < step && t2 < Math.PI + 0.1) t2 += 0.0005; fn(t, roadFrame(t, off), i++); t = t2; } };
  ringWalk(-hw - 1.2, 9, (t, fr, i) => {
    const p = fr.p; if (nearRad(p.x, p.y, 3) || blocked(p.x, p.y, 2)) return;
    if (i % 2 === 0) trees.push({ type: 'street', x: p.x, z: p.y, ry: rand() * 6, s: rr(0.9, 1.15), v: ri(0, 3) });
    else { add('lampHG', mat4(p.x, GROUND_Y, p.y, yawTo(fr.n.x, fr.n.y))); lamps.push(V3(p.x, 4.3, p.y)); }
    if (i % 9 === 4) { const a = roadPt(t, -hw - 3.6); add('binLake', mat4(a.x, GROUND_Y, a.y)); }
  });
  // trees on lawns
  for (const poly of ground.lawnPolys) {
    let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9; for (const p of poly) { minx = Math.min(minx, p.x); maxx = Math.max(maxx, p.x); minz = Math.min(minz, p.y); maxz = Math.max(maxz, p.y); }
    const area = (maxx - minx) * (maxz - minz); const n = Math.floor(area / 110);
    for (let i = 0; i < n * 3 && i < 400; i++) {
      const x = rr(minx, maxx), z = rr(minz, maxz);
      if (!ptInPolyV(x, z, poly)) continue;
      if (trees.some(t => Math.hypot(t.x - x, t.z - z) < 6.5)) continue;
      if (blocked(x, z, 1)) continue;
      const r = rand(); trees.push({ type: r < 0.15 ? 'banyan' : r < 0.3 ? 'loc' : 'street', x, z, y: GROUND_Y + 0.12, ry: rand() * 6, s: rr(0.8, 1.25), v: ri(0, 3) });
    }
    // small flower bushes along lawn border
    for (let i = 0; i < poly.length; i += 7) { const p = poly[i]; if (!blocked(p.x, p.y)) add('topiary', mat4(p.x, GROUND_Y + 0.12, p.y, 0, rr(0.7, 1.1))); }
  }
  // trees + benches around Hòa Phong & Tháp Bút & Ngọc Sơn approach
  // ---- building-side sidewalk (outer ring + radials) ----
  const facades = city.facades;
  const palette = [0xc62828, 0x1a1a1a, 0xf0f0f0, 0x1565c0, 0x9e9e9e, 0x6d4c41, 0x2e7d32, 0xd84315];
  facades.forEach((f, i) => {
    const { p, n, t, w } = f;
    const out = (d, s = 0) => new THREE.Vector2(p.x + n.x * d + t.x * s, p.y + n.y * d + t.y * s);
    const ry = yawTo(n.x, n.y);
    if (f.radial && f.s > 110) return;
    // motorbikes parked perpendicular to the facade, front toward shop
    const r = rand();
    if (r < 0.62) {
      const nb = ri(1, Math.floor(w / 0.9));
      for (let k = 0; k < nb; k++) {
        const s = -w / 2 + 0.5 + k * 0.9 + rr(-0.05, 0.05); const a = out(1.4 + (k % 2) * 0.25 + rr(-0.05, 0.1), s);
        add('moto' + ri(0, 7), new THREE.Matrix4().compose(V3(a.x, GROUND_Y, a.y), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry + Math.PI + rr(-0.08, 0.08), rr(0.06, 0.09), 'YXZ')), V3(1, 1, 1)));
      }
    } else if (r < 0.74) {
      // trà đá: low table with stools
      const a = out(1.6, rr(-w / 4, w / 4));
      add('table', mat4(a.x, GROUND_Y, a.y, ry + rr(-0.3, 0.3)));
      for (let k = 0; k < ri(3, 5); k++) { const an = rand() * Math.PI * 2; add('stool' + ri(0, 1), mat4(a.x + Math.cos(an) * rr(0.45, 0.6), GROUND_Y, a.y + Math.sin(an) * rr(0.45, 0.6), rand() * 3)); }
      for (let k = 0; k < ri(0, 4); k++) { const b2 = out(rr(0.5, 1), rr(-w / 2, w / 2)); add('stool' + ri(0, 1), mat4(b2.x, GROUND_Y, b2.y, rand() * 3)); if (rand() < 0.5) { add('stool0', mat4(b2.x, GROUND_Y + 0.06, b2.y, ry)); add('stool0', mat4(b2.x, GROUND_Y + 0.12, b2.y, ry)); } } // stacked
    } else if (r < 0.8) { const a = out(0.9, rr(-w / 3, w / 3)); add('planter', mat4(a.x, GROUND_Y, a.y)); }
    // tree / pole / bin rhythm near kerb
    if (i % 3 === 0) { const a = out(SW_OUT - 0.9, 0); if (!blocked(a.x, a.y, 0)) trees.push({ type: f.radial ? 'streetNW' : 'street', x: a.x, z: a.y, ry: rand() * 6, s: rr(0.75, 1.0), v: ri(0, 2) }); }
    else if (i % 6 === 1) { const a = out(SW_OUT - 0.5, 0); add('pole', mat4(a.x, GROUND_Y, a.y, ry + Math.PI)); f.pole = a; lamps.push(V3(a.x - n.x * 1.8, 7.4, a.y - n.y * 1.8)); }
    if (i % 17 === 5) { const a = out(SW_OUT - 0.6, w / 2 - 0.3); add('binWheel', mat4(a.x, GROUND_Y, a.y, ry)); }
    if (i % 41 === 7) { const a = out(SW_OUT - 0.4, -w / 2 + 0.3); add('hydrant', mat4(a.x, GROUND_Y, a.y)); }
  });
  // ---- overhead cables between consecutive poles & to houses ----
  const cst = new Store(); const cb = new B(cst);
  let prev = null;
  facades.forEach((f) => {
    if (!f.pole) return;
    if (prev && prev.distanceTo(f.pole) < 45) {
      const n = ri(4, 8);
      for (let c = 0; c < n; c++) {
        const ya = rr(6.2, 8.2), yb = rr(6.2, 8.2), sag = rr(0.5, 1.4), ox = rr(-0.5, 0.5);
        const a = V3(prev.x + ox, ya, prev.y), bb = V3(f.pole.x + ox, yb, f.pole.y);
        let last = a;
        for (let s = 1; s <= 8; s++) { const tt = s / 8; const pt = a.clone().lerp(bb, tt); pt.y -= sag * 4 * tt * (1 - tt); cb.rod([last.x, last.y, last.z], [pt.x, pt.y, pt.z], 0.018, 'rough', 0x111111, 3); last = pt; }
      }
      // drop cables into nearby houses
      for (let c = 0; c < 3; c++) { const a = V3(f.pole.x, rr(5.5, 7), f.pole.y); const tgt = V3(f.p.x + f.t.x * rr(-6, 6), rr(4, 7), f.p.y + f.t.y * rr(-6, 6)); const mid = a.clone().lerp(tgt, 0.5); mid.y -= 0.5; cb.rod([a.x, a.y, a.z], [mid.x, mid.y, mid.z], 0.012, 'rough', 0x111111, 3); cb.rod([mid.x, mid.y, mid.z], [tgt.x, tgt.y, tgt.z], 0.012, 'rough', 0x111111, 3); }
    }
    prev = f.pole;
  });
  { const cg = cst.build(M, { name: 'cables', shadows: false }); cg.traverse(o => o.layers.set(1)); scene.add(cg); }

  // ---- special set pieces ----
  // flower bikes near Tháp Bút gate and on the north square
  const nm = ns.nghiMon; const pry = ns.pry;
  add('flowerBike', mat4(nm.x + 3.5, GROUND_Y, nm.z + 5.5, pry + 1.2));
  add('flowerBike', mat4(4, GROUND_Y, -184, 0.4));
  // cyclos waiting by the lake (west side, Lê Thái Tổ)
  for (let i = 0; i < 4; i++) { const fr = roadFrame(2.9 + i * 0.03, -hw + 1.2); add('cyclo', mat4(fr.p.x, 0, fr.p.y, yawTo(fr.t.x, fr.t.y) + Math.PI)); }
  // electric tourist cars at the north (Đinh Tiên Hoàng)
  for (let i = 0; i < 2; i++) { const fr = roadFrame(-1.38 + i * 0.03, -hw + 1.3); add('xeDien', mat4(fr.p.x, 0, fr.p.y, yawTo(fr.t.x, fr.t.y))); }
  // traffic lights & street-name plates at radial mouths
  for (const r of rad) {
    for (const s of [-1, 1]) {
      const a = r.f.p.clone().addScaledVector(r.perp, s * (r.w / 2 + 0.6)).addScaledVector(r.dir, 0.8);
      add('tlight', mat4(a.x, GROUND_Y, a.y, yawTo(-r.dir.x, -r.dir.y)));
    }
    const a = r.f.p.clone().addScaledVector(r.perp, r.w / 2 + 1.4).addScaledVector(r.dir, 3.5);
    const slot = SIGNS.findIndex(sg => sg.street === r.name);
    if (slot >= 0) { const st = new Store(); streetNameSign(new B(st), slot); scene.add(st.instanced(M, [mat4(a.x, GROUND_Y, a.y, yawTo(r.perp.x, r.perp.y) + Math.PI / 2)], { name: 'plate' })); }
  }

  // ---- instantiate ----
  const T = {
    lampHG: lampHoGuom, bench: benchStone, binLake, binWheel, table: teaTable, flowerBike, cyclo, pole: elecPole, tlight: trafficLight, xeDien, hydrant, planter,
    topiary: (b) => { b.sphere(0.5, 0, 0.45, 0, 'leaf', 0x3d6b2a, 10, 8, 1, 0.8, 1); },
    stool0: (b) => stoolPlastic(b, 0xd32f2f), stool1: (b) => stoolPlastic(b, 0x1e88e5),
  };
  for (let i = 0; i < 8; i++) T['moto' + i] = (b) => motorbike(b, palette[i], i % 3 !== 0);
  const g = new THREE.Group(); g.name = 'street';
  const SMALL = /^(moto|stool|table|binWheel|binLake|hydrant|planter|flowerBike|cyclo|xeDien|bench|topiary)/;
  const chunks = [];
  for (const [k, mats] of Object.entries(P)) {
    const st = new Store(); srand(k.length * 31); T[k](new B(st));
    if (!SMALL.test(k)) { g.add(st.instanced(M, mats, { name: k })); continue; }
    // split into spatial cells so far-away / off-screen props are skipped
    const cells = new Map(); const v = new THREE.Vector3();
    for (const m of mats) { v.setFromMatrixPosition(m); const key = Math.floor(v.x / 50) + ',' + Math.floor(v.z / 50); if (!cells.has(key)) cells.set(key, []); cells.get(key).push(m); }
    for (const [key, ms] of cells) {
      const sub = st.instanced(M, ms, { name: k, shadows: k.startsWith('moto') || k === 'cyclo' || k === 'xeDien' });
      const [cx, cz] = key.split(',').map(Number); sub.userData.center = new THREE.Vector3(cx * 50 + 25, 0, cz * 50 + 25);
      sub.traverse(o => o.layers.set(1));
      chunks.push(sub); g.add(sub);
    }
  }
  scene.add(g);
  plantTrees(scene, M, trees);

  // ---- night light pools + dynamic point lights ----
  const pm = new THREE.MeshBasicMaterial({ map: poolTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4, fog: false });
  const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), pm, lamps.length);
  lamps.forEach((l, i) => { const s = l.y > 6 ? 13 : 9; pool.setMatrixAt(i, new THREE.Matrix4().compose(V3(l.x, GROUND_Y + 0.03, l.z), new THREE.Quaternion(), V3(s, 1, s))); });
  pool.frustumCulled = false; pool.renderOrder = 2; scene.add(pool);
  // light spilling from shopfronts onto the sidewalk
  const sm = new THREE.MeshBasicMaterial({ map: poolTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4, fog: false, color: 0xffe6c8 });
  const fronts = facades.filter(f => !(f.radial && f.s > 140));
  const shopPool = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), sm, fronts.length);
  fronts.forEach((f, i) => shopPool.setMatrixAt(i, new THREE.Matrix4().compose(V3(f.p.x + f.n.x * 0.8, GROUND_Y + 0.025, f.p.y + f.n.y * 0.8), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yawTo(f.n.x, f.n.y), 0)), V3(f.w * 1.3, 1, 4.2))));
  shopPool.frustumCulled = false; shopPool.renderOrder = 2; scene.add(shopPool);
  const NL = 8; const pls = []; let lightsOn = false;
  for (let i = 0; i < NL; i++) { const l = new THREE.PointLight(0xffb870, 0, 16, 1.6); l.visible = false; scene.add(l); pls.push(l); }
  let nightNow = 0, tick = 0;
  return {
    lamps,
    setNight(n) { nightNow = n; pm.opacity = n * 0.55; sm.opacity = n * 0.45; },
    update(camera) {
      // distance culling of small props
      const c0 = camera.position; const lim = (140 + c0.y * 1.5) * (this.range ?? 1);
      for (const ch of chunks) ch.visible = c0.y < 160 && Math.hypot(ch.userData.center.x - c0.x, ch.userData.center.z - c0.z) < lim;
      const wantL = nightNow >= 0.05;
      if (wantL !== lightsOn) { lightsOn = wantL; pls.forEach(l => l.visible = wantL); }
      if (!wantL) return;
      if ((tick++ % 15) !== 0) return;
      const c = camera.position; const far = c.y > 120;
      const sorted = lamps.map(l => [l, l.distanceToSquared(c)]).sort((a, b) => a[1] - b[1]);
      pls.forEach((l, i) => { const s = sorted[i]; if (!s || far) { l.intensity = 0; return; } l.position.copy(s[0]).y -= 0.4; l.intensity = nightNow * (s[0].y > 6 ? 60 : 22); });
    },
  };
}
function ptInPolyV(x, z, poly) { let inside = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const xi = poly[i].x, zi = poly[i].y, xj = poly[j].x, zj = poly[j].y; if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) inside = !inside; } return inside; }
