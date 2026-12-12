import { BLOCK, isLeafBlock } from "./blocks";
import type { CollisionBounds } from "./collision";
import type { VoxelEventPosition as Point } from "./engineEvents";
import { clamp } from "./math";
import { PLAYER_RADIUS } from "./playerMovement";
import type { QualityPresetId } from "./qualityPresets";
import { WORLD_HEIGHT } from "./voxelConstants";

/** All reads are local to loaded terrain. No chunk creation, mesh or physics queries. */
export type AcousticWorld = {
  getBlock(x: number, y: number, z: number): number;
  getCellCollisionBoxes(x: number, y: number, z: number): readonly CollisionBounds[] | null;
  getTopBlock(x: number, z: number): { readonly y: number; readonly block: number };
  isColumnLoaded(x: number, z: number): boolean;
};

export function soundMaterial(id: number) {
  switch (id) {
    case BLOCK.grass: return "grass";
    case BLOCK.dirt: return "dirt";
    case BLOCK.sand: return "sand";
    case BLOCK.wood: return "wood";
    case BLOCK.moss: return "moss";
    case BLOCK.rubble: return "rubble";
    case BLOCK.ember: return "ember";
    case BLOCK.lamp: return "lamp";
    default: return isLeafBlock(id) || id === BLOCK.bush ? "leaves" : "stone";
  }
}

export function voiceLimit(preset: QualityPresetId): number {
  switch (preset) {
    case "potato": return 8;
    case "low": return 12;
    case "high": case "ultra": case "superUltra": return 24;
    default: return 16;
  }
}

// A collision can roll back the final vertical move. Look over the swept
// footprint for the nearest supporting top, including a surviving third at a lip.
export function surfaceUnderfoot(world: AcousticWorld, eye: Point, feetY: number, drop = 0): number {
  const radius = PLAYER_RADIUS - .00001;
  const minX = eye.x - radius, maxX = eye.x + radius;
  const minZ = eye.z - radius, maxZ = eye.z + radius;
  const low = feetY - clamp(drop, 0, 3) - .045;
  let bestY = -Infinity, bestArea = 0;
  let material: number = BLOCK.rubble;
  for (let y = Math.floor(feetY + .025); y >= Math.floor(low); y--) {
    for (let x = Math.floor(minX); x <= maxX; x++) {
      for (let z = Math.floor(minZ); z <= maxZ; z++) {
        const block = world.getBlock(x, y, z);
        if (block === BLOCK.air) continue;
        const boxes = world.getCellCollisionBoxes(x, y, z) ??
          [{ minX: x, maxX: x + 1, maxY: y + 1, minZ: z, maxZ: z + 1 }];
        for (const box of boxes) {
          const top = box.maxY;
          if (top < low || top > feetY + .025 || top < bestY) continue;
          const width = Math.min(maxX, box.maxX) - Math.max(minX, box.minX);
          const depth = Math.min(maxZ, box.maxZ) - Math.max(minZ, box.minZ);
          if (width <= 0 || depth <= 0 || (top === bestY && width * depth <= bestArea)) continue;
          bestY = top;
          bestArea = width * depth;
          material = block;
        }
      }
    }
  }
  return material;
}

function inside(boxes: readonly CollisionBounds[], x: number, y: number, z: number): boolean {
  return boxes.some(b => x >= b.minX && x < b.maxX && y >= b.minY && y < b.maxY && z >= b.minZ && z < b.maxZ);
}

type Path = { distance: number; foliage: boolean; open: boolean };

// Short, bounded probes. Resolve a damaged cell once per ray and march its
// surviving boxes at sub-cell spacing. Leaves carry wind but don't seal a room.
function trace(world: AcousticWorld, eye: Point, dx: number, dy: number, dz: number, length: number,
               source?: Point): Path {
  let cx = NaN, cy = NaN, cz = NaN;
  let boxes: readonly CollisionBounds[] | null = null;
  let foliage = false;
  for (let d = 0.12; d < length; d += 0.24) {
    const x = eye.x + dx * d, y = eye.y + dy * d, z = eye.z + dz * d;
    const bx = Math.floor(x), by = Math.floor(y), bz = Math.floor(z);
    if (by >= WORLD_HEIGHT) return { distance: length, foliage, open: true };
    if (bx !== cx || by !== cy || bz !== cz) {
      if (source && bx === Math.floor(source.x) && by === Math.floor(source.y) && bz === Math.floor(source.z)) {
        return { distance: length, foliage, open: true };
      }
      if ((bx !== cx || bz !== cz) && !world.isColumnLoaded(bx, bz)) return { distance: d, foliage, open: false };
      cx = bx; cy = by; cz = bz;
      const block = world.getBlock(bx, by, bz);
      boxes = null;
      if (isLeafBlock(block) || block === BLOCK.bush) {
        foliage = true;
      } else if (block !== BLOCK.air) {
        boxes = world.getCellCollisionBoxes(bx, by, bz);
        if (!boxes) return { distance: d, foliage, open: false };
      }
    }
    if (boxes && inside(boxes, x, y, z)) return { distance: d, foliage, open: false };
  }
  if (source || !Number.isFinite(cx)) return { distance: length, foliage, open: true };
  const top = world.getTopBlock(cx, cz);
  return { distance: length, foliage, open: top.y < cy || top.block === BLOCK.air || isLeafBlock(top.block) };
}

