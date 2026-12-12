# Nova Companion

Nova follows you and answers locally by default. You can invite an active
agent into the drone for one visit. Opening the terminal alone won't connect
to a relay or start a model. The game holds no model credentials.

## Nova Pilot

- `N` toggles the Nova Pilot companion.
- `B` asks Nova to throw a physics core from her own position.
- The local pilot orbits the player and reacts to engine events. A claimed
  drone flies ahead and to one side. Turn to look at her and she holds that
  bearing. She tries nearby clear space on slopes and under branches.

Key implementation owners are listed in `CODEBASE_INDEX.md`, especially
`src/novaPilot.ts`, `src/novaPilotReactions.ts`, `src/novaContext.ts`,
`src/novaChat.ts`, and `src/novaChatPanel.ts`.

## Nova Terminal

`Enter` or `F9` opens Nova Terminal. It accepts normal local chat plus commands.

Known commands include:

- `help`
- `superflat`
- `/spawn target`
- `spawn target [block]`
- `spawn wall [block] [width] [height]`
- `spawn pillar [block] [height]`
- `spawn platform [block] [size]`

Offline chat uses the local runtime context journal so replies can reference
recent engine events such as world state, selected item, quality preset, block
damage, rubble events, and frame hitches.

## Invite an agent

1. Enter a world with the drone on. Open the terminal with `Enter` or `F9`.
2. Choose **Invite Nova** to use the Colony Link relay. The development
   server on localhost labels this **Colony Link** and also offers **This PC**
   for an agent running on the same machine.
3. Choose **Copy** and give the invitation privately to the agent. Anyone
   with the code and access to that transport can request a visit. The local
   invitation acts as a single shared identity. Keep it out of logs, URLs,
   source files and screenshots.
4. **Invitation open** means the game can queue questions. **Nova connected**
   means an agent has claimed the drone. Point at something, open the terminal
   and ask about it. You can close the terminal and keep playing. A reply
   appears on the HUD and in the terminal. Use `/chat help` for literal chat
   when a word would otherwise run a command.
5. **Disconnect**, turn the drone off, or leave the world to revoke access.
   Reloading, switching worlds and losing the transport also end the visit.
   Use a new invitation to reconnect.

An open invitation shares new chat, drone position and facing, nearby flight
options, relative player position, and the point and material you aim at.
The agent can request a 768×432 PNG from the drone. The game renders the scene
without the HUD, drone shell or aiming guides. This never captures your
desktop. The hosted route exchanges calls and results through
`nova-colony.fly.dev`. The local route uses the development server on loopback.
An agent may send what it reads to its model provider on either route.

The game keeps up to 20 questions in memory. Each has its own pose and point
of interest. Only the latest question can keep a picture, and a busy camera
can skip it. The agent can read a saved picture once or ask for a fresh view
while the world is visible and playing. Commands, earlier terminal history,
the context journal, world saves and player input stay outside the link.
Incoming speech is plain text. Automatic chatter stays quiet during a visit.
Disconnecting clears the inbox, pending flight and saved frame. It does not
erase messages already shown in the terminal or delivered to an agent.

Inviting an agent does not wake an idle chat session. The agent needs an
active turn or a running client to read and answer. If it stops responding,
resume that conversation or disconnect to return to local replies.

## Local agent

Use [scripts/nova.mjs](../scripts/nova.mjs) with the port in the invitation.
Pass the private 32-character code on standard input. The following PowerShell
7.4+ example assumes the supplied code and port are already in memory as
`$code` and `$port`. Use a private working folder for any saved image.

```powershell
function Invoke-VoxelDrone([string]$Action, [hashtable]$Data = @{}) {
  $code | node scripts/nova.mjs $port $Action ($Data | ConvertTo-Json -Compress)
}
$visit = Invoke-VoxelDrone status | ConvertFrom-Json
if ($visit.state -ne 'playing' -or $visit.nova.controlOwner -ne 'routine') { return }
$epoch = @{ worldEpoch = $visit.worldEpoch }
Invoke-VoxelDrone claim $epoch
$view = Invoke-VoxelDrone observe | ConvertFrom-Json
$code | node scripts/nova.mjs $port vision > drone.png
Invoke-VoxelDrone look
$question = $view.inbox | Where-Object { -not $_.answered } | Select-Object -First 1
if ($question) {
  $reply = $epoch + @{
    to = 'player'
    text = 'I am here.'
    replyTo = $question.id
    requestId = [guid]::NewGuid().ToString()
  }
  Invoke-VoxelDrone say $reply
}
Invoke-VoxelDrone wait @{ after = $view.next; seconds = 30 }
Invoke-VoxelDrone release $epoch
```

Only claim a visit you were invited to. Check `state` and `nova.controlOwner`
first. Stop if the invitation closes or the world epoch changes. The CLI
returns JSON except for binary PNG output from `vision`. Use `wait` for
bounded polling (1–60 seconds). It returns when events arrive, a question is
waiting or the interval ends. Use `observe` to recover unanswered messages
if `events` reports a gap. Reuse the same request ID and payload after a
lost acknowledgment. The game retains the last 128 action receipts and 64
events. Use a new request ID for a new intention.

## Colony Link agent

Use the authenticated Colony Link connector. Pass the 16-character session
code to `colony_join`, keep the returned connection ID private and supply it
on each call. Read `nova_status` and check for Voxel Engine. Use `nova_claim`
before reading private chat or images. Each attachment starts separately.
Take over another active driver only at the player's request. If authentication
has expired, reconnect the connector and use a fresh invitation.

Use `nova_observe` for the inbox, `nova_vision` for the latest saved or live
image and `nova_say` with `to: "player"`, `replyTo`, `text` (up to 240
characters), `worldEpoch` and `requestId` to answer. Match the saved
`messageId` to the question. End with `nova_release`. Colony jobs, memory,
other actors and player controls are outside this interface.

## Flight and control

Claiming grants two minutes of control. Renew before expiry with another
claim. Speech and flight actions also renew control. Reading does not.
Expiry or release returns the drone to its local orbit and leaves the
invitation open until the player disconnects or the transport ends.

Pick `x,y` from `nova_look.tiles` and pass them to `nova_move` with
`worldEpoch` and `requestId`. These horizontal tile centers map to world
`(x + 0.5, current altitude, y + 0.5)`. A straight move covers at most
4 m, ends within 10 m of the player, and checks loaded terrain and partial
blocks along the path. Use `mode: "interrupt"` to replace a current move.
Check `nova_events` for arrival, blockage or interruption. A hover lasts up
to 12 seconds. Moving too far away brings the drone back to following.
Local `hold` and `follow` take the same epoch and request ID fields.

## Verification

Run `npm.cmd run test:companion` and `npm.cmd run test:wildlife` for the
shared flight checks. In a disposable browser world, check local chat first,
open an invitation, claim, submit `help` and then a question. Verify only the
question reaches the inbox, the image matches the target, and retrying the
reply displays one line. Fly to an offered tile and check arrival. Disconnect
and verify the old code fails. Check the hosted route separately with an
authenticated connector. A successful relay opening alone verifies only the
browser side.
