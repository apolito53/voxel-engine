# Working Memory

v0.32.0 adds [fullscreen](docs/controls.md#touch-controls) to touch play,
Home and Pause. The browser owns fullscreen state. The manifest requests
fullscreen for Home Screen launches. No save migration.

All 36 focused cases passed. Full validation passed on retry with 469 engine
cases, seven selector checks and the production build. The first pass hit
the [known fast-fall failure](TODO.md#development-follow-up-ci-rigid-debris-validation).
The isolated case passed without physics changes.

Chromium [touch checks](docs/testing.md#touch-play) covered the three
buttons, entering Sunwashed Song, rotation, two-finger use, browser exit,
returning home, blocked requests and the fallback hint. Desktop kept its
normal controls. Physical phones, mobile Safari and installation from
the Home Screen remain unverified.

For [Firefox terrain impacts](docs/performance-hitch-logging.md#terrain-impact-hitches),
v0.29.1 cleared measured 45 ms frames in two matched 65-impact runs.
Each retained a long browser interval. Immediate entry can still stall at
first view or first glare. Recheck both timers on a fresh player pass
before further tuning. Evidence is under `logs/visual-runs/2026-12-12-impact/`.

The earlier [hosted Nova drone visit](docs/nova-companion.md#verification)
still needs connector reauthentication to verify a full join. Local diagnostic
delivery and sealed-room lighting follow-ups remain in [TODO](TODO.md).