export type Surroundings = {
  outside: number;
  room: number;
  foliage: number;
  openingX: number;
  openingZ: number;
};

export function listenToTerrain(world: AcousticWorld, eye: Point, opening?: Point): Surroundings {
  const roof = trace(world, eye, 0, 1, 0, 12);
  let clear = 0, walls = 0, trees = roof.foliage ? 1 : 0, x = 0, z = 0;
  function sample(dx: number, dy: number, dz: number): void {
    const path = trace(world, eye, dx, dy, dz, 10);
    if (path.foliage) trees++;
    if (path.open) {
      clear++;
      x += dx;
      z += dz;
    } else {
      walls += 1 - path.distance / 14;
    }
  }
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    sample(Math.cos(angle), 0, Math.sin(angle));
    if (i % 2 === 0) sample(Math.cos(angle) * .8, .6, Math.sin(angle) * .8);
  }
  // A single off-axis hole can matter more than all the other directions.
  if (opening) {
    const dx = opening.x - eye.x, dy = opening.y - eye.y, dz = opening.z - eye.z;
    const d = Math.hypot(dx, dy, dz);
    if (d > .1 && d < 10) sample(dx / d, dy / d, dz / d);
  }
  const outside = clamp((roof.open ? .69 : 0) + (clear ? .38 + clear * .055 : 0), 0, 1);
  const width = Math.max(1, Math.hypot(x, z));
  return {
    outside,
    room: clamp((roof.open ? 0 : .38) + walls * .064, 0, 1),
    foliage: Math.min(1, trees / 3),
    openingX: x / width * (1 - outside),
    openingZ: z / width * (1 - outside)
  };
}

export function bearing(x: number, z: number, yaw: number): number {
  return clamp(x * Math.cos(yaw) - z * Math.sin(yaw), -1, 1);
}

export function spatialMix(world: AcousticWorld, eye: Point, yaw: number, source: Point) {
  const x = source.x - eye.x, y = source.y - eye.y, z = source.z - eye.z;
  const distance = Math.max(.01, Math.hypot(x, y, z));
  const radius = Math.max(1, Math.hypot(x, z));
  const pan = bearing(x / radius, z / radius, yaw);
  const blocked = distance > 1 && !trace(world, eye, x / distance, y / distance, z / distance,
    Math.min(distance, 18), source).open;
  return {
    pan: pan * .9,
    volume: (blocked ? .38 : 1) / (1 + .16 * Math.max(0, distance - 2)),
    cutoff: blocked ? 980 : Math.max(3500, 17000 - 430 * distance)
  };
}

export type PlayerMotion = {
  readonly active: boolean;
  readonly onGround: boolean;
  readonly movementMode: "walk" | "slide" | "crouch" | "flight";
  readonly speedMetersPerSecond: number;
  readonly verticalVelocity: number;
};

/** Distance-driven alternating steps. A landing consumes the pending step. */
export class StrideTracker {
  private distance = 0;
  private airborne = 0;
  private side = 1;

  reset(): void {
    this.distance = this.airborne = 0;
    this.side = 1;
  }

  update(delta: number, motion: PlayerMotion) {
    const { active, onGround, movementMode, speedMetersPerSecond: speed, verticalVelocity } = motion;
    if (!active || movementMode === "flight") {
      this.reset();
      return;
    }
    if (!onGround) {
      this.airborne += delta;
      return;
    }
    const landed = this.airborne >= .16 && verticalVelocity < -1;
    this.airborne = 0;
    if (landed) {
      this.distance = 0;
      return { action: "land" as const, volume: clamp(.49 - verticalVelocity * .067, .56, 1.34), pan: 0 };
    }
    if (speed < .5) {
      this.distance = 0;
      return;
    }
    this.distance += speed * delta;
    const sliding = movementMode === "slide";
    const stride = Math.max(sliding ? .24 * speed : Math.min(2.35, 1.22 + speed * .15), .215 * speed);
    if (this.distance < stride) return;
    this.distance %= stride;
    this.side *= -1;
    if (sliding) return { action: "slide" as const, volume: .85, pan: 0 };
    return {
      action: "step" as const,
      volume: movementMode === "crouch" ? .46 : clamp(.66 + speed * .065, .67, 1.2),
      pan: this.side * .115
    };
  }
}
