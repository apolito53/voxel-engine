import assert from "node:assert/strict";
import { PerspectiveCamera } from "three";
import { BLOCKS, PLACEABLE_BLOCKS } from "../src/blocks";
import { createBlockHotbarItems, createToolHotbarItems, getHotbarPrimaryAction, getHotbarSecondaryAction } from "../src/hotbar";
import { createVoxelSandboxItemRegistry } from "../src/items";
import { PlayerController } from "../src/player";
import { LOOK_SENSITIVITY, WALK_SPEED } from "../src/playerMovement";
import { touchToolHint } from "../src/touchControls";
import { TouchInput, touchSensitivity, touchStick } from "../src/touchInput";

function withPlayer(check: (player: PlayerController, input: TouchInput) => void): void {
  const globals = globalThis as { document?: Document };
  const oldDocument = globals.document;
  const canvas = Object.assign(new EventTarget(), {
    focus: () => assert.fail("touch should leave focus alone"),
    requestPointerLock: () => assert.fail("touch should never request pointer lock")
  });
  globals.document = Object.assign(new EventTarget(), {
    pointerLockElement: null,
    body: { classList: { toggle: () => false } }
  }) as unknown as Document;
  try {
    const player = new PlayerController(new PerspectiveCamera(), canvas as unknown as HTMLElement, {
      isSolid: (_x, y) => y < 0
    });
    const input = new TouchInput();
    player.touchInput = input;
    player.teleportToFeetPosition({ x: 0, y: 0, z: 0 });
    player.resume();
    player.update(1 / 60);
    assert.ok(player.onGround);
    check(player, input);
    player.dispose();
  } finally {
    if (oldDocument) globals.document = oldDocument;
    else delete globals.document;
  }
}

export const touchInputTests = [
  {
    name: "inventory touch actions follow the active tool and every block material",
    run() {
      const registry = createVoxelSandboxItemRegistry(BLOCKS, PLACEABLE_BLOCKS);
      const tools = createToolHotbarItems();
      const describe = (item: typeof tools[number]) =>
        touchToolHint(getHotbarPrimaryAction(item, registry), getHotbarSecondaryAction(item, registry));
      assert.deepEqual(tools.map(describe), ["No action", "Edit", "Throw · Aim", "Fire · Aim"]);
      for (const block of createBlockHotbarItems(PLACEABLE_BLOCKS)) assert.equal(describe(block), "Erase · Place");
    }
  },
  {
    name: "player movement touch sticks have radial dead zones, analog travel and bounded diagonals",
    run() {
      assert.deepEqual(touchStick(0, 0, 0), { x: 0, y: 0 });
      assert.deepEqual(touchStick(8, -8, 100), { x: 0, y: 0 });
      assert.ok(Math.abs(touchStick(0, -56, 100).y + 0.5) < 1e-9);
      assert.deepEqual(touchStick(300, -400, 100), { x: 0.6, y: -0.8 });
      assert.equal(touchSensitivity(0), 0.25);
      assert.equal(touchSensitivity(999), 2);
      assert.equal(touchSensitivity(NaN), 1);
    }
  },
  {
    name: "player movement touch walk strength and keyboard input share one speed limit",
    run() {
      withPlayer((player, input) => {
        const settle = () => { for (let i = 0; i < 40; i++) player.update(1 / 60); };
        input.move = touchStick(0, -56, 100);
        settle();
        assert.ok(Math.abs(player.velocity.z + WALK_SPEED / 2) < 1e-6);
        assert.equal(player.keys.size, 0);
        player.keys.add("KeyD");
        input.move = touchStick(0, -1, 1);
        settle();
        assert.ok(player.velocity.x > 0 && player.velocity.z < 0);
        assert.ok(Math.abs(player.velocity.length() - WALK_SPEED) < 1e-6);
        input.reset();
        settle();
        assert.ok(player.keys.has("KeyD"));
        assert.ok(Math.abs(player.velocity.x - WALK_SPEED) < 1e-6);
      });
    }
  },
  {
    name: "player movement touch look is time based, clamps pitch and ignores compatibility mouse motion",
    run() {
      withPlayer((player, input) => {
        const turn = (frames: number) => {
          player.yaw = 0;
          input.look = touchStick(1, 0, 1);
          for (let i = 0; i < frames; i++) player.update(1 / frames);
          return player.yaw;
        };
        const yaw = turn(30);
        assert.ok(yaw < -Math.PI);
        assert.ok(Math.abs(turn(90) - yaw) < 1e-6);
        input.sensitivity = touchSensitivity(50);
        assert.ok(Math.abs(turn(60) - yaw / 2) < 1e-6);
        const before = player.yaw;
        player.handleMouse({ movementX: 50, movementY: 50 } as MouseEvent);
        assert.equal(player.yaw, before);
        player.applyLookDelta(0, 10);
        assert.equal(player.pitch, -Math.PI / 2 + 0.02);
        player.touchInput = null;
        player.handleMouse({ movementX: 50, movementY: 0 } as MouseEvent);
        assert.equal(player.yaw, before - LOOK_SENSITIVITY * 50);
      });
    }
  },
  {
    name: "player movement touch jump survives a short tap exactly once and respects cancellation",
    run() {
      withPlayer((player, input) => {
        input.pressJump();
        input.releaseJump(true);
        player.update(1 / 60);
        assert.ok(player.onGround);
        input.pressJump();
        input.releaseJump(false);
        player.update(1 / 60);
        assert.ok(!player.onGround && player.velocity.y > 0);
        for (let i = 0; i < 90; i++) player.update(1 / 60);
        assert.ok(player.onGround);
        input.crouch = true;
        player.update(1 / 60);
        assert.ok(player.crouching);
      });
    }
  },
  {
    name: "player movement touch flight, boost and held jump clear safely for pause and terminal",
    run() {
      withPlayer((player, input) => {
        player.teleportToFeetPosition({ x: 0, y: 5, z: 0 });
        player.toggleFlight();
        input.sprint = true;
        input.pressJump();
        player.update(1 / 60);
        assert.ok(player.isSprintFeedbackActive() && player.velocity.y > 0);
        input.releaseJump(false);
        input.crouch = true;
        player.update(1 / 30);
        assert.ok(player.velocity.y < 0);
        for (const suspend of [() => player.pause(), () => player.suspendForTextInput()]) {
          input.move = { x: 1, y: 0 };
          input.look = { x: 0, y: -1 };
          input.pressJump();
          input.sprint = input.crouch = true;
          input.sensitivity = 0.75;
          suspend();
          player.resume();
          player.domElement.dispatchEvent(new Event("click"));
          assert.ok(player.active && player.flying && !player.pendingLock);
          assert.ok(!player.hasFlightMovementInput() && !player.isSprintHeld());
          assert.ok(!input.readJump() && input.turnY === 0);
          assert.equal(input.sensitivity, 0.75);
        }
      });
    }
  }
];
