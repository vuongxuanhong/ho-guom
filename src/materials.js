import * as THREE from 'three';
import { canvasTex, noiseFill, fbm, rand, rr, clamp } from './util.js?v=48e1af29';

function std(o) { return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, ...o }); }
function rep(t, s) { t.repeat.set(s, s); return t; }

export function makeMaterials() {
  const T = {};
  // asphalt
  T.asphalt = rep(canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#5a5a5c'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const g = 60 + Math.random() * 70; c.fillStyle = `rgb(${g},${g},${g + 2})`; c.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
    noiseFill(c, w, h, 0, 18, 4);
    // patches
    for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(30,30,32,0.07)'; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 30 + Math.random() * 60, 20 + Math.random() * 40, Math.random() * 3, 0, 7); c.fill(); }
  }), 1 / 6);
  // granite pavers 0.6 x 0.6 (texture = 3.6 m)
  T.paver = rep(canvasTex(768, 768, (c, w, h) => {
    const n = 6, s = w / n;
    for (let y = 0; y < n * 2; y++) for (let x = 0; x < n; x++) {
      const off = (y % 2) * s / 2; const g = 150 + Math.random() * 35;
      c.fillStyle = `rgb(${g + 6},${g},${g - 8})`;
      c.fillRect(x * s + off, y * s / 2, s, s / 2); c.fillRect(x * s + off - w, y * s / 2, s, s / 2);
    }
    c.strokeStyle = 'rgba(50,45,40,0.75)'; c.lineWidth = 3;
    for (let y = 0; y <= n * 2; y++) { c.beginPath(); c.moveTo(0, y * s / 2); c.lineTo(w, y * s / 2); c.stroke(); }
    for (let y = 0; y < n * 2; y++) for (let x = 0; x <= n; x++) { const xx = x * s + (y % 2) * s / 2; c.beginPath(); c.moveTo(xx % w, y * s / 2); c.lineTo(xx % w, (y + 1) * s / 2); c.stroke(); }
    noiseFill(c, w, h, 0, 22, 2);
  }), 1 / 3.6);
  // terracotta sidewalk tiles 0.4 (texture 3.2 m) with grooves
  T.tile = rep(canvasTex(512, 512, (c, w, h) => {
    const n = 8, s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const r = 150 + Math.random() * 30; c.fillStyle = `rgb(${r},${r * 0.48},${r * 0.38})`; c.fillRect(x * s, y * s, s, s);
      c.fillStyle = 'rgba(0,0,0,0.12)'; for (let k = 1; k < 4; k++) { c.fillRect(x * s + k * s / 4 - 1, y * s + 6, 2, s - 12); }
    }
    c.strokeStyle = 'rgba(60,40,30,0.9)'; c.lineWidth = 2.5;
    for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(0, i * s); c.lineTo(w, i * s); c.stroke(); c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, h); c.stroke(); }
    noiseFill(c, w, h, 0, 26, 2);
    // dirt
    for (let i = 0; i < 20; i++) { c.fillStyle = `rgba(40,30,20,${Math.random() * 0.12})`; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 5 + Math.random() * 30, 0, 7); c.fill(); }
  }), 1 / 3.2);
  T.grass = rep(canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#5d7d35'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) { const g = Math.random(); c.fillStyle = `rgba(${60 + g * 70},${100 + g * 70},${30 + g * 30},0.6)`; c.fillRect(Math.random() * w, Math.random() * h, 1, 2 + Math.random() * 3); }
    noiseFill(c, w, h, 0, 30, 5);
  }), 1 / 4);
  T.plaster = rep(canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#e8e4dc'; c.fillRect(0, 0, w, h);
    noiseFill(c, w, h, 0, 22, 3);
    // rain streaks
    for (let i = 0; i < 70; i++) { const x = Math.random() * w, y = Math.random() * h; const g = c.createLinearGradient(x, y, x, y + 120); g.addColorStop(0, 'rgba(70,70,60,0.18)'); g.addColorStop(1, 'rgba(70,70,60,0)'); c.fillStyle = g; c.fillRect(x, y, 2 + Math.random() * 6, 120); }
  }), 1 / 4);
  T.mossy = rep(canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#d8ccae'; c.fillRect(0, 0, w, h);
    const img = c.getImageData(0, 0, w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; const n = fbm(x / 60, y / 25, 5); const m = clamp((n - 0.55) * 2.2, 0, 0.55);
      d[i] = d[i] * (1 - m) + 95 * m; d[i + 1] = d[i + 1] * (1 - m) + 100 * m; d[i + 2] = d[i + 2] * (1 - m) + 70 * m;
      const k = (Math.random() - 0.5) * 22; d[i] += k; d[i + 1] += k; d[i + 2] += k;
    }
    c.putImageData(img, 0, 0);
    for (let i = 0; i < 60; i++) { const x = Math.random() * w, y = Math.random() * h; const g = c.createLinearGradient(x, y, x, y + 90); g.addColorStop(0, 'rgba(50,55,40,0.3)'); g.addColorStop(1, 'rgba(50,55,40,0)'); c.fillStyle = g; c.fillRect(x, y, 3 + Math.random() * 5, 90); }
  }), 1 / 3);
  T.stone = rep(canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#9a968e'; c.fillRect(0, 0, w, h); noiseFill(c, w, h, 0, 40, 1.5);
    for (let i = 0; i < 4000; i++) { const g = Math.random() * 255; c.fillStyle = `rgba(${g},${g},${g},0.25)`; c.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
  }), 1 / 2);
  T.brick = rep(canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#8a8178'; c.fillRect(0, 0, w, h);
    const bh = 16, bw = 48;
    for (let y = 0; y < h / bh; y++) for (let x = -1; x < w / bw + 1; x++) {
      const r = 120 + Math.random() * 50; c.fillStyle = `rgb(${r},${r * 0.55},${r * 0.42})`;
      c.fillRect(x * bw + (y % 2) * bw / 2 + 1.5, y * bh + 1.5, bw - 3, bh - 3);
    }
    noiseFill(c, w, h, 0, 25, 2);
  }), 1 / 2);
  T.roof = rep(canvasTex(512, 512, (c, w, h) => {
    // fish-scale clay tiles (ngói vảy cá) rows
    c.fillStyle = '#5c2c1c'; c.fillRect(0, 0, w, h);
    const s = 32;
    for (let y = 0; y < h / (s * 0.5) + 1; y++) for (let x = -1; x < w / s + 1; x++) {
      const cx = x * s + (y % 2) * s / 2, cy = y * s * 0.5; const r = 140 + Math.random() * 40;
      c.fillStyle = `rgb(${r},${r * 0.45},${r * 0.3})`; c.beginPath(); c.arc(cx, cy, s * 0.52, 0, Math.PI); c.fill();
      c.strokeStyle = 'rgba(40,15,10,0.5)'; c.lineWidth = 2; c.stroke();
    }
    noiseFill(c, w, h, 0, 30, 3);
    for (let i = 0; i < 25; i++) { c.fillStyle = `rgba(40,45,30,${Math.random() * 0.3})`; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 10 + Math.random() * 40, 0, 7); c.fill(); }
  }), 1 / 2.5);
  T.corr = rep(canvasTex(256, 256, (c, w, h) => { // corrugated sheet
    for (let x = 0; x < w; x++) { const v = 150 + 60 * Math.sin(x / w * Math.PI * 16); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x, 0, 1, h); }
    noiseFill(c, w, h, 0, 30, 2);
  }), 1 / 2);
  T.bark = rep(canvasTex(256, 512, (c, w, h) => {
    c.fillStyle = '#5a4a3c'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) { const x = Math.random() * w; c.strokeStyle = `rgba(${30 + Math.random() * 40},${25 + Math.random() * 30},20,0.6)`; c.lineWidth = 1 + Math.random() * 3; c.beginPath(); c.moveTo(x, 0); let xx = x; for (let y = 0; y < h; y += 20) { xx += (Math.random() - 0.5) * 6; c.lineTo(xx, y); } c.stroke(); }
    noiseFill(c, w, h, 0, 30, 1);
  }), 1);
  T.wood = rep(canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#b08860'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) { c.fillStyle = `rgba(90,60,30,${Math.random() * 0.25})`; c.fillRect(0, y, w, 1 + Math.random() * 2); }
    noiseFill(c, w, h, 0, 20, 2);
  }), 1);
  T.leaf = rep(canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#6f6f6f'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) { const g = 40 + Math.random() * 215; c.fillStyle = `rgb(${g},${g},${g})`; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 3 + Math.random() * 3, 1.5 + Math.random() * 2, Math.random() * 3, 0, 7); c.fill(); }
  }), 3);

  T.leafCard = canvasTex(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.pow(Math.random(), 0.7) * 110;
      const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r; const g = 120 + Math.random() * 135;
      c.fillStyle = `rgb(${g},${g},${g})`; c.beginPath(); c.ellipse(x, y, 9 + Math.random() * 6, 4 + Math.random() * 3, Math.random() * 3, 0, 7); c.fill();
    }
  }, { repeat: false });
  T.strand = canvasTex(64, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    for (let k = 0; k < 3; k++) { const x0 = 12 + k * 20; c.strokeStyle = 'rgba(120,110,90,0.9)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + 3, h); c.stroke();
      for (let y = 4; y < h - 4; y += 7) { const g = 140 + Math.random() * 115; c.fillStyle = `rgb(${g},${g},${g})`; c.beginPath(); c.ellipse(x0 + (Math.random() - 0.5) * 8, y, 2.5, 6, (Math.random() - 0.5) * 1.2, 0, 7); c.fill(); } }
  }, { repeat: false });
  const M = {};
  M.std = std({});
  M.rough = std({ roughness: 1 });
  M.metal = std({ roughness: 0.45, metalness: 0.7 });
  M.paint = std({ roughness: 0.35, metalness: 0.15 }); // vehicles / lacquer
  M.plastic = std({ roughness: 0.5 });
  M.chrome = std({ roughness: 0.15, metalness: 1 });
  M.glass = new THREE.MeshStandardMaterial({ color: 0x9ab0b8, roughness: 0.08, metalness: 0.35, vertexColors: true });
  M.asphalt = std({ map: T.asphalt, roughness: 0.95 });
  M.paver = std({ map: T.paver, roughness: 0.9 });
  M.tile = std({ map: T.tile, roughness: 0.9 });
  M.grass = std({ map: T.grass, roughness: 1 });
  M.plaster = std({ map: T.plaster, roughness: 0.92 });
  M.mossy = std({ map: T.mossy, roughness: 0.95 });
  M.stone = std({ map: T.stone, roughness: 0.85 });
  M.brick = std({ map: T.brick, roughness: 0.95 });
  M.roof = std({ map: T.roof, roughness: 0.9 });
  M.corr = std({ map: T.corr, roughness: 0.6, metalness: 0.3 });
  M.bark = std({ map: T.bark, roughness: 1 });
  M.wood = std({ map: T.wood, roughness: 0.75 });
  M.leaf = std({ map: T.leaf, roughness: 0.9 });
  M.leafDS = std({ map: T.leaf, roughness: 0.9, side: THREE.DoubleSide, alphaTest: 0.5 });
  M.leafCard = std({ map: T.leafCard, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 });
  M.leafStrand = std({ map: T.strand, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85 });
  M.cloth = std({ roughness: 1, side: THREE.DoubleSide });
  M.line = std({ roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  M.line.userData.noShadow = true;
  // emissive parts driven by night factor
  M.bulb = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xffffff, emissive: 0xffd9a0, emissiveIntensity: 0.0, roughness: 0.3 });
  M.bulb.userData.noShadow = true;
  M.winLit = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x6a6a60, emissive: 0xffc070, emissiveIntensity: 0, roughness: 0.2, metalness: 0.2 });
  M.winDark = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x3a4246, roughness: 0.15, metalness: 0.4 });
  M.ledRed = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x882020, emissive: 0xff3020, emissiveIntensity: 0, roughness: 0.4 });
  M.ledRed.userData.noShadow = true;
  M.uplight = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xffffff, emissive: 0xfff0c0, emissiveIntensity: 0, roughness: 0.6 });
  return { M, T };
}

// set night factor on materials (0 day .. 1 night)
export function applyNight(M, n) {
  M.bulb.emissiveIntensity = 0.15 + n * 4.0;
  M.winLit.emissiveIntensity = n * 1.35;
  M.ledRed.emissiveIntensity = n * 3.0;
  M.uplight.emissiveIntensity = n * 0.9;
  if (M.sign) M.sign.emissiveIntensity = n * 0.9;
}
