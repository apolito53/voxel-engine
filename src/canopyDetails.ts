import { BLOCK, isLeafBlock } from "./blocks";
import { hashTextureCell } from "./blockTextureSelection";
import type { Chunk } from "./chunk";
import { smoothstep, valueNoise2 } from "./math";
import { CHUNK_SIZE } from "./voxelConstants";
import type { VoxelWorld } from "./world";

type DetailWorld = Pick<VoxelWorld, "getBlock" | "getPartialBlock" | "terrain">;
type Anchor = { x: number; y: number; z: number };
type Sprig = Anchor & { tile: number; yaw: number; tilt: number; width: number; length: number; light: number };
export type Fruit = Anchor & { size: number; stem: number; phase: number };
export type Spark = Anchor & { type: "dew" | "firefly"; phase: number };
type LooseLeaf = Anchor & { drop: number; phase: number; tint: number };
export type CanopyDetails = {
  sprigs: Sprig[];
  apples: Fruit[];
  pods: Fruit[];
  sparks: Spark[];
  leaves: LooseLeaf[];
};

// Short overlapping intervals stagger ignition and reverse it at dawn.
export function podLight(dayFactor: number, phase: number): number {
  return smoothstep(0.07 + phase * 0.34, 0.46 + phase * 0.42, 1 - dayFactor);
}

// Stem ends tuck into the leaf block. Match the GPU pendulum for the few
// nearby PointLights without uploading new matrices for the whole canopy.
export const fruitArm = (fruit: Fruit) => fruit.stem + 0.13 + fruit.size * 0.5;
export function podPosition(pod: Fruit, seconds: number) {
  const arm = fruitArm(pod);
  const angle = 0.047 * Math.sin(seconds * Math.sqrt(9.81 / arm) + pod.phase * 13);
  const drift = arm * Math.sin(angle);
  const yaw = pod.phase * 2 * Math.PI;
  return { x: pod.x + drift * Math.cos(yaw), y: pod.y + arm * (1 - Math.cos(angle)), z: pod.z - drift * Math.sin(yaw) };
}

const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
const unit = (n: number) => (n >>> 0) / 4294967296;
const layer = CHUNK_SIZE * CHUNK_SIZE;

// Each group starts a run of four paired drawings in the Workshop sheet.
export const SPRIG = {
  oak: 0, ash: 4, willow: 8, ivy: 12, grass: 16, flower: 20, greenLeaf: 24, fern: 28, oats: 32, bells: 36
} as const;

// Follow the actual column, including edits. A canopy filters the light but
// a ceiling should keep meadows and fireflies out of buildings and caves.
function groundLight(blocks: Uint8Array, i: number): "open" | "shade" | "roof" {
  let shade = false;
  for (let j = i + 2 * layer; j < blocks.length; j += layer) {
    if (blocks[j] === BLOCK.air) continue;
    if (!isLeafBlock(blocks[j])) return "roof";
    shade = true;
  }
  return shade ? "shade" : "open";
}

function meadowPlant(x: number, z: number, dry: boolean, shade: boolean, roll: number, kind: number) {
  // Continuous patches cross chunk edges. A second, smaller field frays
  // their outlines and a different field puts related blooms together.
  const growth = 0.58 * valueNoise2(x * 0.13, z * 0.13) + 0.42 * valueNoise2(x * 0.27, z * 0.27);
  const lush = smoothstep(0.36, 0.7, growth);
  if (dry) return roll < 0.01 + 0.085 * lush ? SPRIG.oats : null;
  if (roll > 0.045 + 0.68 * lush + (shade ? 0.14 : 0)) return null;
  if (shade) return kind < 0.52 ? SPRIG.fern : kind < 0.67 ? SPRIG.bells : SPRIG.grass;
  if (kind >= 0.09 + 0.27 * lush) return SPRIG.grass;
  const patch = valueNoise2(z * 0.137 + 46, x * 0.137 - 31);
  return patch < 0.31 ? SPRIG.bells : patch < 0.6 ? SPRIG.flower : SPRIG.oats;
}

