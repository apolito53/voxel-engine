# Performance And Hitch Logging

Voxel has local and deployed logging paths so performance debugging can use
fresh evidence instead of stale vibes.

## Local Ports

- App server: `127.0.0.1:5173`
- Hitch/combat-log receiver: `127.0.0.1:5174`
- Preview server: `127.0.0.1:4173`

Run the app with:

```powershell
.\start.ps1
```

Run the local receiver in a second terminal when you want fallback logs and
visual runs:

```powershell
npm.cmd run debug:logs
```

`5174` is reserved for the receiver. Do not use it as a temporary Vite port.

## Server Markers

`npm.cmd run dev -- --port 5173` and the startup scripts use
`scripts/dev-server.mjs`, which appends a marker to
`logs/server-starts-YYYY-MM-DD.jsonl` before Vite starts.

Markers include branch, commit, dirty state, package version, port, and runtime
metadata. Use them to tie hitch logs to the exact code pass that produced them.

## Runtime Hitch Records

The Lights section in F3 and hitch records distinguish selected Lamp sources
from Lantern Ash pods using spare point lights. Active proxies count both.
Block-light-only overflow counts Lamps, since pods have no voxel-light field.

The debug overlay and hitch logger capture:

- 45ms+ frame spikes.
- At most one sustained sub-60-FPS sample per second.
- CPU buckets for player, chunk, physics, mesh, minimap, render, and other work.
- Split physics timings for toy motion, impact application, Rapier debris
  flush/step/sync, support-collider collection/sync, debris settling, budget
  enforcement, cleanup, broadphase, rubble settling, and render-proxy sync.
- Chunk visibility split into loaded chunks, frustum chunks, actually rendered
  chunks, and chunks hidden behind the opaque fog wall.
- Rigid debris body/collider pressure.
- Debris lifecycle counters for support-cell invalidations, rigid debris,
  settler-clump, and detached VFX wakeups, settled pressure expiries, airborne
  pressure protections, and emergency airborne expiries.
- Adaptive debris pressure and effective cap state.
- Worker-pool pressure: mode, capacity, queued jobs, running jobs, partial-mesh
  jobs, and average job/upload timing.
- Instanced debris render counts.
- Partial-block lattice/subvoxel pressure.
- Partial-mesh triangle pressure.
- Rubble cover stats when parked rubble exists.
- Browser-frame clues that subsystem buckets cannot fully see: RAF gap time,
  unaccounted JavaScript frame time, renderer draw/geometry counters, recent
  long tasks when the browser exposes them, and Chrome heap snapshots when
  available.

## Terrain Impact Hitches

In v0.29.0, Firefox recorded three startup hitches and 38 during terrain
damage. Rendering led all 41. The 36 shorter repeat spikes had a median
37 ms in rendering and 7 ms in physics. Match the combat event clock to
the frame start and end times. A following low-FPS sample can include the
previous slow frame in its RAF interval.

Two fresh-profile comparisons used Firefox WebGL2, Super Ultra, a 1280×635
viewport, 2.1 seconds at home and about 1,500 loaded chunks. Each scripted
run made 65 impacts across a Superflat wall, eventually turning toward the
sun. All four runs ended with 47 partial blocks and 416 removed subcells.
These are local stress measurements. The player's Custom settings and
world were separate.

| From first impact through last | v0.29.0 | v0.29.1 |
| --- | --- | --- |
| Measured frames at least 45 ms | 56 / 53 | 0 / 0 |
| Median render time on repeat impacts | 31.15 / 30.7 ms | 5.75 / 5.8 ms |
| Median full frame on repeat impacts | 49.65 / 49.5 ms | 23.75 / 23.9 ms |
| WebGL links from the second impact onward | 284 / 263 | 0 / 0 |

One long RAF interval remained per patched run (46 and 47 ms). The
browser can still stall at startup or when turning into the sun after
immediate entry. Measure both RAF and JavaScript time when changing shader
preparation. Trying to finish the batches during gameplay introduced large
between-frame gaps.

The [main loop](../src/main.ts) submits separate batches at home for the
display and the sun's linear visibility query. With parallel compilation
it submits outstanding batches during loading. On other drivers quick entry
prioritizes impacts. [The light loop](../src/pointLightShader.ts) avoids
duplicating the lighting calculation for up to 32 reserved proxies. Shadow
samplers keep Three's original path. [Short-lived effects](../src/hitscanBoltTracer.ts)
retain one reusable group so short gaps cannot evict the last material
and force another link. [Dust](../src/debrisPoof.ts) renders in one draw
per view at the same peak of 672 particles.

## Parked Optimization Dead End

Do not retry partial-mesh draw capping as the next performance fix unless we
are deliberately doing exploratory cleanup work. The reverted v0.9.7 pass hid
far/off-budget partial-region meshes, but playtesting made the damaged terrain
read worse and the hitch logs showed negligible practical gain. The remaining
stress was dominated by projectile/physics work, while partial terrain is also
likely headed toward persistence. Future optimization should start from that
data model instead of masking partial visuals at render time.

Do not retry the reverted `v0.10.2` through `v0.10.4` rigid-debris cadence
throttle as a quick optimization either. Lowering/skipping the active debris
solver cadence made loose fragments feel wrong in playtesting even after visual
interpolation and fixed-step tweaks. Future debris performance work should start
from body count, sleep/island behavior, worker-compatible broadphase support, or
different debris gameplay rules rather than simply lowering the visible physics
rate.

