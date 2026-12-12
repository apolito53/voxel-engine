import type { NovaCall, NovaImage, NovaResult } from "./novaLinkHost";
import { NovaRefusal } from "./novaLinkHost";
import type { NovaFlight } from "./novaFlight";
import { NOVA_VIEW } from "./novaVision";

type SceneState = "playing" | "paused" | "hidden" | "unavailable";
export type DroneContext = {
  state(): SceneState;
  look(): object;
  inspect(): object;
  capture(): Promise<NovaImage>;
  flight: NovaFlight;
  say(text: string): void;
  changed(): void;
  wake(): void;
};
type Question = { id: string; text: string; at: number; scene: object; answered: boolean };
type Event = { sequence: number; kind: string; id: string; at: number; text?: string; replyTo?: string };
type Receipt = { payload: string; value: object };
type Frame = { messageId: string; image: Promise<NovaImage | null>; scene: object };

const DRIVER_MS = 120000; // Relay driverUntil, renewed by claim or a write, never by observation.
const MAX_QUESTIONS = 20;
const MAX_EVENTS = 64;
const MAX_RECEIPTS = 128;

function string(value: unknown, max = 120): string {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new NovaRefusal("Invalid text or ID");
  return value.trim();
}

function guard(condition: unknown, message: string): asserts condition {
  if (!condition) throw new NovaRefusal(message);
}

/** One invitation, one epoch. No save, player, command parser or model credentials here. */
export class NovaLink {
  readonly worldEpoch = crypto.randomUUID();
  private driver?: { id: string; generation: number; until: number };
  private generation = 0;
  private closed = false;
  private sequence = 0;
  private readonly events: Event[] = [];
  private readonly questions: Question[] = [];
  private readonly receipts = new Map<string, Receipt>();
  private frame?: Frame;
  private capturing = false;

  constructor(private readonly context: DroneContext, private readonly now = Date.now) {}

  get claimed(): boolean {
    return !!this.driver && this.driver.until > this.now();
  }

  get waiting(): number {
    return this.questions.filter(q => !q.answered).length;
  }

  private record(kind: string, id: string, text?: string, replyTo?: string): void {
    this.events.push({ sequence: ++this.sequence, at: this.now(), kind, id, text, replyTo });
    if (this.events.length > MAX_EVENTS) this.events.shift();
  }

  private release(): void {
    this.context.flight.follow();
    this.context.flight.escort(false);
    this.driver = undefined;
    this.context.changed();
  }

  close(): void {
    this.closed = true;
    this.release();
    this.frame = undefined;
    this.questions.length = this.events.length = 0;
    this.receipts.clear();
  }

  update(delta: number): void {
    if (this.driver && !this.claimed) this.release();
    if (delta > 0 && this.context.state() === "playing") this.context.flight.update(delta);
  }

  ask(text: string): void {
    guard(!this.closed && this.context.state() === "playing", "Open the world to speak to Nova.");
    const content = string(text, 240);
    if (this.questions.length >= MAX_QUESTIONS) {
      const answered = this.questions.findIndex(q => q.answered);
      guard(answered >= 0, "Nova's inbox is full. Wait for a reply or disconnect to use local chat.");
      this.questions.splice(answered, 1);
    }
    const id = crypto.randomUUID();
    const scene = this.context.inspect();
    this.questions.push({ id, text: content, scene, at: this.now(), answered: false });
    this.record("question", id);
    // Only the latest question retains pixels. Each keeps its own point and pose.
    this.frame = this.capturing ? undefined : { messageId: id, image: this.capture().catch(() => null), scene };
    this.context.changed();
  }

  private async capture() {
    guard(!this.capturing, "Camera busy. Try again.");
    this.capturing = true;
    try {
      return await this.context.capture();
    } finally {
      this.capturing = false;
    }
  }

  private requireDriver(call: NovaCall) {
    const driver = this.driver;
    guard(driver && this.claimed && driver.id === call.connectionId && driver.generation === call.driverGeneration,
      "Claim Nova before acting. Check the current driver first.");
    return driver;
  }

