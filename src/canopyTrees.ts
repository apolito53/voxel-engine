import { BLOCK, type CanopyBlock } from "./blocks";
import { hashTextureCell } from "./blockTextureSelection";

// The entire crown is generated from the root, then clipped into each receiving
// chunk. Neither loaded neighbors nor the order of worker jobs can affect it.
export const CANOPY_REACH = 6;
export const CANOPY_HEIGHT = 12;

export type TreeVoxel = {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly block: CanopyBlock | typeof BLOCK.wood;
};

type Point = readonly [number, number, number];

export function growCanopyTree(species: CanopyBlock, seed: number): TreeVoxel[] {
  let step = 0;
  const roll = (limit: number) => hashTextureCell(seed, ++step, 0x54af) % limit;
  const turn = roll(4);
  const mirror = roll(2) === 0 ? -1 : 1;
  const cells = new Map<number, TreeVoxel>();
  const key = (x: number, y: number, z: number) => (x + 8) + 16 * (z + 8 + 16 * y);
  function put(x: number, y: number, z: number, block: TreeVoxel["block"]): void {
    const index = key(x, y, z);
    if (block === BLOCK.wood || !cells.has(index)) cells.set(index, { x, y, z, block });
  }

  // Travel one axis at a time so elbows are joined by faces, even in an
  // ascending branch. Wood wins wherever a later bough enters an earlier tuft.
  function limb(start: Point, ...points: Point[]): void {
    let [x, y, z] = start;
    put(x, y, z, BLOCK.wood);
    for (const [u, v, w] of points) {
      while (x !== u || y !== v || z !== w) {
        if (y !== v) {
          y += Math.sign(v - y);
          put(x, y, z, BLOCK.wood);
        }
        if (x !== u) {
          x += Math.sign(u - x);
          put(x, y, z, BLOCK.wood);
        }
        if (z !== w) {
          z += Math.sign(w - z);
          put(x, y, z, BLOCK.wood);
        }
      }
    }
  }

  function crown([x, y, z]: Point, rx: number, ry: number, rz: number): void {
    const salt = seed ^ key(x, y, z);
    for (let dz = -Math.floor(rz); dz <= rz; dz++) {
      for (let dy = -Math.floor(ry); dy <= ry; dy++) {
        for (let dx = -Math.floor(rx); dx <= rx; dx++) {
          const d = (dx / rx) ** 2 + (dy / ry) ** 2 + (dz / rz) ** 2;
          // A dense heart with an irregular margin and an occasional notch.
          const jitter = (hashTextureCell(dx, dz, salt + dy) & 255) / 255;
          if (d < 0.76 + jitter * 0.57) put(x + dx, y + dy, z + dz, species);
        }
      }
    }
  }

  if (species === BLOCK.honeyOak) {
    const h = 5 + roll(3);
    limb([0, 1, 0], [0, h, 0]);
    // A high central lobe and four arms. Stagger their forks and vary the
    // radius independently so the lower edge never becomes a level skirt.
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const reach = 2 + roll(2);
      const offset = roll(3) - 1;
      const tip: Point = [dx * reach + dz * offset, h - 1 + roll(2), dz * reach - dx * offset];
      limb([0, h - 2, 0], [dx, h - 2, dz], tip);
      crown([tip[0], tip[1] + 1, tip[2]], 2 + roll(3) * 0.25, 1.5 + roll(3) * 0.23, 2.3);
    }
    crown([roll(3) - 1, h + 2, 0], 2.6, 1.6 + roll(2) * 0.5, 2.45);
  } else if (species === BLOCK.rainWillow) {
    const h = 7 + roll(3);
    limb([0, 1, 0], [0, h - 2, 0], [1, h - 2, 0], [1, h, 0]);
    for (const [x, z] of [[-2, 0], [0, 2], [2, 0], [0, -2]]) {
      const tip: Point = [x, h - 1 + roll(2), z];
      limb([0, h - 3, 0], tip);
      crown(tip, 1.6 + roll(2) * 0.45, 1.75, 1.65 + roll(2) * 0.4);
      // Low cuffs carry the longer, non-solid curtains below the canopy.
      if (roll(3) === 1) crown([x * 1.5, tip[1] - 1, z * 1.5], 1.3, 1.23, 1.4);
    }
    crown([0, h, 0], 2.4, 2.3, 2.5);
    crown([1, h + 1, 0], 1.4, 1.35, 1.4);
  } else {
    const h = 7 + roll(3);
    // An S-shaped leader, low crooked fork, and wind-swept, separated shelves.
    limb([0, 1, 0], [0, 2, 0], [1, 2, 0], [1, 5, 0], [0, 5, 0],
      [0, h, 0], [1, h, 0], [2, h, 0]);
    const low: Point = [-3, 3 + roll(2), 1];
    limb([0, 2, 0], [-1, 2, 0], low);
    crown(low, 2.15, 1.13, 1.68);
    const right: Point = [3, h - 4, -1];
    limb([1, 3, 0], [2, 3, 0], right);
    crown([3, right[1] + 1, -1], 2.28, 1.2, 1.86);
    const left: Point = [-2, h - 1, -1 - roll(2)];
    limb([0, h - 2, 0], [-1, h - 2, 0], left);
    crown(left, 2.16, 1.26, 1.8);
    crown([2, h + 1, 0], 3.1, 1.24, 2.1);
    crown([roll(2), h, 1], 1.86, 1.31, 1.54);
  }

  // Sampled margins can leave a single floating pixel. Keep only the root's
  // face-connected component. Rotate the tree, never the artwork on a face.
  const queue = [key(0, 1, 0)];
  const result: TreeVoxel[] = [];
  for (let i = 0; i < queue.length; i++) {
    const index = queue[i];
    const cell = cells.get(index);
    if (!cell) continue;
    cells.delete(index);
    const x = cell.x * mirror;
    const z = cell.z;
    result.push({
      x: turn === 0 ? x : turn === 1 ? -z : turn === 2 ? -x : z,
      z: turn === 0 ? z : turn === 1 ? x : turn === 2 ? -z : -x,
      y: cell.y, block: cell.block
    });
    queue.push(index - 1, index + 1, index - 16, index + 16, index - 256, index + 256);
  }
  return result;
}
