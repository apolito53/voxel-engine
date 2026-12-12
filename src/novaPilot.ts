import * as THREE from "three";
import { applyPointLightLoop } from "./pointLightShader";
import { sweepFlightVolume, type BirdWildlifeWorld } from "./birdWildlifeCollision";

export const NOVA_PILOT_TOGGLE_KEY = "KeyN";
export const NOVA_PILOT_THROW_KEY = "KeyB";
// The nose extends to 0.65 m. Include the expansion during a pulse.
export const NOVA_CLEARANCE = 0.71;

const NOVA_PILOT_ORBIT_RADIUS = 4.6;
const NOVA_PILOT_FORWARD_DRIFT = 2.4;
const NOVA_PILOT_FOLLOW_HEIGHT = 2.35;
const NOVA_PILOT_GROUND_CLEARANCE = 1.65;
const NOVA_PILOT_MAX_SPEED = 11;
const NOVA_PILOT_STEERING_RESPONSE = 5.4;
const NOVA_PILOT_BOB_SPEED = 1.7;
const NOVA_PILOT_BOB_HEIGHT = 0.32;
const NOVA_PILOT_THROW_SPEED = 15;
const NOVA_PILOT_PULSE_DECAY = 3.6;
const NOVA_PILOT_BASE_GLOW_OPACITY = 0.5;

export type NovaPilotWorld = {
  highestSolidY(x: number, z: number): number;
};

export type NovaPilotCoreLaunch = {
  readonly position: THREE.Vector3;
  readonly velocity: THREE.Vector3;
};

const up = new THREE.Vector3(0, 1, 0);
const fallbackForward = new THREE.Vector3(0, 0, -1);

export function getNovaPilotDesiredPosition(
  playerPosition: THREE.Vector3,
  playerForward: THREE.Vector3,
  terrainY: number,
  timeSeconds: number
): THREE.Vector3 {
  const forward = flattenForward(playerForward);
  const right = new THREE.Vector3().crossVectors(forward, up).normalize();
  const orbitPhase = timeSeconds * 0.72;
  const sideOffset = Math.sin(orbitPhase) * NOVA_PILOT_ORBIT_RADIUS;
  const forwardOffset = Math.cos(orbitPhase * 0.83) * NOVA_PILOT_FORWARD_DRIFT - 1.4;
  const bob = Math.sin(timeSeconds * NOVA_PILOT_BOB_SPEED) * NOVA_PILOT_BOB_HEIGHT;
  const desired = playerPosition.clone()
    .addScaledVector(right, sideOffset)
    .addScaledVector(forward, forwardOffset);

  // The pilot follows the player vertically, but never dives into terrain if
  // the player crests a ridge or drops into a hole faster than the companion.
  desired.y = Math.max(
    playerPosition.y + NOVA_PILOT_FOLLOW_HEIGHT + bob,
    terrainY + NOVA_PILOT_GROUND_CLEARANCE + bob
  );
  return desired;
}

export function createNovaPilotCoreLaunch(
  pilotPosition: THREE.Vector3,
  aimDirection: THREE.Vector3,
  pilotVelocity: THREE.Vector3
): NovaPilotCoreLaunch {
  const direction = normalizeOrFallback(aimDirection, fallbackForward);
  return {
    position: pilotPosition.clone().addScaledVector(direction, 0.9),
    velocity: direction
      .clone()
      .multiplyScalar(NOVA_PILOT_THROW_SPEED)
      .addScaledVector(pilotVelocity, 0.18)
  };
}

