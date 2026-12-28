
export const ROOM = { w: 1.8, d: 2.0, h: 2.5, t: 0.12 };

export const STYLES = {
  warm: {
    label: 'Warm marble & brushed brass',
    showerWall: { base: '#ece7e0', vary: 0.025, grout: '#d9d3c9', tileW: 0.6, tileH: 1.2, groutW: 0.0025, veins: { color: '#8f8a83', n: 9, alpha: 0.32 } },
    dryWall: { base: '#ebe5dc', plain: true, vary: 0.0 },
    floor: { base: '#b9ae9f', vary: 0.04, grout: '#a3998b', tileW: 0.6, tileH: 1.2, groutW: 0.003, speck: 0.05 },
    metal: '#c4a26c', metalRough: 0.32,
    wood: '#5d3c27', bench: '#9a6638', stone: '#e6e0d7',
    ceiling: '#f2eee8', basin: '#f5f3ef', light: 0xffd2a1, bg: '#e8e4de',
  },
  dark: {
    label: 'Charcoal stone, steam & brass',
    showerWall: { base: '#3a3936', vary: 0.03, grout: '#2c2b29', tileW: 0.6, tileH: 1.2, groutW: 0.0025, veins: { color: '#8a857c', n: 6, alpha: 0.22 } },
    dryWall: { base: '#6f6961', plain: true, vary: 0.0 },
    floor: { base: '#3d3b38', vary: 0.03, grout: '#2a2927', tileW: 0.6, tileH: 1.2, groutW: 0.003, speck: 0.06 },
    metal: '#c09a5e', metalRough: 0.3,
    wood: '#7a5c41', bench: '#3f3d3a', stone: '#43413d',
    ceiling: '#d9d4cc', basin: '#efece6', light: 0xffc98e, bg: '#dedad3',
  },
  sage: {
    label: 'White walls, sage vertical tile & oak', short: 'Current',
    showerWall: { base: '#efebe4', vary: 0.012, grout: '#e2ddd4', tileW: 0.6, tileH: 1.2, groutW: 0.002, speck: 0.012, rough: 0.45 },
    dryWall: { base: '#efebe4', vary: 0.012, grout: '#e2ddd4', tileW: 0.6, tileH: 1.2, groutW: 0.002, speck: 0.012, rough: 0.45 },
    feature: { base: '#6e7d62', vary: 0.09, grout: '#d6d6cc', tileW: 0.075, tileH: 0.3, groutW: 0.0025 },
    floor: { base: '#d3c3aa', vary: 0.035, grout: '#c2b195', tileW: 0.6, tileH: 1.2, groutW: 0.003, speck: 0.05, veins: { color: '#b4a184', n: 4, alpha: 0.22 }, rough: 0.7 },
    metal: '#8f8c87', metalRough: 0.3,
    wood: '#b8895a', bench: '#b8895a', stone: '#ece7de',
    ceiling: '#f5f3ef', basin: '#f7f5f1', light: 0xffd9b0, bg: '#e8e6e0',
    oak: true,
  },
  spa: {
    label: 'Warm spa: limestone shell, glossy sage zellige & oak', short: 'Warm spa',
    showerWall: { base: '#7f8f6d', vary: 0.13, grout: '#738062', tileW: 0.075, tileH: 0.3, groutW: 0.002, zellige: true, rough: 0.1 },
    dryWall: { base: '#e6dfd3', plain: true, rough: 0.85 },
    feature: { base: '#7f8f6d', vary: 0.13, grout: '#738062', tileW: 0.075, tileH: 0.3, groutW: 0.002, zellige: true, rough: 0.1 },
    showerFloor: { base: '#c9bda8', vary: 0.06, grout: '#b3a791', tileW: 0.05, tileH: 0.05, groutW: 0.002, speck: 0.03, rough: 0.75 },
    floor: { base: '#d9cfbf', vary: 0.025, grout: '#cfc4b2', tileW: 0.6, tileH: 1.2, groutW: 0.0015, speck: 0.05, veins: { color: '#c3b6a1', n: 3, alpha: 0.18 }, rough: 0.7 },
    metal: '#8f8c87', metalRough: 0.3,
    wood: '#b8895a', bench: '#b07f50', stone: '#e8e0d3',
    ceiling: '#ebe5da', basin: '#f7f4ee', light: 0xffd9b0, bg: '#e8e5df',
    oak: true,
  },
  luxe: {
    label: 'Deep green luxe: limestone shell, forest-green gloss zellige & oak', short: 'Deep green luxe',
    showerWall: { base: '#e4dccf', vary: 0.014, grout: '#dbd2c4', tileW: 0.6, tileH: 1.2, groutW: 0.0015, speck: 0.03, rough: 0.5 },
    dryWall: { base: '#e4dccf', vary: 0.014, grout: '#dbd2c4', tileW: 0.6, tileH: 1.2, groutW: 0.0015, speck: 0.03, rough: 0.55 },
    feature: { base: '#3f4f3a', vary: 0.1, grout: '#36432f', tileW: 0.075, tileH: 0.3, groutW: 0.002, zellige: true, bloom: 0.35, rough: 0.1 },
    floor: { base: '#d9cfbf', vary: 0.025, grout: '#cfc4b2', tileW: 0.6, tileH: 1.2, groutW: 0.0015, speck: 0.05, veins: { color: '#c3b6a1', n: 3, alpha: 0.18 }, rough: 0.7 },
    metal: '#8f8c87', metalRough: 0.3,
    wood: '#b8895a', bench: '#b07f50', stone: '#e8e0d3',
    ceiling: '#ebe5da', basin: '#f7f4ee', light: 0xffd3a4, bg: '#e8e5df',
    oak: true,
  },
  industrial: {
    label: 'Industrial Crittall: steel-grid screen, bottle-green subway shower, checkerboard floor, exposed shower', short: 'Industrial Crittall',
    showerWall: { base: '#1f3a33', vary: 0.06, grout: '#c9c6bf', tileW: 0.15, tileH: 0.075, groutW: 0.003, bond: true, bevel: true, tilt: 0.12, rough: 0.1 },
    dryWall: { base: '#efece6', plain: true, rough: 0.85 },
    feature: { base: '#1f3a33', vary: 0.06, grout: '#c9c6bf', tileW: 0.15, tileH: 0.075, groutW: 0.003, bond: true, bevel: true, tilt: 0.12, rough: 0.1 },
    showerFloor: { base: '#262626', vary: 0.05, grout: '#4a4a48', tileW: 0.05, tileH: 0.05, groutW: 0.002, rough: 0.6 },
    floor: { pattern: 'checker', base: '#ebe8e2', alt: '#1e1e1e', vary: 0.03, grout: '#8d8982', tileW: 0.2, tileH: 0.2, groutW: 0.003, rough: 0.35 },
    fit: { color: '#1c1c1c', metal: 0.5, rough: 0.5 },
    metal: '#1c1c1c', metalRough: 0.5,
    wood: '#6b4a32', bench: '#8a5a35', stone: '#ebe8e3',
    ceiling: '#f4f2ee', basin: '#f7f6f3', light: 0xffcf98, bg: '#e6e4e0',
    oak: true,
    kit: { screen: 'crittall', clearGlass: true, vanity: 'console', mirror: 'round', heads: 'exposed', controls: 'cross', lamps: 'sconces' },
  },
  curves: {
    label: 'Soft curves: clay finger-tile shower, microcement, arches, rounded half-wall, slatted ceiling', short: 'Soft curves',
    showerWall: { base: '#c48f74', vary: 0.08, grout: '#b4806a', tileW: 0.025, tileH: 0.115, groutW: 0.0015, bevel: true, tilt: 0.06, rough: 0.22 },
    dryWall: { base: '#ddcbb3', plain: true, rough: 0.7 },
    feature: { base: '#c48f74', vary: 0.08, grout: '#b4806a', tileW: 0.025, tileH: 0.115, groutW: 0.0015, bevel: true, tilt: 0.06, rough: 0.22 },
    showerFloor: { base: '#b98468', vary: 0.07, grout: '#a8775d', tileW: 0.05, tileH: 0.05, groutW: 0.002, rough: 0.7 },
    floor: { base: '#d1bda2', plain: true, rough: 0.7 },
    fit: { color: '#b38f5c', rough: 0.45 },
    metal: '#b38f5c', metalRough: 0.45,
    wood: '#c9a578', bench: '#c9a578', stone: '#e2d2bb', slab: '#dccab1',
    ceiling: '#e6d9c7', basin: '#f4efe7', light: 0xffd4a6, bg: '#e9e3da',
    oak: true,
    kit: { screen: 'halfwall', vanity: 'block', mirror: 'arch', niche: 'arch', heads: 'roundFlush', slats: true, lamps: 'pendant' },
  },
  paris: {
    label: 'Parisian classic: panelling, marble, herringbone, pedestal basin, gilt mirror', short: 'Parisian classic',
    showerWall: { base: '#f1eee9', vary: 0.01, grout: '#e6e1da', tileW: 1.2, tileH: 2.5, groutW: 0.001, veins: { color: '#a99f90', n: 6, alpha: 0.3 }, rough: 0.2 },
    dryWall: { base: '#e3ded4', plain: true, rough: 0.75 },
    feature: { base: '#f3f0eb', vary: 0.0, grout: '#e6e1da', tileW: 0.9, tileH: 2.5, groutW: 0.001, veins: { color: '#8f8270', n: 16, alpha: 0.5 }, rough: 0.15 },
    floor: { pattern: 'herringbone', base: '#e7e2d9', vary: 0.09, grout: '#8f877b', tileW: 0.3, tileH: 0.075, groutW: 0.002, veins: { color: '#a9a094', n: 6, alpha: 0.25 }, rough: 0.3 },
    fit: { color: '#d2cdc4', rough: 0.12 },
    metal: '#d2cdc4', metalRough: 0.12,
    wood: '#6b4a32', bench: '#7a5537', stone: '#f1eee9',
    ceiling: '#f5f3ef', basin: '#f8f7f4', light: 0xffd9ad, bg: '#e9e6e1',
    oak: true,
    kit: { screen: 'framed', vanity: 'pedestal', mirror: 'gilt', heads: 'exposed', controls: 'cross', lamps: 'walllamps', panel: { h: 0.98, color: '#9fa9a6' } },
  },
  bold: {
    label: 'Colour-drenched: oxblood everything, encaustic floor, scalloped mirror, drum basin', short: 'Colour-drenched',
    showerWall: { base: '#6e2b29', vary: 0.06, grout: '#5a2321', tileW: 0.1, tileH: 0.1, groutW: 0.002, zellige: true, bloom: 0.3, rough: 0.12 },
    dryWall: { base: '#6e2b29', plain: true, rough: 0.6 },
    wcWall: { base: '#6e2b29', vary: 0.06, grout: '#5a2321', tileW: 0.1, tileH: 0.1, groutW: 0.002, zellige: true, bloom: 0.3, rough: 0.12 },
    feature: { base: '#6e2b29', vary: 0.06, grout: '#5a2321', tileW: 0.1, tileH: 0.1, groutW: 0.002, zellige: true, bloom: 0.3, rough: 0.12 },
    showerFloor: { base: '#6a2927', vary: 0.07, grout: '#4f1e1c', tileW: 0.1, tileH: 0.1, groutW: 0.002, zellige: true, bloom: 0.3, rough: 0.25 },
    floor: { pattern: 'encaustic', base: '#e9dcc4', motif: ['#6e2b29', '#c48a3a', '#2f4f4a'], vary: 0.03, grout: '#cbbca3', tileW: 0.2, tileH: 0.2, groutW: 0.003, rough: 0.6 },
    fit: { color: '#cfa64e', rough: 0.3 },
    metal: '#cfa64e', metalRough: 0.3,
    wood: '#a87a4f', bench: '#a87a4f', stone: '#5c2321', slab: '#5c2321', sink: '#c98b3a', frame: '#c98b3a',
    ceiling: '#6e2b29', basin: '#f4eee6', light: 0xffcc94, bg: '#e8e2da',
    oak: true,
    kit: { screen: 'clear', vanity: 'drum', mirror: 'scallop', lamps: 'globe' },
  },
  mcm: {
    label: 'Mid-century modern: glass-block walls by the door, glossy teal square tile, terrazzo floor right through, walnut & brass', short: 'Mid-century',
    showerWall: { base: '#3f7f78', vary: 0.07, grout: '#e8e2d4', tileW: 0.1, tileH: 0.1, groutW: 0.003, bevel: true, tilt: 0.03, rough: 0.12 },
    feature: { base: '#3f7f78', vary: 0.07, grout: '#e8e2d4', tileW: 0.1, tileH: 0.1, groutW: 0.003, bevel: true, tilt: 0.03, rough: 0.12 },
    dryWall: { base: '#efe6d4', plain: true, rough: 0.85 },
    floor: { base: '#ebe3d3', vary: 0.02, grout: '#d6ccba', tileW: 0.6, tileH: 0.6, groutW: 0.0015, chips: ['#c9b79a', '#8f7f6a', '#3f7f78', '#d9a441', '#f6f1e8'], rough: 0.45 },
    fit: { color: '#b48a4a', rough: 0.3 },
    metal: '#b48a4a', metalRough: 0.3,
    wood: '#5e3b26', bench: '#a0683c', stone: '#efe9de',
    ceiling: '#f2ede4', basin: '#f6f3ee', light: 0xffcf96, bg: '#e8e2d8',
    oak: true,
    kit: { screen: 'glassblock', mirror: 'round', heads: 'roundFlush', slats: true, lamps: 'sconces' },
  },
  terrazzo: {
    label: 'Terrazzo: big-chip terrazzo slabs in the shower and right through the floor, fluted glass with a brass rail, hanging rain heads, rounded oak vanity, pill LED mirror', short: 'Terrazzo',
    showerWall: { base: '#efe5d6', vary: 0.012, grout: '#e2d7c6', tileW: 0.6, tileH: 1.2, groutW: 0.0012,
      chips: ['#d9c9b0', '#b9a58a', '#8d7a66', '#c9a06a'], chipDensity: 650, bigChips: { colors: ['#5d86a8', '#7aa0bd', '#d0954a', '#c47a3d', '#8a6a52', '#3f6178'], n: 110, r: [0.01, 0.035] }, rough: 0.35 },
    wcWall: { base: '#f2ede5', vary: 0.012, grout: '#e2d7c6', tileW: 0.6, tileH: 1.2, groutW: 0.0012, rough: 0.35 },
    dryWall: { base: '#f2ede5', plain: true, rough: 0.85 },
    floor: { base: '#efe5d6', vary: 0.012, grout: '#e2d7c6', tileW: 0.6, tileH: 0.6, groutW: 0.0012,
      chips: ['#d9c9b0', '#b9a58a', '#8d7a66', '#c9a06a'], chipDensity: 650, bigChips: { colors: ['#5d86a8', '#7aa0bd', '#d0954a', '#c47a3d', '#8a6a52', '#3f6178'], n: 110, r: [0.01, 0.035] }, rough: 0.45 },
    fit: { color: '#c09a5b', rough: 0.3 },
    metal: '#c09a5b', metalRough: 0.3,
    wood: '#b07f4f', bench: '#b07f4f', stone: '#f4f0ea', sink: '#f6f4f0',
    ceiling: '#f4f0ea', basin: '#f6f4f0', light: 0xffcf96, bg: '#ebe5dc',
    oak: true,
    kit: { screen: 'clear', screenBar: 1.15, heads: 'drop', vanity: 'rounded', mirror: 'pill' },
  },
  green: {
    label: 'Green and oak: glossy green upright tiles on every shower wall and behind the toilet, cream plaster, oak shelves with light, aged brass', short: 'Green and oak', swatch: '#5c6b57',
    showerWall: { base: '#5c6b57', vary: 0.1, grout: '#c9cbbd', tileW: 0.075, tileH: 0.3, groutW: 0.0025, zellige: true, rough: 0.12 },   // the same tile on every wall of the shower (owner, 28 December 2026)
    wcWall: { base: '#efe8dd', plain: true, rough: 0.85 },
    dryWall: { base: '#efe8dd', plain: true, rough: 0.85 },
    feature: { base: '#5c6b57', vary: 0.1, grout: '#c9cbbd', tileW: 0.075, tileH: 0.3, groutW: 0.0025, zellige: true, rough: 0.12 },
    floor: { base: '#d8c9b1', vary: 0.03, grout: '#c8b89e', tileW: 0.6, tileH: 0.6, groutW: 0.002, speck: 0.05, veins: { color: '#c0ae91', n: 4, alpha: 0.2 }, rough: 0.6 },
    fit: { color: '#a08657', rough: 0.36 },
    metal: '#a08657', metalRough: 0.36,
    wood: '#b9854f', bench: '#b9854f', stone: '#f0e9dd', sink: '#f6f4f0',
    ceiling: '#f5f1ea', basin: '#f6f4f0', light: 0xffd2a0, bg: '#e9e5dc',
    oak: true,
    kit: { heads: 'roundFlush' },
  },
  trav: {
    label: 'Travertine, oak & matte black',
    showerWall: { base: '#d8c6aa', vary: 0.035, grout: '#c9b799', tileW: 0.6, tileH: 0.3, groutW: 0.002, bands: true },
    dryWall: { base: '#e6dccd', plain: true, vary: 0.0 },
    floor: { base: '#c9b597', vary: 0.04, grout: '#b5a283', tileW: 0.6, tileH: 0.6, groutW: 0.003, bands: true },
    metal: '#1d1d1d', metalRough: 0.55,
    wood: '#b28c5f', bench: '#a77c4d', stone: '#d6c4a7',
    ceiling: '#f2ede4', basin: '#f5f2ec', light: 0xffd7ab, bg: '#e9e4dc',
  },
};

