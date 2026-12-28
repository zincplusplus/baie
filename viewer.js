import { LAYOUTS, LONG, NOOK, NUCLEAR, ROOM, STYLES } from './layouts.js';
import { buildScene, bakeBounce, prepare, setLamps, switchLights, circuits, drawMirrors, cameraFor, V, THREE } from './scene.js';
import { buildBones, plainLight, faceOf, KINDS, WALLS } from './bones.js';
import { forgetSurfaces } from './textures.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { ColorCorrectionShader } from 'three/addons/shaders/ColorCorrectionShader.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const q = new URLSearchParams(location.search), pick = (k, allowed, or) => (allowed.includes(q.get(k)) ? q.get(k) : or);
const LA = { A: LAYOUTS.find((l) => l.id === 'A'), long: LONG, nuclear: NUCLEAR }[q.get('layout')] || NOOK, REAL = !LA.screens; // the toilet next to the shower is the chosen layout; ?layout=long and ?layout=A came before it. REAL ones also have bricks and pipes
const VIEWS = { model: { label: 'Model' }, ...(LA.views || {
  door: { label: 'From the door', pos: [1.05, 1.58, 0.05], at: [0.95, 1.12, 2.0], fov: 78 },
  shower: { label: 'In the shower', pos: [1.60, 1.62, 0.98], at: [0.55, 1.05, 1.85], fov: 80 },
  sink: { label: 'Sink', pos: [0.42, 1.52, 0.62], at: [1.8, 1.12, 0.40], fov: 76 },
  toilet: { label: 'Toilet', pos: [1.34, 1.55, 0.28], at: [0.2, 1.02, 0.42], fov: 76 },
}) };
const tr = window.tr; // Romanian, or English with ?lang=en (ro.js)
const S = {
  mix: REAL && (q.get('show') === 'pipes' || +q.get('bricks') >= 50) ? 1 : 0, // 0 is the finished room, 1 is bricks and pipes
  labels: q.get('labels') ? q.get('labels') !== 'off' : Math.min(innerWidth, innerHeight) >= 700,
  style: pick('palette', LA.palettes, LA.style), screen: LA.screens && pick('screen', Object.keys(LA.screens), LA.screen), view: 'model', // the views from inside (VIEWS) and straight at a wall (WALLS) have no buttons any more: owner only wants the model
  bench: q.get('bench') === 'up', open: LA === NOOK ? q.get('door') === 'open' : q.get('door') !== 'closed', // the chosen layout opens with the door closed
  tub: LA.tubs ? (LA.tubs[q.get('tub')] ? q.get('tub') : '') : !!LA.tub && q.get('tub') !== 'away', // the name of the chosen tub where there are several, otherwise yes or no
  off: new Set((q.get('off') || '').split(',').filter(Boolean)), // the lights that are switched off
  controls: pick('controls', ['wall', 'back'], 'wall'), // with a solid wall by the toilet: on that wall, or on the back wall
};
const doorway = () => !!LA.tubs?.[S.tub]?.through; // a tub that is longer than the shower keeps its door open
if (doorway()) S.open = true;
const came = location.search; // the address as it was opened
const saveURL = () => {
  const p = new URLSearchParams({ layout: LA.id });
  if (LA.screens) p.set('screen', S.screen);
  p.set('palette', S.style); p.set('door', S.open ? 'open' : 'closed');
  if (LA.bench) p.set('bench', S.bench ? 'up' : 'down');
  if (LA.tubs) p.set('tub', S.tub || 'none'); else if (LA.tub) p.set('tub', S.tub ? 'in' : 'away');
  if (LA !== NOOK && LA !== NUCLEAR) p.set('controls', S.controls);
  if (S.off.size) p.set('off', [...S.off].join());
  if (REAL) { p.set('bricks', Math.round(S.mix * 100)); p.set('labels', S.labels ? 'on' : 'off'); }
  p.set('lang', tr.lang);
  if (q.get('embed')) p.set('embed', q.get('embed'));
  history.replaceState(null, '', `?${p}`);
};
saveURL();
const layout = () => { const L = { ...LA, ...(LA.screens?.[S.screen].set || {}) }; if (L.bench) L.bench = { ...L.bench, folded: !S.bench }; if (L.tubs) L.tub = S.tub && { ...L.tubs[S.tub], on: true }; else if (L.tub) L.tub = { ...L.tub, on: S.tub }; if (S.controls === 'back') L.controls = L.controls.map((c) => ({ ...c, partition: false })); return L; };

