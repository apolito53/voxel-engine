import * as THREE from "three";
import { collectCanopyDetails, fruitArm, podLight, podPosition, type CanopyDetails, type Fruit } from "./canopyDetails";
import { createFruitMesh, createLooseLeafMesh, createSparkMesh, createSprigMesh } from "./canopyMeshes";
import type { Chunk } from "./chunk";
import type { CanopyLight } from "./localLightRenderer";
import { smoothstep } from "./math";
import type { QualityPreset } from "./qualityPresets";
import { CHUNK_SIZE } from "./voxelConstants";
import type { VoxelWorld } from "./world";

type Batch = {
  revision: number;
  details: CanopyDetails;
  distance: number;
};
type Mesh = THREE.InstancedMesh<THREE.BufferGeometry, THREE.Material>;
type ShaderCompiler = Pick<THREE.WebGLRenderer, "compile" | "getRenderTarget" | "setRenderTarget">;

const distanceSquared = (a: THREE.Vector3 | Fruit, b: Fruit) =>
  (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2;

const populated = (d: CanopyDetails) => d.sprigs.length + d.apples.length + d.pods.length + d.sparks.length + d.leaves.length > 0;

export class CanopyRenderer {
  private readonly uniforms = { seconds: { value: 0 }, day: { value: 1 } };
  private readonly sprigs = createSprigMesh(4608, this.uniforms);
  private readonly apples = createFruitMesh(false, 384, this.uniforms);
  private readonly lanterns = createFruitMesh(true, 384, this.uniforms);
  private readonly sparks = createSparkMesh(1024, this.uniforms);
  private readonly leaves = createLooseLeafMesh(192, this.uniforms);
  private readonly meshes = [this.sprigs, this.apples, this.lanterns, this.sparks, this.leaves];
  private readonly active = new Map<Chunk, Batch>();
  private readonly transform = new THREE.Object3D();
  private readonly leafTint = new THREE.Color();
  private readonly pods: Fruit[] = [];
  private readonly lightAnchors: Fruit[] = [];
  private readonly lights: CanopyLight[] = [];
  private centerX = NaN;
  private centerZ = NaN;
  private limit = 0;
  private uploads = 0;

  constructor(private readonly scene: THREE.Scene) {
    for (const mesh of this.meshes) {
      mesh.count = 0;
      mesh.visible = false;
      // Streaming below bounds the whole batch. Disable Three's stale cached
      // instanced bounds when the set of participating chunks changes.
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(mesh);
    }
  }

  // Start shader work while saved chunks load. Three uses a separate linear
  // output program for the sun-glare depth query. Compile both with the live
  // light count, without rendering a frame or waiting on the GPU.
  prepare(renderer: ShaderCompiler, camera: THREE.Camera, terrain: THREE.Material, glare: boolean): void {
    if (!this.leaves.instanceColor) this.leaves.setColorAt(0, this.leafTint);
    const block = new THREE.Mesh(undefined, terrain);
    const compile = () => {
      renderer.compile(block, camera, this.scene);
      for (const mesh of this.meshes) renderer.compile(mesh, camera, this.scene);
    };
    try {
      if (glare) {
        const previous = renderer.getRenderTarget();
        const target = new THREE.WebGLRenderTarget(1, 1);
        try {
          renderer.setRenderTarget(target);
          compile();
        } finally {
          renderer.setRenderTarget(previous);
          target.dispose();
        }
      }
      compile();
    } finally {
      block.geometry.dispose();
    }
  }

  update(world: VoxelWorld, eye: THREE.Vector3, seconds: number, dayFactor: number, preset: QualityPreset): readonly CanopyLight[] {
    this.uniforms.seconds.value += seconds;
    this.uniforms.day.value = dayFactor;
    const cx = Math.floor(eye.x / CHUNK_SIZE), cz = Math.floor(eye.z / CHUNK_SIZE);
    const limit = preset.localLightPointProxyCapacity === 0 ? 1152 : preset.localLightPointProxyCapacity < 8 ? 2304 : 4608;
    const radius = Math.min(5, preset.renderRadius);
    let changed = this.centerX !== cx || this.centerZ !== cz || this.limit !== limit;
    this.limit = limit;
    this.centerX = cx;
    this.centerZ = cz;
    // Revisions also cover partial masks and neighbor changes. Once the first
    // mesh is present, respond to edits immediately without scanning again
    // when an asynchronous mesh for the same revision is accepted.
    for (const batch of this.active.values()) batch.distance = Infinity;
    for (let dz = -radius; dz <= radius; dz++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const distance = dx * dx + dz * dz;
        if (distance > radius * radius) continue;
        const chunk = world.getChunk(cx + dx, cz + dz);
        if (!chunk?.mesh?.visible) continue;
        const known = this.active.get(chunk);
        if (known && known.revision === chunk.revision) {
          known.distance = distance;
          continue;
        }
        const details = collectCanopyDetails(world, chunk);
        if (populated(details) || (known && populated(known.details))) changed = true;
        this.active.set(chunk, { revision: chunk.revision, distance, details });
      }
    }
    for (const [chunk, batch] of this.active) {
      if (batch.distance !== Infinity) continue;
      this.active.delete(chunk);
      if (populated(batch.details)) changed = true;
    }
    if (changed) this.upload();
    this.sparks.visible = this.sparks.count > 0 && dayFactor < 0.93;
    this.lights.length = this.lightAnchors.length = 0;
    const capacity = preset.localLightPointProxyCapacity;
    if (capacity === 0 || dayFactor >= 0.93) return this.lights;
    const lightRadius = Math.min(40, preset.localLightRadiusMeters);
    // Separate active light centers so a cluster under a single twig never
    // consumes the entire budget. Distant pods retain their emissive panels.
    for (const pod of this.pods) {
      const distance = distanceSquared(eye, pod);
      if (distance >= lightRadius ** 2) continue;
      const strength = podLight(dayFactor, pod.phase) * (1 - smoothstep(lightRadius * 0.76, lightRadius, Math.sqrt(distance)));
      if (strength <= 0 || this.lightAnchors.some(anchor => distanceSquared(anchor, pod) < 10)) continue;
      this.lightAnchors.push(pod);
      this.lights.push({ ...podPosition(pod, this.uniforms.seconds.value), intensity: strength * 8.5 });
      if (this.lights.length >= capacity) break;
    }
    return this.lights;
  }

  private upload(): void {
    this.uploads++;
    this.pods.length = 0;
    for (const mesh of this.meshes) mesh.count = 0;
    const batches = [...this.active.values()].filter(batch => populated(batch.details)).sort((a, b) => a.distance - b.distance);
    const obj = this.transform;
    for (const { details } of batches) {
      for (const s of details.sprigs) {
        if (this.sprigs.count >= this.limit) break;
        obj.position.set(s.x, s.y, s.z);
        obj.rotation.set(s.tilt, s.yaw, 0, "YXZ");
        obj.scale.set(s.width, s.length, s.width);
        this.write(this.sprigs, "sprig", s.tile, s.light);
      }
      for (const fruit of details.pods) {
        if (this.lanterns.count >= this.lanterns.instanceMatrix.count) break;
        this.writeFruit(this.lanterns, fruit);
        this.pods.push(fruit);
        this.writeSpark(fruit, fruit.size * 4.9, -fruitArm(fruit));
      }
      for (const fruit of details.apples) {
        if (this.apples.count >= this.apples.instanceMatrix.count) break;
        this.writeFruit(this.apples, fruit);
      }
      for (const s of details.sparks) {
        this.writeSpark(s, s.type === "dew" ? 0.78 : 0.72, s.type === "dew" ? 1 : 2);
      }
      for (const leaf of details.leaves) {
        if (this.leaves.count >= this.leaves.instanceMatrix.count) break;
        obj.position.set(leaf.x, leaf.y, leaf.z);
        obj.rotation.set(0, 0, 0);
        obj.scale.setScalar(1);
        this.leaves.setColorAt(this.leaves.count, this.leafTint.setHex(leaf.tint));
        this.write(this.leaves, "drop", leaf.drop, leaf.phase);
      }
    }
    if (this.leaves.instanceColor) this.leaves.instanceColor.needsUpdate = true;
    for (const mesh of this.meshes) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16);
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  private writeFruit(mesh: Mesh, fruit: Fruit): void {
    const obj = this.transform;
    obj.position.set(fruit.x, fruit.y, fruit.z);
    obj.rotation.set(0, fruit.phase * Math.PI * 2, 0);
    obj.scale.setScalar(fruit.size);
    this.write(mesh, "fruit", fruitArm(fruit), fruit.phase);
  }

  private writeSpark(point: { x: number; y: number; z: number; phase: number }, size: number, kind: number): void {
    if (this.sparks.count >= this.sparks.instanceMatrix.count) return;
    const obj = this.transform;
    obj.position.set(point.x, point.y, point.z);
    obj.rotation.set(0, 0, 0);
    obj.scale.setScalar(size);
    this.write(this.sparks, "spark", kind, point.phase);
  }

  private write(mesh: Mesh, attribute: string, u: number, v: number): void {
    this.transform.updateMatrix();
    mesh.setMatrixAt(mesh.count, this.transform.matrix);
    const attr = mesh.geometry.getAttribute(attribute);
    attr.setXY(mesh.count++, u, v);
    if (mesh.count === 1) attr.needsUpdate = true;
  }

  getStats() {
    return { sprigs: this.sprigs.count, apples: this.apples.count, pods: this.lanterns.count,
      sparks: this.sparks.count, leaves: this.leaves.count, lights: this.lights.length,
      batches: this.active.size, uploads: this.uploads };
  }

  clear(): void {
    this.active.clear();
    this.pods.length = this.lights.length = this.lightAnchors.length = 0;
    for (const mesh of this.meshes) {
      mesh.visible = false;
      mesh.count = 0;
    }
  }

  dispose(): void {
    this.clear();
    this.sprigs.material.map?.dispose();
    for (const mesh of this.meshes) {
      mesh.removeFromParent();
      mesh.customDepthMaterial?.dispose();
      mesh.customDistanceMaterial?.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
    }
  }
}
