# Common Reach

You are the survey systems officer aboard **Meridian**. Kepler Station sees one maintenance probe in two places. A civilian ship needs a safe way through. What would establish whether the probe actually moved?

This is the first playable investigation from [the design document](Common_Reach_Design_Document.md#111-the-first-playable-slice). Three authored cases share the same instruments and opening symptom. The cases cycle after the third watch. Your reports stay in the library.

## Play a watch

1. Choose **View briefing** to read Kepler’s message and hear from the crew. For a quieter start, visit **Terminal → Lounge**.
2. In **Science**, take a passive optical track and compare it with Kepler’s active reading. **Evidence** lets you overlay traces and keep notes. Mark a working theory under **Hypotheses**.
3. Use **Engineering** to change the reference or cool the receiver. **Operations** can move the ship, obtain logs, deploy the scout or negotiate a later slot. Check the cost before ordering an operation.
4. In **Command**, choose and send your recommendation. A safe escort, referral or withdrawal can end the watch with questions still open. Review your debrief, talk with Tomas or start the next watch.

The ship clock advances by the displayed cost of each operation. Reading, walking and leaving the game cost no time. **Terminal → Manual** explains what the instruments can establish. **Watch log** records what changed.

| Control | Action |
| --- | --- |
| WASD or touch pad | Walk around the current deck |
| Drag or arrow keys | Look around |
| E or a label | Use nearby equipment, talk to Meridian or operate the lift |
| M or Decks | Open the deck directory. Choose a room or press 1–4 while the directory is open |
| F or the sliders beside a label | Assign an application to a workstation |
| B or Captain’s room | Face the automatic doors between the bridge and the captain’s room. Walk forward to cross |
| L or the lift icon | Turn toward the lift. Walk up to open the doors and step inside |
| C or the glowing rings | Talk to Meridian |
| R | Return to the starting view on the current deck |
| Dock or 1–6 | Bridge, Science, Engineering, Terminal, Command, Tactical |
| Esc | Close a panel, return from a station to your room, or pause |
| Pause button | Save, resume or turn off first-person mode |

Each of the four desks can open **Science**, **Engineering**, **Command**, **Tactical**, **Operations**, **Terminal**, **Orbital survey** or the **Ship computer**. The screens update in place. This browser remembers the layout across watches. In Tactical, track the probe, change bearing, deploy the scout or ask for more time. Review the departure decision in Command.

**Meridian** answers typed questions about the current watch using local, authored responses and the same readings you can see. Try “What did the latest scan show?” or “How much time do we have?” The rings light up as Meridian replies. Use the speaker to hear replies where supported. Voice input is optional and asks before starting the microphone for one question. Your browser may send audio to its speech service. Closing the computer clears the conversation.

## Explore Meridian

To ride the lift, face aft with **L**, walk in and use **E** or **Choose deck**. Select a destination. When the doors open, walk forward or choose **Step out**. The lift connects four decks. Use **Decks** anywhere to go directly to a room or use its facilities.

| Deck | Room | Things to do |
| --- | --- | --- |
| 01 | Bridge | Configure the four desks, talk to Meridian or open Tactical and Operations from the flight plot and systems board. |
| 01A | Captain’s room | Walk through the starboard doors. Open Command at the desk or review reports in the library. |
| 02 | Engineering workroom | Check the receiver’s latest trace, heat, power and clock source. Isolate the receiver, launch a scout or read the field manual. |
| 03 | Your quarters | Change the bedside lighting, read messages at the desk and open your records at the bookshelf. |
| 04 | Observation lounge | Choose a serving for two at the fabricator, join the crew at the table or look through the telescope. |

The browser remembers the last deck, cabin lighting and table setting. Reloading starts you at a clear viewpoint in that room. Walking, riding the lift and choosing food take no watch time. Breakfast with Imani takes the five minutes shown on the action.

Walking is optional. The entire investigation works through the dock in portrait or landscape, including when WebGL 2 is unavailable. The separate [orbital survey](survey.html) requires WebGL 2 and is available through the lounge telescope, Terminal, Pause or the aft right console in the default layout. Drag to orbit, scroll or pinch to zoom and use the chevrons to switch worlds.

## Saves and offline play

Each accepted command saves automatically on this browser and origin. A manual save updates the timestamp shown in Pause. Use **Save note** before closing the game with the notebook open. Changing stations also saves the draft. The app keeps the previous valid checkpoint and rejects stale writes from a second tab. Reload a stale tab to resume the latest record.

If browser storage is unavailable, the game warns that the watch is temporary. Clearing site data removes the campaign. Saves are local. Cloud handoff and file export are outside this slice.

For offline play, load the **production build** over HTTPS or localhost and wait for **Offline ready** in Pause. The service worker caches both entries, the simulation worker, fonts and artwork. Close all game and survey tabs to let a waiting update activate. Development mode does not install a service worker.

## Development

Use Node.js 24 and npm. Run `npm ci`, then `npm run dev` and open the local URL printed by Vite.

### Where to make changes

| Location | Responsibility |
| --- | --- |
| [src/game](src/game) | Pure TypeScript rules, encounter content, evidence, clock, commands and player projections |
| [src/session](src/session) | Authoritative worker, serialized requests, versioned IndexedDB checkpoints and offline lifecycle |
| [src/ui](src/ui) | React stations, navigation, chart, notebook, controls and browser lifecycle |
| [src/bridge](src/bridge) | Three.js room builders, shared camera, lift, collision and projected interactions |
| [src/planets.ts](src/planets.ts) | Shared shaders and planet models used by the bridge and the standalone survey |
| [tests](tests) | Headless domain tests, persistence, browser playthroughs, survey and offline checks |

Keep the domain independent of browser, UI and renderer code. Both navigation paths open the same stations. Station components read a `View` and send a `Command` through the session. Only the simulation worker reads or changes the campaign. The renderer receives a small set of public readouts. Camera pose and conversation history are transient. Workstation assignments and room preferences stay separate from campaign saves.

### Room architecture

[room.ts](src/bridge/room.ts) defines deck identity, dimensions, entry points and the room builder contract. Each new interior supplies its own geometry, furniture footprints and interaction points. [deck.ts](src/bridge/deck.ts) adds the common lift and chooses a builder. [index.ts](src/bridge/index.ts) shares one renderer, sky and camera, releases the previous room when the lift doors close and populates the new room with the current instrument readings. [useTravel.ts](src/ui/useTravel.ts) routes room interactions to the same station controls used by the dock. The directory also exposes room activities in terminal mode.

[finishes.ts](src/bridge/finishes.ts) supplies the common palette, carpet and ceiling fixtures. The captain’s room is built in local coordinates and attached to the bridge in [deck.ts](src/bridge/deck.ts). Its furniture and interactions rotate with the room. The lift and the captain’s room use the same [sliding doors](src/bridge/doors.ts). Walking uses each door’s current opening to check clearance.

Start with [the simulation guide](docs/simulation.md) for the fictional instrument equations, how to add a case and what needs save compatibility work. It contains case spoilers.

## Production checks

Run `npm run verify` to build and test the working tree in one step. Leave `SITE_URL` unset to check the local production build.

Run `npm run build` for strict type checking and a static build in `dist/`. Use `npm run preview` to serve it locally.

Install Chromium once with `npx playwright install --with-deps chromium`, then run `npm test`. Playwright starts the production preview automatically. Set `CHROMIUM_PATH` to use an existing Chromium executable or `SITE_URL` to test a deployed site with a trailing slash.

## Deployment

[AGENTS.md](AGENTS.md) tells Codex to verify, commit and push its completed changes automatically. To keep a particular task local, say “do not commit or push” in that request. Manual edits outside a Codex task follow the usual Git workflow.

In Settings → Pages, select GitHub Actions as the source. The Pages workflow builds and tests pull requests and pushes to main. Successful main builds deploy only `dist/`. To redeploy, run the workflow manually on main.
