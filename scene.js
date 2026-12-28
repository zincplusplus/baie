import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ROOM, STYLES } from './layouts.js';
import { rectOnWall, wetInterval, WALL_LEN, TOILET, INWARD, useRoom } from './geom.js';
import { SEALS, ribbon } from './seals.js';
import { surface, wood, terry, flutes, ripple, nozzles, rng } from './textures.js';
RectAreaLightUniformsLib.init(); // soft LED-strip lights (ceiling slot, under-glow)

const { h: H, t: T } = ROOM;
let W = ROOM.w, D = ROOM.d;       // set for each layout in buildScene
const SPAN = 2;       // metres of wall finish drawn on one sheet: the longest wall
const X = (x) => x - W / 2;
const Z = (z) => D / 2 - z;
export const V = (x, y, z) => new THREE.Vector3(X(x), y, Z(z));

const WALLROT = { left: Math.PI / 2, right: -Math.PI / 2, back: 0, front: Math.PI };
const WALLSIGN = { left: 1, right: -1, back: 1, front: -1 }; // does local +x follow increasing `a`?

function grainUV(geo, R) {
  geo.computeBoundingBox();
  const s = geo.boundingBox.getSize(new THREE.Vector3()).toArray(), long = s.indexOf(Math.max(...s));
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, ou = R(), ov = R();
  for (let i = 0; i < p.count; i++) {
    const N = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs), P = [p.getX(i), p.getY(i), p.getZ(i)], a = N.indexOf(Math.max(...N));
    const [b, c] = [0, 1, 2].filter((k) => k !== a), along = b === long || (c !== long && s[b] > s[c]) ? b : c, across = along === b ? c : b;
    uv.setXY(i, P[along] * (a === long ? 0.15 : 1) + ou, P[across] / 0.4 + ov);
  }
  return geo;
}
function loft(rings, { closed = true, capEnd = false } = {}) {
  const n = rings[0].length, pos = [], idx = [];
  for (const r of rings) for (const v of r) pos.push(v.x, v.y, v.z);
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = j * n + i, b = j * n + ((i + 1) % n), c = a + n, d = b + n; idx.push(a, b, c, b, d, c);
  }
  if (capEnd) {
    const last = rings[rings.length - 1], base = pos.length / 3, m = last.reduce((s, v) => s.add(v), new THREE.Vector3()).divideScalar(n);
    pos.push(m.x, m.y, m.z); for (const v of last) pos.push(v.x, v.y, v.z);
    for (let i = 0; i < n; i++) idx.push(base, base + 1 + i, base + 1 + ((i + 1) % n));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const roundRect = (w, d, r, y, cx = 0, cz = 0, k = 10) => { // rounded rectangle seen from above
  const out = []; r = Math.min(r, w / 2 - 1e-4, d / 2 - 1e-4);
  for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]])
    for (let i = 0; i <= k; i++) { const a = ((a0 + i / k) * Math.PI) / 2; out.push(new THREE.Vector3(cx + sx * (w / 2 - r) + Math.cos(a) * r, y, cz + sz * (d / 2 - r) + Math.sin(a) * r)); }
  return out;
};
const dShape = (w, d, y, n = 44) => { // flat against the wall, rounded towards the room (toilet pan, seat, lid)
  const r = d * 0.6, zs = d - r, out = [], pw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  for (let i = 0; i < 8; i++) out.push(new THREE.Vector3(-w / 2, y, (zs * i) / 8));
  for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n); out.push(new THREE.Vector3((w / 2) * pw(Math.cos(a), 0.86), y, zs + r * pw(Math.sin(a), 0.86))); }
  for (let i = 7; i >= 0; i--) out.push(new THREE.Vector3(w / 2, y, (zs * i) / 8));
  return out;
};

