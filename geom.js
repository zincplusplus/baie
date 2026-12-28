import { ROOM } from './layouts.js';

const REAL = { ...ROOM };
export const useRoom = (L) => Object.assign(ROOM, REAL, L.room);

export function rectOnWall(wall, a0, a1, d0, d1) {
  switch (wall) {
    case 'left': return { x0: d0, x1: d1, z0: a0, z1: a1 };
    case 'right': return { x0: ROOM.w - d1, x1: ROOM.w - d0, z0: a0, z1: a1 };
    case 'back': return { x0: a0, x1: a1, z0: ROOM.d - d1, z1: ROOM.d - d0 };
    case 'front': return { x0: a0, x1: a1, z0: d0, z1: d1 };
  }
  throw new Error('bad wall ' + wall);
}

export const INWARD = { left: [1, 0], right: [-1, 0], back: [0, -1], front: [0, 1] };

export const WALL_LEN = { get left() { return ROOM.d; }, get right() { return ROOM.d; }, get back() { return ROOM.w; }, get front() { return ROOM.w; } };

export function wetInterval(wall, sh) {
  if (wall === 'left' && sh.x0 === 0) return [sh.z0, sh.z1];
  if (wall === 'right' && sh.x1 === ROOM.w) return [sh.z0, sh.z1];
  if (wall === 'back' && sh.z1 === ROOM.d) return [sh.x0, sh.x1];
  if (wall === 'front' && sh.z0 === 0) return [sh.x0, sh.x1];
  return null;
}

export const TOILET = { ledgeD: 0.15, ledgeH: 1.1, panW: 0.36, panD: 0.53, clearW: 0.8, clearD: 0.6 };
