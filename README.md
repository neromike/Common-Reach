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
| WASD or touch pad | Walk on the bridge |
| Drag or arrow keys | Look around |
| E or a console label | Open a nearby station |
| R | Return to the starting viewpoint |
| Dock or 1–5 | Bridge, Science, Engineering, Terminal, Command |
| Esc | Leave a station or pause |
| Pause button | Save, resume or turn off the 3D bridge |

Walking is optional. The entire investigation works through the dock in portrait or landscape, including when WebGL 2 is unavailable. The separate [orbital survey](survey.html) requires WebGL 2 and is available through the aft console, Terminal or Pause. Drag to orbit, scroll or pinch to zoom and use the chevrons to switch worlds.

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
| [src/bridge](src/bridge) | Three.js geometry, camera, input, collision and projected markers |
| [src/planets.ts](src/planets.ts) | Shared shaders and planet models used by the bridge and the standalone survey |
| [tests](tests) | Headless domain tests, persistence, browser playthroughs, survey and offline checks |

Keep the domain independent of browser, UI and renderer code. Both navigation paths open the same stations. Station components read a `View` and send a `Command` through the session. Only the simulation worker reads or changes the campaign. The renderer receives a small set of public readouts. The camera and UI selections are transient.

Start with [the simulation guide](docs/simulation.md) for the fictional instrument equations, how to add a case and what needs save compatibility work. It contains case spoilers.

## Production checks

Run `npm run verify` to build and test the working tree in one step. Leave `SITE_URL` unset to check the local production build.

Run `npm run build` for strict type checking and a static build in `dist/`. Use `npm run preview` to serve it locally.

Install Chromium once with `npx playwright install --with-deps chromium`, then run `npm test`. Playwright starts the production preview automatically. Set `CHROMIUM_PATH` to use an existing Chromium executable or `SITE_URL` to test a deployed site with a trailing slash.

## Deployment

[AGENTS.md](AGENTS.md) tells Codex to verify, commit and push its completed changes automatically. To keep a particular task local, say “do not commit or push” in that request. Manual edits outside a Codex task follow the usual Git workflow.

In Settings → Pages, select GitHub Actions as the source. The Pages workflow builds and tests pull requests and pushes to main. Successful main builds deploy only `dist/`. To redeploy, run the workflow manually on main.