export function buildScene(L, { cut = false, ceiling = true, style = null } = {}) {
  ({ w: W, d: D } = useRoom(L));
  const st = STYLES[style || L.style];
  const K = st.kit || {}; // style kit: swaps whole fixtures (screen, vanity, mirror, niches, fittings, lamps…), not just colours
  const scene = new THREE.Scene();
  const root = new THREE.Group();
  scene.add(root);
  const R = rng(21);
  const light = new THREE.Color(st.light).lerp(new THREE.Color('#ffffff'), 0.45); // every lamp is warm white, 2700 K; your eyes adapt to that a little, so the picture shows it slightly closer to white

  const std = (o) => new THREE.MeshStandardMaterial(o);
  const timber = (hex) => { const m = std({ ...wood(hex), roughness: 1 }); m.userData.wood = true; return m; };
  const cloth = (color) => { const t = terry().clone(); t.repeat.set(5, 5); t.needsUpdate = true; return std({ color, roughness: 1, normalMap: t, normalScale: new THREE.Vector2(0.9, 0.9), side: THREE.DoubleSide }); };
  const china = (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide });
  let circuit = ''; const glows = {}, lit = (l) => { l.userData.circuit = circuit; return l; };
  const glow = (kind, make) => ((glows[circuit] ??= {})[kind] ??= make());
  const M = {
    metal: std({ color: st.metal, metalness: 1, roughness: st.metalRough }),
    ceramic: china(st.basin),
    wood: timber(st.wood),
    bench: timber(st.bench),
    stone: std({ color: st.stone, roughness: 0.32 }),
    shell: std({ color: '#d8d1c6', roughness: 0.95 }),       // outside of the walls in the model view
    cap: std({ color: '#5a544c', roughness: 0.95 }),         // where a wall is cut
    cutTop: std({ color: '#2c2b29', roughness: 0.9 }),       // shadow gaps and other dark recesses
    ceiling: std({ color: st.ceiling, roughness: 0.95 }),
    white: std({ color: '#f1eee8', roughness: 0.45 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.02, transmission: 1, thickness: 0.01, ior: 1.5, attenuationColor: '#b9dccd', attenuationDistance: 0.12 }),
    glassEdge: std({ color: '#86b8a8', roughness: 0.15, transparent: true, opacity: 0.6 }),
    drain: std({ color: '#2a2a2a', metalness: 0.6, roughness: 0.4 }),
    get led() { return glow('led', () => std({ color: '#000', emissive: light, emissiveIntensity: 3 })); },
    get downlight() { return glow('downlight', () => std({ color: '#000', emissive: light, emissiveIntensity: 4 })); },
    get above() { return glow('above', () => new THREE.MeshBasicMaterial({ color: '#ffe2b8' })); },   // a ceiling spot, seen from above
    plant: std({ color: '#5d7a45', roughness: 0.6, side: THREE.DoubleSide }),
    soil: std({ color: '#3b2d22', roughness: 1 }),
    towel: cloth('#f3eee6'),
    amber: new THREE.MeshPhysicalMaterial({ color: '#5a2f12', roughness: 0.08, clearcoat: 1 }),
    cream: std({ color: '#e6dccb', roughness: 0.4 }),
    dark: std({ color: '#24211f', roughness: 0.4 }),
    wax: std({ color: '#f4ecdc', roughness: 0.55 }),
  };

  M.fit = st.fit
    ? std({ color: st.fit.color, metalness: st.fit.metal ?? 1, roughness: st.fit.rough ?? 0.35 })
    : L.screenFinish === 'copper' ? std({ color: '#cf8a62', metalness: 1, roughness: 0.3 }) : M.metal;
  const jets = (size) => { const m = M.fit.clone(), t = nozzles().clone(); t.repeat.set(size / 0.04, size / 0.04); t.needsUpdate = true; m.map = t; return m; }; // underside of a rain head
  const shadow = (m, cast = true, recv = true) => { m.castShadow = cast; m.receiveShadow = recv; return m; };

  const finishes = new Map();
  const finish = (o, rough, w = SPAN, h = H) => {
    const key = JSON.stringify([o, w, h]);
    if (!finishes.has(key)) { const { map, normalMap, roughnessMap } = surface({ rough, ...o }, w, h); finishes.set(key, std({ map, normalMap, roughnessMap, roughness: 1 })); }
    return finishes.get(key);
  };
  const wcWall = st.wcWall || { ...st.showerWall, base: st.dryWall.base, vary: (st.showerWall.vary || 0) * 0.2, depth: st.showerWall.zellige ? 0.05 : undefined, grout: st.dryWall.base, rough: 0.2 };
  const sheet = (w, h, u0, v0, mat, flip = false) => {
    const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (u0 + (flip ? 1 - uv.getX(i) : uv.getX(i)) * w) / SPAN, (v0 + uv.getY(i) * h) / H);
    return shadow(new THREE.Mesh(geo, mat), false);
  };

  const flutedGlass = (len) => {
    const n = flutes().clone(); n.repeat.set(Math.max(1, Math.round(len / 0.025)), 1); n.needsUpdate = true;
    return new THREE.MeshPhysicalMaterial({
      color: '#ffffff', roughness: 0.18, transmission: 1, thickness: 0.08, ior: 1.45, normalMap: n, normalScale: new THREE.Vector2(0.7, 0.7),
      attenuationColor: '#c4e0d3', attenuationDistance: 1.6,
    });
  };
  const add = (m, parent = root) => { parent.add(m); return m; };
  const blockGlass = () => (M.block ??= new THREE.MeshPhysicalMaterial({ color: '#f4fffb', roughness: 0.06, transmission: 1, thickness: 0.16, ior: 1.42, normalMap: ripple(), normalScale: new THREE.Vector2(0.9, 0.9), attenuationColor: '#bfe3d6', attenuationDistance: 0.5 }));
  const glassBlockWall = (x0, x1, z, y0, y1, cutEnd) => { // wall along x; any part block goes at cutEnd ('x0'|'x1'), cut courses at the top
    const B = 0.2, t = 0.08, J = 0.01, w = x1 - x0, h = y1 - y0;
    const nC = Math.floor(w / B + 1e-6), remC = w - nC * B, cols = Array(nC).fill(B);
    if (remC > 0.02) cutEnd === 'x0' ? cols.unshift(remC) : cols.push(remC);
    const nR = Math.floor(h / B + 1e-6), remR = h - nR * B, rows = Array(nR).fill(B);
    if (remR > 0.02) rows.push(remR);
    const mortar = std({ color: '#ebe7df', roughness: 0.9 }), blocks = [];
    let cx = x0;
    for (const cw of cols) {
      let cy = y0;
      for (const rh of rows) { const c = V(cx + cw / 2, cy + rh / 2, z); blocks.push(new RoundedBoxGeometry(cw - J, rh - J, t, 3, 0.012).translate(c.x, c.y, c.z)); cy += rh; }
      cx += cw;
    }
    add(shadow(new THREE.Mesh(mergeGeometries(blocks), blockGlass()), false));
    const jt = { z0: z - t / 2 + 0.004, z1: z + t / 2 - 0.004 };
    for (let i = 0, ax = x0; i <= cols.length; ax += cols[i] ?? 0, i++) boxR({ x0: Math.max(x0, ax - J / 2), x1: Math.min(x1, ax + J / 2), ...jt }, y0, y1, mortar);
    for (let i = 0, ay = y0; i <= rows.length; ay += rows[i] ?? 0, i++) boxR({ x0, x1, ...jt }, Math.max(y0, ay - J / 2), Math.min(y1, ay + J / 2), mortar);
  };
  const boxR = (r, y0, y1, mat, parent = root) => {
    const geo = new THREE.BoxGeometry(r.x1 - r.x0, y1 - y0, r.z1 - r.z0);
    const m = new THREE.Mesh(mat.userData.wood ? grainUV(geo, R) : geo, mat);
    m.position.copy(V((r.x0 + r.x1) / 2, (y0 + y1) / 2, (r.z0 + r.z1) / 2));
    return add(shadow(m), parent);
  };
  const wallGroup = (wall, a, off = 0) => {
    const r = rectOnWall(wall, a, a, off, off);
    const g = new THREE.Group();
    g.position.copy(V(r.x0, 0, r.z0));
    g.rotation.y = WALLROT[wall];
    return add(g);
  };
  const shelfStrip = (r, wall, y, up = false) => {
    const h = 0.006, alongX = r.x1 - r.x0 > r.z1 - r.z0, len = alongX ? r.x1 - r.x0 : r.z1 - r.z0, s = up ? 1 : -1, back = { left: [-1, 0], right: [1, 0], front: [0, -1], back: [0, 1] }[wall];
    boxR(r, up ? y : y - h, up ? y + h : y, M.led).castShadow = false;
    const x = (r.x0 + r.x1) / 2 - back[0] * 0.035, z = (r.z0 + r.z1) / 2 - back[1] * 0.035, rl = lit(new THREE.RectAreaLight(light, 45, len, 0.012));
    rl.position.copy(V(x, y + s * 0.008, z)); rl.lookAt(V(x + back[0] * 0.5, y + s * 1.008, z + back[1] * 0.5)); add(rl);
  };
  const underGlow = (g, x, y, z, w, d, power) => {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M.led);
    strip.rotation.x = Math.PI / 2; strip.position.set(x, y, z); g.add(strip);
    const rl = lit(new THREE.RectAreaLight(light, power, w, d));
    rl.position.set(x, y - 0.002, z); rl.rotation.x = -Math.PI / 2; g.add(rl);
  };
  const usbPlate = (g, x, y, z = 0, ports = [-0.013, 0.013]) => { // a small plate with USB-C ports
    const plate = std({ color: wcWall.base, roughness: 0.55 }), port = std({ color: '#2b2927', roughness: 0.5 });
    place(rbox(0.058, 0.026, 0.004, 0.0018, plate), x, y, z + 0.002, g);
    for (const dx of ports) place(rbox(0.0095, 0.0036, 0.003, 0.0014, port), x + dx, y, z + 0.0035, g);
  };
  const speaker = (g, x, y, z, from) => { // Sonos Roam 2 standing up, with its short cable to the port at `from`
    const grille = std({ color: '#ece8e1', roughness: 0.75 }), end = std({ color: '#dcd7cf', roughness: 0.5 }), cable = std({ color: '#d8d3ca', roughness: 0.6 });
    const slab = (h, inset, m) => { // the same rounded outline all the way up
      const w = 0.031 - inset, d = 0.030 - inset, r = 0.019 - inset, sh = new THREE.Shape(); sh.moveTo(-w + r, -d);
      for (const [cx, cy, a] of [[w - r, -d + r, -0.5], [w - r, d - r, 0], [-w + r, d - r, 0.5], [-w + r, -d + r, 1]]) sh.absarc(cx, cy, r, a * Math.PI, (a + 0.5) * Math.PI, false);
      const o = shadow(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 10 }), m)); o.rotation.x = -Math.PI / 2; return o;
    };
    for (const [y0, h, inset, m] of [[0, 0.003, 0.003, end], [0.003, 0.012, 0, end], [0.015, 0.001, 0.0008, hole], [0.016, 0.136, 0, grille], [0.152, 0.001, 0.0008, hole], [0.153, 0.012, 0, end], [0.165, 0.003, 0.003, end]]) place(slab(h, inset, m), x, y + y0, z, g);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 20; j++) { const d = new THREE.Mesh(dot, hole); d.position.set(x - 0.016 + i * 0.004, y + 0.03 + j * 0.0058, z + 0.0302); g.add(d); }
    g.add(tube([[from[0], from[1], from[2] + 0.004], [from[0], from[1] - 0.008, from[2] + 0.014], [(from[0] + x) / 2, y + 0.012, (from[2] + z) / 2 - 0.004], [x, y + 0.03, z - 0.029]], 0.0016, cable, 24));
  };
  const dot = new THREE.CircleGeometry(0.0009, 8), hole = std({ color: '#9b958b', roughness: 0.9 });
  const socket = (g, x, y) => { // one earthed 230 V socket, on a wall
    place(rbox(0.085, 0.085, 0.01, 0.004, M.ceramic), x, y, 0.005, g);
    place(new THREE.Mesh(new THREE.TorusGeometry(0.0205, 0.0018, 10, 40), M.white), x, y, 0.0102, g);
    place(cyl(0.0195, 0.0195, 0.001, M.cream, 32), x, y, 0.0103, g).rotation.x = Math.PI / 2;
    for (const dx of [-0.0095, 0.0095]) place(cyl(0.0025, 0.0025, 0.0012, M.drain, 12), x + dx, y, 0.0106, g).rotation.x = Math.PI / 2;
  };
  const lightButtons = (g, y) => { // a plate with four buttons for the smart lights, the size of one socket
    place(rbox(0.085, 0.085, 0.009, 0.004, M.ceramic), 0, y, 0.0045, g); place(rbox(0.069, 0.069, 0.002, 0.0008, M.cutTop), 0, y, 0.0088, g);
    for (const x of [-1, 1]) for (const s of [-1, 1]) { place(rbox(0.0335, 0.0335, 0.005, 0.0016, M.ceramic), x * 0.0173, y + s * 0.0173, 0.0115, g); place(cyl(0.0016, 0.0016, 0.0006, M.fit, 16), x * 0.0173, y + s * 0.0173, 0.0142, g).rotation.x = Math.PI / 2; }
  };
  const cyl = (r0, r1, h, mat, seg = 40) => shadow(new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat));
  const rbox = (w, h, d, r, mat) => { const geo = new RoundedBoxGeometry(w, h, d, 4, r); return shadow(new THREE.Mesh(mat.userData.wood ? grainUV(geo, R) : geo, mat)); };
  const lathe = (pts, mat, seg = 72) => shadow(new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), mat));
  const tube = (pts, r, mat, seg = 48) => shadow(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 14), mat));
  const place = (m, x, y, z, parent) => { m.position.set(x, y, z); parent.add(m); return m; };

  const pumpBottle = (g, x, y, z, h, mat) => {
    const r = h * 0.2;
    place(lathe([[0, 0], [r * 0.94, 0], [r, 0.004], [r, h * 0.68], [r * 0.9, h * 0.76], [r * 0.42, h * 0.83], [r * 0.42, h * 0.88], [0, h * 0.88]], mat, 40), x, y, z, g);
    place(cyl(r * 0.46, r * 0.46, h * 0.07, M.dark, 24), x, y + h * 0.9, z, g);
    place(cyl(0.003, 0.003, h * 0.12, M.dark, 10), x, y + h * 0.98, z, g);
    place(rbox(0.012, 0.007, 0.036, 0.003, M.dark), x, y + h * 1.04, z + 0.01, g);
    const label = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.012, r * 1.012, h * 0.3, 24, 1, true, -0.8, 1.6), mat === M.amber ? M.cream : M.dark); place(label, x, y + h * 0.38, z, g);
  };
  const foldedTowels = (g, x, y, z, w, d, n) => { for (let k = 0; k < n; k++) place(rbox(w * (1 - 0.015 * ((k * 7) % 3)), 0.047, d, 0.021, M.towel), x + ((k * 5) % 3 - 1) * 0.003, y + 0.0235 + k * 0.0465, z, g); };
  const pottedPlant = (g, x, y, z, s = 1) => {
    place(lathe([[0, 0], [0.036 * s, 0], [0.05 * s, 0.09 * s], [0.046 * s, 0.09 * s], [0.044 * s, 0.08 * s], [0, 0.08 * s]], M.ceramic, 40), x, y, z, g);
    place(cyl(0.044 * s, 0.044 * s, 0.004, M.soil, 24), x, y + 0.079 * s, z, g);
    const pos = [], idx = [];
    for (let i = 0; i < 20; i++) {
      const a = i * 2.4, len = (0.1 + R() * 0.09) * s, lean = 0.15 + R() * 0.75, wd = (0.007 + R() * 0.006) * s, base = pos.length / 3, dx = Math.cos(a), dz = Math.sin(a) * 0.55;
      for (let k = 0; k <= 7; k++) {
        const t = k / 7, out = (0.012 + lean * len * t * t) * 1, up = len * (t - 0.35 * lean * t * t), hw = wd * Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.82)) + 0.0006;
        pos.push(x + dx * out - dz * hw, y + 0.078 * s + up, z + dz * out + dx * hw, x + dx * out + dz * hw, y + 0.078 * s + up, z + dz * out - dx * hw);
        if (k) { const b = base + k * 2; idx.push(b - 2, b - 1, b, b - 1, b + 1, b); }
      }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); geo.setIndex(idx); geo.computeVertexNormals();
    geo.translate(-x, 0, 0); const leaves = shadow(new THREE.Mesh(geo, M.plant)); leaves.position.x = x; g.add(leaves);
  };
  const hungTowel = (g, w, y, z, r, front, back, mat = M.towel) => {
    const nx = 40, ns = 60, geo = new THREE.PlaneGeometry(1, 1, nx, ns), p = geo.attributes.position, uv = geo.attributes.uv, arc = Math.PI * r, total = front + arc + back;
    for (let j = 0; j <= ns; j++) for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i, u = i / nx, s = (j / ns) * total; let py, pz, drop = 0;
      if (s < front) { drop = (front - s) / front; py = y - (front - s); pz = z + r; } else if (s < front + arc) { const a = (s - front) / r; py = y + Math.sin(a) * r; pz = z + Math.cos(a) * r; } else { drop = (s - front - arc) / back; py = y - (s - front - arc); pz = z - r; }
      const fold = (Math.sin(u * 15 + 0.6) * 0.007 + Math.sin(u * 31 + drop * 2) * 0.003) * Math.min(1, drop * 1.6);
      p.setXYZ(k, (u - 0.5) * w * (1 - 0.03 * drop), py, pz + (s < front ? fold + 0.004 * drop : -Math.abs(fold) * 0.4)); uv.setXY(k, u * w * 3, s * 3);
    }
    geo.computeVertexNormals(); g.add(shadow(new THREE.Mesh(geo, mat)));
  };
  const deckTap = (g, y, z, reach) => {
    place(lathe([[0, 0], [0.025, 0], [0.025, 0.004], [0.0185, 0.008], [0.0185, 0.135], [0.016, 0.139], [0, 0.139]], M.fit, 40), 0, y, z, g);
    g.add(tube([[0, y + 0.105, z], [0, y + 0.118, z + reach * 0.4], [0, y + 0.118, z + reach * 0.8], [0, y + 0.108, z + reach * 0.98], [0, y + 0.088, z + reach]], 0.0095, M.fit));
    place(cyl(0.0175, 0.0175, 0.018, M.fit), 0, y + 0.15, z, g);
    const lev = place(rbox(0.011, 0.006, 0.075, 0.0028, M.fit), 0, y + 0.164, z + 0.022, g); lev.rotation.x = -0.18;
  };

  M.sink = st.sink ? china(st.sink) : M.ceramic;
  M.slab = new THREE.MeshStandardMaterial({ color: st.slab || st.stone, roughness: 0.35 });
  M.gilt = new THREE.MeshStandardMaterial({ color: '#c9a24a', metalness: 1, roughness: 0.32 });
  M.frame = new THREE.MeshStandardMaterial({ color: st.frame || st.wood, roughness: 0.4 });
  Object.defineProperty(M, 'glow', { get: () => glow('glow', () => std({ color: '#fffaf2', emissive: '#ffe6c4', emissiveIntensity: 1.4, roughness: 0.4 })) });
  M.shade = new THREE.MeshStandardMaterial({ color: '#f1e8d8', emissive: '#ffd9a8', emissiveIntensity: 0.55, roughness: 0.9, side: THREE.DoubleSide });

  const crossHandle = (parent, x, y, z, axis = 'z') => {
    const h = new THREE.Group(); h.position.set(x, y, z); parent.add(h);
    const hub = cyl(0.011, 0.013, 0.035, M.fit, 16); if (axis === 'z') hub.rotation.x = Math.PI / 2; h.add(hub);
    const tip = axis === 'z' ? [0, 0, 0.02] : [0, 0.02, 0];
    for (const rot of [0, Math.PI / 2]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.011, 0.011), M.fit);
      bar.position.set(...tip); if (axis === 'z') bar.rotation.z = rot + Math.PI / 4; else bar.rotation.y = rot + Math.PI / 4;
      h.add(shadow(bar));
    }
    return h;
  };
  const sconce = (wall, a, y, kind) => {
    const g = wallGroup(wall, a);
    const plate = cyl(0.035, 0.035, 0.012, M.fit, 24); plate.rotation.x = Math.PI / 2; plate.position.set(0, y, 0.006); g.add(plate);
    circuit = 'lamps';
    const arm = cyl(0.007, 0.007, 0.12, M.fit, 12); arm.rotation.x = Math.PI / 2; arm.position.set(0, y, 0.06); g.add(arm);
    if (kind === 'shade') {
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, 0.12, 32, 1, true), M.shade); sh.position.set(0, y + 0.05, 0.13); g.add(sh);
    } else {
      const cage = new THREE.Mesh(new THREE.SphereGeometry(0.058, 24, 16), M.glow); cage.position.set(0, y + 0.03, 0.13); g.add(cage);
      const cap = cyl(0.025, 0.025, 0.03, M.fit, 16); cap.position.set(0, y - 0.03, 0.13); g.add(cap);
    }
    const pl = lit(new THREE.PointLight(light, 0.45, 2.2, 2)); pl.position.set(0, y + 0.03, 0.2); g.add(pl);
    if (cut) wallMeshes[wall].attach(g);
  };
  const pendant = (x, z, yBottom, r) => {
    circuit = 'lamps';
    const yc = yBottom + r;
    const cord = cyl(0.003, 0.003, H - yc - r * 0.9, M.cutTop, 6); cord.position.copy(V(x, (H + yc + r * 0.9) / 2, z)); add(cord);
    const rose = cyl(0.04, 0.04, 0.012, M.fit, 24); rose.position.copy(V(x, H - 0.006, z)); add(rose);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), M.glow); globe.position.copy(V(x, yc, z)); add(globe);
    const pl = lit(new THREE.PointLight(light, 0.9, 3, 2)); pl.position.copy(V(x, yc - r - 0.02, z)); add(pl);
  };

  const level = (m, x, y, z) => { m.rotation.x = -Math.PI / 2; m.position.copy(V(x, y, z)); return add(shadow(m, false)); };
  level(new THREE.Mesh(new THREE.PlaneGeometry(W, D), finish(st.floor, 0.5, W, D)), W / 2, 0, D / 2);
  if (st.showerFloor && L.shower) { // the shower gets its own floor tile so the zone reads from the door
    const sh = L.shower, sw = sh.x1 - sh.x0, sdp = sh.z1 - sh.z0;
    level(new THREE.Mesh(new THREE.PlaneGeometry(sw, sdp), finish(st.showerFloor, 0.5, sw, sdp)), (sh.x0 + sh.x1) / 2, 0.0012, (sh.z0 + sh.z1) / 2);
  }

  if (cut) { // the table the model stands on: plain, with one soft shadow under the walls
    const n = 512, c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d'), size = 7, k = n / size, half = (W / 2 + T) * k, near = (D / 2 + T) * k, far = near + (L.wcRoom ? (L.wcRoom.w + T) * k : 0);
    for (const [blur, al] of [[70, 0.34], [22, 0.3]]) { g.shadowColor = `rgba(52,42,32,${al})`; g.shadowBlur = blur; g.shadowOffsetX = n * 2; g.fillStyle = '#000'; g.fillRect(n / 2 - half - n * 2, n / 2 - far, half * 2, near + far); }
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.004; ground.renderOrder = -1; add(ground);
  }

  const wcEnd = L.toilet.wall === 'right' ? 'x1' : 'x0', byWC = (p) => Math.abs(p[wcEnd] - (L.shower?.[wcEnd] ?? 0)) < 0.011; // which end of the screen line the toilet is at
  const niches = (L.niches || (L.niche ? [L.niche] : [])).map((n) => (n.shelves && L.wcShelfEnd ? { ...n, a1: L.wcShelfEnd } : n));
  const holesFor = (wall) => {
    const hs = [];
    if (wall === 'front') hs.push({ a0: L.door.x0, a1: L.door.x1, y0: 0, y1: 2.05 });
    for (const n of niches) if (n.wall === wall && !n.face) hs.push(n);
    return hs;
  };
  const finishSegments = (wall) => {
    if (L.finishes?.[wall]) return L.finishes[wall];
    if (wall === 'front') return wcEnd === 'x0' ? [{ a0: 0, a1: L.door.x0, wc: true }, { a0: L.door.x0, a1: WALL_LEN.front }] : [{ a0: 0, a1: L.door.x1 }, { a0: L.door.x1, a1: WALL_LEN.front, wc: true }];
    const wet = wetInterval(wall, L.shower);
    const len = WALL_LEN[wall];
    if (!wet) return [{ a0: 0, a1: len, wet: false }];
    const segs = [];
    if (wet[0] > 0) segs.push({ a0: 0, a1: wet[0], wet: false });
    segs.push({ a0: wet[0], a1: wet[1], wet: true });
    if (wet[1] < len) segs.push({ a0: wet[1], a1: len, wet: false });
    return segs;
  };
  const cutAround = (a0, a1, y0, y1, holes) => {
    const rects = [{ a0, a1, y0, y1 }];
    for (const h of holes) {
      if (h.a1 <= a0 || h.a0 >= a1) continue;
      const i = rects.findIndex((r) => h.a0 >= r.a0 - 1e-6 && h.a1 <= r.a1 + 1e-6 && h.y0 >= r.y0 - 1e-6 && h.y1 <= r.y1 + 1e-6);
      if (i < 0) continue;
      const r = rects.splice(i, 1)[0];
      rects.push({ a0: r.a0, a1: h.a0, y0: r.y0, y1: r.y1 });
      rects.push({ a0: h.a1, a1: r.a1, y0: r.y0, y1: r.y1 });
      rects.push({ a0: h.a0, a1: h.a1, y0: r.y0, y1: h.y0 });
      rects.push({ a0: h.a0, a1: h.a1, y0: h.y1, y1: r.y1 });
    }
    return rects.filter((r) => r.a1 - r.a0 > 1e-4 && r.y1 - r.y0 > 1e-4);
  };
  const fillWall = (wall, a0, a1, y1, d0, d1, holes, grp) => {
    const room = holes.map((h) => ({ a0: Math.max(a0, h.a0 - 0.002), a1: Math.min(a1, h.a1 + 0.002), y0: Math.max(0, h.y0 - 0.002), y1: h.y1 + 0.002 }));
    for (const r of cutAround(a0, a1, 0, y1, room)) boxR(rectOnWall(wall, r.a0, r.a1, d0, d1), r.y0, r.y1, M.shell, grp);
  };
  function finishSurface(wall, seg, off, o, rough, holes, grp) {
    const segW = seg.a1 - seg.a0, mat = finish(o, rough);
    const shift = wall === 'right' ? (o.plain ? SPAN - segW : Math.floor((SPAN - segW) / o.tileW + 1e-6) * o.tileW) : 0; // so facing walls aren't twins
    const sgn = WALLSIGN[wall];
    for (const r of cutAround(seg.a0, seg.a1, 0, H, holes)) {
      const w = r.a1 - r.a0, h = r.y1 - r.y0;
      const m = sheet(w, h, shift + r.a0 - seg.a0, r.y0, mat, sgn < 0);
      const c = rectOnWall(wall, (r.a0 + r.a1) / 2, (r.a0 + r.a1) / 2, off, off);
      m.position.copy(V(c.x0, (r.y0 + r.y1) / 2, c.z0));
      m.rotation.y = WALLROT[wall];
      grp.add(m);
    }
  }
  const wallMeshes = {};
  for (const wall of ['left', 'right', 'back', 'front']) {
    const grp = new THREE.Group();
    wallMeshes[wall] = grp;
    add(grp);
    const len = WALL_LEN[wall];
    if (cut && wall === 'front') {
      const stub = new THREE.Group(); add(stub); wallMeshes.frontStub = stub;
      const wide = len + T, st0 = 0.14, d0 = L.door;
      boxR(rectOnWall(wall, -T, d0.x0, -T, -0.105), 0, st0 - 0.006, M.shell, stub);
      boxR(rectOnWall(wall, d0.x1, wide, -T, -0.105), 0, st0 - 0.006, M.shell, stub);
      boxR(rectOnWall(wall, -T, d0.x0, -T, 0), st0 - 0.004, st0, M.cap, stub);
      boxR(rectOnWall(wall, d0.x1, wide, -T, 0), st0 - 0.004, st0, M.cap, stub);
      boxR(rectOnWall(wall, -T + 0.001, d0.x0, -0.105, 0), 0, st0 - 0.006, M.shell, stub);
      boxR(rectOnWall(wall, d0.x1, wide - 0.001, -0.105, 0), 0, st0 - 0.006, M.shell, stub);
      grp.visible = false;
    }
    const holes = holesFor(wall), door = wall === 'front' ? L.door : null;
    const side = wall === 'left' || wall === 'right', b0 = side ? 0 : -T, b1 = side ? len : len + T;
    fillWall(wall, b0, b1, H - 0.008, -T, -0.0002, holes, grp);
    for (const h of door ? holes.slice(1) : holes) boxR(rectOnWall(wall, h.a0 - 0.002, h.a1 + 0.002, -T, -0.105), h.y0 - 0.002, h.y1 + 0.002, M.shell, grp); // behind each niche
    boxR(rectOnWall(wall, b0, b1, -T, 0), H - 0.005, H, M.cap, grp);
    if (door) { // painted reveals / frame
      const frame = M.white, fw = door.frame || 0.02;
      boxR(rectOnWall(wall, door.x0 - fw, door.x0, -T - 0.01, 0.012), 0, 2.05 + fw, frame, grp);
      boxR(rectOnWall(wall, door.x1, door.x1 + fw, -T - 0.01, 0.012), 0, 2.05 + fw, frame, grp);
      boxR(rectOnWall(wall, door.x0 - fw, door.x1 + fw, -T - 0.01, 0.012), 2.05, 2.05 + fw, frame, grp);
      boxR(rectOnWall(wall, door.x0, door.x1, -T, 0), -0.002, 0.004, M.stone, grp);
      boxR(rectOnWall(wall, door.x0 + 0.003, door.x1 - 0.003, -T, -T + 0.04), 0.008, 2.046, M.white, grp);
      const lx = door.hinge === 'x0' ? door.x1 - 0.06 : door.x0 + 0.06, dir = door.hinge === 'x0' ? -1 : 1;
      const bit = ([a0, a1, d0, d1], y0, y1) => boxR(rectOnWall(wall, a0, a1, d0 - T + 0.05, d1 - T + 0.05), y0, y1, M.fit, grp);   // depths counted from 1 cm in front of the leaf
      bit([lx - 0.026, lx + 0.026, -0.01, -0.002], 1.024, 1.076); bit([lx - 0.009, lx + 0.009, -0.002, 0.04], 1.041, 1.059); bit([Math.min(lx, lx + dir * 0.12), Math.max(lx, lx + dir * 0.12), 0.026, 0.042], 1.041, 1.059);
    }
    if (L.buildout?.wall === wall && L.buildout.a0 <= 0 && L.buildout.a1 >= len) continue; // fully behind the build-out, which has its own tiles
    for (const seg of finishSegments(wall)) {
      const isFeature = st.feature && (seg.feature || (seg.wet && L.sage && L.sage.featureWall === wall));
      const o = isFeature ? st.feature : seg.wet ? st.showerWall : seg.wc ? wcWall : st.dryWall;
      finishSurface(wall, seg, 0.0005 + (seg.off || 0), o, o.rough ?? (isFeature ? 0.18 : seg.wet ? 0.28 : 0.85), holes, grp);
    }
  }

  const claimFor = (wall, mark) => {
    for (const o of root.children.slice(mark)) if (!o.isLight && wallMeshes[wall] && !Object.values(wallMeshes).includes(o)) wallMeshes[wall].attach(o);
  };
  for (const bo of [L.buildout, L.falseWall]) if (bo) {
    const mark = root.children.length;
    const bodyMat = new THREE.MeshStandardMaterial({ color: st.showerWall.base, roughness: 0.4 });
    const below = H - 0.006;
    boxR(rectOnWall(bo.wall, bo.a0 + 0.008, bo.a1 - 0.002, -0.002, bo.d - 0.115), 0, below, M.shell);
    fillWall(bo.wall, bo.a0 + 0.008, bo.a1 - 0.002, below, bo.d - 0.115, bo.d - 0.001, niches.filter((n) => n.wall === bo.wall && n.face), root);
    if (bo.a0 > 0) boxR(rectOnWall(bo.wall, bo.a0, bo.a0 + 0.01, 0.002, bo.d), 0, below, bo === L.falseWall ? std({ color: st.dryWall.base, roughness: 0.85 }) : bodyMat);   // return facing the dry part of the room
    else if (cut) { // cut section above the front stub, stepping back where the shelves are open to the end
      const open = niches.find((n) => n.wall === bo.wall && n.face && n.a0 <= bo.a0 + 0.001), part = (y0, y1, d) => boxR(rectOnWall(bo.wall, bo.a0, bo.a0 + 0.006, 0, d), y0, y1, M.shell);
      if (open) { part(0.142, open.y0, bo.d); part(open.y0, open.y1, bo.d - 0.1); part(open.y1, below, bo.d); } else part(0.142, below, bo.d);
    }
    if (cut) boxR(rectOnWall(bo.wall, bo.a0 + 0.001, bo.a1 - 0.001, 0, bo.d), H - 0.004, H - 0.001, M.cap);   // top (cut-away only)
    const faceNiches = niches.filter((n) => n.wall === bo.wall && n.face);
    const sh = L.shower;
    const wet = bo.wall === 'left' || bo.wall === 'right' ? [sh.z0, sh.z1] : [sh.x0, sh.x1];
    const parts = [
      { a0: bo.a0, a1: Math.min(bo.a1, wet[0]), o: bo === L.falseWall ? st.dryWall : wcWall, r: 0.85 },
      { a0: Math.max(bo.a0, wet[0]), a1: Math.min(bo.a1, wet[1]), o: st.showerWall, r: 0.28 },
      { a0: Math.max(bo.a0, wet[1]), a1: bo.a1, o: st.dryWall, r: 0.85 },
    ];
    for (const pt of parts) if (pt.a1 - pt.a0 > 1e-4)
      finishSurface(bo.wall, pt, bo.d + 0.0005, pt.o, pt.o.rough ?? pt.r, faceNiches.filter((n) => n.a0 >= pt.a0 && n.a1 <= pt.a1), root);
    claimFor(bo.wall, mark);
  }

  function placeItems(kind, g0, y0, idx, spread = 1) {
    const g = new THREE.Group(), kids = () => g.children.forEach((c) => { c.position.x += (c.position.x < 0 ? -1 : 1) * spread; });
    g0.add(g);
    if (kind === 'towels') { foldedTowels(g, -0.1, y0, -0.002, 0.27, 0.085, 4); pumpBottle(g, 0.17, y0, 0, 0.17, M.amber); }
    else if (kind === 'plant') { pottedPlant(g, 0.13, y0, 0.005, 1); place(lathe([[0, 0], [0.034, 0], [0.036, 0.004], [0.036, 0.1], [0.033, 0.104], [0, 0.104]], M.dark, 40), -0.15, y0, 0, g); place(cyl(0.037, 0.037, 0.012, M.wood), -0.15, y0 + 0.11, 0, g); }
    else if (kind === 'candles') {
      for (const [x, h] of [[-0.17, 0.1], [-0.095, 0.065]]) { place(cyl(0.03, 0.03, h, M.wax), x, y0 + h / 2, 0, g); place(cyl(0.0008, 0.0008, 0.01, M.dark, 6), x, y0 + h + 0.005, 0, g); }
      place(lathe([[0, 0], [0.024, 0], [0.042, 0.035], [0.046, 0.075], [0.034, 0.125], [0.017, 0.16], [0.015, 0.19], [0.02, 0.2], [0.016, 0.2], [0.012, 0.19], [0, 0.19]], M.ceramic), 0.14, y0, 0, g);
    } else if (idx === 0) { pumpBottle(g, -0.2, y0, 0, 0.19, M.amber); pumpBottle(g, -0.12, y0, 0, 0.19, M.amber); pumpBottle(g, -0.04, y0, 0, 0.16, M.cream); place(rbox(0.09, 0.024, 0.055, 0.01, M.wax), 0.2, y0 + 0.012, 0, g); }
    else { foldedTowels(g, -0.18, y0, -0.002, 0.2, 0.085, 3); pottedPlant(g, 0.24, y0, 0.005, 0.9); }
    if (spread > 0) kids();
  }
  niches.forEach((n, idx) => {
    const mark = root.children.length;
    const f = n.face || 0;
    const nw = n.a1 - n.a0, lining = L.shower && n.a0 >= L.shower.z0 ? st.showerWall : wcWall; // lined with the finish around it
    const nicheMat = std({ color: lining.base, roughness: lining.rough ?? 0.4, side: THREE.BackSide });
    const m = boxR(rectOnWall(n.wall, n.a0, n.a1, f - 0.095, f + 0.001), n.y0, n.y1, nicheMat);
    m.castShadow = false;
    if (K.niche === 'arch' && n.y1 - n.y0 >= nw / 2 + 0.1) { // arched head: fill the two top corners with wall
      const r = nw / 2, sh = L.shower;
      const wet = n.wall === 'back' || ((n.wall === 'left' || n.wall === 'right') ? n.a0 >= sh.z0 : n.a0 >= sh.x0);
      const o = wet ? (L.sage?.featureWall === n.wall && st.feature ? st.feature : st.showerWall) : st.dryWall;
      const sp = new THREE.Shape(); sp.moveTo(-r - 0.001, 0); sp.lineTo(-r - 0.001, r + 0.004); sp.lineTo(r + 0.001, r + 0.004); sp.lineTo(r + 0.001, 0); sp.absarc(0, 0, r - 0.002, 0, Math.PI, false);
      const sg = wallGroup(n.wall, (n.a0 + n.a1) / 2, f + 0.0015);
      const spm = new THREE.Mesh(new THREE.ShapeGeometry(sp, 40), new THREE.MeshStandardMaterial({ color: o.base, roughness: o.rough ?? 0.6 }));
      spm.position.set(0, n.y1 - r - 0.004, 0); sg.add(spm);
      const lip = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.002, r - 0.002, 0.095, 40, 1, true, -Math.PI / 2, Math.PI), nicheMat);
      lip.rotation.x = -Math.PI / 2; lip.position.set(0, n.y1 - r - 0.004, -0.0475); sg.add(lip); // upper half-cylinder soffit
    }
    circuit = L.toilet && L.shower && L.toilet.wall === n.wall && n.a1 <= L.shower.z0 ? 'shelves' : 'niches';   // the ones above the toilet have their own switch
    boxR(rectOnWall(n.wall, n.a0 + 0.01, n.a1 - 0.01, f - 0.09, f - 0.07), n.y1 - 0.012, n.y1 - 0.002, M.led).castShadow = false;
    const lamps = (y, power, reach) => { for (const k of [0.22, 0.78]) { const at = n.a0 + (n.a1 - n.a0) * k, pc = rectOnWall(n.wall, at, at, f - 0.012, f - 0.012), pl = lit(new THREE.PointLight(light, power / 2, reach, 2)); pl.position.copy(V(pc.x0, y, pc.z0)); add(pl); } };
    lamps(n.y1 - 0.03, 0.2, 1.2);
    const g = wallGroup(n.wall, (n.a0 + n.a1) / 2, f - 0.05);
    const base = n.oak && st.oak ? 0.025 : 0;
    const woodM = st.oak ? M.wood : timber('#b8895a');
    if (n.oak) boxR(rectOnWall(n.wall, n.a0, n.a1, f - 0.095, f + 0.006), n.y0, n.y0 + 0.025, woodM);
    const levels = [n.y0 + (n.oak ? 0.025 : 0)];
    for (const sy of n.shelves || []) { // oak shelves inside the niche, each with an LED strip under its front edge
      boxR(rectOnWall(n.wall, n.a0, n.a1, f - 0.095, f + 0.006), sy, sy + 0.035, woodM);
      boxR(rectOnWall(n.wall, n.a0 + 0.01, n.a1 - 0.01, f - 0.02, f - 0.005), sy - 0.006, sy, M.led).castShadow = false;
      lamps(sy - 0.03, 0.12, 0.8);
      levels.push(sy + 0.035);
    }
    const kinds = Array.isArray(n.items) ? n.items : [n.items];
    levels.forEach((y0, li) => placeItems(kinds[li], g, y0, idx, Math.max(0, (nw - 0.64) / 2) * (kinds[li] ? 1 : 0)));
    claimFor(n.wall, mark);
  });

  if (L.speaker) {
    const p = L.speaker, mark = root.children.length, g = wallGroup(p.wall, p.at);
    usbPlate(g, 0, p.y + p.up, p.back, [0]); speaker(g, 0, p.y, p.depth, [0, p.y + p.up, p.back]); claimFor(p.wall, mark);
  }

  if (L.extractor) {
    const e = L.extractor;
    const mark = root.children.length;
    const g = wallGroup(e.wall, e.at, e.face || 0);
    const white = M.white;
    const disc = cyl(0.085, 0.085, 0.012, white, 48); disc.rotation.x = Math.PI / 2; disc.position.set(0, e.y, 0.006); g.add(disc);
    for (const r of [0.035, 0.055, 0.073]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0035, 8, 64), M.cutTop);
      ring.position.set(0, e.y, 0.012); g.add(ring);
    }
    const cap = cyl(0.02, 0.02, 0.006, white, 32); cap.rotation.x = Math.PI / 2; cap.position.set(0, e.y, 0.014); g.add(cap);
    claimFor(e.wall, mark);
  }

  const seatShell = (w, d, mat) => (y0, inset, fy) => { // rings from the bottom edge up and over to the middle
      const rings = [], cz = d * 0.45, base = dShape(w - 2 * inset, d - inset, 0);
      const ring = (k, f) => rings.push(base.map((v) => { const z = cz + (v.z - cz) * k; return new THREE.Vector3(v.x * k, f(Math.max(0, z)), Math.max(0, z)); }));
      ring(1, () => y0); ring(1, (z) => fy(z) - 0.012); ring(0.993, (z) => fy(z) - 0.005); ring(0.975, (z) => fy(z) - 0.0012);
      for (const k of [0.95, 0.85, 0.7, 0.55, 0.4, 0.25, 0.1, 0.01]) ring(k, fy);
      return shadow(new THREE.Mesh(loft(rings), mat));
    };
  function washletSeat(g, w, d, rim, z0, mat) {
    const tall = 0.104, front = 0.039, lid = (z) => { const t = Math.min(1, Math.max(0, (z - 0.10) / 0.24)); return rim + tall - (tall - front) * t * t * (3 - 2 * t); }, shell = seatShell(w, d, mat);
    place(shell(rim + 0.003, 0.003, (z) => Math.min(rim + 0.027, lid(z) - 0.012)), 0, 0, z0, g);   // seat
    place(shell(rim + 0.030, 0, lid), 0, 0, z0, g);                                               // lid
    place(rbox(w - 0.05, 0.078, 0.105, 0.012, mat), 0, rim + 0.042, z0 + 0.055, g);                // the unit under it, with the electronics
    const hinge = place(cyl(0.024, 0.024, w + 0.004, mat, 40), 0, rim + 0.084, z0 + 0.046, g); hinge.rotation.z = Math.PI / 2;
    place(new THREE.Mesh(new THREE.BoxGeometry(w - 0.05, 0.0012, 0.002), M.cutTop), 0, rim + tall + 0.0012, z0 + 0.074, g);
  }
  function tumaSeat(g, w, d, rim, z0, mat) {
    const back = 0.165, tall = 0.106, front = 0.05, top = (z) => rim + (z <= back ? tall : tall - (tall - front) * Math.pow((z - back) / (d - back), 1.15)), shell = seatShell(w, d, mat);
    place(shell(rim + 0.003, 0.002, () => rim + 0.026), 0, 0, z0, g);   // seat
    place(shell(rim + 0.030, 0, top), 0, 0, z0, g);                     // lid and housing, above a thin shadow line
    place(rbox(w - 0.03, 0.004, back - 0.03, 0.0018, M.white), 0, rim + tall + 0.001, z0 + back / 2 - 0.002, g); // cover plate
    place(new THREE.Mesh(new THREE.BoxGeometry(w - 0.012, 0.0012, 0.0025), M.cutTop), 0, rim + tall - 0.0002, z0 + back - 0.006, g); // joint between housing and lid
    for (let i = 0; i < 4; i++) { const b = place(cyl(0.0055, 0.0055, 0.002, M.cream, 20), w / 2 + 0.0002, rim + 0.066, z0 + 0.05 + i * 0.022, g); b.rotation.z = Math.PI / 2; } // buttons on the side
  }
  if (L.remote) { // slim white remote control in a wall holder
    const r = L.remote, rg = wallGroup(r.wall, r.at, r.off || 0);
    place(rbox(0.05, 0.05, 0.02, 0.005, M.white), 0, r.y - 0.05, 0.01, rg); place(rbox(0.042, 0.15, 0.013, 0.006, M.white), 0, r.y, 0.022, rg);
    for (let i = 0; i < 5; i++) { const b = place(cyl(i ? 0.0055 : 0.009, i ? 0.0055 : 0.009, 0.002, i ? M.dark : M.fit, 24), 0, r.y + 0.048 - (i ? 0.012 + i * 0.017 : 0), 0.0292, rg); b.rotation.x = Math.PI / 2; }
    if (cut) wallMeshes[r.wall].attach(rg);
  }
  function hangToilet(g, { pw, pd, rim, LD, tuma, washlet, pot, glow }) {
    const rings = [dShape(pw - 0.012, pd - 0.006, rim)];
    for (let i = 0; i <= 22; i++) { const t = i / 22; rings.push(dShape(pw * (1 - 0.44 * Math.pow(t, 2.6)), pd * (1 - 0.4 * Math.pow(t, 2.1)), rim - 0.004 - 0.285 * t)); }
    rings.push(dShape(pw * 0.5, pd * 0.55, rim - 0.297));
    place(shadow(new THREE.Mesh(loft(rings, { closed: false, capEnd: true }), pot)), 0, 0, LD, g);
    if (glow) underGlow(g, 0, 0.1, LD + pd * 0.28, pw - 0.18, pd - 0.32, 40);
    if (tuma) tumaSeat(g, pw, pd, rim, LD, pot); else if (washlet) washletSeat(g, pw + 0.011, pd - 0.001, rim, LD, pot);
    else for (const [y, th, k] of [[rim + 0.004, 0.012, 1.012], [rim + 0.021, 0.013, 1.02]]) {
      const sh = new THREE.Shape(dShape(pw * k - 0.008, pd * k - 0.05, 0).map((v) => new THREE.Vector2(v.x, v.z)));
      const slab = new THREE.ExtrudeGeometry(sh, { depth: th - 0.006, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 4 }).rotateX(Math.PI / 2);
      place(shadow(new THREE.Mesh(slab, M.ceramic)), 0, y + th - 0.003, LD + 0.044, g);
    }
    if (!tuma && !washlet) for (const hx of [-0.075, 0.075]) place(cyl(0.011, 0.011, 0.022, M.fit, 20), hx, rim + 0.014, LD + 0.026, g);
    const flush = washlet ? china('#f6f6f3') : M.fit; // the set comes with a white glass plate
    place(rbox(0.246, 0.164, 0.01, 0.004, flush), 0, 0.95, LD + 0.005, g);
    for (const [bx, bw] of [[-0.043, 0.128], [0.066, 0.082]]) place(rbox(bw, 0.136, 0.006, 0.0025, flush), bx, 0.95, LD + 0.0125, g);
  }
  {
    const tl = L.toilet; circuit = 'shelves';
    const flush = L.box || (L.buildout && L.buildout.wall === tl.wall && L.buildout.a0 <= tl.ledge[0] && L.buildout.a1 >= tl.ledge[1]);
    const LD = L.box ? L.box.d : flush ? L.buildout.d : TOILET.ledgeD; // WC hangs off the build-out face when there is one
    if (L.box) { // tiled box for the cistern, with a shelf on top
      const b = L.box, mark = root.children.length, mid = (b.a0 + b.a1) / 2, c = rectOnWall(b.wall, mid, mid, b.d, b.d), th = 0.03, tile = st.feature || wcWall;
      boxR(rectOnWall(b.wall, b.a0 + 0.001, b.a1 - 0.001, 0.001, b.d - 0.002), 0, b.h - th, M.shell);
      const f = sheet(b.a1 - b.a0, b.h - th, 0, 0, finish(tile, tile.rough ?? 0.4)); f.position.copy(V(c.x0, (b.h - th) / 2, c.z0)); f.rotation.y = WALLROT[b.wall]; add(f);
      boxR(rectOnWall(b.wall, b.a0 + 0.001, b.a1 - 0.001, 0.001, b.d + 0.012), b.h - th, b.h, M.wood);
      const sg = wallGroup(b.wall, mid, b.d / 2 - 0.01); placeItems('candles', sg, b.h, 0, 0.1);
      (b.shelves || []).forEach((y, i) => {
        boxR(rectOnWall(b.wall, b.a0 + 0.001, b.a1 - 0.001, 0.001, b.d - 0.02), y, y + 0.035, M.wood);
        const strip = rectOnWall(b.wall, b.a0 + 0.02, b.a1 - 0.02, 0.012, 0.024); shelfStrip(strip, b.wall, y);
        if (i === b.shelves.length - 1) shelfStrip(strip, b.wall, y + 0.035, true);   // nothing hangs above the top shelf, so it gets a strip of its own
        placeItems(i ? 'plant' : 'towels', sg, y + 0.035, 0, 0.08);
      });
      claimFor(b.wall, mark);
    }
    const ledgeR = tl.ledge && rectOnWall(tl.wall, tl.ledge[0], tl.ledge[1], 0, LD);
    const lw = wetInterval(tl.wall, L.shower);
    if (!flush) {
    if (st.oak) boxR(ledgeR, 0, TOILET.ledgeH, new THREE.MeshStandardMaterial({ color: st.dryWall.base, roughness: 0.85 }));
    else boxR(ledgeR, 0, TOILET.ledgeH, new THREE.MeshStandardMaterial({ color: lw ? st.stone : st.dryWall.base, roughness: 0.8 }));
    boxR(rectOnWall(tl.wall, tl.ledge[0], tl.ledge[1], 0, LD + 0.02), TOILET.ledgeH, TOILET.ledgeH + (st.oak ? 0.04 : 0.03), st.oak ? M.wood : M.stone);
    if (st.oak) { // floating oak shelves with LED under-glow, like the reference
      const a0 = tl.ledge[0] + 0.05, a1 = tl.ledge[1] - 0.05;
      for (const y of [1.5, 1.85]) {
        boxR(rectOnWall(tl.wall, a0, a1, 0, 0.2), y, y + 0.04, M.wood);
        boxR(rectOnWall(tl.wall, a0 + 0.02, a1 - 0.02, 0.17, 0.185), y - 0.006, y, M.led).castShadow = false;
        const pl = lit(new THREE.PointLight(light, 0.18, 0.9, 2));
        const pc = rectOnWall(tl.wall, (a0 + a1) / 2, (a0 + a1) / 2, 0.12, 0.12);
        pl.position.copy(V(pc.x0, y - 0.08, pc.z0)); add(pl);
      }
      const sg = wallGroup(tl.wall, (a0 + a1) / 2);
      const sgn = WALLSIGN[tl.wall], half = (a1 - a0) / 2;
      const t1 = rbox(0.24, 0.05, 0.16, 0.02, M.towel); t1.position.set(-sgn * (half - 0.16), 1.565, 0.1); sg.add(t1);
      const t2 = t1.clone(); t2.position.y = 1.615; sg.add(t2);
      const pot = cyl(0.06, 0.05, 0.12, M.ceramic, 24); pot.position.set(sgn * (half - 0.14), 1.95, 0.1); sg.add(pot);
      for (let i = 0; i < 7; i++) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), M.plant);
        leaf.scale.set(0.5, 1.5, 0.3);
        leaf.position.set(sgn * (half - 0.14) + Math.sin(i * 1.9) * 0.05, 2.07 + (i % 3) * 0.035, 0.1 + Math.cos(i * 1.9) * 0.04);
        leaf.rotation.z = Math.sin(i * 2.3) * 0.6; sg.add(shadow(leaf));
      }
      const frame = rbox(0.26, 0.32, 0.02, 0.004, M.wood); frame.position.set(0, 1.71, 0.035); sg.add(frame);
      const art = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.26), new THREE.MeshStandardMaterial({ color: '#efeae0', roughness: 0.9 }));
      art.position.set(0, 1.71, 0.046); sg.add(art);
      const candle = cyl(0.03, 0.03, 0.08, M.towel, 20); candle.position.set(sgn * (half - 0.12), 1.58, 0.1); sg.add(candle);
    }
    } // !flush
    const g = wallGroup(tl.wall, tl.at), tuma = tl.model === 'tuma', pw = tl.w ?? TOILET.panW, pd = tl.d ?? TOILET.panD, rim = tuma ? 0.375 : 0.4, pot = tuma ? china('#f4f3f0') : M.ceramic;
    circuit = 'underToilet'; hangToilet(g, { pw, pd, rim, LD, tuma, pot, glow: L.underGlow });
    if (!flush) {
    const ledgeLen = tl.ledge[1] - tl.ledge[0];
    const off = (tl.ledge[0] + tl.ledge[1]) / 2 - tl.at;
    const s = WALLSIGN[tl.wall]; // eslint-disable-line no-shadow
    const vase = cyl(0.045, 0.035, 0.18, M.ceramic, 24);
    vase.position.set(s * (off + ledgeLen * 0.3), TOILET.ledgeH + 0.03 + 0.09, 0.08); g.add(vase);
    for (let i = 0; i < 6; i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), M.plant);
      leaf.scale.set(0.5, 1.6, 0.25);
      leaf.position.set(s * (off + ledgeLen * 0.3) + Math.sin(i * 1.7) * 0.04, TOILET.ledgeH + 0.3 + (i % 3) * 0.04, 0.08 + Math.cos(i * 1.7) * 0.03);
      leaf.rotation.z = Math.sin(i * 2.1) * 0.5;
      g.add(shadow(leaf));
    }
    const towel = rbox(0.2, 0.06, 0.12, 0.025, M.towel);
    towel.position.set(s * (off - ledgeLen * 0.28), TOILET.ledgeH + 0.06, 0.08); g.add(towel);
    }
    const pp = L.paper;
    const pg = pp ? wallGroup(pp.wall, pp.at, pp.off || 0) : g;
    const ps = pp ? 0 : WALLSIGN[tl.wall] * (TOILET.panW / 2 + 0.14);
    const py = pp?.y ?? 0.7, pz = pp ? 0.075 : LD + 0.07;
    const roll = cyl(0.055, 0.055, 0.1, M.towel, 24);
    roll.rotation.z = Math.PI / 2;
    roll.position.set(ps, py, pz);
    pg.add(roll);
    const bar = cyl(0.006, 0.006, 0.12, M.fit, 12);
    bar.rotation.z = Math.PI / 2;
    bar.position.copy(roll.position); pg.add(bar);
    if (pp) { // slim oak-and-brass style bracket back to the wall
      const arm = cyl(0.006, 0.006, pz, M.fit, 12);
      arm.rotation.x = Math.PI / 2; arm.position.set(ps - 0.065, py, pz / 2); pg.add(arm);
      const rose = cyl(0.02, 0.02, 0.008, M.fit, 24);
      rose.rotation.x = Math.PI / 2; rose.position.set(ps - 0.065, py, 0.004); pg.add(rose);
      if (cut && !pp.off) wallMeshes[pp.wall].attach(pg); // hides with its wall in the cut-away
    }
  }

  function mouldedBasin(g, { w, d, h, y, z, r, deck, rim, deep, mat }) {
    const cz = z + d / 2, top = y + h, ww = w - 2 * rim, wd = d - deck - rim, wz = z + deck + wd / 2, q = Math.min(0.055, ww / 3);
    const rings = [
      roundRect(w - 0.016, d - 0.016, r, y, 0, cz), roundRect(w, d, r, y + 0.008, 0, cz), roundRect(w, d, r, top - 0.007, 0, cz), roundRect(w - 0.004, d - 0.004, r, top - 0.002, 0, cz), roundRect(w - 0.012, d - 0.012, r, top, 0, cz),
      roundRect(ww + 0.012, wd + 0.012, q + 0.006, top, 0, wz), roundRect(ww + 0.002, wd + 0.002, q, top - 0.003, 0, wz), roundRect(ww - 0.004, wd - 0.004, q, top - 0.012, 0, wz),
      roundRect(ww - 0.02, wd - 0.02, q, top - deep * 0.7, 0, wz), roundRect(ww - 0.045, wd - 0.045, q, top - deep * 0.92, 0, wz), roundRect(ww - 0.1, wd - 0.1, q, top - deep, 0, wz),
    ];
    g.add(shadow(new THREE.Mesh(loft(rings, { capEnd: true }), mat)));
    place(cyl(0.021, 0.021, 0.004, M.fit), 0, top - deep + 0.003, wz, g);
  }
  const seams = (g, v, y0, y1, z) => { for (let k = 1; k < 4; k++) place(new THREE.Mesh(new THREE.BoxGeometry(v.w - 0.03, 0.006, 0.006), M.cutTop), 0, y0 + ((y1 - y0) * k) / 4, z, g); }; // four drawers
  function vanityKit(kind, g, v) {
    const wallTap = (y, reach, handles) => { // spout straight out of the wall, plus handles
      const spout = cyl(0.011, 0.011, reach, M.fit, 16); spout.rotation.x = Math.PI / 2; spout.position.set(0, y, reach / 2); g.add(spout);
      const rose = cyl(0.03, 0.03, 0.008, M.fit, 24); rose.rotation.x = Math.PI / 2; rose.position.set(0, y, 0.004); g.add(rose);
      if (handles === 'cross') for (const hx of [-0.11, 0.11]) {
        const r2 = cyl(0.025, 0.025, 0.008, M.fit, 24); r2.rotation.x = Math.PI / 2; r2.position.set(hx, y, 0.004); g.add(r2);
        crossHandle(g, hx, y, 0.02, 'z');
      } else { const k = cyl(0.018, 0.018, 0.05, M.fit); k.rotation.x = Math.PI / 2; k.position.set(0.1, y, 0.025); g.add(k); }
    };
    if (kind === 'console') { // marble slab on a black steel frame, open shelf below, round vessel bowl
      const top = rbox(v.w + 0.04, 0.03, v.d, 0.004, M.stone); top.position.set(0, 0.835, v.d / 2); g.add(top);
      for (const lx of [-v.w / 2 + 0.011, v.w / 2 - 0.011]) for (const lz of [0.03, v.d - 0.02]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.82, 0.022), M.fit); leg.position.set(lx, 0.41, lz); g.add(shadow(leg));
      }
      for (const [w, d, x, z] of [[v.w, 0.022, 0, v.d - 0.02], [0.022, v.d - 0.05, -v.w / 2 + 0.011, v.d / 2 + 0.005], [0.022, v.d - 0.05, v.w / 2 - 0.011, v.d / 2 + 0.005]]) {
        for (const y of [0.805, v.clear + 0.011]) { const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.022, d), M.fit); r.position.set(x, y, z); g.add(shadow(r)); }
      }
      for (let k = 0; k < 4; k++) { // four open shelves
        const y = v.clear + 0.022 + k * Math.min(0.162, (0.8 - v.clear - 0.022) / 4); place(rbox(v.w - 0.03, 0.02, v.d - 0.06, 0.004, M.wood), 0, y + 0.01, v.d / 2 + 0.005, g);
        if (k < 3) foldedTowels(g, k % 2 ? 0.1 : -0.1, y + 0.02, v.d / 2, 0.3, 0.24, 2);
        if (k % 2) pumpBottle(g, -0.17, y + 0.02, v.d / 2, 0.11, M.amber);
      }
      const bowl = lathe([[0, 0], [0.12, 0], [0.17, 0.03], [0.18, 0.13], [0.172, 0.132], [0.16, 0.04], [0.11, 0.012], [0, 0.012]], M.sink);
      bowl.position.set(0, 0.85, v.d / 2 + 0.01); g.add(bowl);
      wallTap(1.1, v.d / 2 + 0.01 - 0.04, 'cross');
    } else if (kind === 'block') { // one rounded monolith floating off the wall, organic bowl, tall tap
      const y0 = v.clear, blk = rbox(v.w, 0.85 - y0, v.d, 0.075, M.slab); blk.position.set(0, (0.85 + y0) / 2, v.d / 2); g.add(blk); seams(g, { w: v.w - 0.1 }, y0 + 0.03, 0.82, v.d - 0.002);
      if (L.underGlow) underGlow(g, 0, y0 - 0.002, v.d / 2, v.w - 0.2, v.d - 0.2, 90);
      const bowl = lathe([[0, 0], [0.1, 0], [0.18, 0.025], [0.205, 0.09], [0.2, 0.1], [0.185, 0.04], [0.1, 0.012], [0, 0.012]], M.sink);
      bowl.scale.set(1, 1, 0.8); bowl.position.set(0, 0.85, v.d / 2 + 0.03); g.add(bowl);
      const body = cyl(0.016, 0.018, 0.27, M.fit, 24); body.position.set(0, 0.985, 0.04); g.add(body);
      const sp = cyl(0.009, 0.009, 0.14, M.fit, 16); sp.rotation.x = Math.PI / 2; sp.position.set(0, 1.11, 0.11); g.add(sp);
      const lev = cyl(0.006, 0.006, 0.06, M.fit, 12); lev.rotation.z = Math.PI / 2; lev.position.set(0.04, 1.06, 0.04); g.add(lev);
    } else if (kind === 'pedestal') { // classic pedestal basin, deck with two cross-head taps and a swan-neck spout
      const col = lathe([[0, 0], [0.13, 0], [0.13, 0.02], [0.09, 0.09], [0.066, 0.33], [0.08, 0.6], [0.13, 0.69], [0, 0.69]], M.sink);
      col.scale.set(1, 1, 0.8); col.position.set(0, 0, 0.2); g.add(col);
      const bowl = lathe([[0, 0], [0.12, 0], [0.24, 0.06], [0.28, 0.15], [0.285, 0.17], [0.262, 0.172], [0.238, 0.09], [0.12, 0.035], [0, 0.035]], M.sink);
      bowl.scale.set(1, 1, 0.78); bowl.position.set(0, 0.68, 0.235); g.add(bowl);
      const deck = rbox(0.5, 0.03, 0.1, 0.012, M.sink); deck.position.set(0, 0.84, 0.055); g.add(deck);
      for (const hx of [-0.11, 0.11]) {
        const vb = cyl(0.017, 0.02, 0.05, M.fit, 20); vb.position.set(hx, 0.88, 0.055); g.add(vb);
        crossHandle(g, hx, 0.91, 0.055, 'y');
      }
      const swan = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.855, 0.055), new THREE.Vector3(0, 1.0, 0.06), new THREE.Vector3(0, 1.03, 0.12), new THREE.Vector3(0, 0.97, 0.19),
      ]), 40, 0.011, 12), M.fit); g.add(shadow(swan));
    } else if (kind === 'rounded') { // floating oak unit with rounded front corners, four drawers, white solid-surface top with the basin moulded in
      const y0 = v.clear, topH = 0.11, bodyH = 0.91 - topH - y0; // the top is as deep as the basin, so the drawers start below it
      const body = rbox(v.w, bodyH, v.d - 0.02, 0.07, M.wood); body.position.set(0, y0 + bodyH / 2, (v.d - 0.02) / 2); g.add(body);
      seams(g, v, y0 + 0.02, y0 + bodyH - 0.01, v.d - 0.021);
      mouldedBasin(g, { w: v.w + 0.02, d: v.d + 0.01, h: topH, y: y0 + bodyH, z: 0, r: 0.06, deck: 0.13, rim: 0.045, deep: 0.1, mat: M.sink }); // basin moulded into the top
      if (L.underGlow) underGlow(g, 0, y0 - 0.002, v.d / 2, v.w - 0.1, v.d - 0.12, 90);
      if (v.tap === 'deck') deckTap(g, 0.91, 0.062, 0.135); else wallTap(1.05, 0.17, 'lever');
    } else if (kind === 'drum') { // chunky floating slab in the room colour carrying a sculptural drum basin
      const slab = rbox(v.w + 0.04, 0.1, v.d, 0.02, M.slab); slab.position.set(0, 0.75, v.d / 2); g.add(slab);
      place(rbox(v.w, 0.698 - v.clear, v.d - 0.02, 0.006, M.slab), 0, (0.698 + v.clear) / 2, (v.d - 0.02) / 2, g); seams(g, v, v.clear, 0.698, v.d - 0.021);
      if (L.underGlow) underGlow(g, 0, v.clear - 0.002, v.d - 0.06, v.w - 0.06, 0.02, 120);
      const drum = lathe([[0, 0], [0.18, 0], [0.19, 0.01], [0.19, 0.17], [0.18, 0.18], [0.158, 0.18], [0.15, 0.17], [0.15, 0.03], [0, 0.03]], M.sink);
      drum.position.set(0, 0.8, v.d / 2 + 0.01); g.add(drum);
      wallTap(1.08, v.d / 2 + 0.01 - 0.02, 'lever');
    }
  }
  function drawMirror(v, off = 0) {
    circuit = v.circuit || 'mirror';
    if (v.mirror?.bars) { // a plain mirror on a heating pad, with an upright light bar on each side that shines at your face
      const m = v.mirror, h = m.y1 - m.y0, y = (m.y0 + m.y1) / 2, g = wallGroup(v.wall, v.at, off);
      place(rbox(m.w - 0.04, h - 0.10, 0.003, 0.001, M.cutTop), 0, y, 0.0015, g);                      // heating pad
      place(shadow(rbox(m.w, h, 0.006, 0.002, M.cutTop)), 0, y, 0.006, g);
      place(new Reflector(new THREE.PlaneGeometry(m.w - 0.004, h - 0.004), { textureWidth: 768, textureHeight: Math.round(768 * h / m.w), color: 0xb8b8b8 }), 0, y, 0.0095, g);
      for (const s of [-1, 1]) {
        const x = s * (m.w / 2 + m.gap + m.bars / 2);
        place(rbox(m.bars + 0.004, h, 0.004, 0.001, M.fit), x, y, 0.002, g);                              // its rail
        place(new THREE.Mesh(new THREE.BoxGeometry(m.bars, h, 0.010), M.led), x, y, 0.009, g);
        const l = lit(new THREE.PointLight(light, 0.22, 1.6, 2)); l.position.set(x, y, 0.12); g.add(l);
      }
      if (cut) wallMeshes[v.wall].attach(g);
      return;
    }
    if (v.mirror?.edge) { // a mirror with rounded corners, a lit band around its edge and light on the wall behind it
      const m = v.mirror, h = m.y1 - m.y0, g = wallGroup(v.wall, v.at, off), y = (m.y0 + m.y1) / 2;
      const outline = (d, S = THREE.Shape) => { const s = new S(), a = m.w / 2 + d, b = h / 2 + d, r = m.r + d; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; };
      const band = outline(0); band.holes.push(outline(-m.edge, THREE.Path));
      place(new THREE.Mesh(new THREE.ShapeGeometry(outline(0.018), 24), M.led), 0, y, 0.003, g);                                                         // the glow on the wall
      place(shadow(new THREE.Mesh(new THREE.ExtrudeGeometry(outline(-0.036), { depth: 0.018, bevelEnabled: false, curveSegments: 24 }), M.cutTop)), 0, y, 0.004, g);   // aluminium frame
      place(new THREE.Mesh(new THREE.ExtrudeGeometry(outline(-0.0005), { depth: 0.007, bevelEnabled: false, curveSegments: 24 }), M.cutTop), 0, y, 0.022, g);
      place(new THREE.Mesh(new THREE.ShapeGeometry(band, 24), M.led), 0, y, 0.0302, g);
      place(new Reflector(new THREE.ShapeGeometry(outline(-m.edge), 24), { textureWidth: 1024, textureHeight: Math.round(1024 * h / m.w), color: 0xb8b8b8 }), 0, y, 0.0300, g);
      for (const dy of [-0.35, 0.35]) { const l = lit(new THREE.PointLight(light, 0.3, 1.8, 2)); l.position.set(0, y + dy, 0.16); g.add(l); }
      if (cut) wallMeshes[v.wall].attach(g);
      return;
    }
    if (K.mirror) { mirrorKit(K.mirror, v, off); return; }
    const mg = wallGroup(v.wall, v.at, off); mg.position.y = -(v.drop || 0);
    const mw = v.mirror.w, mh = v.mirror.y1 - v.mirror.y0, my = (v.mirror.y0 + v.mirror.y1) / 2;
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(mw + 0.05, mh + 0.05), M.led);
    halo.position.set(0, my, 0.003); mg.add(halo);
    const back = new THREE.Mesh(new THREE.BoxGeometry(mw - 0.04, mh - 0.04, 0.02), M.cutTop);
    back.position.set(0, my, 0.014); mg.add(back);
    const mirror = new Reflector(new THREE.PlaneGeometry(mw, mh), { textureWidth: 1024, textureHeight: Math.round(1024 * mh / mw), color: 0xb8b8b8 });
    mirror.position.set(0, my, 0.026); mg.add(mirror);
    const vl = lit(new THREE.PointLight(light, 0.4, 1.6, 2));
    vl.position.set(0, my - 0.2, 0.15); mg.add(vl);
    if (cut && !v.free) wallMeshes[v.wall].attach(mg);
  }
  function mirrorKit(kind, v, off = 0) {
    const mg = wallGroup(v.wall, v.at, off); mg.position.y = -(v.drop || 0);
    const refl = (geo, y, z = 0.022) => { const m = new Reflector(geo, { textureWidth: 1024, textureHeight: 1024, color: 0xb8b8b8 }); m.position.set(0, y, z); mg.add(m); return m; };
    let ly = 1.6;
    if (kind === 'round') { // round mirror in a chunky black frame
      const r = 0.3; ly = 1.62;
      const back = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.016, 64), M.cutTop); back.rotation.x = Math.PI / 2; back.position.set(0, ly, 0.008); mg.add(back);
      refl(new THREE.CircleGeometry(r - 0.004, 64), ly, 0.017);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.016, 12, 96), M.fit); rim.position.set(0, ly, 0.018); mg.add(shadow(rim));
    } else if (kind === 'pill') { // tall rounded mirror, frameless, LED halo behind
      const r = 0.25, yb = 1.26, hh = 1.0 - 2 * r;
      const pill = (rr) => { const sh = new THREE.Shape(); sh.moveTo(-rr, 0); sh.lineTo(-rr, hh); sh.absarc(0, hh, rr, Math.PI, 0, true); sh.lineTo(rr, 0); sh.absarc(0, 0, rr, 0, Math.PI, true); return sh; };
      const halo = new THREE.Mesh(new THREE.ShapeGeometry(pill(r + 0.025), 48), M.led); halo.position.set(0, yb + r, 0.004); mg.add(halo);
      const back = new THREE.Mesh(new THREE.ShapeGeometry(pill(r - 0.02), 48), M.cutTop); back.position.set(0, yb + r, 0.012); mg.add(back);
      refl(new THREE.ShapeGeometry(pill(r), 48), yb + r, 0.024);
      const vl = lit(new THREE.PointLight(light, 0.4, 1.6, 2)); vl.position.set(0, 1.5, 0.15); mg.add(vl);
      ly = 1.65;
    } else if (kind === 'arch') { // tall arched mirror with a slim brass outline
      const r = 0.3, yb = 1.26, hh = 0.74;
      const sh = new THREE.Shape(); sh.moveTo(-r, 0); sh.lineTo(r, 0); sh.lineTo(r, hh); sh.absarc(0, hh, r, 0, Math.PI, false); sh.lineTo(-r, 0);
      const back = new THREE.Mesh(new THREE.ShapeGeometry(sh, 48), M.cutTop); back.scale.set(1.02, 1.01, 1); back.position.set(0, yb - 0.005, 0.01); mg.add(back);
      refl(new THREE.ShapeGeometry(sh, 48), yb, 0.02);
      const pts = sh.getPoints(64).map((p) => new THREE.Vector3(p.x, p.y + yb, 0.022));
      const edge = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 200, 0.007, 8, true), M.fit); mg.add(edge);
      ly = 1.7;
    } else if (kind === 'gilt') { // antique-style gilded frame with a crest
      const w = 0.62, h = 0.86, fw = 0.075; ly = 1.62;
      refl(new THREE.PlaneGeometry(w - 2 * fw + 0.01, h - 2 * fw + 0.01), ly, 0.018);
      for (const [fx, fy, fwid, fh] of [[0, h / 2 - fw / 2, w, fw], [0, -h / 2 + fw / 2, w, fw], [-w / 2 + fw / 2, 0, fw, h - 2 * fw], [w / 2 - fw / 2, 0, fw, h - 2 * fw]]) {
        const p = rbox(fwid, fh, 0.04, 0.012, M.gilt); p.position.set(fx, ly + fy, 0.02); mg.add(p);
      }
      for (const [fx, fy, fwid, fh] of [[0, h / 2 - fw, w - 2 * fw, 0.012], [0, -h / 2 + fw, w - 2 * fw, 0.012], [-w / 2 + fw, 0, 0.012, h - 2 * fw], [w / 2 - fw, 0, 0.012, h - 2 * fw]]) {
        const bead = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, Math.max(fwid, fh), 8), M.gilt);
        if (fwid > fh) bead.rotation.z = Math.PI / 2; bead.position.set(fx, ly + fy, 0.042); mg.add(bead);
      }
      const crest = new THREE.Shape(); crest.moveTo(-0.17, 0); crest.quadraticCurveTo(-0.12, 0.13, 0, 0.12); crest.quadraticCurveTo(0.12, 0.13, 0.17, 0); crest.lineTo(-0.17, 0);
      const cm = new THREE.Mesh(new THREE.ExtrudeGeometry(crest, { depth: 0.025, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }), M.gilt);
      cm.position.set(0, ly + h / 2 - 0.01, 0.005); mg.add(shadow(cm));
    } else if (kind === 'scallop') { // scalloped mirror on a coloured scalloped backing
      const R = 0.285, n = 14; ly = 1.64;
      const scal = (rr, amp) => { const s2 = new THREE.Shape(); for (let i = 0; i <= 280; i++) { const t = (i / 280) * Math.PI * 2, r = rr + amp * Math.abs(Math.sin((n * t) / 2)); i ? s2.lineTo(Math.cos(t) * r, Math.sin(t) * r) : s2.moveTo(Math.cos(t) * r, Math.sin(t) * r); } return s2; };
      const back = new THREE.Mesh(new THREE.ExtrudeGeometry(scal(R + 0.035, 0.03), { depth: 0.02, bevelEnabled: false }), M.frame); back.position.set(0, ly, 0.002); mg.add(shadow(back));
      refl(new THREE.ShapeGeometry(scal(R - 0.01, 0.025), 1), ly, 0.024);
    }
    const vl = lit(new THREE.PointLight(light, 0.35, 1.6, 2)); vl.position.set(0, ly - 0.25, 0.2); mg.add(vl);
    if (cut && !v.free) wallMeshes[v.wall].attach(mg);
  }

  {
    circuit = 'underSink';
    const v = { ...L.vanity }, g = wallGroup(v.wall, v.at);
    if (v.drop && K.vanity !== 'pedestal') { g.position.y = -v.drop; v.clear += v.drop; } // the pedestal basin is low enough already
    if (v.sideTowel) { // seen from the front, on the left side of the cabinet
      const s = v.sideTowel, sg = new THREE.Group(); sg.position.set(-v.w / 2, 0, v.d / 2); sg.rotation.y = -Math.PI / 2; g.add(sg);
      const bar = place(cyl(0.006, 0.006, s.bar, M.fit, 20), 0, s.y, s.out, sg); bar.rotation.z = Math.PI / 2;
      for (const e of [-1, 1]) { const post = place(cyl(0.006, 0.006, s.out + 0.01, M.fit, 16), e * (s.bar / 2 - 0.012), s.y, (s.out - 0.01) / 2, sg); post.rotation.x = Math.PI / 2; }
      hungTowel(sg, s.w, s.y, s.out, 0.011, 0.44, 0.30, cloth('#ffffff'));
    }
    if (K.vanity) vanityKit(K.vanity, g, v);
    else {
    const cabY0 = v.clear, cabY1 = 0.82, n = v.drawers || 4, dh = (cabY1 - cabY0) / n, gap = 0.012;
    for (const sx of [-1, 1]) place(rbox(0.018, cabY1 - cabY0, v.d - 0.022, 0.002, M.wood), sx * (v.w / 2 - 0.009), (cabY0 + cabY1) / 2, (v.d - 0.022) / 2, g);
    place(rbox(v.w - 0.02, cabY1 - cabY0, 0.006, 0.001, M.wood), 0, (cabY0 + cabY1) / 2, 0.0035, g); // back panel
    place(rbox(v.w - 0.037, cabY1 - cabY0 - 0.002, v.d - 0.048, 0.002, M.cutTop), 0, (cabY0 + cabY1) / 2, 0.008 + (v.d - 0.048) / 2, g);
    for (let k = 0; k < n; k++) { // the gap above each front is the finger grip, lined in the fittings' metal
      place(rbox(v.w, dh - gap, 0.019, 0.0025, M.wood), 0, cabY0 + k * dh + (dh - gap) / 2, v.d - 0.0115, g);
      place(rbox(v.w - 0.04, 0.003, 0.014, 0.001, M.fit), 0, cabY0 + (k + 1) * dh - gap + 0.0005, v.d - 0.024, g);
    }
    place(rbox(v.w + 0.01, 0.02, v.d + 0.004, 0.004, M.stone), 0, 0.832, (v.d + 0.004) / 2, g);
    if (L.underGlow) underGlow(g, 0, cabY0 - 0.002, v.d - 0.06, v.w - 0.06, 0.02, 120);
    if (v.basin === 'deck') { // ceramic basin on the worktop, tap set into its own rear deck (no wall spout)
      mouldedBasin(g, { w: Math.min(0.5, v.w - 0.08), d: v.d - 0.05, h: 0.12, y: 0.842, z: 0.02, r: 0.035, deck: 0.085, rim: 0.016, deep: 0.1, mat: M.ceramic });
      deckTap(g, 0.962, 0.062, 0.135);
    } else {
      const sxs = Math.min(1.0, (v.w - 0.12) / 0.38), szs = Math.min(0.85, (v.d - 0.08) / 0.38);
      const prof = [[0, 0], [0.12, 0], [0.18, 0.04], [0.19, 0.12], [0.182, 0.122], [0.17, 0.045], [0.115, 0.012], [0, 0.012]].map(([x, y]) => new THREE.Vector2(x, y));
      const basin = shadow(new THREE.Mesh(new THREE.LatheGeometry(prof, 64), M.ceramic));
      basin.scale.set(sxs, 1, szs);
      basin.position.set(0, 0.85, v.d / 2 + 0.01); g.add(basin);
      const spoutLen = v.d / 2 + 0.01 - 0.02;
      const spout = cyl(0.011, 0.011, spoutLen, M.metal, 16);
      spout.rotation.x = Math.PI / 2;
      spout.position.set(0, 1.06, spoutLen / 2); g.add(spout);
      const rose = cyl(0.03, 0.03, 0.008, M.metal); rose.rotation.x = Math.PI / 2; rose.position.set(0, 1.06, 0.004); g.add(rose);
      const knob = cyl(0.018, 0.018, 0.05, M.metal); knob.rotation.x = Math.PI / 2; knob.position.set(0.13, 1.06, 0.025); g.add(knob);
      const soap = rbox(0.08, 0.03, 0.05, 0.012, M.wax);
      soap.position.set(v.w / 2 - 0.08, 0.865, v.d - 0.08); g.add(soap);
    }
    }
    if (K.mirror || v.mirror) drawMirror(v);
    else {
      const mr = Math.min(0.3, v.w / 2 - 0.02); circuit = 'mirror';
      const glow = new THREE.Mesh(new THREE.CircleGeometry(mr + 0.025, 64), M.led);
      glow.position.set(0, 1.55, 0.004); g.add(glow);
      const mirror = new Reflector(new THREE.CircleGeometry(mr, 64), { textureWidth: 1024, textureHeight: 1024, color: 0xb8b8b8 });
      mirror.position.set(0, 1.55, 0.03); g.add(mirror);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(mr, 0.004, 8, 96), M.metal);
      rim.position.set(0, 1.55, 0.03); g.add(rim);
      const disk = new THREE.Mesh(new THREE.CylinderGeometry(mr * 0.9, mr * 0.9, 0.022, 48), M.cutTop);
      disk.rotation.x = Math.PI / 2; disk.position.set(0, 1.55, 0.016); g.add(disk);
      const vl = lit(new THREE.PointLight(light, 0.35, 1.5, 2));
      vl.position.set(0, 1.55, 0.12); g.add(vl);
    }
    if (v.brushes) { // slim shelf under the mirror: a four-brush charging dock at the door end (its cable drops to the socket below), four toothpastes at the other
      const b = v.brushes, bw = b.wall || v.wall, sg = wallGroup(bw, b.at ?? v.at), sgn = -WALLSIGN[bw], top = b.y + 0.02, x0 = sgn * (b.w / 2 - 0.14); // sgn: towards the room's door
      place(rbox(b.w, 0.02, b.d, 0.003, M.wood), 0, b.y + 0.01, b.d / 2 + 0.001, sg);
      place(rbox(0.23, 0.018, 0.062, 0.008, M.white), x0, top + 0.009, b.d / 2, sg);
      ['#3f7fb0', '#d06a4c', '#5b9a6b', '#d9a93c'].forEach((c, i) => {
        const x = x0 + (i - 1.5) * 0.054, ring = std({ color: c, roughness: 0.4 }), y = top + 0.018, z = b.d / 2;
        place(lathe([[0, 0], [0.0125, 0], [0.0138, 0.008], [0.0138, 0.05], [0.0125, 0.1], [0.011, 0.138], [0.0065, 0.146], [0.0048, 0.152], [0.0042, 0.205], [0, 0.206]], M.white, 28), x, y, z, sg);
        place(cyl(0.0131, 0.0128, 0.012, ring, 28), x, y + 0.1, z, sg);
        const head = place(cyl(0.0068, 0.0068, 0.008, M.white, 20), x, y + 0.209, z + 0.002, sg); head.rotation.x = Math.PI / 2;
        const hair = place(cyl(0.0064, 0.006, 0.009, ring, 20), x, y + 0.209, z + 0.0105, sg); hair.rotation.x = Math.PI / 2;
        const two = b.rows === 2, tx = -sgn * (b.w / 2 - (two ? 0.024 : 0.035) - (two ? i >> 1 : i) * (two ? 0.042 : 0.047)), tz = two ? 0.028 + (i % 2) * 0.045 : z, rings = [];
        place(cyl(0.012, 0.0125, 0.02, M.white, 24), tx, top + 0.01, tz, sg);
        for (let k = 0; k <= 10; k++) { const t = k / 10; rings.push(roundRect(0.03 + 0.008 * t, 0.03 * (1 - t) + 0.0025, 0.015, 0.02 + 0.108 * t)); }
        place(shadow(new THREE.Mesh(loft(rings, { capEnd: true }), ring)), tx, top, tz, sg);
        place(shadow(new THREE.Mesh(loft([roundRect(0.0345, 0.0207, 0.0098, 0.055), roundRect(0.0365, 0.0126, 0.006, 0.09)]), M.white)), tx, top, tz, sg);
      });
      if (v.sockets) { const sx = sgn * v.sockets.off; sg.add(tube([[x0, top + 0.006, 0.02], [x0, top + 0.004, 0.006], [x0 + (sx - x0) * 0.3, b.y - 0.03, 0.006], [sx, v.sockets.y + 0.05, 0.02], [sx, v.sockets.y + 0.02, 0.034]], 0.0022, M.white)); const pl = place(cyl(0.018, 0.018, 0.03, M.white, 28), sx, v.sockets.y, 0.025, sg); pl.rotation.x = Math.PI / 2; }
      if (cut) wallMeshes[bw].attach(sg);
    }
    if (v.sockets) {
      const sw = v.sockets.wall || v.wall, sg = wallGroup(sw, v.sockets.at ?? v.at);
      for (const sx of v.sockets.offs?.map((o) => -WALLSIGN[sw] * o) || [-v.sockets.off, v.sockets.off]) {
        socket(sg, sx, v.sockets.y);
      }
      if (cut) wallMeshes[sw].attach(sg);
    }
  }

  for (const o of L.sockets || []) { const g = wallGroup(o.wall, o.at); socket(g, 0, o.y); if (cut) wallMeshes[o.wall].attach(g); } // loose sockets
  if (L.lightSwitch) { const o = L.lightSwitch, g = wallGroup(o.wall, o.at, o.off || 0); lightButtons(g, o.y); if (cut && !o.off) wallMeshes[o.wall].attach(g); }

  if (L.towel) {
    const tw = L.towel, g = wallGroup(tw.wall, (tw.a0 + tw.a1) / 2), w = tw.a1 - tw.a0; g.position.y = tw.up || 0;
    for (const sx of [-w / 2 + 0.015, w / 2 - 0.015]) {
      place(cyl(0.013, 0.013, 0.95, M.fit), sx, 1.05, 0.06, g);
      for (const y of [0.66, 1.44]) { const b = place(cyl(0.008, 0.008, 0.06, M.fit, 16), sx, y, 0.03, g); b.rotation.x = Math.PI / 2; }
    }
    for (let i = 0; i < 6; i++) { const rung = place(cyl(0.009, 0.009, w - 0.03, M.fit, 20), 0, 0.62 + i * 0.17, 0.06, g); rung.rotation.z = Math.PI / 2; }
    hungTowel(g, w - 0.09, 1.47, 0.06, 0.015, 0.56, 0.3);
    if (cut) wallMeshes[tw.wall].attach(g); // hide/show together with its wall in the cut-away model
  }


  const hookTowel = (g, x, top, w, d, len, mat, seed) => {
    const rows = 48, n = 160, pos = [], uv = [], shade = [], idx = [];   // `shade`: the valleys between the folds are darker
    for (let j = 0; j <= rows; j++) {
      const t = j / rows, open = 1 - Math.pow(1 - Math.min(1, t * len / 0.24), 2.2), hw = (0.014 + (w / 2 - 0.014) * open), hd = (0.012 + (d - 0.012) * (0.55 + 0.45 * open)) / 2;
      for (let i = 0; i <= n; i++) {
        const a = i / n * Math.PI * 2, front = Math.max(0, Math.sin(a)), valley = Math.pow(0.5 + 0.5 * Math.cos(Math.cos(a) * 11 + seed + 0.5 * Math.sin(t * 3 + seed)), 2.5) * Math.min(1, front * 2.5), fold = 1 - (0.35 + 0.5 * open) * valley, dark = 1 - 0.42 * valley;
        pos.push(x + Math.cos(a) * hw * (1 - 0.05 * open * Math.cos(a * 5 + seed)), top - t * len - 0.012 * open * Math.cos(a * 2 + seed) * t, 0.002 + hd + Math.sin(a) * hd * fold); uv.push(i / n * 1.2, t * len * 2); shade.push(dark, dark, dark);
      }
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1; idx.push(a, c, b, b, c, c + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3)); geo.setIndex(idx); geo.computeVertexNormals(); mat.vertexColors = true;
    g.add(shadow(new THREE.Mesh(geo, mat)));
  };
  if (L.door?.hooks) {
    const { a0, step, y, towels } = L.door.hooks, mid = a0 + step * (towels.length - 1) / 2, g = wallGroup('front', mid, 0.04 - T);   // on the leaf, which is 4 cm thick and level with the hallway side
    place(rbox(Math.abs(step) * towels.length, 0.032, 0.008, 0.003, M.fit), 0, y + 0.02, 0.004, g);
    towels.forEach((color, i) => {
      const x = -(a0 + step * i - mid); // the front wall runs the other way
      const arm = place(cyl(0.005, 0.005, 0.036, M.fit, 16), x, y + 0.012, 0.024, g); arm.rotation.x = Math.PI / 2; place(new THREE.Mesh(new THREE.SphereGeometry(0.009, 20, 14), M.fit), x, y + 0.016, 0.042, g);
      hookTowel(g, x, y + 0.016, Math.abs(step) - 0.004, 0.048, 1.48 + 0.06 * (i % 2), cloth(color), i * 1.9);
    });
    if (cut) wallMeshes.front.attach(g);
  }

  const drop = K.slats ? 0.025 : 0; // heads sit level with the underside of a slatted ceiling
  for (const r of L.rains || []) {
    if (K.heads === 'exposed') { // exposed riser from the control, arm off the wall, round head
      const c = (L.controls || []).find((cc) => Math.abs(cc.at - r.x) < 0.02);
      const wall = c ? c.wall : 'back', g = wallGroup(wall, r.x);
      const reach = wall === 'back' ? ROOM.d - r.z : r.z, ya = 2.18;
      const ym = c ? 1.17 : 1.42, mid = L.controls?.[0]?.at ?? r.x; // without a control of its own, the riser is fed by a pipe along the wall from the shared one
      const riser = cyl(0.011, 0.011, ya - ym, M.fit, 16); riser.position.set(0, (ya + ym) / 2, 0.04); g.add(riser);
      if (!c) { const run = mid - r.x, dirx = Math.sign(run); g.add(tube([[0, ym + 0.002, 0.04], [dirx * 0.002, ym - 0.008, 0.04], [dirx * 0.014, ym - 0.02, 0.04], [run * 0.5, ym - 0.02, 0.04], [run, ym - 0.02, 0.04]], 0.011, M.fit, 80)); if (run > 0) place(cyl(0.011, 0.011, ym - 0.02 - 1.1, M.fit, 16), run, (ym - 0.02 + 1.1) / 2, 0.04, g); }
      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.016, 16, 12), M.fit); elbow.position.set(0, ya, 0.04); g.add(elbow);
      const arm = cyl(0.011, 0.011, reach - 0.04, M.fit, 16); arm.rotation.x = Math.PI / 2; arm.position.set(0, ya, 0.04 + (reach - 0.04) / 2); g.add(arm);
      const br = cyl(0.02, 0.02, 0.04, M.fit, 16); br.rotation.x = Math.PI / 2; br.position.set(0, 1.75, 0.02); g.add(br);
      const head = cyl(r.s / 2 - 0.02, r.s / 2 - 0.02, 0.012, M.fit, 64); head.position.set(0, ya - 0.034, reach); g.add(head);
      const jf = new THREE.Mesh(new THREE.CircleGeometry(r.s / 2 - 0.028, 64), jets(r.s - 0.056)); jf.rotation.x = Math.PI / 2; place(jf, 0, ya - 0.0405, reach, g);
      const neck = cyl(0.012, 0.012, 0.03, M.fit, 12); neck.position.set(0, ya - 0.015, reach); g.add(neck);
      if (cut) wallMeshes[wall].attach(g);
      continue;
    }
    if (K.heads === 'drop') { // round head on a short rod straight down from the ceiling
      const rod = 0.25, rose = cyl(0.035, 0.035, 0.012, M.fit, 32); rose.position.copy(V(r.x, H - 0.006, r.z)); add(rose);
      const arm = cyl(0.01, 0.01, rod, M.fit, 16); arm.position.copy(V(r.x, H - rod / 2, r.z)); add(arm);
      const head = lathe([[0, 0], [r.s / 2 - 0.004, 0], [r.s / 2, 0.006], [r.s / 2 - 0.01, 0.018], [0.03, 0.03], [0, 0.032]], M.fit);
      head.position.copy(V(r.x, H - rod - 0.03, r.z)); add(head);
      const jf = new THREE.Mesh(new THREE.CircleGeometry(r.s / 2 - 0.012, 64), jets(r.s - 0.024)); jf.rotation.x = Math.PI / 2; jf.position.copy(V(r.x, H - rod - 0.0305, r.z)); add(jf);
      continue;
    }
    if (K.heads === 'roundFlush') { // round heads set flush (into the slats if there are any)
      const sg = new THREE.Mesh(new THREE.CircleGeometry(r.s / 2 + 0.008, 64), M.cutTop);
      sg.rotation.x = Math.PI / 2; sg.position.copy(V(r.x, H - drop - 0.0015, r.z)); add(sg);
      const head = cyl(r.s / 2, r.s / 2, 0.008, M.fit, 64); head.position.copy(V(r.x, H - drop - 0.004, r.z)); add(head);
      const jf = new THREE.Mesh(new THREE.CircleGeometry(r.s / 2 - 0.01, 64), jets(r.s - 0.02)); jf.rotation.x = Math.PI / 2; jf.position.copy(V(r.x, H - drop - 0.0085, r.z)); add(jf);
      continue;
    }
    if (L.rainFlush) { // set flush into the ceiling: just a thin copper face and a shadow gap
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(r.s + 0.012, r.s + 0.012), M.cutTop);
      sg.rotation.x = Math.PI / 2; sg.position.copy(V(r.x, H - 0.0015, r.z)); add(sg);
      const head = rbox(r.s, 0.006, r.s, 0.002, M.fit);
      head.position.copy(V(r.x, H - 0.004, r.z)); add(head);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(r.s - 0.02, r.s - 0.02), jets(r.s - 0.02));
      face.rotation.x = Math.PI / 2; face.position.copy(V(r.x, H - 0.0072, r.z)); add(face);
      continue;
    }
    const head = rbox(r.s, 0.014, r.s, 0.005, M.fit);
    head.position.copy(V(r.x, H - 0.03, r.z)); add(head);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(r.s - 0.03, r.s - 0.03), M.fit);
    face.rotation.x = Math.PI / 2; face.position.copy(V(r.x, H - 0.0375, r.z)); add(face);
    const arm = cyl(0.012, 0.012, 0.025, M.fit, 16);
    arm.position.copy(V(r.x, H - 0.012, r.z)); add(arm);
  }
  const drawControl = (on, buttons = 0, round = false, up = 0) => { // `up`: how far above 1.10 m
    const g = new THREE.Group(); g.position.y = up; on.add(g);
    const knob = (x, y, r, len) => { const k = place(cyl(r, r, len, M.fit), x, y, 0.012 + len / 2, g); k.rotation.x = Math.PI / 2; return k; };
    if (K.controls === 'cross') { // round roses with cross-head handles: one thermostat, then one tap per outlet
      const n = buttons || 1;
      for (let i = 0; i <= n; i++) { const x = (i - n / 2) * 0.115, rose = place(cyl(0.035, 0.035, 0.01, M.fit), x, 1.1, 0.045, g); rose.rotation.x = Math.PI / 2; crossHandle(g, x, 1.1, 0.065, 'z'); }
      const body = place(cyl(0.022, 0.022, n * 0.115 + 0.08, M.fit), 0, 1.1, 0.03, g); body.rotation.z = Math.PI / 2;
      return;
    }
    if (!buttons) { place(rbox(0.1, 0.26, 0.012, 0.004, M.fit), 0, 1.05, 0.006, g); for (const y of [1.0, 1.11]) knob(0, y, 0.024, 0.045); return; }
    if (round) { // one round plate: a push button for each outlet in a row, the temperature dial below them
      const plate = place(cyl(0.079, 0.08, 0.012, M.fit, 72), 0, 1.1, 0.006, g); plate.rotation.x = Math.PI / 2;
      for (let i = 0; i < buttons; i++) { const x = (i - (buttons - 1) / 2) * (buttons > 3 ? 0.035 : 0.046); knob(x, 1.122, buttons > 3 ? 0.0135 : 0.0145, 0.02); const ring = new THREE.Mesh(new THREE.RingGeometry(0.006, 0.0085, 28), M.cutTop); place(ring, x, 1.122, 0.0323, g); }
      knob(0, 1.066, 0.023, 0.04); return;
    }
    place(rbox(0.1 + buttons * 0.07, 0.1, 0.012, 0.005, M.fit), 0, 1.1, 0.006, g);
    const x0 = -(0.1 + buttons * 0.07) / 2 + 0.055; knob(x0, 1.1, 0.03, 0.03);
    for (let i = 0; i < buttons; i++) { const x = x0 + 0.082 + i * 0.062; place(rbox(0.046, 0.046, 0.01, 0.004, M.fit), x, 1.1, 0.015, g); const ring = new THREE.Mesh(new THREE.RingGeometry(0.008, 0.0105, 28), M.cutTop); place(ring, x, 1.1, 0.0203, g); }
  };
  const drawHand = (g, half = 0.16, { y = 1.65, low = 0.84 } = {}) => {
    const rose = (x, r, d) => { const m = place(cyl(r, r * 0.92, d, M.fit), x, y, d / 2, g); m.rotation.x = Math.PI / 2; };
    rose(-half, 0.026, 0.012); const arm = place(cyl(0.011, 0.011, 0.045, M.fit), -half, y, 0.03, g); arm.rotation.x = Math.PI / 2;
    place(cyl(0.0185, 0.0165, 0.036, M.fit), -half, y, 0.058, g);
    place(lathe([[0, 0], [0.0085, 0], [0.012, 0.03], [0.0125, 0.16], [0.0165, 0.163], [0.017, 0.25], [0.015, 0.255], [0, 0.256]], M.fit, 40), -half, y - 0.035, 0.058, g);
    rose(half, 0.031, 0.034); place(cyl(0.0125, 0.0115, 0.04, M.fit), half, y - 0.04, 0.024, g);
    const pts = [[-half, y - 0.035, 0.058], [-half, y - 0.2, 0.066], [-half, low + half + 0.12, 0.07]];
    for (let i = 0; i <= 8; i++) { const t = Math.PI * (1 + i / 8); pts.push([half * Math.cos(t), low + half * (1 + Math.sin(t)), 0.07 - 0.012 * (i / 8)]); }
    pts.push([half, low + half + 0.12, 0.05], [half, y - 0.2, 0.034], [half, y - 0.055, 0.024]);
    g.add(tube(pts, 0.007, M.fit, 160));
  };
  const drawDock = (g, x, y) => {
    const e = 0.034, low = y - 0.70; place(rbox(0.126, 0.058, 0.012, 0.005, M.fit), x, y, 0.006, g);
    const arm = place(cyl(0.011, 0.011, 0.04, M.fit), x - e, y, 0.03, g); arm.rotation.x = Math.PI / 2;
    place(cyl(0.0185, 0.0165, 0.036, M.fit), x - e, y, 0.058, g);
    place(lathe([[0, 0], [0.0085, 0], [0.012, 0.03], [0.0125, 0.16], [0.0165, 0.163], [0.017, 0.25], [0.015, 0.255], [0, 0.256]], M.fit, 40), x - e, y - 0.035, 0.058, g);
    const nut = place(cyl(0.014, 0.014, 0.03, M.fit), x + e, y, 0.026, g); nut.rotation.x = Math.PI / 2; place(cyl(0.0115, 0.0105, 0.035, M.fit), x + e, y - 0.018, 0.034, g);
    const pts = [[x - e, y - 0.035, 0.058], [x - e, y - 0.25, 0.056], [x - e, low + 0.2, 0.05]];
    for (let i = 0; i <= 8; i++) { const t = Math.PI * (1 + i / 8); pts.push([x + e * Math.cos(t), low + e * (1 + Math.sin(t)), 0.046]); }
    pts.push([x + e, low + 0.2, 0.042], [x + e, y - 0.25, 0.036], [x + e, y - 0.034, 0.034]);
    g.add(tube(pts, 0.007, M.fit, 160));
  };
  if (L.mixer) { drawControl(wallGroup(L.mixer.wall, L.mixer.at)); drawHand(wallGroup(L.mixer.wall, L.mixer.at)); }
  const partition = K.heads !== 'exposed' && L.glass.find((p) => p.kind === 'wall' && !(p.y0 > 0) && byWC(p) && !(K.screen === 'glassblock' && !p.solid));
  const onPier = (o) => { const p = L.pier, g = new THREE.Group(), end = o.pier === 'end'; g.position.copy(end ? V(o.at, 0, p.z0 - 0.001) : V(p.x1 + 0.001, 0, o.at)); g.rotation.y = end ? 0 : WALLROT.left; return add(g); };
  for (const h of L.hands || []) drawHand(onPier(h));
  for (const c0 of L.controls || []) {
    if (c0.pier) { drawControl(onPier(c0), c0.buttons, c0.hand); continue; }
    const mk = root.children.length, on = c0.partition && partition, c = on ? c0 : { ...c0, ...c0.back }, at = !on ? c.at : c0.partition === true ? (partition.x0 + partition.x1) / 2 : c0.partition; // in the middle of its wall, or where the layout says
    const g = on ? wallGroup('front', at, partition.z0 + partition.t / 2 + 0.001) : wallGroup(c.wall, at, c.off || 0);   // `off`: on a wall inside the room, that far in front of the room's wall
    drawControl(g, c.buttons, c.hand, (c.y ?? 1.10) - 1.10); if (c.dock) drawDock(g, c.dock.dx, c.dock.y); else if (c.hand) drawHand(g, K.controls === 'cross' ? 0.27 : c.half ?? 0.16, c.hang);
    if (!on && !c.off) claimFor(c.wall, mk); // hides with its wall in the cut view
  }
  if (L.hoseOutlet) { // nozzle with a thread for a hose, a cap on a chain keeps it clean
    const o = L.hoseOutlet, mk = root.children.length, g = o.pier ? onPier(o) : wallGroup(o.wall, o.at, o.off || 0), turn = (m, z) => { m.rotation.x = Math.PI / 2; place(m, 0, o.y, z, g); };
    turn(cyl(0.026, 0.026, 0.008, M.fit, 40), 0.004); turn(cyl(0.0125, 0.0125, 0.034, M.fit, 32), 0.022);
    for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.0128, 0.0011, 8, 40), M.fit); place(t, 0, o.y, 0.024 + i * 0.0042, g); }
    turn(cyl(0.0085, 0.0085, 0.001, M.drain, 24), 0.0394);
    if (!o.pier && !o.off) claimFor(o.wall, mk);
  }
  if (L.showerMirror?.like === 'vanity' && L.vanity && (K.mirror || L.vanity.mirror)) { // a copy of the vanity mirror, on a heated anti-fog pad
    drawMirror({ ...L.vanity, circuit: 'showerMirror', wall: L.showerMirror.wall, at: L.showerMirror.at, free: L.showerMirror.free, drop: L.showerMirror.drop ?? L.vanity.drop, mirror: L.showerMirror.mirror || L.vanity.mirror }, L.showerMirror.face);
  } else if (L.showerMirror) { // round heated (anti-fog) mirror on the shower wall
    const sm = L.showerMirror, g = wallGroup(sm.wall, sm.at, sm.face);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(sm.r - 0.01, sm.r - 0.01, 0.012, 48), M.cutTop);
    pad.rotation.x = Math.PI / 2; pad.position.set(0, sm.y, 0.006); g.add(pad);
    const mirror = new Reflector(new THREE.CircleGeometry(sm.r, 64), { textureWidth: 512, textureHeight: 512, color: 0xb8b8b8 });
    mirror.position.set(0, sm.y, 0.014); g.add(mirror);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(sm.r, 0.005, 8, 96), M.fit);
    rim.position.set(0, sm.y, 0.014); g.add(rim);
    if (cut) wallMeshes[sm.wall].attach(g);
  }
  if (L.steam) {
    const g = wallGroup(L.steam.wall, L.steam.at);
    const s = rbox(0.18, 0.05, 0.03, 0.01, M.metal); s.position.set(0, 0.28, 0.015); g.add(s);
  }
  const foldBench = (b) => {
    const wall = b.fold.wall, side = wall === 'left' || wall === 'right';
    const Dp = side ? b.x1 - b.x0 : b.z1 - b.z0;                 // depth off the wall
    const len = side ? b.z1 - b.z0 : b.x1 - b.x0, a = side ? (b.z0 + b.z1) / 2 : (b.x0 + b.x1) / 2;
    const face = { left: b.x0, right: ROOM.w - b.x1, back: ROOM.d - b.z1, front: b.z0 }[wall];
    const h = b.h, S = 0.12, sd = Dp - S, down = !b.folded;      // S: fixed ledge, deep enough to hide the folded leaf's underside
    const wg = wallGroup(wall, a, face);
    const cleat = rbox(len, 0.1, 0.022, 0.004, M.bench); cleat.position.set(0, h - 0.085, 0.011); wg.add(cleat);
    for (const [u0, u1] of [[0.004, S / 2 - 0.004], [S / 2 + 0.004, S - 0.002]]) { const sl = rbox(len, 0.03, u1 - u0, 0.004, M.bench); sl.position.set(0, h - 0.015, (u0 + u1) / 2); wg.add(sl); }
    for (const brx of [-len / 2 + 0.06, len / 2 - 0.06]) { const br = rbox(0.04, 0.045, S - 0.022, 0.004, M.bench); br.position.set(brx, h - 0.0525, 0.022 + (S - 0.022) / 2); wg.add(br); }
    for (const hx of [-len / 2 + 0.12, 0, len / 2 - 0.12]) { const hg = rbox(0.08, 0.012, 0.022, 0.003, M.fit); hg.position.set(hx, h + 0.002, S); wg.add(hg); }
    if (cut) wallMeshes[wall].attach(wg);
    const pivot = new THREE.Group(); pivot.position.y = h; wallGroup(wall, a, face + S).add(pivot);
    const n = Math.max(2, Math.round(sd / 0.09)), pitch = sd / n;
    for (let i = 0; i < n; i++) { const sl = rbox(len, 0.03, pitch - 0.008, 0.004, M.bench); sl.position.set(0, -0.015, i * pitch + pitch / 2); pivot.add(sl); }
    for (const rx of [-len / 2 + 0.06, len / 2 - 0.06]) { const cr = rbox(0.04, 0.045, sd - 0.01, 0.004, M.bench); cr.position.set(rx, -0.0525, sd / 2); pivot.add(cr); }
    const LL = h - 0.075 - 0.012, lx = len / 2 - 0.11;
    for (const sgn of [-1, 1]) {
      const lg = new THREE.Group(); lg.position.set(sgn * lx, -0.075, sd - 0.035 - (sgn > 0 && lx < LL + 0.02 ? 0.045 : 0)); pivot.add(lg);
      const leg = rbox(0.035, LL, 0.035, 0.005, M.bench); leg.position.set(0, -LL / 2, 0); lg.add(leg);
      const foot = cyl(0.016, 0.018, 0.012, M.fit, 16); foot.position.set(0, -LL - 0.006, 0); lg.add(foot); // adjustable foot for the floor's fall
      if (down) { // locking stay back to the cross rail, so the leg can't fold under load
        const p1 = new THREE.Vector3(sgn * lx, -0.075 - 0.2, sd - 0.035), p2 = new THREE.Vector3(sgn * (len / 2 - 0.06), -0.075, sd - 0.2);
        const dir = p2.clone().sub(p1), st2 = cyl(0.005, 0.005, dir.length(), M.fit, 10);
        st2.position.copy(p1).add(p2).multiplyScalar(0.5); st2.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()); pivot.add(st2);
      } else lg.rotation.z = -sgn * Math.PI / 2; // swung in, flat under the leaf
    }
    if (!down) pivot.rotation.x = Math.PI / 2; // leaf hangs down off the ledge, slats facing out
  };
  if (L.bench) {
    const b = L.bench;
    if (b.fold) foldBench(b);
    else if (b.kind === 'teak' && K.bench !== 'solid') {
      const alongX = b.x1 - b.x0 >= b.z1 - b.z0;
      const span = alongX ? b.z1 - b.z0 : b.x1 - b.x0;
      const n = Math.floor(span / 0.075);
      const pitch = span / n;
      for (let i = 0; i < n; i++) {
        const a0 = (alongX ? b.z0 : b.x0) + i * pitch + 0.008, a1 = a0 + pitch - 0.016;
        const r = alongX ? { x0: b.x0, x1: b.x1, z0: a0, z1: a1 } : { x0: a0, x1: a1, z0: b.z0, z1: b.z1 };
        boxR(r, b.h - 0.035, b.h, M.bench);
      }
      const rr = alongX
        ? [{ x0: b.x0 + 0.08, x1: b.x0 + 0.12, z0: b.z0, z1: b.z1 }, { x0: b.x1 - 0.12, x1: b.x1 - 0.08, z0: b.z0, z1: b.z1 }]
        : [{ x0: b.x0, x1: b.x1, z0: b.z0 + 0.08, z1: b.z0 + 0.12 }, { x0: b.x0, x1: b.x1, z0: b.z1 - 0.12, z1: b.z1 - 0.08 }];
      for (const r of rr) boxR(r, b.h - 0.08, b.h - 0.035, M.bench);
    } else {
      const m = rbox(b.x1 - b.x0, b.h, b.z1 - b.z0, 0.015, M.bench);
      m.position.copy(V((b.x0 + b.x1) / 2, b.h / 2, (b.z0 + b.z1) / 2)); add(m);
      const strip = { x0: b.x0 + 0.02, x1: b.x1 - 0.02, z0: b.z0 - 0.002, z1: b.z0 + 0.01 };
      circuit = 'bench'; boxR(strip, 0.03, 0.04, M.led).castShadow = false;
      const t1 = rbox(0.34, 0.07, 0.26, 0.03, M.towel); t1.position.copy(V(b.x1 - 0.3, b.h + 0.035, (b.z0 + b.z1) / 2)); add(t1);
    }
  }
  for (const l of L.ledges || (L.ledge ? [L.ledge] : [])) {
    const mark = root.children.length, wet = finish(L.sage?.featureWall === l.wall && st.feature ? st.feature : st.showerWall, 0.28);
    boxR(rectOnWall(l.wall, l.a0, l.a1, 0.001, l.d - 0.002), 0, l.h - 0.02, M.shell);
    const c = rectOnWall(l.wall, (l.a0 + l.a1) / 2, (l.a0 + l.a1) / 2, l.d, l.d), f = sheet(l.a1 - l.a0, l.h - 0.02, 0, 0, wet);
    f.position.copy(V(c.x0, (l.h - 0.02) / 2, c.z0)); f.rotation.y = WALLROT[l.wall]; add(f);
    boxR(rectOnWall(l.wall, l.a0, l.a1, 0.001, l.d + 0.008), l.h - 0.02, l.h, M.stone);
    if (l.items) {
      const b = wallGroup(l.wall, l.items.bottles, l.d / 2), p = wallGroup(l.wall, l.items.plant, l.d / 2);
      pumpBottle(b, -0.13, l.h, 0, 0.18, M.amber); pumpBottle(b, -0.05, l.h, 0, 0.18, M.amber); pumpBottle(b, 0.03, l.h, 0, 0.16, M.cream); place(rbox(0.085, 0.024, 0.052, 0.01, M.wax), 0.13, l.h + 0.012, 0, b);
      pottedPlant(p, 0, l.h, 0, 0.9);
    }
    claimFor(l.wall, mark);
  }
  if (L.drain) {
    boxR(L.drain, 0, 0.003, M.drain);
    const d = L.drain;
    const inner = (d.x1 - d.x0) > (d.z1 - d.z0)
      ? { x0: d.x0 + 0.01, x1: d.x1 - 0.01, z0: d.z0 + 0.018, z1: d.z1 - 0.018 }
      : { x0: d.x0 + 0.018, x1: d.x1 - 0.018, z0: d.z0 + 0.01, z1: d.z1 - 0.01 };
    boxR(inner, 0.003, 0.0045, M.metal);
  }
  if (L.pier) {
    const p = L.pier, li = p.lintel, hx = p.hatch, w = p.x1 - p.x0, d = p.z1 - p.z0, cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2, wet = finish(st.showerWall, st.showerWall.rough ?? 0.28), dry = finish(wcWall, wcWall.rough ?? 0.85), e = 0.0008;
    const face = (m, x, y, z, ry) => { m.position.copy(V(x, y, z)); m.rotation.y = ry; return add(m); };
    boxR({ x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1 }, 0, H - 0.005, M.shell); boxR({ x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1 }, H - 0.005, H, M.cap);
    face(sheet(d, H, 0, 0, dry), p.x0 - e, H / 2, cz, WALLROT.right); face(sheet(d, H, 0, 0, wet), p.x1 + e, H / 2, cz, WALLROT.left); face(sheet(w, H, 0.3, 0, wet), cx, H / 2, p.z0 - e, 0);
    const lx = (p.x0 + li.x1) / 2, lz = p.z0 / 2, lh = H - li.y, soffit = sheet(p.z0, li.x1 - p.x0, 0, 0, dry);
    boxR({ x0: p.x0, x1: li.x1, z0: 0, z1: p.z0 }, li.y, H - 0.005, M.shell); boxR({ x0: p.x0, x1: li.x1, z0: 0, z1: p.z0 }, H - 0.005, H, M.cap);
    face(sheet(p.z0, lh, 0, li.y, dry), p.x0 - e, li.y + lh / 2, lz, WALLROT.right); face(sheet(p.z0, lh, 0, li.y, wet), li.x1 + e, li.y + lh / 2, lz, WALLROT.left);
    soffit.rotation.set(Math.PI / 2, 0, Math.PI / 2); soffit.position.copy(V(lx, li.y - e, lz)); add(soffit);
    if (hx) { // tiled hatch over the two water meters: only its joint shows
      const a = 0.003, x = { x0: p.x0 - 0.0022, x1: p.x0 };
      for (const [za, zb, y0, y1] of [[hx.z0, hx.z1, hx.y0, hx.y0 + a], [hx.z0, hx.z1, hx.y1 - a, hx.y1], [hx.z0, hx.z0 + a, hx.y0, hx.y1], [hx.z1 - a, hx.z1, hx.y0, hx.y1]]) boxR({ ...x, z0: za, z1: zb }, y0, y1, M.cutTop).castShadow = false;
    }
  }
  if (L.tub?.on) { // inflatable tub: four air rings on top of each other, a floor, and water
    const t = L.tub, tr = t.wall / 2, n = 4, rh = t.h / n, hw = t.w / 2 - tr, hl = t.len / 2 - tr, cr = 0.26, path = new THREE.CurvePath(), g = new THREE.Group(); g.position.copy(V(t.x, 0, t.z)); if (t.along === 'x') g.rotation.y = Math.PI / 2; add(g);
    const pvc = new THREE.MeshPhysicalMaterial({ color: '#f1efe9', roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.35 }), pts = [];
    for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 10; i++) { const a = (a0 + i / 10) * Math.PI / 2; pts.push(new THREE.Vector3(sx * (hw - cr) + Math.cos(a) * cr, 0, sz * (hl - cr) + Math.sin(a) * cr)); }
    pts.push(pts[0].clone()); for (let i = 1; i < pts.length; i++) if (pts[i].distanceTo(pts[i - 1]) > 1e-5) path.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
    const ring = new THREE.TubeGeometry(path, 220, tr, 24, true); ring.scale(1, (rh * 1.09) / t.wall, 1);
    for (let i = 0; i < n; i++) place(shadow(new THREE.Mesh(ring, pvc)), 0, rh * (i + 0.5), 0, g);
    const plate = (inset) => { const sh = new THREE.Shape(pts.slice(0, -1).map((q) => new THREE.Vector2(q.x * (1 - inset / hw), q.z * (1 - inset / hl)))); return new THREE.ShapeGeometry(sh, 4).rotateX(Math.PI / 2); };
    const bottom = pvc.clone(); bottom.side = THREE.DoubleSide; place(shadow(new THREE.Mesh(plate(0), bottom)), 0, 0.05, 0, g);
    const water = new THREE.MeshPhysicalMaterial({ color: '#8fc3c9', roughness: 0.04, transparent: true, opacity: 0.55, side: THREE.DoubleSide }); place(shadow(new THREE.Mesh(plate(0), water), false), 0, t.h * 0.72, 0, g);
    const rest = rbox(0.34, 0.10, 0.11, 0.045, pvc); rest.rotation.x = 0.35; place(rest, 0, t.h + 0.005, hl - 0.03, g);
  }
  const gridBars = (parent, xa, xb, y0, y1, cols, rows, bw) => {
    const bar = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.026), M.fit); m.position.set(x, y, 0); parent.add(shadow(m)); };
    for (let r = 0; r <= rows; r++) bar(xb - xa, bw, (xa + xb) / 2, Math.min(Math.max(y0 + ((y1 - y0) * r) / rows, y0 + bw / 2), y1 - bw / 2));
    for (let c = 0; c <= cols; c++) bar(bw, y1 - y0, Math.min(Math.max(xa + ((xb - xa) * c) / cols, xa + bw / 2), xb - bw / 2), (y0 + y1) / 2);
  };
  const scr = K.screen; // undefined = the layout's own glass (fluted)
  const gridFor = (len) => scr === 'crittall' ? [len > 0.65 ? 2 : 1, 4, 0.026] : scr === 'framed' ? [1, 1, 0.016] : null;
  const halfH = 1.1;   // rounded half-wall height for the 'halfwall' screen
  let door = null; // the shower door, so the viewer can open and close it
  const sealDoor = (gl, pivot, near, len, low, top) => {
    const pvc = new THREE.MeshPhysicalMaterial({ color: '#cfdcd9', roughness: 0.3, transparent: true, opacity: 0.5, side: THREE.DoubleSide }), black = new THREE.MeshStandardMaterial({ color: '#4a4845', roughness: 0.7 }), mm = 0.001;
    const outline = (pts, m) => new THREE.Shape(pts.map((p) => new THREE.Vector2(...m(p))));
    const solid = (shape, length, material, parent, turn) => { const o = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false }), material); turn(o); if (material === pvc) o.renderOrder = 11; parent.add(o); return o; };
    const upright = (pts, at, y0, y1, material, parent) => solid(outline(pts, ([u, v]) => [at + u * mm, -v * mm]), y1 - y0, material, parent, (o) => { o.rotation.x = -Math.PI / 2; o.position.y = y0; });
    const free = near + len, still = new THREE.Group(); still.position.copy(pivot.position); still.rotation.y = Math.PI / 2; add(still); // the same directions as the closed door
    const { wall, hinge, floor } = SEALS;
    for (const r of wall.door) upright(ribbon(r), free, low + 0.013, top, pvc, pivot);
    upright(wall.magnets.door, free, low + 0.013, top, black, pivot);
    upright(wall.metal, free, 0, top, M.fit, still);
    for (const r of wall.fixed) upright(ribbon(r), free, 0.006, top, pvc, still);
    upright(wall.magnets.fixed, free, 0.006, top, black, still);
    const gaps = [0.25, gl.y1 - 0.25].map((y) => [y - 0.05, y + 0.05]), runs = [[low + 0.013, gaps[0][0]], [gaps[0][1], gaps[1][0]], [gaps[1][1], top]]; // the tube stops at the two hinges
    for (const [a, b] of runs) for (const r of hinge.door) upright(ribbon(r), near, a, b, pvc, pivot);
    const along = (pts, from, to, material, parent) => solid(outline(pts, ([v, y]) => [-v * mm, y * mm]), to - from, material, parent, (o) => { o.rotation.y = Math.PI / 2; o.position.x = from; });
    for (const r of floor.door) along(ribbon(r), near, free, pvc, pivot);
    along(floor.strip, -gl.z0, free + 0.007, M.fit, still);
  };
  for (const gl0 of L.glass) {
    const gl = { ...gl0, fluted: !K.clearGlass };   // fluted glass everywhere (panels and door), unless the style wants it clear
    if (st.oak && gl.sageDivider) { // white stud wall with an oak cap instead of the glass fin
      const r = { x0: gl.dividerX0 ?? gl.x0, x1: gl.x1, z0: gl.z0 - 0.05, z1: gl.z0 + 0.05 };
      boxR(r, 0, 2.0, new THREE.MeshStandardMaterial({ color: st.dryWall.base, roughness: 0.85 }));
      boxR({ x0: r.x0, x1: r.x1 + 0.01, z0: r.z0 - 0.01, z1: r.z1 + 0.01 }, 2.0, 2.06, M.wood);
      continue;
    }
    if (K.screen === 'glassblock' && !gl.solid && (gl.kind === 'fixed' || (gl.kind === 'wall' && !(gl.y0 > 0)))) { // glass-block wall instead
      const atWall = (x) => Math.abs(x - (L.shower?.x0 ?? 0)) < 0.005 || Math.abs(x - (L.shower?.x1 ?? ROOM.w)) < 0.005;
      glassBlockWall(gl.x0, gl.x1, gl.z0, gl.y0 ?? 0, gl.kind === 'wall' ? gl.y1 ?? H : gl.y1, atWall(gl.x0) ? 'x0' : 'x1');
      for (const ex of [gl.x0, gl.x1]) if (!atWall(ex)) // free end: a metal end profile, which is also what a door can hang on
        boxR({ x0: ex - 0.012, x1: ex + 0.012, z0: gl.z0 - 0.045, z1: gl.z0 + 0.045 }, gl.y0 ?? 0, gl.kind === 'wall' ? gl.y1 ?? H : gl.y1, M.fit);
      continue;
    }
    if (gl.kind === 'wall') { // solid stud wall in the screen line: shower tile inside, dry finish outside
      const t = gl.t ?? 0.1, wy0 = gl.y0 ?? 0, wy1 = gl.y1 ?? H, w = gl.x1 - gl.x0, cx = (gl.x0 + gl.x1) / 2, cy = (wy0 + wy1) / 2, wh = wy1 - wy0;
      const hole = gl.shelves, back = hole && gl.z0 - t / 2 + hole.d, zw = { z0: gl.z0 - t / 2, z1: gl.z0 + t / 2 };
      const around = hole ? [[gl.x0, hole.x0, wy0, wy1], [hole.x1, gl.x1, wy0, wy1], [hole.x0, hole.x1, wy0, hole.y0], [hole.x0, hole.x1, hole.y1, wy1]] : [[gl.x0, gl.x1, wy0, wy1]];
      for (const [a, b, y0, y1] of around) boxR({ x0: a, x1: b, ...zw }, y0, y1 === wy1 ? y1 - 0.002 : y1, M.shell);
      if (hole) boxR({ x0: hole.x0, x1: hole.x1, z0: back + 0.001, z1: zw.z1 }, hole.y0, hole.y1, M.shell);
      if (cut && wy1 >= H - 0.01) boxR({ x0: gl.x0, x1: gl.x1, z0: gl.z0 - t / 2, z1: gl.z0 + t / 2 }, wy1 - 0.004, wy1 - 0.001, M.cap);
      const wetO = L.sage?.featureWall === 'back' && st.feature ? st.feature : st.showerWall, wet = finish(wetO, 0.28), dry = finish(byWC(gl) && !(wy0 > 0) ? wcWall : st.dryWall, 0.85);
      const face = (m, x, y, z, ry) => { m.position.copy(V(x, y, z)); m.rotation.y = ry; add(m); };
      face(sheet(w, wh, 0, wy0, gl.flip ? dry : wet), cx, cy, gl.z0 + t / 2 + 0.0008, Math.PI);   // the shower side faces the back wall
      for (const [a, b, y0, y1] of around) face(sheet(b - a, y1 - y0, a - gl.x0, y0, gl.flip ? wet : dry), (a + b) / 2, (y0 + y1) / 2, gl.z0 - t / 2 - 0.0008, 0);
      if (hole) { // tiled like the shower, with stone shelves and a thin metal edge, no lights of its own
        const { x0, x1, y0, y1 } = hole, front = zw.z0, mid = (x0 + x1) / 2, th = 0.02, e = 0.004, dp = hole.d, H2 = Math.PI / 2;
        face(sheet(x1 - x0, y1 - y0, x0 - gl.x0, y0, wet), mid, (y0 + y1) / 2, back, 0);
        face(sheet(dp, y1 - y0, 0, y0, wet), x0 + 0.001, (y0 + y1) / 2, front + dp / 2, H2); face(sheet(dp, y1 - y0, 0, y0, wet), x1 - 0.001, (y0 + y1) / 2, front + dp / 2, -H2);
        const lid = sheet(x1 - x0, dp, 0, 0, wet); lid.rotation.x = H2; lid.position.copy(V(mid, y1 - 0.001, front + dp / 2)); add(lid);
        const slab = (y) => boxR({ x0: x0 + 0.001, x1: x1 - 0.001, z0: front - 0.003, z1: back }, y, y + th, M.stone);
        for (const [a, b, c, d] of [[x0 - e, x1 + e, y0 - e, y0], [x0 - e, x1 + e, y1, y1 + e], [x0 - e, x0, y0, y1], [x1, x1 + e, y0, y1]]) boxR({ x0: a, x1: b, z0: front - 0.003, z1: front + 0.012 }, c, d, M.fit);
        slab(y0); const g = new THREE.Group(); g.position.copy(V(mid, 0, front + dp / 2)); add(g);
        for (const y of hole.shelves) slab(y);
        const [low, high] = [y0, ...hole.shelves].map((y) => y + th); // bottles up to about 8 cm thick fit
        for (const [i, m] of [M.amber, M.amber, M.cream, M.cream].entries()) pumpBottle(g, -0.23 + i * 0.08, low, 0, 0.17, m); place(rbox(0.085, 0.024, 0.052, 0.01, M.wax), 0.20, low + 0.012, 0, g);
        pumpBottle(g, -0.23, high, 0, 0.16, M.amber); pumpBottle(g, -0.15, high, 0, 0.15, M.cream); place(cyl(0.026, 0.026, 0.10, M.wax), 0.15, high + 0.05, 0, g); place(cyl(0.026, 0.026, 0.065, M.wax), 0.22, high + 0.0325, 0, g);
      }
      for (const [ex, ry] of [[gl.x0 - 0.0008, -Math.PI / 2], [gl.x1 + 0.0008, Math.PI / 2]]) face(sheet(t, wh, 0, wy0, wet), ex, cy, gl.z0, ry); // tiled ends
      if (gl.slats) { // oak slats from the top of the wall to the ceiling: a solid post at the free end, thin uprights after it
        const z = { z0: gl.z0 - t / 2, z1: gl.z0 + t / 2 }, slim = { z0: gl.z0 - t / 2 + 0.012, z1: gl.z0 + t / 2 - 0.012 }, top = H - 0.002, post = 0.10, sw = 0.022, sl = (gl.slatsTo ?? gl.x1) - gl.x0 - post, n = Math.round(sl / 0.06), pitch = sl / n;
        const end = gl.slatsTo ?? gl.x1; boxR({ x0: gl.x0, x1: end, ...z }, wy1, wy1 + 0.025, M.wood); boxR({ x0: gl.x0, x1: gl.x0 + post, ...z }, wy1 + 0.025, top, M.wood); boxR({ x0: gl.x0 + post, x1: end, ...z }, top - 0.03, top, M.wood);
        for (let i = 1; i <= n; i++) { const x = gl.x0 + post + i * pitch - sw; boxR({ x0: x, x1: x + sw, ...slim }, wy1 + 0.025, top - 0.03, M.wood); }
      }
      if (wy0 > 0) { const u = sheet(w, t, 0, 0, dry); u.rotation.x = Math.PI / 2; u.position.copy(V(cx, wy0 - 0.0008, gl.z0)); add(u); }
      continue;
    }
    const y0 = gl.y0 ?? 0.0, y1 = gl.y1;
    if (gl.kind === 'door' && gl.open) { // hinged leaf, drawn standing part-open
      const z0 = gl.hinge === 'z0', onZ = z0 || gl.hinge === 'z1', sgn = gl.hinge === 'x1' ? -1 : 1;
      const sl = gl.seals && z0, off = gl.axis && z0 ? gl.axis - gl.z0 : gl.wallHinge && !onZ ? 0.03 : 0, near = (sl ? SEALS.hinge.gap / 1000 - gl.z0 : 0.004) - off, rise = sl ? SEALS.floor.gap / 1000 : 0.006;   // with seals the gaps around the glass are the ones the parts need
      const hx = gl.hinge === 'x1' ? gl.x1 : gl.x0, len = sl ? gl.seals - (SEALS.wall.gap + SEALS.hinge.gap) / 1000 : (onZ ? gl.z1 - gl.z0 : gl.x1 - gl.x0) - 0.008, base = z0 ? Math.PI / 2 : onZ ? -Math.PI / 2 : 0;
      const pivot = new THREE.Group();
      pivot.position.copy(V(onZ ? hx : hx + sgn * off, 0, z0 ? gl.z0 + off : onZ ? gl.z1 : gl.z0));
      const angle = (gl.swing === 'in' || z0 ? 1 : -1) * sgn * THREE.MathUtils.degToRad(gl.open); pivot.rotation.y = base + angle;
      add(pivot); door = { pivot, angle, base };
      const ph = y1 - y0 - 0.006 - rise, cxl = sgn * (near + len / 2);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(len, ph, 0.01), gl.fluted ? flutedGlass(len) : M.glass);
      leaf.position.set(cxl, y0 + rise + ph / 2, 0); leaf.renderOrder = 10; pivot.add(leaf);
      const gd = gridFor(len); if (gd) gridBars(pivot, cxl - len / 2, cxl + len / 2, y0 + rise, y0 + rise + ph, ...gd);
      if (sl) sealDoor(gl, pivot, near, len, y0 + rise, y1 - 0.006);
      for (const ex of [cxl - len / 2 + 0.002, cxl + len / 2 - 0.002]) {
        const edge = new THREE.Mesh(new THREE.BoxGeometry(0.004, ph, 0.01), M.glassEdge);
        edge.position.set(ex, leaf.position.y, 0); pivot.add(edge);
      }
      for (const hy of [y0 + 0.25, y1 - 0.25]) {
        if (onZ) { // the same hinge, on the side of the solid wall
          boxR({ x0: hx - 0.012, x1: hx + 0.05, ...(z0 ? { z0: gl.z0 - 0.012, z1: gl.z0 } : { z0: gl.z1, z1: gl.z1 + 0.012 }) }, hy - 0.045, hy + 0.045, M.fit).castShadow = false;
          const cl = rbox(0.055, 0.07, 0.03, 0.006, M.fit); cl.position.set(0.035 - off, hy, 0); pivot.add(cl);
        } else if (gl.wallHinge) { // wall-to-glass hinge: a plate screwed to the wall, the clamp turns with the leaf
          const px = [hx, hx + sgn * 0.012]; // 12 mm proud of the wall, on the leaf's side
          const plate = boxR({ x0: Math.min(...px), x1: Math.max(...px), z0: gl.z0 - 0.03, z1: gl.z0 + 0.03 }, hy - 0.045, hy + 0.045, M.fit);
          plate.castShadow = false;
          const cl = rbox(0.055, 0.07, 0.03, 0.006, M.fit); cl.position.set(sgn * (0.035 - off), hy, 0); pivot.add(cl);
        } else { // glass-to-glass hinges
          const hg = rbox(0.06, 0.08, 0.03, 0.006, M.fit); hg.position.set(0, hy, 0); pivot.add(hg);
        }
      }
      const fx = sgn * (near + len - 0.054);                         // long bar pull, both faces
      for (const side of [-1, 1]) {
        const bar = cyl(0.009, 0.009, 0.45, M.fit, 16); bar.position.set(fx, 1.05, side * 0.045); pivot.add(bar);
        for (const by of [0.86, 1.24]) {
          const st2 = cyl(0.006, 0.006, 0.04, M.fit, 10); st2.rotation.x = Math.PI / 2; st2.position.set(fx, by, side * 0.025); pivot.add(st2);
        }
      }
      continue;
    }
    const along = gl.z0 === gl.z1 ? 'x' : 'z';
    const len = along === 'x' ? gl.x1 - gl.x0 : gl.z1 - gl.z0;
    const cx = (gl.x0 + gl.x1) / 2, cz = (gl.z0 + gl.z1) / 2;
    if (scr === 'halfwall' && gl.kind === 'fixed' && along === 'x') { // rounded, rendered half-wall with glass above
      const wm = new THREE.MeshStandardMaterial({ color: st.showerWall.base, roughness: st.showerWall.rough ?? 0.5 });
      const hw = rbox(len, halfH + 0.06, 0.1, 0.049, wm); hw.position.copy(V(cx, (halfH - 0.06) / 2, cz)); add(hw);
      gl.y0 = halfH + 0.002;
    }
    const py0 = gl.y0 ?? y0;
    const geo = new THREE.BoxGeometry(along === 'x' ? len - 0.006 : 0.01, y1 - py0 - (gl.kind === 'door' ? 0.012 : 0), along === 'x' ? 0.01 : len - 0.006);
    const pane = new THREE.Mesh(geo, gl.fluted ? flutedGlass(len) : M.glass);
    pane.position.copy(V(cx, (py0 + y1) / 2 + (gl.kind === 'door' ? 0.006 : 0), cz));
    const gd = along === 'x' ? gridFor(len) : null;
    if (gd) { const gg = new THREE.Group(); gg.position.copy(V(gl.x0, 0, gl.z0)); add(gg); gridBars(gg, 0, len, py0, y1, ...gd); }
    pane.renderOrder = 10;
    add(pane);
    if (K.screenBar && gl.kind === 'fixed' && along === 'x') { // brass rail along the outside of each fixed panel (also a towel bar)
      const by = K.screenBar, bz = gl.z0 - 0.04, a0 = gl.x0 + 0.03, a1 = gl.x1 - 0.03;
      const bar = cyl(0.011, 0.011, a1 - a0, M.fit, 20); bar.rotation.z = Math.PI / 2; bar.position.copy(V((a0 + a1) / 2, by, bz)); add(bar);
      for (const bx of [a0 + 0.02, a1 - 0.02]) { // clamps through the glass
        const st2 = cyl(0.007, 0.007, 0.05, M.fit, 12); st2.rotation.x = Math.PI / 2; st2.position.copy(V(bx, by, gl.z0 - 0.02)); add(st2);
        const cp = cyl(0.016, 0.016, 0.006, M.fit, 20); cp.rotation.x = Math.PI / 2; cp.position.copy(V(bx, by, gl.z0 + 0.008)); add(cp);
      }
    }
    const e = 0.004;
    const edges = along === 'x'
      ? [[gl.x0, gl.x0 + e], [gl.x1 - e, gl.x1]].map(([a, b]) => ({ x0: a, x1: b, z0: gl.z0 - 0.005, z1: gl.z0 + 0.005 }))
      : [[gl.z0, gl.z0 + e], [gl.z1 - e, gl.z1]].map(([a, b]) => ({ x0: gl.x0 - 0.005, x1: gl.x0 + 0.005, z0: a, z1: b }));
    for (const r of edges) { const m = boxR(r, py0, y1, M.glassEdge); m.castShadow = false; }
    if (gl.kind === 'fixed' && !gl.transom && scr !== 'halfwall') {
      const ch = along === 'x' ? { x0: gl.x0, x1: gl.x1, z0: gl.z0 - 0.012, z1: gl.z0 + 0.012 } : { x0: gl.x0 - 0.012, x1: gl.x0 + 0.012, z0: gl.z0, z1: gl.z1 };
      boxR(ch, 0, 0.03, M.fit);
      if (gl.rodAt !== undefined && y1 < H - 0.1 && !gd) {
        const rx = along === 'x' ? gl.rodAt : gl.x0, rz = along === 'x' ? gl.z0 : gl.rodAt;
        const rod = cyl(0.009, 0.009, H - y1, M.fit, 12);
        rod.position.copy(V(rx, (H + y1) / 2, rz)); add(rod);
        const clamp = boxR({ x0: rx - 0.02, x1: rx + 0.02, z0: rz - 0.012, z1: rz + 0.012 }, y1 - 0.03, y1 + 0.01, M.fit);
        clamp.castShadow = false;
      }
    }
    if (gl.transom) boxR({ x0: gl.x0, x1: gl.x1, z0: gl.z0 - 0.012, z1: gl.z0 + 0.012 }, y0 - 0.02, y0, M.fit);
    if (gl.kind === 'door') {
      const hx = gl.hinge === 'x1' ? gl.x0 + 0.06 : gl.x1 - 0.06;
      for (const side of [-1, 1]) {
        const h = cyl(0.011, 0.011, 0.35, M.fit, 16);
        h.position.copy(V(hx, 1.05, gl.z0 + side * 0.04)); add(h);
        for (const dy of [-0.15, 0.15]) {
          const s = cyl(0.006, 0.006, 0.04, M.fit, 8); s.rotation.x = Math.PI / 2;
          s.position.copy(V(hx, 1.05 + dy, gl.z0 + side * 0.02)); add(s);
        }
      }
      const hingeX = gl.hinge === 'x1' ? gl.x1 - 0.03 : gl.x0 + 0.03;
      for (const y of [0.25, 1.8]) boxR({ x0: hingeX - 0.03, x1: hingeX + 0.03, z0: gl.z0 - 0.015, z1: gl.z0 + 0.015 }, y, y + 0.09, M.fit);
    }
  }

  const ceil = new THREE.Group(); add(ceil); wallMeshes.ceiling = ceil;
  const ghost = new THREE.Group(); add(ghost); wallMeshes.ceilingGhost = ghost;
  if (ceiling) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.01, D + 0.01), M.ceiling);
    c.rotation.x = Math.PI / 2; c.position.y = H - 0.001; c.receiveShadow = true;
    ceil.add(c);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 2 * T, 0.06, D + 2 * T), M.shell);
    slab.position.y = H + 0.03; ceil.add(slab);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(W, D)), new THREE.LineBasicMaterial({ color: '#9b958c' }));
    edge.rotation.x = -Math.PI / 2; edge.position.y = H + 0.002; ghost.add(edge);
  }
  ceil.visible = !cut;
  ghost.visible = cut;
  L.lights.forEach(([x, z], i) => {
    circuit = `spot${i}`;
    const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.004, 32), M.metal);
    trim.position.copy(V(x, H - 0.003, z)); add(trim);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.03, 0.006, 32), M.cutTop);
    cup.position.copy(V(x, H - 0.0045, z)); add(cup);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.018, 24), M.downlight);
    lens.rotation.x = Math.PI / 2; lens.position.copy(V(x, H - 0.0076, z)); add(lens);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.045, 32), M.metal);
    ring.rotation.x = -Math.PI / 2; ring.position.copy(V(x, H + 0.004, z)); ghost.add(ring);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.03, 32), M.above);
    dot.rotation.x = -Math.PI / 2; dot.position.copy(V(x, H + 0.004, z)); ghost.add(dot);
    const l = lit(new THREE.SpotLight(light, (L.spotPower ?? 13.5) / L.lights.length, 0, Math.PI / 3.2, 0.6, 2));
    l.position.copy(V(x, H - 0.03, z));
    l.target.position.copy(V(x, 0, z));
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    l.shadow.bias = -0.0004;
    l.shadow.radius = 6;
    l.shadow.camera.near = 0.05;
    add(l); add(l.target);
  });
  if (L.washSlot) { // LED slot in the ceiling tight against a wall: light grazes straight down the tiles
    circuit = 'strip';
    const ws = L.washSlot, r = rectOnWall(ws.wall, ws.a0, ws.a1, ws.off, ws.off + 0.03);
    const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, len = Math.max(r.x1 - r.x0, r.z1 - r.z0);
    const alongX = r.x1 - r.x0 > r.z1 - r.z0;
    const gap = new THREE.Mesh(new THREE.PlaneGeometry(alongX ? len : 0.06, alongX ? 0.06 : len), M.cutTop);
    gap.rotation.x = Math.PI / 2; gap.position.copy(V(cx, H - 0.0015, cz)); add(gap);
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(alongX ? len - 0.01 : 0.022, alongX ? 0.022 : len - 0.01), M.led);
    strip.rotation.x = Math.PI / 2; strip.position.copy(V(cx, H - 0.0025, cz)); add(strip);
    const top = strip.clone(); top.rotation.x = -Math.PI / 2; top.position.y = H + 0.004; ghost.add(top); // seen from above
    const rl = lit(new THREE.RectAreaLight(light, (ws.power ?? 90) * 0.5, len, 0.03)); // after lookAt its width always runs along the wall
    rl.position.copy(V(cx, H - 0.004, cz));
    const [ix, iz] = INWARD[ws.wall], tilt = ws.tilt ?? 0.55; // aim down and a little into the wall so it grazes the tiles
    rl.lookAt(V(cx - ix * Math.sin(tilt), H - 0.004 - Math.cos(tilt), cz - iz * Math.sin(tilt)));
    add(rl);
  }

  if (K.slats) { // timber slat ceiling over the shower, cut around the heads and spots
    const sh = L.shower, x0 = sh.x0 + 0.02, x1 = sh.x1 - 0.02, z0 = sh.z0 + 0.03, z1 = sh.z1 - (L.washSlot ? 0.08 : 0.02);
    const sw = 0.032, gap = 0.022, obst = [
      ...(L.rains || []).map((r) => ({ x0: r.x - r.s / 2 - 0.012, x1: r.x + r.s / 2 + 0.012, z0: r.z - r.s / 2 - 0.012, z1: r.z + r.s / 2 + 0.012 })),
      ...L.lights.map(([x, z]) => ({ x0: x - 0.05, x1: x + 0.05, z0: z - 0.05, z1: z + 0.05 })),
    ];
    const back = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), M.cutTop);
    back.rotation.x = Math.PI / 2; back.position.copy(V((x0 + x1) / 2, H - 0.0012, (z0 + z1) / 2)); add(back, ceil); // looking in from above, the slats go with the ceiling
    for (let x = x0; x + sw <= x1 + 1e-6; x += sw + gap) {
      let segs = [[z0, z1]];
      for (const o of obst) if (o.x1 > x && o.x0 < x + sw)
        segs = segs.flatMap(([a, b]) => (o.z1 <= a || o.z0 >= b) ? [[a, b]] : [[a, o.z0], [o.z1, b]].filter(([p, q]) => q - p > 0.03));
      for (const [a, b] of segs) boxR({ x0: x, x1: x + sw, z0: a, z1: b }, H - 0.025, H - 0.0016, M.wood, ceil).castShadow = false;
    }
  }
  if (K.lamps) { // style-specific decorative lights
    const v = L.vanity;
    if (K.lamps === 'sconces' || K.lamps === 'walllamps') for (const da of [-(L.sconceAt ?? 0.36), L.sconceAt ?? 0.36]) sconce(v.wall, v.at + da, 1.68 - (v.drop || 0), K.lamps === 'walllamps' ? 'shade' : 'globe');
    if (K.lamps === 'pendant') { const p = rectOnWall(v.wall, v.at - 0.27, v.at - 0.27, 0.2, 0.2); pendant(p.x0, p.z0, 1.6 - (v.drop || 0), 0.075); }
    if (K.lamps === 'globe') pendant((L.door.x0 + L.door.x1) / 2, 0.36, 2.2, 0.12);
  }
  if (K.panel) { // painted wall panelling to dado height on the dry walls
    const P = K.panel, pm = new THREE.MeshStandardMaterial({ color: P.color, roughness: 0.55 });
    const run = (wall, a0, a1) => {
      if (a1 - a0 < 0.1) return;
      const g = wallGroup(wall, (a0 + a1) / 2, 0.0012), len = a1 - a0;
      const bg = new THREE.Mesh(new THREE.PlaneGeometry(len, P.h), pm); bg.position.set(0, P.h / 2, 0); bg.receiveShadow = true; g.add(bg);
      const piece = (w, h, d, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), pm); m.position.set(x, y, d / 2); g.add(shadow(m)); };
      piece(len, 0.12, 0.016, 0, 0.06);                    // skirting
      piece(len, 0.045, 0.026, 0, P.h - 0.022);            // dado rail
      const n = Math.max(1, Math.round(len / 0.42)), pw = len / n, fy0 = 0.2, fy1 = P.h - 0.1;
      for (let i = 0; i < n; i++) {
        const fx0 = -len / 2 + i * pw + 0.05, fx1 = -len / 2 + (i + 1) * pw - 0.05, fw = 0.016;
        piece(fx1 - fx0, fw, 0.012, (fx0 + fx1) / 2, fy0); piece(fx1 - fx0, fw, 0.012, (fx0 + fx1) / 2, fy1);
        piece(fw, fy1 - fy0, 0.012, fx0, (fy0 + fy1) / 2); piece(fw, fy1 - fy0, 0.012, fx1, (fy0 + fy1) / 2);
      }
      if (cut) wallMeshes[wall].attach(g);
    };
    const x0 = L.buildout?.wall === 'left' ? L.buildout.d : 0;
    run('front', x0 + 0.002, L.door.x0 - (L.door.frame || 0.02)); run('front', L.door.x1 + (L.door.frame || 0.02), ROOM.w - (L.buildout?.wall === 'right' ? L.buildout.d + 0.002 : 0.03));
    run(L.vanity.wall, 0.03, L.shower.z0 - 0.02);
  }

  if (!cut) { // a hint of hallway beyond the open door
    const hallMat = new THREE.MeshStandardMaterial({ color: '#cfc6b8', roughness: 0.9 });
    const hall = new THREE.Mesh(new THREE.PlaneGeometry(4, H), hallMat);
    hall.position.copy(V(1, H / 2, -1.3)); hall.rotation.y = Math.PI; add(hall);
    const hf = new THREE.Mesh(new THREE.PlaneGeometry(4, 1.3), new THREE.MeshStandardMaterial({ color: '#9c8a73', roughness: 0.7 }));
    hf.rotation.x = -Math.PI / 2; hf.position.copy(V(1, 0, -0.65 - T / 2)); add(hf);
    const hl = new THREE.PointLight(0xfff0dd, 2.5, 0, 2); hl.position.copy(V((L.door.x0 + L.door.x1) / 2, 2.3, -0.7)); add(hl);
  }
  if (L.wcRoom) { // the small toilet room, the shaft beside it and the boxed-in pipes on the bedroom side
    const W0 = L.oldW ?? W, r = L.wcRoom, z0 = D + T, z1 = z0 + r.w, zc = (z0 + z1) / 2, sx = r.x1 + r.t, dr = { z0: z0 + 0.07, z1: z1 - 0.07, h: 2.05 };
    const part = (name) => { const g = new THREE.Group(); wallMeshes[name] = g; return add(g); };
    const hall = part('wcHall'), far = part('wcFar'), bed = part('wcBed'), tiles = finish(wcWall, wcWall.rough ?? 0.4);
    const solid = (x0, x1, za, zb, parent, y0 = 0) => { boxR({ x0, x1, z0: za, z1: zb }, y0, H - 0.005, M.shell, parent); boxR({ x0, x1, z0: za, z1: zb }, H - 0.005, H, M.cap, parent); };
    const face = (x, z, w, y0, y1, turn, parent, u = 0) => { const m = sheet(w, y1 - y0, u, y0, tiles); m.position.copy(V(x, (y0 + y1) / 2, z)); m.rotation.y = turn; return add(m, parent); };
    const spot = (x, z, turn, parent) => { const g = new THREE.Group(); g.position.copy(V(x, 0, z)); g.rotation.y = turn; add(g, parent); return g; };
    solid(-T, 0, z0, dr.z0, hall); solid(-T, 0, dr.z1, z1, hall); solid(-T, 0, dr.z0, dr.z1, hall, dr.h);
    face(0.0005, (z0 + dr.z0) / 2, dr.z0 - z0, 0, H, WALLROT.left, hall); face(0.0005, (dr.z1 + z1) / 2, z1 - dr.z1, 0, H, WALLROT.left, hall); face(0.0005, zc, dr.z1 - dr.z0, dr.h, H, WALLROT.left, hall);
    boxR({ x0: -0.05, x1: -0.01, z0: dr.z0 + 0.003, z1: dr.z1 - 0.003 }, 0.008, dr.h - 0.004, M.white, hall); boxR({ x0: -0.01, x1: 0.035, z0: dr.z0 + 0.05, z1: dr.z0 + 0.17 }, 1.04, 1.058, M.fit, hall);
    solid(-T, W0 + T, z1, z1 + T, far); face(r.x1 / 2, z1 - 0.0005, r.x1, 0, H, WALLROT.back, far);
    solid(W0, W0 + T, z0, z1, bed);
    solid(r.x1, sx, z0, z1, root); face(r.x1 - 0.0005, zc, r.w, 0, H, WALLROT.right, root);
    face(r.x1 / 2, z0 + 0.0006, r.x1, 0, H, WALLROT.front, wallMeshes.back, 0.5);
    level(new THREE.Mesh(new THREE.PlaneGeometry(r.x1, r.w), finish(st.floor, 0.5, r.x1, r.w)), r.x1 / 2, 0, zc);
    if (ceiling) { const c = level(new THREE.Mesh(new THREE.PlaneGeometry(r.x1, r.w), M.ceiling), r.x1 / 2, H - 0.001, zc); c.rotation.x = Math.PI / 2; ceil.add(c); boxR({ x0: -T, x1: W0 + T, z0: z0 + 0.001, z1: z1 + T }, H + 0.001, H + 0.06, M.shell, ceil); }
    const wg = spot(r.x1, zc, WALLROT.right, root); circuit = 'wcUnderToilet'; hangToilet(wg, r.washlet ? { pw: 0.38, pd: 0.58, rim: 0.41, LD: r.box.d, washlet: true, pot: china('#f6f6f3'), glow: L.underGlow } : { pw: 0.36, pd: r.toiletD, rim: 0.4, LD: r.box.d, tuma: false, pot: M.ceramic });
    if (r.washlet) { // its remote control, 21 x 6.4 cm, on the wall by the paper
      const k = r.washlet, rg = spot(k.at, z1, WALLROT.back, far); place(rbox(0.21, 0.064, 0.016, 0.006, M.white), 0, k.y, 0.012, rg);
      for (let i = 0; i < 5; i++) place(cyl(0.0065, 0.0065, 0.002, i ? M.cream : M.fit, 20), -0.076 + i * 0.038, k.y + 0.01, 0.0202, rg).rotation.x = Math.PI / 2;
    }
    const bg = spot(r.sinkAt, z0, WALLROT.front, wallMeshes.back);
    mouldedBasin(bg, { w: 0.36, d: 0.22, h: 0.11, y: 0.76, z: 0, r: 0.04, deck: 0.06, rim: 0.02, deep: 0.075, mat: M.sink }); deckTap(bg, 0.87, 0.034, 0.085);
    const glass = std({ color: '#dfe4e3', metalness: 1, roughness: 0.04 }), mir = cyl(0.17, 0.17, 0.012, glass, 64); mir.rotation.x = Math.PI / 2; place(mir, 0, 1.52, 0.012, bg); place(shadow(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.007, 12, 72), M.fit)), 0, 1.52, 0.014, bg);
    const pg = spot(r.x1 - 0.42, z1, WALLROT.back, far), roll = cyl(0.055, 0.055, 0.1, M.towel, 24); roll.rotation.z = Math.PI / 2; place(roll, 0, 0.7, 0.075, pg); const bar = cyl(0.006, 0.006, 0.13, M.fit, 12); bar.rotation.z = Math.PI / 2; place(bar, 0, 0.7, 0.075, pg); const arm = cyl(0.006, 0.006, 0.075, M.fit, 12); arm.rotation.x = Math.PI / 2; place(arm, -0.065, 0.7, 0.0375, pg);
    { // the water tank is inside the wall; above it the wall is hollowed out for the same shelves as in the bathroom: oak on top and two lit ones above it
      const b = r.box, x = r.x1 - b.d, th = 0.03, tile = L.box && st.feature || wcWall, sg = spot(r.x1 - b.d / 2, zc, WALLROT.right, root), f = sheet(r.w, b.h - th, 0, 0, finish(tile, tile.rough ?? 0.4));
      const board = (d, y0, y1, m) => boxR({ x0: r.x1 - d, x1: r.x1 - 0.001, z0: z0 + 0.001, z1: z1 - 0.001 }, y0, y1, m);
      board(b.d - 0.002, 0, b.h - th, M.shell); f.position.copy(V(x, (b.h - th) / 2, zc)); f.rotation.y = WALLROT.right; add(f);
      board(b.d + 0.012, b.h - th, b.h, M.wood); placeItems('candles', sg, b.h, 0, 0.1);
      circuit = 'wcShelves';
      b.shelves.forEach((y, i) => {
        board(b.d, y, y + 0.035, M.wood);
        const strip = { x0: r.x1 - 0.024, x1: r.x1 - 0.012, z0: z0 + 0.02, z1: z1 - 0.02 }; shelfStrip(strip, 'right', y);
        if (i === b.shelves.length - 1) shelfStrip(strip, 'right', y + 0.035, true);
        placeItems(i ? 'plant' : 'towels', sg, y + 0.035, 0, 0.1);
      });
    }
    if (r.usb) usbPlate(spot(r.x1, z0 + r.usb.off, WALLROT.right, root), 0, r.usb.y);   // two USB-C ports just above the oak top, in the corner by the basin, for a phone, which lies on the oak while it charges
    circuit = 'wcSpot';
    const trim = cyl(0.045, 0.045, 0.004, M.metal, 32), lens = new THREE.Mesh(new THREE.CircleGeometry(0.022, 24), M.downlight); trim.position.copy(V(0.6, H - 0.003, zc)); add(trim); lens.rotation.x = Math.PI / 2; lens.position.copy(V(0.6, H - 0.0062, zc)); add(lens);
    const lamp = lit(new THREE.SpotLight(light, 2.6, 0, Math.PI / 3.2, 0.6, 2)); lamp.position.copy(V(0.6, H - 0.03, zc)); lamp.target.position.copy(V(0.6, 0, zc)); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0004; lamp.shadow.radius = 6; lamp.shadow.camera.near = 0.05; add(lamp); add(lamp.target);
    const duct = cyl(0.10, 0.10, H + 0.12, std({ color: '#b9c0c4', metalness: 0.85, roughness: 0.4 }), 48), grey = cyl(0.0625, 0.0625, H + 0.12, std({ color: '#6f7477', roughness: 0.5 }), 40);
    duct.position.copy(V(1.63, H / 2, 2.16)); grey.position.copy(V(1.45, H / 2, 2.02)); add(duct); add(grey);
    if (!L.pier) { const bx = r.pipesBox, right = wallMeshes.right; boxR({ x0: W + T, x1: W + T + bx.d, z0: bx.z0, z1: bx.z1 }, 0, H - 0.005, M.shell, right); boxR({ x0: W + T, x1: W + T + bx.d, z0: bx.z0, z1: bx.z1 }, H - 0.005, H, M.cap, right);
    const brass = std({ color: '#c9a24f', metalness: 1, roughness: 0.35 });
    for (const [y, z] of [[0.10, 1.45], [0.24, 1.33]]) { const px = W + T + bx.d + 0.05, pipe = cyl(0.011, 0.011, 0.42, brass, 20), body2 = cyl(0.042, 0.042, 0.09, M.white, 32); pipe.rotation.x = Math.PI / 2; pipe.position.copy(V(px, y, 1.40)); body2.position.copy(V(px, y + 0.03, z)); add(pipe, right); add(body2, right); } }
  }
  const studio = new THREE.Group(); add(studio);
  if (cut) {
    const sun = new THREE.DirectionalLight('#fff6ea', 1.5); sun.position.set(2.6, 6.5, 5.2); sun.target.position.set(0, 0.6, 0);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.01; sun.shadow.radius = 9;
    Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 2.6, bottom: -2.2, near: 1, far: 14 });
    if (L.pier) Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3.2, bottom: -3 }), sun.position.set(-1.6, 6.5, 5.0);
    else if (L.wcRoom) { sun.position.set(-3.4, 6.5, 3.6); sun.target.position.set(0, 0.6, -0.5); Object.assign(sun.shadow.camera, { left: -2.8, right: 2.8, top: 3, bottom: -2.8 }); }
    circuit = 'day'; studio.add(lit(sun), sun.target, lit(new THREE.HemisphereLight('#ffffff', '#cdbfae', 0.55)));
  }

  const mirrors = [];
  scene.traverse((o) => { if (o.isReflector) { o.userData.reflect = o.onBeforeRender; o.onBeforeRender = () => {}; mirrors.push(o); } });
  freeLamps(scene); scene.userData.glows = glows;
  return { scene, wallMeshes, st, studio, door, mirrors, partition: !!partition, eye: L.eye };
}

