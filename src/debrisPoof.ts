import * as THREE from "three";
import { BLOCKS } from "./blocks";

const DEBRIS_POOF_LIFETIME_SECONDS = 0.42;
const DEBRIS_POOF_PARTICLES = 7;
const DEBRIS_POOF_MAX_ACTIVE = 96;
const DEBRIS_POOF_BASE_OPACITY = 0.34;
const DEBRIS_POOF_BASE_SCALE = 0.045;
const DEBRIS_POOF_SCALE_RANGE = 0.055;
const DEBRIS_POOF_SPEED_MIN = 0.28;
const DEBRIS_POOF_SPEED_RANGE = 0.42;
const DEBRIS_POOF_UPWARD_BIAS = 0.18;

// Three vec4s for origin/time, velocity/scale and color/opacity, plus spin.
const STRIDE = 15;
const POOF_STRIDE = DEBRIS_POOF_PARTICLES * STRIDE;

export type DebrisPoofStats = {
  readonly activePoofs: number;
  readonly activeParticles: number;
};

export class DebrisPoofRenderer {
  private readonly births: number[] = [];
  private readonly clock = { value: 0 };
  private readonly data = new THREE.InstancedInterleavedBuffer(
    new Float32Array(DEBRIS_POOF_MAX_ACTIVE * POOF_STRIDE), STRIDE
  );
  private readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.MeshBasicMaterial>;

  constructor(private readonly scene: THREE.Scene) {
    const geometry = new THREE.InstancedBufferGeometry();
    const particle = new THREE.IcosahedronGeometry(1, 0);
    geometry.setAttribute("position", particle.getAttribute("position"));
    particle.dispose();
    this.data.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("originTime", new THREE.InterleavedBufferAttribute(this.data, 4, 0));
    geometry.setAttribute("driftScale", new THREE.InterleavedBufferAttribute(this.data, 4, 4));
    geometry.setAttribute("spin", new THREE.InterleavedBufferAttribute(this.data, 3, 8));
    geometry.setAttribute("color", new THREE.InterleavedBufferAttribute(this.data, 4, 11));
    geometry.instanceCount = 0;

    const material = new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, depthWrite: false, toneMapped: false
    });
    material.customProgramCacheKey = () => "voxel-dust-v1";
    material.onBeforeCompile = shader => {
      shader.uniforms.poofTime = this.clock;
      // Preserve the old XYZ Euler rotation, linear drift, growth and quadratic
      // fade. All seven flecks in a burst share their birth time, not a pose.
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>
          attribute vec4 originTime;
          attribute vec4 driftScale;
          attribute vec3 spin;
          uniform float poofTime;`)
        .replace("#include <begin_vertex>", `
          float age = max(0.0, poofTime - originTime.w);
          float progress = min(1.0, age / ${DEBRIS_POOF_LIFETIME_SECONDS});
          vec3 c = cos(spin * age), s = sin(spin * age);
          vec3 transformed = position * driftScale.w * (1.0 + 1.8 * progress);
          transformed.xy = mat2(c.z, s.z, -s.z, c.z) * transformed.xy;
          transformed.xz = mat2(c.y, -s.y, s.y, c.y) * transformed.xz;
          transformed.yz = mat2(c.x, s.x, -s.x, c.x) * transformed.yz;
          transformed += originTime.xyz + driftScale.xyz * age;
          vColor.a *= (1.0 - progress) * (1.0 - progress);`);
    };
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.name = "Material poofs";
    this.mesh.renderOrder = 25;
    this.mesh.frustumCulled = false;
  }

  prepare(renderer: Pick<THREE.WebGLRenderer, "compile">, camera: THREE.Camera): void {
    renderer.compile(this.mesh, camera, this.scene);
  }

  spawn(position: THREE.Vector3, block: number | null): void {
    if (this.births.length === DEBRIS_POOF_MAX_ACTIVE) this.removeOldest(1);
    if (!this.births.length) this.scene.add(this.mesh);
    const color = (block === null ? undefined : BLOCKS[block]?.color) ?? [0.62, 0.62, 0.56];
    let offset = this.births.length * POOF_STRIDE;
    this.births.push(this.clock.value);
    for (let i = 0; i < DEBRIS_POOF_PARTICLES; i++) {
      const v = createPoofParticleVelocity(i);
      const scale = DEBRIS_POOF_BASE_SCALE + Math.random() * DEBRIS_POOF_SCALE_RANGE;
      const spread = 0.04 + Math.random() * 0.05;
      this.data.array.set([
        position.x + v.x * spread, position.y + v.y * spread, position.z + v.z * spread, this.clock.value,
        v.x, v.y, v.z, scale,
        Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5,
        color[0], color[1], color[2], DEBRIS_POOF_BASE_OPACITY
      ], offset);
      offset += STRIDE;
    }
    this.mesh.geometry.instanceCount = this.births.length * DEBRIS_POOF_PARTICLES;
    this.data.needsUpdate = true;
  }

  update(deltaSeconds: number): void {
    if (!this.births.length || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return;
    this.clock.value += deltaSeconds;
    let expired = 0;
    while (expired < this.births.length &&
      this.clock.value - this.births[expired] >= DEBRIS_POOF_LIFETIME_SECONDS) expired++;
    if (expired) this.removeOldest(expired);
  }

  private removeOldest(count: number): void {
    if (count === this.births.length) return this.clear();
    this.data.array.copyWithin(0, count * POOF_STRIDE, this.births.length * POOF_STRIDE);
    this.births.splice(0, count);
    this.mesh.geometry.instanceCount = this.births.length * DEBRIS_POOF_PARTICLES;
    this.data.needsUpdate = true;
  }

  getStats(): DebrisPoofStats {
    return { activePoofs: this.births.length, activeParticles: this.mesh.geometry.instanceCount };
  }

  clear(): void {
    this.scene.remove(this.mesh);
    this.mesh.geometry.instanceCount = 0;
    this.births.length = 0;
    this.clock.value = 0;
  }

  dispose(): void {
    this.clear();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

export function getDebrisPoofLifetimeSeconds(): number {
  return DEBRIS_POOF_LIFETIME_SECONDS;
}

function createPoofParticleVelocity(index: number): THREE.Vector3 {
  const angle = (index / DEBRIS_POOF_PARTICLES) * Math.PI * 2 + Math.random() * 0.45;
  const upward = DEBRIS_POOF_UPWARD_BIAS + Math.random() * 0.3;
  const radial = 0.75 + Math.random() * 0.55;
  const velocity = new THREE.Vector3(
    Math.cos(angle) * radial,
    upward,
    Math.sin(angle) * radial
  );
  return velocity.normalize().multiplyScalar(DEBRIS_POOF_SPEED_MIN + Math.random() * DEBRIS_POOF_SPEED_RANGE);
}