export const LAYOUTS = [
  {
    id: 'A',
    name: 'The Twin-Rain Walk-In',
    tagline: 'Full-width shower behind a fluted-glass screen with a hinged door. Twin ceiling rain heads and a teak bench.',
    doorNote: 'Door in the wall along the wide part of the hallway',
    style: 'spa',
    palettes: ['spa', 'industrial', 'curves', 'bold', 'mcm', 'terrazzo'],   // switchable in the 3D viewer
    sage: { featureWall: 'back' },
    door: { x0: 0.70, x1: 1.40, hinge: 'x0' },   // centred on the free floor between the WC pan (ends at x 0.74) and the vanity (starts at x 1.38)
    shower: { x0: 0.20, x1: 1.70, z0: 0.8, z1: 2 },
    buildout: { wall: 'left', a0: 0.0, a1: 2.0, d: 0.20 },
    falseWall: { wall: 'right', a0: 0.76, a1: 2.0, d: 0.10 },
    ledge: { wall: 'back', a0: 0.20, a1: 1.70, d: 0.10, h: 0.30 },
    extractor: { wall: 'left', at: 1.82, y: 2.32, face: 0.20 },
    screenFinish: 'copper',
    glass: [
      { x0: 0.20, z0: 0.8, x1: 0.55, z1: 0.8, y1: 2.0, kind: 'fixed', rodAt: 0.38, fluted: true },   // 35
      { x0: 0.55, z0: 0.8, x1: 1.35, z1: 0.8, y1: 2.0, kind: 'door', hinge: 'x1', swing: 'in', open: 45, stop: 90, fluted: true }, // 80
      { x0: 1.35, z0: 0.8, x1: 1.70, z1: 0.8, y1: 2.0, kind: 'fixed', rodAt: 1.52, fluted: true },   // 35
    ],
    screen: 'centre',
    screens: {
      centre: { short: 'Door in the middle', label: '35 fixed + 80 door + 35 fixed. The door hangs on glass-to-glass hinges and swings into the shower' },
      solid: {
        short: 'Solid walls, glass door', label: '35 solid + 80 fluted glass door + 35 solid, with a header above: the shower is a tiled room you step into',
        set: {
          wcShelfEnd: 0.75,
          glass: [
            { x0: 0.20, z0: 0.8, x1: 0.55, z1: 0.8, kind: 'wall', t: 0.10 },
            { x0: 0.55, z0: 0.8, x1: 1.35, z1: 0.8, kind: 'wall', t: 0.10, y0: 2.0 },   // header over the door
            { x0: 1.35, z0: 0.8, x1: 1.70, z1: 0.8, kind: 'wall', t: 0.10 },
            { x0: 0.55, z0: 0.8, x1: 1.35, z1: 0.8, y1: 2.0, kind: 'door', hinge: 'x1', swing: 'in', open: 45, stop: 90, wallHinge: true },
          ],
          stats: { showerW: 1.50, showerD: 1.15, entry: '80 cm fluted glass door between two solid tiled walls' },
          dims: [
            { a: [0, 0.80], b: [0, 2.0], side: 'left', label: '1.20' },
            { a: [0, 0.0], b: [0, 0.80], side: 'left', label: '0.80' },
            { a: [0.20, 0.8], b: [0.55, 0.8], side: 'in', dy: -0.12, label: '0.35' },
            { a: [0.55, 0.8], b: [1.35, 0.8], side: 'in', dy: -0.12, label: '0.80 door' },
            { a: [1.35, 0.8], b: [1.70, 0.8], side: 'in', dy: -0.12, label: '0.35' },
          ],
        },
      },
      wall: {
        short: 'Door on the wall', label: '70 fixed + 80 door hinged on the right wall, swinging into the shower',
        set: {
          glass: [
            { x0: 0.20, z0: 0.8, x1: 0.90, z1: 0.8, y1: 2.0, kind: 'fixed', rodAt: 0.55, fluted: true },   // 70, on the WC side
            { x0: 0.90, z0: 0.8, x1: 1.70, z1: 0.8, y1: 2.0, kind: 'door', hinge: 'x1', swing: 'in', open: 45, stop: 80, wallHinge: true, fluted: true },
          ],
          stats: { showerW: 1.50, showerD: 1.2, entry: '80 cm fluted-glass door hinged on the right wall, swings into the shower' },
          dims: [
            { a: [0, 0.80], b: [0, 2.0], side: 'left', label: '1.20' },
            { a: [0, 0.0], b: [0, 0.80], side: 'left', label: '0.80' },
            { a: [0.20, 0.8], b: [0.90, 0.8], side: 'in', dy: -0.12, label: '0.70 fixed' },
            { a: [0.90, 0.8], b: [1.70, 0.8], side: 'in', dy: -0.12, label: '0.80 door' },
          ],
        },
      },
      half: {
        short: 'Solid wall, door on the wall', label: '70 solid wall between the toilet and the shower + 80 glass door hinged on the right wall, swinging into the shower',
        set: {
          shower: { x0: 0.20, x1: 1.70, z0: 0.85, z1: 2 },
          wcShelfEnd: 0.80,
          glass: [
            { x0: 0.20, z0: 0.85, x1: 0.90, z1: 0.85, kind: 'wall', t: 0.10, solid: true },   // solid in every style, glass-block styles too
            { x0: 0.90, z0: 0.85, x1: 1.70, z1: 0.85, y1: 2.0, kind: 'door', hinge: 'x1', swing: 'in', open: 45, stop: 80, wallHinge: true, fluted: true },
          ],
          bench: { x0: 0.20, x1: 0.55, z0: 0.92, z1: 1.87, h: 0.45, kind: 'teak', fold: { wall: 'left' } },
          stats: { showerW: 1.50, showerD: 1.10, entry: '80 cm fluted-glass door next to a 70 cm solid wall, swings into the shower' },
          dims: [
            { a: [0, 0.90], b: [0, 2.0], side: 'left', label: '1.10' },
            { a: [0, 0.0], b: [0, 0.80], side: 'left', label: '0.80' },
            { a: [0.20, 0.85], b: [0.90, 0.85], side: 'in', dy: -0.12, label: '0.70 wall' },
            { a: [0.90, 0.85], b: [1.70, 0.85], side: 'in', dy: -0.12, label: '0.80 door' },
          ],
        },
      },
      halfmid: {
        short: 'Solid wall, middle door', label: '40 solid wall by the toilet + 80 glass door in the middle + 30 fixed glass by the sink. The door hangs on the solid wall and swings into the shower',
        set: {
          shower: { x0: 0.20, x1: 1.70, z0: 0.85, z1: 2 },
          wcShelfEnd: 0.80,
          glass: [
            { x0: 0.20, z0: 0.85, x1: 0.60, z1: 0.85, kind: 'wall', t: 0.10, solid: true },
            { x0: 0.60, z0: 0.85, x1: 1.40, z1: 0.85, y1: 2.0, kind: 'door', hinge: 'x0', swing: 'in', open: 45, stop: 90, wallHinge: true, fluted: true },
            { x0: 1.40, z0: 0.85, x1: 1.70, z1: 0.85, y1: 2.0, kind: 'fixed', rodAt: 1.55, fluted: true },
          ],
          bench: { x0: 0.20, x1: 0.55, z0: 0.92, z1: 1.87, h: 0.45, kind: 'teak', fold: { wall: 'left' } },
          stats: { showerW: 1.50, showerD: 1.10, entry: '80 cm fluted-glass door between a 40 cm solid wall and a 30 cm glass panel, swings into the shower' },
          dims: [
            { a: [0, 0.90], b: [0, 2.0], side: 'left', label: '1.10' },
            { a: [0, 0.0], b: [0, 0.80], side: 'left', label: '0.80' },
            { a: [0.20, 0.85], b: [0.60, 0.85], side: 'in', dy: -0.12, label: '0.40 wall' },
            { a: [0.60, 0.85], b: [1.40, 0.85], side: 'in', dy: -0.12, label: '0.80 door' },
            { a: [1.40, 0.85], b: [1.70, 0.85], side: 'in', dy: -0.12, label: '0.30' },
          ],
        },
      },
    },
    toilet: { wall: 'left', at: 0.40, ledge: [0.0, 0.8] },
    paper: { wall: 'front', at: 0.47, y: 0.70 },           // roll holder on the door wall, next to the WC
    vanity: { wall: 'right', at: 0.40, w: 0.60, d: 0.42, clear: 0.14, basin: 'deck', sockets: { off: 0.27, y: 1.08 }, brushes: { y: 1.17, w: 0.60, d: 0.10 }, mirror: { w: 0.68, y0: 1.26, y1: 2.46 } },
    sconceAt: 0.33,
    showerMirror: { wall: 'right', at: 1.40, y: 1.60, r: 0.16, like: 'vanity', face: 0.10 },
    rains: [{ x: 0.60, z: 1.40, s: 0.40 }, { x: 1.30, z: 1.40, s: 0.40 }],
    controls: [{ wall: 'back', at: 0.95, buttons: 3, hand: true, partition: true }],   // all of it moves to the middle of the solid wall by the toilet when there is one
    niches: [
      { wall: 'left', a0: 0.95, a1: 1.85, y0: 1.08, y1: 1.40, face: 0.20 },
      { wall: 'left', a0: 0.95, a1: 1.85, y0: 1.52, y1: 1.84, face: 0.20 },
      { wall: 'left', a0: 0, a1: 0.77, y0: 1.15, y1: 2.15, face: 0.20, oak: true, shelves: [1.48, 1.81], items: ['towels', 'plant', 'candles'] },
    ],
    bench: { x0: 0.20, x1: 0.55, z0: 0.86, z1: 1.87, h: 0.45, kind: 'teak', fold: { wall: 'left' } },
    drain: { x0: 0.30, x1: 1.50, z0: 1.80, z1: 1.86 },
    towel: { wall: 'front', a0: 1.45, a1: 1.77 },
    washSlot: { wall: 'back', a0: 0.20, a1: 1.70, off: 0.01, power: 420, tilt: 0.8 },
    lights: [
      [0.47, 0.40], [1.06, 0.40],   // over the WC, and by the door
    ],
    spotPower: 5.3,                 // total, split across the spots: keeps each one as bright as before
    underGlow: true,                // LED strips under the floating vanity and the wall-hung WC
    rainFlush: true,                // rain heads set flush into the ceiling
    cams: {
      feature: { pos: [1.25, 1.5, 0.5], target: [0.3, 1.25, 1.65], fov: 78 },
    },
    stats: { showerW: 1.50, showerD: 1.2, entry: '80 cm fluted-glass door, swings into the shower' },
    features: [
      'Shower is 1.50 × 1.20 m (1.80 m²), the whole back of the room between the build-out and a 10 cm false wall',
      'The false wall and a 30 cm high ledge along the back hide the drain of the sink on its way to the shaft',
      'One 20 cm full-height wall along the whole left side hides the cistern and the extractor duct',
      'Three LED niches recessed into it: one tall niche with oak shelves above the WC, two identical ones stacked in the shower',
      'Two 40 cm rain heads set flush into the ceiling and one hand shower, all worked from one thermostatic control with three buttons',
      'Fluted (reeded) glass screen, 2 m high, two 35 cm fixed panels and an 80 cm hinged door that swings into the shower',
      'Level floor with no step. A 1.20 m linear drain runs along the ledge',
      'Fold-up teak bench along the build-out, 35 cm deep, under two stacked niches. Swing-out legs take the weight to the floor; folded, it stands about 13 cm off the wall',
      'Wall-hung WC with a hidden cistern behind a stone-topped ledge',
      'Floating oak vanity with 4 drawers, ceramic basin with the tap set into it, a backlit mirror from the worktop to the ceiling (68 × 120 cm), heated towel rail by the door',
      'LED slot in the ceiling grazes light down the whole sage wall; LED glow under the vanity and the WC; just two spots, both outside the shower',
      'All metalwork in brushed copper: shower, screen fittings, tap, towel rail, roll holder, flush plate',
      'The same mirror as over the vanity, repeated inside the shower on the same wall, with a heated anti-fog pad',
    ],
    pros: ['One clean continuous side wall; niches without cutting into the real wall', 'Fluted glass gives privacy and softens the view of the shower but still lets the light through', 'The door keeps the spray and mist inside'],
    cons: ['Fluted glass takes more wiping than plain glass (squeegee along the reeds)', 'The passage between the WC and the vanity is 64 cm','The door swings into the shower, so fold the bench down only after closing it'],
    dims: [
      { a: [0, 0.80], b: [0, 2.0], side: 'left', label: '1.20' },
      { a: [0, 0.0], b: [0, 0.80], side: 'left', label: '0.80' },
      { a: [0.74, 0.10], b: [1.38, 0.10], side: 'in', label: '0.64 clear' },
      { a: [0.55, 0.8], b: [1.35, 0.8], side: 'in', dy: -0.12, label: '0.80 door' },
    ],
  },
  {
    id: 'B',
    room: { w: 2.0 },
    name: 'The Steam Spa Box',
    tagline: 'The same 2.4 m² footprint as a sealed glass steam room. Full-width stone bench, rain head, steam.',
    doorNote: 'Door centred on the entry wall',
    style: 'dark',
    sage: { featureWall: 'back' },
    door: { x0: 0.65, x1: 1.35, hinge: 'x1' },
    shower: { x0: 0, x1: 2, z0: 0.8, z1: 2 },
    glass: [
      { x0: 0.0, z0: 0.8, x1: 0.72, z1: 0.8, y1: 2.5, kind: 'fixed' },
      { x0: 0.72, z0: 0.8, x1: 1.40, z1: 0.8, y1: 2.05, kind: 'door', hinge: 'x1', swing: 'in' },
      { x0: 0.72, z0: 0.8, x1: 1.40, z1: 0.8, y0: 2.07, y1: 2.5, kind: 'fixed', transom: true },
      { x0: 1.40, z0: 0.8, x1: 2.0, z1: 0.8, y1: 2.5, kind: 'fixed' },
    ],
    toilet: { wall: 'left', at: 0.40, ledge: [0.0, 0.8] },
    vanity: { wall: 'right', at: 0.40, w: 0.60, d: 0.42 },
    rains: [{ x: 1.0, z: 1.18, s: 0.50 }],
    mixer: { wall: 'right', at: 1.20 },
    steam: { wall: 'left', at: 1.25 },
    niche: { wall: 'back', a0: 0.25, a1: 1.75, y0: 1.30, y1: 1.55 },
    bench: { x0: 0.0, x1: 2.0, z0: 1.58, z1: 2.0, h: 0.45, kind: 'stone' },
    drain: { x0: 0.10, x1: 1.90, z0: 1.50, z1: 1.56 },
    towel: { wall: 'front', a0: 1.45, a1: 1.93 },
    lights: [[1.0, 0.42], [0.45, 1.2], [1.6, 1.2]],
    cams: {
      feature: { pos: [1.75, 1.45, 0.95], target: [0.45, 0.75, 1.9], fov: 74 },
    },
    stats: { showerW: 2.0, showerD: 1.2, entry: '68 cm glass door, swings into the shower' },
    features: [
      'Floor-to-ceiling glass box, 2.00 × 1.20 m (2.4 m²), sealed for steam',
      'Full-width heated stone bench along the back wall, room for two to sit',
      '50 cm ceiling rain head, hand shower, and a steam outlet under the bench line',
      'LED niche running along above the bench',
      'Glass door swings into the shower, so it never hits the vanity',
      'Moody charcoal stone with brushed brass; WC and vanity as in A',
    ],
    pros: ['Most "spa" of the three: steam, a bench, a sealed glass room', 'Keeps the dry zone fully dry'],
    cons: ['Steam generator (≈ 3–6 kW) needs its own circuit and a cupboard nearby', 'Sloped or sealed ceiling and a strong extractor are required'],
    dims: [
      { a: [0, 0.80], b: [0, 2.0], side: 'left', label: '1.20' },
      { a: [0, 0.0], b: [0, 0.80], side: 'left', label: '0.80' },
      { a: [0.68, 0.10], b: [1.58, 0.10], side: 'in', label: '0.90 clear' },
    ],
  },
  {
    id: 'C',
    room: { w: 2.0 },
    name: 'The Long Spa Corridor',
    tagline: 'For a door in a corner: a 2-metre-long walk-in down one whole side, with bench and rain head at the far end.',
    doorNote: 'Door in a corner of the entry wall',
    style: 'trav',
    sage: { featureWall: 'front' },
    door: { x0: 1.20, x1: 1.90, hinge: 'x1' },
    shower: { x0: 0, x1: 1.05, z0: 0, z1: 2 },
    glass: [
      { x0: 1.05, z0: 0.0, x1: 1.05, z1: 1.15, y1: 2.0, kind: 'fixed', rodAt: 0.9 },
    ],
    toilet: { wall: 'right', at: 1.60, ledge: [1.15, 2.0] },
    vanity: { wall: 'right', at: 0.70, w: 0.50, d: 0.35 },
    rains: [{ x: 0.52, z: 0.80, s: 0.45 }],
    mixer: { wall: 'left', at: 1.28 },
    niche: { wall: 'left', a0: 0.45, a1: 1.08, y0: 1.10, y1: 1.40 },
    bench: { x0: 0.03, x1: 1.02, z0: 0.02, z1: 0.40, h: 0.45, kind: 'teak' },
    drain: { x0: 0.04, x1: 0.10, z0: 0.45, z1: 1.95 },
    towel: { wall: 'right', a0: 0.06, a1: 0.38 },
    lights: [[0.52, 0.30], [0.52, 1.55], [1.40, 0.72], [1.55, 1.60]],
    cams: {
      feature: { pos: [0.75, 1.52, 1.92], target: [0.45, 0.95, 0.1], fov: 70 },
    },
    stats: { showerW: 1.05, showerD: 2.0, entry: '85 cm open entry at the far end' },
    features: [
      'Shower runs the full 2.00 m depth of the room, 1.05 m wide (2.1 m²)',
      'You walk past the glass; the entry is at the far end, so the rain head and bench feel tucked away',
      '45 cm ceiling rain head over a built-in teak bench at the end wall',
      'Linear drain along the side wall; one continuous travertine floor',
      'Wall-hung WC and compact 50 cm vanity share the dry side',
      'Warm travertine, light oak, matte black fittings',
    ],
    pros: ['Works when the door can’t be centred', 'Longest walk-in; very private shower end'],
    cons: ['60 cm walkway past the vanity is snug (still within normal minimums)', 'The WC faces the shower entry'],
    dims: [
      { a: [0, 2.0], b: [1.05, 2.0], side: 'back', label: '1.05' },
      { a: [1.05, 2.0], b: [2.0, 2.0], side: 'back', label: '0.95' },
      { a: [1.05, 0.70], b: [1.65, 0.70], side: 'in', label: '0.60' },
    ],
  },
];

