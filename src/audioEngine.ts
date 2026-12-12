import { DEFAULT_AUDIO_SETTINGS, normalizeAudioSettings, type AudioSettings } from "./audioSettings";
import type { EngineEventBus, VoxelEventPosition as Point } from "./engineEvents";
import { clamp } from "./math";
import type { QualityPresetId } from "./qualityPresets";
import { RoomReverb, SoundBank, VoicePool, WorldMix } from "./soundMixer";
import {
  listenToTerrain, soundMaterial, StrideTracker, surfaceUnderfoot, voiceLimit,
  type AcousticWorld, type PlayerMotion
} from "./soundscape";
import { WorldMusic } from "./worldMusic";

export type PlayerAudioSnapshot = PlayerMotion & {
  readonly eye: Point;
  readonly feetY: number;
  readonly yaw: number;
  readonly dayFactor: number;
  readonly quality: QualityPresetId;
};

function centre(cell: Point): Point {
  return { x: cell.x + .5, y: cell.y + .5, z: cell.z + .5 };
}

function variation(): number {
  return .94 + Math.random() * .12;
}

export class GameAudio {
  private readonly unsubscribers: Array<() => void> = [];
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private music: WorldMusic | null = null;
  private inWorld = false;
  private pageVisible = !globalThis.document?.hidden;
  private sfxGain: GainNode | null = null;
  private uiGain: GainNode | null = null;
  private settings = DEFAULT_AUDIO_SETTINGS;
  private bank?: SoundBank;
  private ui?: VoicePool;
  private stage?: WorldMix;
  private room?: RoomReverb;
  private readonly stride = new StrideTracker();
  private nextProbe = 0;
  private nextListener = 0;
  private lastEdit?: Point;
  private disposed = false;

  constructor(options: { readonly events: EngineEventBus; readonly settings: AudioSettings }) {
    this.settings = normalizeAudioSettings(options.settings);
    this.subscribeToEngineEvents(options.events);
  }

  applySettings(settings: AudioSettings): void {
    this.settings = normalizeAudioSettings(settings, this.settings);
    this.syncGainNodes();
    this.syncPlayback();
  }

  setPageVisible(visible: boolean): void {
    this.pageVisible = visible;
    this.syncGainNodes();
    this.syncPlayback();
  }

  async unlockFromUserGesture(): Promise<void> {
    if (!this.settings.enabled || this.disposed) return;
    const context = this.ensureContext();
    if (!context) return;
    if (context.state !== "running" && context.state !== "closed") {
      try {
        await context.resume();
      } catch {
        // A browser may defer touch playback until pointerup or a trusted click.
        return;
      }
    }
    this.syncPlayback();
    this.music?.retryFromUserGesture();
  }

  playUiClick(): void {
    this.playUi("click");
  }

  private playUi(name: "click" | "select" | "arrive" | "online" | "offline" | "reply", pitch = 1): void {
    if (this.audible && this.settings.uiVolume > 0) this.ui?.play(name, { pitch });
  }

  private get audible(): boolean {
    return this.pageVisible && this.settings.enabled && this.settings.masterVolume > 0 && this.context?.state === "running";
  }

  private get worldAudible(): boolean {
    return this.audible && this.inWorld && this.settings.sfxVolume > 0;
  }

  updatePlayerMotion(delta: number, snapshot: PlayerAudioSnapshot, terrain: AcousticWorld): void {
    if (!snapshot.active || !this.worldAudible || !this.context || !this.sfxGain || !this.bank || !this.room) {
      if (this.stage) this.stopWorldSounds();
      return;
    }
    this.stage ??= new WorldMix(this.context, this.bank, this.sfxGain, this.room);
    const now = this.context.currentTime;
    const { eye, yaw, speedMetersPerSecond: speed } = snapshot;
    const voices = this.stage.voices;
    if (now >= this.nextListener) {
      this.nextListener = now + .075;
      voices.setListener(terrain, eye, yaw, voiceLimit(snapshot.quality));
    }
    if (now >= this.nextProbe) {
      this.nextProbe = now + .21;
      this.stage.updateEnvironment(listenToTerrain(terrain, eye, this.lastEdit), yaw, snapshot.dayFactor, eye.y, speed);
    }
    const foot = this.stride.update(delta, snapshot);
    if (!foot) return;
    const drop = Math.max(0, -snapshot.verticalVelocity * delta);
    const material = soundMaterial(surfaceUnderfoot(terrain, eye, snapshot.feetY, drop));
    const name = foot.action === "slide" ? "slide" : `${material}.${foot.action}` as const;
    voices.play(name, { volume: foot.volume, pan: foot.pan, pitch: variation() });
  }

  private terrainCue(action: "place" | "hit" | "break", block: number, cell: Point, power: number): void {
    if (!this.stage) return;
    const material = soundMaterial(block);
    const point = centre(cell);
    const played = this.stage.voices.play(`${material}.${action}`, {
      point, volume: power, pitch: variation()
    }, action, action === "break" ? .093 : .056);
    if (!played) return;
    this.lastEdit = point;
    if (action === "break" && (material === "stone" || material === "rubble" || material === "ember")) {
      // One loose stone after the initial shower. Avoid scheduling one sound per physics shard.
      this.stage.voices.play("settle", { point, delay: .93 + Math.random() * .46, pitch: variation(),
        volume: power * .77 }, "lastPebble", .81);
    }
  }

