# Changelog

## Unreleased

### Development

- Added focused engine-test groups and literal title selectors, with discovery,
  complete ownership checks, strict argument errors, and lightweight npm aliases.
- Kept the full test/validation gate, added selector regressions, and made its
  full-test entry reject selection arguments with a focused-command hint.

## 0.32.0 - 2026-12-18

### Added

- Added [touch fullscreen](docs/controls.md#touch-controls) to Home, Pause and
  the in-game toolbar. The page root keeps overlays visible, and browser
  events synchronize the three buttons. The [web app manifest](public/manifest.webmanifest)
  requests fullscreen for Home Screen launches.

## 0.31.0 - 2026-12-12

### Added

- Added an [original sound bank](assets/sfx/README.md) with 148 takes, ten
  material families, layered impacts, tool cues, interface and drone chimes.
- Added [listener and terrain acoustics](docs/architecture.md#world-sound),
  including loaded-only room probes, partial-block occlusion, day/night
  wildlife, altitude and canopy wind, and quality-scaled voice pools.
- Builder strokes report one edit. The Terraformer adds a tool sound to the
  existing damage events. Music timing, preference keys and saves are unchanged.

## 0.30.0 - 2026-12-12

### Added

- Added [touch play](docs/controls.md#touch-controls) with independent pointer
  capture, analog movement, continuous look, free swipes and a queued jump
  tap. Touch and desktop input share player movement and item dispatch.
- Added a responsive hotbar, contextual tool buttons, tap-to-talk, mobile
  menus and a browser-local look sensitivity setting. Touch play skips mouse
  capture and clears held inputs on interruption.

## 0.29.1 - 2026-12-12

### Fixed

- Retained one reusable impact effect across expiry gaps so Three.js keeps
  its shader programs. Overlapping effects retain independent tint and age.
- Kept the unshadowed point-light loop compact on lit materials and prepared
  display and glare programs in batches at home. See the
  [Firefox impact comparison](docs/performance-hitch-logging.md#terrain-impact-hitches).
- Moved dust drift, spin, growth and fade into a single instanced draw per
  view. Preserved the particle budget, Rapier cadence, collision rules and
  durable terrain data.

## 0.29.0 - 2026-12-12

### Changed

- Adopted [Lantern Reach](docs/terrain-art.md#art-direction) as the visual
  direction alongside Sunwashed terrain. Expanded the editable sprig sheet
  from 24 to 40 drawings and added the layered Sunwashed Song painting.
- Extended wind and leaf fall to the original Leaves and added shorter sprays
  to Bush. Generated worlds now derive meadow cover from exposed soil, seed,
  shade and edits independently of the saved tree generator. Superflat stays clear.
- Reprioritized the existing instance batches at half-chunk intervals with
  stable spatial ties. Small plants fade with the same player distance in
  the color, depth and distance passes.
- Fresh save libraries start in ordinary Varied Terrain with seed
  `sunwashed-song`. The [home shortcut](docs/controls.md#world-flow) opens the
  newest matching canopy save or creates one. Existing worlds and orphaned
  Classic chunk snapshots retain their generation rules.

## 0.28.0 - 2026-12-12

### Added

- Added [Lantern Reach](docs/controls.md#world-flow), a seeded sunset overlook
  with three connected, editable islands. The home shortcut creates a new save.
  Varied Terrain and Floating Islands grow three species. Save metadata and the
  worker cache distinguish the new generator from worlds with legacy trees.
- Added three placeable leaf blocks and [tree planting](docs/controls.md#nova-terminal)
  with a full footprint check. All leaf types support birds, damage, sunlight
  cutouts and Lamp transmission.
- Preserved the [Pixel Workshop originals](assets/terrain/canopy/README.md)
  and extended Sunwashed with 192 connected cutout tiles. Full and partial
  terrain use the same transparency in visible, depth and distance materials.
- Added instanced foliage, grass, flowers, ivy, falling leaves, dew, fireflies,
  apples and lantern pods. The pods light in sequence at dusk. Placed Lamps
  take priority in the existing point-light pool.

### Changed

- Adjusted the block hotbar and minimap layout for the expanded palette.
- Separated pod lights from Lamp counts in the F3 panel and hitch records.
  Keep the panel above the map on smaller windows.
- Queued terrain and foliage shader compilation during chunk loading, including
  the sun-glare pass when enabled, on browsers with parallel compilation.

## 0.27.0 - 2026-12-12

### Added

- Opt-in, visit-scoped Nova drone control over Colony Link or a development-only
  loopback bridge. Keep commands local, fence stale claims and worlds, deduplicate
  replies, and retain a bounded question inbox independently of engine diagnostics.
- Render 768×432 personal PNGs on demand and at question time. Align the nose
  with the drone sightline. Add an escort formation, temporary hover and short
  horizontal flights with loaded-terrain checks and outcome events.
- Add a [local CLI and protocol guide](docs/nova-companion.md#local-agent).

## 0.26.0 - 2026-11-25

### Added

- Stream the original *Between Arrivals* MP3 through a dedicated music gain on
  the master bus. Each world visit starts with a 20–45 second wait, then
  chooses a fresh 10–20 minute interval when the track ends.
- Persist Music Volume with the existing audio preferences. Muting music,
  hiding the page, or suspending audio preserves the track or remaining wait.
  Leaving the world releases the stream and its timer.

## 0.25.3 - 2026-11-15

### Changed

- Replaced the leaf mask's fixed 4px diamond stamps with irregular,
  world-stable gap shapes and varied local density. Visible foliage, sun glare
  and full/partial shadow depth retain the same shared cutout predicate.

## 0.25.2 - 2026-11-15

### Fixed

- Removed the bright sunlight seam where intact or carved terrain meets the ground.
  Terrain writes its sun-facing surface into the directional shadow map and
  accounts for the depth slope across the shadow filter to keep lit floors clear.

## 0.25.1 - 2026-11-15

### Changed

- Replaced cloud-height flock patrols with staggered one-way world-space passes,
  invisible ingress/exit, and quiet intervals. Active passes keep their fixed
  direction through player movement and continue until fully out of view.
- Decoupled high sky passes from terrain streaming above the finite build
  ceiling. Low solo birds retain loaded terrain collision and tree perches.
- Added true alpha fade at the sky boundary and enlarged only high-flock
  silhouettes for ground-level readability, retaining cruise and acceleration.

## 0.25.0 - 2026-11-15

### Changed

- Added stable pixel cutouts to leaf faces, with matching directional shadow
  depth, while preserving the selected Sunwashed color art and all study assets.
- Separated leaf light/render occlusion from collision solidity across full,
  worker-built and damaged terrain. Sky connectivity and normally attenuated
  Lamp block light now pass through full and partial leaves.
- Retained opaque faces behind leaves and leaf layers inside canopies so the
  gaps reveal real terrain without hollowing out foliage clusters.

## 0.24.2 - 2026-11-15

### Fixed

- Partial terrain casts its surviving geometry into the directional shadow map after the full chunk mesh hands off a damaged block.
- Used the far side of the terrain for shadow depth to prevent striped self-shadows on cut floors. Older partial-height patches now have a bottom face when their underside is exposed.
- Corrected the four vertical faces on the flat partial mesh used before the first lattice cell breaks. Their winding now agrees with their outward shading normals.

## 0.24.1 - 2026-11-15

### Changed

- Added gradual bird flight acceleration and doubled the flight caps to 24m/s
  for formations and 30m/s for solo birds, with faster cruise targets.
- Preserved the speed buildup after tree takeoff, hidden recovery, and brief
  obstruction holds; avoidance candidates obey the same acceleration bounds.

## 0.24.0 - 2026-11-08

### Changed

- Replaced procedural terrain pixels with the selected stronger-noise Sunwashed
  material set, retaining editable Pixel Workshop sources and all three study
  directions for future biome work.
- Added connected corner patterns with four interior alternatives, selected
  from world coordinates without splitting greedy chunk or partial-terrain faces.
- Packed the 32px material families into a two-dimensional atlas and updated
  block previews to use its matching faces.
- Kept terrain vertex colors neutral so authored material colors receive the
  existing baked lighting, day/night, fog and Lamp rules without a second tint.

## 0.23.1 - 2026-11-08

### Fixed

- Replaced repeated entry-centered bird circles with independent world-space
  habitats and destination routes. Flocks retain formation flight, while solo
  birds travel between their own destinations and tree perches.
- Kept observer movement separate from normal route planning; distant travel
  remains a population-residency boundary. Routes stay within loaded terrain
  and retain existing collision, altitude, speed, pause and disposal contracts.
- Added bounded formation-route recovery when initial air is unavailable or
  the leader's column unloads, plus regression coverage for both boundaries.

## 0.23.0 - 2026-11-08

### Added

- Added transient bird wildlife: two faster six-bird formations near cloud
  height and three independent lower birds with canopy approach, folded-wing
  rest, and takeoff. Full/partial terrain sweeps and live foot support handle
  obstacles, unloaded columns, and edited tree surfaces.
- Added a single bounded instanced renderer with opaque depth writes,
  alpha-hashed arrival fades, articulated flight wings, compact perched wings
  and feet, and independent atmospheric haze for the high formations.
- Added typed bird snapshots and clear/reseed pilot fixtures, a wildlife test
  group, and focused wildlife ownership/controls documentation.

### Changed

- Friendly Wanderers is now an opt-in Debug experiment, default off. The
  browser preference gates automatic spawning and interaction; disabling
  clears the group immediately. Repeated enable calls preserve the visit.
- Bird simulation pauses with active play and clears on world change/exit;
  distant-travel recycling stays bounded and respects travel direction at
  different refresh rates. No terrain streaming or save schema changes.

### Validation

- Passed 154 focused NPC/wildlife/menu/automation/world/partial cases, including
  17 wildlife cases, plus a separate 96-case debris run, TypeScript, source
  hygiene, seven selector checks, documentation links, and production build.
- Chrome verified natural woodland landing/rest/takeoff, high formations on
  Normal/Potato, opt-in/disable behavior, frozen pause state, direct world
  switching, clear/reseed, exit, and idempotent teardown/reload. A local canvas
  recording captured all four solo flight/landing/rest/takeoff states.
- Three combined full-suite attempts stopped at already tracked rigid-debris
  rubble or fast-fall assertions, with WASM recovery errors. The unchanged
  baseline passed one full run and one debris run, so cause remains unresolved.
  The new renderer test isolates its UUID RNG; physics/assertions are unchanged.

## 0.22.0 - 2026-11-08

### Added

- Added a three-person friendly NPC foundation: Mira, Bram, and Fern have
  distinct voxel rigs, local wandering/idle states, player attention, waving,
  depth-tested name labels, and short authored greetings through `E`.
- Added pure loaded-only terrain navigation with surviving partial-box support,
  bounded swept motion, low-step/drop limits, and local route sampling. Unsafe
  terrain edits hide affected characters while bounded nearby recovery retries.
- Added explicit world entry/switch/exit, pause/hidden, and runtime-disposal
  integration, plus NPC snapshot, talk, clear, and respawn pilot fixtures.
  The initial population is transient; no save schema or combat changes.
- Added the `npcs` test group and focused system/controls/automation routes.

### Validation

- Passed 12 NPC regressions, all 370 engine cases, seven selector checks,
  TypeScript, source hygiene, documentation links, and the production build.
- Chrome checked Superflat and varied-terrain spawning, movement/attention,
  real `E` input, pointer lock, frozen pause state, world exit/direct switching,
  clear/reseed, and idempotent runtime teardown/reload. Dialogue was visually
  checked at desktop, 390x844, and 844x390 with Nova's toast visible.

## 0.21.1 - 2026-11-07

### Changed

- Added a Debug pause tab for Core Aim Preview, Health Bars, and Cloud Shadow
  Guides. Their existing preference bindings, defaults, and F6 shortcut remain.
- Kept Control Hints and core tuning in Tools & HUD; Experimental now describes
  its remaining Super Ultra stress-test quality setting.

### Validation

- Updated the pause-menu ownership contract to check each debug control occurs
  once in Debug, stays out of Settings, and retains its label and runtime binding.

## 0.21.0 - 2026-11-07

### Changed

- Replaced the narrow pause-menu submenu stack with a wider workspace and
  persistent Settings, Inventory, and Builder tabs. Header/Resume and the
  terminal, home, and release-notes footer stay visible while content scrolls.
- Split settings into Graphics, World & Time, Tools & HUD, Audio, Physics, and
  Experimental categories, with section headings and responsive setting cards.
  Existing controls retain their IDs, preference owners, values, and bindings.
- Grouped Builder brush actions and quick fixtures; clarified the unlimited
  creative catalog and finite saved Backpack in Inventory.
- Added roving keyboard tab focus, arrow/Home/End navigation, menu focus
  containment, release-notes focus return, and Esc-to-resume. The Inventory
  shortcut ignores editable menu controls, and only the true backdrop resumes
  from a pointer click.

### Validation

- Added focused tab-state, keyboard, disabled-choice, disposal, and complete
  setting-location/binding/accessibility contracts alongside the engine suite.

## 0.20.0 - 2026-11-07

### Added

- Warm camera sun glare with a broad amber halo, soft lens veil, and restrained
  horizontal streak. It follows the same solar direction as the visible disk,
  grows warmer around golden hour, and fades away off-axis or at night.
- `Settings > Graphics > Sun Glare` controls strength from Off to 200%.
  Separate `Glare Occlusion`, enabled by default, lets actual rendered terrain,
  carved openings, cloud banks, and solid objects cover all or part of the disk.
- A small Codex Pilot control/snapshot exposes sun projection and measured
  visibility for repeatable visual checks.

### Rendering

- The original scene still renders directly to the canvas, preserving its
  existing colors and antialiasing. Optical glare blends over that image and
  leaves DOM menus and HUD sharp.
- Occlusion uses a fixed 32px cropped scene-depth query and tiny GPU visibility
  history. Disabling occlusion skips that work; turning glare off restores the
  original single scene draw without effect targets or fullscreen passes.
- Transparent visual guides, glows, and trails that intentionally do not write
  scene depth remain non-solid. Solid geometry and opaque clouds block glare.

## 0.19.4 - 2026-11-07

### Fixed

- The visible sun, directional terrain light and shadows, cloud face shading,
  and Cloud Shadow Guides now share one clock-driven solar direction. Time of
  Day changes move the actual shadow projection along the existing solar orbit.
- Baked voxel face colors retain neutral ambient, sky fill, and dark undersides
  while live sunlight owns directional shading, without remeshing terrain as
  time advances. Lamp emission, block light, and sealed-cavity shading remain.
- Shadow depth fits nearby terrain at shallow sun angles even with cloud
  casting disabled. Cloud casting fades out when its slanted sources exceed the
  finite cloud horizon; guides identify low sun separately from night. Visible
  clouds and their depth pass now use the same main-camera horizon limit.

### Validation

- Added multi-time solar alignment, shallow-sun terrain depth, finite cloud
  horizon, high-flight corner coverage, and guide refresh regression coverage.
- Full local validation passes with all 344 engine robustness tests.

## 0.19.3 - 2026-11-07

### Added

- `Settings > Experimental > Cloud Shadow Guides`: matching bank-colored cloud
  edges, representative sun rays, and sampled contacts on loaded terrain show
  which nearby cloud bank casts toward which part of the world. Amber and white
  guides mark the existing map's fade start and outer edge.
- A small legend explains the sample/bank budget, daylight, missing terrain
  coverage, and inactive shadow/night gates. The debug preference defaults off,
  persists independently of graphics quality, and does not alter shadow strength.
- A Codex Pilot `cloudShadowGuides()` control/snapshot for repeatable inspection.

### Validation

- Added periodic bank identity, fixed-sun projection, actual partial-terrain
  contact, unloaded-path, bounded refresh, buffer reuse, lifecycle, and debug
  preference coverage. All 340 engine robustness tests pass locally.

## 0.19.2 - 2026-11-07

### Changed

- Darkened moving cloud shadows by increasing maximum daytime caster coverage
  from 60% to 100%. Patch interiors now have solid shadow coverage while the
  existing soft map boundary, daylight fade, and cloud-shadow settings remain.
  Sun-shadow strength, terrain receivers, Lamp emission, and block light are
  unchanged.

### Validation

- Updated the existing cloud-casting test to require full noon coverage while
  retaining dawn, night, global-shadow, and dedicated-toggle checks.
- Full local validation passes with all 335 engine robustness tests.

## 0.19.1 - 2026-11-07

### Added

- Moving daytime cloud shadows on terrain and other sun-shadow receivers,
  reusing the existing directional shadow map. Stable partial depth coverage
  keeps shade gentle and fades it away before the map boundary.
- A `Graphics > Cloud Shadows` toggle, on by default on Normal and higher and
  off on Potato/Low. Custom settings save its preference independently of
  global Shadow Quality; cloud casting stops when shadows are off or at night.

### Changed

- The sun shadow camera extends only along its existing light direction while
  clouds cast, containing the elevated cloud layer without shrinking terrain
  coverage or changing map width, resolution, terrain distance, or streaming.
  Disabling cloud shadows restores the original rig.
- Enabling Shadow Quality in Custom settings based on Potato/Low now gives
  the sun shadow map visible strength instead of retaining the off preset's zero.

### Validation

- Added preset/default, older-settings, malformed-flag, preference round-trip,
  low-preset Custom, daylight/caster lifecycle, instanced-depth, owned-resource,
  and tilted-frustum cloud/terrain coverage tests. Full local validation passes
  with all 335 engine robustness tests.
- In-app browser review verified terrain shade on/off, the graphics checkbox,
  persisted preferences, global-shadow dependency, and nighttime behavior
  without WebGL/runtime errors.

## 0.19.0 - 2026-11-07

### Added

- Real elevated voxel cloud banks with stepped volume, open gaps, bright tops,
  shaded sides/undersides, and gentle wind. Clouds stay at world elevation
  144–156m, so walking and flight reveal parallax from below, inside, and above.
- Bounded shared cloud geometry with exposed faces, seamless deterministic
  horizontal tiling, independent atmospheric fade, and explicit runtime disposal.

### Changed

- Overhauled the procedural sky with a deeper blue zenith, warm sunward
  dawn/dusk haze, smaller sun/moon disks, subtle lunar shading, and sparse
  antialiased stars. Removed the former shader-painted cloud bands.
- Kept clouds on every quality preset, shortening their independent horizon on
  Potato/Low. An atmosphere camera-range floor prevents low-quality clipping
  without changing terrain fog, chunk streaming, or shadow coverage.
- Cloud wind follows active unpaused play time, freezes during hidden/idle
  frames, and resets between worlds. Time-of-day edits recolor clouds while
  preserving their position and the existing saved-clock behavior.

### Validation

- Added cloud field/seam, exposed-face/winding, fixed-altitude, drift/pause,
  time-jump, negative/distant recentering, palette, quality-clipping, and
  resource-disposal coverage to the engine robustness suite.
- Full validation passed with all 331 engine tests; in-app browser review covered noon,
  dusk horizon continuity, midnight sky, Potato clouds, and flight below,
  inside, and above the layer without WebGL/runtime errors.

## 0.18.0.1 - 2026-07-13

### Changed

- Rebuilt `CODEBASE_INDEX.md` as a compact task router, ownership map, runtime
  outline, and high-risk invariant list instead of an always-loaded subsystem
  encyclopedia.
- Moved opt-in runtime contracts, extraction seams, and parked architecture
  decisions into `docs/architecture.md`.
- Added docs validation limits for codebase-index byte size and line length so
  future updates cannot quietly recreate the 72 KB routing storm.

### Validation

- `npm.cmd run validate`

## 0.18.0 - 2026-07-13

Creative Inventory Foundation.

### Added

- Added a reusable pure inventory core with fixed nullable slots, registry and
  max-stack normalization, merge/remainder insertion, removal, splitting,
  transfer, swapping, unknown-item rejection, and deep-cloneable serialized
  state.
- Added per-world inventory metadata for active lane, independent selected item
  and block ids, and an 18-slot finite Backpack reserved for later pickups.
  IndexedDB keeps schema version `1`; legacy or malformed world records
  normalize to creative defaults on read.
- Added `I` to open or close the pause-menu Inventory, with Items and Blocks
  catalog tabs, unlimited markers, and a compact Backpack slot grid.
- Rendered derived Lamp block light on normal chunk terrain through a dedicated
  per-vertex `blockLight` attribute, preserving sealed-room vertex-color
  darkness semantics.
- Added a `block-light:build` WorkerPool job and runtime `VoxelWorld` cache so
  chunk mesh jobs consume derived light buffers instead of recomputing the
  solver per mesh.
- Added `Settings > Graphics` sliders for minimum and maximum rendered
  block-light levels, defaulting the displayed range to `1..15` while keeping
  the solver's chunk light data at integer `0..15`.

### Fixed

- Made the terrain shader calculate its fog world position independently of
  Three.js's conditional `worldPosition` variable, so Potato's zero-PointLight,
  no-shadow material variant compiles instead of rendering black.

### Changed

- Replaced the player-facing Loadout panel with Inventory. Catalog selection
  still resumes gameplay, while `G`, wheel, digits, and mouse action routing
  retain their existing behavior.
- Changed hotbar selection persistence from registry positions to stable item
  ids. Items and Blocks remember their selections independently, and the
  bottom hotbar remains lane-specific instead of rendering Backpack slots.
- Kept Terraformer, Physics Core, Hitscan Core, and every placeable block
  unlimited-use in the creative catalog. Unarmed remains a virtual inert state;
  this release adds no ammo, durability, pickup/drop, or placement-consumption
  mechanics.
- Added a coalesced inventory metadata save drain that captures selection
  changes and flushes before world switches/exits, `pagehide`, `beforeunload`,
  and runtime disposal.
- Replaced the globally visible 128-PointLight Lamp proxy pool with stable
  per-quality budgets of `0 / 4 / 8 / 16 / 24 / 32` from Potato through Super
  Ultra. Voxel block light remains authoritative for every Lamp, while the
  nearest proxies provide only smooth per-fragment highlights. Allocated proxy
  objects follow a reusable high-water mark, and unused slots inside a preset
  stay visible at zero intensity to avoid per-edit shader-count churn.
- Renamed Lamp overflow diagnostics from `emissive-only` to
  `block-light-only`, reflecting that sources beyond the PointLight budget still
  illuminate normal terrain, carved partial terrain, and debris.
- First-time partial damage no longer invalidates derived block light when an
  opaque full voxel becomes an equally opaque partial mask. Accepted light
  buffers carry across the mesh-only revision, while partial regions with a
  genuinely rebuilding cache retain their previous mesh instead of uploading a
  zero-lit replacement.
- Destroyed partial-block regions now retain their previous custom geometry
  until the owning normal chunk and any touched cardinal neighbor have uploaded
  current exposed-face meshes, removing the one-frame black hole flash during
  asynchronous worker handoff.
- Instanced flying debris now samples the accepted integer voxel block-light
  cache at each shard position and uploads one light level per instance, so
  fragments inherit the same warm Lamp falloff as terrain without adding
  PointLights, draw calls, or physics work.
- Partial terrain meshes now consume cloned cached block-light buffers as a
  conservative render-only path: exterior macro and partial-height faces smooth
  per-vertex Lamp light, while visible 3x3x3 bite apertures transfer that cached
  light through face-connected removed subcells to exact and wrinkled cavity
  walls. Cavity light loses one-third of a level at entry and per connected
  subcell, retains six aperture-direction channels to derive a dominant incoming
  light gradient so facing/tangential/opposing cavity walls receive distinct
  spill, and cannot enter sealed pockets or cross intact subcells.
- Partial terrain vertex colors now use the same material-level color path as
  normal chunk terrain, keeping damaged pieces from looking like a different
  material while texture variation still comes from the atlas tile attributes.
- Fractional vertices on partial terrain exterior faces now interpolate the
  same four macro-face block-light samples and triangle split as normal chunk
  terrain, removing the remaining light/color seam on subdivided damaged blocks.
- Smoothed normal chunk terrain Lamp block light by averaging face-adjacent
  light levels per vertex, reducing checker-patterned rendered falloff without
  changing the integer 0..15 block-light solver.

### Tests

- Added focused coverage for malformed container/state normalization,
  merge/remainder insertion, remove/split/transfer/swap behavior, defensive
  quantities, unknown ids, stable independent lane selection, unchanged item
  action routing, deep cloning, per-world isolation, persistence, and legacy
  fallback defaults.
- Added coverage for quality-scaled Lamp proxy budgets, stable zero-intensity
  slots, block-light-only overflow reporting, Potato's zero-PointLight path,
  quality changes, and high-water PointLight object reuse.
- Added coverage for immediate accepted-light continuity on solid-to-partial
  transitions and deferred partial-region consumption while required light
  caches are unavailable.
- Added coverage for deferred partial-region retirement, cancellation when new
  partial work arrives, and owner/cardinal chunk-edge render readiness.
- Added coverage for debris shader block-light separation, per-instance light
  uploads, moving shard resampling, and stale-light removal after a Lamp edit.
- Added coverage for block-light worker transfers, chunk mesh block-light
  attributes, shader separation, rendered Lamp removal, cross-chunk continuity,
  partial-terrain smoothing, partial worker light-buffer transfers, missing
  partial light buffers, rendered partial Lamp removal, cross-chunk partial
  light, exact and wrinkled cavity illumination, sealed-pocket darkness,
  one-third-step cavity attenuation, directional aperture-facing cavity light,
  partial/chunk material color parity, and subdivided partial/chunk block-light
  gradient parity.
- Added coverage for smoothed per-vertex chunk mesh block-light values.

## 0.17.0 - 2026-07-01

### Added

- Added a pure worker-safe voxel block-light solver that derives 0..15 Lamp
  light arrays from cloned chunk snapshots plus one-chunk neighbor halos.
- Added dirty block-light chunk bounds helpers for future remeshing/lightmap
  invalidation when Lamp or solid terrain edits affect cells within the
  15-block propagation radius.

### Changed

- Documented that block-light data is available as runtime groundwork only;
  rendered terrain still uses the existing emissive Lamp material plus fixed
  local point-light proxy layer.

### Tests

- Added coverage for Lamp emission, Manhattan falloff, solid and partial-cell
  occlusion, cross-chunk halo propagation, stale-source removal,
  dirty-light bounds, and finite 0..15 output.

## 0.16.2 - 2026-06-29

### Changed

- Raised the fixed local Lamp point-light proxy pool from 32 to 128 sources so
  dense visible Lamp fields cast consistent warm spill before falling back to
  emissive-only overflow.

### Tests

- Added coverage for a 72-source Lamp field so below-cap fixtures keep real
  point-light spill instead of only glowing as material emission.

## 0.16.1 - 2026-06-29

### Fixed

- Stopped the day/night outdoor exposure pass from dimming direct local Lamp
  spill, so an unsealed Lamp-lit room no longer looks much darker than the same
  room after it is sealed from the outside.

### Changed

- Lifted the midnight outdoor terrain and sky-fill floor slightly so night stays
  dark without collapsing unlit outdoor terrain into near-black.

## 0.16.0 - 2026-06-28

### Added

- Added a 20-minute procedural day/night cycle with per-world saved time,
  pause/hidden-tab delta guards, and Settings controls for cycle enable,
  time-of-day scrubbing, and cycle length.
- Replaced the runtime daytime skybox with a procedural sky dome that renders
  gradient sky, sun and moon disks, sparse stars, and horizon-safe cloud bands.
- Added day/night fog, background, horizon-matte, terrain exposure, and light
  tint synchronization without moving the fixed shadow direction.

### Changed

- Extended saved-world metadata with optional day/night state; old worlds load
  into the default late-morning time.
- Added a `Sky` section to the F3 debug HUD with clock, phase, cycle state,
  light scales, and compact fog color.
- Updated full-block and partial-block terrain materials with day/night tint
  uniforms while keeping Lamp emissive output stable across the cycle.

### Tests

- Added coverage for day/night time normalization, cycle clamping, pause and
  hidden-tab behavior, visual phase state, saved-world round-tripping, and
  hitch-log day/night snapshot cloning.

## 0.15.4 - 2026-06-28

### Fixed

- Made every Lamp terrain face shader-emissive so dense fixtures and Lamp walls
  read as one stable lit material instead of depending on whichever nearby
  source wins a dynamic point-light slot.
- Replaced source-count point-light growth with a fixed 32-source nearest-point
  proxy layer. Overflow Lamp sources stay visibly emissive-only, which avoids
  the camera-dependent "chosen glowing tile" effect and prevents shader-count
  churn from causing placement hitches.

### Changed

- Added a `Lights` section to the F3 debug HUD with total Lamp sources, active
  point-light proxies, emissive-only overflow, proxy capacity, and shadow state.
- Made F3 debug HUD sections collapsible and hideable from an in-panel section
  menu, so the richer diagnostics do not turn the overlay into alphabet soup.
- Extended hitch snapshots with local-light pressure details.

### Tests

- Added coverage for Lamp shader emission, fixed point-light proxy capacity,
  emissive-only overflow diagnostics, and local-light hitch snapshots.

## 0.15.3 - 2026-06-28

### Fixed

- Changed Lamp fixtures to emit from exposed surface blocks instead of one
  buried connected-cluster center, so solid player-built lamp shapes no longer
  read as dead orange blocks unless carved open.
- Kept the local point-light pool at its high-water size with zero-intensity
  inactive slots, reducing the shader-count churn that could hitch when placing
  Lamp blocks.

### Changed

- Parked local Lamp shadow maps until the renderer can exclude the emitting
  Lamp volume from its own point-light shadow pass. Lamps still emit locally;
  they just avoid self-shadowing themselves into darkness.

### Tests

- Replaced the clustered-fixture light test with coverage for exposed-surface
  Lamp emitters and stable high-water light-pool reuse.

## 0.15.2 - 2026-06-27

### Changed

- Removed local lamp and local-shadow count budgets. Every clustered Lamp
  fixture inside the active local-light radius now glows, and local lamp shadows
  follow the quality preset's normal shadow toggle instead of a tiny separate
  cap.

### Tests

- Added coverage proving local light selection keeps all nearby lamp fixtures
  and the renderer activates/shadows every selected fixture when shadows are
  enabled.

## 0.15.1 - 2026-06-27

### Fixed

- Clustered connected Lamp blocks into stable aggregate local lights before
  applying the quality light budget, so large lamp fixtures no longer gain or
  lose individual point lights as the player walks around them.

### Tests

- Added local-light coverage for connected lamp fixtures spending one light
  budget slot while separate lamps remain independent.

## 0.15.0 - 2026-06-27

### Added

- Persisted partial-block terrain damage inside saved chunk snapshots. Terraformer
  edits, projectile-core bites, and hitscan-core bites now survive world exit,
  browser restart, and chunk unload/reload instead of returning as full cubes.
- Added backward-compatible saved chunk snapshot APIs that store block bytes plus
  optional partial-block cells while keeping the old block-only load/save wrappers
  for legacy callers and tests.

### Fixed

- Hydrated saved partial terrain before remeshing saved chunks, so sparse partial
  masks still suppress normal cube geometry after reload.
- Fully destroyed partial blocks now save as air with no stale partial-cell
  payload.

### Tests

- Added storage and world persistence coverage for partial snapshot round-trips,
  legacy block-only wrappers, core-carved partial cells, Terraformer exact
  sub-cell edits, destroyed partial blocks, and coalesced partial chunk saves.

## 0.14.13 - 2026-06-27

### Fixed

- Changed voxel terrain fog to use horizontal world-space distance from the
  camera instead of camera-depth fog, so the hard fog wall follows the radial
  chunk horizon instead of reading as a square/screen-aligned slab from high
  altitude.
- Lowered the skybox lower-hemisphere fog mask so the improved wall stays close
  to the terrain horizon instead of climbing high into the sky.

### Tests

- Added shader patch coverage that verifies terrain fog uses the horizontal
  world-distance path and does not fall back to `vFogDepth`.

## 0.14.12 - 2026-06-26

### Fixed

- Made falling ledge grabs more forgiving during long jumps. Holding `Space`
  now checks a short forward grab window in the movement direction, so reachable
  lips can catch before the player's body fully collides with the wall.

### Tests

- Added a near-miss air-grab regression where the player long-jumps close to a
  two-block ledge while falling with `Space` held.

## 0.14.11 - 2026-06-26

### Added

- Added a render-only horizon matte behind the hard fog wall so high-altitude
  views read as distant world/fog continuation instead of empty sky where
  chunks are intentionally not drawn.

### Changed

- Kept the matte outside terrain streaming, collision, ray picking, shadows,
  and worker jobs; it is disabled for `floating-islands` worlds so their void
  silhouette stays intentional.

### Tests

- Added radius/profile tests covering the matte's inside-the-wall start,
  100-chunk far extension, invalid-distance clamping, and floating-islands
  opt-out.

## 0.14.10 - 2026-06-23

### Fixed

- Masked the generated skybox lower hemisphere into the world fog color, so the
  hard fog horizon no longer reveals cloud detail below the terrain horizon.

## 0.14.9 - 2026-06-23

### Changed

- Replaced the soft distant fog curtain with a short hard fog wall: Potato,
  Low, and Normal now use a one-chunk opaque band, while High, Ultra, and Super
  Ultra use a two-chunk band.
- Kept the hidden streamed horizon behind the opaque wall so the visible world
  reads as an intentional atmosphere cutoff instead of a floating square chunk
  island.

### Tests

- Added quality preset coverage for hard-fog wall widths and preserved hidden
  horizon streaming/render-radius separation.

## 0.14.8 - 2026-06-23

### Fixed

- Added material poofs for surviving partial-block sub-cells when a final
  fracture or Terraformer cleanup clears the parent voxel, so indirectly
  despawned bite pieces no longer disappear silently.

### Tests

- Added coverage for final core fractures and Terraformer cleanup poofing every
  partial lattice cell removed by the final block clear.

## 0.14.7 - 2026-06-23

### Fixed

- Restored direct lamp lighting on sealed terrain faces after the darker
  no-light floor, so enclosed rooms stay dark without a lamp but placed Lamp
  blocks can brighten them properly again.

### Tests

- Added shader coverage for the direct-light restore path on sealed faces.

## 0.14.6 - 2026-06-23

### Changed

- Lowered the sealed-cavity no-light brightness floor so enclosed rooms read
  much darker when they have no direct lamp light, while keeping a tiny
  navigability baseline instead of pure black.
- Tightened the terrain shader's sealed-face cutoff so the indirect-light clamp
  stays focused on deliberately baked-dark sealed surfaces.

### Tests

- Updated sealed-cavity lighting coverage to require the darker no-light fill.

## 0.14.5 - 2026-06-22

### Fixed

- Replaced global sky/hemisphere fill on sealed terrain faces with their baked
  dark diffuse color, keeping enclosed room corners from showing a faint bottom
  rim while still allowing direct local lights to affect sealed spaces.

### Tests

- Added shader coverage for the sealed-face indirect-light clamp so the dark
  room fix does not regress back into edge glow.

## 0.14.4 - 2026-06-22

### Fixed

- Changed normal chunk meshing so greedy terrain faces merge by material and
  sealed/sky light bucket instead of by randomized per-block color variant,
  reducing T-junction seams that could read as light leaking through sealed
  rooms.
- Moved terrain texture variation for merged chunk and partial terrain faces
  into the shader using world-space meter cells, preserving noisy surfaces
  without fragmenting large flat faces.

### Tests

- Added coverage that a flat same-material chunk patch emits one greedy face
  instead of variant-split rectangles, plus shader coverage for procedural
  texture variant selection.

## 0.14.3 - 2026-06-22

### Fixed

- Dampened terrain material specular response through the already-baked diffuse
  vertex/texture shade so sealed rooms no longer keep bright PBR edge rims after
  their broad faces go dark.

### Tests

- Added coverage that the block texture shader suppresses direct and indirect
  specular through the baked diffuse terrain color.

## 0.14.2 - 2026-06-22

### Fixed

- Changed sealed-cavity mesh lighting so enclosed faces use a uniform dim
  interior fill instead of retaining outdoor sky-facing or directional
  brightness boosts, reducing bright seams inside boxed-in rooms.

### Tests

- Added coverage for enclosed upward, wall, and ceiling faces sharing the same
  dark interior shade instead of keeping directional edge glow.

## 0.14.1 - 2026-06-22

### Fixed

- Added mesh-time sky-exposure buckets for normal chunk meshes so sealed rooms,
  boxed-in interiors, and closed cavities bake darker vertex colors instead of
  inheriting the same sun/ambient baseline as outdoor terrain faces.
- Kept worker and main-thread fallback chunk meshing aligned by sharing the same
  chunk air-connectivity helper and packed light bucket key.

### Tests

- Added coverage for sealed air pockets staying dark until reconnected to sky.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `npm.cmd run validate`
- Browser smoke at `http://127.0.0.1:5173/?lightSmoke=1779050000000`:
  reloaded the app, confirmed the canvas/hotbar/debug default state, and checked
  for fresh browser errors.

## 0.14.0 - 2026-06-22

### Added

- Added placeable `Lamp` blocks with material rules, texture-atlas coverage,
  block-loadout support, and a bounded local-light registry rebuilt from loaded
  chunks and edited blocks.
- Added renderer-owned pooled Three.js point lights for nearby lamps, with
  per-quality light budgets, light radii, and separate shadow-casting caps so
  local lights can be tested without quietly melting the GPU.
- Added a `Settings > Graphics > Debris Shadows` toggle. High, Ultra, and Super
  Ultra enable it by default, while lower settings keep loose-fragment shadows
  off for sanity.

### Fixed

- Reduced directional-light normal bias and darkened baked underside face
  shading so overhangs and block bottoms stop reading like sunlight is leaking
  through solid terrain.
- Wired instanced debris batches to the debris-shadow setting so loose shards
  can cast shadows when the active quality/profile allows it.

### Tests

- Added coverage for lamp light registration/selection, lamp texture mapping,
  per-quality local-light budgets, debris-shadow persistence, and darker
  underside face shading.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://127.0.0.1:5173/?lightSmoke=1779050000000`:
  loaded `Superflat Lab`, confirmed the hotbar and Debris Shadows setting were
  present, and checked for fresh browser errors.

## 0.13.1 - 2026-06-20

### Added

- Added `Moss` and `Bush` block types with material rules, texture-atlas tiles,
  tint variation, and placeable palette entries.
- Added sparse dark bush clumps on floating-island crowns for denser overgrowth.

### Changed

- Refined `Floating Islands` generation toward broader plateaus with deeper
  tapered stone undersides and more deliberate sky gaps between landmasses.
- Darkened leaf block colors and generated leaf texture tiles so tree canopies
  read as foliage instead of overbright grass.
- Floating-island crowns now prefer moss as their common green surface, with
  sand and exposed stone still appearing on climate bands and ragged rims.

### Tests

- Expanded terrain tests to require thick island bellies, thin ragged rims, and
  moss surface material in floating-island worlds.
- Added texture/material coverage for `Moss`, `Bush`, and darker leaf color.

## 0.13.0 - 2026-06-20

### Added

- Added a Create World `World Type` selector with `Varied Terrain`,
  `Floating Islands`, and `Classic Legacy` options.
- Added a first-pass `Floating Islands` terrain profile with spawn-safe sky
  islands, open void between landmasses, material-aware island tops and
  undersides, and deterministic tree placement on broad grassy island patches.

### Changed

- Strengthened the default varied-terrain generator with larger mountain-scale
  height range and cliff-like slope breaks while keeping grass as the dominant
  traversable surface.
- Saved-world terrain labels now show player-facing names in the home screen
  instead of raw profile ids.

### Fixed

- New-world loading now swaps storage/terrain profile before computing the
  default spawn height, so floating-island worlds start the player on the new
  world's terrain rather than the previously active world's terrain.

### Tests

- Added terrain, storage, and worker-generation coverage for floating-island
  profile selection, spawn-safe void terrain, and direct/worker chunk parity.
- Expanded varied-terrain tests to require mountain-scale range and at least
  one cliff-like slope break.

### Validation

- `npm.cmd run validate`

## 0.12.3 - 2026-06-19

### Fixed

- Hardened rigid debris registration against corrupt fragment transforms before
  they reach Rapier, preventing non-finite shard state from creating unsafe
  WASM-side physics bodies.
- Added rigid-debris adapter recovery when Rapier throws during debris update:
  active shards detach back to cheap debris motion, the failed Rapier world is
  cleared, and rendering can continue instead of repeatedly crashing the frame.
- Exposed a per-frame rigid debris `fault` counter in the F3 Debris HUD so
  future screenshots/logs show when the adapter fell back from Rapier.

### Tests

- Added regression coverage for non-finite debris rejection before Rapier
  registration.
- Added regression coverage for preserving visible debris while recovering from
  a rigid-debris adapter fault.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`

## 0.12.2 - 2026-06-19

### Changed

- Raised non-core procedural sound gains by another 30% so terrain, rubble,
  movement, UI, and Nova cues read more clearly at normal system volume.
- Left Physics Core and Hitscan Core launch mix levels unchanged.

### Validation

- `npm.cmd run validate`

## 0.12.1 - 2026-06-19

### Changed

- Raised the first-pass sound engine's default Master/SFX/UI volume posture and
  boosted quiet non-core cues so footsteps, UI clicks, terrain damage, rubble,
  landings, and Nova reactions are audible without maxing the system volume.
- Kept Physics Core and Hitscan Core launch cues near their original level so
  the louder mix does not turn cores into jump scares.

### Tests

- Added regression coverage for the louder default audio slider values.

### Validation

- `npm.cmd run validate`

## 0.12.0 - 2026-06-19

### Added

- Added the first procedural sound-engine slice: a Web Audio manager that
  unlocks from normal player input, listens to typed engine events, and plays
  lightweight synthesized cues for UI clicks, world load/exit, item changes,
  core throws, terrain damage/destruction, rubble activity, Nova chat/toggle
  reactions, footsteps, and landings.
- Added persisted `Settings > Gameplay` audio controls for Sound, Master
  Volume, SFX Volume, and UI Volume.

### Tests

- Added audio settings normalization coverage for persisted mute/volume state.

### Validation

- `npm.cmd run validate`

## 0.11.23 - 2026-06-19

### Fixed

- Prevented `Ground Debris Lifetime = 0s` from thinning or suppressing the
  initial break burst. Lifetime cleanup now shares the ground-debris cap's
  short burst grace, so `Break Burst Shards` still owns eruption density while
  lifetime only controls grounded aftermath cleanup.

### Tests

- Added a regression test proving `0s` lifetime preserves a fresh grounded
  burst shard until the cleanup grace has elapsed.

### Validation

- `npm.cmd run validate`

## 0.11.22 - 2026-06-19

### Changed

- Changed `Ground Debris Lifetime` so the slider minimum is a real `0s`
  cleanup setting instead of the old `Forever` sentinel.
- Added a separate `Keep Ground Debris Forever` gameplay toggle for disabling
  the grounded-shard cleanup timer explicitly.

### Validation

- `npm.cmd run validate`

## 0.11.21 - 2026-06-19

### Fixed

- Stopped support-stable rigid debris from "dancing" forever when a shard is
  visibly parked on terrain but still has residual angular twitch. The Rapier
  adapter now parks shards that remain position-stable on real support, so
  normal sleeping and cleanup can proceed.

### Tests

- Added a regression test for a high-spin shard resting on support.

### Validation

- `npm.cmd run validate`

## 0.11.20 - 2026-06-18

### Changed

- Split ledge traversal into three movement bands: low partial-height ledges
  still step up smoothly, two-to-four-sub-block ledges now require a sprint
  vault that preserves horizontal momentum, and taller reachable ledges require
  holding jump to start the clamber pull-up.
- Added falling edge-grabs for jump-held clambering, so a player dropping near a
  reachable lip can catch it and climb instead of sliding down the face.

### Fixed

- Kept stacked full-block walls from being blocked by their internal lower
  collision surfaces when searching for the real clamber landing.

### Validation

- `npm.cmd run test`
- `npm.cmd run typecheck`
- `npm.cmd run build`
- `git diff --check`

## 0.11.19 - 2026-06-18

### Changed

- Smoothed low partial-surface step-ups so one-sub-block Terraformer stairs lift
  the view over a few frames instead of snapping the camera upward at each
  step. Horizontal movement still lands on the approved ledge immediately, so
  stair runs stay responsive.

### Fixed

- Kept low stair animation separate from taller clamber animation. Short
  step-ups preserve normal movement momentum, while full ledge clambers still
  use the deliberate pull-up that clears slide/velocity state.

### Validation

- `npm.cmd run validate`

## 0.11.18 - 2026-06-18

### Changed

- Changed clamber traversal from an instant camera snap into a short controlled
  pull-up animation. Collision still validates the final landing pose first,
  then the view eases up and forward from the previous safe position.

### Fixed

- Kept one-sub-block stair traversal immediate while preserving the taller
  ledge clamber limit, so partial Terraformer stairs stay responsive and only
  actual clambers get the animation treatment.

### Validation

- `npm.cmd run validate`

## 0.11.17 - 2026-06-18

### Changed

- Added collision-driven clamber movement for horizontal terrain contacts. The
  player now searches reachable blocking surfaces and can pull onto ledges whose
  top is within roughly one sub-block of head height, while still rejecting
  ceilings and too-tall walls through the normal collision pass.

### Fixed

- Fixed one-sub-block Terraformer stair runs by stepping from the actual
  blocking collision boxes instead of relying only on broad footprint support
  queries, which could treat narrow partial stairs as passable holes.

### Validation

- `npm.cmd run validate`

## 0.11.16 - 2026-06-18

### Fixed

- Fixed player movement over low damaged-terrain ledges by trying the
  partial-surface step recovery while the horizontal contact move is still
  applied, then adding a tiny AABB contact tolerance so one-sub-block stairs do
  not reject themselves on floating-point fuzz.
- Added inset boundary caps for exact Terraformer sub-cell cuts when neighboring
  normal chunk geometry hides the macro face, reducing the hollow-shell look on
  carved ledges and thin sub-block remnants.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`

## 0.11.15 - 2026-06-17

### Fixed

- Fixed player collision against damaged partial terrain by routing the player
  AABB through surviving partial-block lattice collision boxes before falling
  back to full macro-block solidity. This makes carved holes and low surviving
  slabs behave like their visible sub-block shape instead of an invisible full
  cube.

### Validation

- `npm.cmd run validate`

## 0.11.14 - 2026-06-17

### Changed

- Changed chunk streaming, unloading, and fog-hidden render visibility from
  square chunk rings to a radial footprint with a half-chunk safety margin, so
  the loaded terrain horizon matches the circular fog curtain instead of
  revealing square corners as a floating island edge.

### Validation

- `npm.cmd run validate`
- Browser smoke at `http://127.0.0.1:5173/?radialHorizonSmoke=1778602000000`
  loaded without console errors.

## 0.11.13 - 2026-06-17

### Changed

- Doubled the vertical world span from 48m to 96m so worlds can support taller
  builds and deeper underground play.
- Lifted the varied terrain profile into the expanded vertical volume, keeping
  the old landform shape while adding meaningful material below natural terrain
  and preserving headroom above the tallest generated surfaces.

### Fixed

- Added legacy 48m save expansion for edited chunks so existing varied worlds
  do not load old touched chunks at their original low heights beside newly
  generated raised terrain.
- Added player-resume height migration for legacy varied worlds, with current
  96m saves marked by world height so the lift is not applied twice.

## 0.11.12 - 2026-06-15

### Fixed

- Fixed the remaining `v0.11.2` floating-debris regression for visible shards
  that were denied Rapier admission and handled by the cheaper VFX physics path.
  VFX debris now resolves damaged partial terrain against the surviving
  sub-block collision boxes instead of the old invisible full macro block.
- Added a short support-change wake grace so a terrain edit can wake sleeping
  debris and let gravity re-test support before the settling-region sleep pass
  can park the shard again in the same frame.
- Added regression coverage for VFX debris resting on partial-block support and
  for the exact wake-then-fall sequence after that sub-block support is removed.

## 0.11.11 - 2026-06-15

### Fixed

- Added remembered support cells to sleeping debris so terrain edits can wake
  shards by the support that originally parked them, not only by their current
  visual overlap after a pile has drifted or been cheaply slept.
- Shared that remembered-support wake path between detached VFX debris and
  Rapier-owned rigid debris, keeping support removal event-driven without
  restoring broad per-frame debris scans.
- Kept exact Terraformer sub-cell invalidation precise by using remembered
  whole-block support only for whole-cell edits, while exact sub-cell edits
  still require exact bounds or current overlap.
- Added regression coverage for sleeping debris whose visual pose no longer
  overlaps the support cell that caused sleep.

## 0.11.10 - 2026-06-14

### Fixed

- Fixed the `v0.11.2` rigid-debris admission regression by splitting burst
  ownership explicitly: Rapier-admitted shards stay out of VFX settling regions,
  while denied overflow shards keep the cheap settler lifecycle.
- Broadened Terraformer/partial-block support invalidation so exact sub-cell
  edits also wake the surrounding macro-cell support halo. Exact boxes still
  catch precision cases, but overhanging debris piles no longer depend on a
  single perfectly centered sub-cell match.
- Kept a defensive mixed-region wake path for any future demotion/edge case that
  does create a mixed rigid/VFX region.
- Added regression coverage for the delayed rigid-admission flag that made the
  original bug hard to catch in tests.

## 0.11.9 - 2026-06-14

### Fixed

- Routed exact partial-terrain support boxes from damage results into debris
  support invalidation, so destroying a Terraformer/core sub-block can wake
  sleeping debris resting on that specific 1/3m support patch instead of only
  relying on a whole-block neighborhood guess.
- Taught rigid, settler, and detached VFX debris wake checks to honor bounded
  changed-support boxes while still waking a short local stack above them. This
  keeps the wake path event-driven and avoids bringing back broad per-frame
  debris scans.
- Added regression coverage for the real bug shape: two sleeping debris pieces
  over the same macro block, with only the one over the destroyed sub-block
  waking and falling.

## 0.11.8 - 2026-06-14

### Fixed

- Woke whole glue-connected `DebrisSettler` components when terrain/rubble
  support changes under any member of the clump. This closes the remaining
  floating-debris case where a settled visible pile was not owned by Rapier and
  the detached-fragment wake path only reasoned about individual shards.
- Added a separate settler-owned debris wake counter to the F3 HUD and hitch
  logs so future floating-pile screenshots show whether the region wake path
  fired.

## 0.11.7 - 2026-06-14

### Added

- Added debris lifecycle diagnostics for support-cell invalidations, rigid/VFX
  debris wake counts, settled pressure expiries, airborne pressure protections,
  and emergency airborne expiries in the F3 HUD and hitch-log snapshots.
- Added rubble support-change events so destroyed, fallen, and promoted rubble
  can wake debris resting on the affected support cells.

### Changed

- Replaced normal broad toy-budget pressure cleanup with settled-first debris
  cleanup. Awake airborne shards are now protected during ordinary pressure
  relief, with a visible emergency counter reserved for last-resort over-budget
  expiry.
- Paused the grounded-debris lifetime countdown whenever a shard is knocked
  airborne again, preventing freshly lifted fragments from poofing mid-flight.
- Routed terrain damage, block placement, builder brushes, admin spawn fixtures,
  rubble damage, and rubble settle/promotion through one event-driven support
  invalidation path.

### Fixed

- Woke a bounded local stack of sleeping Rapier and detached VFX debris when the
  terrain or rubble support under it changes, avoiding floating debris stacks
  without restoring broad per-frame support scans.

## 0.11.6 - 2026-06-13

### Fixed

- Woke detached sleeping VFX debris when nearby terrain support changes, so
  shards demoted out of Rapier do not remain parked in midair after the block or
  partial terrain under their local pile is damaged or destroyed.
- Broadened terrain support invalidation from exact edited cells to a small
  support neighborhood/column, catching overhanging and stacked sleeping debris
  without restoring the old every-frame support scan.

## 0.11.5 - 2026-06-13

### Fixed

- Woke sleeping rigid debris when the terrain cell supporting it is damaged or
  destroyed, preventing settled shards from floating after the block underneath
  them changes without restoring an every-frame debris support scan.

## 0.11.4 - 2026-06-13

### Added

- Added local runtime diagnostic JSONL breadcrumbs for WebGL context loss,
  context restore, uncaught window errors, and unhandled promise rejections so a
  render-canvas failure can be distinguished from a total engine freeze.

### Changed

- Deduplicated rigid-debris support-cell probes during each static-collider
  refresh, preventing overlapping crater debris from repeatedly asking the
  collision world about the same terrain/partial/rubble cells.
- Kept parked sleepers out of this patch after fresh logs showed the safer
  immediate target was duplicate support scanning and render-crash evidence.

## 0.11.3 - 2026-06-13

### Changed

- Reduced rigid-debris temporary support-collider pressure by prioritizing
  sleeping, near-supported, falling, fast, and moving shards before calm
  unsupported airborne shards.
- Kept rubble and partial-height support reliable by adding a narrow support
  lookdown probe for shards above known support surfaces, without restoring the
  old broad empty-air scan.
- Forced a short dirty support refresh after newly admitted rigid bodies so
  fresh fast debris can discover terrain support before the first big fall.

## 0.11.2 - 2026-06-13

### Added

- Added spawn-time rigid-debris admission scoring so the engine can choose which
  visible shards become Rapier bodies based on player proximity, speed, support
  usefulness, nearby core interaction, material volume, and burst spread.

### Changed

- Preserved the full visible `Break Burst Shards` spray while capping how many
  newly spawned shards enter Rapier before the first debris physics step.
- Changed rigid-body pressure relief to demote excess active debris back to
  cheap visible VFX instead of expiring it with a poof.
- Queued rigid-debris registration until the adapter update step so admission
  telemetry lines up with the frame that actually creates and steps bodies.

## 0.11.1 - 2026-06-13

### Added

- Added split physics subphase telemetry for rigid debris, impact application,
  broadphase work, rubble settling, cleanup, and render-proxy sync so F3,
  visual manifests, and hitch logs can name the dominant physics cost instead
  of reporting one opaque `physicsMs` bucket.
- Extended rigid-debris stats with per-frame admission, awake/sleeping,
  support-cell, collider churn, wake, forced-sleep, and future parked-sleeper
  counters without changing debris behavior.

### Changed

- Updated physics-led hitch summaries to call out the largest measured physics
  subphase, active support-collider churn, and rigid-body admission pressure.

## 0.11.0 - 2026-06-13

### Added

- Added a generic `engineWorker` entrypoint so chunk generation, chunk meshing,
  and partial-terrain region meshing all run through the shared `WorkerPool`
  protocol instead of separate worker systems.
- Added WorkerPool priority lanes plus per-job-type telemetry so urgent partial
  mesh jobs, visible chunk meshes, chunk generation, and background work can be
  distinguished in the F3 HUD and hitch logs.

### Changed

- Migrated normal chunk streaming generation and meshing onto the shared
  WorkerPool while preserving buffered, frustum-prioritized result application
  on the main thread.
- Kept Three.js geometry ownership on the main thread and moved only worker-safe
  typed-array CPU work across the worker boundary.

## 0.10.7 - 2026-06-12

### Changed

- Added a short burst-grace window before `Active Ground Debris Cap` cleanup can
  cull supported or sleeping debris, so freshly broken blocks keep their visible
  outward shard spray even when the ground cap is low.

## 0.10.6 - 2026-06-11

### Changed

- Decoupled `Break Burst Shards` from `Active Ground Debris Cap` at runtime:
  burst shards now control the initial outward spray, while the ground cap only
  trims supported or sleeping aftermath debris after impact.
- Kept the active Rapier rigid-body safety cap tied to the Physics Object Budget
  and adaptive debris pressure governor, so extreme airborne shard storms can
  still shed far-away bodies without making the ground cap feel like a hidden
  burst limiter.

## 0.10.5.1 - 2026-06-10

### Changed

- Renamed the overlapping experimental debris controls to `Break Burst Shards`
  and `Active Ground Debris Cap`, then added inline hints so the initial spawn
  ceiling and the post-impact active shard cap read as separate knobs.
- Let settings label rows wrap cleanly so long labels and values do not collide
  in the pause-menu panel.

## 0.10.5 - 2026-06-09

### Removed

- Rolled back the `v0.10.2` through `v0.10.4` rigid-debris cadence throttle
  experiment because the debris feel was wrong in playtesting. Active Rapier
  debris is back on the prior fixed-step/catch-up behavior from `v0.10.1`.

## 0.10.1 - 2026-06-08

### Added

- Moved partial-terrain region mesh generation onto the shared browser-native
  `WorkerPool`, with real Web Worker dispatch, transferable geometry buffers,
  cancellation, revision-stale rejection, and sync fallback for tests or worker
  failures.

### Changed

- Split partial-block mesh math from the Three.js mesh owner so worker-safe
  geometry building lives in pure data helpers while main-thread code only owns
  renderer resource upload and disposal.
- Added per-region partial-mesh revisions and precomputed face-visibility masks
  so asynchronous worker results cannot resurrect stale carved geometry or call
  back into live world state from a worker.

## 0.10.0 - 2026-06-07

### Added

- Added a browser-native `WorkerPool` foundation with clamped default capacity,
  job ids, cancellation, revision-stale result rejection, transferable-buffer
  bookkeeping, sync fallback execution, and F3/hitch-log telemetry for queued
  and running jobs.
- Added fog-hidden chunk render stats for the F3 HUD and hitch records,
  separating loaded chunks from frustum chunks, actually rendered chunks, and
  chunks hidden behind the opaque fog curtain.

### Changed

- Added render-horizon culling so hidden-horizon chunks stay streamed but stop
  drawing once they are safely behind fully opaque fog plus one safety ring.
  This preserves the fog curtain while reducing far-horizon draw calls and
  triangles.
- Reordered hitch summaries so render-led frames lead with current renderer
  counters, while low-FPS samples still surface current-frame RAF gaps or
  overlapping browser long tasks prominently.

## 0.9.10.1 - 2026-06-07

### Added

- Added browser-frame diagnostics to hitch records, including RAF gap time,
  unaccounted JavaScript frame time, renderer draw/geometry counters, recent
  browser long tasks when supported, and Chrome heap snapshots when available.
  This makes vague low-FPS/render-led logs distinguish engine work from likely
  browser, GPU-present, or GC stalls.

## 0.9.10 - 2026-06-07

### Fixed

- Restored block atlas texture sampling on damaged partial terrain, so carved
  grass, sand, stone, and other materials keep their surface texture instead of
  falling back to flat tinted geometry.

## 0.9.9 - 2026-06-07

### Changed

- Moved the actual streamed chunk edge behind the fully opaque part of the fog
  curtain, so distant terrain no longer fades into a visible square blue wall at
  the load boundary.
- Lightened the world fog color to better match the generated skybox horizon.
- Updated the F3 render debug line to show fog start, fog opacity, and the
  hidden streamed horizon separately.

## 0.9.8 - 2026-06-06

### Changed

- Reworked the render-distance setting into a fog-start distance: terrain now
  streams a small extra horizon behind the selected clear chunk radius, then
  fades into an opaque fog curtain instead of ending at a hard chunk cutoff.
- Updated the debug HUD and graphics settings copy to show the clear-distance
  radius separately from the fogged streamed horizon.

## 0.9.7 - 2026-06-06

### Changed

- Physics Cores now have a 20 second hard lifetime and start a short fade-out
  despawn countdown after staying below useful terrain-damage speed, keeping
  spent projectile cores from piling up in crater stress tests.

## 0.9.6 - 2026-06-06

### Added

- Added `T` as a gameplay toggle between semi-auto and full-auto click actions
  for the active held item or block lane.
- Added compact `SEMI`/`FULL` mode text to the bottom hotbar so the current
  click cadence is visible without reopening menus.

### Changed

- Held left/right click actions now repeat only in full-auto mode at a bounded
  cadence. Semi-auto remains the default one-action-per-press behavior.

## 0.9.5.1 - 2026-06-01

### Added

- Added persistent local combat logging for Terraformer, Physics Core, Hitscan
  Core, Builder, and rubble damage events. Local Vite dev sessions now accept
  `POST /__voxel_combat_log` and append per-entry JSONL under `logs/combat/`.
- Extended the `npm.cmd run debug:logs` receiver on `127.0.0.1:5174` with the
  same combat-log endpoint so preview/automation sessions can still write
  damage receipts.
- Added a Combat-panel disk status line to F3 so repro sessions show queued,
  written, and failed persistent combat-log batches.

### Changed

- Combat logs now flush queued disk writes when switching worlds or tearing down
  the runtime, preserving recent damage evidence before the in-memory ring
  buffer is cleared.

## 0.9.5 - 2026-05-31

### Added

- Added an F3 combat log that records recent Terraformer, Physics Core,
  Hitscan Core, Builder, and rubble damage events with source tool/core,
  terrain block coordinates, affected `3x3x3` sub-cell indexes, damage amount,
  remaining HP, and destruction state.
- Exposed the in-browser `__VOXEL_COMBAT_LOG__` debug helper so bad damage
  cases can be inspected from the console without relying only on screenshots.

### Changed

- Terrain carve results now carry explicit applied-damage and affected-sub-cell
  metadata for debugging and future combat/entity damage plumbing.

## 0.9.4 - 2026-05-31

### Fixed

- Fixed Terraformer exact-cut rendering so exposed sub-cell walls stay clean
  and cuboid instead of using the impact-damage wrinkle mesh that made adjacent
  sub-cells look damaged.

## 0.9.3 - 2026-05-31

### Fixed

- Fixed Terraformer sub-cell edits so precision cuts carry their exact targeted
  lattice cells and bypass the normal neighbor-spreading bite reconstruction.
  A size-1 Terraformer edit now reconstructs as exactly one sub-cell instead
  of being eligible for adjacent-cell damage sharing.

## 0.9.2 - 2026-05-31

### Fixed

- Fixed Terraformer targeting on partially destroyed blocks. The Terraformer
  now raycasts against the remaining `3x3x3` bite-lattice cells, so repeated
  edits retarget newly exposed inner sub-cells instead of getting stuck on the
  old full-cube shell.

## 0.9.1 - 2026-05-31

### Fixed

- Changed Terraformer brushes to grow inward from the targeted face along the
  face normal, so larger brush sizes carve real depth instead of wasting part
  of the selection outside the block.

## 0.9.0 - 2026-05-31

Minor milestone: the old Mining Tool is now the Terraformer, a deterministic
terrain editor that removes exact sub-block cells instead of pretending to be a
weapon with vague chip damage.

### Added

- Added a Terraformer size setting in `Settings > Gameplay`, plus in-world
  `ArrowUp`/`ArrowDown` controls while the Terraformer is selected.
- Added thin sub-cell outlines so the Terraformer previews the exact `3x3x3`
  lattice cells it will remove before editing terrain.

### Changed

- Renamed the player-facing `Mining Tool` to `Terraformer` across the hotbar,
  Loadout menu, HUD hints, docs, and tests.
- Scaled durable terrain HP from compact material values to a shared
  `3x3x3` sub-cell pool: full block HP is old material HP times `270`, and one
  Terraformer sub-cell is old material HP times `10`.
- Kept Physics Core and Hitscan Core on the existing carve/brush path while
  scaling their terrain damage to preserve the practical old hits-to-break
  behavior against the larger HP pool.

## 0.8.10 - 2026-05-31

### Fixed

- Moved Nova chatter pop-ups above the bottom hotbar so messages no longer
  cover item/tool selection.

## 0.8.9 - 2026-05-30

### Changed

- Replaced the top-left selected-item title with a bottom-center hotbar that
  shows the active Items or Blocks lane and selected slot.
- Hid debug and quick-control overlays by default; `F3` still opens debug, and
  Settings > Gameplay can persistently show the controls stack.
- Added a pause-menu Loadout panel with separate Tools and Blocks tabs, leaving
  the Builder panel focused on admin brush and fixture actions.

## 0.8.8 - 2026-05-30

### Changed

- Reduced quick-control HUD hints from boxed chips to a compact left-aligned
  text stack, keeping the controls readable without turning the left side of
  the screen into a second menu.

## 0.8.7 - 2026-05-30

### Fixed

- Fixed block placement mode leaving block primary clicks inert: selected blocks
  now left-click erase the targeted brush and right-click place, matching the
  HUD/control hints.
- Fixed pause-menu block-lane and palette selection feeling like movement died
  by resuming gameplay when those controls are used to enter placement mode.
- Moved the quick-control HUD hints into a left-aligned vertical stack and
  updated the block hint to show left-click erase plus right-click place.

## 0.8.6 - 2026-05-30

### Changed

- Darkened the procedural grass top and side texture base colors so terrain
  reads less washed out while keeping the new per-block texture variation.

## 0.8.5 - 2026-05-29

### Added

- Added a procedural block texture atlas for normal terrain chunks, giving
  grass, dirt, stone, sand, ember, rubble, wood, and leaves distinct readable
  surface patterns while preserving deterministic per-block tint variation.
- Added deterministic atlas variants per material face, so repeated terrain
  surfaces no longer stamp the exact same pixel pattern across every block.

### Changed

- Chunk worker and fallback meshes now emit tiled UVs and per-face texture tile
  ids, so greedy-meshed faces repeat texture detail per block instead of
  stretching one flat color across the whole run.
- Increased deterministic tint variance slightly for terrain materials,
  including Wood and Leaves, to make repeated blocks easier to distinguish.

## 0.8.4 - 2026-05-29

### Changed

- Split partial-block terrain visuals into spatial region meshes, so repeated
  terrain bites rebuild only nearby damaged regions instead of the old global
  partial mesh.
- Cached sparse partial-block chunk masks by chunk and separated visual dirty
  regions from normal chunk-mask invalidation, so repeated damage to an
  already-chipped block no longer forces normal chunk remeshing.
- Expanded partial-terrain HUD and hitch-log stats with dirty/rebuilt region
  counts and max-region triangle pressure.

## 0.8.3.2 - 2026-05-29

### Fixed

- Re-ran rigid-debris budget pruning after the adaptive pressure governor lowers
  the effective body cap, so stressed frames do not keep reporting more Rapier
  debris bodies than the current cap allows.

## 0.8.3.1 - 2026-05-29

### Fixed

- Replaced the debug HUD's overly flattering smoothed instant-FPS counter with
  a rolling elapsed-time frame-rate meter plus low-FPS readout, so uneven frame
  pacing is visible instead of being averaged into nonsense.

## 0.8.3 - 2026-05-29

### Fixed

- Coalesced dense partial-block mesh rebuilds so crater spam does not rebuild
  hundreds of faceted damaged cells on every impact frame.
- Coalesced dirty rigid-debris static-collider refreshes so rapid terrain
  carving no longer rebuilds Rapier support colliders every frame.

## 0.8.2 - 2026-05-28

### Changed

- Changed surviving Physics Core terrain bounces to bleed projectile velocity
  after damaging terrain, so high bounce counts dig repeatedly without
  preserving full launch speed forever.

### Fixed

- Fixed the adaptive rigid-debris pressure governor being pinned at a 32-body
  floor, which made crater spam stay CPU-bound even after hitch logs reported
  maximum debris pressure.

## 0.8.1 - 2026-05-27

### Added

- Added a Gameplay settings slider for Physics Core terrain bounces, letting
  projectile cores damage terrain across multiple rebounds before self-destructing.

## 0.8.0 - 2026-05-27

Minor milestone: this introduces the first reusable tool/mining/material identity layer, so the version now reflects a real engine capability step instead of another tiny patch.

### Added

- Added `Mining Tool` to the Items lane for held left-click terrain mining with
  material-specific HP, mining cadence, and chip debris flavor.

### Changed

- Changed placeable block items to build-only behavior: left click no longer
  mines or erases terrain, while right click still places the selected block.
- Changed terrain material identity so Leaves, Sand, Grass, Dirt, Ember, Wood,
  Stone, and Rubble each own distinct HP and debris ejection feel.

## 0.7.0 - 2026-05-25

Minor milestone: deterministic voxel trees make generated terrain materially richer instead of just tuning an existing system.

### Added

- Added first-pass deterministic voxel trees to varied-profile generated worlds:
  grassy gentle terrain can now spawn Wood trunks and Leaves canopies, while
  `classic` saved worlds and `superflat` labs stay clear.
- Added Wood and Leaves as destructible/placeable block types.
- Added regression coverage proving tree placement is deterministic and does not
  backfill old terrain profiles.

## 0.6.27 - 2026-05-25

### Changed

- Saved worlds now carry terrain-profile provenance so older edited worlds keep
  streaming legacy `classic` chunks instead of mixing old saved chunk snapshots
  with newly generated varied-profile neighbors.
- Chunk-worker generation now receives the saved world's terrain profile, keeping
  async streamed chunks aligned with the main-thread terrain context.
- Tuned the varied terrain profile so sandy washes stay present without turning
  common generated worlds into broad desert blankets, and softened terracing so
  high ground reads less like a contour map.

## 0.6.26 - 2026-05-25

### Added

- Reworked non-special seeded terrain generation with a varied landform profile
  that creates broader plains, raised ridges, sandy washes, terraced high
  ground, and rocky highland surfaces while keeping `superflat` unchanged.
- Preserved the empty seed path, shown as `classic` in the save list, so old
  default worlds can still stream the original rolling terrain shape in
  unedited chunks.
- Added `npm.cmd run docs:check` and wired it into `npm.cmd run test` so
  broken local README/docs Markdown links fail during normal validation.
- Tightened the docs-link checker so same-file and cross-file Markdown heading
  anchors are validated instead of skipped.
- Added `npm.cmd run validate` as a one-command local validation pass for tests,
  production build, and whitespace diff checks.
- Added `npm.cmd run source:check` and wired it into `npm.cmd run test` so
  `src` stays free of `@ts-nocheck`, `@ts-ignore`, and explicit `any`.
- Added GitHub Actions CI to run `npm run validate` on pushes and pull requests
  to `main`.
- Added manual dispatch and stale-run cancellation to the CI validation
  workflow.

## 0.6.25 - 2026-05-24

### Added

- Added Gameplay settings for Core Color and Core Trail so projectile cores and hitscan beams can share a player-tuned hue, with thrown Physics Cores leaving a short optional trail.
- Added `globalThis.__VOXEL_VISUAL_TEST__.scenarioSnapshot(id)` and embedded before/after scenario snapshots in visual recording manifests, giving automated visual runs compact runtime pressure and hitch receipts alongside the video artifacts.
- Added a `debris-pressure` Codex Pilot and visual-test scenario that runs bounded multi-angle projectile-core bursts against a fresh Superflat wall to capture rigid debris pressure, sleep behavior, and hitch attribution in a repeatable review pass.
- Added a `preview-parity` Codex Pilot and visual-test scenario that enables Core Aim Preview, exercises both Physics Core and Hitscan Core against a fresh Superflat wall, and records the run through the existing visual-test catalog.

## 0.6.24 - 2026-05-17

### Added

- Extended Core Aim Preview to Hitscan Core with a straight dotted beam, predicted impact ring, and non-mutating bite-cell preview for the next terrain impact.

## 0.6.23.1 - 2026-05-17

### Changed

- Moved the risky performance/destruction tuning controls into a new Experimental settings tab with a warning that they can tank framerate if abused.
- Updated the release-notes parser so four-part settings-only versions sort correctly in the in-game version modal.

## 0.6.23 - 2026-05-17

### Fixed

- Merged adjacent surviving partial-block lattice cells into larger exact debris support cuboids so damaged surfaces still collide correctly without flooding Rapier with one temporary collider per sub-voxel.

## 0.6.22 - 2026-05-17

### Fixed

- Kept temporary rigid-debris terrain colliders focused on actual surface/support cells so airborne shard storms cannot exhaust the collider budget before near-ground debris gets a floor.
- Added a shallow support-penetration correction for rigid debris so a slightly sunken shard is lifted back onto terrain before trapped-debris cleanup can poof it.
- Added partial-block lattice collision boxes for rigid debris so shards collide with surviving 3x3x3 sub-voxels instead of floating on damaged blocks' old invisible full-cube shell.

## 0.6.21 - 2026-05-17

### Changed

- Removed the countdown flashing from timed debris cleanup; grounded shards now stay visually stable until their material-tinted poof removes them.

## 0.6.20.2 - 2026-05-17

### Added

- Added a named visual-test scenario catalog at `globalThis.__VOXEL_VISUAL_TEST__.listScenarios()` with scripted runs for debris grounding, hitscan tunnel drilling, builder/admin fixture staging, the baseline wall range, and free-roam smoke checks.
- Added `globalThis.__VOXEL_VISUAL_TEST__.recordScenario(id, options)` so visual recordings can reuse scenario-specific default timing, labels, and metadata instead of one-off console snippets.

## 0.6.20.1 - 2026-05-17

### Added

- Added a local visual test recorder API at `globalThis.__VOXEL_VISUAL_TEST__` so automated pilot runs can capture WebM canvas recordings, sampled frames, metadata, and matching hitch-log pass context.
- Added a `POST /__voxel_visual_test` endpoint to the local `5174` debug server that writes visual run folders under `logs/visual-runs/` with `recording.webm`, frame samples, optional `ffmpeg`-extracted video frames, `manifest.json`, and `review.html`.

## 0.6.20 - 2026-05-17

### Changed

- Moved the player speed readout out of the main HUD and into the F3 debug panel.
- Added signed player velocity components to the F3 debug panel so movement tuning can see X/Y/Z motion separately.

## 0.6.19 - 2026-05-17

### Added

- Added a translucent block-color Builder brush preview that shows the right-click placement volume while the Blocks lane is active.

### Changed

- Redesigned the in-world HUD so status stays in a compact top-left card and controls move into bottom-left hint chips.
- Redesigned the F3 debug panel into grouped Perf/World/Physics/Debris/Render sections instead of a raw line dump.

## 0.6.18 - 2026-05-17

### Added

- Added a pause-menu Builder panel with a block palette, odd-sized place/erase brushes, and quick target/wall/platform/pillar fixture spawns.
- Added an Items/Blocks selection split so the mouse wheel cycles gameplay tools separately from buildable terrain blocks; `G` toggles between those lanes during play.

## 0.6.17 - 2026-05-17

### Added

- Added an adaptive debris pressure governor that temporarily lowers the effective rigid-debris cap when sub-60 FPS samples coincide with heavy live debris pressure, then recovers toward the user's configured cap once frames stabilize.
- Added F3 HUD and hitch-log pressure details showing when the adaptive debris cap is active and what nominal cap it is protecting.

## 0.6.16 - 2026-05-17

### Changed

- Reduced rigid-debris CPU pressure by shrinking temporary support-collider scan bubbles, keeping terrain support colliders surface-only, and hard-capping temporary terrain collider cells.
- Changed rigid-debris budget relief so extreme airborne debris bursts can poof farthest active shards after exceeding the body cap instead of waiting until every shard is grounded.

## 0.6.15.2 - 2026-05-17

### Added

- Added once-per-second low-FPS diagnostics while observed frame cadence stays below 60 FPS, sharing the same counter snapshot as hard frame hitch logs.

## 0.6.15.1 - 2026-05-17

### Added

- Added partial-block debug counters for active damage lattices, remaining/cut 3x3x3 subvoxels, and partial-mesh triangle pressure in the F3 HUD and hitch logs.

## 0.6.15 - 2026-05-17

### Changed

- Reduced debris shard visual size by capping every shard axis to 60% of a damage-lattice subvoxel edge, so legal low-mass slabs and splinters no longer appear as oversized plates.
- Changed ordinary chip hits to scale with the `Max Break Debris` slider instead of staying hidden behind the old four-piece soft cap.
- Raised visible-debris presets from `54` max shards/block on Potato through `216` on Super Ultra, while keeping the total ejected material volume bounded by the removed material.
- Clarified the settings label from `Break Debris` to `Max Break Debris` because the slider controls the full-block/quality ceiling, not a guaranteed count on every tiny hit.

## 0.6.14 - 2026-05-17

### Changed

- Changed debris burst sizing so the 27-cell damage lattice remains the source map, but visible debris can oversample it up to 81 VFX shards for smaller, denser chips.
- Capped each spawned shard to at most 70% of one damage-lattice subvoxel's material volume while preserving the total ejected material budget for each hit.
- Raised the built-in debris-count presets from `39` shards on Potato through `81` shards on Super Ultra, with ordinary chip hits splitting into enough pieces to avoid oversized debris.

## 0.6.13 - 2026-05-17

### Added

- Added opening-biased debris ejection hints so partial-block chips prefer exposed bite holes and tunnel exits instead of spawning as clutter inside the wound.
- Added Hitscan Core cleanup for loose debris in the beam path; visual shards poof without blocking the terrain drilling trace.

### Changed

- Changed loose debris cleanup so trapped or enclosed shards can poof even when ground-debris lifetime is set to `Forever`, while open-ground debris still follows the normal lifetime slider.
- Changed shard randomization to allow more dramatic low-poly shapes and non-uniform sizes while fitting every spawned shard inside the material volume removed by that damage event.

## 0.6.12 - 2026-05-17

### Fixed

- Fixed sparse brush bite selection so previewed and carved sub-voxel damage stays face-adjacent in world space instead of creating disjoint seam/corner islands.

## 0.6.11 - 2026-05-17

### Fixed

- Fixed sparse multi-block core damage so seam/corner brush fan-out distributes one shared impact damage budget instead of applying a full carve step to every touched macro block.

## 0.6.10 - 2026-05-17

### Changed

- Changed the Physics Core Aim Preview bite-cell overlay to split predicted sub-voxel damage into bright white camera-visible cells and softer red hidden/far-side cells.

## 0.6.9 - 2026-05-16

### Fixed

- Fixed the deployed Vercel hitch-log function by using a Node-resolvable ESM import for the shared remote log helpers.

## 0.6.8 - 2026-05-16

### Added

- Added a Vercel Blob-backed production hitch-log endpoint at `/api/hitch-log`, so deployed frame spikes can be captured as private JSONL blobs instead of only appearing in local `5174` logs.
- Added remote hitch-log metadata for app version, session/pass ids, source URL, browser user agent, Vercel environment, deployment URL, git commit, and branch.

## 0.6.7 - 2026-05-16

### Changed

- Changed loose block debris into pure VFX in the runtime loop: settled, far, expired, or over-budget shards now blink/poof or get culled instead of baking into persistent rubble cover.
- Kept the old rubble conversion helpers parked for tests/future experiments, while the durable terrain-damage truth now lives in block HP and the partial-block bite lattice.
- Added a TODO note for a future rigid sub-voxel pass where promoted damaged cells could become real rigid objects deliberately instead of piggybacking on debris bake-out.

## 0.6.6 - 2026-05-16

### Added

- Added a toggleable Physics Core aim preview: F6 or the Gameplay settings toggle draws a dotted projectile arc, impact ring, and the predicted 3x3x3 bite-lattice cells that the next thrown core would affect.

## 0.6.5 - 2026-05-16

### Added

- Added a sparse multi-block damage brush for core terrain impacts: hits near block seams can now promote only the overlapped macro blocks into partial 3x3x3 bite lattices, creating more continuous damage across terrain without activating tiny voxels globally.

## 0.6.4 - 2026-05-16

### Fixed

- Fixed thrown Physics Core sweeps against damaged partial blocks so visible remaining bite-lattice pieces are hit first, even when the core starts inside the old full-cube collision shell, instead of clipping through to the block behind.

## 0.6.3 - 2026-05-16

### Added

- Added material-tinted poofs when partial-block bite cells are destroyed, plus debris cleanup poofs so expired shards leave a short dust burst instead of simply vanishing.

### Changed

- Shortened the debris flashing window by half and made the blink cadence ramp up more sharply until expiration.

## 0.6.2 - 2026-05-16

### Changed

- Changed `Max Ground Debris` to govern grounded shards after impact instead of throttling the initial destruction burst.
- Changed grounded visual debris to blink faster near the end of its cleanup timer before disappearing.
- Changed stale never-grounded debris to fall back into the same cleanup path after a grace window so floaters do not live forever.

### Added

- Added a gameplay `Ground Debris Lifetime` slider with a `Forever` setting for keeping grounded shards around.

## 0.6.1 - 2026-05-16

### Changed

- Changed the in-world crosshair to a circular reticle with separated ticks and an open center for clearer aiming.
- Changed core ADS to apply a slight 15% camera zoom while right click is held on Physics Core or Hitscan Core.
- Changed loose debris shards to render and collide at roughly half their previous size so piles snag less aggressively.
- Changed sleeping rigid debris inside the active player bubble to remain wakeable physics instead of baking into destructible rubble immediately.
- Changed `Max Ground Debris` pressure relief to skip/cull excess visual debris instead of baking instant rubble lumps or freezing airborne shards.

### Added

- Added dev-server start/stop markers under `logs/server-starts-YYYY-MM-DD.jsonl`, including port, package version, branch, commit, dirty files, short diff stats, and runtime metadata.
- Added pass-versioned hitch logs plus browser hooks (`__VOXEL_HITCH_PASS__`, `__VOXEL_HITCH_START_PASS__`) so focused performance repros do not get mixed with stale logs.
- Added a `globalThis.__VOXEL_CODEX_PILOT__` play bridge for browser automation that can create Superflat labs, spawn scenarios, move/look/fire through real player systems, and start focused hitch-log passes.
- Added a gameplay `Max Ground Debris` slider that caps active rigid debris bodies.

### Fixed

- Fixed aggressively slept rigid debris losing the temporary support collider underneath it, which could wake/crash Rapier instead of staying parked.

## 0.6.0 - 2026-05-12

### Added

- Added main-branch testing tools: a `Superflat Lab` world shortcut, reserved `superflat` terrain seed, Nova Terminal admin command routing, and spawn commands for target walls, walls, pillars, and platforms.
- Added an F8 scripted test avatar that stages a target block and drives the real player Physics Core throw path for repeatable in-browser gameplay smoke checks.
- Added tests covering superflat generation, admin command parsing/fixture placement, and test-avatar aim planning.
- Folded chat and commands into Nova Terminal: Enter/F9 now opens one panel that accepts normal chat, slash commands, and bare known admin commands.
- Added a pause-menu `Health Bars` toggle that persists locally, suppresses block/rubble damage bars, and clears active bars immediately when disabled.
- Added a white cube-space target outline for destructible settled-rubble cells, including direct destroy-action hits against the targeted rubble proxy instead of terrain behind it.
- Added in-memory partial-block terrain carving for Physics Core impacts: chipped terrain keeps collision and health, sheds a small material-budgeted burst of debris, and shows bite-style custom terrain until the final fracture clears it.
- Added a capped `ImpactCraterField` prototype for faceted visual crater/scar experiments; it is currently parked behind the partial-block terrain carve path.
- Added a shared debris-shape catalog for varied low-poly active fragments, with non-uniform shard scales, cuboid physics envelopes, and baked rubble visuals that preserve the settled shard shape.
- Split pause-menu `Settings` into `Graphics` and `Gameplay` tabs so visual/performance tuning stays separate from core feel, health bars, and cleanup.
- Added pause-menu physics-core size and velocity sliders, with smaller/faster first-pass defaults and local persistence for future throw tuning.
- Added projectile-footprint carving and tiny-core piercing: small fast cores can open a complete bite-lattice tunnel and continue into air with reduced speed, while wider cores chew a broader face gouge and stop.
- Added `Hitscan Core` as a separate hotbar weapon that fires an instant smallest/fastest core trace through the same partial-block bite, material ejection, and tunnel-continuation rules.
- Added a generated additive energy-beam visual for `Hitscan Core`, using a short-lived cylinder-style tracer wrapped with the bolt texture so the instant shot has a readable flash without becoming a physical projectile.

### Changed

- Changed damaged partial-terrain visuals from surface dents into hidden 3x3x3 apple-bite volumes: removed visual cells now follow damage/maxHealth, exposed bite interiors render as wrinkled faceted surfaces, and the lattice stays presentation-only while gameplay material remains normalized.
- Changed partial-terrain bite ranking to follow the core's swept trajectory and radius, so tiny cores remove a narrow column and larger cores remove neighboring face cells before drilling deeper.
- Changed Physics Core terrain hits from one-shot block deletion plus visual scars into one-health carve steps; ordinary terrain now chips first, ejects debris as material is removed, then fractures into leftover debris once its health is exhausted.
- Changed final partial-terrain fracture to leave air instead of stamping the old wrinkled surface puddle.
- Changed final terrain-fracture debris counts to scale with the material still left inside the block, so nearly-broken blocks no longer explode as if they were untouched full voxels.
- Changed rubble material accounting from the old 27-piece debris grid to normalized block volume: a full block is `1.0`, HP ratio directly controls remaining material, and visible shard count is only presentation/performance.
- Increased ordinary terrain block health from 2 to 10 HP so Physics Core carving has enough hits to show repeated deformation and chip debris before final fracture.
- Expanded projectile Physics Core tuning to 10% minimum size and 500% maximum velocity for bullet-like experiments without replacing the thrown-core path.
- Changed player-fired projectile and hitscan cores to hip-fire from a lowered right-side muzzle by default, with right-click ADS restoring centered reticle-origin shots.

### Fixed

- Fixed damaged partial-terrain bites visually refilling when later hits arrive from a different side; removed bite cells now persist and only expand as damage increases.
- Fixed tiny fast Physics Cores failing to pierce when the hit landed near a 3x3x3 bite-lattice seam; tiny cores now reserve the nearest continuous tunnel before the pierce check runs.
- Fixed thrown cores colliding with a chipped block's full invisible cube after a visual tunnel already exists; projectile collision now checks the remaining bite-lattice material while player/debris/raycast behavior stays full-cube until final fracture.
- Fixed Physics Core launches inheriting an upward arc instead of firing straight along the current aim direction.
- Fixed small fast Physics Cores tunneling through the front terrain block and damaging a block behind it.
- Fixed fast rigid debris sometimes outrunning its temporary terrain-collider bubble before landing.
- Fixed the pause settings panel clipping off-screen in shorter browser windows by constraining the panel to the viewport and scrolling inside it.
- Fixed destroyed-block crater stamps floating in empty space by moving them onto surviving exposed faces and removing scars hosted by blocks that later break.
- Fixed over-budget debris bake-out disappearing visually while preserving hidden material. Forced pressure relief now keeps a static shard pose when it has to convert awake debris, which matters while the draped rubble-sheet renderer is disabled.

## 0.5.0 - 2026-05-07

### Added

- Added Rapier through `@dimforge/rapier3d-compat` and a local `RigidDebrisSimulation` adapter, keeping WASM setup, dynamic cuboid bodies, static terrain/rubble colliders, transform sync, stats, and cleanup behind one engine-owned API.
- Routed destroyed-block fragments through Rapier dynamic cuboids while preserving the existing `PhysicsToy` render/material proxy and `PhysicsFragmentInstancer` batches.
- Added temporary static colliders around active debris for nearby solid terrain and partial-height rubble support, so rigid fragments can land on terrain, stack with each other, and rest on finalized piles.
- Added rigid-debris regressions for terrain landing/sleep, rubble-support landing, far-bubble bake-out, material preservation, and sleeping-first pressure relief.
- Added a separate CPU-facing rigid debris budget so large physics-object stress settings do not turn into thousands of active Rapier cuboids on the main thread.

### Changed

- `DebrisSettler` now treats Rapier-driven debris as region-owned material instead of running the old glue/contact/support-chain illusion over those fragments.
- Physics-budget pressure now prefers sleeping debris regions before awake debris, then still preserves material before falling back to pruning old physics cores.
- Static collider refresh now ignores already-sleeping debris and caps the active collider-cell set, reducing main-thread terrain/rubble collider churn during large debris piles.
- Settled Rapier debris now promotes into cheap rubble even inside the player bubble, preserving the final cube poses as baked chunks instead of keeping dead rigid bodies alive forever.
- Parked the old draped/wrinkly rubble sheet renderer behind a disabled flag, so finalized debris now renders as baked static cube chunks while keeping the cheap support, material, raycast, and damage data underneath.
- Debug HUD now reports rigid debris body sleep counts plus terrain/rubble support collider counts.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://127.0.0.1:5175/`: loaded `Default World`, confirmed the rigid-debris debug HUD counters render, and checked for fresh console errors/warnings.

## 0.4.7 - 2026-05-07

### Fixed

- Tightened active-bubble debris sleep so each sleeping fragment needs terrain/rubble support or a believable stack-chain through another supported shard.
- Reduced the intentional sticky contact overlap and made glue links preserve a minimum visual separation, so glued cube debris keeps clumping without freezing inside itself.
- Added regressions for overlapped glued shards, supported stack sleep, and side-linked unsupported fragments that should keep simulating instead of floating asleep.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/?debrisGlueSmoke=1778142000000`: loaded `Default World`, let the HUD settle, and confirmed no fresh console errors or warnings.

## 0.4.6 - 2026-05-07

### Fixed

- Changed active-bubble debris sleep from whole-region to glue-connected component checks, so one supported pile can no longer freeze unrelated fragments floating above the same crater.
- Added support-anchored sleep tracking to debris fragments so already-sleeping, legitimately supported clumps can still anchor their own component without making old unsupported sleepers count as terrain support.
- Added a mixed-region regression test where a supported clump sleeps while an unconnected floating shard remains active.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/?debrisComponentSmoke=1778135000000`: loaded `Default World` and confirmed no fresh console errors.

## 0.4.5 - 2026-05-07

### Fixed

- Added a support-contact signal to loose debris physics so the settling region can tell when part of a glued clump is actually resting on terrain or rubble.
- Let quiet supported debris clumps sleep in place even if upper shards still have leftover angular velocity, stopping the visible "spinning forever on top of the pile" behavior.
- Kept unsupported quiet clumps from sleeping in midair, so the stronger stop condition only applies when the pile has a real support anchor.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/?debrisBakeSmoke=1778115000000`: reloaded the app, loaded `Default World`, and confirmed no fresh console errors.

## 0.4.4 - 2026-05-07

### Fixed

- Stopped debris pair-pressure relief from baking active-bubble regions into static rubble. Over-budget local contact work now shuts off the oldest contact theater instead of despawning live debris mid-flight.
- Delayed outside-bubble settling-region finalization until fragments are actually quiet/sleeping, so distance cleanup no longer turns airborne debris into floating baked rubble.
- Limited baked rubble visual chunks to settled fragments. Awake fragments can still preserve their material through rubble surface samples, but they no longer leave floating cube fossils when forced cleanup happens.
- Tightened orphan fragment absorption so outside-bubble debris waits until it is sleeping before it converts into persistent rubble.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`

## 0.4.3 - 2026-05-07

### Changed

- Added an initial no-contact breakup window for destroyed-block debris so dense 3x3x3 fragments can spread before local contact damping starts preserving the original cube silhouette.
- Delayed debris glue/cohesion and stopped applying region cohesion during breakup, so early ejection no longer fights the later clumping pass.
- Added a quiet-clump sleep path for active-bubble debris so glued fragments that have settled stop spinning in place while remaining shoveable by physics cores.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/?debrisEjectionSmoke=1778110000000`: confirmed no fresh console errors after reload.

## 0.4.2 - 2026-05-07

### Changed

- Increased destroyed-block debris ejection speed so fragments break away more clearly before the sticky settling pass starts clumping them into rubble.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/?debrisEjectionSmoke=1778110000000`: loaded `Default World`, confirmed HUD/runtime state, and checked for fresh console errors.

## 0.4.1 - 2026-05-07

### Fixed

- Fixed baked hybrid rubble chunk face winding so finalized rubble renders complete exterior cube faces instead of culling the outside into partial triangle shards.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`

## 0.4.0 - 2026-05-06

### Added

- Added a quality-scaled active debris bubble: Potato keeps loose debris alive near the player within 8m, Low 12m, Normal 20m, High 32m, Ultra 48m, and Super Ultra 72m.
- Added hybrid rubble visuals. Finalized rubble still uses the cheap walkable/support heightfield, but it now bakes capped static cube chunks from settled debris poses into the same rubble mesh for a chunkier pile silhouette and future re-break data.
- Added debug HUD readouts for active settling fragments, active debris radius, and baked rubble visual chunk counts.

### Changed

- Replaced time-only debris finalization in the browser loop with one-way active-bubble finalization. Nearby sleeping fragments can remain visible and shoveable instead of hard-finalizing after the old 1.2s cap.
- Reworked physics-budget pressure relief to preserve material: farthest settling regions finalize into rubble first, far/outside orphan fragments absorb into rubble next, and old physics cores are pruned only as a last resort.
- Removed normal timer expiry from block fragments. Distance, budget pressure, or explicit cleanup now decide when debris becomes rubble.
- Reduced the same-region debris contact window to 0.35s while preserving glue links afterward, keeping the short clumping theater without reopening permanent debris-debris broadphase work.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/`: destroy nearby blocks, move/fly away to finalize debris, spam cores, verify `X` removes cores only, verify `Despawn All Objects` clears debris/rubble, and check console.

## 0.3.8 - 2026-05-06

### Changed

- Decoupled rubble material volume from rubble durability. A destroyed block still contributes one full 3x3x3 fracture grid worth of cover material for shape, support, quality parity, and dense-pile promotion, but one block worth of rubble now has 3 HP instead of accidentally inheriting 27 HP.
- Reduced the collateral chip applied to neighboring rubble after a directly hit pile breaks, keeping adjacent cover from feeling like it was secretly hit by the full impact.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`

## 0.3.7 - 2026-05-06

### Added

- Added floating debug health bars for damaged terrain blocks and destructible rubble cover. Bars are DOM overlays projected from world positions, capped to avoid unbounded UI growth, and cleared during world/object teardown.
- Added a typed `rubble:damaged` engine event so future combat systems and Nova context can react to rubble damage without scraping render state.

### Changed

- Rubble damage now applies the full hit only to the directly impacted pile. If that pile is destroyed, immediate neighboring piles receive a small non-lethal collateral chip instead of inheriting the original impact damage.
- Physics cores stop checking additional rubble clusters once they expire from destroying a pile.

### Validation

- Browser smoke at `http://localhost:5173/`: loaded the saved world, selected Physics Core, threw cores into terrain, and confirmed a damage indicator element appeared with health text.
- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`

## 0.3.6 - 2026-05-06

### Fixed

- Resolved terrain-hit damage immediately after each physics core moves, before that core can collide with rubble, so a projectile consumed by block destruction cannot also delete an adjacent pile in the same frame.
- Added regression coverage for both core impact ordering and manual adjacent-terrain removal: adjacent same-height block edits should not delete a supported rubble pile.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`

## 0.3.5 - 2026-05-06

### Fixed

- Prevented physics cores from damaging adjacent rubble in the same frame that they register a meaningful terrain impact, so destroying a terrain block beside a pile no longer consumes the nearby rubble pile as collateral damage.
- Added a regression test for the terrain-plus-rubble overlap case: the impacted terrain block is destroyed, the core is consumed, and the neighboring rubble health remains unchanged.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`

## 0.3.4 - 2026-05-05

### Fixed

- Added a real idle hibernation path for the browser engine: hidden pages stop scheduling RAF work, and visible worlds with no active chunks, saves, debris, or physics actors suspend after five minutes of no input.
- Added a low-frequency idle heartbeat that drains the frame clock and saves player location while the app is hidden, then resumes the normal animation loop on focus, visibility, pointer, or keyboard activity.
- Added a world pending-work signal so the engine only hibernates after chunk streaming, worker results, mesh rebuilds, and save writes have drained.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`

## 0.3.3 - 2026-05-03

### Changed

- Fresh block debris now gets a short breakup phase before sticky contacts can form, with stronger outward scatter so destroyed voxels do not briefly remain as tiny intact block silhouettes.
- Existing debris glue links now keep shaping a settling region until rubble finalization, preventing a good-looking clump from melting flat after the active pair-check window closes.
- Final rubble meshes now use a small faceted heightfield driven by settled debris samples instead of reducing each occupied cell to one smoothed apex, so the persistent cover reads more like a jagged sheet over the pile.
- Sparse rubble now keeps a local footprint around its settled samples instead of inflating every occupied cell into a full bumpy tile; larger material totals still grow toward broad walkable cover.
- Loose debris now resolves against finalized rubble support surfaces, preventing fragments that land on piles from slowly sinking or clipping into the cover mesh before they finalize.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`

## 0.3.2 - 2026-05-03

### Changed

- Same-region block debris now uses temporary glue contacts: fragments that touch during the settling window share velocity, stop independent rotation, and hold a tiny link until the region finalizes.
- Rubble finalization now keeps bounded surface samples from the settled debris and builds a draped, jagged top surface over those samples instead of flattening each pile into a simple cell lid.
- Lowered temporary debris-debris bounce during settling so rubble formation reads more like tumbling material and less like loose rubber cubes.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`

## 0.3.1 - 2026-05-03

### Fixed

- Settling regions now wait for visible fragments to go quiet before soft finalization, preventing mid-bounce debris poses from being frozen into permanent rubble.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`

## 0.3.0 - 2026-05-03

### Added

- Added the first hybrid settling-region rubble pipeline: destroyed blocks now feed nearby temporary debris into shared regions that finalize into connected rubble patches instead of isolated per-block piles.
- Added short-lived same-region debris collision and stacked-contact support with a hard pair budget so fragments can tumble, stack, and clump briefly without turning dense destruction into permanent debris-debris physics.
- Added batched rubble absorption so settled regions deposit full gameplay material in one pass, including Potato mode expanding two visible shards into one full block's rubble material.
- Added visible cube tumbling for block fragments, including instanced-renderer support for each fragment's rotation.
- Added debug HUD settling metrics for active regions, settling fragments, debris pair checks, resolved debris contacts, finalized batches, and forced finalizations.

### Changed

- Loose block fragments now convert to persistent rubble roughly `0.6s` after the latest nearby fracture, with temporary region contacts lasting most of that window and a `1.2s` hard cap from the first fracture in a region.
- Rubble gameplay/collision truth remains the cheap sloped rubble field; visible debris is now short-lived physical theater.
- Softened rubble height and terrain-banking so batched debris regions form lower, more organic cover instead of oversized square slabs.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/`: checked Potato, Normal, and Ultra rubble formation, adjacent fracture merging, core/rubble interaction, and console errors.

## 0.2.21 - 2026-05-03

### Fixed

- Fixed Potato-mode block debris failing to become rubble when its two visible shards expired before satisfying the sleep threshold.
- Expired instanced block fragments now deposit their carried rubble material before the generic physics cleanup pass removes them, so graphics-quality debris counts do not alter gameplay rubble output.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/`: selected Potato quality, destroyed terrain with Physics Core impacts, and confirmed rubble counters increased without fresh app console errors.

## 0.2.20 - 2026-05-03

### Changed

- Raised physics core impact damage to `30` for terrain blocks and destructible rubble piles.
- Physics core impact payloads now keep a reference to the source core so gameplay handlers can consume the projectile after destructive impacts.
- Physics cores now self-destruct when their impact destroys a terrain voxel or the rubble pile cell they struck.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/`: selected Physics Core, fired into terrain, confirmed one-shot block destruction/core consumption behavior, and checked for fresh app console errors.

## 0.2.19 - 2026-05-03

### Added

- Added partial-height rubble support queries so the player can stand on and step onto settled rubble cover without turning every pile into a full solid voxel.
- Added sloped rubble patch surfaces that share corner heights across neighboring pile cells and rise subtly toward adjacent solid terrain.
- Added regression coverage for walkable rubble support height and terrain-directed rubble slope generation.

### Changed

- Routed player collision through a combined collision world: full terrain still comes from `VoxelWorld.isSolid`, while rubble supplies optional partial support height.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/`: spawned rubble by firing physics cores into terrain, walked onto settled rubble patches, and checked for fresh app console errors.

## 0.2.18 - 2026-05-03

### Fixed

- Fixed rubble damage targeting so impacts damage the pile cell closest to the hit/contact point instead of damaging the healthiest pile in the merged patch.
- Tightened rubble core collision and rubble raycasts to use occupied pile-cell bounds instead of broad merged-patch bounds, avoiding false hits in empty corners of broad rubble clusters.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`

## 0.2.17 - 2026-05-03

### Changed

- Decoupled rubble gameplay material from visible debris count: every destroyed block now contributes one full block's worth of rubble material even when lower quality settings spawn fewer visible fragments.
- Visible debris count remains a performance/visual tuning knob, while settled rubble height, health, cover value, and terrain-promotion behavior stay consistent across Potato, Low, Normal, High, Ultra, and Super Ultra.
- Fragment physics bodies now carry `rubbleMaterialUnits`, so a small number of visible shards can settle into the same gameplay rubble mass as the full 3x3x3 fracture grid.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`

## 0.2.16 - 2026-05-03

### Added

- Added explicit runtime disposal for Vite reloads and browser unloads: cancel the animation frame loop, abort main event listeners, dispose the player controller, drop active physics/world resources, dispose long-lived Three.js helpers, and force WebGL context loss.
- Added `PlayerController.dispose()` so document-level pointer-lock, keyboard, and mouse listeners are removed when the engine runtime is torn down.
- Added `VoxelWorld.dispose()` so active chunk meshes and the worker are released from synchronous teardown paths.
- Added `TargetBlockHighlighter.dispose()` and disposed the temporary box geometry used to build its edge outline.

### Changed

- Main runtime event listeners now share an `AbortController`, preventing duplicate UI/input handlers during dev reloads.
- The render loop now stores and cancels its `requestAnimationFrame` id, preventing orphan frame loops when the app is reloaded in place.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/`: reloaded the app through the new teardown path, loaded `Default World`, opened the debug HUD, confirmed the world rendered with stable low object counts, and saw no fresh console warnings/errors. Firefox process sampling dropped from the earlier multi-GB GPU-process spike to roughly 4.7 GB total working set after the cleanup reload, though a full browser restart may still be needed to reclaim memory from contexts leaked before this patch.

## 0.2.15 - 2026-05-03

### Added

- Added `src/items.ts`, a reusable item registry with item ids, categories, tags, stack metadata, and primary/secondary action descriptors.
- Added item action contracts for empty hands, placeable terrain blocks, and the Physics Core.
- Added an `item:selected` engine event so future systems can react to held-item changes without coupling to block palette events.
- Added regression coverage for item registry behavior, action lookup, and number-key hotbar selection mapping.

### Changed

- Refactored the hotbar to store item stacks and resolve behavior through the item registry instead of hard-coded item-kind unions.
- Refactored mouse click handling to dispatch item actions, preserving the current behavior: Unarmed does nothing, blocks break/place, and Physics Core throws on left click.
- Updated README, TODO, and codebase index notes for the new item/action foundation.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/`: loaded `Default World`, selected `Physics Core` with the hotbar digit path, threw a core and confirmed the debug HUD physics count updated with no fresh console errors, then selected `Grass` and confirmed the HUD label changed through the item registry path.

## 0.2.14 - 2026-05-03

### Added

- Added `NovaContextJournal`, an event-backed local context snapshot that tracks loaded world, selected item, player mode/speed, quality settings, physics counts, recent damage/rubble/performance events, and chat history.
- Added `Nova Chat`, an in-game local chat pane opened with `Enter` or the pause-menu `Nova Chat` button.
- Added local context-aware Nova replies for help, world/location, performance, physics-core, rubble, and general status prompts.
- Added regression coverage for Nova context snapshots, contextual chat replies, and bounded chat logs.

### Changed

- Opening Nova Chat now suspends movement/look input without showing the pause menu, then resumes pointer lock when chat closes.
- Updated README, TODO, and codebase index notes for the local chat slice and the later real model/proxy hook.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/`: loaded `Default World`, opened Nova Chat with `Enter`, submitted `what are you seeing?`, verified the player message and context-aware Nova status reply rendered, closed chat with `Esc`, and saw no fresh console errors.

## 0.2.13 - 2026-05-03

### Changed

- Changed hotbar click behavior so `Unarmed` is intentionally inert on both mouse buttons.
- Changed selected block behavior to own terrain editing: left click breaks the targeted block and right click places the selected block.
- Changed selected `Physics Core` behavior so left click throws a core and right click is reserved for future use.
- Updated HUD, README, and codebase index controls for the corrected item-action mapping.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/`: loaded `Default World`, confirmed updated HUD control text, verified wheel selection reaches block and `Physics Core` slots, and confirmed selected `Physics Core` left click increased the active physics count from 1 to 2 with no fresh console errors during the focused check.

## 0.2.12 - 2026-05-02

### Added

- Added a scroll-selected hotbar lane containing `Unarmed`, each placeable block, and `Physics Core`.
- Added regression coverage for hotbar item order, labels, break eligibility, wheel direction, and wraparound selection.
- Added a TODO note for the future equipment/items iteration.

### Changed

- Removed `T` as the player physics-core launch control.
- Right click now uses the selected hotbar item: selected blocks place into the targeted adjacent space, while selected Physics Core throws a core.
- Left click now breaks terrain only while `Unarmed`, leaving selected blocks/cores from accidentally demolishing the target.
- Updated HUD, README, and codebase index control references for the new selection model.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/`: loaded `Default World`, confirmed the HUD starts on `Unarmed`, mouse wheel selection advances through block items, and no fresh console errors appeared.

## 0.2.11 - 2026-05-02

### Added

- Saved worlds now remember the player's last feet position plus yaw/pitch look direction, restoring that location when the world is loaded again.
- Added a bounded player-location autosave path that writes periodically during play and also saves on pause, page hide, and `Exit to Home`.
- Added regression coverage for player-location metadata persistence and deep cloning in the saved-world registry.

### Changed

- World loading now preloads and ensures chunks around the saved player location instead of always starting around the origin.
- Player teleports now reset movement/crouch/slide state from a feet-position anchor so crouched exits do not reload the camera inside terrain.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/`: reloaded the app, loaded `Default World`, paused to trigger the player-location save path, and confirmed no fresh app console errors.

## 0.2.10 - 2026-05-02

### Added

- Added a typed in-browser engine event bus for decoupled gameplay events such as world load, Nova toggles, physics core throws, block damage/destruction, rubble formation, quality/settings changes, palette selection, core cleanup, and frame spikes.
- Added Nova Pilot reactions as the first event-bus consumer: Nova now pulses and shows short rate-limited HUD messages when meaningful engine events happen.
- Added regression coverage for event-bus unsubscribe behavior and Nova reaction throttling/expiration.

### Changed

- Routed existing main-loop events through the event bus instead of baking all future companion/gameplay reactions directly into `main.ts`.
- Added a lightweight `#nova-message` HUD panel for companion chatter.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- Browser smoke at `http://localhost:5173/`: reloaded the app, loaded `Default World`, confirmed the Nova message panel shows on world load, toggled Nova off/on with `N`, triggered the Nova-thrown core reaction with `B`, and checked for fresh app console errors.

## 0.2.9 - 2026-05-02

### Added

- Added the Nova Pilot companion as a visible in-world hover pilot that starts alongside loaded worlds, orbits near the player, stays above nearby terrain, and can be toggled with `N`.
- Added `B` as a Nova-thrown physics-core launch, using the pilot's position and aim direction instead of the player's camera muzzle.
- Added regression coverage for Nova's companion positioning fallback and pilot-thrown core launch direction.

### Changed

- Shared player-thrown and Nova-thrown physics-core construction through one helper so sleep/damage tuning stays consistent.
- Updated HUD, README, and codebase index entries for the new companion controls and module ownership.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/`: reloaded the app, loaded `Default World`, confirmed the HUD rendered `| Nova`, toggled Nova off/on with `N`, spawned a Nova core with `B`, spawned a player core with `T`, cleared active cores with `X`, and checked for fresh app console errors.

## 0.2.8 - 2026-05-02

### Changed

- Reworked sprint/flight boost lines from side-mounted parallel streaks into faint center-out radial spokes that are masked toward the screen edges.
- Softened boost overlay opacity and transition timing so the FOV pop remains readable without the overlay dominating the view.
- Restored physics-core rebounds against rubble cover so cores bounce with meaningful speed instead of dying on settled debris.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/`: reloaded the app, loaded `Default World`, confirmed the HUD/debug overlay rendered, and checked for fresh app console errors.

## 0.2.7 - 2026-05-02

### Changed

- Added hidden-tab and overnight-resume frame guards so chunk streaming, physics, minimap, and rendering skip expensive work while the page is hidden or recovering from a long frame gap.
- Reset debug timing and minimap meters after visibility/focus resumes so stale overnight deltas do not poison the HUD smoothing window.
- Made `Despawn All Objects` release high-water instanced debris batches instead of only hiding fragment instances, allowing long stress tests to give those GPU buffers back.

### Added

- Added regression coverage for frame delta clamping, hidden/resume frame skipping, and lazy recreation of disposed fragment instancing batches.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/`: reloaded the app, loaded `Default World`, confirmed the debug HUD rendered with `frag inst 0 batches 0 cap 0`, and checked for fresh app console errors.

## 0.2.6 - 2026-05-02

### Changed

- Reworked settled rubble from one proxy mesh per occupied cell into bounded multi-cell patches, so neighboring piles read as connected debris fields instead of scattered floor tiles.
- Lowered rubble patch height and skipped internal patch side faces, reducing the blocky slab look while keeping rubble queryable for cover and core collision.
- Updated the debug HUD label from rubble `piles` to rubble `patches`.

### Added

- Added a regression test proving adjacent rubble cells merge into one rendered patch while still raycasting as cover.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/`: reloaded the app, loaded `Default World`, confirmed the debug HUD reports rubble `patches`, and checked for fresh app console errors.

## 0.2.5 - 2026-05-02

### Changed

- Raised the rubble-to-terrain promotion threshold from 36 to 48 pieces, making compacted `Rubble` blocks require roughly two high-quality block fractures worth of material.
- Kept the visual rubble pile cap at 36 pieces while allowing hidden pile material to continue accumulating toward terrain compaction.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`

## 0.2.4 - 2026-05-02

### Changed

- Doubled the rubble-to-terrain promotion threshold from 18 to 36 pieces, so one full 27-piece block fracture remains destructible cover instead of immediately refilling the hole it came from.
- Updated rubble docs to describe compaction as a dense-pile behavior rather than a normal one-block break result.

### Added

- Added a regression test proving one maximum-quality block fracture stays as a rubble proxy while larger accumulated piles can still compact into generated `Rubble` terrain.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/`: reloaded the app, loaded `Default World`, and checked for fresh console errors.

## 0.2.3 - 2026-05-02

### Added

- Added a generated `Rubble` terrain block that compacted rubble piles can promote into once a cell gathers enough settled pieces.
- Added rubble support checks: unsupported rubble piles fall one voxel cell at a time, and falling piles merge into piles directly below them.
- Added tests for falling/merging rubble piles and promotion from cover proxy into solid terrain.

### Changed

- Rubble settlement now runs each active frame after physics impacts, so destroying support blocks can make existing piles drop or compact.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/`: loaded a world, toggled debug HUD, confirmed the rubble stats line renders, and checked for fresh console errors.

## 0.2.2 - 2026-05-02

### Changed

- Reassigned `X` to despawn only thrown physics cores, preserving loose debris and settled rubble piles for ongoing destruction tests.
- Removed the redundant settings-menu core-despawn button; the settings menu now keeps only the drastic `Despawn All Objects` cleanup action.
- Updated HUD and README control copy so the quick hotkey and full cleanup button describe their different blast radii.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/`: confirmed HUD says `X despawn cores`, Settings only exposes `Despawn All Objects`, pressed `X`, and checked for fresh console errors.

## 0.2.1 - 2026-05-02

### Changed

- Tuned block-fragment launch speeds downward so destroyed blocks break into nearby debris instead of spraying pieces far from the fracture site.
- Split fragment block-collision response from thrown-core collision response: fragments now lose horizontal speed on ground contact, bounce less, and settle into rubble piles faster.
- Added a settings-menu `Despawn Physics Cores` button for clearing thrown cores without deleting loose debris or rubble piles.
- Added a regression test that keeps grounded fragments from skating away before they become rubble cover.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`

## 0.2.0 - 2026-05-02

### Added

- Added persistent rubble cover proxies: settled debris fragments now merge into cheap gameplay piles instead of remaining as long-lived individual physics shards.
- Added destructible rubble behavior: moving physics cores collide with rubble piles, bounce away, and chip pile health on meaningful impacts.
- Added rubble raycast support so future shooter line-of-sight, bullet, and cover checks can query piles without touching every visual shard.
- Added rubble statistics to the debug HUD for pile count, piece count, and maximum cover height.

### Changed

- Absorbed sleeping debris into rubble piles before object-object broadphase work, reducing per-frame physics pressure while preserving tactical destruction hooks.
- Bumped the project version to `0.2.0` and started release notes for engine-level milestones.

### Validation

- `npm.cmd run typecheck`
- `npm.cmd run test`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke at `http://localhost:5173/`: loaded a world, toggled debug HUD, confirmed the rubble stats line was present, and checked for fresh console errors.

## 0.1.0 - 2026-05-02

### Added

- Initial strict TypeScript voxel sandbox engine baseline with chunk streaming, saved worlds, quality presets, player movement, destructible blocks, physics cores, instanced debris rendering, and engine robustness tests.