export const LONG = {
  id: 'long',
  name: 'The Long Shower',
  room: { w: 2.0, d: 1.8 },
  style: 'terrazzo',
  palettes: ['terrazzo', 'green'],               // the two styles owner keeps, like the other layouts (28 December 2026)
  sage: { featureWall: 'back' },
  door: { x0: 0.42, x1: 1.22, frame: 0.05, hinge: 'x0' },   // moved 26 cm along the same wall, so you walk in between the sink and the toilet (owner, 28 December 2026). It still opens outwards and folds back towards the wide hallway
  shower: { x0: 0, x1: 1.80, z0: 0.85, z1: 1.8 },
  buildout: { wall: 'right', a0: 0, a1: 1.8, d: 0.20 },
  ledges: [
    { wall: 'back', a0: 0, a1: 1.80, d: 0.10, h: 1.10, items: { bottles: 1.24, plant: 0.22 } },
    { wall: 'left', a0: 0.90, a1: 1.692, d: 0.10, h: 1.10 },
  ],
  extractor: { wall: 'back', at: 1.63, y: 2.28 },
  wcRoom: { w: 0.90, x1: 1.23, t: 0.05, toiletD: 0.53, sinkAt: 0.35, usb: { off: 0.10, y: 1.255 }, box: { d: 0.13, h: 1.20, shelves: [1.52, 1.84] }, pipesBox: { z0: 1.00, z1: 1.76, d: 0.26 } },
  screenFinish: 'copper',
  glass: [
    { x0: 0, z0: 0.85, x1: 0.45, z1: 0.85, kind: 'wall', t: 0.10, solid: true },
    { x0: 0.45, z0: 0.85, x1: 1.25, z1: 0.85, y1: 2.0, kind: 'door', hinge: 'x0', swing: 'out', open: 85, stop: 85, wallHinge: true, fluted: true },
    { x0: 1.25, z0: 0.85, x1: 1.80, z1: 0.85, kind: 'wall', t: 0.10, solid: true },
  ],
  toilet: { wall: 'right', at: 0.40, ledge: [0, 0.8], model: 'tuma', w: 0.36, d: 0.553 },
  paper: { wall: 'front', at: 1.55, y: 0.70 },
  remote: { wall: 'front', at: 1.55, y: 0.98 },   // the Tuma's remote control in its holder
  vanity: { wall: 'left', at: 0.40, w: 0.60, d: 0.40, clear: 0.14, drop: 0.08, basin: 'deck', tap: 'deck', sockets: { wall: 'front', at: 0.18, off: 0.07, offs: [0.07, -0.015], y: 1.00 }, brushes: { wall: 'front', at: 0.18, y: 1.09, w: 0.35, d: 0.10, rows: 2 }, mirror: { edge: 0.01, r: 0.10, w: 0.70, y0: 0.95, y1: 2.35 } },
  sconceAt: 0.33,
  showerMirror: { wall: 'left', at: 1.35, y: 1.65, r: 0.16, like: 'vanity', face: 0, mirror: { bars: 0.010, gap: 0.015, w: 0.40, y0: 1.35, y1: 1.95 } },
  lightSwitch: { wall: 'front', at: 1.32, y: 1.00, buttons: [['Ceiling and shelves', ['spot0', 'spot1', 'strip', 'shelves']], ['Sink mirror', ['mirror']], ['Shower mirror', ['showerMirror']]] },
  rains: [{ x: 0.50, z: 1.27, s: 0.40 }, { x: 1.30, z: 1.27, s: 0.40 }],
  controls: [{ wall: 'back', at: 0.90, buttons: 3, hand: true, partition: 1.50, back: { y: 1.26, dock: { dx: 0.16, y: 1.86 } } }],   // `partition`: where on the solid wall by the toilet; `back`: above the ledge, when they are on that wall
  speaker: { wall: 'right', at: 0.045, y: 1.15, depth: 0.153, back: 0.106, up: 0.055 },
  niches: [
    { wall: 'right', a0: 0, a1: 0.80, y0: 1.15, y1: 2.15, face: 0.20, oak: true, shelves: [1.48, 1.81], items: ['towels', 'plant', 'candles'] },
  ],
  bench: { x0: 1.42, x1: 1.80, z0: 0.93, z1: 1.67, h: 0.45, kind: 'teak', fold: { wall: 'right' } },
  drain: { x0: 0.20, x1: 1.40, z0: 1.62, z1: 1.68 },
  towel: { wall: 'front', a0: 1.39, a1: 1.71, up: 0.50 },   // between the door and the bedroom wall, hung high: above the paper and the remote control, out of the way of your arm and knee on the toilet
  washSlot: { wall: 'back', a0: 0, a1: 1.80, off: 0.01, power: 420, tilt: 0.8 },
  lights: [[1.53, 0.40], [0.42, 0.40]],          // above the toilet, and above the front edge of the sink, so it lights your face (owner, 28 December 2026)
  lightNames: ['Above the toilet', 'Above the sink'],
  spotPower: 5.3,
  underGlow: true,
  rainFlush: true,
  overview: [-1.35, 1.2, 0.1],                   // the model view looks from the wide hallway, into both rooms at once
  views: {
    door: { label: 'From the door', pos: [0.86, 1.58, 0.05], at: [1.0, 1.05, 1.8], fov: 84 },
    shower: { label: 'In the shower', pos: [0.22, 1.60, 1.12], at: [1.75, 1.08, 1.42], fov: 80 },
    sink: { label: 'Sink', pos: [1.42, 1.52, 0.60], at: [0, 1.06, 0.40], fov: 76 },
    toilet: { label: 'Toilet', pos: [0.62, 1.55, 0.26], at: [1.8, 0.98, 0.44], fov: 76 },
    wcroom: { label: 'Small toilet room', pos: [0.06, 1.60, 2.50], at: [1.05, 0.78, 2.28], fov: 88 },
  },
};

