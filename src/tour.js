// Guided tour: lake glide, the bridge and Ngọc Sơn, then a ride round the lake road with detours
// into Tràng Tiền, Nhà Thờ and Hàng Đào. Camera path = Catmull-Rom through waypoints, resampled per metre;
// look targets are either "ahead on the path" or a fixed point of interest, blended smoothly.
import * as THREE from 'three';
import { roadPt, RADIALS, ROAD } from './layout.js?v=48e1af29';
import { radialGeom } from './ground.js?v=48e1af29';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildTour(lm) {
  const ns = lm.ns, R = lm.reserve;
  const W = [];
  const wp = (p, o = {}) => W.push({ p, ...o });
  const LANE = 2.4, EYE = 2.3;
  const ring = (th, off = LANE, h = EYE) => { const q = roadPt(th, off); return V(q.x, h, q.y); };
  const rad = name => radialGeom(RADIALS.find(r => r.name === name));
  const street = (name, k, h = EYE) => { const g = rad(name); return V(g.f.p.x + g.dir.x * k, h, g.f.p.y + g.dir.y * k); };
  const drive = (th0, th1, step = 0.07, o = {}) => { const n = Math.max(1, Math.round(Math.abs(th1 - th0) / step)); for (let i = 0; i <= n; i++) wp(ring(th0 + (th1 - th0) * i / n), i === 0 ? o : { v: o.v }); };
  const angOf = (x, z) => Math.atan2(z - ROAD.cz, x - ROAD.cx);

  // ---- A. from the whole board down to Tháp Rùa
  wp(V(330, 420, 560), { v: 70, look: V(0, -10, 0), cap: 'Sa bàn Hồ Gươm' });
  wp(V(140, 170, 250), { v: 55 });
  wp(V(20, 34, 80), { v: 24, look: V(-8, 6, 18) });
  wp(V(-6, 9, 44), { v: 9, cap: 'Tháp Rùa' });
  wp(V(-30, 6, 26), { v: 6 });
  wp(V(-28, 6, -4), { v: 7 });
  // ---- B. north over the water to the bridge
  wp(V(0, 5, -42), { v: 9, look: null });
  wp(V(30, 5, -70), { v: 7, look: V(20, 2, -99), cap: 'Cầu Thê Húc' });
  wp(V(28, 10, -88), { v: 5, look: V(ns.ic.x, 4, ns.ic.y), cap: 'Đền Ngọc Sơn' });
  wp(V(16, 13, -112), { v: 6 });
  wp(V(-10, 15, -124), { v: 6 });
  wp(V(-36, 15, -100), { v: 6 });
  wp(V(-28, 13, -62), { v: 7 });
  // ---- C. Đài Nghiên, Tháp Bút, out through the gate
  const tb = ns.thapBut, nm = ns.nghiMon, dn = ns.daiNghien;
  wp(V(18, 11, -72), { v: 7, look: V(tb.x, 8, tb.z), cap: 'Tháp Bút · Đài Nghiên' });
  wp(V((dn.x + tb.x) / 2 - 6, 10, (dn.z + tb.z) / 2 + 12), { v: 5 });
  wp(V(nm.x - 2, 6, nm.z + 8), { v: 5, look: V(nm.x, 3, nm.z) });
  const thNM = angOf(nm.x, nm.z);
  wp(ring(thNM - 0.04, LANE, 3.5), { v: 6, look: null });
  // ---- D. Đinh Tiên Hoàng, south along the east shore
  drive(thNM + 0.04, 1.0, 0.07, { v: 8, cap: 'Phố Đinh Tiên Hoàng' });
  // glances (attach to the nearest driven waypoint)
  const glance = (th, o) => { let best = null, bd = 1e9; for (const w of W) { if (w.p.y !== EYE) continue; const d = Math.abs(angOf(w.p.x, w.p.z) - th); if (d < bd) { bd = d; best = w; } } Object.assign(best, o); };
  glance(0.08, { look: V(106, 12, 34), cap: 'Bưu điện Hà Nội' });
  glance(0.3, { look: null });
  glance(0.62, { look: V(68, 7, 32), cap: 'Tháp Hòa Phong' });
  glance(0.86, { look: null });
  // ---- E. into Tràng Tiền, up over the roofs, back down onto the south road
  wp(ring(1.1, 4), { v: 6 });
  wp(street('Tràng Tiền', 8), { v: 6, cap: 'Phố Tràng Tiền' });
  wp(street('Tràng Tiền', 34), { v: 6 });
  wp(street('Tràng Tiền', 58, 6), { v: 8 });
  wp(street('Tràng Tiền', 78, 30), { v: 16, look: V(-8, 0, 20) });
  { const q = roadPt(1.42, 55); wp(V(q.x, 48, q.y), { v: 22 }); }
  { const q = roadPt(1.7, 20); wp(V(q.x, 26, q.y), { v: 16 }); }
  wp(ring(1.84, LANE, 6), { v: 9, look: null });
  // ---- F. Lê Thái Tổ along the west shore, into Nhà Thờ
  drive(1.92, 2.96, 0.07, { v: 8, cap: 'Phố Lê Thái Tổ' });
  wp(ring(3.03, 0), { v: 6 });
  glance(2.72, { look: ring(2.95, -ROAD.w / 2 + 1.2, 1), cap: 'Xích lô chờ khách' });
  glance(2.95, { look: null });
  wp(ring(3.08, -1.5), { v: 5 });
  wp(street('Nhà Thờ', -2), { v: 5 });
  wp(street('Nhà Thờ', 4), { v: 5 });
  wp(street('Nhà Thờ', 10), { v: 6, cap: 'Phố Nhà Thờ' });
  wp(street('Nhà Thờ', 30), { v: 5 });
  wp(street('Nhà Thờ', 26, 4), { v: 5 });
  wp(street('Nhà Thờ', 34, 15), { v: 5, look: V(-154, 12, 32), cap: 'Nhà thờ Lớn' });
  wp(V(-110, 28, 16), { v: 4 });
  wp(V(-113, 27, 27), { v: 2 });
  wp(V(-115, 27, 31), { v: 1.5 });
  // ---- G. over the roofs to Thủy Tạ, back onto the road, into Hàng Đào
  wp(V(-118, 30, 30), { v: 10 });
  const tt = R[0]; const tdir = V(-tt.x, 0, -tt.z).normalize();
  { const q = roadPt(-2.4, -10); wp(V(q.x, 30, q.y), { v: 20, look: V(tt.x, 3, tt.z) }); }
  wp(V(tt.x + tdir.x * 40 - 8, 9, tt.z + tdir.z * 40 + 6), { v: 9, cap: 'Nhà Thủy Tạ' });
  wp(V(tt.x + tdir.x * 30 + 10, 8, tt.z + tdir.z * 30 - 4), { v: 5 });
  wp(V(tt.x + tdir.x * 24 + 22, 24, tt.z + tdir.z * 24 - 8), { v: 5, look: V(20, 1, -196), cap: 'Quảng trường Đông Kinh Nghĩa Thục' });
  wp(ring(-1.97, 0, 17), { v: 5 });
  wp(ring(-1.91, 0, 6), { v: 5, look: null });
  wp(ring(-1.84, 0), { v: 5 });
  wp(street('Hàng Đào', -5), { v: 5 });
  wp(street('Hàng Đào', 2), { v: 5 });
  wp(street('Hàng Đào', 10), { v: 6, cap: 'Phố cổ · Hàng Đào' });
  wp(street('Hàng Đào', 36), { v: 6 });
  wp(street('Hàng Đào', 62, 4), { v: 8 });
  // ---- H. rise and pull back to the whole board
  wp(street('Hàng Đào', 80, 40), { v: 22, look: V(0, -10, -20) });
  wp(V(-260, 300, -120), { v: 60 });
  wp(V(330, 420, 560), { v: 50, look: V(0, -10, 0), cap: 'Hồ Gươm · Hà Nội' });

  // ---- sample
  const curve = new THREE.CatmullRomCurve3(W.map(w => w.p), false, 'centripetal', 0.5);
  const n = W.length - 1, FINE = n * 60;
  const P = [], SP = [], LK = [], CAP = [];
  let look = null, prev = null, acc = 0;
  const looks = W.map(w => { if ('look' in w) look = w.look; return look; });
  for (let i = 0; i <= FINE; i++) {
    const u = i / FINE, seg = Math.min(n - 1, Math.floor(u * n)), f = u * n - seg;
    const p = curve.getPoint(u);
    if (prev) acc += p.distanceTo(prev);
    if (!prev || acc >= 1 || i === FINE) {
      P.push(p); SP.push(THREE.MathUtils.lerp(W[seg].v, W[seg + 1].v, f)); LK.push(looks[seg]);
      acc = 0;
    }
    const k = Math.round(u * n); if (Math.abs(u * n - k) < 0.5 / 60 && W[k].cap && !W[k]._c) { W[k]._c = 1; CAP.push({ i: P.length - 1, text: W[k].cap }); }
    prev = p;
  }
  const N = P.length;
  // targets: ahead or point of interest, then smoothed
  const T0 = P.map((p, i) => LK[i] ? LK[i].clone() : P[Math.min(N - 1, i + 16)].clone().setY(P[Math.min(N - 1, i + 16)].y - 0.35));
  const TG = [], WIN = 18;
  for (let i = 0; i < N; i++) { const s = V(0, 0, 0); let c = 0; for (let k = -WIN; k <= WIN; k++) { const j = Math.min(N - 1, Math.max(0, i + k)); s.add(T0[j]); c++; } TG.push(s.divideScalar(c)); }
  // a target must not sit on top of the camera (looking straight down feels like a glitch)
  for (let i = 0; i < N; i++) { const d = TG[i].clone().sub(P[i]); if (d.length() < 6) TG[i].copy(P[i]).addScaledVector(d.normalize(), 6); }
  // time per sample (smoothed speed)
  const TM = [0];
  for (let i = 1; i < N; i++) { let s = 0, c = 0; for (let k = -10; k <= 10; k++) { const j = Math.min(N - 1, Math.max(0, i + k)); s += SP[j]; c++; } TM.push(TM[i - 1] + P[i].distanceTo(P[i - 1]) / (s / c)); }
  const duration = TM[N - 1];

  function at(time, outP, outT) {
    time = THREE.MathUtils.clamp(time, 0, duration);
    let lo = 0, hi = N - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (TM[m] <= time) lo = m; else hi = m; }
    const f = TM[hi] > TM[lo] ? (time - TM[lo]) / (TM[hi] - TM[lo]) : 0;
    outP.lerpVectors(P[lo], P[hi], f); outT.lerpVectors(TG[lo], TG[hi], f);
    let cap = null; for (const c of CAP) if (c.i <= lo) cap = c;
    return cap ? { text: cap.text, age: time - TM[cap.i] } : null;
  }
  return { duration, at, captions: CAP.map(c => ({ text: c.text, t: TM[c.i] })) };
}
