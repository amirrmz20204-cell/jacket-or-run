import * as THREE from 'https://unpkg.com/three@0.169.0/build/three.module.js';

const $ = (s) => document.querySelector(s);
const fa = (n) => String(n).replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const frame = $('#frame');
const canvas = $('#c');

function fit() {
  const h = frame.clientHeight;
  frame.style.fontSize = Math.max(11, Math.min(34, h / 30)) + 'px';
}
addEventListener('resize', fit);
addEventListener('orientationchange', () => setTimeout(fit, 150));
fit();

const store = { music: 60, sfx: 80, quality: 'high', best: 0 };
try { Object.assign(store, JSON.parse(localStorage.getItem('mahtab_set') || '{}')); } catch (e) { }
const saveStore = () => localStorage.setItem('mahtab_set', JSON.stringify(store));
$('#mus').value = store.music; $('#sfx').value = store.sfx;
$('#mus').addEventListener('input', e => { store.music = +e.target.value; saveStore(); audio.setVolumes(); });
$('#sfx').addEventListener('input', e => { store.sfx = +e.target.value; saveStore(); audio.setVolumes(); });

const audio = {
  ctx: null, master: null, musicG: null, sfxG: null, nextNote: 0, step: 0, windG: null,
  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
    this.musicG = this.ctx.createGain(); this.musicG.connect(this.master);
    this.sfxG = this.ctx.createGain(); this.sfxG.connect(this.master);
    this.setVolumes();
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.5;
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
    this.windG = this.ctx.createGain(); this.windG.gain.value = 0.035;
    src.connect(lp); lp.connect(this.windG); this.windG.connect(this.master);
    src.start();
    this.nextNote = this.ctx.currentTime + 0.2;
  },
  setVolumes() {
    if (!this.ctx) return;
    this.musicG.gain.value = (store.music / 100) * 0.34;
    this.sfxG.gain.value = (store.sfx / 100) * 0.5;
  },
  tone(freq, dur, type = 'sine', vol = 0.3, when = 0, dest = null, slide = null) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || this.sfxG);
    o.start(t0); o.stop(t0 + dur + 0.05);
  },
  click() { this.tone(620, 0.09, 'triangle', 0.35); this.tone(930, 0.1, 'triangle', 0.22, 0.05); },
  collect(combo) { const f = 660 * Math.pow(1.06, Math.min(combo, 10)); this.tone(f, 0.16, 'triangle', 0.4); this.tone(f * 1.5, 0.22, 'sine', 0.22, 0.06); },
  fish() { [660, 880, 1100, 1320].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.35, i * 0.07)); },
  hit() { this.tone(160, 0.4, 'sawtooth', 0.5, 0, null, 60); this.tone(90, 0.5, 'square', 0.25, 0.02, null, 45); },
  over() { [440, 370, 294, 220].forEach((f, i) => this.tone(f, 0.6, 'triangle', 0.35, i * 0.16)); },
  milestone() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.35, 'sine', 0.32, i * 0.08)); },
  tick() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const scale = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33];
    const pattern = [0, 2, 4, 2, 3, 5, 4, 1, 0, 3, 5, 4, 2, 1, 3, 2];
    while (this.nextNote < this.ctx.currentTime + 0.3) {
      const freq = scale[pattern[this.step % pattern.length]];
      const when = Math.max(0, this.nextNote - this.ctx.currentTime);
      if (this.step % 8 === 0) this.tone(146.83, 1.8, 'sine', 0.16, when, this.musicG);
      this.tone(freq, 0.5, 'triangle', 0.24, when, this.musicG);
      if (this.step % 4 === 2) this.tone(freq * 2, 0.35, 'sine', 0.12, when + 0.02, this.musicG);
      this.nextNote += 0.42;
      this.step++;
    }
  }
};
addEventListener('pointerdown', () => { audio.init(); if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume(); }, { capture: true });

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04070f);
scene.fog = new THREE.FogExp2(0x060b17, 0.0085);

const camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.1, 700);
camera.position.set(0, 7.4, 14.5);
camera.lookAt(0, 2.4, -10);

function setSize() {
  const w = Math.max(320, Math.round(frame.clientWidth));
  const h = Math.max(180, Math.round(frame.clientHeight));
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, store.quality === 'high' ? 2 : 1.25));
  renderer.setSize(w, h, false);
  fit();
}
addEventListener('resize', setSize);
addEventListener('orientationchange', () => setTimeout(setSize, 150));
setSize();