export function drawMirrors(renderer, { scene, mirrors }, cam) {
  cam.updateMatrixWorld();
  const seen = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  for (const m of mirrors) if (seen(m)) {
    m.updateMatrixWorld(); m.geometry.boundingSphere || m.geometry.computeBoundingSphere();
    const { center, radius } = m.geometry.boundingSphere, far = Math.max(0.05, center.clone().applyMatrix4(m.matrixWorld).distanceTo(cam.position)), t = m.getRenderTarget(), full = (m.userData.full ??= t.width);
    const px = radius / far * renderer.domElement.height / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), k = px < 300 ? 0.375 : px < 600 ? 0.625 : 1, w = Math.round(full * k); // its height on the screen: a small one far away needs no large picture, and that keeps moving smooth
    if (t.width !== w) t.setSize(w, Math.round(t.height * w / t.width));
    m.userData.reflect(renderer, scene, cam);
  }
}

export function freeLamps(scene) {
  scene.updateMatrixWorld(true); const lamps = [];
  scene.traverse((o) => { if (o.isLight) lamps.push(o); });
  for (const o of lamps) { const holders = []; for (let p = o.parent; p && p !== scene; p = p.parent) holders.push(p); o.userData.lamp = { holders, on: o.intensity }; scene.attach(o); }
  scene.userData.lamps = lamps;
}
export function setLamps(scene) { for (const o of scene.userData.lamps || []) { const { holders, on } = o.userData.lamp; o.intensity = holders.every((p) => p.visible) && !scene.userData.off?.has(o.userData.circuit) ? on : 0; } }
export const circuits = (scene) => new Set(scene.userData.lamps.map((o) => o.userData.circuit)); // what there is to switch
export function switchLights(scene, off) { // `off`: the circuits that are out. Their strips and lenses turn into plain pale plastic
  scene.userData.off = off;
  for (const [k, kinds] of Object.entries(scene.userData.glows)) for (const m of Object.values(kinds)) {
    const was = (m.userData.lit ??= { color: m.color.clone(), power: m.emissiveIntensity }), out = off.has(k);
    m.color.copy(was.color); if (out) m.color.set(m.emissive ? '#d8d2c6' : '#a39a8c'); if (m.emissive) m.emissiveIntensity = out ? 0 : was.power;
  }
}
export async function prepare(renderer, built) {
  const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType }), pm = new THREE.PMREMGenerator(renderer);
  renderer.initRenderTarget(rt); built.dark = pm.fromCubemap(rt.texture); built.scene.environment = built.dark.texture;
  renderer.setRenderTarget(rt); // the room is always drawn into a buffer first, and that is part of the recipe
  const ready = renderer.compileAsync(built.scene, new THREE.PerspectiveCamera());
  renderer.setRenderTarget(null); await ready; rt.dispose(); pm.dispose();
}
export function bakeBounce(renderer, { scene, wallMeshes, studio, dark, eye: from }, passes = 3) {
  const w = wallMeshes, was = [], set = (o, v) => { if (o) { was.push([o, o.visible]); o.visible = v; } };
  for (const k of ['left', 'right', 'back', 'front', 'ceiling']) set(w[k], true);
  set(w.frontStub, false); set(w.ceilingGhost, false); set(studio, false);
  scene.traverse((o) => { if (o.isMesh && (o.isReflector || o.material.transmission > 0)) set(o, false); });
  setLamps(scene);
  const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType }), eye = new THREE.CubeCamera(0.03, 20, rt), pm = new THREE.PMREMGenerator(renderer);
  eye.position.copy(from ? V(from[0], 1.35, from[1]) : V(ROOM.w * 0.62, 1.35, 0.62));
  const bg = scene.background; scene.background = null; scene.environmentIntensity = 1;
  renderer.initRenderTarget(rt); let env = dark || pm.fromCubemap(rt.texture); scene.environment = env.texture;
  for (let i = 0; i < passes; i++) { eye.update(renderer, scene); const next = pm.fromCubemap(rt.texture); env?.dispose(); env = next; scene.environment = env.texture; }
  const px = new Uint16Array(128 * 128 * 4), sum = [0, 0, 0];
  for (let f = 0; f < 6; f++) { renderer.readRenderTargetPixels(rt, 0, 0, 128, 128, px, f); for (let i = 0; i < px.length; i += 16) for (let k = 0; k < 3; k++) sum[k] += Math.min(4, THREE.DataUtils.fromHalfFloat(px[i + k])); }
  const lum = 0.2126 * sum[0] + 0.7152 * sum[1] + 0.0722 * sum[2];
  let count = 0; for (let i = 0; i < px.length; i += 16) count += 6;
  env.brightness = lum / count; // average light in the room, for automatic exposure
  env.balance = new THREE.Vector3(...sum.map((c) => Math.pow(lum / Math.max(c, 1e-3), 0.15))); // like your eyes, adapts a small part of the way to the room's tint, so warm light still looks warm
  rt.dispose(); pm.dispose(); scene.background = bg;
  for (const [o, v] of was.reverse()) o.visible = v;
  setLamps(scene);
  return env;
}