  async execute(call: NovaCall): Promise<NovaResult> {
    const { name, args, connectionId, driverGeneration } = call;
    const { worldEpoch, context } = this;
    const state = context.state();
    guard(!this.closed && state !== "unavailable", "Invitation ended");
    this.update(0);
    if (name === "nova_status") return { value: {
      game: "Voxel Engine", worldEpoch, state, mode: context.flight.mode,
      nova: { controlOwner: this.claimed ? "mcp:nova" : "routine", leaseExpiresAt: this.driver?.until ?? null },
      instructions: "Claim to see the inbox and camera. Check nova_observe for questions, read nova_vision, " +
        "then nova_say to player with replyTo. Renew with nova_claim before expiry. " +
        "nova_move uses nearby x,y tiles from nova_look (world x,z at current altitude). " +
        "Use status, claim, release, observe, look, vision, events, say and move. Local CLI also supports hold, follow and wait."
    } };
    if (["nova_claim", "nova_release", "nova_say", "nova_move", "nova_hold", "nova_follow"].includes(name)) {
      guard(args.worldEpoch === worldEpoch, "World changed. Read nova_status.");
    }
    if (name === "nova_claim") {
      guard(driverGeneration >= this.generation, "Stale claim");
      if (this.driver && this.driver.id !== connectionId) {
        guard(driverGeneration > this.generation, "Driver still active");
        this.release();
      }
      // The relay increments once *after* a successful claim, including renewals.
      this.generation = driverGeneration + 1;
      this.driver = { id: connectionId, generation: this.generation, until: this.now() + DRIVER_MS };
      context.flight.escort(true);
      context.changed();
      return { value: { worldEpoch, control: { owner: "mcp:nova", expires: this.driver.until } } };
    }
    if (name === "nova_release") {
      guard(driverGeneration >= this.generation, "Stale release");
      if (this.driver) this.requireDriver(call);
      this.generation = Math.max(this.generation, driverGeneration + 1);
      this.release();
      return { value: { released: true } };
    }
    if (name === "nova_look") {
      guard(state === "playing", "Resume the visible world to look.");
      return { value: { worldEpoch, ...context.look(), tiles: context.flight.destinations(),
        tileGuide: "Choose x,y from tiles. Centers are (x+0.5, drone altitude, y+0.5). Hover 12s then follow." } };
    }
    const driver = this.requireDriver(call);
    if (name === "nova_observe") return { value: {
      worldEpoch, state, mode: context.flight.mode, inbox: this.questions, next: this.sequence,
      savedViewFor: this.frame?.messageId ?? null, leaseExpiresAt: driver.until,
      ...(state === "playing" ? context.look() : {})
    } };
    if (name === "nova_events") {
      const after = args.after ?? 0;
      guard(typeof after === "number" && Number.isSafeInteger(after) && after >= 0, "Invalid cursor");
      return { value: { worldEpoch, next: this.sequence, gap: after < this.sequence - this.events.length,
        events: this.events.filter(e => e.sequence > after), unanswered: this.waiting } };
    }
    if (name === "nova_vision") {
      const frame = this.frame;
      guard(frame || state === "playing", "Resume the visible world for a fresh view.");
      const scene = frame?.scene ?? context.look();
      const image = await (frame?.image ?? this.capture());
      guard(!this.closed && this.driver === driver && this.claimed, "Invitation changed");
      if (this.frame === frame) this.frame = undefined;
      guard(image, "Snapshot unavailable. Request a fresh view.");
      return { value: { worldEpoch, ...NOVA_VIEW, scene, messageId: frame?.messageId ?? null,
        source: frame ? "at question" : "live" }, image };
    }
    guard(["nova_say", "nova_move", "nova_hold", "nova_follow"].includes(name),
      "Unsupported drone action. Read nova_status.");
    const id = string(args.requestId);
    const payload = JSON.stringify([name, args.to, args.text, args.replyTo, args.x, args.y, args.mode]);
    const prior = this.receipts.get(id);
    driver.until = this.now() + DRIVER_MS;
    if (prior) {
      guard(prior.payload === payload, "Request ID already used for another action");
      return { value: prior.value };
    }
    let value;
    if (name === "nova_say") {
      guard(args.to === "player", "Only the player can receive drone speech");
      const text = string(args.text, 240);
      const question = this.questions.find(q => q.id === args.replyTo);
      guard(args.replyTo === undefined || (question && !question.answered), "Unknown or answered question");
      context.say(text);
      if (question) {
        question.answered = true;
        if (this.frame?.messageId === question.id) this.frame = undefined;
      }
      this.record("delivered", id, text, question?.id);
      value = { accepted: true, id, state: "delivered", replyTo: question?.id };
      context.changed();
    } else if (name === "nova_hold" || name === "nova_follow") {
      guard(state === "playing", "Resume the visible world to fly.");
      if (name === "nova_hold") context.flight.hold();
      else context.flight.follow();
      this.record(context.flight.mode, id);
      value = { accepted: true, id, state: context.flight.mode };
    } else {
      guard(state === "playing", "Resume the visible world to fly.");
      guard(typeof args.x === "number" && typeof args.y === "number" &&
        (args.mode === undefined || args.mode === "interrupt" || args.mode === "append"), "Invalid flight request");
      context.flight.move(args.x, args.y, args.mode === "interrupt", result => this.record(result, id));
      this.record("moving", id);
      value = { accepted: true, id, state: "moving", notice: "Check nova_events for arrival." };
    }
    this.receipts.set(id, { payload, value });
    if (this.receipts.size > MAX_RECEIPTS) this.receipts.delete(this.receipts.keys().next().value!);
    context.wake();
    return { value };
  }
}