scene.add(new THREE.HemisphereLight(0x9db9e8, 0x0a1424, 0.85));
const moonLight = new THREE.DirectionalLight(0xbfd6ff, 1.7);
moonLight.position.set(-30, 40, -90);
scene.add(moonLight);
scene.add(new THREE.AmbientLight(0x22314d, 0.7));

function glowTex(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(0.35, inner.replace(/[\d.]+\)$/, '0.55)')); g.addColorStop(1, outer);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const glowGold = glowTex('rgba(255,226,150,1)', 'rgba(255,180,60,0)');
const glowCyan = glowTex('rgba(150,240,255,1)', 'rgba(60,180,255,0)');
const glowMoon = glowTex('rgba(220,235,255,1)', 'rgba(120,170,255,0)');

const moon = new THREE.Mesh(new THREE.SphereGeometry(13, 32, 24), new THREE.MeshBasicMaterial({ color: 0xfdf3d6 }));
moon.position.set(-46, 42, -210);
scene.add(moon);
const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMoon, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
moonHalo.scale.set(150, 150, 1); moonHalo.position.copy(moon.position); moonHalo.position.z -= 2;
scene.add(moonHalo);

const starGeo = new THREE.BufferGeometry();
const N = 700;
const sp = new Float32Array(N * 3);
for (let i = 0; i < N; i++) {
  const a = Math.random() * Math.PI * 2, r = 180 + Math.random() * 180, y = 40 + Math.random() * 170;
  sp[i * 3] = Math.cos(a) * r; sp[i * 3 + 1] = y; sp[i * 3 + 2] = -Math.abs(Math.sin(a)) * r - 40;
}
starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
const skystars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdce9ff, size: 1.5, sizeAttenuation: true, transparent: true, opacity: 0.9, fog: false }));
scene.add(skystars);

const mtnMat = new THREE.MeshStandardMaterial({ color: 0x0c1730, roughness: 1, metalness: 0, flatShading: true });
for (let i = 0; i < 26; i++) {
  const h = 30 + Math.random() * 55;
  const m = new THREE.Mesh(new THREE.ConeGeometry(28 + Math.random() * 26, h, 5), mtnMat);
  const ang = -1.05 + (i / 25) * 2.1 + (Math.random() - 0.5) * 0.08;
  const dist = 230 + Math.random() * 60;
  m.position.set(Math.sin(ang) * dist, h / 2 - 2, -Math.cos(ang) * dist);
  m.rotation.y = Math.random() * 3;
  scene.add(m);
}

const waterGeo = new THREE.PlaneGeometry(520, 520, 60, 60);
waterGeo.rotateX(-Math.PI / 2);
const basePos = waterGeo.attributes.position.array.slice();
const waterMat = new THREE.MeshStandardMaterial({ color: 0x0d2b45, roughness: 0.28, metalness: 0.72, emissive: 0x07182b, emissiveIntensity: 0.7 });
const water = new THREE.Mesh(waterGeo, waterMat);
water.position.set(0, -0.4, -120);
scene.add(water);

const boat = new THREE.Group();
const wood = new THREE.MeshStandardMaterial({ color: 0x6a4326, roughness: 0.7, metalness: 0.05, flatShading: true });
const darkWood = new THREE.MeshStandardMaterial({ color: 0x3d2615, roughness: 0.8 });
const hull = new THREE.Mesh(new THREE.SphereGeometry(1.5, 18, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), wood);
hull.scale.set(1.05, 0.95, 2.3); hull.position.y = 0.55; boat.add(hull);
const rim = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.11, 8, 28), darkWood);
rim.rotation.x = Math.PI / 2; rim.scale.set(1.05, 2.3, 1); rim.position.y = 0.55; boat.add(rim);
const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.1, 24), darkWood);
deck.scale.set(1.02, 1, 2.2); deck.position.y = 0.52; boat.add(deck);
const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.2, 10), darkWood);
mast.position.set(0, 2.6, -0.5); boat.add(mast);
const sailShape = new THREE.Shape();
sailShape.moveTo(0, 0); sailShape.lineTo(0, 3.1); sailShape.quadraticCurveTo(1.9, 1.7, 0, 0.1);
const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), new THREE.MeshStandardMaterial({ color: 0xd9c7a3, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x2a2318, emissiveIntensity: 0.6 }));
sail.position.set(0.09, 1.05, -0.45); sail.rotation.y = -0.5; boat.add(sail);
const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), new THREE.MeshBasicMaterial({ color: 0xffd28a }));
lantern.position.set(0, 1.35, 1.55); boat.add(lantern);
const lanternGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowGold, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
lanternGlow.scale.set(4.2, 4.2, 1); lanternGlow.position.copy(lantern.position); boat.add(lanternGlow);
const lamp = new THREE.PointLight(0xffb45c, 26, 26, 2);
lamp.position.copy(lantern.position); boat.add(lamp);
scene.add(boat);