const stage = document.getElementById('stage'), panel = document.getElementById('panel'), note = document.getElementById('note');
const say = (t) => { note.firstElementChild.textContent = t || note.firstElementChild.textContent; note.classList.toggle('show', !!t); };
const phone = Math.min(innerWidth, innerHeight) < 700;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 2));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.debug.checkShaderErrors = false; // that check makes the page wait for every shader in turn
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.prepend(renderer.domElement);

const over = document.createElement('canvas'), overDraw = over.getContext('2d'); over.className = 'over'; renderer.domElement.after(over);
let bones, bonesEnv;
let built, env, cam = new THREE.PerspectiveCamera(), orbit, sharp, quick, dirty = 2, movedAt = -1e9;
const look = { yaw: 0, pitch: 0 };
const inside = () => S.view !== 'model' && !WALLS[S.view];

class RoomAO extends GTAOPass {
  overrideVisibility() { super.overrideVisibility(); this.scene.traverse((o) => { if (o.isMesh && (o.material.transmission > 0 || o.material.transparent)) o.visible = false; }); }
}
function size() { return [stage.clientWidth, stage.clientHeight]; }
function pipeline(ratio, aoSamples) {
  const [w, h] = size();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }));
  const render = new RenderPass(new THREE.Scene(), cam), ao = new RoomAO(new THREE.Scene(), cam, w, h);
  ao.normalMaterial.side = THREE.DoubleSide;
  ao.updateGtaoMaterial({ radius: 0.28, distanceExponent: 1.4, thickness: 0.6, scale: 1.1, samples: aoSamples });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: aoSamples });
  const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.09, 0.5, 1.15);
  const balance = new ShaderPass(ColorCorrectionShader); balance.uniforms.powRGB.value.set(1, 1, 1);
  for (const p of [render, ao, bloom, balance, new OutputPass()]) composer.addPass(p);
  composer.setPixelRatio(ratio);
  return { composer, render, ao, bloom, balance };
}
function setUp() {
  const [w, h] = size(), full = renderer.getPixelRatio();
  renderer.setSize(w, h, false);
  sharp = pipeline(full, phone ? 8 : 16);
  quick = pipeline(Math.min(1, full), 8);
}
const both = (f) => { f(sharp); f(quick); };
const moved = () => { movedAt = performance.now(); dirty = 2; };

