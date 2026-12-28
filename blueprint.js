const ROOM = { w: 1.8, d: 2, h: 2.5, t: 0.12 }, LINE = 0.95, END = 1.8;
const SINK = { x0: 1.10, x1: 1.70, z0: 0, z1: 0.4, top: 0.88 }, WC = { x: 1.4, z: 1.8, w: 0.36, d: 0.553 }, DOOR = [0.42, 1.22], OLD_DOOR = [0.16, 0.96], FRAME = 0.05, BENCH = 0.38, LEDGE = 0.1;
const OPTIONS = {
  solid: { name: 'Solid walls, glass door (chosen)', parts: [['solid', 0.45], ['door', 0.8], ['solid', 0.55]], hinge: 'near', out: 'only', control: 'divider',
    about: 'Solid walls by the sink and by the toilet, up to the ceiling. The door hangs on the wall by the sink and opens outwards, next to the controls, so you can turn the water on without getting wet. It clears the sink and the toilet.' },
  halfmid: { name: 'Solid wall, middle door', parts: [['solid', 0.1], ['glass', 0.3], ['door', 0.8], ['solid', 0.6]], hinge: 'near', out: true, control: 'divider',
    about: 'Solid wall by the toilet, glass by the sink. The door hangs on the glass and opens next to the solid wall, both ways, so you can reach the controls without getting wet.' },
  centre: { name: 'Door in the middle', parts: [['solid', 0.1], ['glass', 0.3], ['door', 0.8], ['glass', 0.6]], hinge: 'far', out: true, control: 'left',
    about: 'All glass, so the room feels widest, but you see the toilet from the shower. The door hangs on glass and opens both ways.' },
  wall: { name: 'Door on the wall', parts: [['solid', 0.1], ['door', 0.8], ['glass', 0.9]], hinge: 'near', out: false, control: 'left',
    about: 'The sink stands in front of almost half the door, so only 50 cm is left to walk through. The door can only open inwards.' },
  half: { name: 'Solid wall, door on the wall', parts: [['solid', 0.1], ['door', 0.8], ['solid', 0.9]], hinge: 'near', out: false, control: 'divider',
    about: 'The toilet is fully hidden, but the sink leaves only 50 cm to walk through. The door can only open inwards.' },
};
const KEY = ['Shaft with the main drain, behind the left wall', 'Toilet drain, 11 cm wide, about 1.4 m long inside the build-out', 'Sink drain, 5 cm wide, about 2.7 m long, hidden in the ledge',
  'Tiled ledge, 10 deep and 110 high, for the shampoo', 'Shower drain in the floor, 120 long', 'Fold-down bench, 74 wide and 38 deep, drawn folded down', 'Shower controls, 110 above the floor',
  'Two rain heads, 40 × 40, 80 apart', 'Bathroom door, 80 wide, moved 26 so it stands between the sink and the toilet, folds 180° back into the hallway', 'Extractor, stays on the shaft wall, in front of the metal duct', 'Water comes in here from the bedroom', 'Power and cold water for the toilet, inside the build-out',
  'Part of the old door opening, 26 wide, to be bricked up',
  'LED mirror behind the sink, 70 wide and 140 high, its bottom edge 95 above the floor', 'Switch for the smart lights, four buttons, 100 above the floor', 'Two sockets under the toothbrush shelf, 100 above the floor',
  'Shaving mirror in the shower, 40 wide and 60 high, with a light on each side, its middle 165 above the floor',
  'AirPlay 2 speaker on the shelf above the toilet, on a USB-C port in the wall'];

const parts = (o) => { let z = 0; return o.parts.map(([kind, len]) => { const p = { kind, z0: z, z1: +(z + len).toFixed(3), len }; z = p.z1; return p; }); };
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