const NOOK_SHELVES = { x0: 1.225, x1: 1.825, y0: 1.37, y1: 1.93, d: 0.087, shelves: [1.65] };   // in the middle of the wall, right above the shower buttons: two levels, the top one at 1.65 m, because 1.91 m was too high to reach (owner, 28 December 2026)

export const NOOK = {
  id: 'nook',
  name: 'Toilet Next to the Shower',
  room: { w: 2.0, d: 1.8 },
  style: 'terrazzo',
  palettes: ['terrazzo', 'green'],               // the other styles come later
  door: { x0: 0.16, x1: 0.96, frame: 0.05, hinge: 'x0', hooks: { a0: 0.68, step: -0.14, y: 1.72, towels: ['#1b1e26', '#d6c3a6', '#b4d3ec', '#f6d2dc'] } },
  shower: { x0: 1.05, x1: 2.0, z0: 0, z1: 0.875 },
  finishes: {
    front: [{ a0: 0, a1: 1.05 }, { a0: 1.05, a1: 2.0, wet: true }],
    right: [{ a0: 0, a1: 0.875, wet: true, feature: true }, { a0: 0.875, a1: 1.8, wc: true }],
    back: [{ a0: 0, a1: 1.05 }, { a0: 1.05, a1: 2.0, wc: true }],
  },
  extractor: { wall: 'back', at: 1.83, y: 2.28 }, // where it is now
  wcRoom: { ...LONG.wcRoom, washlet: { at: 0.68, y: 0.95 } },
  screenFinish: 'copper',
  glass: [
    { x0: 1.05, z0: 0.9375, x1: 2.0, z1: 0.9375, y1: 2.5, kind: 'wall', t: 0.125, solid: true, flip: true, shelves: NOOK_SHELVES },
    { x0: 1.065, z0: 0.006, x1: 1.065, z1: 0.863, y1: 2.0, kind: 'door', hinge: 'z0', open: 90, axis: 0.036, wallHinge: true, fluted: true, seals: 0.875 },   // it opens flat against that wall: the handle of the bathroom door stays inside the doorway, so nothing is in its way (owner, 28 December 2026). `axis`: the hinge turns 3.6 cm from the wall, which clears the door frame; `seals`: the tiles it closes against, see seals.js
  ],
  box: { wall: 'right', a0: 1.0, a1: 1.8, d: 0.20, h: 1.20, shelves: [1.52, 1.84] },   // cistern, water, power and drain of the toilet; oak on top and two more shelves with light above it
  toilet: { wall: 'right', at: 1.40, w: 0.36, d: 0.53 },   // a normal wall-hung one
  sockets: [{ wall: 'back', at: 1.56, y: 0.40 }],   // beside the toilet, more than 60 cm from the shower door
  lightSwitch: { wall: 'right', at: 0.9375, off: 0.951, y: 1.15, label: 'Wireless light buttons', buttons: [['Ceiling and shelves', ['spot0', 'spot1', 'strip', 'shelves']], ['Sink mirror', ['mirror']], ['Shower mirror', ['showerMirror']]] },
  speaker: { wall: 'right', at: 1.755, y: 1.20, depth: 0.09, back: 0, up: 0.055 },   // the same speaker as in the long shower, on the oak above the toilet, next to the shaft wall
  paper: { wall: 'back', at: 1.42, y: 0.70 },
  vanity: { wall: 'left', at: 1.39, w: 0.78, d: 0.39, sideTowel: { w: 0.22, bar: 0.27, y: 0.755, out: 0.045 }, clear: 0.14, drop: 0.08, basin: 'deck', tap: 'deck', sockets: { wall: 'back', at: 0.215, off: 0.07, offs: [0.07, -0.015], y: 1.00 }, brushes: { wall: 'back', at: 0.215, y: 1.09, w: 0.35, d: 0.10, rows: 2 }, mirror: LONG.vanity.mirror },
  showerMirror: { ...LONG.showerMirror, wall: 'right', at: 0.45 },   // opposite the shower door
  wallShelves: NOOK_SHELVES,
  rains: [{ x: 1.55, z: 0.45, s: 0.40 }],
  controls: [{ wall: 'back', off: 0.926, at: 1.525, y: 1.10, buttons: 3, hand: true, half: 0.16, hang: { y: 1.10, low: 0.50 } }],   // rain, hand shower, and the low outlet
  hoseOutlet: { wall: 'back', off: 0.926, at: 1.525, y: 0.35 },   // a small threaded nozzle for a hose, to fill the pool on the balcony with warm water
  parkedTubs: { long: { x: 1.21, z: 0.465, len: 1.54, w: 0.78, h: 0.52, wall: 0.12, along: 'x', through: true, label: 'Tubble Royale, 156 × 80 cm' } },
  drain: { x0: 1.93, x1: 1.99, z0: 0.10, z1: 0.80 },
  towel: { wall: 'back', a0: 0.55, a1: 0.95 },
  washSlot: { wall: 'right', a0: 0, a1: 0.875, off: 0.01, power: 420, tilt: 0.8 },   // LED strip along the top back edge of the shower, opposite its door
  lights: [[0.53, 0.45], [1.38, 1.40]],   // the first one hangs in the middle of the floor in front of the shower: halfway between the wide hallway wall and the shower door, in line with the rain head (owner, 28 December 2026)
  lightNames: ['In front of the shower', 'Above the toilet'],
  spotPower: 6.5,
  underGlow: true,
  rainFlush: true,
  eye: [0.75, 0.95],                              // where the bounced light is photographed from: the open floor
  overview: [-1.25, 1.35, 0.42],
};

