import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { Water } from 'three/addons/objects/Water.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makeMaterials, applyNight } from './materials.js?v=db73b1e1';
import { buildGround } from './ground.js?v=db73b1e1';
import { buildLandmarks } from './landmarks.js?v=db73b1e1';
import { makeSignAtlas, makeFacadeMats } from './signs.js?v=db73b1e1';
import { plantTrees } from './trees.js?v=db73b1e1';
import { buildStreet } from './street.js?v=db73b1e1';
import { Sound } from './audio.js?v=db73b1e1';
import { buildCity } from './buildings.js?v=db73b1e1';
import { buildTour } from './tour.js?v=db73b1e1';
import { lakePts, WATER_Y, BOARD } from './layout.js?v=db73b1e1';
import { clamp, lerp, smooth, fbm } from './util.js?v=db73b1e1';

const params = new URLSearchParams(location.search);
const SHOT = params.has('shot');

// ---------- quality tiers ----------
// 3 high · 2 medium · 1 low · 0 lowest. Starts from a guess based on the GPU, then steps down while frames are slow.
const GPU = (() => { try { const gl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl'); const ext = gl.getExtension('WEBGL_debug_renderer_info'); return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch (e) { return ''; } })();
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|microsoft basic/i.test(GPU);
const IGPU = /intel|uhd|iris|mali|adreno|powervr|apple|radeon\(tm\) graphics|vega \d+ graphics/i.test(GPU) && !/nvidia|geforce|rtx|gtx|radeon rx|arc a/i.test(GPU);
const qParam = params.get('q');
let QUALITY = qParam !== null ? +qParam : SOFTWARE ? 0 : IGPU ? 1 : 3;
const qAuto = qParam === null && localStorage.getItem('hg-q') === null;
if (qParam === null && localStorage.getItem('hg-q') !== null) QUALITY = +localStorage.getItem('hg-q');
const renderer = new THREE.WebGLRenderer({ antialias: QUALITY >= 1 && !SOFTWARE, preserveDrawingBuffer: SHOT, powerPreference: 'high-performance' });
// phones: touch + small screen → render at 1× and lighter shadows; the fps check below lowers it further if needed
const MOBILE = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900;
const PR_OF = [0.55, 0.8, 1, 1.5];
let PR = Math.min(devicePixelRatio, MOBILE ? 1 : 1.5, PR_OF[QUALITY]); renderer.setPixelRatio(PR);
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 6000);
camera.position.set(260, 380, 520); camera.layers.enable(1);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0); controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.495;

const { M, T } = makeMaterials();
window.M = M;

// ---------- sky & lights ----------
const sky = new Sky(); sky.scale.setScalar(4500); scene.add(sky);
const su = sky.material.uniforms;
su.skyGain = { value: 0.5 };
sky.material.fragmentShader = ('uniform float skyGain;\n' + sky.material.fragmentShader).replace('gl_FragColor = vec4( texColor, 1.0 );', 'gl_FragColor = vec4( texColor * skyGain, 1.0 );');
su.rayleigh.value = 1.3; su.mieCoefficient.value = 0.006; su.mieDirectionalG.value = 0.85;
const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.castShadow = true; sun.shadow.mapSize.set(MOBILE ? 1024 : 2048, MOBILE ? 1024 : 2048); sun.shadow.autoUpdate = false; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x6a5a40, 0.9); scene.add(hemi);
const moonLight = new THREE.DirectionalLight(0x8090c0, 0); scene.add(moonLight);
// stars
const starGeo = new THREE.BufferGeometry(); { const p = []; for (let i = 0; i < 2500; i++) { const u = Math.random(), v = Math.random() * 0.9 + 0.08; const th = u * Math.PI * 2, ph = Math.acos(1 - v); p.push(3000 * Math.sin(ph) * Math.cos(th), 3000 * Math.cos(ph), 3000 * Math.sin(ph) * Math.sin(th)); } starGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); }
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
scene.add(stars);
const nightDome = new THREE.Mesh(new THREE.SphereGeometry(4000, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
  uniforms: { k: { value: 0 } },
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform float k; varying vec3 vP; void main(){ float h = clamp(vP.y,0.,1.); vec3 top = vec3(0.012,0.02,0.055); vec3 hor = vec3(0.11,0.09,0.13); vec3 c = mix(hor, top, pow(h,0.45)); c = mix(vec3(0.01,0.012,0.02), c, smoothstep(-0.08, 0.02, vP.y)); gl_FragColor = vec4(c, k); }'
}));
scene.add(nightDome);
scene.fog = new THREE.Fog(0xc8d4dc, 900, 4200);
// studio floor under the diorama table
const floor = new THREE.Mesh(new THREE.CircleGeometry(3500, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6e6252, roughness: 0.9 }));
floor.position.y = -17.5; floor.receiveShadow = true; scene.add(floor);

