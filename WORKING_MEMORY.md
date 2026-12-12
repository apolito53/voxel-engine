# Working Memory

The 2026-12-12 v0.27.0 release adds opt-in [Nova drone visits](docs/nova-companion.md).
Local development offers **This PC** through Vite and [the CLI](scripts/nova.mjs).
**Invite Nova** uses Colony Link on hosted builds. Chat and reactions remain
local by default. Invitations end on disconnect, drone shutdown or world exit.
The agent must be active to see new questions. No background model is started.

Local validation passed 434 engine cases, seven selector tests, TypeScript,
source hygiene, documentation links and the production build. Live loopback
play verified player questions, drone images, movement and replies. A separate
browser check covered clearance, arrival, retry and revocation. A local Colony
relay accepted the Voxel host and verified handoff between clients. The
deployed relay opened an invitation, but a complete hosted join still needs
connector reauthentication and a fresh test. See [verification](docs/nova-companion.md#verification).

Earlier music, terrain and wildlife releases are in the [changelog](CHANGELOG.md).
The intermittent fast-falling debris CI case, local 5174 diagnostic delivery,
and sealed-room lighting follow-up remain tracked in [TODO](TODO.md).