function dispose(b) { // free the GPU memory of the previous build
  b.scene.traverse((o) => { o.geometry?.dispose(); if (o.isReflector || o.isLight) o.dispose?.(); for (const m of [].concat(o.material || [])) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); } });
}
const reach = () => { const near = cam.position.distanceTo(orbit.target) < 1.1 ? 0.02 : 0.4; if (cam.near !== near) { cam.near = near; cam.updateProjectionMatrix(); } }; // up close the camera has to see things right in front of it
let turn = 0, going = false;
function begin() { // the first room is ready
  going = true; stood.copy(cam.position); draw(); dirty = 1; document.getElementById('last')?.remove(); say(); renderer.setAnimationLoop(tick);
  setTimeout(keepPicture, 2500);
}
async function build() { // the old room stays on screen until the new one is ready; false when a later choice overtook this one
  const mine = ++turn, next = buildScene(layout(), { cut: true, style: S.style });
  await prepare(renderer, next);
  if (mine !== turn) { dispose(next); return false; }
  if (built) dispose(built);
  built = next;
  built.scene.background = new THREE.Color(built.st.bg); switchLights(built.scene, S.off);
  env?.dispose(); env = bakeBounce(renderer, built); built.dark = null; needBones(); if (bones) bones.scene.background = built.scene.background;
  const keep = !inside() && orbit ? [cam.position.clone(), orbit.target.clone()] : null; // you keep looking from the same spot
  swingDoor(); stand(); drawPanel();
  if (keep) { cam.position.copy(keep[0]); orbit.target.copy(keep[1]); orbit.update(); }
  if (!going) begin();
  return true;
}
function needBones() { if (S.mix > 0 && !bones && built) { bones = buildBones(layout()); bones.scene.background = built.scene.background; bonesEnv = plainLight(renderer, bones.scene); } } // built the first time you look behind the walls
function setMix(v) {
  const was = S.mix; S.mix = v; needBones(); over.style.opacity = v;
  if ((was > 0) !== (v > 0) || (was < 1) !== (v < 1) || (was >= 0.5) !== (v >= 0.5)) dirty = 2; // in between, only the opacity changes
}
function rebuild(before) { say(tr('Building')); requestAnimationFrame(() => setTimeout(async () => { before?.(); drawPanel(); if (await build()) say(); }, 20)); }
let ajar = 0, swing = null;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function setDoor(k) { ajar = k; if (built?.door) built.door.pivot.rotation.y = (built.door.base || 0) + built.door.angle * Math.max(k, 0.0001); }
function swingDoor(slowly = false) {
  const to = S.open ? 1 : 0; swing = null; dirty = 2;
  if (slowly && built?.door && S.mix < 1 && !calm.matches && ajar !== to) swing = { from: ajar, to, time: 350 + 800 * Math.abs(to - ajar) }; else setDoor(to);
}
function moveDoor() {
  swing.start ??= performance.now(); // from its first picture
  const t = Math.min(1, (performance.now() - swing.start) / swing.time), k = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2; // starts and stops gently
  setDoor(swing.from + (swing.to - swing.from) * k); if (t === 1) swing = null; moved();
}

function facing(view, w, h) {
  const f = faceOf(view), c = new THREE.PerspectiveCamera(17, w / h, 0.4, 60), side = S.labels ? (w < 700 ? 104 : 230) : 20, tan = Math.tan(THREE.MathUtils.degToRad(8.5));
  const dist = Math.max((f.high || 3.2) / 2 / tan, (f.len / 2) * (w / Math.max(120, w - 2 * side)) / (tan * c.aspect));
  c.userData.target = f.at.clone(); c.position.copy(f.at).addScaledVector(f.from.clone().normalize(), dist); c.lookAt(f.at);
  return c;
}
function stand() { // put the camera where the chosen view says
  const [w, h] = size(), v = VIEWS[S.view];
  orbit?.dispose(); orbit = null;
  renderer.domElement.style.touchAction = 'none'; // dispose() hands drags back to the browser, which then scrolls instead of turning
  if (!inside()) {
    cam = WALLS[S.view] ? facing(S.view, w, h) : cameraFor(layout(), 'overview', w / h);
    if (S.view === 'model' && phone && S.labels && REAL) cam.position.sub(cam.userData.target).multiplyScalar(1.45).add(cam.userData.target); // room for the labels
    orbit = new OrbitControls(cam, renderer.domElement);
    Object.assign(orbit, { enableDamping: true, dampingFactor: 0.08, minDistance: 1.2, maxDistance: 24, maxPolarAngle: Math.PI / 2 - 0.02 });
    orbit.target.copy(cam.userData.target); orbit.addEventListener('change', () => { reach(); moved(); });
  } else {
    cam = new THREE.PerspectiveCamera(w < h ? v.fov + 14 : v.fov, w / h, 0.02, 40);
    cam.position.copy(V(...v.pos)); cam.lookAt(V(...v.at));
    const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'); look.yaw = e.y; look.pitch = e.x;
  }
  both((p) => { p.render.camera = p.ao.camera = cam; });
  dirty = 2;
}
const fingers = new Map(); let pinch = 0;
const zoom = (k) => { cam.fov = THREE.MathUtils.clamp(cam.fov * k, 25, 100); cam.updateProjectionMatrix(); moved(); };
const el = renderer.domElement;
for (const t of ['touchstart', 'touchmove', 'gesturestart']) el.addEventListener(t, (e) => e.preventDefault(), { passive: false }); // no scrolling, page zoom or text selection on the picture
el.addEventListener('pointerdown', (e) => { if (inside()) { if (e.isPrimary) fingers.clear(); fingers.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); pinch = 0; } });
el.addEventListener('pointermove', (e) => {
  const p = fingers.get(e.pointerId); if (!p || !inside()) return;
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size > 1) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; return; }
  const k = THREE.MathUtils.degToRad(cam.fov) / el.clientHeight;
  look.yaw += dx * k; look.pitch = THREE.MathUtils.clamp(look.pitch + dy * k, -1.35, 1.35);
  cam.quaternion.setFromEuler(new THREE.Euler(look.pitch, look.yaw, 0, 'YXZ')); moved();
});
for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, (e) => { fingers.delete(e.pointerId); pinch = 0; });
el.addEventListener('wheel', (e) => { if (inside()) { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); } }, { passive: false });

