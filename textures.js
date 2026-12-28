import * as THREE from 'three';

export function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

const LATTICE = (() => { const R = rng(99), a = new Float32Array(65536); for (let i = 0; i < a.length; i++) a[i] = R(); return a; })();
function noise256(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, x0 = xi & 255, x1 = (xi + 1) & 255, r0 = (yi & 255) << 8, r1 = ((yi + 1) & 255) << 8;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = LATTICE[r0 + x0], b = LATTICE[r0 + x1], c = LATTICE[r1 + x0], d = LATTICE[r1 + x1];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function noise(x, y, px, py) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const x0 = ((xi % px) + px) % px, y0 = ((yi % py) + py) % py, x1 = (x0 + 1) % px, y1 = (y0 + 1) % py;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = LATTICE[(y0 & 255) * 256 + (x0 & 255)], b = LATTICE[(y0 & 255) * 256 + (x1 & 255)];
  const c = LATTICE[(y1 & 255) * 256 + (x0 & 255)], d = LATTICE[(y1 & 255) * 256 + (x1 & 255)];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, oct = 3) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < oct; i++) { s += a * noise256(x, y); n += a; x = x * 2.03 + 17; y = y * 2.03 + 9; a *= 0.5; } return s / n; };

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const hexRGB = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const css = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;
const texture = (c, color, repeat) => {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
};

const cache = new Map();
const cached = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };

export const PPM = typeof innerWidth === 'number' && Math.min(innerWidth, innerHeight) < 700 ? 400 : 680; // pixels per metre