const moonPath = new THREE.Mesh(new THREE.PlaneGeometry(7, 190),
  new THREE.MeshBasicMaterial({ map: glowMoon, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
moonPath.rotation.x = -Math.PI / 2;
moonPath.position.set(-17, 0.02, -80);
scene.add(moonPath);

const mistMat = new THREE.MeshBasicMaterial({ color: 0x203a5c, transparent: true, opacity: 0.1, depthWrite: false });
const mists = [];
for (let i = 0; i < 4; i++) {
  const mm = new THREE.Mesh(new THREE.PlaneGeometry(120, 14), mistMat);
  mm.position.set((Math.random() - 0.5) * 80, 3 + Math.random() * 5, -40 - i * 40);
  scene.add(mm); mists.push(mm);
}

function makeStarMesh() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.8, 0), new THREE.MeshStandardMaterial({ color: 0xffd772, emissive: 0xffb43c, emissiveIntensity: 2.1, roughness: 0.35, metalness: 0.3, flatShading: true })));
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowGold, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.set(4.6, 4.6, 1); g.add(s);
  return g;
}
function makeRockMesh() {
  const g = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(1.15, 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { p.setXYZ(i, p.getX(i) * (0.8 + Math.random() * 0.5), p.getY(i) * (0.7 + Math.random() * 0.5), p.getZ(i) * (0.8 + Math.random() * 0.5)); }
  geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x39424f, roughness: 0.95, metalness: 0.05, flatShading: true })));
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), new THREE.MeshStandardMaterial({ color: 0x8fa3bd, roughness: 0.9, flatShading: true }));
  cap.scale.set(1, 0.35, 1); cap.position.y = 0.75; g.add(cap);
  return g;
}
function makeFishMesh() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.2, 8, 18), new THREE.MeshStandardMaterial({ color: 0x7fe6ff, emissive: 0x38c8ff, emissiveIntensity: 2.2, roughness: 0.3, metalness: 0.4 })));
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowCyan, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.set(4.4, 4.4, 1); g.add(s);
  return g;
}

const particles = [];
const partGeo = new THREE.SphereGeometry(0.16, 6, 5);
for (let i = 0; i < 46; i++) {
  const m = new THREE.Mesh(partGeo, new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0 }));
  m.visible = false; scene.add(m);
  particles.push({ mesh: m, life: 0, vel: new THREE.Vector3() });
}
function burst(x, y, z, color, count = 14, power = 1) {
  let n = 0;
  for (const p of particles) {
    if (p.life > 0) continue;
    p.mesh.position.set(x, y, z);
    p.mesh.material.color.setHex(color);
    p.mesh.material.opacity = 1;
    p.mesh.visible = true;
    p.mesh.scale.setScalar(0.7 + Math.random() * 0.9);
    p.vel.set((Math.random() - 0.5) * 12 * power, 3 + Math.random() * 9 * power, (Math.random() - 0.5) * 12 * power);
    p.life = 0.6 + Math.random() * 0.5;
    if (++n >= count) break;
  }
}

const wakeMat = new THREE.MeshBasicMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false });
const wakes = [];
for (let i = 0; i < 8; i++) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.8, 24), wakeMat.clone());
  m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m);
  wakes.push({ mesh: m, life: 0 });
}
let wakeIdx = 0;
function spawnWake(x, z) {
  const w = wakes[wakeIdx++ % wakes.length];
  w.mesh.position.set(x, 0.05, z);
  w.mesh.scale.setScalar(0.8);
  w.mesh.material.opacity = 0.45;
  w.mesh.visible = true; w.life = 1.1;
}

