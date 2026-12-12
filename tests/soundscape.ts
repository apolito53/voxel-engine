import assert from "node:assert/strict";
import cues from "../assets/sfx/cues.json";
import { BLOCK, BLOCKS } from "../src/blocks";
import {
  listenToTerrain, soundMaterial, spatialMix, StrideTracker, surfaceUnderfoot, voiceLimit,
  type AcousticWorld, type PlayerMotion
} from "../src/soundscape";
import { VoicePool, type SoundBank } from "../src/soundMixer";

const eye = { x: .5, y: 3.5, z: .5 };
const air: AcousticWorld = {
  getBlock: () => BLOCK.air,
  getCellCollisionBoxes: () => null,
  getTopBlock: () => ({ block: BLOCK.air, y: 0 }),
  isColumnLoaded: () => true
};

function chamber(hole: boolean): AcousticWorld {
  return {
    ...air,
    getBlock(x, y, z) {
      if (hole && z === -3 && x === -1 && y === 3) return BLOCK.air;
      return Math.abs(x) <= 3 && Math.abs(z) <= 3 && (Math.abs(x) === 3 || Math.abs(z) === 3 || y === 6)
        ? BLOCK.stone : BLOCK.air;
    },
    getTopBlock: (x, z) => Math.abs(x) <= 3 && Math.abs(z) <= 3 ? { block: BLOCK.stone, y: 6 } : { block: BLOCK.air, y: 0 }
  };
}