export class NovaPilot {
  readonly object: THREE.Group;
  private readonly bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0x8fd8ff,
    emissive: 0x17496a,
    roughness: 0.42,
    metalness: 0.05
  });
  private readonly glowMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.5,
    depthWrite: false
  });
  private readonly accentMaterial = new THREE.MeshStandardMaterial({
    color: 0xff5bd6,
    emissive: 0x461044,
    roughness: 0.35,
    metalness: 0.15
  });
  private readonly bodyGeometry = new THREE.IcosahedronGeometry(0.34, 1);
  private readonly glowGeometry = new THREE.SphereGeometry(0.48, 16, 10);
  private readonly ringGeometry = new THREE.TorusGeometry(0.55, 0.018, 8, 48);
  private readonly noseGeometry = new THREE.ConeGeometry(0.13, 0.34, 10);
  private readonly glowMesh: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private readonly velocity = new THREE.Vector3();
  private readonly desiredPosition = new THREE.Vector3();
  private readonly steering = new THREE.Vector3();
  private readonly aimDirection = new THREE.Vector3(0, 0, -1);
  private readonly lookTarget = new THREE.Vector3();
  private timeSeconds = 0;
  private pulseStrength = 0;
  private enabled = false;
  private focus: THREE.Vector3 | null = null;
  private readonly escortHeading = new THREE.Vector3();
  private escortHold = 0;
  private escort?: BirdWildlifeWorld;
  private lastEscortPosition: THREE.Vector3 | null = null;

  constructor() {
    this.bodyMaterial.onBeforeCompile = this.accentMaterial.onBeforeCompile = applyPointLightLoop;
    this.object = new THREE.Group();
    this.object.name = "Nova Pilot";
    this.object.visible = false;

    this.glowMesh = new THREE.Mesh(this.glowGeometry, this.glowMaterial);
    this.glowMesh.name = "Nova pilot glow";
    this.glowMesh.scale.set(1, 0.72, 1);
    this.object.add(this.glowMesh);

    const body = new THREE.Mesh(this.bodyGeometry, this.bodyMaterial);
    body.name = "Nova pilot core";
    body.castShadow = true;
    body.receiveShadow = true;
    this.object.add(body);

    const ring = new THREE.Mesh(this.ringGeometry, this.accentMaterial);
    ring.name = "Nova pilot orbit ring";
    ring.rotation.x = Math.PI / 2;
    this.object.add(ring);

    const nose = new THREE.Mesh(this.noseGeometry, this.accentMaterial);
    nose.name = "Nova pilot direction marker";
    // Group.lookAt points +Z at the target. The drone camera uses that same ray.
    nose.position.set(0, 0, 0.48);
    nose.rotation.x = Math.PI / 2;
    this.object.add(nose);
  }

  get active(): boolean {
    return this.enabled;
  }

  setActive(active: boolean, playerPosition: THREE.Vector3, playerForward: THREE.Vector3, world: NovaPilotWorld): void {
    this.focus = null;
    this.setEscort(undefined);
    this.enabled = active;
    this.object.visible = active;
    if (!active) {
      this.velocity.set(0, 0, 0);
      this.pulseStrength = 0;
      this.glowMaterial.opacity = NOVA_PILOT_BASE_GLOW_OPACITY;
      this.bodyMaterial.emissiveIntensity = 1;
      this.accentMaterial.emissiveIntensity = 1;
      this.object.scale.setScalar(1);
      return;
    }

    this.timeSeconds = 0;
    this.object.position.copy(
      getNovaPilotDesiredPosition(
        playerPosition,
        playerForward,
        world.highestSolidY(playerPosition.x, playerPosition.z),
        this.timeSeconds
      )
    );
    this.object.position.y = Math.max(
      this.object.position.y,
      world.highestSolidY(this.object.position.x, this.object.position.z) + NOVA_PILOT_GROUND_CLEARANCE
    );
    this.aimDirection.copy(flattenForward(playerForward));
    this.face(playerPosition, playerForward);
  }

  toggle(playerPosition: THREE.Vector3, playerForward: THREE.Vector3, world: NovaPilotWorld): boolean {
    this.setActive(!this.enabled, playerPosition, playerForward, world);
    return this.enabled;
  }

  pulse(strength = 1): void {
    this.pulseStrength = Math.max(this.pulseStrength, Math.max(0, strength));
  }

  setEscort(world: BirdWildlifeWorld | undefined): void {
    if (this.escort === world) return;
    this.escort = world;
    this.escortHold = 0;
    this.lastEscortPosition = null;
    this.escortHeading.set(0, 0, 0);
  }

  private escortPosition(delta: number, player: THREE.Vector3, direction: THREE.Vector3, world: BirdWildlifeWorld): void {
    const heading = this.escortHeading;
    const forward = flattenForward(direction);
    if (!heading.lengthSq()) heading.copy(forward);
    // Keep the perch still when the player turns to look straight at Nova.
    const toward = this.steering.subVectors(this.object.position, player);
    const distance = toward.length();
    if (distance > 1.5 && distance < 6 && toward.normalize().dot(direction) > 0.98) this.escortHold = 1.6;
    else this.escortHold = Math.max(0, this.escortHold - delta);
    if (!this.escortHold) heading.copy(forward);
    // Check the entire ring and bob, including adjacent uphill cells. Try
    // a closer spot under trees before falling back to normal ridge clearance.
    const spot = this.desiredPosition;
    const right = this.steering.crossVectors(heading, up);
    const bob = 0.14;
    for (const scale of [1, 0.7, 0.5]) {
      spot.copy(player).addScaledVector(heading, 3.6 * scale).addScaledVector(right, 2.2 * scale);
      for (let rise = 0; rise <= 1.5; rise += 0.5) {
        spot.y = player.y + 1.15 + rise;
        if (sweepFlightVolume(world, spot, spot, NOVA_CLEARANCE + bob)) {
          spot.y += Math.sin(this.timeSeconds * NOVA_PILOT_BOB_SPEED) * bob;
          return;
        }
      }
    }
    spot.y = Math.max(spot.y, (world.getColumnTopHeight(spot.x, spot.z) ?? 0) + NOVA_CLEARANCE);
  }

  /** A linked inspection owns only the drone. Leave the player's aim and inputs alone. */
  inspect(point: THREE.Vector3 | null): void {
    this.focus = point?.clone() ?? null;
    this.lastEscortPosition = null;
    if (point) {
      this.velocity.set(0, 0, 0);
      this.object.lookAt(point);
    }
  }

  update(delta: number, playerPosition: THREE.Vector3, playerForward: THREE.Vector3, world: NovaPilotWorld): void {
    if (!this.enabled || delta <= 0) return;

    this.timeSeconds += delta;
    this.updatePulse(delta);
    if (this.focus) {
      this.face(playerPosition, playerForward);
      return;
    }
    if (this.escort) {
      this.escortPosition(delta, playerPosition, playerForward, this.escort);
    } else {
      this.desiredPosition.copy(getNovaPilotDesiredPosition(
        playerPosition, playerForward, world.highestSolidY(playerPosition.x, playerPosition.z), this.timeSeconds
      ));
      this.desiredPosition.y = Math.max(
        this.desiredPosition.y,
        world.highestSolidY(this.desiredPosition.x, this.desiredPosition.z) + NOVA_PILOT_GROUND_CLEARANCE
      );
    }

    const blend = 1 - Math.exp(-NOVA_PILOT_STEERING_RESPONSE * delta);
    // Carry the player's translation during boosted flight, while damping the
    // relative offset independently. Never feed boost velocity to core throws.
    if (this.escort) {
      if (this.lastEscortPosition) {
        this.steering.subVectors(playerPosition, this.lastEscortPosition);
        this.object.position.add(this.steering);
      }
      (this.lastEscortPosition ??= new THREE.Vector3()).copy(playerPosition);
    }
    this.steering.copy(this.desiredPosition).sub(this.object.position);
    if (this.escort) this.steering.multiplyScalar(2.4);
    const targetVelocity = this.steering.clampLength(0, NOVA_PILOT_MAX_SPEED);
    this.velocity.lerp(targetVelocity, blend);
    this.object.position.addScaledVector(this.velocity, delta);
    this.face(playerPosition, playerForward);
  }

  private face(playerPosition: THREE.Vector3, playerForward: THREE.Vector3): void {
    // Aim slightly ahead of the player's view so my throws and facing read like
    // I am sharing attention with the player, not staring creepily at their back.
    this.aimDirection.copy(normalizeOrFallback(playerForward, fallbackForward));
    this.lookTarget
      .copy(playerPosition)
      .addScaledVector(this.aimDirection, this.escort ? 14 : 7)
      .addScaledVector(up, 0.4);
    this.object.lookAt(this.focus ?? this.lookTarget);
    this.object.rotateZ(Math.sin(this.timeSeconds * 2.1) * 0.08);
  }

  createCoreLaunch(): NovaPilotCoreLaunch | null {
    if (!this.enabled) return null;
    return createNovaPilotCoreLaunch(this.object.position, this.aimDirection, this.velocity);
  }

  private updatePulse(delta: number): void {
    this.pulseStrength = Math.max(0, this.pulseStrength - delta * NOVA_PILOT_PULSE_DECAY);
    const easedPulse = this.pulseStrength * this.pulseStrength;
    this.glowMaterial.opacity = NOVA_PILOT_BASE_GLOW_OPACITY + easedPulse * 0.24;
    this.bodyMaterial.emissiveIntensity = 1 + easedPulse * 1.1;
    this.accentMaterial.emissiveIntensity = 1 + easedPulse * 0.85;
    this.object.scale.setScalar(1 + easedPulse * 0.08);
  }

  dispose(): void {
    this.bodyGeometry.dispose();
    this.glowGeometry.dispose();
    this.ringGeometry.dispose();
    this.noseGeometry.dispose();
    this.bodyMaterial.dispose();
    this.glowMaterial.dispose();
    this.accentMaterial.dispose();
  }
}

function flattenForward(forward: THREE.Vector3): THREE.Vector3 {
  return normalizeOrFallback(new THREE.Vector3(forward.x, 0, forward.z), fallbackForward);
}

function normalizeOrFallback(vector: THREE.Vector3, fallback: THREE.Vector3): THREE.Vector3 {
  if (vector.lengthSq() <= 0.000001) {
    return fallback.clone();
  }
  return vector.clone().normalize();
}