// ---------- water ----------
function waterNormals() {
  const S = 256, data = new Uint8Array(S * S * 4);
  const W = []; for (let i = 0; i < 40; i++) { const k = Math.round((Math.random() - 0.5) * 2 * (2 + i * 0.6)), l = Math.round((Math.random() - 0.5) * 2 * (2 + i * 0.6)); if (!k && !l) continue; W.push([k, l, Math.random() * 6.28, 1 / Math.hypot(k, l)]); }
  const h = (x, y) => { let v = 0; for (const [k, l, ph, a] of W) v += a * Math.sin(2 * Math.PI * (k * x + l * y) / S + ph); return v * 0.12; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = h((x + 1) % S, y) - h((x - 1 + S) % S, y), dy = h(x, (y + 1) % S) - h(x, (y - 1 + S) % S);
    const n = new THREE.Vector3(-dx * 2.2, -dy * 2.2, 1).normalize(); const i = (y * S + x) * 4;
    data[i] = (n.x * 0.5 + 0.5) * 255; data[i + 1] = (n.y * 0.5 + 0.5) * 255; data[i + 2] = (n.z * 0.5 + 0.5) * 255; data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const lakeShape = new THREE.Shape(lakePts.map(p => new THREE.Vector2(p.x, -p.y)));
const water = new Water(new THREE.ShapeGeometry(lakeShape, 1), {
  textureWidth: 512, textureHeight: 512, waterNormals: waterNormals(),
  sunDirection: new THREE.Vector3(), sunColor: 0xffffff, waterColor: 0x3d5a3a, distortionScale: 0.6, fog: true,
});
water.rotation.x = -Math.PI / 2; water.position.y = WATER_Y;
water.material.uniforms.size.value = 1.6;
water.material.fragmentShader = water.material.fragmentShader.replace('float reflectance = 0.02 + 0.98 * ( oneMinusTheta2 * oneMinusTheta2 * oneMinusTheta );', 'float reflectance = 0.06 + 0.5 * ( oneMinusTheta2 * oneMinusTheta2 * oneMinusTheta );');
scene.add(water);
// cheap water for low tiers: no mirror pass (that pass re-renders the whole city every frame)
const waterLite = new THREE.Mesh(water.geometry, new THREE.MeshStandardMaterial({ color: 0x3d5a3a, roughness: 0.12, metalness: 0.0, normalMap: water.material.uniforms.normalSampler.value, normalScale: new THREE.Vector2(0.25, 0.25), envMapIntensity: 1.4 }));

// medium tier: refresh the mirror every other frame only
const mirrorRender = water.onBeforeRender; let mirrorTick = 0;
water.onBeforeRender = function (...a) { if (QUALITY >= 3 || (mirrorTick++ & 1) === 0) mirrorRender.apply(this, a); };
waterLite.rotation.copy(water.rotation); waterLite.position.copy(water.position); waterLite.visible = false; waterLite.receiveShadow = true; scene.add(waterLite);

// ---------- content ----------
const t0 = performance.now();
const ground = buildGround(scene, M);
makeSignAtlas(M);
makeFacadeMats(M);
const lm = buildLandmarks(scene, M, ground);
const city = buildCity(scene, M, ground, lm);
const street = buildStreet(scene, M, ground, lm, city);
console.log('build ms', Math.round(performance.now() - t0));

// ---------- quality apply ----------
let shadowEvery = 1, shadowFrame = 0, lastMove = 0;
function applyQuality(q) {
  QUALITY = Math.max(0, Math.min(3, q));
  PR = Math.min(devicePixelRatio, MOBILE ? 1 : 1.5, PR_OF[QUALITY]); renderer.setPixelRatio(PR); composer.setPixelRatio(PR); composer.setSize(innerWidth, innerHeight);
  const mirror = QUALITY >= 2; water.visible = mirror; waterLite.visible = !mirror;
  const wantShadow = QUALITY >= 1;
  if (sun.castShadow !== wantShadow) { sun.castShadow = wantShadow; scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); }
  const sm = QUALITY >= 3 ? 2048 : QUALITY === 2 ? 2048 : 1024; const sm2 = MOBILE ? Math.min(sm, 1024) : sm;
  if (sun.shadow.mapSize.x !== sm2) { sun.shadow.mapSize.set(sm2, sm2); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  sun.shadow.needsUpdate = true;
  shadowEvery = QUALITY >= 3 ? 1 : QUALITY === 2 ? 4 : 0; // 0 = only when the camera rests
  useComposer = QUALITY >= 2;
  if (street) street.range = QUALITY >= 2 ? 1 : QUALITY === 1 ? 0.6 : 0.4; // small props (motorbikes, stools…) drawn nearer only
  if (qSel) qSel.value = qAuto ? 'auto' : String(QUALITY);
}
let useComposer = true, qSel = null;

// ---------- post ----------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.5, 0.5, 0.92);
if (!params.has('nobloom')) composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------- time of day ----------
// tod: 0..1  (0.25 = 6h sunrise, 0.5 noon, 0.75 = 18h sunset)
const env = { tod: 0.4, night: 0 };
const sound = new Sound();
const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null, lastEnvTod = -1;
const sunDir = new THREE.Vector3();
function setTod(tod, force = false) {
  env.tod = ((tod % 1) + 1) % 1;
  const ang = (env.tod - 0.25) * Math.PI * 2; // 0 at sunrise
  const elev = Math.sin(ang) * 68 * Math.PI / 180;
  const az = Math.PI * 0.5 + (env.tod - 0.5) * Math.PI * 1.6; // east -> south -> west
  sunDir.set(Math.cos(elev) * Math.cos(az + Math.PI), Math.sin(elev), Math.cos(elev) * Math.sin(az)).normalize();
  // night factor from sun elevation
  const e = sunDir.y;
  const night = clamp((0.12 - e) / 0.22, 0, 1); env.night = night;
  su.sunPosition.value.copy(sunDir);
  const dusk = clamp(1 - Math.abs(e - 0.05) / 0.25, 0, 1);
  sun.color.setHSL(0.09, 0.6 * dusk + 0.1, 0.62 + 0.3 * (1 - dusk));
  sun.intensity = clamp(e * 8, 0, 1) * 2.6;
  hemi.intensity = lerp(0.7, 0.22, night);
  hemi.color.setRGB(lerp(0.75, 0.35, night), lerp(0.85, 0.42, night), lerp(1, 0.75, night));
  hemi.groundColor.setRGB(lerp(0.42, 0.3, night), lerp(0.36, 0.2, night), lerp(0.26, 0.12, night));
  moonLight.intensity = night * 0.35; moonLight.position.set(-300, 500, 200);
  stars.material.opacity = night;
  nightDome.material.uniforms.k.value = night * 0.97;
  scene.fog.color.setRGB(lerp(0.78, 0.04, night), lerp(0.83, 0.045, night), lerp(0.86, 0.08, night));
  renderer.toneMappingExposure = lerp(0.7, 1.0, night);
  water.material.uniforms.sunDirection.value.copy(night > 0.5 ? new THREE.Vector3(-0.4, 0.6, 0.3).normalize() : sunDir);
  water.material.uniforms.sunColor.value.setRGB(lerp(1, 0.25, night), lerp(0.95, 0.25, night), lerp(0.9, 0.35, night));
  { const k = 0.2 + 0.8 * clamp(e * 4, 0, 1); water.material.uniforms.waterColor.value.setRGB(lerp(0.2 * k, 0.012, night), lerp(0.42 * k, 0.03, night), lerp(0.18 * k, 0.025, night)); }
  bloom.strength = lerp(0.05, 0.8, night); bloom.threshold = lerp(6, 1.0, night); bloom.enabled = night > 0.05;
  applyNight(M, night);
  if (street && street.setNight) street.setNight(night);
  if (lm && lm.setNight) lm.setNight(night);
  if (force || Math.abs(env.tod - lastEnvTod) > 0.01) {
    // environment map from sky (day) or dark (night)
    sky.visible = true; stars.visible = false; nightDome.visible = true;
    const envScene = new THREE.Scene(); const sk = sky.clone(); envScene.add(sk);
    const dome = nightDome.clone(); envScene.add(dome);
    if (envRT) envRT.dispose();
    envRT = pmrem.fromScene(envScene, 0, 1, 5000);
    if (!params.has('noenv')) scene.environment = envRT.texture; scene.environmentIntensity = lerp(0.35, 0.1, night);
    stars.visible = true;
    lastEnvTod = env.tod;
  }
}
// ---------- real clock ----------
// The viewer's clock drives the sun: compute the real solar elevation over Hà Nội (21°N, 105.85°E, UTC+7)
// for that date and time, then put the scene's sun at the same height (+5°, because the scene starts to
// darken while the sun is still ~7° up, whereas the real sky is bright until sunset).
const LAT = 21.03 * Math.PI / 180, R2D = 180 / Math.PI;
function sunTimes(d) {
  const doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
  const decl = 23.44 / R2D * Math.sin(2 * Math.PI * (284 + doy) / 365);
  const h0 = Math.acos(clamp((Math.sin(-0.83 / R2D) - Math.sin(LAT) * Math.sin(decl)) / (Math.cos(LAT) * Math.cos(decl)), -1, 1));
  const half = h0 / Math.PI * 12; // hours from solar noon to sunset
  const B = 2 * Math.PI * (doy - 81) / 364, eot = (9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B)) / 60;
  const noon = 12 + (105 - 105.85) / 15 - eot; // UTC+7 meridian is 105°E
  return { rise: noon - half, set: noon + half, noon, decl };
}
const clockOffset = (() => { const t = params.get('t'); if (!t) return 0; const [h, m = 0] = t.split(':').map(Number); const n = new Date(); return ((h * 60 + m) - (n.getHours() * 60 + n.getMinutes() + n.getSeconds() / 60)) * 6e4; })();
const now = () => new Date(Date.now() + clockOffset);
function sunElev(d = now()) {
  const h = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
  const { noon, decl } = sunTimes(d); const H = (h - noon) * 15 / R2D;
  return { e: Math.asin(Math.sin(LAT) * Math.sin(decl) + Math.cos(LAT) * Math.cos(decl) * Math.cos(H)) * R2D, pm: h > noon };
}
function clockTod(d = now()) {
  const { e, pm } = sunElev(d);
  const a = Math.asin(clamp((e + 5) / 68, -1, 1)) / (2 * Math.PI); // scene: elevation = 68° · sin(2π(tod − 0.25))
  return pm ? 0.75 - a : 0.25 + a;
}
let realTime = !SHOT, lastClock = 0;
setTod(realTime ? clockTod() : 0.4, true);

// shadow camera follows the view target; tighter when close
function fitShadow() {
  const tgt = controls.target; const dist = camera.position.distanceTo(tgt);
  const ext = clamp(dist * 0.9, 25, 330);
  const c = sun.shadow.camera; c.left = -ext; c.right = ext; c.top = ext; c.bottom = -ext; c.near = 1; c.far = 2000;
  c.updateProjectionMatrix();
  const snap = ext * 2 / 2048; const tx = Math.round(tgt.x / snap) * snap, tz = Math.round(tgt.z / snap) * snap;
  sun.target.position.set(tx, 0, tz);
  const d = sunDir.y > 0.02 ? sunDir : new THREE.Vector3(0.3, 1, 0.2).normalize();
  sun.position.set(tx + d.x * 800, d.y * 800, tz + d.z * 800);
  const key = tx.toFixed(2) + ',' + tz.toFixed(2) + ',' + ext.toFixed(1) + ',' + d.x.toFixed(3) + d.y.toFixed(3);
  if (key !== fitShadow.key) { fitShadow.key = key; fitShadow.dirty = true; lastMove = performance.now(); }
  if (fitShadow.dirty && sun.castShadow) {
    shadowFrame++;
    const go = shadowEvery ? shadowFrame % shadowEvery === 0 : performance.now() - lastMove > 200;
    if (go) { fitShadow.dirty = false; sun.shadow.needsUpdate = true; }
  }
}

// ---------- camera flight ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const VIEWS = {
  full: { p: V(330, 420, 560), t: V(0, -10, 0) },
  sky: { p: V(0, 30, 400), t: V(0, 120, -400) },
  top: { p: V(0, 900, 1), t: V(0, 0, 0) },
  topLake: { p: V(-10, 260, 20), t: V(-10, 0, 19.9) },
  rua: { p: V(-40, 25, 70), t: V(-8, 5, 18) },
  bridge: { p: V(52, 9, -82), t: V(20, 2, -100) },
  ngocson: { p: V(-14, 12, -70), t: V(-6, 3, -90) },
  ruaClose: { p: V(-20, 4, 34), t: V(-8, 5, 18) },
  north: { p: V(0, 60, -120), t: V(0, 5, -200) },
  east: { p: V(60, 14, 50), t: V(105, 8, 30) },
  west: { p: V(-95, 30, 10), t: V(-150, 14, 30) },
  walk: { p: V(78, 1.6, -96), t: V(60, 2.5, -104) },
  walk2: { p: V(84, 1.6, -40), t: V(84, 1.4, -80) },
  walk3: { p: V(95.3, 1.5, -28), t: V(96.5, 1.0, -40) },
  moto: { p: V(93.5, 1.2, -32), t: V(96.5, 0.6, -35.5) },
  walk4: { p: V(-66, 1.6, 0), t: V(-40, 3, 15) },
  hoaphong: { p: V(56, 5, 50), t: V(68, 7, 32) },
  south: { p: V(20, 50, 120), t: V(50, 5, 190) },
};
window.VIEWS = VIEWS;
// flight: start above Tháp Rùa, pull out to whole board, orbit, dive to sidewalk at Thê Húc
const flight = [
  { t: 0, p: V(-34, 30, 62), q: V(-8, 6, 18) },
  { t: 7, p: V(260, 360, 520), q: V(0, -10, 0) },
  { t: 13, p: V(-420, 330, 300), q: V(0, -10, -20) },
  { t: 19, p: V(-210, 170, -310), q: V(20, 0, -90) },
  { t: 24, p: V(70, 45, -30), q: V(22, 3, -98) },
  { t: 28.5, p: V(46, 7, -78), q: V(22, 3, -98) },
  { t: 32, p: V(41, 1.6, -83), q: V(20, 3.2, -98) },
];
const fp = new THREE.CatmullRomCurve3(flight.map(f => f.p), false, 'centripetal');
const fq = new THREE.CatmullRomCurve3(flight.map(f => f.q), false, 'centripetal');
let flying = !SHOT && !params.has('free'), ft = 0;
function flightAt(time) {
  const T = flight[flight.length - 1].t; const tt = clamp(time / T, 0, 1);
  // map time to curve param via keyframe times
  let i = 0; while (i < flight.length - 2 && time > flight[i + 1].t) i++;
  const a = flight[i], b = flight[i + 1]; const lt = smooth(clamp((time - a.t) / (b.t - a.t), 0, 1));
  const u = (i + lt) / (flight.length - 1);
  camera.position.copy(fp.getPoint(u)); controls.target.copy(fq.getPoint(u));
  return tt >= 1;
}


