import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as THREE from "three";
import { runAdminCommand } from "../src/adminCommands";
import { findBirdTreePerch } from "../src/birdTreePerches";
import { BLOCK, BLOCKS, PLACEABLE_BLOCKS, isBlockOpaque } from "../src/blocks";
import { BLOCK_TEXTURE_TILE, getBlockTextureBaseTileId, getBlockTextureTileId } from "../src/blockTextureTiles";
import { collectCanopyDetails, fruitArm, podLight, podPosition, SPRIG } from "../src/canopyDetails";
import sheet from "../src/assets/canopy-sprigs.json";
import { normalizeTimeOfDay } from "../src/dayNightCycle";
import { CanopyRenderer } from "../src/canopyRenderer";
import { CANOPY_HEIGHT, CANOPY_REACH, growCanopyTree } from "../src/canopyTrees";
import { buildChunkGenerateJob } from "../src/chunkJobs";
import { createMemorySaveDatabase, createNullChunkStorage, createWorldRegistry } from "../src/chunkStorage";
import { LANTERN_REACH_SEED, LANTERN_REACH_SPAWN, LANTERN_REACH_TIME, REACH_TREES } from "../src/lanternReach";
import { LocalLightRenderer } from "../src/localLightRenderer";
import { LAMP_LIGHT_DEFINITION, selectNearestLocalLightSources } from "../src/localLights";
import { QUALITY_PRESETS } from "../src/qualityPresets";
import { prepareLinearPrograms } from "../src/sunGlare";
import { createTerrainContext, generateChunkBlocks, getTerrainHeight, SUPERFLAT_WORLD_SEED } from "../src/terrain";
import { isBlockLightOpaque, getBlockLightEmission } from "../src/voxelBlockLight";
import { CHUNK_SIZE, WORLD_HEIGHT } from "../src/voxelConstants";
import { VoxelWorld } from "../src/world";

const species = [BLOCK.honeyOak, BLOCK.rainWillow, BLOCK.lanternAsh] as const;

function plantedWorld() {
  const world = new VoxelWorld({ seed: SUPERFLAT_WORLD_SEED });
  world.ensureChunksAround(0, 0, 1);
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(0.5, 7, 0.5);
  const changes: { x: number; y: number; z: number }[] = [];
  const run = (command: string) => runAdminCommand({
    isWorldActive: () => true, getWorld: () => world, getCamera: () => camera,
    createSuperflatWorld: async () => {}, noteActivity: () => {},
    onTerrainCellChanged: cell => changes.push(cell)
  }, command);
  return { world, run, changes };
}