const G = {
  state: 'menu',
  score: 0, stars: 0, hearts: 3, combo: 1, best: store.best || 0,
  boatX: 0, targetX: 0, tilt: 0, speed: 24, spawnT: 0, invuln: 0, shake: 0, t: 0,
  nextMilestone: 150, boatSpeedT: 0, worldTime: 0
};
const items = [];
function updateHearts() {
  const h = $('#hearts');
  h.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    if (i >= G.hearts) svg.classList.add('off');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', 'M12 21s-7.2-4.4-9.5-8.2C.6 9.6 2.3 5.6 6 5.1c2-.3 3.9.7 4.9 2.4l1.1 1.9 1.1-1.9C14.1 5.8 16 4.8 18 5.1c3.7.5 5.4 4.5 3.5 7.7C19.2 16.6 12 21 12 21z');
    svg.appendChild(p); h.appendChild(svg);
  }
}
updateHearts();
function updateHUD() {
  $('#score').textContent = fa(G.score);
  const c = $('#combo');
  if (G.combo > 1) { c.textContent = 'ضریب ' + fa(G.combo) + ' برابر'; c.classList.add('on'); }
  else c.classList.remove('on');
}
function showLayer(id) {
  ['menu', 'help', 'settings', 'pause', 'over'].forEach(s => $('#' + s).classList.toggle('on', s === id));
  $('#hud').classList.toggle('on', G.state === 'play');
}
function toast(text, ms = 1400) {
  const el = $('#toast');
  el.textContent = text; el.classList.add('on');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), ms);
}
function clearItems() {
  for (const it of items) scene.remove(it.mesh);
  items.length = 0;
}
function startGame() {
  audio.init();
  clearItems();
  G.score = 0; G.stars = 0; G.hearts = 3; G.combo = 1;
  G.boatX = 0; G.targetX = 0; G.tilt = 0; G.speed = 24; G.spawnT = 0.6; G.invuln = 0; G.shake = 0;
  G.nextMilestone = 150; G.boatSpeedT = 0;
  updateHearts();
  $('#score').textContent = '۰'; $('#best').textContent = fa(G.best);
  $('#combo').classList.remove('on');
  G.state = 'play';
  showLayer(null);
  toast('برو که ماه روشنه', 1300);
}
function pauseGame() { if (G.state !== 'play') return; G.state = 'pause'; showLayer('pause'); }
function resumeGame() { if (G.state !== 'pause') return; G.state = 'play'; showLayer(null); }
function gotoMenu() { G.state = 'menu'; clearItems(); G.boatX = 0; G.targetX = 0; showLayer('menu'); }
function gameOver() {
  G.state = 'over';
  audio.over();
  if (G.score > G.best) { G.best = G.score; store.best = G.best; saveStore(); }
  $('#oScore').textContent = fa(G.score);
  $('#oBest').textContent = fa(G.best);
  $('#oStars').textContent = fa(G.stars);
  $('#best').textContent = fa(G.best);
  showLayer('over');
}

function toWorldX(clientX) {
  const r = frame.getBoundingClientRect();
  const nx = ((clientX - r.left) / r.width) * 2 - 1;
  return Math.max(-19, Math.min(19, nx * 22));
}
const keys = {};
canvas.addEventListener('pointerdown', e => { if (G.state === 'play') G.targetX = toWorldX(e.clientX); });
canvas.addEventListener('pointermove', e => { if (G.state === 'play' && e.pointerType === 'mouse' && e.buttons > 0) G.targetX = toWorldX(e.clientX); });
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Escape') { if (G.state === 'play') pauseGame(); else if (G.state === 'pause') resumeGame(); }
  if (e.code === 'Enter' && (G.state === 'menu' || G.state === 'over')) startGame();
  if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (b) {
    audio.init(); audio.click();
    const a = b.dataset.a;
    if (a === 'start') startGame();
    else if (a === 'resume') resumeGame();
    else if (a === 'menu') gotoMenu();
    else if (a === 'help') { $('#menu').classList.remove('on'); $('#help').classList.add('on'); }
    else if (a === 'settings') { $('#menu').classList.remove('on'); $('#settings').classList.add('on'); }
    else if (a === 'close') { $('#help').classList.remove('on'); $('#settings').classList.remove('on'); if (G.state === 'menu') $('#menu').classList.add('on'); }
    else if (a === 'full') {
      if (!document.fullscreenElement) $('#stage').requestFullscreen?.().then(() => setTimeout(setSize, 200)).catch(() => { });
      else document.exitFullscreen?.();
    }
    return;
  }
  const q = e.target.closest('[data-q]');
  if (q) { store.quality = q.dataset.q; saveStore(); setSize(); audio.click(); }
});
$('#pauseBtn').addEventListener('click', () => pauseGame());