export const NUCLEAR = {
  id: 'nuclear',
  name: 'The Nuclear Option',
  room: { w: 3.32, d: 1.8 },
  oldW: 2.0,                                      // where the bedroom wall was; the toilet room behind the shaft wall still ends there
  style: 'terrazzo',
  palettes: ['terrazzo', 'green'],
  door: { x0: 0.16, x1: 0.96, frame: 0.05, hinge: 'x0' },
  shower: { x0: 2.42, x1: 3.32, z0: 0, z1: 1.8 },
  finishes: { // pieces of at most 2 m: that is how wide a sheet of tiles is drawn
    front: [{ a0: 0, a1: 1.06 }, { a0: 1.06, a1: 2.06 }, { a0: 2.06, a1: 3.32, wet: true }],
    right: [{ a0: 0, a1: 1.8, wet: true, feature: true }],
    back: [{ a0: 0, a1: 1.10 }, { a0: 1.10, a1: 2.0, wc: true }, { a0: 2.42, a1: 3.32, wet: true }],
  },
  pier: { x0: 2.0, x1: 2.42, z0: 0.92, z1: 1.8, lintel: { x1: 2.12, y: 2.10 }, hatch: { z0: 1.04, z1: 1.52, y0: 0.10, y1: 0.46 } },
  extractor: { wall: 'back', at: 1.83, y: 2.28 },
  wcRoom: LONG.wcRoom,
  screenFinish: 'copper',
  glass: [
    { x0: 2.06, z0: 0.014, x1: 2.06, z1: 0.912, y1: 2.0, kind: 'door', hinge: 'z0', open: 82, wallHinge: true, fluted: true },
  ],
  box: { wall: 'back', a0: 1.10, a1: 2.0, d: 0.20, h: 1.20, shelves: [1.52, 1.84] },
  toilet: { wall: 'back', at: 1.55, model: 'tuma', w: 0.36, d: 0.553 },
  paper: { wall: 'right', at: 1.30, y: 0.70, off: 1.32 },   // `off`: on the face of the block, not on the far wall
  remote: { wall: 'right', at: 1.30, y: 0.98, off: 1.32 },
  vanity: { wall: 'back', at: 0.53, w: 0.96, d: 0.46, clear: 0.14, drop: 0.08, basin: 'deck', sockets: { off: 0.33, offs: [0.33, 0.245], y: 1.00 }, brushes: { y: 1.09, w: 0.70, d: 0.10 }, mirror: { w: 0.84, y0: 1.26, y1: 2.46 } },
  showerMirror: { wall: 'right', at: 0.46, y: 1.60, r: 0.16, like: 'vanity', face: 0, drop: 0.30, mirror: { w: 0.50, y0: 1.26, y1: 2.24 } },
  niches: [
    { wall: 'right', a0: 1.02, a1: 1.66, y0: 1.08, y1: 1.40 },
    { wall: 'right', a0: 1.02, a1: 1.66, y0: 1.52, y1: 1.84 },
  ],
  rains: [{ x: 2.87, z: 0.48, s: 0.40 }, { x: 2.87, z: 1.32, s: 0.40 }],
  controls: [{ pier: 'end', at: 2.24, buttons: 4, hand: true, noHand: true }],   // both rain heads, hand shower, low outlet
  hands: [{ pier: 'shower', at: 1.36 }],
  hoseOutlet: { pier: 'shower', at: 1.36, y: 0.66 },   // above the rim of the tub: fills it, and the pool on the balcony with a hose
  tub: { x: 2.87, z: 0.86, len: 1.56, w: 0.80, h: 0.52, wall: 0.12 },
  drain: { x0: 2.52, x1: 3.22, z0: 1.71, z1: 1.77 },
  towel: { wall: 'left', a0: 0.55, a1: 1.05 },
  washSlot: { wall: 'right', a0: 0, a1: 1.8, off: 0.01, power: 420, tilt: 0.8 },
  lights: [[0.55, 0.85], [1.45, 0.85], [2.87, 0.90]],
  spotPower: 8,
  underGlow: true,
  rainFlush: true,
  eye: [1.2, 0.80],
  overview: [-0.42, 1.30, 1.05],
};