export const canopyTests = [
  {
    name: "legacy saved worlds retain the pre-canopy terrain fingerprints, including negative chunks",
    run() {
      const hashes = {
        varied: "a226a244cdbf59e66a9597ea4ee6fbf5d5ca7f18a824f74cfb4abfd4d1ef560c",
        "floating-islands": "35f217d960cf0ff78fc0026a1567349f3dfbca6b71d595a29877781c6f890924",
        classic: "fa5bde1c3de74f3af487d21323551ab5bf2229b7c0b598061d3c073f4f3e902f"
      };
      for (const profile of ["varied", "floating-islands", "classic"] as const) {
        const terrain = createTerrainContext("tree-test-forest", profile);
        const hash = createHash("sha256");
        for (let cz = -4; cz <= 4; cz++) for (let cx = -4; cx <= 4; cx++) {
          hash.update(generateChunkBlocks(cx, cz, terrain));
        }
        assert.equal(hash.digest("hex"), hashes[profile], profile);
      }
    }
  },
  {
    name: "world registry preserves the unseeded classic default and recovers orphaned classic snapshots",
    async run() {
      const db = createMemorySaveDatabase();
      await db.putWorld({ id: "default", name: "Default World", seed: "", terrainProfile: "classic",
        createdAt: 17, updatedAt: 21 });
      const old = await db.getWorld("default");
      const registry = await createWorldRegistry(db);
      assert.deepEqual(await registry.getActiveWorld(), old);
      const orphaned = createMemorySaveDatabase();
      const edits = generateChunkBlocks(-2, 1, createTerrainContext());
      edits[4] = BLOCK.lamp;
      await orphaned.saveChunk("default", "-2,1", edits);
      const recovered = await (await createWorldRegistry(orphaned)).getActiveWorld();
      assert.equal(recovered.seed, "");
      assert.equal(recovered.terrainProfile, "classic");
      assert.equal(recovered.treeGeneration, "legacy");
      assert.deepEqual(await orphaned.loadChunk("default", "-2,1"), edits);
    }
  },
  {
    name: "world canopy starter grows all three species from the ordinary seed and keeps player edits on reopen",
    async run() {
      const db = createMemorySaveDatabase(), registry = await createWorldRegistry(db);
      const starter = await registry.getActiveWorld();
      const terrain = createTerrainContext(starter.seed, starter.terrainProfile, starter.treeGeneration);
      const crowns = new Set<number>();
      for (const x of [-1, 0]) for (const z of [-2, -1]) {
        const blocks = generateChunkBlocks(x, z, terrain);
        for (const id of species) if (blocks.includes(id)) crowns.add(id);
      }
      assert.equal(crowns.size, 3);
      const pose = { feetPosition: { x: 2, y: 56, z: -4 }, yaw: 1, pitch: 0.1 };
      await registry.updatePlayerState(starter.id, pose);
      const reopened = await createWorldRegistry(db);
      assert.equal((await reopened.listWorlds()).length, 1);
      assert.deepEqual((await reopened.getActiveWorld()).playerState?.feetPosition, pose.feetPosition);
    }
  },
  {
    name: "world registry keeps the tree generator on the save and starts only new Lantern Reach at sunset",
    async run() {
      const db = createMemorySaveDatabase(), registry = await createWorldRegistry(db);
      const reach = await registry.createWorld("Dusk", LANTERN_REACH_SEED, "floating-islands");
      assert.equal(reach.treeGeneration, "canopy");
      assert.equal(reach.dayNightState?.timeOfDay, normalizeTimeOfDay(LANTERN_REACH_TIME));
      assert.equal((await registry.getActiveWorld()).treeGeneration, "canopy");
      const normal = await registry.createWorld("Meadow", LANTERN_REACH_SEED, "varied");
      assert.equal(normal.treeGeneration, "canopy");
      assert.notEqual(normal.dayNightState?.timeOfDay, LANTERN_REACH_TIME);
      for (const seed of ["classic-save", SUPERFLAT_WORLD_SEED]) {
        const legacy = await registry.createWorld("Existing", seed, "classic");
        assert.equal(legacy.treeGeneration, "legacy");
      }
      const old = { ...reach, id: "existing" };
      delete old.treeGeneration;
      await db.putWorld(old);
      assert.equal((await db.getWorld(old.id))?.treeGeneration, "legacy");
      const scene = new THREE.Scene();
      const world = new VoxelWorld({ seed: reach.seed, terrainProfile: reach.terrainProfile, treeGeneration: reach.treeGeneration });
      assert.equal(world.ensureChunk(0, -1).blocks.includes(BLOCK.honeyOak), true);
      await world.switchStorage(createNullChunkStorage(), scene, old.seed, old.terrainProfile);
      assert.equal(world.terrain.treeGeneration, "legacy");
      assert.equal(world.ensureChunk(0, -1).blocks.includes(BLOCK.honeyOak), false);
      world.dispose(scene);
    }
  },
  {
    name: "chunk generation keeps all three crowns deterministic in worker caches across both generator versions",
    run() {
      for (const profile of ["varied", "floating-islands"] as const) {
        const seed = "tree-test-forest";
        const terrain = createTerrainContext(seed, profile, "canopy");
        const found = new Set<number>();
        for (let cx = -4; cx <= 4; cx++) for (let cz = 4; cz >= -4; cz--) {
          const blocks = generateChunkBlocks(cx, cz, terrain);
          assert(!blocks.includes(BLOCK.leaves));
          for (const id of species) if (blocks.includes(id)) found.add(id);
          if (cz !== 0) continue;
          const job = { seed, terrainProfile: profile, cx, cz, requestId: 45 };
          for (const generation of ["legacy", "canopy", "legacy"] as const) {
            const result = buildChunkGenerateJob({ ...job, treeGeneration: generation });
            assert.deepEqual(result.blocks, generation === "canopy" ? blocks :
              generateChunkBlocks(cx, cz, createTerrainContext(seed, profile)));
          }
        }
        assert.deepEqual(found, new Set(species));
      }
    }
  },
  {
    name: "terrain generation joins each canopy to its root within the chunk search bounds",
    run() {
      for (const id of species) {
        const shapes = new Set<string>();
        for (let seed = 0; seed < 96; seed++) {
          const cells = growCanopyTree(id, seed);
          const seen = new Set<string>();
          const key = (x: number, y: number, z: number) => [x, y, z].join(",");
          const root = cells[0];
          assert(root.x === 0 && root.y === 1 && root.z === 0 && root.block === BLOCK.wood);
          for (const { x, y, z, block } of cells) {
            assert(Math.max(Math.abs(x), Math.abs(z)) <= CANOPY_REACH && y >= 1 && y <= CANOPY_HEIGHT);
            assert(block === BLOCK.wood || block === id);
            assert(!seen.has(key(x, y, z)));
            if (seen.size) assert([1, -1].some(d => seen.has(key(x + d, y, z)) ||
              seen.has(key(x, y + d, z)) || seen.has(key(x, y, z + d))), "disconnected limb or crown");
            seen.add(key(x, y, z));
          }
          shapes.add([...seen].sort().join("/"));
        }
        assert(shapes.size > 80, "species must have varied silhouettes");
      }
    }
  },
  {
    name: "floating-islands terrain gives Lantern Reach walkable bridges and seamless, intact crowns",
    run() {
      const world = new VoxelWorld({ seed: LANTERN_REACH_SEED, terrainProfile: "floating-islands", treeGeneration: "canopy" });
      world.ensureChunksAround(0, 0, 2);
      const start = LANTERN_REACH_SPAWN.feetPosition;
      const queue = [[Math.floor(start.x), Math.floor(start.z)]];
      const height = (x: number, z: number) => getTerrainHeight(x, z, world.terrain);
      assert.equal(height(queue[0][0], queue[0][1]) + 1, start.y);
      const visited = new Set<string>();
      for (let i = 0; i < queue.length; i++) {
        const [x, z] = queue[i];
        if (visited.has(x + "," + z)) continue;
        visited.add(x + "," + z);
        for (const [u, v] of [[x + 1, z], [x - 1, z], [x, z - 1], [x, z + 1]]) {
          const y = height(u, v);
          if (Math.abs(y - height(x, z)) > 1 || Math.abs(u) > 26 || Math.abs(v) > 26) continue;
          if (world.isSolid(u, y, v) && !world.isSolid(u, y + 1, v) && !world.isSolid(u, y + 2, v)) queue.push([u, v]);
        }
      }
      for (const tree of REACH_TREES) {
        assert.equal(height(tree.x, tree.z), tree.y);
        assert([1, -1].some(dx => visited.has((tree.x + dx) + "," + tree.z)), "path to trunk is blocked");
        for (const cell of growCanopyTree(tree.species, tree.seed)) {
          assert.equal(world.getBlock(tree.x + cell.x, tree.y + cell.y, tree.z + cell.z), cell.block);
        }
      }
    }
  },
  {
    name: "block texture new leaves retain build, support, light and bird perch behavior",
    run() {
      for (const [i, block] of species.entries()) {
        assert(PLACEABLE_BLOCKS.includes(block) && BLOCKS[block].solid);
        assert.equal(BLOCKS[block].health, BLOCKS[BLOCK.leaves].health);
        assert.equal(isBlockOpaque(block), false);
        assert.equal(isBlockLightOpaque(block, 3), false);
        assert.equal(getBlockLightEmission(block), 0);
        assert.equal(getBlockTextureBaseTileId(block, [1, 0, 0]),
          [BLOCK_TEXTURE_TILE.honeyOak, BLOCK_TEXTURE_TILE.rainWillow, BLOCK_TEXTURE_TILE.lanternAsh][i]);
        assert.deepEqual(findBirdTreePerch({
          isColumnLoaded: () => true, getTopBlock: () => ({ block, y: 7 }), getCellCollisionBoxes: () => null
        }, -1, 0), { x: -0.5, y: 8, z: 0.5 });
      }
    }
  },
  {
    name: "block texture canopy joins both sides of a plane but varies gaps through consecutive layers",
    run() {
      for (const block of species) {
        const seen = new Set<number>();
        for (let plane = -32; plane <= 32; plane++) {
          const tile = getBlockTextureTileId(block, [0, 0, 1], -16, 7, plane);
          assert.equal(tile, getBlockTextureTileId(block, [0, 0, -1], -16, 7, plane));
          assert.equal(tile, getBlockTextureTileId(block, [0, 1, 0], -16, 7, plane - 73));
          assert.equal(tile, getBlockTextureTileId(block, [1, 0, 0], -16, 7, plane - 131));
          seen.add(tile);
        }
        assert(seen.size > 26);
      }
      assert.equal(getBlockTextureTileId(BLOCK.grass, [0, 1, 0], 8, 7, 9),
        getBlockTextureTileId(BLOCK.grass, [0, 1, 0], 8, 7, 10));
    }
  },
  {
    name: "block texture sprigs keep forty individual binary drawings in paired rows",
    run() {
      assert.equal(sheet.width, 8 * 32);
      assert.equal(sheet.height, 5 * 64);
      assert.equal(sheet.pixels.length, sheet.width * sheet.height);
      assert(sheet.colors.every((c, i) => (c & 255) === (i ? 255 : 0)));
      const drawings = new Set<string>();
      for (let y = 0; y < sheet.height; y += 64) for (let x = 0; x < sheet.width; x += 32) {
        const tile = Array.from({ length: 64 }, (_, row) => {
          const start = (y + row) * sheet.width + x;
          return sheet.pixels.slice(start, start + 32);
        }).join("");
        assert(tile.trim().length > 0 && tile.includes(" "));
        drawings.add(tile);
      }
      assert.equal(drawings.size, 40);
    }
  },
  {
    name: "world canopy meadows follow exposed soil, shade and edits independently of save generation",
    run() {
      const layer = CHUNK_SIZE ** 2;
      const blocks = new Uint8Array(layer * WORLD_HEIGHT);
      const fill = (y: number, block: number) => blocks.fill(block, y * layer, (y + 1) * layer);
      fill(3, BLOCK.dirt);
      fill(4, BLOCK.grass);
      const chunk = { blocks, cx: -1, cz: 0 };
      const sample = (generation: "canopy" | "legacy", seed = "sunwashed-song") => collectCanopyDetails({
        terrain: createTerrainContext(seed, "varied", generation),
        getBlock: () => BLOCK.air, getPartialBlock: () => null
      }, chunk);
      const plain = sample("canopy");
      assert.deepEqual(plain, sample("legacy"));
      assert.notDeepEqual(plain, sample("canopy", "tree-test-forest"));
      assert(plain.sprigs.length > 0 && plain.sprigs.length < layer);
      assert(plain.sprigs.every(s => s.x >= -CHUNK_SIZE && s.x < 0 && s.z >= 0 && s.z < CHUNK_SIZE));
      assert.equal(sample("legacy", SUPERFLAT_WORLD_SEED).sprigs.length, 0);
      fill(8, BLOCK.stone);
      assert.equal(sample("legacy").sprigs.length, 0);
      assert.equal(sample("legacy").sparks.length, 0);
      fill(8, BLOCK.leaves);
      const shade = sample("legacy");
      assert(shade.sprigs.some(s => s.tile >= SPRIG.fern && s.tile < SPRIG.oats));
      assert(shade.sprigs.some(s => s.tile >= SPRIG.greenLeaf && s.tile < SPRIG.fern));
      assert(shade.leaves.length && !shade.apples.length && !shade.pods.length);
      fill(8, BLOCK.bush);
      const bush = sample("canopy");
      assert(bush.sprigs.length && bush.sprigs.every(s => s.tile >= SPRIG.greenLeaf && s.tile < SPRIG.fern));
      assert(bush.sprigs.every(s => Math.abs(s.tilt - Math.PI / 2) > 0.6),
        "a straight view of a hedge must not expose end-on crossed ribbons");
      assert(!bush.apples.length && !bush.pods.length && !bush.leaves.length);
      fill(8, BLOCK.air);
      assert.deepEqual(sample("canopy"), plain);
      fill(3, BLOCK.stone);
      assert.equal(sample("canopy").sprigs.length, 0);
      fill(3, BLOCK.sand);
      fill(4, BLOCK.sand);
      const oats = sample("canopy").sprigs;
      assert(oats.length && oats.every(s => s.tile >= SPRIG.oats && s.tile < SPRIG.bells));
    }
  },
  {
    name: "world canopy leaves stop above the first obstacle and pods stay attached as they swing",
    run() {
      const world = new VoxelWorld({ seed: LANTERN_REACH_SEED, terrainProfile: "floating-islands", treeGeneration: "canopy" });
      world.ensureChunksAround(0, 0, 2);
      const batches = () => [...world.chunks.values()].map(chunk => collectCanopyDetails(world, chunk));
      const initial = batches();
      const leaf = initial.flatMap(batch => batch.leaves).find(item => item.drop > 3);
      assert(leaf);
      const x = Math.floor(leaf.x), y = leaf.y, z = Math.floor(leaf.z);
      const current = () => batches().flatMap(batch => batch.leaves)
        .find(item => item.x === leaf.x && item.y === y && item.z === leaf.z);
      world.setBlock(x, y - 3, z, BLOCK.stone);
      assert.equal(current()?.drop, 2 - 0.14);
      world.setBlock(x, y - 1, z, BLOCK.stone);
      assert.equal(current(), undefined);
      world.setBlock(x, y - 1, z, BLOCK.air);
      world.setBlock(x, y - 3, z, BLOCK.air);
      assert.deepEqual(current(), leaf);
      const pods = initial.flatMap(batch => batch.pods);
      assert(pods.length > 0);
      for (const pod of pods) {
        const arm = fruitArm(pod);
        for (const seconds of [0, 0.2, 0.9, 3, 11]) {
          const p = podPosition(pod, seconds);
          assert(Math.abs(Math.hypot(p.x - pod.x, p.y - pod.y - arm, p.z - pod.z) - arm) < 1e-10);
          assert.equal(world.getBlock(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)), BLOCK.air);
        }
      }
    }
  },
  {
    name: "admin tree planting checks the entire space before writing and emits ordinary terrain edits",
    run() {
      for (const [i, name] of ["oak", "willow", "ash"].entries()) {
        const { world, run, changes } = plantedWorld();
        assert(run("spawn tree " + name).ok);
        assert.equal(world.getBlock(0, 5, -9), BLOCK.wood);
        assert(changes.some(({ x, y, z }) => world.getBlock(x, y, z) === species[i]));
        const branch = changes.find(({ x }) => x < 0);
        assert(branch);
        const blocked = plantedWorld();
        blocked.world.setBlock(branch.x, branch.y, branch.z, BLOCK.lamp);
        assert(!blocked.run("spawn tree " + name).ok);
        assert.equal(blocked.changes.length, 0);
        assert.equal(blocked.world.getBlock(0, 5, -9), BLOCK.air);
        assert.equal(blocked.world.getBlock(branch.x, branch.y, branch.z), BLOCK.lamp);
        assert(!run("spawn tree " + name).ok);
      }
      const missing = plantedWorld();
      missing.world.chunks.delete(missing.world.key(-1, -1));
      assert(!missing.run("spawn tree willow").ok);
      assert(!missing.run("spawn tree pine").ok);
      assert.equal(missing.changes.length, 0);
      assert(missing.run("spawn pillar lantern-ash 2").ok);
      assert.equal(missing.world.getBlock(0, 5, -5), BLOCK.lanternAsh);
    }
  },
  {
    name: "world canopy details follow live cuts, terrain restoration, clock, streaming and resource lifetime",
    run() {
      const { world, run } = plantedWorld();
      assert(run("spawn tree ash").ok);
      const scene = new THREE.Scene();
      const material = new THREE.MeshBasicMaterial();
      const renderer = new CanopyRenderer(scene);
      const eye = new THREE.Vector3(0, 8, 0);
      for (const chunk of world.chunks.values()) scene.add(chunk.rebuildMesh(world, material));
      const tick = (day: number, preset = QUALITY_PRESETS.normal) => renderer.update(world, eye, 1 / 60, day, preset);
      assert.equal(tick(1).length, 0);
      const first = renderer.getStats();
      assert(first.pods > 0 && first.sprigs > 0);
      assert(tick(0).length > 0);
      assert.equal(renderer.getStats().uploads, first.uploads, "the day cycle cannot rebuild detail instances");
      assert.equal(tick(0, QUALITY_PRESETS.potato).length, 0);
      assert.equal(renderer.getStats().pods, first.pods);
      tick(0);
      const pod = [...world.chunks.values()].flatMap(chunk => collectCanopyDetails(world, chunk).pods)[0];
      const x = Math.floor(pod.x), y = Math.round(pod.y + pod.stem + pod.size / 2), z = Math.floor(pod.z);
      assert.equal(world.getBlock(x, y, z), BLOCK.lanternAsh);
      const cut = world.carveBlock({
        x, y, z, point: { x: x + 0.5, y: y + 0.04, z: z + 0.5 }, normal: { x: 0, y: -1, z: 0 }, speed: 18, amount: 0.1
      });
      assert(cut && !cut.destroyed && world.getPartialBlock(x, y, z));
      tick(0);
      assert.equal(renderer.getStats().pods, first.pods - 1, "a cut anchor must lose its hanging pod before the remesh");
      world.setBlock(x, y, z, BLOCK.air);
      tick(0);
      assert.equal(renderer.getStats().pods, first.pods - 1);
      world.setBlock(x, y, z, BLOCK.lanternAsh);
      tick(0);
      assert.equal(renderer.getStats().pods, first.pods, "restoring a block must restore its deterministic fruit");
      const uploads = renderer.getStats().uploads;
      for (const chunk of world.chunks.values()) chunk.rebuildMesh(world, material);
      tick(0);
      assert.equal(renderer.getStats().uploads, uploads, "accepting the same revision must not upload the batch again");
      eye.set(512, 64, 512);
      assert.equal(tick(0).length, 0);
      assert.equal(renderer.getStats().pods, 0);
      eye.set(0, 8, 0);
      assert(tick(0).length > 0);
      renderer.clear();
      assert.equal(renderer.getStats().batches, 0);
      const owned = scene.children.filter(obj => obj instanceof THREE.InstancedMesh);
      assert(owned.length > 0 && owned.every(mesh => !mesh.visible));
      let disposed = 0;
      for (const mesh of owned) mesh.addEventListener("dispose", () => disposed++);
      renderer.dispose();
      assert.equal(disposed, owned.length);
      assert(!scene.children.some(mesh => owned.includes(mesh)));
      world.dispose(scene);
      material.dispose();
    }
  },
  {
    name: "sun glare foliage preparation compiles both views and releases the temporary target even on failure",
    run() {
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
      const foliage = new CanopyRenderer(scene);
      const terrain = new THREE.MeshStandardMaterial();
      const calls: THREE.Object3D[] = [];
      let target: THREE.WebGLRenderTarget | null = null, disposals = 0;
      const renderer = {
        getRenderTarget: () => target,
        setRenderTarget(next: THREE.WebGLRenderTarget | null) {
          target = next;
          target?.addEventListener("dispose", () => disposals++);
        },
        compile(obj: THREE.Object3D, view: THREE.Camera, lights?: THREE.Scene | null) {
          assert.equal(view, camera);
          assert.equal(lights, scene);
          calls.push(obj);
          return new Set<THREE.Material>();
        }
      };
      foliage.prepare(renderer, camera, terrain);
      const count = calls.length;
      assert.equal(count, scene.children.length + 1);
      assert.equal(disposals, 0);
      prepareLinearPrograms(renderer, () => foliage.prepare(renderer, camera, terrain));
      assert.equal(calls.length, count * 2);
      assert.deepEqual(calls.slice(0, count).map(obj => (obj as THREE.Mesh).material),
        calls.slice(count).map(obj => (obj as THREE.Mesh).material));
      assert.equal(renderer.getRenderTarget(), null);
      assert.equal(disposals, 1);
      assert.throws(() => prepareLinearPrograms(renderer, () => foliage.prepare({
        ...renderer, compile() { throw Error("interrupted"); }
      }, camera, terrain)), /interrupted/);
      assert.equal(renderer.getRenderTarget(), null);
      assert.equal(disposals, 2);
      terrain.dispose();
      foliage.dispose();
    }
  },
  {
    name: "local light lanterns stagger at sunset and relinquish every proxy to placed Lamps",
    run() {
      assert.equal(podLight(1, 0), 0);
      assert.equal(podLight(0, 1), 1);
      assert(podLight(0.7, 0) > podLight(0.7, 1));
      const scene = new THREE.Scene(), pool = new LocalLightRenderer(scene);
      const preset = { ...QUALITY_PRESETS.normal, localLightPointProxyCapacity: 2 };
      const pods = [{ x: 3, y: 8, z: -5, intensity: 8 }, { x: 9, y: 7, z: 4, intensity: 6 }];
      pool.update([], preset, pods);
      assert.equal(pool.getStats().sourceCount, 0);
      assert.equal(pool.getStats().podPointLights, 2);
      const lights = scene.children.filter((obj): obj is THREE.PointLight => obj instanceof THREE.PointLight);
      assert.equal(lights.length, 2);
      assert.equal(lights[0].intensity, 8);
      assert(!lights.some(light => light.castShadow));
      const lamps = selectNearestLocalLightSources([0, 1, 2].map(x => ({ x, y: 0, z: 0, block: BLOCK.lamp })),
        { x: 0, y: 0, z: 0 }, 10);
      pool.update(lamps.slice(0, 1), preset, pods);
      assert.equal(pool.getStats().sourceCount, 1);
      assert.equal(pool.getStats().podPointLights, 1);
      assert.equal(pool.getStats().activePointLights, 2);
      assert.equal(lights[0].color.getHex(), LAMP_LIGHT_DEFINITION.color);
      assert.equal(lights[1].intensity, 8);
      assert.equal(pool.getStats().blockLightOnlySources, 0);
      pool.update(lamps, preset, pods);
      assert.equal(pool.getStats().podPointLights, 0);
      assert(lights.every(light => light.color.getHex() === LAMP_LIGHT_DEFINITION.color));
      assert.equal(pool.getStats().blockLightOnlySources, 1);
      pool.update([], preset);
      assert(lights.every(light => light.intensity === 0));
      pool.dispose();
    }
  }
];