Rigid-debris pressure relief starts at admission now: the full visual burst can
spawn, but only the most useful representative shards become Rapier bodies
before the first debris physics step. Overflow remains visible VFX, and
over-budget rigid bodies demote back to VFX before any shard expires.
Temporary rigid-debris support colliders are also prioritized: sleeping,
near-supported, falling, fast, and moving shards get collider scans first, while
calm unsupported airborne shards skip empty-air work until gravity, contact, or
known rubble/partial support makes them relevant. Each static refresh also
deduplicates support-cell probes before consulting the collision world, so a
dense crater pile cannot multiply the same terrain/partial/rubble query across
dozens of overlapping shards.

Runtime render failures use the same local JSONL path for small diagnostic
breadcrumbs. WebGL context loss/restoration, uncaught window errors, and
unhandled promise rejections are recorded with the current hitch pass, app
version, GPU string, renderer counters, quality state, and rigid-debris
snapshot. These records are intentionally not normal frame hitches; they exist
to explain cases where the DOM menu still responds but the world canvas stops
presenting.

Recent records are available in the browser at:

```js
globalThis.__VOXEL_HITCHES__()
```

Start a focused pass before a repro with:

```js
globalThis.__VOXEL_HITCH_START_PASS__("label")
```

When `npm.cmd run debug:logs` is listening, local records append as
pass-versioned JSONL under `logs/`.

If a log says a large RAF gap happened with only a tiny measured JavaScript
frame, treat that as a sign to investigate browser scheduling, GC, GPU
presentation, or driver stalls before blaming terrain, debris, or chunk code.
Render-led frame summaries lead with current-frame renderer counters before
stale recent long-task context, while low-FPS records still prefer current RAF
gap or overlapping long-task clues in the one-line summary.
Physics-led frame summaries include the largest measured physics subphase first
when it is at least 1ms, so a debris-pressure repro can distinguish Rapier step
time from support-collider churn, impact application, cleanup, or render-proxy
sync.
When support edits or pressure cleanup affect debris, hitch records also carry
the lifecycle counters. Nonzero emergency airborne expiries mean the final
safety valve removed flying shards; nonzero airborne protections mean ordinary
pressure relief deliberately spared them.

## Render Horizon

Chunk streaming and chunk rendering are separate policies. The engine keeps the
hidden streamed horizon loaded behind the hard fog wall, but chunk meshes stop
drawing once their chunk-ring distance is beyond fully opaque fog plus one
safety ring. This lowers far-horizon draw calls and triangles without reviving
the reverted partial-damaged-region draw cap.

The important F3/Hitch counters are:

- `loadedChunks`: streamed and available in memory.
- `frustumChunks`: loaded chunks that are currently inside the camera-priority
  frustum, or all loaded chunks when no priority frustum is active.
- `renderedChunks`: frustum chunks whose mesh is still visible to Three.js.
- `fogHiddenChunks`: frustum chunks intentionally hidden by opaque-fog horizon
  culling.

## Worker Pool

`src/workerPool.ts` is the shared browser-native CPU-job lane. It runs real
module Web Workers when available and keeps a sync fallback for tests,
unsupported browsers, or worker startup failures. The generic
`src/engineWorker.ts` routes chunk generation, chunk meshing, and damaged
partial-terrain region meshing through the same priority-aware protocol.

Chunk and partial-region worker results are buffered or revision-checked before
main-thread upload. That guard matters because terrain can change several times
while older mesh work is still in flight, and visible chunks should keep winning
the upload budget over stale or far-away work.

## Runtime Combat Records

The Combat panel in F3 keeps a short in-memory ring buffer for the latest damage
events, and local browser sessions also persist those events as JSONL under
`logs/combat/`.

Each persistent combat line includes:

- Source tool/core, such as Terraformer, Physics Core, Hitscan Core, Builder, or
  rubble collision.
- Terrain or rubble target coordinates.
- Damage applied, remaining HP, max HP, and destruction state.
- Affected `3x3x3` terrain sub-cell indexes, including global sub-cell
  coordinates when the Terraformer supplies exact targets.
- Repro context: app version, current URL, user agent, world id, selected item,
  and quality preset.

Normal Vite dev sessions write through the same-origin endpoint:

```text
POST /__voxel_combat_log -> logs/combat/
```

The `npm.cmd run debug:logs` receiver exposes the same endpoint on
`127.0.0.1:5174` as a fallback for preview or automation sessions. The browser
tries the Vite endpoint first, then the `5174` receiver. Failed batches are
dropped instead of requeued forever, because a down log receiver should not turn
a damage bug into a memory bug. The F3 Combat panel shows `disk sent`, `queued`,
and `failed` counts so you can tell whether the current repro is reaching disk.

## Deployed Logs

The Vercel build batches the same records to private Vercel Blob JSONL files
through `/api/hitch-log`.

Remote payloads include app version, hitch pass/session ids, source URL, browser
user agent, Vercel environment, deployment URL, git commit, and branch. The
local `.env.local` file contains the Blob token for CLI inspection and must stay
untracked.

Useful CLI flow:

```powershell
vercel blob list --prefix hitches --limit 20
vercel blob get <pathname> --access private
```

## Visual Runs

When the local receiver is running, browser visual tests can upload recordings
under `logs/visual-runs/YYYY-MM-DD/...`.

Each visual run can include:

- `recording.webm`
- Extracted video frames when local `ffmpeg` is available
- `manifest.json`
- `review.html`

Scenario snapshots and recording manifests include compact pressure/hitch
receipts so videos are not the only evidence.

## Idle Guard

Long-running idle sessions are guarded. Once chunk, mesh, save, debris, and
physics work has drained, the app stops the animation loop after five minutes
without input. Hidden/locked sessions use a low-frequency heartbeat instead of
continuous WebGL frames.
