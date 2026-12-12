# Working Memory

v0.31.0 adds [world sound](docs/architecture.md#world-sound) to the browser
sandbox. The [effect bank and generator](assets/sfx/README.md) cover ten
material families, movement, tools, building, the drone, UI, wind and wildlife.
No migration. Music timing and controls are unchanged.

All 146 focused cases passed, followed by all 467 engine cases, seven test
selector checks and the production build. In headless Chromium, desktop and
touch emulation entered Sunwashed Song and exercised pause, mute, resume
and exit. The production preview played the bank and displayed v0.31.0.
A Superflat Lab room went quiet, opened and closed with terrain edits. A
10,000-event burst started four effects on Potato. Hiding, restoring and
disposing the context passed. Physical phone output and mobile Safari remain
unverified. See the [sound checks](docs/testing.md#sound-effects) and
[touch play](docs/testing.md#touch-play).

For [Firefox terrain impacts](docs/performance-hitch-logging.md#terrain-impact-hitches),
v0.29.1 cleared measured 45 ms frames in two matched 65-impact runs.
Each retained a long browser interval. Immediate entry can still stall at
first view or first glare. Recheck both timers on a fresh player pass
before further tuning. Evidence is under `logs/visual-runs/2026-12-12-impact/`.

The earlier [hosted Nova drone visit](docs/nova-companion.md#verification)
still needs connector reauthentication to verify a full join. Local diagnostic
delivery and sealed-room lighting follow-ups remain in [TODO](TODO.md).
