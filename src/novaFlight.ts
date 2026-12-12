import * as THREE from "three";
import { sweepFlightVolume, type BirdWildlifeWorld } from "./birdWildlifeCollision";
import { NovaRefusal } from "./novaLinkHost";
import { NOVA_CLEARANCE, type NovaPilot } from "./novaPilot";

const RANGE = 4;
const LEASH = 10;
const HOVER_SECONDS = 12;

export type FlightOutcome = "arrived" | "blocked" | "interrupted";

/** The shared relay names horizontal tiles x,y. In Voxel these are world x,z. */
export class NovaFlight {
  private pending?: { target: THREE.Vector3; finish: (result: FlightOutcome) => void };
  private hover = 0;
  private readonly step = new THREE.Vector3();

  constructor(
    private readonly pilot: NovaPilot,
    private readonly player: THREE.Vector3,
    private readonly world: BirdWildlifeWorld
  ) {}

  get mode() {
    return this.pending ? "moving" : this.hover > 0 ? "hovering" : "following";
  }

  escort(enabled: boolean): void {
    this.pilot.setEscort(enabled ? this.world : undefined);
  }

  private reachable(target: THREE.Vector3): boolean {
    return target.distanceTo(this.player) <= LEASH &&
      sweepFlightVolume(this.world, this.pilot.object.position, target, NOVA_CLEARANCE);
  }

  destinations() {
    const p = this.pilot.object.position;
    const options: { x: number; y: number }[] = [];
    const x0 = Math.floor(p.x), z0 = Math.floor(p.z);
    for (let x = x0 - RANGE; x <= x0 + RANGE; x++) {
      for (let z = z0 - RANGE; z <= z0 + RANGE; z++) {
        if (this.reachable(new THREE.Vector3(x + 0.5, p.y, z + 0.5))) options.push({ x, y: z });
      }
    }
    return options;
  }

  move(x: number, z: number, interrupt: boolean, finish: (result: FlightOutcome) => void): void {
    if (this.pending && !interrupt) throw new NovaRefusal("Already moving. Wait or use interrupt.");
    const p = this.pilot.object.position;
    const target = new THREE.Vector3(x + 0.5, p.y, z + 0.5);
    if (!Number.isSafeInteger(x) || !Number.isSafeInteger(z) || !this.reachable(target)) {
      throw new NovaRefusal("Outside clear flight range. Refresh nova_look for reachable tiles.");
    }
    this.pending?.finish("interrupted");
    this.pending = { target, finish };
    this.hover = 0;
    this.pilot.inspect(p.clone().addScaledVector(this.pilot.object.getWorldDirection(new THREE.Vector3()), 8));
  }

  /** Keep the point of shared attention steady while the agent reads the question. */
  focus(point: THREE.Vector3): void {
    if (this.pending || !this.reachable(this.pilot.object.position)) return;
    this.pilot.inspect(point);
    this.hover = HOVER_SECONDS;
  }

  hold(): void {
    const object = this.pilot.object;
    if (!this.reachable(object.position)) throw new NovaRefusal("Cannot hover here.");
    this.follow();
    this.focus(object.position.clone().addScaledVector(object.getWorldDirection(new THREE.Vector3()), 8));
  }

  update(delta: number): void {
    if (this.mode === "following") return;
    const p = this.pilot.object.position;
    if (this.player.distanceTo(p) > LEASH) return this.follow();
    if (!this.pending) {
      this.hover -= delta;
      if (this.hover <= 0 || !this.reachable(p)) this.follow();
      return;
    }
    const { target, finish } = this.pending;
    const remaining = p.distanceTo(target);
    this.step.copy(p).lerp(target, Math.min(1, delta * 3 / Math.max(0.00001, remaining)));
    if (!this.reachable(this.step)) return this.follow("blocked");
    p.copy(this.step);
    if (p.distanceToSquared(target) < 1e-8) {
      this.pending = undefined;
      this.hover = HOVER_SECONDS;
      finish("arrived");
      this.pilot.pulse();
    }
  }

  follow(reason: "blocked" | "interrupted" = "interrupted"): void {
    this.pending?.finish(reason);
    this.pending = undefined;
    this.hover = 0;
    this.pilot.inspect(null);
  }
}
