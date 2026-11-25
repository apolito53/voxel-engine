import assert from "node:assert/strict";
import { mock } from "node:test";
import { WorldMusic } from "../src/worldMusic";

export async function checkWorldMusic(): Promise<void> {
  let timeMs = 0;
  let blockFirstPlay = true;
  const track = Object.assign(new EventTarget(), {
    src: "",
    pause: mock.fn(),
    play: mock.fn(async () => {
      if (blockFirstPlay) {
        blockFirstPlay = false;
        throw new DOMException("A gesture is required", "NotAllowedError");
      }
    }),
    removeAttribute: mock.fn(),
    load: mock.fn()
  });
  const source = { connect: mock.fn(), disconnect: mock.fn() };
  const context = { createMediaElementSource: () => source };
  mock.method(Math, "random", () => 0.5);
  mock.method(performance, "now", () => timeMs);
  mock.timers.enable({ apis: ["setTimeout"] });
  const advance = (ms: number) => {
    timeMs += ms;
    mock.timers.tick(ms);
  };

  const music = new WorldMusic(context as unknown as AudioContext, {} as GainNode, track as unknown as HTMLAudioElement);
  try {
    music.setActive(true);
    advance(12_500);
    music.setActive(false);
    advance(60_000);
    music.setActive(true);
    advance(19_999);
    assert.equal(track.src, "", "the opening silence survives hiding the page without fetching the asset");
    advance(1);
    await Promise.resolve();
    assert.equal(track.play.mock.callCount(), 1);
    advance(60_000);
    assert.equal(track.play.mock.callCount(), 1, "an autoplay denial waits for input");
    music.retryFromUserGesture();
    music.retryFromUserGesture();
    advance(2_000_000);
    assert.equal(track.play.mock.callCount(), 2, "gestures and elapsed time cannot layer another performance");

    track.dispatchEvent(new Event("ended"));
    advance(100_000);
    music.setActive(false);
    advance(1_800_000);
    music.setActive(true);
    advance(799_999);
    assert.equal(track.play.mock.callCount(), 2, "the repeat gap starts at the end and freezes while muted");
    advance(1);
    assert.equal(track.play.mock.callCount(), 3);
    track.dispatchEvent(new Event("ended"));
  } finally {
    try {
      music.dispose();
      advance(2_000_000);
    } finally {
      mock.timers.reset();
      mock.reset();
    }
  }
  assert.equal(track.play.mock.callCount(), 3, "leaving the world cancels the outstanding cue");
  assert.equal(source.disconnect.mock.callCount(), 1);
}
