const ROOM = { w: 1.8, d: 2, h: 2.5, t: 0.12 }, OLD_DOOR = [0.16, 0.96], FRAME = 0.05;
const LINE = 1.05, WALL = [0.80, 0.925], HINGE = 0.925, DOOR = 0.875;         // shower front, wall between toilet and shower, door
const SINK = { x0: 0, x1: 0.8, z0: 0, z1: 0.4 }, BOX = { d: 0.20, w: 0.80, h: 1.20 }, WC = { c: 0.40, w: 0.36, d: 0.53 };
const RAIN = { x: 1.35, z: 1.55 }, CTL = 1.525, VENT = 1.83, TOILET_FRONT = ROOM.d - BOX.d - WC.d;
const DOORS = {
  hinged: { name: 'Hinged shower door', wall: 'Solid wall between toilet and shower, 95 long, up to the ceiling. A steel post at its free end carries the shower door', key: 'Shower door, 87.5 wide, opens outwards and closes against the brick wall',
    about: 'The shower door opens into the room. While it is open it stands between the shower and the sink, so you close it before you walk to the sink.' },
  brick: { name: 'Hinged on the brick wall', wall: 'Solid wall between toilet and shower, 95 long, up to the ceiling. The shower door closes against its free end', key: 'Shower door, 87.5 wide, hangs on the brick wall, opens outwards and lies flat against the wall with the bathroom door',
    about: 'The shower door hangs on the brick wall and opens flat against the wall with the bathroom door. The way to the sink stays free, and the steel post is not needed. While the door stands open, it covers the bathroom doorway.' },
  slide: { name: 'Sliding shower door', wall: 'Solid wall between toilet and shower, 95 long, up to the ceiling. A steel post at its free end carries the rail of the shower door', key: 'Shower door, 87.5 wide, slides on a rail 180 long, from wall to wall, and parks in front of the toilet',
    about: 'The shower door slides sideways on a rail from wall to wall and parks in front of the toilet. Nothing swings into the room, so you step out and walk straight to the sink. While the door is open, the toilet is closed off.' },
};
const KEY = ['Shaft with the main drain, right next to the toilet', 'Toilet drain, 11 cm wide, about 50 cm long', 'Box for the cistern, 80 wide, 20 deep and 120 high, with a shelf on top', 'Air vent, stays where it is now',
  'Water comes in here from the bedroom, inside the box', 'Sink, 80 wide and 40 deep, with room for a cabinet below', (o) => o.wall, 'Shower controls in the middle of the wall by the toilet, 110 above the floor, with the hand shower and its hose around them. A small outlet for a hose sits below them, 35 above the floor', 'One rain head, 40 × 40',
  'Shower drain in the floor, about 1.2 m to the shaft', (o) => o.key, 'Sink drain, in a slot inside the wall, tiled over', 'Bathroom door, 80 wide, stays where it is, with a frame 5 wide', 'Old sink drain, already inside the wall, 65 from the wide hallway wall, goes down into the floor',
  'Shelves in the shower wall, right above the shower controls: an opening 60 wide, 56 high and 8.7 deep, from 137 above the floor, open to the shower side',
  'Socket beside the toilet, 40 above the floor',
  'Wireless buttons for the smart lights, on battery, on the free end of the wall between toilet and shower, 115 above the floor',
  'AirPlay 2 speaker on the shelf above the toilet, on a USB-C port in the wall',
  'LED mirror behind the sink, 70 wide and 140 high, its bottom edge 95 above the floor',
  'Shaving mirror in the shower, 40 wide and 60 high, with a light on each side, its middle 165 above the floor',
  'Toothbrush shelf on the shaft wall, 110 above the floor, with two sockets under it'];