// ---------- free navigation: orbit around any chosen point ----------
controls.screenSpacePanning = false; controls.zoomToCursor = true;
controls.minDistance = 0.6; controls.maxDistance = 1600;
controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
let glide = null;
function glideTo(t1, p1, dur = 1.6) {
  flying = false;
  glide = { p0: camera.position.clone(), t0: controls.target.clone(), p1: p1.clone(), t1: t1.clone(), k: 0, dur };
}
// keep the current viewing angle, move the pivot to `pt`, come closer
function focusAt(pt, dist) {
  const off = camera.position.clone().sub(controls.target);
  const d = dist ?? clamp(camera.position.distanceTo(pt) * 0.45, 5, 140);
  off.setLength(d); if (off.y < d * 0.18) off.y = d * 0.18;
  glideTo(pt, pt.clone().add(off));
}
// marker ring showing the pivot
const pivot = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }));
pivot.rotation.x = -Math.PI / 2; pivot.renderOrder = 10; pivot.layers.set(1); scene.add(pivot);
const pivotDot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), pivot.material); pivotDot.renderOrder = 10; pivotDot.layers.set(1); scene.add(pivotDot);
let pivotShow = 0;
// pick by ray against what is actually visible
const ray = new THREE.Raycaster(); ray.layers.enableAll();
const NOPICK = new Set([sky, nightDome, water, pivot, pivotDot]);
function pick(cx, cy) {
  const r = renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), camera);
  const meshes = []; scene.traverseVisible(o => { if (o.isMesh && !NOPICK.has(o) && o.material && o.material.blending !== THREE.AdditiveBlending && !o.material.transparent) meshes.push(o); });
  const hits = ray.intersectObjects(meshes, false);
  // water surface is a flat plane at WATER_Y: take it if closer than any hit
  let best = hits.length ? hits[0].point : null;
  if (ray.ray.direction.y < 0) {
    const tw = (WATER_Y - ray.ray.origin.y) / ray.ray.direction.y; const pw = ray.ray.at(tw, new THREE.Vector3());
    if (tw > 0 && water.visible && (!best || tw < ray.ray.origin.distanceTo(best)) && ptInLake(pw)) best = pw;
  }
  return best;
}
const lakePoly = lakePts;
function ptInLake(p) { let c = false; for (let i = 0, j = lakePoly.length - 1; i < lakePoly.length; j = i++) { const a = lakePoly[i], b = lakePoly[j]; if ((a.y > p.z) !== (b.y > p.z) && p.x < (b.x - a.x) * (p.z - a.y) / (b.y - a.y) + a.x) c = !c; } return c; }
// double click / double tap detected from pointer events (the native dblclick is lost on touch and some trackpads)
let lastTap = null;
function onDouble(x, y) {
  const p = pick(x, y);
  if (p) focusAt(p); else pivotShow = 1;
}
renderer.domElement.addEventListener('pointerdown', e => { e.currentTarget._down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
renderer.domElement.addEventListener('pointerup', e => {
  const d = e.currentTarget._down; if (!d) return;
  const now = performance.now();
  if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 || now - d.t > 400) { lastTap = null; return; } // that was a drag
  if (lastTap && now - lastTap.t < 450 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 20) { lastTap = null; onDouble(e.clientX, e.clientY); }
  else lastTap = { x: e.clientX, y: e.clientY, t: now };
});
// keyboard: WASD / arrows move the pivot along the ground, Q/E turn, R/F up/down, +/- zoom
const keys = new Set();
addEventListener('keydown', e => { if (e.target.tagName === 'SELECT' || e.ctrlKey || e.metaKey) return; keys.add(e.code); if (/^(Arrow|Page)/.test(e.code)) e.preventDefault(); });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _m = new THREE.Vector3();
function keyNav(dt) {
  if (!keys.size) return;
  const k = c => keys.has(c) ? 1 : 0;
  const fw = k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown');
  const rt = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft');
  const up = k('KeyR') + k('PageUp') - k('KeyF') - k('PageDown');
  const turn = k('KeyQ') - k('KeyE');
  const zoom = k('Equal') + k('NumpadAdd') - k('Minus') - k('NumpadSubtract');
  if (!(fw || rt || up || turn || zoom)) return;
  flying = false; glide = null; pivotShow = 1;
  const dist = camera.position.distanceTo(controls.target);
  const sp = clamp(dist, 3, 400) * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 2.5 : 0.9) * dt;
  camera.getWorldDirection(_f); _f.y = 0; _f.normalize(); _r.crossVectors(_f, camera.up).normalize();
  _m.set(0, 0, 0).addScaledVector(_f, fw * sp).addScaledVector(_r, rt * sp); _m.y = up * sp * 0.6;
  if (controls.target.y + _m.y < 0) _m.y = -controls.target.y;
  camera.position.add(_m); controls.target.add(_m);
  if (turn) { const off = camera.position.clone().sub(controls.target); off.applyAxisAngle(camera.up, turn * dt * 1.2); camera.position.copy(controls.target).add(off); }
  if (zoom) { const off = camera.position.clone().sub(controls.target); off.multiplyScalar(Math.exp(-zoom * dt * 1.5)); if (off.length() > controls.minDistance) camera.position.copy(controls.target).add(off); }
}
function navUpdate(dt) {
  if (glide) {
    glide.k = Math.min(1, glide.k + dt / glide.dur); const s = smooth(glide.k);
    controls.target.lerpVectors(glide.t0, glide.t1, s);
    // arc: rise a little mid-way on long moves so we don't cut through buildings
    const far = glide.p0.distanceTo(glide.p1);
    camera.position.lerpVectors(glide.p0, glide.p1, s); camera.position.y += Math.sin(Math.PI * s) * Math.min(far * 0.25, 60);
    pivotShow = 1; if (glide.k >= 1) glide = null;
  }
  keyNav(dt);
  if (camera.position.y < 0.35) camera.position.y = 0.35;
  pivotShow = Math.max(0, pivotShow - dt * 0.6);
  const d = camera.position.distanceTo(controls.target);
  pivot.position.copy(controls.target); pivot.position.y += 0.02; pivot.scale.setScalar(d * 0.025);
  pivotDot.position.copy(controls.target); pivotDot.scale.setScalar(d * 0.03);
  pivot.material.opacity = Math.min(1, pivotShow * 1.5) * 0.85; pivot.visible = pivotDot.visible = pivotShow > 0 && !SHOT && !touring && !flying;
}
controls.addEventListener('start', () => { glide = null; pivotShow = 1; });
controls.addEventListener('change', () => { if (!flying && !glide) pivotShow = Math.max(pivotShow, 0.6); });