function plan(o) {
  const L = 128, T = 100, X = (x) => L + (x + ROOM.t) * S, Y = (z) => T + (ROOM.d + ROOM.t - z) * S, out = [DEFS];
  const box = (x0, x1, z0, z1, a) => out.push(`<rect x="${f(X(x0))}" y="${f(Y(z1))}" width="${f((x1 - x0) * S)}" height="${f((z1 - z0) * S)}" ${a}/>`);
  const ln = (x0, z0, x1, z1, ...a) => out.push(line(X(x0), Y(z0), X(x1), Y(z1), ...a)), { w, d, t } = ROOM, ps = parts(o), door = ps.find((p) => p.kind === 'door');
  const wall = `fill="url(#brick)" stroke="${INK}" stroke-width="2.6"`;
  box(-t, 0, 0, d, wall); box(-t, w + t, d, d + t, wall); box(-t, w + t, -t, 0, wall); box(w, w + t, 0, DOOR[0], wall); box(w, w + t, DOOR[1], d, wall); for (const z of [DOOR[0] - FRAME, DOOR[1]]) box(w - 0.015, w + t + 0.015, z, z + FRAME, `fill="${INK}"`);
  for (const z of [OLD_DOOR[0], DOOR[0]]) ln(w, z, w + t, z, INK, 2.2);   // the end of the old opening, filled with new brick
  { const [a, b] = DOOR, len = b - a, r = 0.24; box(w + t - 0.045, w + t, a, b, `fill="none" stroke="${SOFT}" stroke-width="1.3" stroke-dasharray="6 5"`); ln(w, a, w, b, SOFT, 1, '5 5');
    box(w + t, w + t + 0.045, a - len, a, `fill="#173f73" stroke="${INK}" stroke-width="1.8"`); out.push(`<circle cx="${f(X(w + t))}" cy="${f(Y(a))}" r="4.5" fill="${INK}"/>`);
    out.push(`<path d="M${f(X(w + t))} ${f(Y(a + r))}A${r * S} ${r * S} 0 0 1 ${f(X(w + t + 0.05))} ${f(Y(a - r))}" fill="none" stroke="${INK}" stroke-width="1.3" stroke-dasharray="6 5"/><path d="M${f(X(w + t + 0.05) + 11)} ${f(Y(a - r) - 9)}L${f(X(w + t + 0.05) + 1)} ${f(Y(a - r))}L${f(X(w + t + 0.05) + 13)} ${f(Y(a - r) + 4)}" fill="none" stroke="${INK}" stroke-width="1.5"/>`); }
  const stud = `fill="url(#stud)" stroke="${INK}" stroke-width="1.8"`;
  box(0, w, END, END + 0.025, stud); box(0, w, END, d, `fill="none" stroke="${INK}" stroke-width="1.8"`);
  for (const x of [1.12]) box(x, x + 0.56, END, END + 0.09, `fill="#173f73" stroke="${INK}" stroke-width="1.2" stroke-dasharray="4 3"`);
  box(-t - 0.2, -t, 1.3, d, `fill="none" stroke="${SOFT}" stroke-width="1.4" stroke-dasharray="6 5"`);
  out.push(`<path d="M${f(X(1.4))} ${f(Y(1.93))}H${f(X(-0.2))}" stroke="${SOFT}" stroke-width="8" fill="none" stroke-dasharray="14 6"/>`);
  out.push(`<path d="M${f(X(1.4))} ${f(Y(0.05))}H${f(X(0.05))}V${f(Y(1.45))}H${f(X(-0.2))}" stroke="${SOFT}" stroke-width="4" fill="none" stroke-dasharray="10 5"/>`);
  out.push(`<path d="M${f(X(0.9))} ${f(Y(LEDGE))}H${f(X(LEDGE))}V${f(Y(END))}" fill="none" stroke="${INK}" stroke-width="1.6"/>`);
  box(0.12, 0.18, 0.2, 1.4, `fill="none" stroke="${INK}" stroke-width="1.4"`); ln(0.15, 0.22, 0.15, 1.38, INK, 1, '3 3');
  box(0.13, 0.87, END - BENCH, END, `fill="#173f73" fill-opacity=".55" stroke="${INK}" stroke-width="1.4"`); for (let i = 1; i < 5; i++) ln(0.13, END - BENCH + i * BENCH / 5, 0.87, END - BENCH + i * BENCH / 5, SOFT, 0.9);
  for (const z of [0.5, 1.3]) { box(0.33, 0.73, z - 0.2, z + 0.2, `fill="none" stroke="${SOFT}" stroke-width="1.4" stroke-dasharray="7 5"`); ln(0.49, z, 0.57, z, SOFT, 1); ln(0.53, z - 0.04, 0.53, z + 0.04, SOFT, 1); }
  for (const p of ps) {
    if (p.kind === 'solid') box(LINE - 0.05, LINE + 0.05, p.z0, p.z1, `${stud.replace('1.8', '2.2')}`);
    if (p.kind === 'glass') box(LINE - 0.008, LINE + 0.008, p.z0, p.z1, `fill="${GLASS}" stroke="${GLASS}" stroke-width="1.4"`);
  }
  { const hz = o.hinge === 'far' ? door.z1 : door.z0, dir = o.hinge === 'far' ? -1 : 1, len = door.len; ln(LINE, door.z0, LINE, door.z1, GLASS, 1.4, '4 4');
    const arc = (side, main) => { const tip = [LINE + side * len, hz], from = [LINE, hz + dir * len], sweep = side * dir > 0 ? 1 : 0;
      ln(LINE, hz, ...tip, GLASS, main ? 3.4 : 1.4, main ? '' : '6 5'); out.push(`<path d="M${f(X(from[0]))} ${f(Y(from[1]))}A${len * S} ${len * S} 0 0 ${sweep} ${f(X(tip[0]))} ${f(Y(tip[1]))}" fill="none" stroke="${GLASS}" stroke-width="1.1" stroke-dasharray="6 5"/>`); };
    if (o.out === 'only') arc(1, true); else { arc(-1, true); if (o.out) arc(1, false); } out.push(`<circle cx="${f(X(LINE))}" cy="${f(Y(hz))}" r="5" fill="${GLASS}"/>`); }
  { const c = X(WC.x), y = Y(WC.z), hw = WC.w * S / 2, k = WC.d * S; out.push(`<path d="M${f(c - hw)} ${f(y)}V${f(y + k * 0.48)}A${f(hw)} ${f(k * 0.52)} 0 0 0 ${f(c + hw)} ${f(y + k * 0.48)}V${f(y)}Z" fill="#173f73" stroke="${INK}" stroke-width="1.8"/><ellipse cx="${f(c)}" cy="${f(y + k * 0.56)}" rx="${f(hw * 0.62)}" ry="${f(k * 0.3)}" fill="none" stroke="${SOFT}" stroke-width="1.2"/>`); }
  box(1.70, w, 0, 0.355, `fill="none" stroke="${SOFT}" stroke-width="1.2"`); for (const z of [0.11, 0.195]) box(w - 0.02, w, z - 0.035, z + 0.035, `fill="${INK}"`); box(w - 0.02, w, 1.28, 1.36, `fill="${INK}"`);   // toothbrush shelf, sockets, light switch
  box(SINK.x0, SINK.x1, SINK.z0, SINK.z1, `fill="#173f73" stroke="${INK}" stroke-width="1.8"`);
  ln(1.05, 0.02, 1.75, 0.02, GLASS, 5);   // the mirror behind it
  ln(0.25, 0.02, 0.65, 0.02, GLASS, 5);   // the shaving mirror in the shower
  out.push(`<rect x="${f(X(1.15))}" y="${f(Y(0.36))}" width="${f(0.5 * S)}" height="${f(0.24 * S)}" rx="12" fill="none" stroke="${INK}" stroke-width="1.3"/><circle cx="${f(X(1.4))}" cy="${f(Y(0.06))}" r="5" fill="none" stroke="${INK}" stroke-width="1.4"/>`);
  const solidByToilet = ps[ps.length - 1], ctl = o.control === 'divider' ? [0.9, (solidByToilet.z0 + Math.min(solidByToilet.z1, solidByToilet.z0 + 0.5)) / 2, -1] : [0, 0.9, 1];
  box(Math.min(ctl[0], ctl[0] + ctl[2] * 0.05), Math.max(ctl[0], ctl[0] + ctl[2] * 0.05), ctl[1] - 0.08, ctl[1] + 0.08, `fill="${INK}"`);
  out.push(label(X(0.53), Y(0.9), 'SHOWER', { size: 21 }), label(X(-t - 0.1), Y(0.62), 'SMALL TOILET ROOM', { rot: -90, fill: SOFT, size: 14 }), label(X(w / 2), Y(d + t / 2) , '', {}));
  const y1 = Y(d + t) - 28, y2 = y1 - 34; out.push(dim(X(0), y1, X(0.9), y1, '90'), dim(X(0.9), y1, X(1), y1, '10'), dim(X(1), y1, X(w), y1, '80'), dim(X(0), y2, X(w), y2, '180'));
  const x1 = X(-t) - 72, x2 = x1 - 36; for (const p of ps) out.push(dim(x1, Y(p.z0), x1, Y(p.z1), cm(p.len))); out.push(dim(x1, Y(END), x1, Y(d), '20'), dim(x2, Y(0), x2, Y(d), '200'));
  const x3 = X(w + t) + 104; out.push(dim(x3, Y(0), x3, Y(DOOR[0] - FRAME), '37'), dim(x3, Y(DOOR[0]), x3, Y(DOOR[1]), '80'), dim(x3, Y(DOOR[1] + FRAME), x3, Y(d), '73'));
  const y3 = Y(-t) + 28; out.push(dim(X(0), y3, X(SINK.x0), y3, '110'), dim(X(SINK.x0), y3, X(SINK.x1), y3, '60'), dim(X(SINK.x1), y3, X(w), y3, '10'));
  out.push(dim(X(WC.x), Y(SINK.z1), X(WC.x), Y(WC.z - WC.d), cm(WC.z - WC.d - SINK.z1)), dim(X(1.75), Y(SINK.z0), X(1.75), Y(SINK.z1), cm(SINK.z1 - SINK.z0)), dim(X(1.74), Y(WC.z - WC.d), X(1.74), Y(WC.z), cm(WC.d), 20), dim(X(1), Y(1.72) , X(1.4), Y(1.72), '40', -28), dim(X(1.4), Y(1.72), X(w), Y(1.72), '40', 8));
  out.push(label(X(w / 2), y3 + 34, 'WIDE HALLWAY', { fill: SOFT, size: 14 }), label(x3 + 34, Y(0.6), 'NARROW HALLWAY', { fill: SOFT, size: 14, rot: 90 }), label(X(w / 2), Y(d + t) - 92 + 6, 'BEDROOM', { fill: SOFT, size: 14 }));
  const T1 = [[-0.22, 1.72, 1], [0.95, 1.93, 2], [0.75, 0.05, 3], [0.05, 0.3, 4], [0.15, 0.72, 5], [0.22, 1.61, 6], [ctl[0] + ctl[2] * 0.12, ctl[1], 7], [0.53, 0.5, 8], [w + 0.06, 0.82, 9], [0.05, 1.63, 10], [0.05, 2.06, 11], [1.6, 1.93, 12], [w + 0.06, 0.27, 13], [1.4, -0.06, 14], [w + 0.06, 1.41, 15], [w + 0.06, 0.08, 16], [0.45, -0.06, 17], [1.75, 1.93, 18]];
  for (const [x, z, n] of T1) out.push(tag(X(x), Y(z), n));
  const W = x3 + 52, H = Y(DOOR[0] - (DOOR[1] - DOOR[0])) + 16; return `<svg viewBox="0 0 ${f(W)} ${f(H)}" role="img" aria-label="${tr('Floor plan')}, ${tr(o.name)}">${out.join('')}</svg>`;
}

