# Working Memory

v0.29.0 adopts [Lantern Reach](docs/terrain-art.md#art-direction) as the
official art direction. [Sunwashed Song](docs/controls.md#world-flow) is
the starter in fresh libraries. Its home painting opens the newest matching
canopy save or creates one. Lantern Reach still creates a new sunset world.
[Meadow details](docs/terrain-art.md#meadow-cover) also appear in older
worlds without a generator change. Superflat Lab stays clear.

Local checks passed 231 focused and 450 full engine cases, seven selector
tests, TypeScript, source hygiene, docs and production build. The original
24 wind sprites match the previous pixels. The Workshop originals are
[here](assets/terrain/canopy/README.md). Isolated Chrome covered both home
shortcuts, legacy saves, a reload, Normal and Potato, movement across chunk
edges, roofs, carving, restoration, hedges and the built game. Native mouse
and pointer lock were outside this pass. Captures and the short film are in
`logs/visual-runs/2026-12-12-reach-style/`.

The known Vite size warning and some cold-start pauses remain. The
[intermittent debris tests](TODO.md#development-follow-up-ci-rigid-debris-validation)
passed in both local full runs.

The earlier [hosted Nova drone visit](docs/nova-companion.md#verification)
still needs connector reauthentication to verify a full join. Local diagnostic
delivery and sealed-room lighting follow-ups remain in [TODO](TODO.md).
