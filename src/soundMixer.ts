import cues from "../assets/sfx/cues.json";
import type { VoxelEventPosition as Point } from "./engineEvents";
import { clamp } from "./math";
import { bearing, spatialMix, type AcousticWorld, type Surroundings } from "./soundscape";

const BANK = new URL("../assets/sfx/lantern.mp3", import.meta.url).href;
type Cue = keyof typeof cues;
type Voice = {
  readonly gain: GainNode;
  readonly filter: BiquadFilterNode;
  readonly pan: StereoPannerNode;
  source?: AudioBufferSourceNode;
  volume: number;
  point?: Point;
};

type Options = {
  volume?: number;
  pitch?: number;
  pan?: number;
  point?: Point;
  delay?: number;
};

/** One asynchronous decode per audio context, independent of world visits. */
export class SoundBank {
  private readonly controller = new AbortController();
  private readonly lastTake = new Map<Cue, number>();
  private buffer?: AudioBuffer;
  private fallback?: AudioBuffer;

  constructor(private readonly context: AudioContext) {
    void this.load();
  }

  private async load(): Promise<void> {
    const signal = this.controller.signal;
    try {
      const response = await fetch(BANK, { signal });
      if (!response.ok) throw new Error(String(response.status));
      const decoded = await this.context.decodeAudioData(await response.arrayBuffer());
      if (!signal.aborted) this.buffer = decoded;
    } catch (error) {
      if (!signal.aborted) console.warn("Using simple cues because the sound bank could not load.", error);
    }
  }

  get ready(): boolean { return Boolean(this.buffer); }

  play(name: Cue, output: AudioNode, rate: number, delay = 0, loop = false): AudioBufferSourceNode {
    const source = this.context.createBufferSource();
    source.connect(output);
    const when = this.context.currentTime + delay;
    if (!this.buffer) {
      // A click or tool used during the download still gets immediate feedback.
      if (!this.fallback) {
        this.fallback = this.context.createBuffer(1, 2400, 32000);
        const data = this.fallback.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          data[i] = .13 * Math.sin(i * .097) * Math.min(i / 55, 1) * Math.exp(-i / 345);
        }
      }
      source.buffer = this.fallback;
      source.playbackRate.value = rate * (name.includes(".") ? .38 : 1.25);
      source.start(when);
      return source;
    }

    const takes = cues[name];
    const last = this.lastTake.get(name);
    const next = last === undefined ? Math.floor(Math.random() * takes.length) :
      (last + 1 + Math.floor(Math.random() * (takes.length - 1))) % takes.length;
    this.lastTake.set(name, next);
    const [start, duration] = takes[next];
    source.buffer = this.buffer;
    source.playbackRate.value = rate;
    if (loop) {
      source.loop = true;
      source.loopStart = start;
      source.loopEnd = start + duration;
      source.start(when, start + duration * Math.random());
    } else {
      source.start(when, start, duration);
    }
    return source;
  }

  dispose(): void {
    this.controller.abort();
    this.buffer = undefined;
    this.fallback = undefined;
  }
}

// Buffer sources are single-use in Web Audio. Their downstream filters, panners
// and gain stages are bounded and reusable, even during a long destruction burst.
export class VoicePool {
  private readonly voices: Voice[] = [];
  private readonly cooldowns = new Map<string, number>();
  private eye?: Point;
  private world?: AcousticWorld;
  private yaw = 0;

  constructor(private readonly context: AudioContext, private readonly bank: SoundBank,
              private readonly output: AudioNode, private limit: number) {}

  setListener(world: AcousticWorld, eye: Point, yaw: number, limit: number): void {
    this.world = world;
    this.eye = eye;
    this.yaw = yaw;
    this.limit = limit;
    while (this.voices.length > limit) this.release(this.voices.pop()!);
    for (const voice of this.voices) {
      if (voice.source && voice.point) this.position(voice, false);
    }
  }

