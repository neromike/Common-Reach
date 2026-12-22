# Common Reach simulation

The first playable investigation is **A Place Already Occupied** from [Appendix A](../Common_Reach_Design_Document.md#appendix-a-worked-encounter-specification). The following notes include spoilers for all three watches.

## Ownership and flow

The dedicated worker in [src/session](../src/session) owns one committed campaign. Both bridge interactions and direct station navigation use the same interface.

1. The worker loads a validated checkpoint or calls `createCampaign()`.
2. `project(state)` supplies the officer's observable view. Station controls use option IDs, costs and availability from this view.
3. A UI action sends a `Command`. The worker serializes requests. `applyCommand(state, command)` checks availability against the current state again, then returns a new campaign. Rejection leaves the input unchanged.
4. The worker validates and commits the new state and acknowledges the request with the projected view. An unavailable storage backend runs in temporary mode.

The domain in [src/game](../src/game) has no browser, renderer, storage, wall clock or random dependencies. Treat snapshots and projections as immutable. Unchanged data can share references inside the worker. The browser copies projections when they cross the worker boundary.

| File | Responsibility |
| --- | --- |
| [types.ts](../src/game/types.ts) | Serializable commands, campaign state, evidence, reports and view contracts |
| [campaign.ts](../src/game/campaign.ts) | Command validation, time advancement, resource changes, watch transitions and projection |
| [instruments.ts](../src/game/instruments.ts) | Available scan configurations, power, heat, range model and sampled traces |
| [knowledge.ts](../src/game/knowledge.ts) | Predictions tested against recorded measurements, independent of the player's current hypothesis |
| [encounter.ts](../src/game/encounter.ts) | Reviewed scenarios, constraints, crew guidance, decisions and aftermath |
| [validation.ts](../src/game/validation.ts) | Save shape and consistency checks, including trace validation |

## Time and commitments

Each watch starts at 08:00. A command advances one complete operation in integer simulated minutes. Reading, walking, pausing, annotating and closing the tab cost no campaign time. There is no pending work between commands. A departure window can close during a test. The event log records the time it closed, and Sable waits an orbit. Only a recommendation resolves the watch.

The first watch introduces field coupling. A week later a replacement probe shows a timing fault while the independent bus is reserved until 08:08. A month later traffic saturates a receiver and the pilot cannot extend the departure window. The authored order repeats after three watches. Each watch commits its cause at creation. Next watch archives the report, evidence and saved note, then starts a new investigation with rested equipment.

## Fictional instrument model

The probe and relay are stationary. A trace measures the difference between a reported position and its chart position in metres. Each trace spans eight phase bins with a pulse in bin three, two periods of halving, then a return to baseline. Passive optics bypass the active field and register zero displacement in every authored case.

| Active range error | Original bearing | 30° off axis | Effect of isolation |
| --- | --- | --- | --- |
| Field coupling | Probe 12 m, relay 6 m | Probe 6 m, relay 12 m | Halve each shift |
| Shared clock fault | Both 12 m | Both 12 m | Clear the shift |
| Traffic saturation | Both 12 m | Both 0 m | Retain the shift |

Two minutes of active integration give ±1 m uncertainty. Six minutes give ±0.25 m. Optics halve those values. Starting above 60% heat doubles the ship's uncertainty. The instrument rounds each sample to this resolution. Repeating an identical exposure under the same conditions yields the same reading.

The 36 MJ receiver buffer sheds 6 kW. Half of active power enters the buffer as heat. Shared ranging draws 84 kW and adds six percentage points per minute. Isolated ranging draws 96 kW and adds seven. Optical tracking draws 28 kW on a separate path and permits normal cooling of one point per minute. The safety interlock rejects scans above capacity. A five-minute flush removes up to 40 points.

The analyst compares each observed peak with every hypothesis within the measurement's uncertainty. A supported explanation needs a passive probe track and a single remaining model. Publication also requires a precise active test on the relay, off axis or using isolation. A structured response needs field coupling, a relay reading and matched active readings from two bearings. A passive escort, referral or withdrawal preserves alternatives for a crew that stops early.

## Extending the investigation

1. Add reviewed cases in `encounter.ts`. Preserve old watch identities. Changing the order or count changes the mapping from watch number to case, including archived records. Version such changes and provide a migration before loading older campaigns.
2. For a new cause, extend `Cause`, the range model, testable predictions, findings and relevant advice. Keep explanations behind observed evidence. For a new instrument, update its plan, runtime costs, measurement provenance, station controls and manual together.
3. Update `validation.ts` for new saved fields or invariants. Coordinate changes to schema, simulation or content versions with [storage.ts](../src/session/storage.ts). Add compatibility fixtures and verify that unsupported versions are preserved.
4. Add headless cases in [tests/game.spec.ts](../tests/game.spec.ts). Include a shared symptom, a distinguishing experiment, a safe exit with constrained equipment, invalid commands and a checkpoint round trip. Verify that identical evidence produces identical advice even if the hidden cause differs.
5. Run `npm run build` followed by `npm test`. To iterate only on the domain after a build, run `npm test -- tests/game.spec.ts`.
