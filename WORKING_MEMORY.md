# Working Memory

v0.28.0 adds [Lantern Reach](docs/controls.md#world-flow) and three
[canopy trees](docs/terrain-art.md#canopy-trees). The home banner makes a new
sunset save. Use the saved-world list to return. New Varied Terrain and
Floating Islands worlds grow all three species. Existing worlds keep their
generator and accept [manual planting](docs/controls.md#nova-terminal).
The [editable originals](assets/terrain/canopy/README.md) live beside the
Sunwashed art.

Local checks passed 446 engine cases, seven selector tests, TypeScript,
source hygiene, documentation links and the production build. The intermittent
[partial-rubble case](TODO.md#development-follow-up-ci-rigid-debris-validation)
passed in isolation and on the full retry. The Vite size warning remains.

Isolated Chrome checks covered the banner, all three paths in both directions,
planting, cuts, reload, lighting and Potato. The production bundle loaded the
worker, new atlas and F3 counters. No native mouse or pointer lock was exercised.
Initial shader hitches remain visible on a cold start. Local captures and the
short film are in `logs/visual-runs/2026-12-11-lantern-reach/`.

The earlier [hosted Nova drone visit](docs/nova-companion.md#verification)
still needs connector reauthentication to verify a full join. Local diagnostic
delivery and sealed-room lighting follow-ups remain in [TODO](TODO.md).
