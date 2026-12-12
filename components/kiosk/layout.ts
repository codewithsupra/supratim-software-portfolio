import { projects, type Project } from "@/lib/content";
import type { Station } from "./store";

/**
 * Where everything stands, in metres. The arcade is an open-fronted room: a back wall
 * along z = BACK_Z and a left wall along x = LEFT_X, seen from the front right.
 */

export type V3 = [number, number, number];

export const BACK_Z = -1.66;
export const LEFT_X = -3.16;
export const ROOM = { x0: LEFT_X, x1: 3.6, z0: BACK_Z, z1: 3.05, h: 3.4 };

/** Arcade cabinet, measured from its feet; the screen faces local +z. */
export const CAB = { w: 0.68, d: 0.72, screenY: 1.33, screenZ: 0.225 };
export const SCREEN = { w: 0.52, h: 0.36 };

export interface CabinetSlot {
  project: Project;
  index: number;
  /** Feet position. */
  x: number;
  z: number;
  /** Rotation about y: 0 faces +z (back row), π/2 faces +x (left row). */
  rot: number;
}

// Read left to right from the default view: four down the left wall (front to back),
// then five along the back wall.
const SLOTS: { x: number; z: number; rot: number }[] = [
  { x: -2.7, z: 2.15, rot: Math.PI / 2 },
  { x: -2.7, z: 1.35, rot: Math.PI / 2 },
  { x: -2.7, z: 0.55, rot: Math.PI / 2 },
  { x: -2.7, z: -0.25, rot: Math.PI / 2 },
  { x: -2.15, z: -1.18, rot: 0 },
  { x: -1.35, z: -1.18, rot: 0 },
  { x: -0.55, z: -1.18, rot: 0 },
  { x: 0.25, z: -1.18, rot: 0 },
  { x: 1.05, z: -1.18, rot: 0 },
];

export const cabinets: CabinetSlot[] = projects.slice(0, SLOTS.length).map((project, index) => ({
  project,
  index,
  ...SLOTS[index]!,
}));

/** World position of a cabinet's screen centre, and the direction it faces. */
export function screenOf(c: CabinetSlot): { pos: V3; dir: [number, number] } {
  const dx = Math.sin(c.rot);
  const dz = Math.cos(c.rot);
  return { pos: [c.x + dx * CAB.screenZ, CAB.screenY, c.z + dz * CAB.screenZ], dir: [dx, dz] };
}

export const JUKEBOX: V3 = [3.2, 0, -0.45];
export const JUKEBOX_ROT = -0.3;
export const SCOREBOARD: V3 = [2.25, 2.55, BACK_Z + 0.08];
export const COUNTER: V3 = [2.2, 0, -1.3];
export const COUNTER_ROT = 0;
export const CHANGER: V3 = [-2.82, 0, 2.8];
/** Directory signs hang on the left wall, above the side row of cabinets. */
export const SIGNS_X = LEFT_X + 0.08;

export interface Shot {
  pos: V3;
  target: V3;
}

/** Camera framing for each station. Portrait screens stand further back. */
export function shotFor(station: Station, portrait: boolean): Shot {
  const far = portrait ? 1.6 : 1;
  if (station.startsWith("project:")) {
    const id = station.slice("project:".length);
    const c = cabinets.find((t) => t.project.id === id) ?? cabinets[0]!;
    const { pos, dir } = screenOf(c);
    const d = 2.2 * far;
    return {
      pos: [pos[0] + dir[0] * d, pos[1] + 0.25, pos[2] + dir[1] * d],
      target: [pos[0], pos[1] - 0.1, pos[2]],
    };
  }
  switch (station) {
    case "work":
      return portrait
        ? { pos: [2.2, 2.6, 8.4], target: [-1.0, 1.25, -0.2] }
        : { pos: [1.6, 2.15, 5.3], target: [-0.9, 1.2, -0.3] };
    case "about": {
      const dx = Math.sin(JUKEBOX_ROT);
      const dz = Math.cos(JUKEBOX_ROT);
      const d = 2.9 * far;
      return { pos: [JUKEBOX[0] + dx * d, 1.3, JUKEBOX[2] + dz * d], target: [JUKEBOX[0], 0.95, JUKEBOX[2]] };
    }
    case "open-source":
      return {
        pos: [SCOREBOARD[0] - 0.35, SCOREBOARD[1] - 0.05, SCOREBOARD[2] + 2.9 * far],
        target: [SCOREBOARD[0], SCOREBOARD[1], SCOREBOARD[2]],
      };
    case "contact": {
      const dx = Math.sin(COUNTER_ROT);
      const dz = Math.cos(COUNTER_ROT);
      const d = 2.7 * far;
      return { pos: [COUNTER[0] + dx * d, 1.45, COUNTER[2] + dz * d], target: [COUNTER[0], 0.8, COUNTER[2]] };
    }
    default:
      return portrait
        ? { pos: [7.4, 4.0, 14.6], target: [-0.2, 2.4, 0.2] }
        : { pos: [7.4, 3.1, 10.9], target: [0.35, 1.35, 0.3] };
  }
}