function showWalls() {
  const w = built.wallMeshes, p = cam.position, all = inside();
  const hw = ROOM.w / 2, hd = ROOM.d / 2; w.left.visible = all || p.x > -hw; w.right.visible = all || S.view === 'bedroom' || p.x < hw; w.back.visible = all || S.view === 'wc' || p.z > -hd || (REAL && p.x < 1.15 - hw); // from behind on the hallway side you look into the toilet room, at the wall with its sink; on the bedroom side past it, into the shower
  w.front.visible = all || p.z < hd; // hide whatever stands between you and the room
  if (w.wcHall) { w.wcHall.visible = w.left.visible; w.wcBed.visible = w.right.visible && p.x < (LA.oldW ?? ROOM.w) - hw; w.wcFar.visible = all || p.z > -hd - 0.12 - LA.wcRoom.w; } // the small toilet room
  w.frontStub.visible = !w.front.visible;
  w.ceiling.visible = all || p.y < 2.5; w.ceilingGhost.visible = !w.ceiling.visible;
  built.studio.visible = !all; setLamps(built.scene);
}
function draw(p = sharp) {
  const c = renderer.domElement;
  if (S.mix > 0 && bones) { // while they are being rebuilt, the last picture stays
    bones.show(inside() ? 'inside' : S.view, cam); paint(p, bones, bonesEnv);
    if (S.mix < 1) { if (over.width !== c.width || over.height !== c.height) { over.width = c.width; over.height = c.height; } overDraw.drawImage(c, 0, 0); }
  }
  over.hidden = !(S.mix > 0 && S.mix < 1); over.style.opacity = S.mix;
  if (S.mix < 1 && built) { showWalls(); drawMirrors(renderer, built, cam); paint(p, built, env); }
  drawLabels();
}
function paint(p, { scene }, env) {
  p.render.scene = p.ao.scene = scene;
  const adapt = inside() ? 1 : 0.3, auto = THREE.MathUtils.clamp(Math.pow(0.42 / env.brightness, 0.6), 0.55, 1.6);
  p.balance.uniforms.mulRGB.value.set(1, 1, 1).lerp(env.balance, adapt);
  renderer.toneMappingExposure = inside() ? 1.25 * auto : 1 + (auto - 1) * 0.4;
  renderer.transmissionResolutionScale = p === quick || phone ? 0.6 : 1;
  p.composer.render();
}

