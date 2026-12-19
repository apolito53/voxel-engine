# Codebase Index

Last reviewed: 2026-11-15 for `v0.25.1`.

This file is the fast routing map. It answers where to begin, who owns a
behavior, and which invariants are easy to break. Read
[docs/architecture.md](docs/architecture.md) only when a task needs deeper
runtime contracts or extraction boundaries.

For project workflow, start with [AGENTS.md](AGENTS.md). Read the current
[WORKING_MEMORY.md](WORKING_MEMORY.md) handoff and selective
[CRYSTALIZED_MEMORY.md](CRYSTALIZED_MEMORY.md) decisions before substantive work.

## Current State

- Strict TypeScript browser app built with Vite and native ES modules.
- Three.js owns rendering; Rapier owns admitted active debris rigid bodies.
- A shared `WorkerPool` runs chunk generation, chunk meshing, partial-terrain
  meshing, and derived block-light jobs with revision guards and sync fallback.
- World scale is `1 block = 1 meter`; current worlds are 96m tall.
- IndexedDB stores local worlds, edited chunk snapshots, partial damage, player
  pose, day/night state, and inventory metadata.
- The normal runtime treats loose debris as temporary VFX. Durable terrain
  truth lives in full voxels and sparse 3x3x3 partial-block lattices.
- Local development uses `5173` for Vite and `5174` for hitch/combat logs.

## Commands