// named places: target + where to stand
const LC = V(-8, 0, -20);
function placeView(t, dist, elev, yaw = 0) { // stand on the lake side of t
  const dir = LC.clone().sub(t); dir.y = 0; dir.normalize().applyAxisAngle(V(0, 1, 0), yaw);
  return { t, p: t.clone().addScaledVector(dir, dist * Math.cos(elev)).add(V(0, dist * Math.sin(elev), 0)) };
}
const R = lm.reserve, ns = lm.ns;
const PLACES = [
  ['Toàn cảnh sa bàn', VIEWS.full],
  ['Tháp Rùa', { t: V(-8, 4, 18), p: V(-34, 14, 50) }],
  ['Cầu Thê Húc', { t: V(18, 1.5, -100), p: V(44, 20, -66) }],
  ['Đền Ngọc Sơn', { t: V(ns.ic.x, 3, ns.ic.y), p: V(ns.ic.x + 26, 16, ns.ic.y + 18) }],
  ['Tháp Bút – Đài Nghiên', placeView(ns.thapBut.clone().setY(7), 40, 0.55, 0.35)],
  ['Nhà Thủy Tạ', placeView(V(R[0].x, 3, R[0].z), 36, 0.3)],
  ['Tháp Hòa Phong', { t: V(68, 7, 32), p: V(44, 26, 52) }],
  ['Bưu điện Hà Nội', { t: V(108, 9, 34), p: V(58, 34, 46) }],
  ['Nhà thờ Lớn', { t: V(-156, 13, 32), p: V(-108, 46, 50) }],
  ['Quảng trường Đông Kinh Nghĩa Thục', { t: V(20, 2, -196), p: V(28, 26, -160) }],
  ['Tràng Tiền Plaza', placeView(V(R[5].x, 8, R[5].z), 55, 0.25)],
  ['Đền Bà Kiệu', placeView(V(R[6].x, 3, R[6].z), 28, 0.3)],
  ['Vỉa hè phố cổ (xe máy, trà đá)', VIEWS.walk3],
  ['Lối dạo bờ hồ', VIEWS.walk4],
  ['Nhìn thẳng từ trên xuống', { t: V(0, 0, 0), p: V(0, 700, 1) }],
];