const board = document.getElementById('labels'), NS = 'http://www.w3.org/2000/svg'; let tags = [], tagsFor = null;
function drawLabels() {
  const on = S.labels && S.mix >= 0.5 && bones && !inside(), key = on ? S.view + bones.scene.id : null; // new bricks and pipes, new labels
  if (key !== tagsFor) {
    tagsFor = key; tags = []; board.replaceChildren(); if (!on) return;
    const svg = document.createElementNS(NS, 'svg'); board.append(svg);
    for (const l of bones.labels) if (S.view === 'model' ? l.main : l.walls.includes(S.view)) {
      const text = Object.assign(document.createElement('span'), { textContent: tr(l.text) }), line = document.createElementNS(NS, 'path'), dot = document.createElementNS(NS, 'circle');
      dot.setAttribute('r', 4); dot.setAttribute('fill', l.color); svg.append(line, dot); board.append(text); tags.push({ l, text, line, dot });
    }
    for (const t of tags) { t.w = t.text.offsetWidth; t.h = t.text.offsetHeight; }
  }
  if (!on) return;
  const [w, h] = size(), v = new THREE.Vector3(), edge = w < 700 ? 6 : 16, gap = w < 700 ? 4 : 7;
  for (const t of tags) { v.copy(t.l.at).project(cam); t.x = (v.x + 1) / 2 * w; t.y = (1 - v.y) / 2 * h; }
  const byX = [...tags].sort((a, b) => a.x - b.x), half = Math.ceil(tags.length / 2);
  for (const col of [byX.slice(0, half), byX.slice(half)]) {
    const left = col[0] === byX[0]; col.sort((a, b) => a.y - b.y); let y = 10;
    for (const t of col) { t.ty = Math.max(y, t.y - t.h / 2); y = t.ty + t.h + gap; }
    let end = h - 10; for (const t of [...col].reverse()) { t.ty = Math.min(t.ty, end - t.h); end = t.ty - gap; }
    for (const t of col) {
      const x = left ? edge : w - edge - t.w, from = left ? x + t.w + 5 : x - 5, my = t.ty + t.h / 2;
      t.text.style.transform = `translate(${x}px,${t.ty}px)`; t.text.style.textAlign = left ? 'right' : 'left';
      t.line.setAttribute('d', `M${from} ${my}L${from + (left ? 10 : -10)} ${my}L${t.x} ${t.y}`); t.dot.setAttribute('cx', t.x); t.dot.setAttribute('cy', t.y);
    }
  }
}

renderer.domElement.addEventListener('webglcontextlost', () => { // the graphics chip was reset (another app can cause it too): start again, but not in a loop
  const last = +sessionStorage.getItem('reset') || 0;
  if (Date.now() - last > 30000) { sessionStorage.setItem('reset', Date.now()); location.reload(); } else say(tr('The picture stopped. Reload the page to continue'));
});

