# Voxel Sandbox Engine Docs

This folder keeps the living design notes out of the project front door.

- [testing.md](testing.md): system-to-command map, native groups/title selectors,
  discovery/coverage checks, and full/browser verification boundaries.
- [architecture.md](architecture.md): runtime ownership, subsystem contracts,
  worker/main-thread boundaries, extraction seams, and parked architecture
  decisions that are too detailed for the root codebase index.
- [controls.md](controls.md): movement, item/block lanes, builder tools,
  settings, debug keys, and quality presets.
- [Terrain art](terrain-art.md#art-direction) covers the Lantern Reach art
  direction, Sunwashed materials, canopy trees, meadow cover,
  [editable foliage](../assets/terrain/canopy/README.md), connected patterns,
  atlas export, palette ownership and textured previews.
- [destruction.md](destruction.md): partial-block damage, cores, debris VFX, and
  parked rubble mechanics.
- [nova-companion.md](nova-companion.md): Nova Pilot, Nova Terminal, local
  reactions, agent invitations, drone view and flight.
- [friendly-npcs.md](friendly-npcs.md): friendly wanderers, bounded local
  navigation, greetings, world lifecycle, and verification hooks.
- [wildlife.md](wildlife.md): ambient bird flocks, flight, terrain queries,
  rendering, lifecycle, and the initial wildlife scope.
- [performance-hitch-logging.md](performance-hitch-logging.md): render horizon
  counters, worker-pool telemetry, local/remote hitch logging, persistent
  combat damage logs, debug HUD metrics, server markers, and visual recordings.
- [automation.md](automation.md): F8 avatar, Codex pilot bridge, visual scenarios,
  and Chrome/playtest automation.
- [future-webgpu-overhaul.md](future-webgpu-overhaul.md): parked notes for a
  future WebGPU renderer/debris overhaul, including lessons from the shelved
  WebGL2 GPU experiment branch.