// ---------- guided tour ----------
const tour = buildTour(lm);
let touring = false, tourT = 0;
const capEl = document.getElementById('cap');
function showCap(c) {
  if (!capEl) return;
  if (!c || !touring) { capEl.style.opacity = 0; return; }
  if (capEl.textContent !== c.text) capEl.textContent = c.text;
  capEl.style.opacity = c.age < 5 ? Math.min(1, c.age * 2, (5 - c.age) * 1.5) : 0;
}
function tourAt(time) { const c = tour.at(time, camera.position, controls.target); showCap(c); return time >= tour.duration; }
const tourBtn = document.getElementById('tour');
function startTour() { flying = false; glide = null; touring = true; tourT = 0; if (tourBtn) tourBtn.textContent = '■ Dừng dạo'; }
function stopTour() { touring = false; pivotShow = 0; showCap(null); if (tourBtn) tourBtn.textContent = '🚶 Dạo quanh hồ'; }
controls.addEventListener('start', stopTour);
addEventListener('keydown', e => { if (e.code === 'Escape') stopTour(); });

// ---------- UI ----------
let autoTime = false;
const hhmm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
function markTime(id) {
  for (const b of document.querySelectorAll('#ui .time')) b.classList.toggle('on', b.id === id);
  const r = document.getElementById('real'); if (r && r.classList) r.textContent = realTime ? '🕒 ' + hhmm(now()) : '🕒 Giờ thật';
  const ts = document.getElementById('timeSel');
  if (ts) { ts.value = id || ''; const o = ts.querySelector('option[value="real"]'); if (o) o.textContent = realTime ? '🕒 ' + hhmm(now()) : '🕒 Giờ thật'; }
}
const ui = document.getElementById('ui');
if (ui) {
  const manual = (tod, btn) => { autoTime = false; realTime = false; setTod(tod, true); markTime(btn); };
  ui.querySelector('#day').onclick = () => manual(0.4, 'day');
  ui.querySelector('#dusk').onclick = () => manual(0.738, 'dusk');
  ui.querySelector('#night').onclick = () => manual(0.88, 'night');
  ui.querySelector('#auto').onclick = () => { realTime = false; autoTime = !autoTime; markTime(autoTime ? 'auto' : null); };
  ui.querySelector('#real').onclick = () => { autoTime = false; realTime = true; lastClock = 0; setTod(clockTod(), true); markTime('real'); };
  const ts = ui.querySelector('#timeSel');
  if (ts) ts.onchange = () => { const b = ui.querySelector('#' + ts.value); if (b) b.click(); ts.blur(); };
  markTime(realTime ? 'real' : null);
  // one-time gesture hint on touch screens
  const th = document.getElementById('touchHelp');
  if (th && matchMedia('(pointer: coarse)').matches && !SHOT) { th.style.display = 'block'; setTimeout(() => th.style.opacity = 0, 6000); setTimeout(() => th.remove(), 7000); }
  ui.querySelector('#fly').onclick = () => { stopTour(); flying = true; ft = 0; };
  // sound: starts on the first tap/click anywhere (browsers need a gesture) unless the visitor muted it before
  qSel = ui.querySelector('#qSel');
  if (qSel) { qSel.value = qAuto ? 'auto' : String(QUALITY); qSel.onchange = () => { if (qSel.value === 'auto') { localStorage.removeItem('hg-q'); location.reload(); return; } localStorage.setItem('hg-q', qSel.value); applyQuality(+qSel.value); qSel.blur(); }; }
  const sndBtn = ui.querySelector('#snd');
  const sndLabel = () => { sndBtn.textContent = sound.on ? '🔊 Nhạc' : '🔇 Nhạc'; sndBtn.classList.toggle('on', sound.on); };
  sndBtn.onclick = (e) => { e.stopPropagation(); sound.toggle(); localStorage.setItem('hg-sound', sound.on ? '1' : '0'); sndLabel(); };
  if (!SHOT && localStorage.getItem('hg-sound') !== '0') {
    const first = (e) => { removeEventListener('pointerdown', first, true); removeEventListener('keydown', first, true); if (e.target === sndBtn) return; if (!sound.on) { sound.start(); sndLabel(); } };
    addEventListener('pointerdown', first, true); addEventListener('keydown', first, true);
  }
  ui.querySelector('#tour').onclick = () => touring ? stopTour() : startTour();
  const sel = ui.querySelector('#place');
  PLACES.forEach(([n], i) => { const o = document.createElement('option'); o.value = i; o.textContent = n; sel.appendChild(o); });
  sel.onchange = () => { const v = PLACES[+sel.value]; if (v) glideTo(v[1].t, v[1].p, 2.2); sel.value = ''; sel.blur(); };
  if (SHOT) { ui.style.display = 'none'; document.getElementById('help').style.display = 'none'; }
}
controls.addEventListener('start', () => { flying = false; });