function spawnItem() {
  const r = Math.random();
  const rockChance = Math.min(0.46, 0.16 + G.score * 0.00045);
  let type = 'star';
  if (r < 0.05) type = 'fish';
  else if (r < 0.05 + rockChance) type = 'rock';
  const mesh = type === 'star' ? makeStarMesh() : type === 'rock' ? makeRockMesh() : makeFishMesh();
  const x = -19 + Math.random() * 38;
  mesh.position.set(x, type === 'rock' ? 0.4 : 1.9, -95);
  scene.add(mesh);
  items.push({ type, mesh, x, z: -95, rot: Math.random() * 6, passed: false });
}

const clock = new THREE.Clock();
const lookAtTarget = new THREE.Vector3(0, 2.2, -12);

function updateWater() {
  const p = waterGeo.attributes.position;
  const arr = p.array;
  const t = G.t;
  for (let i = 0; i < arr.length; i += 3) {
    const x = basePos[i], z = basePos[i + 2];
    arr[i + 1] = Math.sin(x * 0.11 + t * 1.1) * 0.42 + Math.cos(z * 0.14 + t * 1.4) * 0.34 + Math.sin((x + z) * 0.05 + t * 0.7) * 0.25;
  }
  p.needsUpdate = true;
}
let wf = 0;