export function surface(o, wM = 2, hM = 2.5) {
  return cached(JSON.stringify([o, wM, hM]), () => drawSurface(o, wM, hM));
}
function pixelRow({ px, np, rp, cw, ppm, gw, bev, bevSlope, wob, wf, depth, rough, speck, plain, zellige, glazed }, { tx, ty, tw, th, x0, x1, nx0, ny0, ox, oy, dr }, y) {
  for (let x = x0; x < x1; x++) {
    const p = (y * cw + x) * 4, mx = x / ppm, my = y / ppm;
    const l = x - (tx + gw / 2), r = tx + tw - gw / 2 - x, u = y - (ty + gw / 2), d = ty + th - gw / 2 - y;
    let nx = nx0, ny = ny0, k = 1;
    const wx = noise256(mx * wf + ox, my * wf + oy), wy = noise256(mx * wf + oy, my * wf + ox + 40);
    nx += (wx - 0.5) * 2 * wob; ny += (wy - 0.5) * 2 * wob;
    if (bev) {
      if (l < bev) nx -= bevSlope * (1 - l / bev); else if (r < bev) nx += bevSlope * (1 - r / bev);
      if (u < bev) ny += bevSlope * (1 - u / bev); else if (d < bev) ny -= bevSlope * (1 - d / bev);
    }
    const f = plain ? fbm(mx * 3.2, my * 3.2, 4) * 0.7 + noise256(mx * 46, my * 46) * 0.3
      : fbm(mx * (glazed ? 19 : 7) + ox, my * (glazed ? 13 : 7) + oy, 3);
    k += (f - 0.5) * 2 * depth;
    if (zellige) { // glaze breaks thin and pale on the edges, pools darker towards the bottom
      const e = Math.min(l, r, u, d) / ppm;
      if (e < 0.0022) k += 0.2 * (1 - e / 0.0022) * noise256(mx * 160, my * 160);
      k *= 1.03 - Math.min(0.13, depth) * 0.75 * (u / (u + d));
    }
    if (!glazed) k += (LATTICE[(x * 131 + y * 977) & 65535] - 0.5) * speck;
    px[p] = Math.min(255, px[p] * k); px[p + 1] = Math.min(255, px[p + 1] * k); px[p + 2] = Math.min(255, px[p + 2] * k); px[p + 3] = 255;
    const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
    np[p] = (nx * inv * 0.5 + 0.5) * 255; np[p + 1] = (ny * inv * 0.5 + 0.5) * 255; np[p + 2] = (inv * 0.5 + 0.5) * 255;
    const ro = Math.max(0.03, Math.min(1, rough + (glazed ? dr : 0) + (f - 0.5) * (glazed ? 0.08 : 0.22))) * 255;
    rp[p] = rp[p + 1] = rp[p + 2] = ro;
  }
}
function drawSurface(o, wM, hM) {
  const ppm = o.plain ? PPM / 2 : PPM, cw = Math.round(wM * ppm), ch = Math.round(hM * ppm);
  const c = canvas(cw, ch), g = c.getContext('2d', { willReadFrequently: true }), R = rng(7 + Math.round(wM * 31 + hM * 17));
  const base = hexRGB(o.base), grout = hexRGB(o.grout || o.base), vary = o.vary || 0;
  const gw = o.plain ? 0 : Math.max(1, o.groutW * ppm), tw = o.tileW * ppm, th = o.tileH * ppm;

  const tiles = [];
  if (o.plain) tiles.push({ x: 0, y: 0, w: cw, h: ch, c: base });
  else if (o.pattern === 'herringbone') {
    const n = Math.ceil((cw + ch) / th) + 3, m = Math.ceil((cw + ch) / tw) + 3;
    for (let a = -m; a <= m; a++) for (let k = -n; k <= n; k++) {
      const ox = a * tw + k * th, oy = -a * tw + k * th;
      if (ox < -2 * tw || oy < -2 * tw || ox > cw + tw || oy > ch + tw) continue;
      tiles.push({ x: ox, y: oy, w: tw, h: th, c: base }, { x: ox - th, y: oy, w: th, h: tw, c: base });
    }
  } else for (let y = ch, row = 0; y > 0; y -= th, row++)
    for (let x = o.bond ? -(row % 2) * tw / 2 : 0, col = 0; x < cw; x += tw, col++)
      tiles.push({ x, y: y - th, w: tw, h: th, c: o.pattern === 'checker' && (row + col) % 2 ? hexRGB(o.alt) : base });

  g.fillStyle = css(...grout); g.fillRect(0, 0, cw, ch);
  for (const t of tiles) {
    const k = 1 + (R() - 0.5) * vary * 2.6, warm = (R() - 0.5) * vary * 0.9;
    g.fillStyle = css(t.c[0] * (k + warm), t.c[1] * k, t.c[2] * (k - warm));
    g.fillRect(t.x, t.y, t.w, t.h);
    if (o.pattern === 'encaustic') motif(g, t, o);
  }
  if (o.bands) bands(g, cw, ch, wM, hM, base, R);
  if (o.veins) veins(g, cw, ch, wM * hM, o.veins, ppm, R);
  if (o.chips) terrazzo(g, cw, ch, wM * hM, o, ppm, R);

  const img = g.getImageData(0, 0, cw, ch), px = img.data;
  const nor = new ImageData(cw, ch), np = nor.data, rou = new ImageData(cw, ch), rp = rou.data;
  const rough = o.rough ?? 0.5, glazed = o.zellige || o.bevel;
  for (let i = 0, p = 0; i < cw * ch; i++, p += 4) { // start as grout everywhere
    const n = 0.93 + LATTICE[(i * 7) & 65535] * 0.14;
    if (!o.plain) for (let k = 0; k < 3; k++) rp[p + k] = 235;
    np[p] = 128; np[p + 1] = 128; np[p + 2] = 255; np[p + 3] = 255; rp[p + 3] = 255;
    if (gw) img.data[p + 3] = Math.min(254, 254 * n); // marks "still grout" (alpha < 255); fixed below
  }
  const bev = o.plain ? 0 : Math.max(1.5, (o.bevelW ?? (o.zellige ? 0.0035 : o.bevel ? Math.min(0.009, Math.min(o.tileW, o.tileH) * 0.22) : 0.0012)) * ppm);
  const bevSlope = o.zellige ? 0.3 : o.bevel ? 0.34 : 0.12, tiltAmt = o.zellige ? 0.085 : o.bevel ? (o.tilt ?? 0.04) * 0.4 : 0.004;
  const wob = o.zellige ? 0.055 : o.bevel ? 0.012 : o.plain ? 0.05 : 0.004, wf = o.zellige ? 42 : o.plain ? 14 : 60;
  const depth = o.depth ?? (o.zellige ? 0.17 : o.bevel ? 0.1 : o.plain ? 0.085 : o.chips ? 0.025 : 0.06);
  const k = { px, np, rp, cw, ppm, gw, bev, bevSlope, wob, wf, depth, rough, speck: 0.012 + (o.speck || 0) * 0.9, plain: !!o.plain, zellige: !!o.zellige, glazed: !!glazed };
  for (const t of tiles) {
    const x0 = Math.max(0, Math.ceil(t.x + gw / 2)), x1 = Math.min(cw, Math.floor(t.x + t.w - gw / 2 + 0.5));
    const y0 = Math.max(0, Math.ceil(t.y + gw / 2)), y1 = Math.min(ch, Math.floor(t.y + t.h - gw / 2 + 0.5));
    const tx = (R() - 0.5) * 2 * tiltAmt, ty = (R() - 0.5) * 2 * tiltAmt, ox = R() * 200, oy = R() * 200, dr = (R() - 0.5) * 0.04;
    const q = { tx: t.x, ty: t.y, tw: t.w, th: t.h, x0, x1, nx0: tx, ny0: ty, ox, oy, dr };
    for (let y = y0; y < y1; y++) pixelRow(k, q, y);
  }
  if (gw) for (let p = 0; p < px.length; p += 4) if (px[p + 3] < 255) { // the joints that are left
    const n = px[p + 3] / 254; px[p] = grout[0] * n; px[p + 1] = grout[1] * n; px[p + 2] = grout[2] * n; px[p + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const cn = canvas(cw, ch); cn.getContext('2d').putImageData(nor, 0, 0);
  const cr = canvas(cw, ch); cr.getContext('2d').putImageData(rou, 0, 0);
  return { map: texture(c, true), normalMap: texture(cn), roughnessMap: texture(cr), w: wM, h: hM };
}

function motif(g, t, o) { // cement tile: corner arcs make circles across the joints, a diamond in the middle
  const [ca, cb, cc] = o.motif, { x, y, w: s } = t;
  g.save(); g.beginPath(); g.rect(x, y, s, s); g.clip();
  for (const [cx, cy] of [[x, y], [x + s, y], [x, y + s], [x + s, y + s]])
    for (const [col, r] of [[ca, 0.42], [o.base, 0.31], [cc, 0.12]]) { g.fillStyle = col; g.beginPath(); g.arc(cx, cy, s * r, 0, 7); g.fill(); }
  const mx = x + s / 2, my = y + s / 2, d = s * 0.2;
  g.fillStyle = cb; g.beginPath(); g.moveTo(mx, my - d); g.lineTo(mx + d, my); g.lineTo(mx, my + d); g.lineTo(mx - d, my); g.closePath(); g.fill();
  g.fillStyle = o.base; g.beginPath(); g.arc(mx, my, s * 0.06, 0, 7); g.fill();
  g.restore();
}
function bands(g, cw, ch, wM, hM, base, R) { // travertine: horizontal streaks and pits
  for (let i = 0; i < hM * 90; i++) {
    const y = R() * ch, k = 1 + (R() - 0.5) * 0.22;
    g.strokeStyle = css(base[0] * k, base[1] * k, base[2] * k); g.globalAlpha = 0.18 + R() * 0.2; g.lineWidth = 1 + R() * 5;
    g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= cw; x += 40) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 3 + (R() - 0.5) * 2); g.stroke();
  }
  g.globalAlpha = 1;
}
function veins(g, cw, ch, area, v, ppm, R) { // stone veining, continuous across the slabs
  g.strokeStyle = v.color; g.lineCap = 'round';
  for (let i = 0; i < Math.round(v.n * area); i++) {
    let x = R() * cw, y = R() * ch, a = -0.9 + R() * 0.6;
    const wide = (0.0008 + R() * 0.005) * ppm, steps = 40 + R() * 60, al = v.alpha * (0.35 + R() * 0.7);
    for (let k = 0; k < steps; k++) {
      const nx = x + Math.cos(a) * 0.02 * ppm, ny = y + Math.sin(a) * 0.02 * ppm; a += (R() - 0.5) * 0.7;
      const f = Math.sin((k / steps) * Math.PI);
      g.globalAlpha = al * 0.35 * f; g.lineWidth = wide * 5; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
      g.globalAlpha = al * f; g.lineWidth = Math.max(0.6, wide * f); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
      x = nx; y = ny;
    }
  }
  g.globalAlpha = 1;
}
function terrazzo(g, cw, ch, area, o, ppm, R) { // broken stone chips that never overlap, biggest first
  const cell = Math.max(6, 0.012 * ppm), gx = Math.ceil(cw / cell), grid = new Map();
  const free = (x, y, r) => {
    const n = Math.ceil((r + 0.04 * ppm) / cell), cx = Math.floor(x / cell), cy = Math.floor(y / cell);
    for (let j = cy - n; j <= cy + n; j++) for (let i = cx - n; i <= cx + n; i++)
      for (const q of grid.get(j * gx + i) || []) if (Math.hypot(q[0] - x, q[1] - y) < (q[2] + r) * 0.92) return false;
    return true;
  };
  const chip = (x, y, r, hex) => {
    const key = Math.floor(y / cell) * gx + Math.floor(x / cell); if (!grid.has(key)) grid.set(key, []); grid.get(key).push([x, y, r]);
    const n = 5 + Math.floor(R() * 3), rot = R() * 6.3, sq = 0.62 + R() * 0.38, k = 0.88 + R() * 0.24, [cr, cg, cb] = hexRGB(hex);
    const pts = Array.from({ length: n }, (_, i) => { const a = ((i + (R() - 0.5) * 0.7) / n) * 6.283, d = r * (0.8 + R() * 0.25), c = Math.cos(a) * d, s = Math.sin(a) * d * sq; return [x + c * Math.cos(rot) - s * Math.sin(rot), y + c * Math.sin(rot) + s * Math.cos(rot)]; });
    g.fillStyle = css(Math.min(255, cr * k), Math.min(255, cg * k), Math.min(255, cb * k));
    g.beginPath(); // corners very slightly worn
    pts.forEach((p, i) => { const q = pts[(i + 1) % n], m = [p[0] * 0.82 + q[0] * 0.18, p[1] * 0.82 + q[1] * 0.18], e = [p[0] * 0.18 + q[0] * 0.82, p[1] * 0.18 + q[1] * 0.82]; i ? g.lineTo(...m) : g.moveTo(...m); g.lineTo(...e); const s = pts[(i + 2) % n]; g.quadraticCurveTo(q[0], q[1], q[0] * 0.82 + s[0] * 0.18, q[1] * 0.82 + s[1] * 0.18); });
    g.closePath(); g.fill();
  };
  const scatter = (count, r0, r1, colors) => { for (let i = 0; i < count; i++) for (let tries = 0; tries < 4; tries++) { const x = R() * cw, y = R() * ch, r = (r0 + R() * R() * (r1 - r0)) * ppm; if (free(x, y, r)) { chip(x, y, r, colors[Math.floor(R() * colors.length)]); break; } } };
  if (o.bigChips) scatter(area * o.bigChips.n, o.bigChips.r[0], o.bigChips.r[1], o.bigChips.colors);
  scatter(area * (o.chipDensity ?? 1500) * 0.35, 0.005, 0.011, o.chips);
  scatter(area * (o.chipDensity ?? 1500), 0.0015, 0.005, o.chips);
}

