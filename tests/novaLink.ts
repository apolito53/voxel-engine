import assert from "node:assert/strict";
import * as THREE from "three";
import type { BirdWildlifeWorld } from "../src/birdWildlifeCollision";
import { NovaFlight } from "../src/novaFlight";
import { NovaLink, type DroneContext } from "../src/novaLink";
import { NovaLinkHost } from "../src/novaLinkHost";
import { NovaPilot } from "../src/novaPilot";
import { droneCamera } from "../src/novaVision";

function visit() {
  const pilot = new NovaPilot();
  const player = new THREE.Vector3(0, 3, 0);
  const forward = new THREE.Vector3(0, 0, -1);
  const world: BirdWildlifeWorld & { highestSolidY(): number } = {
    highestSolidY: () => 0, getColumnTopHeight: () => 1,
    isSolid: (_x, y) => y === 0, isColumnLoaded: () => true
  };
  pilot.setActive(true, player, forward, world);
  const flight = new NovaFlight(pilot, player, world);
  const spoken: string[] = [];
  let now = 0;
  const context: DroneContext = {
    flight,
    state: () => "playing",
    inspect: () => ({ point: now }),
    look: () => ({ current: now }),
    capture: async () => ({ mimeType: "image/png", data: String(now) }),
    say: text => spoken.push(text),
    changed: () => {},
    wake: () => {}
  };
  const link = new NovaLink(context, () => now);
  const call = (name: string, args: object = {}, driverGeneration = 1, connectionId = "a") =>
    link.execute({ id: "rpc", connectionId, driverGeneration, name: "nova_" + name,
      args: { worldEpoch: link.worldEpoch, ...args } });
  const claim = () => call("claim", {}, 0);
  function advance(ms: number) {
    now += ms;
    link.update(ms / 1000);
  }
  return { pilot, player, forward, world, flight, context, link, call, claim, spoken, advance };
}

