# Crystallized Memory

Selective decisions and lessons worth preserving across tasks. The complete
runtime contracts live in [docs/architecture.md](docs/architecture.md), with
owners and risk pointers in [CODEBASE_INDEX.md](CODEBASE_INDEX.md).

- The engine is a browser-first proving ground. Make systems portable through
  small data/query boundaries and focused owners; split packages when a real
  second consumer earns the cost. See the architecture's
  [design posture](docs/architecture.md#design-posture) and
  [bolt-on direction](docs/architecture.md#bolt-on-direction).
- [Nova invitations](docs/nova-companion.md#invite-an-agent) grant a visit
  to the drone alone. Keep the terminal command parser, player controls and
  saves outside the agent interface. Scope claims, inbox and camera frames to
  one invitation so late calls cannot carry over to a new world.
- Friendly NPCs begin as a bounded, transient per-visit population. Navigation
  reads loaded terrain and surviving partial collision boxes through a small
  query boundary; missing chunks are impassable. Keep simulation, presentation,
  and world lifecycle separate. See [friendly NPCs](docs/friendly-npcs.md).
- Friendly Wanderers is an opt-in Debug experiment, default off since
  `v0.23.0`; its eventual role is undecided. Birds are the first default ambient
  wildlife. Keep their loaded-only flight state and instanced presentation
  independent of the human conversation system. See [wildlife](docs/wildlife.md).
- High bird formations use one-way world-space sky passes with invisible
  ingress/exit and staggered intervals. Short habitat routes still looked like
  orbiting at higher speed; arrivals should be visible from a grounded camera.
  Sky passes stay above the finite world ceiling without terrain streaming.
  Solo birds retain loaded-terrain habitats and tree visits. Player movement
  should control distant residency, not steer active flight toward the player.
  Acceleration bounds must apply to actual movement after stops and recovery,
  including obstacle-avoidance candidates. See the same
  [wildlife guide](docs/wildlife.md).
- Full voxels and sparse 3x3x3 partial-block lattices own durable terrain truth.
  Loose debris is presentation, so its quality budget must not change gameplay
  material or damage accounting. Automatic debris-to-rubble conversion remains
  parked until deliberately chosen as gameplay. See
  [terrain truth](docs/architecture.md#terrain-truth-and-partial-damage) and
  [cores, debris, and rubble](docs/architecture.md#cores-debris-and-rubble).
- The `v0.18.0` inventory foundation deliberately keeps an unlimited creative
  catalog alongside a finite saved Backpack. Equipment and pickup/drop need an
  explicit gameplay decision before introducing resource consumption. Persist
  stable item IDs and preserve older world saves. See
  [inventory and persistence](docs/architecture.md#items-inventory-and-persistence).
- [World sound](docs/architecture.md#world-sound) follows loaded terrain and
  actual edits. Keep material audio independent of the visible shard budget
  so a graphics preset cannot change the perceived size of a break.
- Menu navigation is presentation state, not saved world data. Keep tab/focus
  behavior in `menuNavigation.ts`, pause/shortcut policy in `main.ts`, and
  controls bound to their existing preference/inventory owners. See
  [the pause workspace controls](docs/controls.md#world-flow).
- A second finger can release without a browser click. A first finger can
  produce a follow-up click over a menu opened by its release. Keep
  [touch input](docs/architecture.md#touch-input) tied to each pointer and
  [test with a stick held](docs/testing.md#touch-play), especially for
  pausing and switching items.
- Authored full-color terrain pixels own material hue; chunk/worker/partial
  vertices carry neutral lighting. Keep separate block tints for untextured
  debris, and export menu previews from the same editable Workshop source.
  See [terrain art](docs/terrain-art.md) for source, export, and palette ownership.
- Judge terrain art across repeated surfaces, not only isolated tiles. Anthony
  requested connected tiling and less recognizable repetition on 2026-11-08;
  he requested stronger noise after the first restrained increase as well.
  Variation should remain visible across a large surface: rough patch shapes,
  uneven mark density and clustered grain, while retaining material direction.
  The [material studies](assets/terrain/studies-2026-11-08/README.md)
  established Sunwashed with the stronger noise pass as Anthony's selected
  direction on 2026-11-08. Preserve all three complete sets, including Wildwood
  and Mineral Frontier, for future biome work. Runtime v0.24.0 preserves the
  selected grass/dirt/stone/bark pixels exactly and extends the palette to all
  faces. Shared-corner selection stays in the shader over world UVs to retain
  greedy meshing; cap and object motifs have explicit edge exceptions. See
  [the art contract](docs/terrain-art.md) for atlas orientation and exports.
- Anthony chose [Lantern Reach](docs/terrain-art.md#art-direction) as the
  game's art direction on 2026-12-12. Preserve Sunwashed as the terrain
  foundation. Judge silhouettes, clustered detail, movement and light in
  both the ordinary Sunwashed Song grove and the sunset islands.
- Keep tree generation tied to the [world save](docs/architecture.md#items-inventory-and-persistence).
  Edited chunks contain whole snapshots. Regenerating their neighbors with
  another tree shape can slice a crown at a chunk boundary. Use the saved
  generator in every worker and fallback. Derive the [moving foliage](docs/terrain-art.md#canopy-trees)
  from the live blocks so removing or carving an anchor removes its details.
- `BLOCKS.color` is linear RGB for Three.js consumers. The 2D minimap converts
  it to display sRGB before applying height shade; writing linear channels
  directly as image bytes makes the selected palette too dark.
- Leaf transparency belongs to rendering and light occlusion, not gameplay
  solidity. Keep collision, perching and saved block IDs intact; full and
  damaged leaf geometry must share light transmission and cutout rules. See
  [leaf cutouts](docs/terrain-art.md#leaf-cutouts).
- Random placement of identical hole shapes still reads as a pattern. Anthony
  identified the first leaf mask's repeated plus signs on 2026-11-15; vary gap
  outlines, scale and local density as well as placement, while keeping the
  world-space mask stable during movement. See the same leaf-cutout contract.
- Sky atmosphere, elevated clouds, and terrain visibility have independent
  distance roles. Clouds occupy fixed world elevation and use elapsed active
  play time for wind; saved clock edits only affect their lighting. Preserve
  real depth ordering when flying through/above clouds and the atmosphere
  camera-range floor on all presets without increasing terrain streaming. See
  [lighting and sky](docs/architecture.md#lighting-and-sky).
- Cloud shadows share the existing directional map. Their elevated casters
  require lifting the light along the live clock-driven solar direction and
  extending far by the same displacement. The sky disk, real light, cloud
  shading, shadow basis and guides must agree; never bake a permanent noon
  direction into terrain colors. Fit terrain near/far from finite rendered
  bounds, then check both cloud planes at every tilted frustum corner. Gate
  cloud casting by its actual horizon and camera height before low sun makes
  the projection unbounded; keep the true vector and clip cloud depth to the
  visible main-camera horizon. Preserve Lamp emission/block light. See the same
  [lighting and sky contract](docs/architecture.md#lighting-and-sky).
  Cloud-shadow debug guides share that live projection, gate and owned wind; sampled
  terrain contacts must honor partial geometry and reject paths through unloaded
  terrain rather than inventing a flat footprint or claiming pixel ownership.
- Costly terrain impacts can come from shader compilation. Keep at least
  one user of a frequently repeated effect's programs alive across short
  gaps. Compare browser frame intervals alongside engine timers when
  moving shader work, since queued links can stall a later frame. See
  [the Firefox comparisons](docs/performance-hitch-logging.md#terrain-impact-hitches).
- Partial-mesh draw caps and reduced rigid-debris solver cadence were tried
  and reverted: their visible cost outweighed the benefit. Reopen performance
  work from a named repro and fresh diagnostics; preserve the lesson before
  repeating those approaches. See
  [the optimization dead ends](docs/performance-hitch-logging.md#parked-optimization-dead-end).
- Camera sun glare preserves the established direct scene color path: custom
  sky/cloud shaders author display color, while standard materials perform
  their output transform. Keep optical composition separate unless a future
  color-pipeline change deliberately reconciles both. Sun occlusion comes from
  actual scene depth and the same main-camera world transform, including
  partial terrain and clouds; transparent presentation guides remain non-solid.
  See [lighting and sky](docs/architecture.md#lighting-and-sky).