- Install: `npm.cmd install`
- Start app and local diagnostics: `.\start.ps1`
- Dev server only: `npm.cmd run dev -- --port 5173`
- Log receiver only: `npm.cmd run debug:logs`
- Type check: `npm.cmd run typecheck`
- Focused tests: `npm.cmd run test:focused -- --group <name>`;
  [system-to-command map](docs/testing.md#focused-engine-tests).
- Tests and docs checks: `npm.cmd run test`
- Production build: `npm.cmd run build`
- Full local gate: `npm.cmd run validate`

## Task Router

| Task | Start here | Related owners or docs |
| --- | --- | --- |
| App lifecycle, render loop, input dispatch | [src/main.ts](src/main.ts) | [index.html](index.html), [src/style.css](src/style.css), [docs/architecture.md](docs/architecture.md) |
| Touch gestures, sticks, mobile HUD | [src/touchControls.ts](src/touchControls.ts) | [src/touchInput.ts](src/touchInput.ts), [fullscreen](src/touchFullscreen.ts), [src/touchControls.css](src/touchControls.css), [player controls](docs/controls.md#touch-controls), [browser checks](docs/testing.md#touch-play) |
| Pause workspace, menu tabs, keyboard focus | [src/menuNavigation.ts](src/menuNavigation.ts) | [index.html](index.html), [src/style.css](src/style.css), [src/main.ts](src/main.ts), [docs/controls.md](docs/controls.md#world-flow) |
| World streaming, edits, chunk scheduling | [src/world.ts](src/world.ts) | [src/chunk.ts](src/chunk.ts), [src/chunkJobs.ts](src/chunkJobs.ts), [src/chunkProtocol.ts](src/chunkProtocol.ts) |
| Terrain profiles, trees, world height | [src/terrain.ts](src/terrain.ts) | [src/voxelConstants.ts](src/voxelConstants.ts), [src/blocks.ts](src/blocks.ts), [src/chunkStorage.ts](src/chunkStorage.ts) |
| Honey Oak, Rain Willow, Lantern Ash, Lantern Reach | [src/canopyTrees.ts](src/canopyTrees.ts) | [src/lanternReach.ts](src/lanternReach.ts), [src/adminCommands.ts](src/adminCommands.ts), [tests/canopy.ts](tests/canopy.ts) |
| Art direction, meadow cover, moving foliage and lanterns | [docs/terrain-art.md](docs/terrain-art.md#art-direction) | [src/canopyDetails.ts](src/canopyDetails.ts), [src/canopyRenderer.ts](src/canopyRenderer.ts), [src/canopyMeshes.ts](src/canopyMeshes.ts), [Workshop](assets/terrain/canopy/README.md) |
| Chunk materials, atlas, connected pixel art | [src/blockTextureAtlas.ts](src/blockTextureAtlas.ts) | [src/blockTextureSelection.ts](src/blockTextureSelection.ts), [src/blockTextureTiles.ts](src/blockTextureTiles.ts), [docs/terrain-art.md](docs/terrain-art.md) |
| Leaf cutouts and light/render opacity | [src/leafCutout.ts](src/leafCutout.ts) | [src/blocks.ts](src/blocks.ts), [src/blockTextureAtlas.ts](src/blockTextureAtlas.ts), [docs/terrain-art.md](docs/terrain-art.md#leaf-cutouts) |
| Lamp block light and local light proxies | [src/voxelBlockLight.ts](src/voxelBlockLight.ts) | [src/blockLightJobs.ts](src/blockLightJobs.ts), [src/localLights.ts](src/localLights.ts), [src/localLightRenderer.ts](src/localLightRenderer.ts), [src/pointLightShader.ts](src/pointLightShader.ts) |
| Sky, elevated clouds, day/night, fog | [src/skybox.ts](src/skybox.ts) | [src/cloudLayer.ts](src/cloudLayer.ts), [src/dayNightCycle.ts](src/dayNightCycle.ts), [src/horizonMatte.ts](src/horizonMatte.ts), [docs/architecture.md](docs/architecture.md#lighting-and-sky) |
| Shared solar direction, sun/cloud shadows and shadow camera | [src/lighting.ts](src/lighting.ts) | [src/shadows.ts](src/shadows.ts), [src/cloudLayer.ts](src/cloudLayer.ts), [docs/architecture.md](docs/architecture.md#lighting-and-sky) |
| Camera sun glare, disk occlusion and optical composite | [src/sunGlare.ts](src/sunGlare.ts) | [src/qualitySettings.ts](src/qualitySettings.ts), [src/codexPilot.ts](src/codexPilot.ts), [docs/architecture.md](docs/architecture.md#lighting-and-sky) |
| Cloud-bank shadow debug guides | [src/cloudShadowDebug.ts](src/cloudShadowDebug.ts) | [src/cloudLayer.ts](src/cloudLayer.ts), [src/codexPilot.ts](src/codexPilot.ts), [docs/controls.md](docs/controls.md#debug) |
| Partial terrain carving and geometry | [src/partialBlocks.ts](src/partialBlocks.ts) | [src/partialBlockMeshField.ts](src/partialBlockMeshField.ts), [src/partialBlockMeshWorker.ts](src/partialBlockMeshWorker.ts), [docs/destruction.md](docs/destruction.md) |
| Player movement and partial collision | [src/player.ts](src/player.ts) | [src/collision.ts](src/collision.ts), [src/playerMovement.ts](src/playerMovement.ts), [docs/player-partial-collision-plan.md](docs/player-partial-collision-plan.md) |
| Projectile cores, contacts, fragments | [src/physics.ts](src/physics.ts) | [src/physicsCoreLaunch.ts](src/physicsCoreLaunch.ts), [src/coreAimPreview.ts](src/coreAimPreview.ts), [src/hitscanCore.ts](src/hitscanCore.ts) |
| Debris rigid bodies, cleanup, rendering | [src/rigidDebris.ts](src/rigidDebris.ts) | [src/debrisSettler.ts](src/debrisSettler.ts), [src/physicsInstancing.ts](src/physicsInstancing.ts), [src/debrisCleanup.ts](src/debrisCleanup.ts), [src/debrisPoof.ts](src/debrisPoof.ts) |
| Items, inventory, hotbar, click mode | [src/items.ts](src/items.ts) | [src/inventory.ts](src/inventory.ts), [src/hotbar.ts](src/hotbar.ts), [src/clickFireMode.ts](src/clickFireMode.ts) |
| Saves, Sunwashed Song, world list, migration | [src/chunkStorage.ts](src/chunkStorage.ts) | [src/worldMenu.ts](src/worldMenu.ts), [src/main.ts](src/main.ts), [world flow](docs/controls.md#world-flow), [src/deleteWorldDialog.ts](src/deleteWorldDialog.ts) |
| Builder, admin fixtures, previews | [src/builderTools.ts](src/builderTools.ts) | [src/builderPreview.ts](src/builderPreview.ts), [src/adminCommands.ts](src/adminCommands.ts) |
| Settings and quality budgets | [src/qualityPresets.ts](src/qualityPresets.ts) | [src/qualitySettings.ts](src/qualitySettings.ts), [src/qualityController.ts](src/qualityController.ts), [docs/controls.md](docs/controls.md) |
| Debug HUD, hitch and combat logs | [src/debugHud.ts](src/debugHud.ts) | [src/performanceHitchLog.ts](src/performanceHitchLog.ts), [src/frameDiagnostics.ts](src/frameDiagnostics.ts), [src/combatLog.ts](src/combatLog.ts) |
| Worker jobs and scheduling | [src/workerPool.ts](src/workerPool.ts) | [src/engineWorker.ts](src/engineWorker.ts), job-specific protocol and pure job modules |
| Browser automation and visual runs | [src/codexPilot.ts](src/codexPilot.ts) | [src/testAvatar.ts](src/testAvatar.ts), [src/visualTestScenarios.ts](src/visualTestScenarios.ts), [docs/automation.md](docs/automation.md) |
| Nova Pilot and Terminal | [src/novaPilot.ts](src/novaPilot.ts) | [src/novaContext.ts](src/novaContext.ts), [src/novaChat.ts](src/novaChat.ts), [docs/nova-companion.md](docs/nova-companion.md) |
| Agent visits, camera and flight | [src/novaInvitation.ts](src/novaInvitation.ts), [src/novaLink.ts](src/novaLink.ts) | [src/novaVision.ts](src/novaVision.ts), [src/novaFlight.ts](src/novaFlight.ts), [local agent](docs/nova-companion.md#local-agent) |
| Drone connections | [src/novaLinkHost.ts](src/novaLinkHost.ts), [src/novaLocalHost.ts](src/novaLocalHost.ts) | [scripts/nova-local.ts](scripts/nova-local.ts), [scripts/nova.mjs](scripts/nova.mjs), [tests/novaLink.ts](tests/novaLink.ts) |
| Friendly NPCs, grounded roaming and greetings | [src/friendlyNpcs.ts](src/friendlyNpcs.ts) | [src/friendlyNpcNavigation.ts](src/friendlyNpcNavigation.ts), [src/friendlyNpcController.ts](src/friendlyNpcController.ts), [docs/friendly-npcs.md](docs/friendly-npcs.md) |
| Bird wildlife and flock flight | [src/birdWildlife.ts](src/birdWildlife.ts) | [src/birdWildlifeRenderer.ts](src/birdWildlifeRenderer.ts), [docs/wildlife.md](docs/wildlife.md), [src/main.ts](src/main.ts) |
| Audio lifecycle, music and volume | [src/audioEngine.ts](src/audioEngine.ts) | [src/worldMusic.ts](src/worldMusic.ts), [src/audioSettings.ts](src/audioSettings.ts) |
| Footing, enclosure, spatial mix and SFX | [src/soundscape.ts](src/soundscape.ts) | [src/soundMixer.ts](src/soundMixer.ts), [authoring](assets/sfx/README.md), [tests](tests/soundscape.ts) |
| Focused tests, group ownership, selector tooling | [docs/testing.md](docs/testing.md) | [scripts/test_groups.mjs](scripts/test_groups.mjs), [scripts/test_selection.mjs](scripts/test_selection.mjs), [tests/test_selection.test.mjs](tests/test_selection.test.mjs) |

## Ownership Boundaries

- `main.ts` orchestrates systems and translates input into typed actions. Move
  reusable rules into focused modules instead of growing more inline policy.
- `menuNavigation.ts` owns DOM tab selection, hidden panels, roving focus, and
  menu focus containment. `main.ts` keeps pause/resume and shortcut policy;
  preferences, inventory contents, and world saves retain their existing owners.
- `VoxelWorld` owns durable terrain, streaming, chunk revisions, partial masks,
  block-light caches, and storage drains. Three.js upload remains main-thread
  work even when pure geometry construction happens in workers.
- `PartialBlockMeshField` owns custom damaged-terrain meshes, not gameplay HP.
  `partialBlocks.ts` owns the sparse lattice and its pure geometry rules.
- `PlayerController` consumes `CollisionWorld`; it should not learn chunk
  storage, rendering, or debris ownership details.
- `physics.ts` owns transient cores and fragment motion records. Rapier is kept
  behind `RigidDebrisSimulation`; rendering consumes fragment state through
  instanced batches.
- `items.ts` defines action contracts, `inventory.ts` owns pure finite-container
  rules, and `hotbar.ts` owns lane presentation and stable-id selection.
- `chunkStorage.ts` is the persistence boundary. Saved metadata must remain
  normalized and backward compatible with older world records.
- Engine workers accept structured-clone data and return typed buffers. They do
  not own DOM, Three.js objects, IndexedDB, or gameplay decisions.
- Cross-system reactions use [src/eventBus.ts](src/eventBus.ts) and
  [src/engineEvents.ts](src/engineEvents.ts), not stringly DOM events.

## Runtime Flow

1. `index.html` loads `main.ts`, which creates renderer-owned resources and the
   small system controllers.
2. IndexedDB world metadata opens before the home screen renders saved worlds.
3. Entering a world selects its terrain profile and storage namespace, restores
   player/day-night/inventory metadata, and seeds the initial chunk window.
4. `VoxelWorld` schedules nearby generation, block-light, and mesh jobs through
   `WorkerPool`; synchronous fallbacks preserve the same contracts.
5. Completed results are revision-checked, applied in bounded visible-first
   slices, and uploaded into Three.js geometry on the main thread.
6. Each active frame updates input, player, sky, world streaming, transient
   physics, partial terrain, diagnostics, UI, and finally rendering.
7. Terrain damage enters through `VoxelWorld.carveBlockBrush`, updates durable
   HP/lattice state, then emits presentation events such as poofs and debris.
8. Fog-hidden horizon chunks remain streamed but stop drawing beyond the opaque
   wall plus its safety ring.
9. Save writes coalesce by world/chunk and flush before world switches, exits,
   page unload, or runtime disposal.
10. Hidden/resumed frames are clamped, and fully idle settled worlds hibernate
    until browser or player activity resumes the loop.

## High-Risk Invariants

- A partial voxel is durable terrain. `isSolid` may remain true while
  `isRenderableSolid` is false and surviving lattice boxes provide collision.
- Core brush fan-out shares one damage/material budget across macro blocks. It
  must not multiply damage because several blocks overlap the footprint.
- Removed partial cells grow monotonically and stay face-connected. Later hits
  must never refill old wounds or create detached visual holes.
- Projectile and hitscan collision test remaining lattice material, not the old
  full-cube envelope. Piercing requires a complete open tunnel and an air exit.
- Worker and fallback jobs must emit identical mesh attributes. Always reject
  stale revisions before applying generated, mesh, partial, or light results.
- Partial render masks must accompany chunk mesh jobs or workers will draw full
  cubes over carved terrain.
- Derived block light is cached data. Partial meshes may bridge with accepted
  light while a genuinely dirty cache rebuilds; do not flash zero-lit geometry.
- The clear-distance slider, hidden stream horizon, chunk render radius, hard
  fog wall, and horizon matte have different jobs. Do not collapse their radii.
- Sky disk, directional light, shadow basis, clouds and debug rays share the
  live solar vector. Terrain depth fits finite rendered bounds; cloud depth
  extends along that vector only within the elevation/horizon gate. Preserve
  texel snapping, cloud edge fades and matching visible/depth horizon limits.
- Debris presentation volume cannot exceed removed terrain volume. Normal
  runtime pressure cleanup prefers settled debris and protects fresh airborne
  bursts during their grace window.
- Automatic debris-to-rubble conversion is parked. Do not revive it as an
  optimization without deliberately restoring that gameplay mechanic.
- Terrain edits must emit bounded support invalidation so sleeping Rapier and
  detached VFX debris wake without broad per-frame support scans.
- Persist item IDs, never registry indexes. Flush the latest coalesced inventory
  snapshot before changing the active world identity.
- Edited chunk snapshots carry terrain-profile provenance and partial cells.
  Legacy 48m varied worlds also require their existing lift migration.
- Pointer lock can return a promise or `void`. Keep the guarded desktop path
  and [skip capture for touch](docs/architecture.md#touch-input), including on resume.
- Renderer-owned helpers, workers, audio, input listeners, and physics bodies
  need explicit disposal during world exit, HMR, and browser unload.
- Sun glare preserves the direct scene's existing display colors. Its tiny
  depth query uses the actual main-camera world transform and real materials;
  never replace it with terrain-only ray guesses or a second color conversion.
- `.env.local` and `.vercel/` contain local deployment linkage and stay
  untracked. Never print or commit the private Blob token.

## Validation

- Behavior changes, including shared helpers: run the smallest useful tests for
  the changed behavior, affected direct consumers, and shared contracts, plus
  relevant lint or `npm.cmd run typecheck`. Use the same checks during iteration
  and at ordinary commit or push. Choose groups/title selectors from
  [the testing guide](docs/testing.md). `npm.cmd run test:focused` runs selected
  engine cases; `npm.cmd run test` keeps the full gate and rejects arguments.
  `npm.cmd run test:groups` checks ownership coverage without running cases.
- Docs-only change: `npm.cmd run docs:check` and `git diff --check`.
- A planned milestone or release checkpoint or a broad, high-risk, or
  shared-infrastructure change can justify `npm.cmd run validate`. Run checks
  explicitly requested by the task. A build, deployment, ordinary commit, or
  push alone does not require the full local suite; honor required delivery
  builds, GitHub push/PR CI, and task-specific gates.
- For layout, style, or text changes, visually check the affected surface;
  run behavior tests only when behavior also changes. Smoke-test startup,
  integration, or browser-only runtime boundaries in a real browser when
  affected, including worker, rendering, lighting, or pointer-lock behavior.
  Use Chrome for pointer lock and first-person feel.
- Inspect fresh `logs/` records and F3 counters for performance work. Versioned
  passes matter; do not diagnose from stale sessions.
- `dist/`, `.test-dist/`, and `node_modules/` are generated and should not be
  searched during normal source exploration.

## Deeper References

- [docs/README.md](docs/README.md): focused documentation index.
- [docs/testing.md](docs/testing.md): focused system groups, selectors, discovery,
  and full/browser verification boundaries.
- [docs/architecture.md](docs/architecture.md): runtime contracts, subsystem
  boundaries, bolt-on direction, and parked architecture decisions.
- [docs/controls.md](docs/controls.md): controls, settings, builder, and quality.
- [docs/destruction.md](docs/destruction.md): partial damage, cores, debris, and
  parked rubble behavior.
- [docs/performance-hitch-logging.md](docs/performance-hitch-logging.md): local
  and deployed diagnostics.
- [docs/future-webgpu-overhaul.md](docs/future-webgpu-overhaul.md): shelved GPU
  experiment lessons and the future renderer direction.
- [TODO.md](TODO.md): promoted next work and parked plans.
- [SPITBALL.md](SPITBALL.md): less-committed ideas.

## Maintenance Contract

- Keep this file below 30 KB and keep individual lines readable.
- Route tasks here; explain subsystem history and deep contracts elsewhere.
- Add a task row only when it materially shortens future discovery.
- Remove superseded warnings instead of accumulating archaeological layers.
- Update this map when ownership, entry points, ports, or validation commands
  change.