  private position(voice: Voice, initial: boolean): void {
    if (!this.eye || !voice.point || !this.world) return;
    const mix = spatialMix(this.world, this.eye, this.yaw, voice.point);
    const now = this.context.currentTime;
    const set = (param: AudioParam, value: number): void => {
      if (initial) {
        param.cancelScheduledValues(now);
        param.setValueAtTime(value, now);
      } else {
        param.setTargetAtTime(value, now, .032);
      }
    };
    set(voice.pan.pan, mix.pan);
    set(voice.filter.frequency, mix.cutoff);
    set(voice.gain.gain, mix.volume * voice.volume);
  }

  private createVoice(): Voice {
    const gain = this.context.createGain();
    const filter = this.context.createBiquadFilter();
    filter.Q.value = -3;
    const pan = this.context.createStereoPanner();
    gain.connect(filter).connect(pan).connect(this.output);
    const voice = { gain, filter, pan, volume: 1 };
    this.voices.push(voice);
    return voice;
  }

  play(name: Cue, options: Options = {}, group: string = name, cooldown = .035): boolean {
    const now = this.context.currentTime;
    if (now < (this.cooldowns.get(group) ?? 0)) return false;
    this.cooldowns.set(group, now + cooldown);
    const voice = this.voices.find(v => !v.source) ?? (this.voices.length < this.limit ? this.createVoice() : null);
    if (!voice) return false;
    voice.point = options.point;
    voice.volume = options.volume ?? 1;
    if (voice.point) {
      this.position(voice, true);
    } else {
      for (const param of [voice.gain.gain, voice.pan.pan, voice.filter.frequency]) param.cancelScheduledValues(now);
      voice.gain.gain.setValueAtTime(voice.volume, now);
      voice.pan.pan.setValueAtTime(options.pan ?? 0, now);
      voice.filter.frequency.setValueAtTime(18000, now);
    }
    const source = this.bank.play(name, voice.gain, options.pitch ?? 1, options.delay);
    voice.source = source;
    source.onended = () => {
      source.disconnect();
      voice.source = undefined;
      voice.point = undefined;
    };
    return true;
  }

  private release(voice: Voice): void {
    if (voice.source) {
      voice.source.onended = null;
      voice.source.stop();
      voice.source.disconnect();
    }
    voice.gain.disconnect();
    voice.filter.disconnect();
    voice.pan.disconnect();
  }

  clear(): void {
    for (const voice of this.voices) this.release(voice);
    this.voices.length = 0;
    this.cooldowns.clear();
    this.eye = this.world = undefined;
  }
}

/** Prepare the expensive convolution once at world entry, outside the player update.
 * While paused both ends are disconnected. A quick resume must not replay the old tail.
 */
export class RoomReverb {
  private readonly echo: ConvolverNode;
  private readonly lowpass: BiquadFilterNode;
  private readonly level: GainNode;
  private silentUntil = 0;

  constructor(private readonly context: AudioContext) {
    this.lowpass = context.createBiquadFilter();
    this.lowpass.frequency.value = 4900;
    this.lowpass.Q.value = -3;
    this.echo = context.createConvolver();
    this.echo.normalize = false;
    this.echo.buffer = roomImpulse(context);
    this.level = context.createGain();
    this.lowpass.connect(this.echo).connect(this.level);
  }

  connect(input: AudioNode, output: AudioNode): void {
    input.connect(this.lowpass);
    this.level.gain.setValueAtTime(0, this.context.currentTime);
    this.level.connect(output);
  }

  update(amount: number): void {
    const now = this.context.currentTime;
    if (now >= this.silentUntil) this.level.gain.setTargetAtTime(amount, now, .16);
  }

  disconnect(): void {
    const now = this.context.currentTime;
    this.silentUntil = now + .91;
    this.level.gain.cancelScheduledValues(now);
    this.level.disconnect();
  }

  dispose(): void {
    this.disconnect();
    this.lowpass.disconnect();
    this.echo.disconnect();
  }
}