function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, clock.getDelta());
  G.t += dt;
  G.worldTime += dt;
  audio.tick();
  const playing = G.state === 'play';

  if (playing) {
    if (keys['ArrowLeft'] || keys['KeyA']) G.targetX -= 30 * dt;
    if (keys['ArrowRight'] || keys['KeyD']) G.targetX += 30 * dt;
    G.targetX = Math.max(-19, Math.min(19, G.targetX));
  } else if (G.state === 'menu' || G.state === 'over') {
    G.targetX = Math.sin(G.t * 0.5) * 7;
  }
  const prevX = G.boatX;
  G.boatX += (G.targetX - G.boatX) * Math.min(1, dt * 6.5);
  const vx = (G.boatX - prevX) / Math.max(dt, 0.001);
  G.tilt += (Math.max(-0.3, Math.min(0.3, -vx * 0.03)) - G.tilt) * Math.min(1, dt * 5);
  boat.position.x = G.boatX;
  boat.position.y = Math.sin(G.t * 2.1) * 0.14 + Math.sin(G.t * 0.9) * 0.08;
  boat.rotation.z = G.tilt + Math.sin(G.t * 1.7) * 0.03;
  boat.rotation.x = Math.sin(G.t * 1.3) * 0.035;
  lanternGlow.material.opacity = 0.82 + Math.sin(G.t * 7) * 0.1;
  lamp.intensity = 24 + Math.sin(G.t * 6.3) * 4;

  if (playing) {
    G.spawnT -= dt;
    if (G.spawnT <= 0) { G.spawnT = 0.18; spawnWake(G.boatX + (Math.random() - 0.5) * 1.2, 2.6 + Math.random() * 0.6); }
  }
  for (const w of wakes) {
    if (w.life <= 0) { w.mesh.visible = false; continue; }
    w.life -= dt;
    w.mesh.scale.addScalar(dt * 3.4);
    w.mesh.material.opacity = Math.max(0, w.life / 1.1) * 0.42;
    w.mesh.position.z += dt * 6;
  }

  if (playing) {
    G.speed = Math.min(62, 24 + G.score * 0.035);
    G.boatSpeedT -= dt;
    if (G.boatSpeedT <= 0) { G.boatSpeedT = Math.max(0.34, 0.92 - G.score * 0.0007); spawnItem(); }
  }
  const speed = playing ? G.speed : 14;

  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    it.z += speed * dt;
    it.rot += dt * (it.type === 'rock' ? 0.6 : 2.2);
    const bob = Math.sin(G.t * 2 + it.rot) * 0.22;
    it.mesh.position.set(it.x, (it.type === 'rock' ? 0.45 : 1.9) + bob, it.z);
    it.mesh.rotation.y = it.rot;
    if (it.type === 'rock') it.mesh.rotation.x = it.rot * 0.4;
    if (playing && !it.passed) {
      const dx = Math.abs(it.x - G.boatX);
      const dz = Math.abs(it.z - 0.6);
      if (dx < 2.0 && dz < 2.6) {
        if (it.type === 'star') {
          G.stars++; G.combo = Math.min(9, G.combo + 1);
          G.score += 10 * G.combo;
          burst(it.x, 2.2, it.z, 0xffd27a, 12, 1);
          audio.collect(G.combo);
          scene.remove(it.mesh); items.splice(i, 1);
          updateHUD();
          continue;
        } else if (it.type === 'fish') {
          G.score += 60; G.hearts = Math.min(3, G.hearts + 1);
          burst(it.x, 2.2, it.z, 0x7fe6ff, 18, 1.3);
          audio.fish(); toast('ماهی نورانی!'); updateHearts();
          scene.remove(it.mesh); items.splice(i, 1);
          updateHUD();
          continue;
        } else if (G.invuln <= 0) {
          it.passed = true;
          G.hearts--; G.invuln = 1.3; G.combo = 1; G.shake = 0.9;
          burst(it.x, 1.3, it.z, 0xa8b8cc, 16, 1.3);
          audio.hit(); updateHearts();
          scene.remove(it.mesh); items.splice(i, 1);
          updateHUD();
          if (G.hearts <= 0) { gameOver(); return; }
          continue;
        }
      }
      if (it.z > 8) { it.passed = true; if (it.type === 'star') G.combo = 1; }
    }
    if (it.z > 22) { scene.remove(it.mesh); items.splice(i, 1); }
  }

  if (playing) {
    G.invuln = Math.max(0, G.invuln - dt);
    if (G.score >= G.nextMilestone) {
      G.nextMilestone += 150;
      audio.milestone();
      toast('مرحله ' + fa(Math.round(G.nextMilestone / 150)), 1200);
    }
    updateHUD();
  }

  for (const p of particles) {
    if (p.life <= 0) continue;
    p.life -= dt;
    p.vel.y -= 16 * dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    p.mesh.material.opacity = Math.max(0, p.life * 1.3);
    if (p.life <= 0) p.mesh.visible = false;
  }

  updateWater();
  if (++wf % 3 === 0) waterGeo.computeVertexNormals();
  for (const m of mists) { m.position.x += dt * 0.7; if (m.position.x > 70) m.position.x = -70; }
  skystars.rotation.y = G.t * 0.004;
  moonPath.material.opacity = 0.42 + Math.sin(G.t * 1.6) * 0.07;
  moonHalo.material.opacity = 0.8 + Math.sin(G.t * 0.7) * 0.08;

  G.shake = Math.max(0, G.shake - dt * 2.2);
  const sh = G.shake * 0.25;
  camera.position.x += (G.boatX * 0.42 - camera.position.x) * Math.min(1, dt * 2.6);
  camera.position.y += ((playing ? 7.4 : 8.2) + Math.sin(G.t * 0.6) * 0.25 - camera.position.y) * Math.min(1, dt * 2);
  camera.position.z += ((playing ? 14.5 : 18) - camera.position.z) * Math.min(1, dt * 1.6);
  camera.position.x += (Math.random() - 0.5) * sh;
  camera.position.y += (Math.random() - 0.5) * sh * 0.6;
  lookAtTarget.x += (G.boatX * 0.5 - lookAtTarget.x) * Math.min(1, dt * 2.5);
  camera.lookAt(lookAtTarget.x, playing ? 2.2 : 3.0, playing ? -14 : -22);

  boat.visible = !(G.invuln > 0 && Math.floor(G.t * 14) % 2 === 0);
  renderer.render(scene, camera);
}

window.__MAHTAB__ = { G, startGame, pauseGame, resumeGame, items, spawnItem, audio };
$('#best').textContent = fa(G.best);
tick();
showLayer('menu');