// Read only resident cells. Geometry, collisions and saved edits continue to
// belong to the block mesh. This derived layer can be thrown away at any time.
export function collectCanopyDetails(world: DetailWorld, chunk: Pick<Chunk, "blocks" | "cx" | "cz">): CanopyDetails {
  const details: CanopyDetails = { sprigs: [], apples: [], pods: [], sparks: [], leaves: [] };
  const { sprigs, apples, pods, sparks, leaves } = details;
  const { mode, treeOffsetX, treeOffsetZ } = world.terrain;
  const groundCover = mode !== "superflat";
  const originX = chunk.cx * CHUNK_SIZE, originZ = chunk.cz * CHUNK_SIZE;
  const blocks = chunk.blocks;
  const air = (x: number, y: number, z: number) => world.getBlock(x, y, z) === BLOCK.air;
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (block === BLOCK.air || block === BLOCK.stone || block === BLOCK.dirt) continue;
    const ground = groundCover && (block === BLOCK.moss || block === BLOCK.grass || block === BLOCK.sand);
    if (!ground && block !== BLOCK.bush && !isLeafBlock(block)) continue;
    const sky = blocks[i + layer] === BLOCK.air;
    if (ground && !sky) continue;
    const x = originX + i % CHUNK_SIZE;
    const z = originZ + Math.floor(i / CHUNK_SIZE) % CHUNK_SIZE;
    const y = Math.floor(i / layer);
    if (world.getPartialBlock(x, y, z)) continue;
    const h = hashTextureCell(x, z, y + block * 197);
    const random = (salt: number) => unit(hashTextureCell(h, salt, 341));
    const yaw = unit(h) * Math.PI * 2;
    const u = x + 0.21 + random(1) * 0.58, v = z + 0.21 + random(2) * 0.58;
    const tile = (h >> 7) & 3;
    if (ground) {
      const exposure = groundLight(blocks, i);
      if (exposure === "roof") continue;
      const shade = exposure === "shade";
      if (block !== BLOCK.moss) {
        const dry = block === BLOCK.sand;
        // Single-block paths, roofs and display samples stay clear.
        const soil = dry && world.terrain.profile !== "classic" ? BLOCK.sand : BLOCK.dirt;
        if (blocks[i - layer] !== soil) continue;
        const plant = meadowPlant(x + treeOffsetX, z + treeOffsetZ, dry, shade, random(3), random(4));
        if (plant === null) continue;
        const tall = plant === SPRIG.oats || plant === SPRIG.bells;
        const height = tall ? 0.58 : plant === SPRIG.grass ? 0.23 : 0.44;
        sprigs.push({ x: u, y: y + 0.97, z: v, yaw, tilt: 0, tile: plant + tile,
          width: (plant === SPRIG.fern ? 0.72 : 0.5) + 0.46 * random(5),
          length: height + 0.42 * random(6), light: shade ? 0.84 : 1 });
        // A short off-centre fringe breaks up the isolated tufts. Both
        // roots belong to the same block so a cut removes the whole clump.
        if (!dry && random(12) < (plant === SPRIG.grass ? 0.3 : 0.6)) {
          sprigs.push({ x: 2 * x + 1 - u, y: y + 0.97, z: 2 * z + 1 - v, yaw: yaw + 1.3, tilt: 0,
            tile: SPRIG.grass + ((tile + 2) % 4), width: 0.4 + 0.36 * random(13),
            length: 0.19 + 0.27 * random(14), light: shade ? 0.76 : 0.93 });
        }
        if ((plant === SPRIG.flower || plant === SPRIG.bells) && random(7) < 0.25) {
          sparks.push({ x: u, y: y + 1.6 + random(11) * 1.45, z: v, type: "firefly", phase: random(8) });
        }
        continue;
      }
      // Retain the original moss colonies and long trailing rim ivy.
      const meadow = unit(hashTextureCell(Math.floor(x / 4), Math.floor(z / 4), 712));
      const tuft = meadow * 0.57 + random(3) * 0.72;
      if (tuft > 0.69) {
        const flower = random(4) < 0.23;
        sprigs.push({ x: u, y: y + 0.97, z: v, yaw, tilt: 0, tile: (flower ? SPRIG.flower : SPRIG.grass) + tile,
          width: 0.35 + 0.45 * random(5), length: (flower ? 0.41 : 0.22) + 0.36 * random(6), light: shade ? 0.82 : 1 });
        if (flower && random(7) < 0.58) sparks.push({ x: u, y: y + 1.6 + random(11) * 1.45, z: v, type: "firefly", phase: random(8) });
      }
      if (random(9) > 0.57) continue;
      for (const [dx, dz] of SIDES) {
        if (!air(x + dx, y, z + dz) || !air(x + dx, y - 1, z + dz)) continue;
        let depth = 2;
        while (depth < 5 && air(x + dx, y - depth, z + dz)) depth++;
        sprigs.push({ x: x + 0.5 + dx * 0.59, y: y + 1.05, z: z + 0.5 + dz * 0.59, yaw: Math.atan2(dx, dz),
          tilt: Math.PI, tile: SPRIG.ivy + tile, width: 0.66 + 0.46 * random(10),
          length: Math.min(depth, 1.32 + 3.35 * random(11)), light: 0.86 });
      }
      continue;
    }

    const willow = block === BLOCK.rainWillow;
    const ash = block === BLOCK.lanternAsh;
    const bush = block === BLOCK.bush;
    const plain = block === BLOCK.leaves || bush;
    const leaf = plain ? SPRIG.greenLeaf : willow ? SPRIG.willow : ash ? SPRIG.ash : SPRIG.oak;
    const scale = bush ? 0.72 : plain ? 0.85 : 1;
    if (sky && random(5) < 0.88) {
      sprigs.push({ x: u, y: y + (plain ? 0.91 : 0.78), z: v, tile: leaf + tile, yaw,
        tilt: plain ? 0.15 + 0.65 * random(4) : 0.32 + random(4),
        width: (0.67 + random(6) * 0.68) * scale, length: (0.42 + random(7) * 0.61) * scale, light: plain ? 0.96 : 1.46 });
    }
    for (const [dx, dz] of SIDES) {
      if (!air(x + dx, y, z + dz)) continue;
      const side = hashTextureCell(h, dx, dz);
      if (unit(side) > (plain ? 0.63 : willow ? 0.54 : 0.42)) continue;
      const jitter = ((side >> 6) & 255) / 255;
      let length = willow ? 0.94 + jitter * 1.85 : 0.62 + jitter * 0.7;
      if (willow) {
        if (!air(x + dx, y - 1, z + dz)) length = 0.86;
        else if (!air(x + dx, y - 2, z + dz)) length = Math.min(1.8, length);
      }
      // On vertical hedges the player sees the ends of horizontal ribbons
      // as crosses. Fan the tips toward the sky or let them trail down.
      const tilt = plain ? ((side & 32) ? 0.52 : 2.24) + random(9) * 0.38 :
        willow ? Math.PI - 0.23 : 0.92 + random(9) * 1.3;
      sprigs.push({ x: x + 0.5 + dx * 0.45, y: y + (willow ? 0.88 : 0.25 + jitter * 0.4), z: z + 0.5 + dz * 0.45,
        tile: leaf + (side & 3), yaw: Math.atan2(dx, dz) + (jitter - 0.5) * 0.84,
        tilt, width: (0.74 + jitter * 0.66) * scale,
        length: length * scale, light: plain ? (sky ? 0.83 : 0.46) : (sky ? 1.3 : 0.81) });
    }
    if (bush || y <= 0 || blocks[i - layer] !== BLOCK.air) continue;
    let room = 1;
    while (room < 5 && y > room && blocks[i - (room + 1) * layer] === BLOCK.air) room++;
    if (room >= 2 && random(17) < 0.09) {
      // Keep the flutter inside the clear column. The shader pins the start
      // and eases the last few centimeters away just above the landing.
      leaves.push({ x: x + 0.5, y, z: z + 0.5, drop: room - 0.14, phase: random(18),
        tint: willow ? 0x7ee6b1 : ash ? 0xff8926 : plain ? 0x9abe51 : 0xe6e462 });
    }
    if (plain) continue;
    if (willow) {
      if (random(12) < 0.26) continue;
      const length = Math.min(room - 0.04, 1.1 + random(3) * 2.76);
      sprigs.push({ x: u, y: y + 0.12, z: v, yaw, tilt: Math.PI, tile: SPRIG.willow + tile, length,
        width: 0.53 + random(4) * 0.67, light: 0.72 + random(6) * 0.53 });
      if (length > 1.4 && random(8) < 0.71) {
        sparks.push({ x: u, y: y + 0.09 - length * 0.93, z: v, type: "dew", phase: random(10) });
      }
    } else if (random(12) < (ash ? 0.22 : 0.21)) {
      const size = (ash ? 0.42 : 0.28) * (0.78 + random(14) * 0.42);
      const stem = Math.min(room - size - 0.08, ash ? 0.25 + random(13) * 1.05 : 0.1 + random(13) * 0.24);
      // Leave room to swing beside an adjacent solid block.
      (ash ? pods : apples).push({ x: x + 0.31 + random(1) * 0.38, y: y - stem - size / 2,
        z: z + 0.31 + random(2) * 0.38, stem, size, phase: random(15) });
    }
  }
  return details;
}