function roomImpulse(context: AudioContext): AudioBuffer {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(2, Math.ceil(rate * .91), rate);
  for (let channel = 0; channel < 2; channel++) {
    const y = buffer.getChannelData(channel);
    for (let i = Math.floor(rate * .025); i < y.length; i++) {
      const t = i / rate;
      y[i] = (Math.random() - .5) * Math.sqrt(23 / rate) * Math.exp(-t / .163);
    }
    for (const [delay, amplitude] of [[.016, .24], [.027, -.18], [.041, .16], [.079, .12], [.123, -.09]]) {
      y[Math.floor(rate * (delay + (Math.random() - .5) * .007))] += amplitude;
    }
  }
  return buffer;
}

/** Visit-local world mix. The room return and the outdoor sound never process UI or music. */
export class WorldMix {
  readonly voices: VoicePool;
  private readonly dry: GainNode;
  private readonly air: BiquadFilterNode;
  private readonly wind: GainNode;
  private readonly leaves: GainNode;
  private readonly loops: AudioBufferSourceNode[] = [];
  private readonly wildlife: VoicePool;
  private readonly field: StereoPannerNode;
  private nextCall = 0;
  private lastOutside?: number;

  constructor(private readonly context: AudioContext, private readonly bank: SoundBank,
              output: AudioNode, private readonly room: RoomReverb) {
    this.dry = context.createGain();
    this.dry.connect(output);
    this.room.connect(this.dry, output);
    this.voices = new VoicePool(context, bank, this.dry, 8);

    this.wind = context.createGain();
    this.leaves = context.createGain();
    this.air = context.createBiquadFilter();
    this.air.Q.value = -3;
    this.field = context.createStereoPanner();
    this.wind.gain.value = this.leaves.gain.value = 0;
    this.wind.connect(this.air);
    this.leaves.connect(this.air);
    this.air.connect(this.field).connect(output);
    this.wildlife = new VoicePool(context, bank, this.air, 2);
  }

  private startWind(): void {
    for (const side of [-1, 1]) {
      const pan = this.context.createStereoPanner();
      pan.pan.value = .74 * side;
      pan.connect(this.wind);
      this.loops.push(this.bank.play("wind", pan, 1 + side * .075, 0, true));
    }
    this.loops.push(this.bank.play("boughs", this.leaves, .94, 0, true));
    this.nextCall = this.context.currentTime + .6 + Math.random() * 1.2;
  }

  updateEnvironment(scene: Surroundings, yaw: number, day: number, height: number, speed: number): void {
    const now = this.context.currentTime;
    const { outside, room, foliage } = scene;
    this.room.update(room);
    if (!this.bank.ready) return;
    if (!this.loops.length) this.startWind();
    const high = clamp((height - 54) / 45, 0, 1);
    const breeze = 1 + high * .72 + clamp((speed - 6) / 22, 0, 1);
    this.wind.gain.setTargetAtTime(.065 + .83 * outside * breeze, now, .21);
    this.leaves.gain.setTargetAtTime(outside * (.25 + 1.27 * foliage), now, .28);
    this.air.frequency.setTargetAtTime(490 + 12800 * outside, now, .16);
    this.field.pan.setTargetAtTime(bearing(scene.openingX, scene.openingZ, yaw), now, .12);
    if (this.lastOutside !== undefined && this.lastOutside < .2 && outside >= .4) {
      this.nextCall = now + .72 + Math.random() * .47;
    }
    this.lastOutside = outside;
    if (now < this.nextCall || outside < .3 || high >= 1) return;
    const daytime = Math.random() < day;
    this.wildlife.play(daytime ? "bird" : "cricket", {
      pitch: .89 + Math.random() * .23,
      volume: (.76 + .34 * foliage) * Math.sqrt(outside) * (1 - high),
      pan: Math.random() * 1.44 - .72
    });
    this.nextCall = now + (daytime ? 5 + Math.random() * 15 : 1.6 + Math.random() * 5);
  }

  dispose(): void {
    this.voices.clear();
    this.wildlife.clear();
    for (const source of this.loops) {
      source.stop();
      source.disconnect();
    }
    this.dry.disconnect();
    this.room.disconnect();
    this.field.disconnect();
    this.air.disconnect();
    this.wind.disconnect();
    this.leaves.disconnect();
  }
}