const LIGHTS = {
  ...Object.fromEntries(LA.lights.map((_, i) => [`spot${i}`, LA.lightNames?.[i] || { text: `${tr('Spotlight')} ${i + 1}` }])),
  strip: 'Shower LED strip', niches: 'Shelves in the walls', bench: 'Under the bench', showerMirror: 'Shower mirror', mirror: 'Sink mirror', lamps: 'Wall and hanging lamps', underSink: 'Under the sink', shelves: 'Shelves above the toilet', underToilet: 'Under the toilet',
  wcSpot: 'Toilet room, ceiling', wcShelves: 'Toilet room, shelves', wcUnderToilet: 'Toilet room, under the toilet', day: 'Daylight on the model',
};
function relight() { // the light that bounces around the room changes too, so photograph it again
  switchLights(built.scene, S.off); env?.dispose(); env = bakeBounce(renderer, built); dirty = 2;
}
function drawPanel() {
  const rows = () => [panel, ...panel.querySelectorAll('.set')], rolled = rows().map((e) => [e.scrollTop, e.scrollLeft]); // you stay where you were in the list, and on a phone in each row
  panel.innerHTML = '';
  const make = (tag, props = {}, parent = panel) => { const e = Object.assign(document.createElement(tag), props); parent.append(e); return e; };
  make('h1', { textContent: tr('Bathroom') });
  const group = (title, entries, current, choose) => {
    const s = make('section'); if (title) make('h2', { textContent: tr(title) }, s); const d = make('div', { className: 'set' }, s);
    for (const [k, label, tip, swatch] of entries) {
      const b = make('button', { title: tip ? tr(tip) : '', className: k === current ? 'on' : '', onclick: () => { if (k !== current) choose(k); } }, d);
      b.setAttribute('aria-pressed', k === current); if (swatch) make('i', { style: `background:${swatch}` }, b); b.append(tr(label));
    }
    return d;
  };
  if (!q.get('embed')) group('Layout', [['nook', 'The toilet next to the shower'], ['long', 'The long shower']], LA.id, (k) => { location.search = new URLSearchParams({ layout: k, palette: S.style, lang: tr.lang }); });
  if (REAL) {
    const g = group('Behind the walls', [['0', 'Finished room'], ['1', 'Bricks and pipes']], String(S.mix), (k) => { setMix(+k); saveURL(); drawPanel(); });
    if (S.mix > 0) {
      const b = make('button', { className: 'sw', onclick: () => { S.labels = !S.labels; saveURL(); if (!inside()) stand(); drawPanel(); } }, g); b.append(tr('Labels')); make('b', {}, b); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', S.labels);
      const s = make('section', { className: 'key' }); for (const k of Object.values(KINDS)) { const row = make('p', {}, s); make('i', { style: `background:${k.color}` }, row); row.append(tr(k.name)); }
      make('p', { className: 'small', textContent: tr('The large pipes in the shaft and the pipes in the bedroom come from photos. All other routes are a proposal.') }, s);
    }
  }
  if (LA.palettes.length > 1) group('Style', LA.palettes.map((k) => { const s = STYLES[k], fit = s.fit?.color || '#cf8a62'; return [k, s.short, s.label, `linear-gradient(135deg, ${s.swatch || s.showerWall.base} 58%, ${fit} 58%)`]; }), S.style, (k) => rebuild(() => { S.style = k; saveURL(); forgetSurfaces(); }));
  const front = group(LA.screens ? 'Shower front' : 'Shower', Object.entries(LA.screens || {}).map(([k, v]) => [k, v.short, v.label]), S.screen, (k) => rebuild(() => { S.screen = k; saveURL(); }));
  const toggle = (label, on, flip, to = front) => { const b = make('button', { className: 'sw', onclick: flip }, to); b.append(label.replace ? tr(label) : label.text); make('b', {}, b); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', on); };
  toggle('Door open', S.open, () => { S.open = !S.open; saveURL(); swingDoor(true); drawPanel(); });
  if (doorway()) Object.assign(front.lastElementChild, { disabled: true, title: tr('This tub sticks out through the door, so the door stays open') });
  if (LA.tubs) group('Inflatable tub', [['', 'No tub'], ...Object.entries(LA.tubs).map(([k, t]) => [k, t.label])], S.tub, (k) => rebuild(() => { S.tub = k; if (doorway()) S.open = true; saveURL(); }));
  if (LA.tub) toggle('Bathtub', S.tub, () => rebuild(() => { S.tub = !S.tub; saveURL(); }));
  if (LA.bench) toggle('Bench up', S.bench, () => rebuild(() => { S.bench = !S.bench; saveURL(); }));
  if (built) { // one switch per light, in the order of LIGHTS
    const there = circuits(built.scene), all = Object.keys(LIGHTS).filter((k) => there.has(k)), lamps = all.filter((k) => k !== 'day'), wall = LA.lightSwitch?.buttons;
    const flip = (keys, on) => { for (const k of keys) on ? S.off.delete(k) : S.off.add(k); saveURL(); relight(); drawPanel(); };
    if (wall) { const plate = group(LA.lightSwitch.label || 'Light switch by the door', [], null); for (const [label, keys] of wall) { const on = keys.some((k) => !S.off.has(k)); toggle(label, on, () => flip(keys, !on), plate); } } // the buttons on the wall
    const box = group(wall ? null : 'Lights', [], null), lit = lamps.some((k) => !S.off.has(k)); if (!wall) toggle('All lamps', lit, () => flip(lamps, !lit), box);
    const more = make('button', { className: 'more', onclick: () => { S.every = !S.every; drawPanel(); } }, box); more.append(tr('Every light, in the app')); more.setAttribute('aria-expanded', !!S.every);
    if (S.every) { if (wall) toggle('All lamps', lit, () => flip(lamps, !lit), box); for (const k of all) toggle(LIGHTS[k], !S.off.has(k), () => flip([k], S.off.has(k)), box); }
  }
  if (built?.partition && LA !== NOOK) group('Hand shower and controls', [['wall', 'On the solid wall'], ['back', LA.screens ? 'Middle of the back wall' : 'Middle of the long wall']], S.controls, (k) => rebuild(() => { S.controls = k; saveURL(); }));
  if (!q.get('embed')) { const links = make('div', { className: 'links' }); for (const [href, textContent] of [...(LA === NOOK ? [['blueprint-nook.html', 'Blueprint']] : LA === LONG ? [['blueprint.html', 'Blueprint']] : [])]) make('a', { href: `${href}${href.includes('?') ? '&' : '?'}lang=${tr.lang}`, textContent: tr(textContent) }, links); // the older layouts still open at ?layout=A, ?layout=nuclear and layouts.html, without a link: the handyman gets only these two
    make('a', { href: '#', lang: tr.lang === 'en' ? 'ro' : 'en', textContent: tr.lang === 'en' ? 'Română' : 'English', onclick: (e) => { e.preventDefault(); const p = new URLSearchParams(location.search); p.set('lang', tr.lang === 'en' ? 'ro' : 'en'); location.search = p; } }, links); }
  if (rows().length === rolled.length) rows().forEach((e, i) => { [e.scrollTop, e.scrollLeft] = rolled[i]; });
}

new ResizeObserver(() => { if (!built) return; const [w, h] = size(); renderer.setSize(w, h, false); both((p) => p.composer.setSize(w, h)); const keep = orbit && [cam.position.clone(), orbit.target.clone()]; if (keep) { cam.aspect = w / h; cam.updateProjectionMatrix(); } else stand(); dirty = 2; }).observe(stage);
setUp(); drawPanel();
window.viewer = { S, renderer, get built() { return built; }, get cam() { return cam; }, get orbit() { return orbit; }, draw, sharp, quick, moved, invalidate: () => { dirty = 2; } };
Promise.resolve(document.getElementById('last')?.decode()).catch(() => {}).then(() => requestAnimationFrame(() => setTimeout(build, 0)));
const stood = new THREE.Vector3(); // where the camera starts: only that view is worth keeping
function keepPicture() { // for the next visit with the same settings on the same screen
  if (cam.position.distanceTo(stood) > 0.01 || (S.mix > 0 && S.mix < 1) || q.get('embed')) return;
  try {
    const all = JSON.parse(localStorage.getItem('pictures') || '[]').filter(([k]) => k !== window.pictureKey(location.search));
    all.unshift([window.pictureKey(location.search), renderer.domElement.toDataURL('image/jpeg', 0.82)]);
    localStorage.setItem('pictures', JSON.stringify(all.slice(0, 4))); if (!came) localStorage.setItem('opening', location.search);
  } catch { localStorage.removeItem('pictures'); } // no room left: do without
}
function tick() {
  orbit?.update(); if (swing) moveDoor();
  if (performance.now() - movedAt < 160) { draw(quick); dirty = 1; return; } // the sharp picture follows once you stop
  if (dirty > 0) { dirty--; draw(); } // only draws when something changed, so an open page doesn't drain the battery
}
