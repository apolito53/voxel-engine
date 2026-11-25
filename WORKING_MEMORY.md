# Working Memory

Current handoff: 2026-11-25, v0.26.0. The base browser sandbox streams
*Between Arrivals* during world visits. [WorldMusic](src/worldMusic.ts)
owns the opening wait, end-of-track interval, and media-element lifetime.
[GameAudio](src/audioEngine.ts) connects it to the master mix, handles browser
unlock, and follows world and page lifecycle. Music Volume defaults to 35%.
Playback and its timing state are local to a visit. See the
[Audio controls](docs/controls.md) and [test groups](docs/testing.md).

Local validation passed all 427 engine cases, selector regressions,
TypeScript, source hygiene, documentation links, production build, and
whitespace checks. A Chromium playthrough measured audio from the music bus,
checked independent volume and mute, resumed at the same position, and
observed the native track end schedule one replay. The smoke shortened the
repeat wait. Exit released the stream and the slider survived a reload.

The previous terrain and wildlife handoff is recorded in the
[v0.25.3 changelog](CHANGELOG.md).
The intermittent fast-falling debris CI case, local 5174 diagnostic delivery,
and sealed-room lighting follow-up remain tracked in [TODO](TODO.md).
