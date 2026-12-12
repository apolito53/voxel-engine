# Working Memory

v0.30.0 adds [touch play](docs/controls.md#touch-controls). Two sticks,
swipe look, held actions and a scrollable hotbar share the existing player,
tool and inventory paths. Look sensitivity lives under Tools & HUD.
No world migration. [Lantern Reach](docs/terrain-art.md#art-direction)
remains the art direction.

119 focused and 461 full engine cases passed, plus seven selector tests.
The production build has the existing chunk-size warning. Isolated Chrome
touch checks covered 42 viewport layouts, simultaneous fingers, terrain
edits, item repeats, chat, NPCs, settings and a frozen tab returning to play.
Desktop keyboard and hybrid switching passed. Physical phone feel, mobile
Safari and native pointer lock remain unverified. See the
[touch play checks](docs/testing.md#touch-play). Local captures and scripts
are under `logs/visual-runs/2026-12-12-touch/`.

For [Firefox terrain impacts](docs/performance-hitch-logging.md#terrain-impact-hitches),
v0.29.1 cleared measured 45 ms frames in two matched 65-impact runs.
Each retained a long browser interval. Immediate entry can still stall at
first view or first glare. Recheck both timers on a fresh player pass
before further tuning. Evidence is under `logs/visual-runs/2026-12-12-impact/`.

The earlier [hosted Nova drone visit](docs/nova-companion.md#verification)
still needs connector reauthentication to verify a full join. Local diagnostic
delivery and sealed-room lighting follow-ups remain in [TODO](TODO.md).
