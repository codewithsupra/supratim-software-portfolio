import * as THREE from "three";
import { k } from "./palette";

/**
 * Shared materials, built once. `glow` materials are unlit and pushed above 1.0 so they
 * bloom; their base colour is remembered so the power-up can scale them from dark to lit.
 */

export interface Glow {
  mat: THREE.MeshBasicMaterial;
  base: THREE.Color;
}

export const glows: Glow[] = [];

function std(color: string, o: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.08, ...o });
}

export function glow(color: string, intensity: number, o: THREE.MeshBasicMaterialParameters = {}): THREE.MeshBasicMaterial {
  const base = new THREE.Color(color).multiplyScalar(intensity);
  const mat = new THREE.MeshBasicMaterial({ color: base.clone().multiplyScalar(0), toneMapped: false, ...o });
  glows.push({ mat, base });
  return mat;
}

/** A glowing textured face (signs, marquees); white × intensity tints the texture. */
export function glowMap(map: THREE.Texture, intensity: number): THREE.MeshBasicMaterial {
  return glow(k.white, intensity, { map, transparent: true, depthWrite: false });
}

let cache: ReturnType<typeof build> | null = null;

function build() {
  return {
    wall: std(k.wall),
    wallDark: std(k.wallDark),
    trim: std(k.trim, { roughness: 0.6 }),
    metal: std(k.metal, { metalness: 0.65, roughness: 0.38 }),
    chrome: std(k.chrome, { metalness: 0.9, roughness: 0.22 }),
    black: std(k.black, { roughness: 0.4 }),
    cab: [
      std(k.cabRed, { roughness: 0.45 }),
      std(k.cabNavy, { roughness: 0.45 }),
      std(k.cabBlack, { roughness: 0.4 }),
    ],
    bezel: std(k.bezel, { roughness: 0.3 }),
    screenOff: new THREE.MeshBasicMaterial({ color: k.screenOff }),
    jukebox: std(k.jukebox, { roughness: 0.35, metalness: 0.2 }),
    counter: std(k.counter, { roughness: 0.5 }),
    glass: new THREE.MeshStandardMaterial({
      color: k.glass,
      roughness: 0.05,
      metalness: 0.1,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
    prizes: [std(k.prizeA, { roughness: 0.4 }), std(k.prizeB, { roughness: 0.4 }), std(k.prizeC, { roughness: 0.4 })],
    changer: std(k.changer, { metalness: 0.5, roughness: 0.35 }),
    neonPink: glow(k.neonPink, 2.3),
    neonViolet: glow(k.neonViolet, 2.0),
    neonYellow: glow(k.neonYellow, 1.9),
    neonOrange: glow(k.neonOrange, 2.1),
    neonGreen: glow(k.neonGreen, 1.8),
    // dimmer versions for the cabinet edge stripes, which sit right beside the screens
    stripes: {
      neonPink: glow(k.neonPink, 0.9),
      neonYellow: glow(k.neonYellow, 0.75),
      neonGreen: glow(k.neonGreen, 0.75),
      neonOrange: glow(k.neonOrange, 0.85),
      neonViolet: glow(k.neonViolet, 0.9),
    },
    button: glow(k.button, 2.4),
    coin: glow(k.neonOrange, 1.4),
    tube: glow(k.jukeboxGlass, 2.2),
    ticket: glow(k.ticket, 1.2),
  };
}

export function mats() {
  if (!cache) cache = build();
  return cache;
}