export function wood(hex) {
  return cached('wood' + hex, () => {
    const n = PPM < 500 ? 512 : 1024, c = canvas(n, n), cr = canvas(n, n), g = c.getContext('2d'), gr = cr.getContext('2d');
    const img = g.createImageData(n, n), ro = gr.createImageData(n, n), [r0, g0, b0] = hexRGB(hex);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = x / n, v = y / n, p = (y * n + x) * 4;
      const warp = noise(u * 3, v * 5, 3, 5) * 1.5 + noise(u * 7, v * 12, 7, 12) * 0.35;      // cathedral figure
      const ring = Math.pow(0.5 + 0.5 * Math.sin((v * 9 + warp) * 6.2832), 2.2);
      const fibre = noise(u * 14, v * 240, 14, 240), streak = noise(u * 4, v * 60, 4, 60);
      const pore = noise(u * 40, v * 250, 40, 250) > 0.86 ? 0.13 : 0;
      const k = 1.1 - ring * 0.12 - (fibre - 0.5) * 0.16 - (streak - 0.5) * 0.14 - pore, d = 1 - k;
      img.data[p] = Math.min(255, r0 * (k + d * 0.12)); img.data[p + 1] = Math.min(255, g0 * k); img.data[p + 2] = Math.min(255, b0 * (k - d * 0.2)); img.data[p + 3] = 255;
      ro.data[p] = ro.data[p + 1] = ro.data[p + 2] = (0.46 + ring * 0.1 + pore + fibre * 0.08) * 255; ro.data[p + 3] = 255;
    }
    g.putImageData(img, 0, 0); gr.putImageData(ro, 0, 0);
    return { map: texture(c, true, true), roughnessMap: texture(cr, false, true) };
  });
}