// ---------- loop ----------
let perfT = 0, perfN = 0, perfChecks = 0;
const clock = new THREE.Timer(); clock.getDelta = function(){ this.update(); return THREE.Timer.prototype.getDelta.call(this); };
function frame() {
  const rawDt = clock.getDelta(); const dt = Math.min(rawDt, 0.1);
  if (flying) { ft += Math.min(rawDt, 0.25); if (flightAt(ft)) flying = false; }
  if (touring) { tourT += Math.min(rawDt, 0.25); if (tourAt(tourT)) stopTour(); }
  if (autoTime) setTod(env.tod + dt / 90);
  // follow the clock: the sun moves ~0.07° a minute, so every 20 s is plenty (env map rebuilds only every ~14 min)
  lm.clock.update(now(), env.night);
  sound.update(camera.position.y, env.night);
  if (realTime && performance.now() - lastClock > 20000) { lastClock = performance.now(); setTod(clockTod()); markTime('real'); }
  navUpdate(dt);
  controls.update();
  camera.near = clamp(camera.position.y * 0.05, 0.05, 2); camera.updateProjectionMatrix();
  water.material.uniforms.time.value += dt * 0.25;
  fitShadow();
  if (street && street.update) street.update(camera, env.night);
  if (useComposer || (bloom.enabled && QUALITY >= 2)) composer.render(); else renderer.render(scene, camera);
  // auto quality: step down after ~2 s of slow frames (not during the first second of loading)
  if (qAuto && !SHOT && (document.hidden || rawDt > 0.5)) { perfT = 0; perfN = 0; } // hidden / throttled tab: not a real measurement
  else if (qAuto && !SHOT) { perfT += rawDt; perfN++; if (perfT > 2) { const fps = perfN / perfT; perfT = 0; perfN = 0; if (++perfChecks > 1 && fps < 30 && QUALITY > 0) { applyQuality(QUALITY - 1); console.log('quality ->', QUALITY, 'fps', fps.toFixed(0)); } } }
}
applyQuality(QUALITY);
if (!SHOT) renderer.setAnimationLoop(frame);
// keep a usable horizontal field of view in portrait: widen the vertical fov (capped) when the screen is tall
function fitCamera() {
  camera.aspect = innerWidth / innerHeight;
  const hfov = 2 * Math.atan(Math.tan(22.5 * Math.PI / 180) * 1.5); // horizontal fov of a 45° camera on a 3:2 screen
  camera.fov = camera.aspect >= 1.5 ? 45 : Math.min(72, 2 * Math.atan(Math.tan(hfov / 2) / camera.aspect) * 180 / Math.PI);
  camera.updateProjectionMatrix();
}
fitCamera();
addEventListener('resize', () => { fitCamera(); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); });