  private subscribeToEngineEvents(events: EngineEventBus): void {
    this.unsubscribers.push(
      events.on("world:loaded", () => {
        this.resetVisit(true);
        this.playUi("arrive");
      }),
      events.on("world:exited", () => {
        this.resetVisit(false);
        this.playUiClick();
      }),
      events.on("item:selected", e => this.playUi("select", 1 + e.slotIndex * .037)),
      events.on("palette:selected", () => this.playUiClick()),
      events.on("quality:changed", () => this.playUiClick()),
      events.on("settings:physics-budget-changed", () => this.playUiClick()),
      events.on("physics:core-thrown", e => {
        this.stage?.voices.play(e.mode === "hitscan" ? "beam" : "core", { point: e.position, pitch: variation() });
      }),
      events.on("physics:cores-cleared", e => { if (e.count > 0) this.stage?.voices.play("clear"); }),
      events.on("terrain:edited", e => {
        if (e.operation === "carve") {
          this.stage?.voices.play("carve", { point: e.position, pitch: variation() });
        } else {
          this.terrainCue(e.operation === "place" ? "place" : "break", e.block, e.position, .86);
        }
      }),
      events.on("block:damaged", e => {
        if (e.remainingHealth > 0) this.terrainCue("hit", e.block, e.position, clamp(.75 + e.impactSpeed * .022, .75, 1.13));
      }),
      events.on("block:destroyed", e => this.terrainCue("break", e.block, e.position, 1)),
      events.on("rubble:formed", e => {
        this.stage?.voices.play("settle", { point: e.position, pitch: variation() }, "rubble", .13);
      }),
      events.on("rubble:damaged", e => {
        this.stage?.voices.play(`${soundMaterial(e.block)}.${e.destroyed ? "break" : "hit"}`,
          { point: e.position, volume: e.collateral ? .49 : .78, pitch: variation() }, "rubble", .095);
      }),
      events.on("nova:toggled", e => this.playUi(e.active ? "online" : "offline")),
      events.on("nova:chat-message", e => { if (e.role === "nova") this.playUi("reply"); })
    );
  }

  private ensureContext(): AudioContext | null {
    if (this.context) return this.context;
    const browser = globalThis as typeof globalThis & { webkitAudioContext?: typeof AudioContext };
    const Audio = browser.AudioContext ?? browser.webkitAudioContext;
    if (!Audio) return null;
    const context = new Audio();
    this.context = context;
    this.masterGain = context.createGain();
    this.musicGain = context.createGain();
    this.sfxGain = context.createGain();
    this.uiGain = context.createGain();
    this.bank = new SoundBank(context);
    this.ui = new VoicePool(context, this.bank, this.uiGain, 4);
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -9;
    compressor.knee.value = 6;
    compressor.ratio.value = 8;
    compressor.attack.value = .002;
    compressor.release.value = .135;
    this.sfxGain.connect(compressor).connect(this.masterGain);
    this.uiGain.connect(this.masterGain);
    this.musicGain.connect(this.masterGain);
    this.masterGain.connect(context.destination);
    context.addEventListener("statechange", this.syncPlayback);
    this.syncGainNodes();
    return context;
  }

  private syncGainNodes(): void {
    if (!this.context || !this.masterGain || !this.sfxGain || !this.uiGain || !this.musicGain) return;
    const now = this.context.currentTime;
    const level = (node: GainNode, value: number): void => {
      node.gain.cancelScheduledValues(now);
      node.gain.setTargetAtTime(value, now, .02);
    };
    level(this.masterGain, this.settings.enabled && this.pageVisible ? this.settings.masterVolume : 0);
    level(this.musicGain, this.settings.musicVolume);
    level(this.sfxGain, this.settings.sfxVolume);
    level(this.uiGain, this.settings.uiVolume);
  }

  private stopWorldSounds(): void {
    this.stage?.dispose();
    this.stage = undefined;
    this.stride.reset();
    this.nextListener = this.nextProbe = 0;
  }

  private resetVisit(loaded: boolean): void {
    this.stopWorldSounds();
    this.room?.dispose();
    this.room = undefined;
    this.lastEdit = undefined;
    this.music?.dispose();
    this.music = null;
    this.inWorld = loaded;
    this.syncPlayback();
  }

  private readonly syncPlayback = (): void => {
    if (this.worldAudible && this.context) this.room ??= new RoomReverb(this.context);
    if (!this.worldAudible && this.stage) this.stopWorldSounds();
    if (!this.audible || this.settings.uiVolume === 0) this.ui?.clear();
    const active = this.inWorld && this.audible && this.settings.musicVolume > 0;
    if (active && !this.music && this.context && this.musicGain) {
      this.music = new WorldMusic(this.context, this.musicGain);
    }
    this.music?.setActive(active);
  };

  dispose(): void {
    this.disposed = true;
    for (const unsubscribe of this.unsubscribers.splice(0)) unsubscribe();
    this.resetVisit(false);
    this.ui?.clear();
    this.bank?.dispose();
    this.context?.removeEventListener("statechange", this.syncPlayback);
    this.musicGain?.disconnect();
    this.masterGain?.disconnect();
    this.sfxGain?.disconnect();
    this.uiGain?.disconnect();
    if (this.context && this.context.state !== "closed") void this.context.close();
    this.context = this.musicGain = this.masterGain = this.sfxGain = this.uiGain = null;
    this.ui = this.bank = undefined;
  }
}
