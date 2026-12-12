import { BLOCK } from "./blocks";
import { getBlockFromMeshKey } from "./blockColors";
import {
  BLOCK_TEXTURE_CORNER_MASK_COUNT,
  BLOCK_TEXTURE_INTERIOR_ALTERNATIVE_COUNT,
  getConnectedBlockTextureVariant
} from "./blockTextureSelection";

export const BLOCK_TEXTURE_TILE_SIZE_PX = 32;
export const BLOCK_TEXTURE_VARIANTS_PER_BASE_TILE = BLOCK_TEXTURE_CORNER_MASK_COUNT * BLOCK_TEXTURE_INTERIOR_ALTERNATIVE_COUNT;

export const BLOCK_TEXTURE_TILE = {
  grassTop: 0,
  grassSide: 1,
  dirt: 2,
  stone: 3,
  sand: 4,
  ember: 5,
  rubble: 6,
  woodSide: 7,
  woodTop: 8,
  leaves: 9,
  mossTop: 10,
  mossSide: 11,
  bush: 12,
  lamp: 13,
  honeyOak: 14,
  rainWillow: 15,
  lanternAsh: 16
} as const;

export const BLOCK_TEXTURE_BASE_TILE_COUNT = Object.keys(BLOCK_TEXTURE_TILE).length;
export const BLOCK_TEXTURE_TILE_COUNT = BLOCK_TEXTURE_BASE_TILE_COUNT * BLOCK_TEXTURE_VARIANTS_PER_BASE_TILE;
export const BLOCK_TEXTURE_ATLAS_COLUMNS = 32;
export const BLOCK_TEXTURE_ATLAS_ROWS = Math.ceil(BLOCK_TEXTURE_TILE_COUNT / BLOCK_TEXTURE_ATLAS_COLUMNS);
export const BLOCK_TEXTURE_ATLAS_CSS_SIZE = `${BLOCK_TEXTURE_ATLAS_COLUMNS * 100}% ${BLOCK_TEXTURE_ATLAS_ROWS * 100}%`;

export type BlockTextureBaseTileId = (typeof BLOCK_TEXTURE_TILE)[keyof typeof BLOCK_TEXTURE_TILE];
export type BlockTextureTileId = number;

type MeshNumberBuffer = number[];
type FaceNormal = readonly [number, number, number];
type QuadCorner = readonly [number, number, number];

// CPU reference for the fragment selector; mesh attributes still carry only the
// base family so one greedy quad may cover arbitrarily many world-meter cells.
// facePlane is the world coordinate along the dominant normal axis, without
// its sign flipped for a negative normal. See blockTextureAtlas.ts.
export function getBlockTextureTileId(
  meshKey: number,
  normal: FaceNormal,
  worldU: number,
  worldV: number,
  facePlane = 0
): BlockTextureTileId {
  const baseTile = getBlockTextureBaseTileId(meshKey, normal);
  if (baseTile >= BLOCK_TEXTURE_TILE.honeyOak && baseTile <= BLOCK_TEXTURE_TILE.lanternAsh) {
    const [x, y, z] = normal.map(Math.abs);
    const plane = Math.floor(facePlane + 0.5) + (y >= Math.max(x, z) ? 73 : x >= z ? 131 : 0);
    worldU += 19 * plane;
    worldV -= 7 * plane;
  }
  const variant = getConnectedBlockTextureVariant(baseTile, worldU, worldV);
  return baseTile * BLOCK_TEXTURE_VARIANTS_PER_BASE_TILE + variant;
}

export function getBlockTextureAtlasCssPosition(tileId: BlockTextureTileId): string {
  const column = tileId % BLOCK_TEXTURE_ATLAS_COLUMNS;
  const row = Math.floor(tileId / BLOCK_TEXTURE_ATLAS_COLUMNS);
  // CSS percentages position over the image's remaining size, not its width.
  return `${column / (BLOCK_TEXTURE_ATLAS_COLUMNS - 1) * 100}% ${row / (BLOCK_TEXTURE_ATLAS_ROWS - 1) * 100}%`;
}

export function getBlockTextureBaseTileId(meshKey: number, normal: FaceNormal): BlockTextureBaseTileId {
  const block = getBlockFromMeshKey(meshKey);

  if (block === BLOCK.grass) {
    if (normal[1] > 0.5) return BLOCK_TEXTURE_TILE.grassTop;
    if (normal[1] < -0.5) return BLOCK_TEXTURE_TILE.dirt;
    return BLOCK_TEXTURE_TILE.grassSide;
  }

  if (block === BLOCK.wood) {
    return Math.abs(normal[1]) > 0.5 ? BLOCK_TEXTURE_TILE.woodTop : BLOCK_TEXTURE_TILE.woodSide;
  }

  if (block === BLOCK.leaves) return BLOCK_TEXTURE_TILE.leaves;
  if (block === BLOCK.honeyOak) return BLOCK_TEXTURE_TILE.honeyOak;
  if (block === BLOCK.rainWillow) return BLOCK_TEXTURE_TILE.rainWillow;
  if (block === BLOCK.lanternAsh) return BLOCK_TEXTURE_TILE.lanternAsh;
  if (block === BLOCK.moss) {
    if (normal[1] > 0.5) return BLOCK_TEXTURE_TILE.mossTop;
    if (normal[1] < -0.5) return BLOCK_TEXTURE_TILE.dirt;
    return BLOCK_TEXTURE_TILE.mossSide;
  }
  if (block === BLOCK.bush) return BLOCK_TEXTURE_TILE.bush;
  if (block === BLOCK.lamp) return BLOCK_TEXTURE_TILE.lamp;
  if (block === BLOCK.dirt) return BLOCK_TEXTURE_TILE.dirt;
  if (block === BLOCK.stone) return BLOCK_TEXTURE_TILE.stone;
  if (block === BLOCK.sand) return BLOCK_TEXTURE_TILE.sand;
  if (block === BLOCK.ember) return BLOCK_TEXTURE_TILE.ember;
  if (block === BLOCK.rubble) return BLOCK_TEXTURE_TILE.rubble;

  return BLOCK_TEXTURE_TILE.stone;
}

export function appendBlockTextureQuadAttributes(
  uvs: MeshNumberBuffer,
  textureTiles: MeshNumberBuffer,
  meshKey: number,
  normal: FaceNormal,
  corners: readonly QuadCorner[]
): void {
  const baseTileId = getBlockTextureBaseTileId(meshKey, normal);

  // UVs are derived from world-space face axes, not quad-local 0..1 corners.
  // That keeps greedy-meshed terrain faces tiled per meter instead of stretching
  // one giant texture across a combined run of blocks. The shader chooses the
  // per-meter variant from those same world UVs, which keeps visual noise
  // without forcing the greedy mesher to split faces by block variant.
  for (const corner of corners) {
    const [u, v] = getWorldFaceUv(normal, corner);
    uvs.push(u, v);
    textureTiles.push(baseTileId);
  }
}

function getWorldFaceUv(normal: FaceNormal, corner: QuadCorner): readonly [number, number] {
  const absX = Math.abs(normal[0]);
  const absY = Math.abs(normal[1]);
  const absZ = Math.abs(normal[2]);

  if (absY >= absX && absY >= absZ) {
    return [corner[0], corner[2]];
  }

  if (absX >= absZ) {
    return [corner[2], corner[1]];
  }

  return [corner[0], corner[1]];
}