export const soundscapeTests = [
  {
    name: "soundscape covers every solid material and keeps the authored clips disjoint",
    run() {
      for (const [id, block] of Object.entries(BLOCKS)) {
        if (!block.solid) continue;
        const mat = soundMaterial(Number(id));
        for (const verb of ["step", "land", "place", "hit", "break"] as const) {
          assert.ok(cues[`${mat}.${verb}`].length >= 2);
        }
      }
      assert.equal(soundMaterial(BLOCK.lanternAsh), "leaves");
      assert.equal(soundMaterial(BLOCK.rainWillow), "leaves");
      assert.equal(soundMaterial(BLOCK.honeyOak), "leaves");
      assert.notEqual(soundMaterial(BLOCK.moss), soundMaterial(BLOCK.stone));
      let end = 0;
      for (const [start, length] of Object.values(cues).flat().sort((a, b) => a[0] - b[0])) {
        assert.ok(start >= end && length > 0);
        end = start + length;
      }
    }
  },
  {
    name: "soundscape selects the supporting third, a ledge and the rolled-back landing surface",
    run() {
      const world = { ...air, getBlock: (x: number, y: number) => y !== 1 ? BLOCK.air : x < 0 ? BLOCK.wood : BLOCK.grass };
      assert.equal(surfaceUnderfoot(world, eye, 2.22, .21), BLOCK.grass);
      assert.equal(surfaceUnderfoot(world, { ...eye, x: -.15 }, 2), BLOCK.wood);
      const ledge = {
        ...world,
        getCellCollisionBoxes: () => [{ minX: 0, minY: 1, minZ: 0, maxX: 1/3, maxY: 4/3, maxZ: 1 }]
      };
      assert.equal(surfaceUnderfoot(ledge, eye, 4/3), BLOCK.grass);
      assert.equal(surfaceUnderfoot(ledge, { ...eye, x: .87 }, 4/3), BLOCK.rubble);
      assert.equal(surfaceUnderfoot(ledge, eye, 2), BLOCK.rubble, "a missing top is not a full cube");
    }
  },
  {
    name: "soundscape strides alternate, land once, and reset across pause and flight",
    run() {
      const tracker = new StrideTracker();
      const walk: PlayerMotion = { active: true, onGround: true, movementMode: "walk", speedMetersPerSecond: 4, verticalVelocity: 0 };
      const steps = Array.from({ length: 24 }, () => tracker.update(.04, walk)).filter(Boolean);
      assert.equal(steps.length, 2);
      assert.equal(steps[0]?.pan, -steps[1]!.pan);
      for (let i = 0; i < 6; i++) assert.equal(tracker.update(.04, { ...walk, onGround: false }), undefined);
      const touch = tracker.update(.04, { ...walk, verticalVelocity: -7 });
      assert.equal(touch?.action, "land");
      assert.equal(tracker.update(.04, walk), undefined);
      for (const override of [{ active: false }, { movementMode: "flight" as const }]) {
        tracker.update(.33, { ...walk, onGround: false });
        assert.equal(tracker.update(.5, { ...walk, ...override }), undefined);
        assert.equal(tracker.update(.04, { ...walk, verticalVelocity: -17 }), undefined);
      }
      assert.equal(tracker.update(.3, { ...walk, movementMode: "slide" })?.action, "slide");
    }
  },
  {
    name: "soundscape opens toward a newly carved off-axis window and closes again",
    run() {
      const point = { x: -.5, y: 3.5, z: -2.5 };
      const sealed = listenToTerrain(chamber(false), eye, point);
      const vent = listenToTerrain(chamber(true), eye, point);
      assert.equal(sealed.outside, 0);
      assert.ok(sealed.room > .8);
      assert.ok(vent.outside > .4 && vent.outside < 1);
      assert.ok(vent.openingX < 0 && vent.openingZ < 0);
      assert.equal(listenToTerrain(chamber(false), eye, point).outside, 0);
      const grove = listenToTerrain({ ...air, getBlock: (_x, y) => y === 5 ? BLOCK.honeyOak : BLOCK.air }, eye);
      assert.equal(grove.outside, 1);
      assert.ok(grove.foliage > 0 && grove.room < .1);
    }
  },
  {
    name: "soundscape turns with the listener and muffles only intervening solid geometry",
    run() {
      const source = { ...eye, x: 7.5 };
      const wall: AcousticWorld = { ...air, getBlock: x => x === 2 || x === 7 ? BLOCK.stone : BLOCK.air };
      const cut = { ...wall, getCellCollisionBoxes: (x: number) => x === 2 ?
        [{ minX: 2, maxX: 3, minY: 3, maxY: 3.333, minZ: 0, maxZ: 1 }] : null };
      const open = spatialMix(cut, eye, 0, source);
      const closed = spatialMix(wall, eye, 0, source);
      assert.ok(open.pan > .8 && spatialMix(cut, eye, Math.PI, source).pan < -.8);
      assert.ok(closed.cutoff < open.cutoff && closed.volume < open.volume);
      assert.ok(open.volume < spatialMix(air, eye, 0, { ...eye, x: 2 }).volume);
      assert.equal(open.cutoff, spatialMix(air, eye, 0, source).cutoff);
      assert.equal(listenToTerrain({ ...air, isColumnLoaded: () => false, getBlock: () => assert.fail() }, eye).outside, 0);
    }
  },
  {
    name: "soundscape limits burst voices, reuses finished channels and stops delayed sounds on exit",
    run() {
      let allocated = 0, stopped = 0;
      const param = { value: 0, cancelScheduledValues() {}, setValueAtTime() {}, setTargetAtTime() {} };
      const node = { gain: param, frequency: param, Q: param, pan: param, connect() { return this; }, disconnect() {} };
      const context = { currentTime: 0, createGain: () => { allocated++; return node; },
        createStereoPanner: () => node, createBiquadFilter: () => node };
      const sources: { onended?: () => void }[] = [];
      const bank = { play() {
        const source = { stop() { stopped++; }, disconnect() {} };
        sources.push(source);
        return source;
      }};
      const pool = new VoicePool(context as unknown as AudioContext, bank as unknown as SoundBank,
        node as unknown as AudioNode, voiceLimit("potato"));
      for (let i = 0; i < 1000; i++) pool.play("stone.break", {}, "burst");
      assert.equal(allocated, 1);
      sources[0].onended!();
      context.currentTime = 1;
      assert.ok(pool.play("settle", { delay: 1 }));
      assert.equal(allocated, 1);
      for (let i = 0; i < 1000; i++) pool.play("wood.hit", {}, "chop", 0);
      assert.equal(allocated, voiceLimit("potato"));
      assert.ok(allocated < voiceLimit("normal"));
      pool.clear();
      assert.equal(stopped, allocated);
    }
  }
];
