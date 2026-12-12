# Working Memory

v0.29.1 addresses [Firefox terrain-impact stalls](docs/performance-hitch-logging.md#terrain-impact-hitches).
The renderer prepares shaders in batches at home, reuses effect materials,
keeps the point-light loop compact and animates dust in one GPU batch.
Rapier, terrain damage and saved worlds retain their prior behavior.
[Lantern Reach](docs/terrain-art.md#art-direction) remains the art direction.

Two matched Firefox Super Ultra wall runs each recorded zero measured
45 ms frames during 65 impacts, down from 56 and 53 on v0.29.0. Each
retained one long browser interval. Immediate entry can still stall on
first view or first glare. Local data and screenshots are under
`logs/visual-runs/2026-12-12-impact/`. Recheck both the engine timer and
browser intervals on a new player pass before further tuning.

393 focused checks passed. The first full gate hit the known
[fast-fall Rapier failure](TODO.md#development-follow-up-ci-rigid-debris-validation).
The isolated case and unchanged 455-test retry passed. Production build
passed with the existing size warning. Chrome ran the built game's seam
and debris scenarios. No native mouse or pointer-lock check.

The earlier [hosted Nova drone visit](docs/nova-companion.md#verification)
still needs connector reauthentication to verify a full join. Local diagnostic
delivery and sealed-room lighting follow-ups remain in [TODO](TODO.md).