const f = (n) => n.toFixed(1), cm = (m) => String(Math.round(m * 100));
const INK = '#eef4fb', SOFT = '#a9c3e2', GLASS = '#8fe3f5', DIM = '#ffd27a';
const DEFS = `<defs><pattern id="brick" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V9" stroke="${INK}" stroke-width="2.2"/></pattern>
<pattern id="stud" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><path d="M0 0V9" stroke="${INK}" stroke-width="1"/></pattern></defs>`;
const S = 270;
const line = (a, b, c, d, s = INK, w = 1.4, dash = '') => `<path d="M${f(a)} ${f(b)}L${f(c)} ${f(d)}" stroke="${s}" stroke-width="${w}" fill="none"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
const label = (x, y, t, o = {}) => `<text x="${f(x)}" y="${f(y)}" text-anchor="${o.at || 'middle'}" dominant-baseline="central" fill="${o.fill || INK}" font-size="${o.size || 17}"${o.rot ? ` transform="rotate(${o.rot} ${f(x)} ${f(y)})"` : ''}>${tr(t)}</text>`;
function dim(x1, y1, x2, y2, t, off = 0) {
  const flat = y1 === y2, mx = (x1 + x2) / 2 + (flat ? off : 0), my = (y1 + y2) / 2 + (flat ? 0 : off), w = t.length * 9.5 + 8, tick = (x, y) => line(x - 5, y + 5, x + 5, y - 5, DIM, 1.8);
  const space = Math.abs(flat ? x2 - x1 : y2 - y1), small = space < (flat ? w + 14 : 30), ly = small && flat ? my - 15 : my, lx = small && !flat ? mx - 20 : mx;
  return line(x1, y1, x2, y2, DIM, 1.2) + tick(x1, y1) + tick(x2, y2) + (small ? '' : `<rect x="${f(lx - w / 2)}" y="${f(ly - 11)}" width="${w}" height="22" fill="#173f73"/>`) + label(lx, ly, t, { fill: DIM });
}
const tag = (x, y, n) => `<circle cx="${f(x)}" cy="${f(y)}" r="12.5" fill="#173f73" stroke="${INK}" stroke-width="1.4"/>` + label(x, y + 0.5, n, { size: 15 });



function outline() {
  const pts = [], s = 0.48 * WC.d, r = 0.52 * WC.d, hw = WC.w / 2, at = (along, side) => [WC.c + side, ROOM.d - BOX.d - along];
  pts.push(at(0, -hw)); for (let i = 0; i <= 40; i++) { const a = -Math.PI / 2 + Math.PI * i / 40; pts.push(at(s + r * Math.cos(a), hw * Math.sin(a))); } pts.push(at(0, hw)); return pts;
}

function plan(D = DOORS.hinged) {
  const SLIDE = D === DOORS.slide, BRICK = D === DOORS.brick, ZD = LINE - 0.02, HX = BRICK ? ROOM.w - 0.012 : HINGE, FREE = BRICK ? HINGE : HINGE + DOOR;
  const L = 128, T = 100, X = (x) => L + (x + ROOM.t) * S, Y = (z) => T + (ROOM.d + ROOM.t - z) * S, out = [DEFS], { w, d, t } = ROOM;
  const box = (x0, x1, z0, z1, a) => out.push(`<rect x="${f(X(x0))}" y="${f(Y(z1))}" width="${f((x1 - x0) * S)}" height="${f((z1 - z0) * S)}" ${a}/>`);
  const ln = (x0, z0, x1, z1, ...a) => out.push(line(X(x0), Y(z0), X(x1), Y(z1), ...a));
  const wall = `fill="url(#brick)" stroke="${INK}" stroke-width="2.6"`, stud = `fill="url(#stud)" stroke="${INK}" stroke-width="2"`, solid = `fill="#173f73" stroke="${INK}" stroke-width="1.8"`;
  box(-t, 0, 0, d, wall); box(-t, w + t, d, d + t, wall); box(-t, w + t, -t, 0, wall); box(w, w + t, 0, OLD_DOOR[0], wall); box(w, w + t, OLD_DOOR[1], d, wall); for (const z of [OLD_DOOR[0] - FRAME, OLD_DOOR[1]]) box(w - 0.015, w + t + 0.015, z, z + FRAME, `fill="${INK}"`);
  { const [a, b] = OLD_DOOR, len = b - a; box(w + t - 0.045, w + t, a, b, `fill="none" stroke="${SOFT}" stroke-width="1.3" stroke-dasharray="6 5"`); ln(w, a, w, b, SOFT, 1, '5 5');
    box(w + t, w + t + 0.045, a - len, a, solid); out.push(`<circle cx="${f(X(w + t))}" cy="${f(Y(a))}" r="4.5" fill="${INK}"/>`); }
  box(-t - 0.2, -t, 1.28, d, `fill="none" stroke="${SOFT}" stroke-width="1.4" stroke-dasharray="6 5"`);
  const pipe = (pts, width, dash) => out.push(`<path d="M${pts.map(([x, z]) => `${f(X(x))} ${f(Y(z))}`).join('L')}" stroke="${SOFT}" stroke-width="${width}" fill="none" stroke-dasharray="${dash}"/>`);
  box(0, BOX.w, d - BOX.d, d, stud);
  box(WALL[0], WALL[1], LINE, d, stud); box(WALL[1] - 0.087, WALL[1], 1.225, 1.825, solid);
  box(SINK.x0, SINK.x1, SINK.z0, SINK.z1, solid);
  out.push(`<rect x="${f(X(0.1))}" y="${f(Y(0.36))}" width="${f(0.6 * S)}" height="${f(0.27 * S)}" rx="12" fill="none" stroke="${INK}" stroke-width="1.3"/><circle cx="${f(X(0.4))}" cy="${f(Y(0.045))}" r="5" fill="none" stroke="${INK}" stroke-width="1.4"/>`);
  pipe([[WC.c, d - BOX.d], [WC.c, 1.87], [-0.22, 1.87]], 8, '14 6'); box(-0.07, 0, 0.03, 0.70, `fill="#173f73" stroke="${INK}" stroke-width="1.2"`); pipe([[0.4, 0.045], [-0.035, 0.045], [-0.035, 0.65]], 4, '10 5'); out.push(`<circle cx="${f(X(-0.035))}" cy="${f(Y(0.65))}" r="6" fill="#173f73" stroke="${INK}" stroke-width="2"/>`);
  pipe([[0.95, 1.96], [-0.22, 1.96]], 4, '10 5');
  box(0.95, 1.65, 1.93, 1.99, `fill="none" stroke="${INK}" stroke-width="1.4"`); ln(0.97, 1.96, 1.63, 1.96, INK, 1, '3 3');
  box(RAIN.x - 0.2, RAIN.x + 0.2, RAIN.z - 0.2, RAIN.z + 0.2, `fill="none" stroke="${SOFT}" stroke-width="1.4" stroke-dasharray="7 5"`);
  if (SLIDE) { // one pane on an overhead rail: closed in front of the shower, parked in front of the toilet
    box(0, w, ZD - 0.022, ZD + 0.022, `fill="none" stroke="${SOFT}" stroke-width="1.1" stroke-dasharray="3 4"`); ln(0, ZD, HINGE, ZD, GLASS, 1.4, '6 5'); ln(HINGE, ZD, w, ZD, GLASS, 3.4);
    const ya = Y(ZD - 0.1); out.push(line(X(1.3), ya, X(0.5), ya, GLASS, 1.4), `<path d="M${f(X(0.5) + 12)} ${f(ya - 6)}L${f(X(0.5))} ${f(ya)}L${f(X(0.5) + 12)} ${f(ya + 6)}" fill="none" stroke="${GLASS}" stroke-width="1.4"/>`);
  } else ln(HINGE, LINE, w, LINE, GLASS, 1.4, '4 4');
  for (const side of SLIDE ? [] : [-1]) { ln(HX, LINE, HX, LINE + side * DOOR, GLASS, side < 0 ? 3.4 : 1.4, side < 0 ? '' : '6 5');
    out.push(`<path d="M${f(X(FREE))} ${f(Y(LINE))}A${DOOR * S} ${DOOR * S} 0 0 ${BRICK ? 0 : 1} ${f(X(HX))} ${f(Y(LINE + side * DOOR))}" fill="none" stroke="${GLASS}" stroke-width="1.1" stroke-dasharray="6 5"/>`); }
  out.push(`<circle cx="${f(X(HX))}" cy="${f(Y(SLIDE ? ZD : LINE))}" r="5" fill="${GLASS}"/>`);
  out.push(`<path d="M${outline().map(([x, z]) => `${f(X(x))} ${f(Y(z))}`).join('L')}Z" ${solid}/>`);
  out.push(`<ellipse cx="${f(X(WC.c))}" cy="${f(Y(d - BOX.d - WC.d * 0.56))}" rx="${f(WC.w * 0.31 * S)}" ry="${f(WC.d * 0.3 * S)}" fill="none" stroke="${SOFT}" stroke-width="1.2"/>`);
  box(WALL[1], WALL[1] + 0.05, CTL - 0.08, CTL + 0.08, `fill="${INK}"`); for (const s of [-1, 1]) box(WALL[1], WALL[1] + 0.03, CTL + s * 0.16 - 0.025, CTL + s * 0.16 + 0.025, `fill="${INK}"`); box(0, 0.03, VENT - 0.07, VENT + 0.07, `fill="${INK}"`);
  out.push(label(X(1.33), Y(1.25), 'SHOWER', { size: 21 }), label(X(-t - 0.1), Y(0.62), 'SMALL TOILET ROOM', { rot: -90, fill: SOFT, size: 14 }));
  ln(0.06, 0.02, 0.76, 0.02, GLASS, 5); ln(1.15, 1.98, 1.55, 1.98, GLASS, 5);   // the mirrors at the sink and in the shower
  box(0, 0.10, 0.04, 0.39, `fill="none" stroke="${INK}" stroke-width="1.3"`); box(0.82, 0.905, LINE - 0.016, LINE, `fill="${INK}"`);   // toothbrush shelf, light buttons
  const y1 = Y(d + t) - 28, y2 = y1 - 34, x1 = X(-t) - 72, x2 = x1 - 36, x3 = X(w + t) + 104, y3 = Y(-t) + 28;
  out.push(dim(X(0), y1, X(WALL[0]), y1, '80'), dim(X(WALL[0]), y1, X(WALL[1]), y1, '12.5'), dim(X(WALL[1]), y1, X(w), y1, '87.5'), dim(X(0), y2, X(w), y2, '180'));
  out.push(dim(x2, Y(0), x2, Y(d), '200'), dim(x1, Y(0), x1, Y(SINK.z1), '40'), dim(x1, Y(SINK.z1), x1, Y(TOILET_FRONT), cm(TOILET_FRONT - SINK.z1)), dim(x1, Y(TOILET_FRONT), x1, Y(d - BOX.d), cm(WC.d)), dim(x1, Y(d - BOX.d), x1, Y(d), '20'));
  out.push(dim(x3, Y(0), x3, Y(OLD_DOOR[0] - FRAME), '11'), dim(x3, Y(OLD_DOOR[0]), x3, Y(OLD_DOOR[1]), '80'), dim(x3, Y(LINE), x3, Y(d), '95'));
  out.push(dim(X(0), y3, X(SINK.x1), y3, '80'), dim(X(SINK.x1), y3, X(w), y3, '100'), dim(X(0.74), Y(SINK.z1), X(0.74), Y(LINE), cm(LINE - SINK.z1)));
  out.push(label(X(w / 2), y3 + 34, 'WIDE HALLWAY', { fill: SOFT, size: 14 }), label(x3 + 34, Y(0.6), 'NARROW HALLWAY', { fill: SOFT, size: 14, rot: 90 }), label(X(w / 2), y2 - 24, 'BEDROOM', { fill: SOFT, size: 14 }));
  const T1 = [[-0.22, 1.6, 1], [-0.06, 1.87, 2], [0.68, 1.9, 3], [0.1, VENT - 0.1, 4], [0.1, 2.06, 5], [0.4, 0.22, 6], [0.8625, 1.90, 7], [1.05, CTL - 0.08, 8], [RAIN.x, RAIN.z, 9], [1.3, 1.96, 10], SLIDE ? [1.55, ZD, 11] : BRICK ? [w - 0.1, 0.36, 11] : [HINGE, 0.62, 11], [-0.035, 0.36, 12], [0.07, 0.65, 14], [w + 0.06, 0.58, 13], [1.02, 1.76, 15], [0.1, 1.5, 16], [0.8625, 0.97, 17], [0.05, 1.9, 18], [0.62, 0.075, 19], [1.5, 1.84, 20], [0.05, 0.27, 21]];
  for (const [x, z, n] of T1) out.push(tag(X(x), Y(z), n));
  return `<svg viewBox="0 0 ${f(x3 + 52)} ${f(Y(OLD_DOOR[0] - (OLD_DOOR[1] - OLD_DOOR[0])) + 16)}" role="img" aria-label="${tr('Floor plan, toilet and shower side by side')}">${out.join('')}</svg>`;
}

function elevation(D = DOORS.hinged) {
  const SLIDE = D === DOORS.slide, BRICK = D === DOORS.brick, HX = BRICK ? ROOM.w : HINGE; // looking at the bedroom wall from the wide hallway: shaft on the left, narrow hallway on the right
  const L = 82, T = 78, X = (x) => L + x * S, Y = (y) => T + (ROOM.h - y) * S, out = [DEFS.replace(/id="/g, 'id="e')], { w, h } = ROOM;
  const box = (x0, x1, y0, y1, a) => out.push(`<rect x="${f(X(x0))}" y="${f(Y(y1))}" width="${f((x1 - x0) * S)}" height="${f((y1 - y0) * S)}" ${a}/>`), stud = `fill="url(#estud)" stroke="${INK}" stroke-width="2"`, plain = `fill="#173f73" stroke="${INK}" stroke-width="1.8"`;
  for (const x of [-0.08, w]) box(x, x + 0.08, 0, h, `fill="url(#ebrick)" stroke="${INK}" stroke-width="1.6"`);
  out.push(line(X(-0.08), Y(0), X(w + 0.08), Y(0), INK, 3), line(X(-0.08), Y(h), X(w + 0.08), Y(h), INK, 3));
  box(RAIN.x - 0.2, RAIN.x + 0.2, 2.46, 2.5, `fill="${INK}"`); out.push(label(X(RAIN.x), Y(2.38), 'RAIN HEAD', { size: 14, fill: SOFT }));
  for (let x = HINGE + 0.04; x < w - 0.01; x += 0.04) out.push(line(X(x), Y(0.01), X(x), Y(1.99), GLASS, 0.45));
  box(HINGE, w, 0, 2, `fill="${GLASS}" fill-opacity=".1" stroke="${GLASS}" stroke-width="2"`); for (const y of SLIDE ? [] : [0.25, 1.75]) box(HX - 0.035, HX + 0.035, y - 0.045, y + 0.045, `fill="${INK}"`);
  out.push(line(X(BRICK ? 0.995 : 1.73), Y(0.83), X(BRICK ? 0.995 : 1.73), Y(1.28), INK, 6), label(X(1.33), Y(1.55), 'SHOWER DOOR', { size: 14 }));
  box(WALL[0], WALL[1], 0, h, stud); box(0, 0.8, 0, BOX.h, stud);
  box(WC.c - 0.125, WC.c + 0.125, 0.94, 1.1, plain);
  out.push(`<path d="M${f(X(WC.c - 0.18))} ${f(Y(0.44))}H${f(X(WC.c + 0.18))}Q${f(X(WC.c + 0.17))} ${f(Y(0.12))} ${f(X(WC.c))} ${f(Y(0.11))}Q${f(X(WC.c - 0.17))} ${f(Y(0.12))} ${f(X(WC.c - 0.18))} ${f(Y(0.44))}Z" ${plain}/>`, label(X(WC.c), Y(0.3), 'TOILET', { size: 14 }), label(X(WC.c), Y(1.28), 'SHELF', { size: 14, fill: SOFT }));
  if (SLIDE) { box(0, HINGE, 0, 2, `fill="none" stroke="${GLASS}" stroke-width="1.4" stroke-dasharray="6 5"`); box(0, w, 2, 2.04, `fill="${INK}"`); for (const x of [1.05, 1.65]) out.push(`<circle cx="${f(X(x))}" cy="${f(Y(2.02))}" r="9" fill="#173f73" stroke="${INK}" stroke-width="1.8"/>`); out.push(label(X(1.35), Y(2.13), 'RAIL', { size: 14 })); }
  box(0, 0.03, 2.21, 2.35, `fill="${INK}"`); out.push(label(X(0.2), Y(2.28), 'AIR VENT', { size: 14 }));
  const y1 = Y(h) - 26, xl = X(-0.08) - 28, xr = X(w + 0.08) + 28, y2 = Y(0) + 34;
  out.push(dim(X(0), y1, X(0.8), y1, '80'), dim(X(0.8), y1, X(HINGE), y1, '12.5'), dim(X(HINGE), y1, X(1.8), y1, '87.5'), dim(xl, Y(0), xl, Y(h), '250'), dim(xr, Y(0), xr, Y(2), '200'), dim(X(0) + 26, Y(0), X(0) + 26, Y(BOX.h), '120'));
  out.push(label(X(0), y2, 'SHAFT', { fill: SOFT, size: 14, at: 'start' }), label(X(w), y2, 'NARROW HALLWAY', { fill: SOFT, size: 14, at: 'end' }));
  return `<svg viewBox="0 0 ${f(xr + 40)} ${f(y2 + 22)}" role="img" aria-label="${tr('Bedroom wall')}">${out.join('')}</svg>`;
}

const sealSheets = ({ SEALS }) => {
  const K = 6.4, W = 420, TH = 300, shower = 'SHOWER', room = 'ROOM', path = (pts, X, Y, close) => `M${pts.map(([a, b]) => `${f(X(a))} ${f(Y(b))}`).join('L')}${close ? 'Z' : ''}`;
  const sheet = (n, draw) => {
    const out = [`<defs><pattern id="q${n}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V9" stroke="${INK}" stroke-width="2.2"/></pattern></defs>`];
    const at = draw(out), X = (a) => at[0] + a * K * at[2], Y = (b) => at[1] - b * K, thin = (list) => { for (const r of list) out.push(`<path d="${path(r.pts, X, Y)}" fill="none" stroke="${INK}" stroke-width="${f(r.t * K)}" stroke-linejoin="round" stroke-linecap="round"/>`); };
    const block = (pts, a) => out.push(`<path d="${path(pts, X, Y, true)}" ${a}/>`);
    return { out, X, Y, thin, block, rect: (a0, a1, b0, b1, a) => block([[a0, b0], [a1, b0], [a1, b1], [a0, b1]], a), end: (name) => `<svg viewBox="0 0 ${W} ${TH}" role="img" aria-label="${tr(name)}">${out.join('')}</svg>` };
  };
  const glass = `fill="${GLASS}" fill-opacity=".28" stroke="${GLASS}" stroke-width="2"`, metal = `fill="${DIM}" fill-opacity=".8" stroke="${DIM}" stroke-width="1"`, tiles = (n) => `fill="url(#q${n})" stroke="${INK}" stroke-width="2"`, magnet = `fill="#0b1626" stroke="${INK}" stroke-width="1.2"`;
  const sides = (s) => s.out.push(label(16, 26, shower, { size: 14, fill: SOFT, at: 'start' }), label(16, TH - 14, room, { size: 14, fill: SOFT, at: 'start' }));
  const w = SEALS.wall, a = sheet(1, () => [214, 178, 1]);
  a.rect(-32, 0, -5, 5, glass); a.rect(w.gap, 31, -18, 26, tiles(1)); a.block(w.metal, metal); a.thin([...w.door, ...w.fixed]); a.block(w.magnets.door, magnet); a.block(w.magnets.fixed, magnet);
  a.out.push(dim(a.X(0), a.Y(-13.5), a.X(w.gap), a.Y(-13.5), '23.5')); sides(a);
  const h = SEALS.hinge, b = sheet(2, () => [184, 150, 1]);
  b.rect(0, 34, -5, 5, glass); b.rect(-h.gap - 9, -h.gap, -18, 18, tiles(2)); b.thin(h.door); b.out.push(dim(b.X(-h.gap), b.Y(-13.5), b.X(0), b.Y(-13.5), '8')); b.out.push(label(W - 16, 26, shower, { size: 14, fill: SOFT, at: 'end' }), label(W - 16, TH - 14, room, { size: 14, fill: SOFT, at: 'end' }));
  const g = SEALS.floor, c = sheet(3, () => [190, 236, 1]);
  c.rect(-5, 5, g.gap, 35, glass); c.rect(-27, 34, -8, 0, tiles(3)); c.thin(g.door); c.block(g.strip, metal); c.out.push(dim(c.X(-13), c.Y(0), c.X(-13), c.Y(g.gap), '12.5'), dim(c.X(20), c.Y(0), c.X(20), c.Y(5), '5'));
  c.out.push(label(16, 26, room, { size: 14, fill: SOFT, at: 'start' }), label(W - 16, 26, shower, { size: 14, fill: SOFT, at: 'end' }));
  return [a.end('At the wall'), b.end('At the hinges'), c.end('At the floor')];
};

if (typeof document !== 'undefined') {
  tr.page(); const $ = (id) => document.getElementById(id); const q = new URLSearchParams(location.search); let now = DOORS[q.get('door')] ? q.get('door') : 'brick';
  $('opts').innerHTML = Object.entries(DOORS).map(([k, o]) => `<button data-k="${k}">${tr(o.name)}</button>`).join('');
  const show = () => { const o = DOORS[now]; $('plan').innerHTML = plan(o); $('wall').innerHTML = elevation(o); $('door').textContent = tr(o.about); $('key').innerHTML = KEY.map((k) => `<li>${tr(typeof k === 'function' ? k(o) : k)}</li>`).join(''); for (const b of $('opts').children) b.setAttribute('aria-pressed', b.dataset.k === now); $('seals').hidden = now !== 'brick'; };
  $('opts').onclick = (e) => { const k = e.target.dataset?.k; if (k) { now = k; q.set('door', k); history.replaceState(null, '', '?' + q); show(); } };
  show();
  import('./seals.js').then((m) => sealSheets(m).forEach((svg, i) => { $(`seal${i + 1}`).innerHTML = svg; }));
}