// ---------- shot API ----------
window.HG = { city, sound, quality: () => ({ QUALITY, PR, GPU, qAuto }), applyQuality,
  ready: true,
  info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries }),
  fps: async (n = 60) => { const t = performance.now(); for (let i = 0; i < n; i++) { frame(); await new Promise(r => requestAnimationFrame(r)); } const dt = (performance.now() - t) / n; return { msPerFrame: dt.toFixed(1), calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; },
  shot: async (spec) => {
    // spec: "view" or "view@tod" or "fly:12.5@tod"
    let [v, tod] = spec.split('@');
    setTod(tod !== undefined ? parseFloat(tod) : 0.4, true);
    if (v.startsWith('fly:')) flightAt(parseFloat(v.slice(4)));
    else if (v.startsWith('cam:')) { const a = v.slice(4).split(',').map(Number); camera.position.set(a[0], a[1], a[2]); controls.target.set(a[3], a[4], a[5]); }
    else if (v.startsWith('tour:')) { touring = true; tourAt(parseFloat(v.slice(5))); touring = false; }
    else if (v.startsWith('place')) { const vw = PLACES[parseInt(v.slice(5))][1]; camera.position.copy(vw.p); controls.target.copy(vw.t); }
    else { const vw = VIEWS[v]; camera.position.copy(vw.p); controls.target.copy(vw.t); }
    camera.lookAt(controls.target);
    controls.update();
    for (let i = 0; i < 3; i++) { clock.getDelta(); frame(); await new Promise(r => requestAnimationFrame(r)); }
    return renderer.info.render.calls;
  },
  tour, setTod, clockTod, sunTimes, sunElev, camera, controls, scene, pick, focusAt, glideTo, PLACES,
  stepNav: (n = 1, dt = 1 / 30) => { for (let i = 0; i < n; i++) { navUpdate(dt); controls.update(); } },
};
