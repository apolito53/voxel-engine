import { clamp } from "./math";

export type StickPosition = { readonly x: number; readonly y: number };
const CENTER: StickPosition = { x: 0, y: 0 };
const DEAD_ZONE = 0.12;
const TURN_RATE = Math.PI * 1.1;

/** Screen coordinates, increasing down/right. A circular dead zone keeps diagonals consistent. */
export function touchStick(dx: number, dy: number, radius: number): StickPosition {
  const length = Math.hypot(dx, dy);
  if (radius <= 0 || length <= DEAD_ZONE * radius) return CENTER;
  const strength = (Math.min(length / radius, 1) - DEAD_ZONE) / (1 - DEAD_ZONE);
  return { x: dx / length * strength, y: dy / length * strength };
}

export function touchSensitivity(percent: number): number {
  return Number.isFinite(percent) ? clamp(percent, 25, 200) / 100 : 1;
}

/** Sampled by the player independently of keyboard state. No simulated keys or mouse events. */
export class TouchInput {
  move = CENTER;
  look = CENTER;
  sprint = false;
  crouch = false;
  jump = false;
  sensitivity = 1;
  private jumpQueued = false;

  get turnX(): number {
    return this.look.x * Math.abs(this.look.x) * TURN_RATE * this.sensitivity;
  }

  get turnY(): number {
    return this.look.y * Math.abs(this.look.y) * TURN_RATE * this.sensitivity;
  }

  pressJump(): void {
    this.jump = this.jumpQueued = true;
  }

  releaseJump(cancelled: boolean): void {
    this.jump = false;
    if (cancelled) this.jumpQueued = false;
  }

  // A quick tap can start and finish between two slow frames.
  readJump(): boolean {
    const pressed = this.jump || this.jumpQueued;
    this.jumpQueued = false;
    return pressed;
  }

  reset(): void {
    this.move = this.look = CENTER;
    this.sprint = this.crouch = false;
    this.releaseJump(true);
  }
}