function elevation(o) { // looking at the dividing wall with the hallway on the left and the back wall on the right
  const L = 82, T = 78, X = (z) => L + z * S, Y = (y) => T + (ROOM.h - y) * S, out = [DEFS.replace(/id="/g, 'id="e'), ''], ps = parts(o);
  const box = (z0, z1, y0, y1, a) => out.push(`<rect x="${f(X(z0))}" y="${f(Y(y1))}" width="${f((z1 - z0) * S)}" height="${f((y1 - y0) * S)}" ${a}/>`);
  box(-0.08, 0, 0, ROOM.h, `fill="url(#ebrick)" stroke="${INK}" stroke-width="1.6"`); box(ROOM.d, ROOM.d + 0.08, 0, ROOM.h, `fill="url(#ebrick)" stroke="${INK}" stroke-width="1.6"`);
  box(END, ROOM.d, 0, ROOM.h, `fill="none" stroke="${INK}" stroke-width="1.8"`); out.push(label(X(1.9), Y(1.7), 'BUILD-OUT', { rot: -90, fill: SOFT, size: 14 }));
  out.push(line(X(-0.08), Y(0), X(ROOM.d + 0.08), Y(0), INK, 3), line(X(-0.08), Y(ROOM.h), X(ROOM.d + 0.08), Y(ROOM.h), INK, 3));
  const flutes = (z0, z1) => { for (let z = z0 + 0.04; z < z1 - 0.01; z += 0.04) out.push(line(X(z), Y(0.01), X(z), Y(1.99), GLASS, 0.45)); };
  for (const p of ps) {
    if (p.kind === 'solid') { box(p.z0, p.z1, 0, ROOM.h, `fill="url(#estud)" stroke="${INK}" stroke-width="2"`); continue; }
    const g = p.kind === 'door' ? 0.006 : 0; flutes(p.z0, p.z1); box(p.z0 + g, p.z1 - g, g, 2, `fill="${GLASS}" fill-opacity=".1" stroke="${GLASS}" stroke-width="2"`);
    if (p.kind === 'glass') out.push(line(X((p.z0 + p.z1) / 2), Y(2), X((p.z0 + p.z1) / 2), Y(ROOM.h), INK, 3));
    else { const hinge = o.hinge === 'far' ? p.z1 : p.z0, grip = o.hinge === 'far' ? p.z0 + 0.07 : p.z1 - 0.07;
      for (const y of [0.25, 1.75]) box(hinge - 0.035, hinge + 0.035, y - 0.045, y + 0.045, `fill="${INK}"`);
      out.push(line(X(grip), Y(0.83), X(grip), Y(1.28), INK, 6)); if (o.header) box(p.z0, p.z1, 2, ROOM.h, `fill="url(#estud)" stroke="${INK}" stroke-width="2"`); }
  }
  const front = `fill="#173f73" fill-opacity=".82" stroke="${INK}" stroke-width="1.6"`; box(0, SINK.z1, 0.14, 0.76, front); box(0.02, SINK.z1 - 0.02, 0.76, SINK.top, front); out.push(label(X(0.2), Y(0.45), 'SINK', { size: 14 }));
  out.push(`<path d="M${f(X(1.8))} ${f(Y(0.44))}H${f(X(WC.z - WC.d))}Q${f(X(WC.z - WC.d + 0.01))} ${f(Y(0.2))} ${f(X(WC.z - WC.d + 0.22))} ${f(Y(0.11))}H${f(X(1.8))}Z" ${front}/>`, label(X(1.62), Y(0.29), 'TOILET', { size: 14 }));
  const y1 = Y(ROOM.h) - 26; for (const p of ps) out.push(dim(X(p.z0), y1, X(p.z1), y1, cm(p.len))); out.push(dim(X(END), y1, X(ROOM.d), y1, '20'));
  const xl = X(-0.08) - 28; out.push(dim(xl, Y(0), xl, Y(ROOM.h), '250')); const xr = X(ROOM.d + 0.08) + 28; out.push(dim(xr, Y(0), xr, Y(2), '200'), dim(xr, Y(2), xr, Y(ROOM.h), '50'));
  const door = ps.find((p) => p.kind === 'door'), a = Math.max(door.z0, SINK.z1), b = Math.min(door.z1, WC.z - WC.d), y2 = Y(0) + 34; out.push(dim(X(a), y2, X(b), y2, cm(b - a)), label(X((a + b) / 2), y2 + 28, 'CLEAR WAY IN', { fill: DIM, size: 14 }));
  out.push(label(X(0.02), y2 + 28, 'HALLWAY', { fill: SOFT, size: 14, at: 'start' }), label(X(ROOM.d), y2 + 28, 'BACK WALL', { fill: SOFT, size: 14, at: 'end' }));
  return `<svg viewBox="0 0 ${f(xr + 40)} ${f(y2 + 46)}" role="img" aria-label="${tr('Dividing wall')}, ${tr(o.name)}">${out.join('')}</svg>`;
}

if (typeof document !== 'undefined') {
  tr.page(); const $ = (id) => document.getElementById(id); let now = new URLSearchParams(location.search).get('wall'); if (!OPTIONS[now]) now = 'solid';
  $('key').innerHTML = KEY.map((k) => `<li>${tr(k)}</li>`).join('');
  $('opts').innerHTML = Object.entries(OPTIONS).map(([k, o]) => `<button data-k="${k}">${tr(o.name)}</button>`).join('');
  const show = () => { const o = OPTIONS[now]; $('plan').innerHTML = plan(o); $('wall').innerHTML = elevation(o); $('about').textContent = tr(o.about); for (const b of $('opts').children) b.setAttribute('aria-pressed', b.dataset.k === now); };
  $('opts').onclick = (e) => { const k = e.target.dataset?.k; if (k) { now = k; history.replaceState(null, '', `?wall=${k}&lang=${tr.lang}`); show(); } };
  show();
}
