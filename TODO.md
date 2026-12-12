# TODO

Shortlist of project direction that is worth keeping visible. This file is for
promoted work, not every fun idea that crosses the room.

## Current Recommended Next Slice

- Bird wildlife is implemented, with one-way high sky passes in `v0.25.1`,
  gradual acceleration, and lower solo birds that visit trees; see
  [wildlife](docs/wildlife.md). Nesting, audio, and an ecosystem are
  possible later slices, with no implementation chosen yet.
- Friendly NPC foundation is implemented in `v0.22.0`; see
  [friendly NPCs](docs/friendly-npcs.md) for behavior and current limits.
  Friendly Wanderers now defaults off behind the Debug experiment toggle.
  Persistent identities, destinations across streamed terrain, and richer
  interactions remain possible follow-ups, with no implementation chosen yet.
- Sunwashed's stronger-noise material set and connected tiling are implemented
  in `v0.24.0`; see [the art workflow](docs/terrain-art.md). All three study sets
  and earlier comparison passes are retained for future biome work.
- [Lantern Reach](docs/terrain-art.md#art-direction) became the art direction
  in `v0.29.0`. Sunwashed Song and the sunset islands are the playable
  references for future foliage work. Biomes remain open.
- Port the *First Uneasy Night* pines as a tree type in the base engine's seeded
  terrain. Keep the five tiers of drooping blue-green boughs and the variation
  in tree height and canopy width. See the [prototype geometry and palette](https://github.com/apolito53/voxel-engine-v2/blob/b203feae08032d652f72de7dec585b589b07c81a/src/firstNightArt.ts#L61-L110)
  and the [canopy generator](src/canopyTrees.ts).
- Stop polishing debris unless logs or playtesting show a blocking regression.
  The engine is stable enough to start adding gameplay-relevant systems again.
- Best next gameplay-feel lanes:
  1. Equipment slots and a deliberate pickup/drop loop
  2. Sound polish/content pass
- Treat rigid debris, worker scheduling, and partial terrain collision as
  maintenance/watchlist areas for now. They should not steal the whole roadmap
  unless a bug makes them unavoidable.
- Keep performance work evidence-led. Check Chrome logs, F3 counters, and
  repeatable stress scenes before optimizing something just because it feels
  suspicious.

## Parked: Future WebGPU Overhaul

- The old `experiment/gpu-ripple-field` WebGL2 branch is shelved. It proved
  useful renderer seams, compact terrain records, and diagnostics, but current
  `main` has moved too far ahead to merge that branch wholesale.
- Future GPU renderer work should start from current `main` on a fresh branch
  such as `experiment/webgpu-overhaul`, using
  `docs/future-webgpu-overhaul.md` as the planning breadcrumb.
- Keep the first WebGPU pass renderer-focused: backend contract, capability
  layer, explicit buffers, terrain pages, diagnostics, and disposal.
- Material-specific high-count debris belongs in the WebGPU visual lane later:
  leaves as floaty wind-sensitive particles, sand as clouds/spray, stone as
  chunky shards, and wood as long splinters. CPU/Rapier should keep only the
  gameplay-relevant pieces.
- Do not reopen this lane until we intentionally choose renderer architecture
  work again; equipment slots/pickup gameplay and sound remain the current
  mainline priorities.

## High Priority: Sound

- First engine slice shipped in `v0.12.0`: `src/audioEngine.ts` owns a
  browser-unlocked procedural Web Audio layer, `src/audioSettings.ts` owns
  persisted Sound/Master/SFX/UI settings, and `src/main.ts` feeds it typed
  engine events plus lightweight player motion snapshots.
- World music shipped in `v0.26.0` with *Between Arrivals*, quiet intervals
  between plays, and a separate saved Music Volume slider.
- Goal: add a real sound layer so movement, tools, terrain hits, material
  destruction, debris, projectiles, UI, Nova, weather, and future entities have
  readable feedback instead of the current silent prototype feel.
- Next slice should improve content quality and coverage: authored/generated
  source assets or richer synth profiles for Terraformer carve, block
  placement/removal, material poofs, debris hits, weather, and more distinct
  Nova companion cues.
- Material identity should drive sound flavor over time. Leaves can be soft and
  airy, sand/dirt more dusty, wood snappy, stone heavy/jagged, ember hotter and
  sharper, matching the existing material/debris personality direction.
- Add simple positional/spatial audio for world events after the non-spatial SFX
  path is stable. Keep listener updates tied to the player/camera, cap active
  voices per quality setting, and pool/reuse nodes so debris storms cannot turn
  audio into a CPU problem.
- Browser constraints matter: audio must handle muted autoplay policies,
  suspend/resume, tab visibility, device changes, and clean teardown during Vite
  reloads without leaving stale audio nodes alive.
- Future path: ambient biome loops, day/night/weather sound beds, occlusion or
  muffling through terrain, per-tool sound profiles, and bot/entity voices or cues.
- Validation shape: include unit coverage for audio settings/state helpers, a
  browser smoke test that confirms audio unlock and mute/volume behavior, a
  stress scene with many debris/material events, and a cleanup check across
  pause, world exit, and dev reload.

## Completed Foundation: Individual Light Sources

- First slice shipped in `v0.14.0` and was corrected through `v0.15.3`:
  placeable `Lamp` blocks register as radius-selected Three.js point lights
  from exposed fixture surfaces, rebuild from loaded/edited chunks, use a
  quality-tuned light radius, and coexist with the cheaper baked neutral
  face-shading baseline and live directional sunlight.
- The `v0.17.0` data foundation now renders through cached worker-built 0..15
  Lamp block-light arrays on normal chunks, carved partial terrain, and flying
  instanced debris. Partial cavities preserve aperture direction and light
  attenuation, while chunk and partial faces share smoothed corner gradients.
- The expensive smooth PointLight layer is now secondary and quality-scaled:
  Potato uses none, while Low through Super Ultra use stable budgets from 4 to
  32. Overflow Lamps remain emissive and block-light-backed instead of going
  dark, and quality changes retain allocated high-water proxy objects for reuse.
- Keep baked ambient/sky/underside shading and individual runtime lights
  conceptually separate. `voxelLighting.ts` supplies neutral readability;
  the clock-driven DirectionalLight owns sunlight direction, while block light
  remains an additive local layer.
- Reopen this lane for a named visual or performance repro, or when gameplay
  needs colored/emissive blocks, dynamic projectile glows, tool/Nova light
  pulses, or illumination-aware mechanics. Sub-cell propagation through intact
  partial material remains deliberately out of scope until it earns the cost.
- Check a chipped wall beside an intact wall in a sealed, unlit room. Full
  chunk faces use the enclosed sky-exposure bucket in `chunkLightOcclusion.ts`;
  partial geometry currently bakes the outdoor ambient value. Compare both
  again after opening the roof and with a Lamp present.

## Completed Foundation: Creative Inventory

- `v0.18.0` adds `src/inventory.ts`: fixed nullable-slot containers with
  normalization, max-stack limits, merge/remainder insertion,
  remove/split/transfer/swap operations, stable-id selection, and plain
  deep-cloneable save state.
- Inventory metadata now persists per world without an IndexedDB schema bump:
  active lane, independent selected item/block ids, and an 18-slot finite
  Backpack normalize against the current registry on read.
- The pause menu now exposes Items and Blocks creative catalogs plus the saved
  Backpack grid. `I` opens it, catalog picks resume play, and the bottom hotbar
  remains lane-specific.
- Current sandbox rules remain deliberately creative: Terraformer, cores, and
  blocks are unlimited-use; Unarmed is virtual; there is no ammo, durability,
  placement consumption, pickup, or drop behavior yet.
- Next equipment slice should decide what earns a finite stack, add explicit
  equipment slots, and design pickup/drop transfer as gameplay instead of
  quietly turning the editor sandbox into a survival inventory.
- Keep terrain editing, combat, building, and utility actions owned by item
  descriptors. Regression coverage should continue proving action routing when
  equipment and finite stacks arrive.

## Watchlist: Partial Terrain Traversal

- Current status: the old cross-block partial-hole collision task has largely
  shipped. Player movement now uses partial-block collision/support paths for
  fall-through holes, narrower seams, low partial ledges/stairs, vaults,
  clambers, and falling edge-grabs.
- Keep watching for collision/visual mismatches around weird damaged terrain:
  cross-block apertures, one-sub-block stairs, partial ledges, clamber/vault
  transitions, and debris piles near partial terrain.
- `docs/player-partial-collision-plan.md` is now a historical/audit reference,
  not the active next implementation plan.
- Do not reopen this lane unless playtesting finds a clear repro. When that
  happens, add a regression scene/test before patching the movement code again.

## Worker Migration Roadmap

- Current foundation: `WorkerPool` owns shared job protocol shape with clamped
  capacity, ids, stale revision rejection, cancellation, sync fallback, transfer
  bookkeeping, priority lanes, per-job-type telemetry, and buffered main-thread
  upload accounting.
- Completed browser-worker slices: partial-region geometry building plus chunk
  generation/meshing now run through the generic `engineWorker` and shared
  WorkerPool while the main thread keeps Three.js `BufferGeometry` ownership.
- Future worker targets should be chosen from logs, not vibes. The next likely
  worthwhile lane is decoupling loose-debris simulation state from Three proxy
  objects so rendering consumes plain arrays of transforms/material/shape ids.
- Only after that, prototype workerized loose-debris simulation with compact
  nearby-support snapshots. Keep player movement, core firing, terrain damage,
  gameplay decisions, SharedArrayBuffer, WASM threads, and OffscreenCanvas out
  of scope until the simpler worker pipeline proves its value.
- Bigger architecture fork to consider later: run a dedicated local/backend
  simulation host and treat the browser as the rendering/input interface. That
  would unlock normal host-side multi-threading, process-level CPU/core
  telemetry, richer profiling, heavier physics/world jobs, and cleaner log
  capture than browser APIs allow. Keep it as a deliberate backend experiment,
  not a panic rewrite.

## Rigid Debris Optimization Roadmap

- Current state: rigid debris is good enough for now. Recent passes split
  physics timings, capped Rapier admission at spawn time, preserved full visible
  break bursts as cheap VFX, reduced support-collider pressure, and fixed the
  detached-sleeper support bug that made debris float after the terrain below it
  changed.
- [Impact dust and shader reuse](docs/performance-hitch-logging.md#terrain-impact-hitches)
  shipped in v0.29.1. Compare immediate entry with time on the home screen
  when investigating remaining first-view and first-glare stalls on Firefox.
- Parked unless logs force it: parked sleepers, deeper workerized debris
  simulation, material-specific rigid behavior, and GPU motion for colliding shards.
- Do not revive partial-mesh draw caps or rigid-debris cadence throttling; both
  were playtested and parked because the visual/feel cost was not worth it.
- Do not keep nitpicking debris feel while the game has no sound, light tools,
  inventory, combat loop, entities, objectives, or world interaction structure.
  Yes, this note is here because we know exactly what we are like.
- If this lane reopens, require a named repro/stress scene and compare against
  current Chrome logs before changing behavior.

## Rigid Sub-Voxel Damage Objects

- Current direction: loose block debris is VFX, while block HP and the sparse
  3x3x3 partial-block bite lattice own durable terrain damage.
- Future experiment: let selected damaged sub-voxels promote into real rigid
  objects when that is the actual mechanic, instead of using generic debris
  bake-out as an accidental gameplay proxy.
- Keep this opt-in and local to impacted macro blocks. Do not activate the
  whole world as tiny rigid voxels.
- Useful first target: a heavily damaged bite cell or severed exposed chunk can
  detach as a rigid cuboid/shard, collide briefly, then either expire as VFX or
  intentionally become a placed terrain/cover object through a dedicated rule.
- Preserve material/HP accounting separately from visible shard count so
  graphics quality never changes gameplay value.

## Optional Nova model and voice follow-up

[Agent visits](docs/nova-companion.md) support live text and drone views when
an invited agent is active. The following ideas remain separate.

- [ ] Complete a hosted Colony Link visit after reconnecting the agent
  connector. Verify the driver claim, drone PNG, in-game reply and disconnect
  against a disposable browser world.

- Evaluate an opt-in backend that streams Responses API text when a player
  asks a question without an agent present. Keep credentials on the backend,
  make costs explicit and leave automatic commentary off by default.
- Decide which compact event journal details a player could opt into sharing.
  Candidates include world name and seed, selected block, quality preset,
  movement mode and speed, recent damage, rubble and frame hitches.
- Revisit realtime voice after text playtesting. Use short-lived credentials.

Official docs to re-check before implementation:
- Responses streaming: https://developers.openai.com/api/docs/guides/streaming
- Realtime WebRTC: https://developers.openai.com/api/docs/guides/realtime-webrtc
- Realtime client secrets: https://developers.openai.com/api/reference/resources/realtime/subresources/client_secrets

## Development Follow-up: Local Diagnostics

Verified in the owning sources during the 2026-11-07 startup review. These
follow-ups do not change the gameplay priorities above.

- Restrict the local collector's browser-origin policy to the intended local
  app origins. [scripts/hitch-log-server.mjs](scripts/hitch-log-server.mjs)
  binds to loopback but currently returns wildcard CORS headers.
- Add a documented disk-retention policy for generated hitch/combat logs,
  server markers, and visual runs, preserving deliberately retained evidence.
  The collector and [dev launcher](scripts/dev-server.mjs) currently append
  files without automatic rotation or expiry.
- Make local hitch/runtime-diagnostic delivery failures visible without
  disrupting the app or creating unbounded retries.
  [src/performanceHitchLog.ts](src/performanceHitchLog.ts) currently ignores
  rejected writes and does not check HTTP success; include an unavailable
  collector repro when validating the eventual change.
  During the 2026-11-15 foliage pass, the host could read collector health on
  5174, but Chrome on 5173 could not fetch that health endpoint and the deliberate
  runtime-diagnostic probe was not found in the known collector logs. Recheck
  browser delivery when addressing this gap; no performance conclusions were
  drawn from that pass.

## Development Follow-up: CI Rigid-Debris Validation

The 2026-12-12 Lantern Reach check also reproduced the partial-height rubble
assertion on Windows / Node 24.22.3. The isolated case and a full 446-case
retry passed with identical physics and test code. See the ignored
`logs/visual-runs/2026-12-11-lantern-reach/` files `full-028b.txt`,
`rubble-isolated.txt` and `full-028c.txt`.

The [2026-11-15 leaf-gap delivery check](https://github.com/apolito53/voxel-engine/actions/runs/43683470249)
failed both attempts at the fast-fall collider assertion with the Rapier WASM
trap/recovery error. The isolated case passed locally; physics source was
unchanged. Excerpts are retained under `logs/visual-runs/2026-11-15-natural-leaf-gaps/`.

On 2026-11-07, the [full validation CI run](https://github.com/apolito53/voxel-engine/actions/runs/42355936159)
failed twice on Ubuntu / Node `22.23.4` before docs checks or the build.
The first attempt stopped at the fast-falling terrain-collider assertion; the
retry stopped at the partial-height-rubble support assertion in
[tests/run.ts](tests/run.ts). The first attempt also reported a Rapier WASM
trap and recovery errors.
Locally, Windows / Node `24.22.1` passed all 324 engine robustness tests.
Later the same day, a [subsequent full CI run](https://github.com/apolito53/voxel-engine/actions/runs/42356216133)
passed with app/test code unchanged, establishing intermittent outcomes.
The `v0.19.0` sky-validation pass also reproduced the fast-falling assertion
and Rapier WASM/recovery errors locally on Windows / Node `24.22.1`, between
successful 331-test runs with the same physics and test-runner code. The clean
full-validation retry passed. This behavior is therefore not limited to CI;
local passing/failing output is retained in ignored
`logs/sky-overhaul-{tests,validate,validate-rapier-failure}.log`.
The tests, [rigid-debris owner](src/rigidDebris.ts), test runner, dependencies,
lockfile, and CI workflow were unchanged by the documentation setup. The root
cause remains unknown; no physics changes were made.

The 2026-11-08 wildlife pass reproduced the same partial-rubble and fast-fall
assertions locally. The unchanged `e7581d0` baseline passed a full gate and a
separate debris run during comparison; this does not establish the cause.
Three.js object UUID creation consumes `Math.random`, and fragment angular
velocity uses that stream too, so test-order/spin sampling is a plausible
interaction to capture in a future deterministic repro. The new renderer test
now scopes and restores its own UUID RNG; physics behavior/assertions remain
unchanged. Passing retries do not resolve this watchlist.

- Reproduce the intermittent outcomes locally and in CI with locked
  dependencies; retain successful and failing results, full Rapier output,
  test identity, and runtime details.
- Investigate the differing Rapier outcomes in the unchanged fast-fall and
  partial-rubble cases, separating the original WASM failure from recovery
  errors before choosing a targeted fix. This does not change the gameplay
  roadmap above.