const relief = (key, n, height, k) => cached(key, () => { // normal map from a height function on a wrapping n × n grid
  const c = canvas(n, n), g = c.getContext('2d'), img = g.createImageData(n, n), h = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = height(x / n, y / n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n]) * k, dy = (h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]) * k, l = 1 / Math.hypot(dx, dy, 1), p = (y * n + x) * 4;
    img.data[p] = (-dx * l * 0.5 + 0.5) * 255; img.data[p + 1] = (dy * l * 0.5 + 0.5) * 255; img.data[p + 2] = (l * 0.5 + 0.5) * 255; img.data[p + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return { normalMap: texture(c, false, true) };
}).normalMap;
export const terry = () => relief('terry', 256, (u, v) => noise(u * 64, v * 64, 64, 64) + 0.5 * noise(u * 128, v * 128, 128, 128), 1.6);
export const flutes = () => relief('flutes', 128, (u) => Math.sqrt(Math.max(0, 1 - Math.pow(2 * u - 1, 2) * 0.93)), 14); // one convex reed
export const ripple = () => relief('ripple', 256, (u, v) => { // face of one glass block
  const x = u - 0.5, y = v - 0.5, r = Math.hypot(x, y), e = Math.max(Math.abs(x), Math.abs(y));
  return Math.cos(r * 46) * 0.045 * (1 - Math.min(1, r * 1.5)) + noise(u * 7, v * 7, 7, 7) * 0.05 - Math.max(0, e - 0.43) * 3.2;
}, 9);
export const nozzles = () => cached('nozzles', () => { // face of a rain head: rubber jets every 2 cm
  const n = 128, c = canvas(n, n), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, n, n);
  for (const [x, y] of [[32, 32], [96, 32], [32, 96], [96, 96]]) { g.fillStyle = '#3a3a3a'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = '#777'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
  return { map: texture(c, true, true) };
}).map;
export const forgetSurfaces = () => cache.clear(); // before switching style, so old maps don't pile up in memory