export const novaLinkTests = [
  {
    name: "nova link separates observers, worlds, renewals, handoffs and timeout",
    async run() {
      const { call, claim, advance, link, flight } = visit();
      await call("status");
      await call("look");
      for (const name of ["vision", "observe", "events", "move", "say"]) {
        await assert.rejects(call(name), /Claim Nova/);
      }
      await assert.rejects(call("claim", { worldEpoch: "previous" }, 0), /World changed/);
      await claim();
      await assert.rejects(call("claim", {}, 1, "b"), /still active/);
      await assert.rejects(call("hold", { requestId: "h", worldEpoch: "previous" }), /World changed/);
      advance(31000);
      await call("claim");
      await assert.rejects(call("observe"), /Claim Nova/);
      await call("observe", {}, 2);
      await call("claim", {}, 3, "b");
      await assert.rejects(call("release", {}, 2), /Stale/);
      await call("hold", { requestId: "h" }, 4, "b");
      assert.equal(flight.mode, "hovering");
      advance(119999);
      await call("observe", {}, 4, "b");
      advance(1);
      assert.equal(link.claimed, false);
      assert.equal(flight.mode, "following");
      await assert.rejects(call("vision", {}, 4, "b"), /Claim Nova/);
      await call("claim", {}, 4, "b");
      await call("release", {}, 5, "b");
      assert.equal(link.claimed, false);
    }
  },
  {
    name: "nova link pairs the question view with its prompt and delivers plain text only once",
    async run() {
      const { call, claim, advance, link, spoken } = visit();
      link.ask("What am I looking at?");
      await claim();
      advance(400);
      const snapshot = await call("vision");
      const { messageId } = snapshot.value as { messageId: string };
      assert.ok(messageId);
      assert.equal(snapshot.image?.data, "0");
      assert.equal((await call("vision")).image?.data, "400");
      const reply = { requestId: "reply", to: "player", replyTo: messageId, text: "/help <b>" };
      await assert.rejects(call("say", { ...reply, to: "other" }), /Only the player/);
      const first = await call("say", reply);
      assert.deepEqual(await call("say", reply), first);
      await assert.rejects(call("say", { ...reply, text: "different" }), /already used/);
      await assert.rejects(call("say", { ...reply, requestId: "again" }), /answered question/);
      await assert.rejects(call("command", { text: "help" }), /Unsupported/);
      assert.deepEqual(spoken, [reply.text]);
      assert.equal(link.waiting, 0);
    }
  },
  {
    name: "nova link retains pending questions across event overflow and clears on exit",
    async run() {
      const { call, claim, link } = visit();
      await claim();
      for (let i = 0; i < 20; i++) link.ask("question " + i);
      assert.throws(() => link.ask("overflow"), /inbox is full/);
      for (let i = 0; i < 50; i++) await call("say", { requestId: "s" + i, to: "player", text: "hello" });
      const { value } = await call("events");
      assert.equal((value as { gap: boolean }).gap, true);
      assert.equal(link.waiting, 20);
      const { inbox } = (await call("observe")).value as { inbox: { id: string }[] };
      await call("say", { requestId: "reply", to: "player", text: "hello", replyTo: inbox[1].id });
      link.ask("more");
      assert.equal(link.waiting, 20);
      link.close();
      assert.equal(link.waiting, 0);
      await assert.rejects(call("status"), /ended/);
    }
  },
  {
    name: "nova link host confines access to the invitation and sanitizes unexpected errors",
    async run() {
      const requests: string[] = [];
      const code = "ABCDEFGHJKLMNPQR";
      let ready = false;
      const host = new NovaLinkHost(async (input, options) => {
        const url = new URL(String(input));
        const action = url.pathname.split("/").pop()!;
        requests.push(action);
        assert.equal(url.origin, "https://nova-colony.fly.dev");
        assert.equal(options?.credentials, "omit");
        assert.equal(options?.redirect, "error");
        const auth = new Headers(options?.headers).get("Authorization");
        if (action === "open") {
          assert.equal(auth, null);
          return Response.json({ sessionId: code, hostToken: "test-host" });
        }
        assert.equal(auth, "Bearer test-host");
        assert.equal(url.searchParams.get("sessionId"), code);
        if (action === "poll") {
          assert.ok(ready);
          return Response.json({ call: { id: "test", name: "nova_status", connectionId: "a",
            args: {}, driverGeneration: 0 } });
        }
        if (action === "result") {
          assert.deepEqual(JSON.parse(String(options?.body)), { id: "test", ok: false, error: "Drone unavailable" });
          host.close();
        }
        return Response.json({});
      });
      await host.run(id => { ready = id === code; }, async () => { throw Error("private detail"); });
      assert.deepEqual(requests, ["open", "poll", "result", "close"]);
    }
  },
  {
    name: "nova link blocks fresh views and flight while hidden and discards late images",
    async run() {
      const { call, claim, context, link } = visit();
      await claim();
      for (const state of ["paused", "hidden"] as const) {
        context.state = () => state;
        await assert.rejects(call("vision"), /Resume/);
        await assert.rejects(call("hold", { requestId: "pause" }), /Resume/);
        await assert.rejects(call("move", { requestId: "pause", x: 1, y: 0 }), /Resume/);
      }
      context.state = () => "playing";
      const pending = call("vision");
      link.close();
      await assert.rejects(pending, /Invitation changed/);
    }
  },
  {
    name: "nova flight checks the swept hull and reports interrupted, blocked and arrived",
    async run() {
      const { call, claim, world, flight, advance, pilot } = visit();
      await claim();
      const move = { x: 2, y: -1, requestId: "m" };
      const start = pilot.object.position.clone();
      await assert.rejects(call("move", { ...move, x: 25 }), /clear flight/);
      world.isColumnLoaded = x => x !== 1;
      await assert.rejects(call("move", move), /clear flight/);
      world.isColumnLoaded = () => true;
      world.getCellCollisionBoxes = (x, y, z) => x === 1 && y === 5 && z === -1
        ? [{ minX: 1, maxX: 1.1, minY: 5, maxY: 6, minZ: -1, maxZ: 0 }] : null;
      await assert.rejects(call("move", move), /clear flight/);
      world.getCellCollisionBoxes = undefined;
      await call("move", move);
      await call("move", { ...move, requestId: "m2", mode: "interrupt" });
      world.isSolid = x => x === 1;
      advance(1000);
      assert.ok(start.equals(pilot.object.position));
      world.isSolid = () => false;
      await call("move", { ...move, requestId: "m3" });
      advance(1000);
      assert.deepEqual(pilot.object.position.toArray(), [2.5, start.y, -0.5]);
      assert.equal(flight.mode, "hovering");
      advance(12000);
      assert.equal(flight.mode, "following");
      const { events } = (await call("events")).value as { events: { kind: string }[] };
      assert.deepEqual(events.map(e => e.kind), ["moving", "interrupted", "moving", "blocked", "moving", "arrived"]);
    }
  },
  {
    name: "nova escort clears an uphill neighbor, stays in view and follows boosted flight",
    async run() {
      const { pilot, player, world, forward, claim, flight } = visit();
      // The center column is clear. The near edge of the ring overlaps the ridge.
      world.isSolid = (x, y) => x === 1 && y <= 3;
      await claim();
      const p = pilot.object.position;
      for (let i = 0; i < 240; i++) pilot.update(1 / 60, player, forward, world);
      assert.ok(p.x > 2 && p.z < -3 && p.y > 4.71);
      assert.ok(flight.destinations().length > 0);
      const gaze = p.clone().sub(player).normalize();
      for (let i = 0; i < 120; i++) pilot.update(1 / 60, player, gaze, world);
      assert.ok(gaze.dot(p.clone().sub(player).normalize()) > 0.99);
      for (let i = 0; i < 120; i++) {
        player.z -= 1.5;
        pilot.update(1 / 60, player, forward, world);
      }
      assert.ok(p.distanceTo(player) < 6 && p.z < player.z);
      const camera = droneCamera(pilot.object, 128);
      const nose = pilot.object.getObjectByName("Nova pilot direction marker")!;
      const sight = nose.getWorldPosition(new THREE.Vector3()).sub(p).normalize();
      assert.ok(camera.getWorldDirection(new THREE.Vector3()).dot(sight) > 0.999);
      assert.ok(camera.position.equals(p));
    }
  }
];