export function cameraFor(L, view, aspect) {
  let pos, target, fov;
  if (view === 'overview') {
    const cam = new THREE.PerspectiveCamera(36, aspect, 0.4, 40);
    fitRoom(cam, new THREE.Vector3(...(L.overview || [0.55, 1.15, 1.3])), 0.86, L.wcRoom ? L.wcRoom.w + T : 0, 0);
    return cam;
  } else if (view === 'door') {
    const dx = (L.door.x0 + L.door.x1) / 2;
    pos = [dx, 1.58, -0.09]; target = [dx * 0.55 + 0.45, 1.08, 1.95]; fov = 74;
  } else {
    ({ pos, target, fov } = L.cams.feature);
  }
  const cam = new THREE.PerspectiveCamera(fov, aspect, 0.03, 60);
  cam.position.copy(V(pos[0], pos[1], pos[2]));
  cam.lookAt(V(target[0], target[1], target[2]));
  return cam;
}

export function fitRoom(cam, dir, margin = 0.86, beyond = 0, wider = 0) { // `beyond`: how far the model goes on past the back wall
  const corners = [];
  for (const x of [-W / 2 - T, W / 2 + T + wider]) for (const y of [0, H]) for (const z of [-D / 2 - T - beyond, D / 2 + T]) corners.push(new THREE.Vector3(x, y, z));
  const target = new THREE.Vector3(0, H * 0.45, 0);
  const d = dir.clone().normalize();
  const fits = (dist) => {
    cam.position.copy(target).addScaledVector(d, dist);
    cam.lookAt(target); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const c of corners) { const p = c.clone().project(cam); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    return { ok: x0 > -margin && x1 < margin && y0 > -margin && y1 < margin, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  };
  let dist = 6;
  for (let iter = 0; iter < 4; iter++) {
    let lo = 1, hi = 40;
    for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (fits(mid).ok) hi = mid; else lo = mid; }
    dist = hi;
    const { cx, cy } = fits(dist);
    const halfH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * dist, halfW = halfH * cam.aspect;
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    target.addScaledVector(right, cx * halfW).addScaledVector(up, cy * halfH);
  }
  fits(dist);
  cam.userData.target = target.clone();
  return target;
}

export function makeRenderer(canvas, w, h, st) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(st.bg);
  return renderer;
}

export function addEnvironment(renderer, scene, intensity = 0.45) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = intensity;
}

export { THREE };
