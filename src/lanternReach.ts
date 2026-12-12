import { BLOCK } from "./blocks";
import { fbm2 } from "./math";

// A named Floating Islands seed. The overlook and three walks are generated
// terrain so a mined bridge or a rebuilt crown persists like any other edit.
export const LANTERN_REACH_SEED = "lantern-reach";
export const LANTERN_REACH_TIME = 0.723;
export const LANTERN_REACH_SPAWN = {
  feetPosition: { x: -0.45, y: 77, z: 3.35 },
  yaw: -1.36,
  pitch: -0.225
} as const;

export const REACH_TREES = [
  { x: 14, z: -14, y: 69, radius: 5.9, species: BLOCK.honeyOak, seed: 0 },
  { x: 18, z: -1, y: 69, radius: 5.3, species: BLOCK.rainWillow, seed: 2 },
  { x: 19, z: 12, y: 69, radius: 6.0, species: BLOCK.lanternAsh, seed: 8 }
] as const;

export function isLanternReach(seed: string, profile: string, generation?: string): boolean {
  return seed === LANTERN_REACH_SEED && profile === "floating-islands" && generation === "canopy";
}

const banks = [
  { x: -2, z: 3, y: 76, radius: 6.0 },
  ...REACH_TREES,
  { x: 4, z: -23, y: 60, radius: 3.7 },
  { x: 10, z: 24, y: 62, radius: 4.2 },
  { x: -14, z: -11, y: 69, radius: 7.4 },
  { x: -13, z: 12, y: 70, radius: 7.6 }
];

// Gentle, walkable steps wind down from the outlook to each island. The
// inside of a bank flattens around the roots while its rocky underside tapers.
export function getReachColumn(x: number, z: number) {
  const noise = fbm2(x * 0.21 + 98, z * 0.21 + 11, 3) - 0.5;
  let best = -1;
  let column = null;
  for (const bank of banks) {
    const radius = Math.hypot(x - bank.x, z - bank.z) / bank.radius;
    const strength = 1 - radius + noise * 0.38;
    if (strength < 0 || strength <= best) continue;
    const top = bank.y - (radius < 0.47 ? 0 : strength < 0.09 ? 2 : strength < 0.33 ? 1 : 0);
    const bottom = top - 2 - Math.floor(10 * strength + noise * 2);
    column = { top, bottom, centerStrength: Math.min(1, 0.36 + strength) };
    best = strength;
  }
  for (const bank of REACH_TREES) {
    const dx = bank.x, dz = bank.z - 3;
    const span = Math.hypot(dx, dz);
    const t = (x * dx + (z - 3) * dz) / (span * span);
    if (t < 0 || t > 1) continue;
    const lateral = ((z - 3) * dx - x * dz) / span;
    const bend = Math.sin(Math.PI * t) * (dz > 0 ? 1.8 : -1.35);
    if (Math.abs(lateral - bend) > 1.36 + noise * 0.53) continue;
    const top = 76 - Math.round((76 - bank.y) * t);
    if (column && column.top >= top) continue;
    column = { top, bottom: Math.min(column?.bottom ?? top, top - 2), centerStrength: 0.5 };
  }
  return column;
}
