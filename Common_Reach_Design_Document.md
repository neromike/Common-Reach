# COMMON REACH
## Game Design and Software Architecture

**Version:** 0.1 | **Date:** December 22, 2026 | **Status:** Proposed implementation baseline

**Working premise:** Live and work aboard a capable human exploration ship. Understand unfamiliar phenomena through real instruments, coordinate a competent crew, and discover that an advanced civilization can still be very young.

**Platform:** A single-player, local-first web game for phones and laptops, using TypeScript, Three.js, and accessible web interfaces. Optional cloud saves transfer a campaign between devices. The game does not require a continuously running simulation server.

**Document convention:** “Must” identifies a baseline requirement. “Should” identifies a preferred design. “Later” identifies a deliberate exclusion from the first release. All names, fiction, content counts, performance budgets, and release boundaries below are proposals, not previously approved facts. Technical platform claims have references in Appendix D. Working names have not been cleared for commercial use.

---

## Contents

- [1. Product identity and design principles](#1-product-identity-and-design-principles)
- [2. The setting and the player’s place in it](#2-the-setting-and-the-players-place-in-it)
- [3. Story structure and the first expedition](#3-story-structure-and-the-first-expedition)
- [4. How the game plays](#4-how-the-game-plays)
- [5. Bridge stations and meaningful technical work](#5-bridge-stations-and-meaningful-technical-work)
- [6. Ship encounters, away missions, and consequence](#6-ship-encounters-away-missions-and-consequence)
- [7. Life aboard the ship and progression](#7-life-aboard-the-ship-and-progression)
- [8. Interface, controls, accessibility, and presentation](#8-interface-controls-accessibility-and-presentation)
- [9. Replayability and the content model](#9-replayability-and-the-content-model)
- [10. Fictional science and simulation boundaries](#10-fictional-science-and-simulation-boundaries)
- [11. Product scope and explicit exclusions](#11-product-scope-and-explicit-exclusions)
- [12. Recommended technology and runtime architecture](#12-recommended-technology-and-runtime-architecture)
- [13. Simulation ownership and module boundaries](#13-simulation-ownership-and-module-boundaries)
- [14. Time, determinism, and performance](#14-time-determinism-and-performance)
- [15. State, commands, observations, and knowledge](#15-state-commands-observations-and-knowledge)
- [16. Local saves, recovery, and application lifecycle](#16-local-saves-recovery-and-application-lifecycle)
- [17. Cross-device synchronization](#17-cross-device-synchronization)
- [18. Content production, tooling, and validation](#18-content-production-tooling-and-validation)
- [19. Development sequence and release gates](#19-development-sequence-and-release-gates)
- [20. Testing, observability, and operating the product](#20-testing-observability-and-operating-the-product)
- [21. Change management and design governance](#21-change-management-and-design-governance)
- [22. Risks, tradeoffs, and unresolved decisions](#22-risks-tradeoffs-and-unresolved-decisions)
- [Appendix A. Worked encounter specification](#appendix-a-worked-encounter-specification)
- [Appendix B. Content and save contracts](#appendix-b-content-and-save-contracts)
- [Appendix C. Requirement traceability and decision register](#appendix-c-requirement-traceability-and-decision-register)
- [Appendix D. Technical references](#appendix-d-technical-references)

---

# 1. Product identity and design principles

## 1.1 The promise

Common Reach is a starship-life and scientific problem-solving game. The player serves aboard the exploration vessel **Meridian**, operating sophisticated equipment, developing professional mastery, forming relationships, and making decisions under uncertainty. The ship is simultaneously a home, a research institution, a civic responsibility, and an instrument for encountering the unknown.

The principal reward is understanding. An unfamiliar pattern becomes a useful diagnosis. A frightening vessel becomes a negotiating partner. A discovery becomes a technique that other officers use. The player should feel increasingly competent without requiring a progression of larger weapons or arbitrarily improved statistics.

The experience alternates between inhabited quiet and consequential work. Having breakfast while the ship surveys a system is part of the game, not merely a menu before the game begins. Quiet scenes establish what the player is protecting and why the future is worth inhabiting.

## 1.2 Non-negotiable principles

**P1. Competence is the fantasy.** Routine automation works. Officers are capable. The player contributes interpretation, priorities, unusual experiments, and judgment rather than fixing constant artificial incompetence.

**P2. Instruments reveal a world; they do not manufacture a mission.** A console displays observations derived from shared simulation state. A new episode cannot replace a scientific instrument with an unrelated puzzle while retaining the same artwork.

**P3. Consistency makes wonder possible.** Familiar technology has stable limits. Extraordinary technology expands what is known without changing its abilities whenever the plot needs a surprise.

**P4. Curiosity matters, but ignorance is not misconduct.** Uncertainty, incomplete contact, cautious retreat, and referral to specialists are valid outcomes. The game must not require reckless experimentation to advance.

**P5. The future is desirable, not frictionless.** Human institutions mostly function. Ethical disagreement and scarce attention create drama without requiring universal corruption or compulsory deprivation.

**P6. The player owns their time.** Pause, reliable checkpoints, time advancement, and readable reports are core features. No real-world attendance requirements, energy meters, daily streaks, or punishment for closing the application.

**P7. One campaign, several ways to inhabit it.** Phone, laptop, station view, and walkable spaces share one simulation and one save format. A phone is a complete way to play, not merely a companion screen.

## 1.3 The intended audience and experience

Design for players who enjoy interpreting systems, inhabiting coherent worlds, and solving problems without constant combat. Technical expertise should deepen the experience but must not be a prerequisite. The game teaches its fictional science through calibrated instruments, guided exercises, understandable manuals, and colleagues who explain their recommendations.

The product is not a realistic spacecraft certification course. It is not an unlimited universe simulator. It is not a collection of dialogue choices disguised as a technical simulation. It is a deliberately bounded set of learnable systems with enough interaction to support surprising outcomes.

# 2. The setting and the player’s place in it

## 2.1 The Habitat Accord

Several centuries into humanity’s interstellar future, the **Habitat Accord** connects Earth, orbital settlements, and inhabited systems through shared civic guarantees and scientific cooperation. Material provision is highly automated. Food, housing, medical care, and education are ordinary expectations rather than rewards for wealth.

Abundance has limits. Ships have finite energy, cooling capacity, specialized feedstock, instrument time, and expert attention. Settlements differ in priorities and traditions. Communications and travel have delays. A well-equipped research vessel can still be alone when making an important decision.

The Accord’s **Office of Survey and Contact** operates exploration ships with rescue, scientific, and diplomatic responsibilities. It is not primarily a navy. Mission authority is accountable, evidence is documented, and unfamiliar civilizations are not automatically treated as resources or threats.

Show this civilization through functioning things: a public research network, clear maintenance records, accessible ship facilities, transparent disagreement, habitat visits, and replies to the crew’s scientific reports. Avoid explaining the entire society through opening exposition.

## 2.2 The Meridian

Meridian is a medium-sized expedition ship with roughly eighty people aboard as a fiction target. Only a small recurring cast requires detailed characterization. Other crew can exist as roster entries, schedules, work groups, and occasional background appearances.

The ship combines a research campus with a comfortable long-distance vessel. Its visual language emphasizes long inhabited volumes, service spines, visible maintenance access, gardens, and generous communal rooms. Its exterior and interior must have an original design language rather than recognizable franchise silhouettes or bridge arrangements.

The initial lived-in spaces are the bridge, the player’s quarters, a lounge, and a compact engineering workroom. A deck directory and transit system imply the larger ship. Not every named compartment needs a fully modeled interior.

## 2.3 Player identity and authority

The player begins as a qualified **survey systems officer** with a primary science assignment and permission to cross-train in engineering. This provides direct access to the game’s central interactions without starting with command of every department.

An NPC captain sets mission priorities and standing safety boundaries. The player can receive temporary coordination authority for an investigation. Switching stations means changing work assignments, not possessing another officer’s body. Routine operations remain delegated to NPCs.

The player owns their character, qualifications, professional decisions, and personal space. Command promotion is a possible later feature, not the required end of progression. A satisfying career can remain technical.

## 2.4 Recurring cast

Begin with six authored officers: a captain concerned with institutional responsibility, a chief engineer who values reproducibility, a contact specialist attentive to consent and translation, a field lead balancing curiosity with team safety, a medical researcher, and a junior analyst who grows alongside the player.

These are dramatic functions, not fixed stereotypes. Each needs a personal interest, a disagreement they can reasonably defend, a competence they demonstrate, and at least one relationship unrelated to the player. Their dialogue should refer to actual shared events rather than generic approval scores.

# 3. Story structure and the first expedition

## 3.1 Season one: The Quiet Boundary

Meridian is assigned to chart several recently accessible transit routes beyond established human survey coverage. Initial work is ordinary: verify charts, inspect a research installation, assist another vessel, and investigate unusual instrument disagreements.

Across otherwise independent encounters, the crew finds evidence that space in this region is being actively maintained. Navigation corrections appear in ancient equipment. Objects declared uninhabited resist particular kinds of probing. Safe routes do not always follow the models human engineers expect.

The recurring presence is the **Continuance**, a distributed technological institution maintaining habitats, archives, and transit infrastructure for inhabitants that humans initially fail to recognize. It is not an assimilation collective. Its threat comes from overwhelming capability, incompatible classifications, and the possibility that legitimate human activity will be treated as interference with a protected system.

A Continuance maintenance vessel can isolate Meridian’s transit field or redirect it into a safe holding region. It does not gain arbitrary powers between scenes. Its interventions require infrastructure, produce observable signatures, follow policies, and have limits that can be studied.

## 3.2 The dramatic progression

**Arrival and confidence:** Human technology feels impressive. The player learns by helping people and completing competent survey work.

**Contradiction:** Independent observations disagree with accepted models. Several explanations remain plausible. The player establishes which findings deserve institutional attention.

**Asymmetry:** Meridian encounters a system it cannot overpower or fully predict. The immediate goal is preserving options and understanding constraints, not finding a hidden damage multiplier.

**Recognition:** The crew discovers that part of the region is inhabited in ways its instruments and definitions did not capture. The central question becomes how to establish consent and standing, not how to claim an empty frontier.

**Accommodation:** A concluding contact can create negotiated transit access, a limited research relationship, a protective withdrawal, or a continuing unresolved boundary. Evidence and earlier conduct determine which options are credible.

The finale resolves the expedition’s main question without explaining every ancient structure or turning humanity into a technological peer. After the ending, the ship remains available for remaining activities and systemic encounters. Additional major stories are future content, not a promise of endless authored novelty.

## 3.3 Authored anchors, variable circumstances

The first expedition should contain a small number of authored anchor encounters. Their identities and scientific meaning are stable. Their timing, entry circumstances, available allies, instrumentation, and consequences can vary within reviewed boundaries.

The game must not shuffle fundamental truth each time the player loads a save. A committed encounter has a persistent cause and history. Replaying a familiar authored revelation will be less surprising; the design should acknowledge that rather than disguise repetition with new names.

A finite story can be worth playing once. Replay value comes from technical mastery, different constraints, relationships, and systemic situations, not a claim that generated content can supply infinite meaningful mysteries.

# 4. How the game plays

## 4.1 The central loop

**Notice -> observe -> hypothesize -> plan -> act -> evaluate -> incorporate.**

An officer reports a contact or inconsistency. The player examines available evidence, selects a question worth answering, configures instruments, and proposes an operation. The operation consumes meaningful resources or opportunities. Its results update the shared evidence record. The crew revises its understanding and decides what to do next.

“Incorporate” is important. Findings can update the technical library, inform another officer’s work, change access to a region, unlock a calibrated instrument mode, or lead to a personal conversation. A completed encounter leaves history rather than disappearing when rewards are collected.

## 4.2 Moment-to-moment choices

A science officer chooses between a broad survey and a high-resolution observation of one target. A narrow observation may distinguish two theories but miss another contact. A stronger active probe may clarify structure while announcing the ship’s presence. A passive observation is safer but may require a different vantage point.

An engineer decides whether a measurement should use the shared power bus or an isolated supply. Isolation can improve measurement quality while temporarily limiting another instrument. A longer test might be safe with additional cooling, but allocating that capacity can delay another operation.

These are not slider puzzles with one hidden correct arrangement. The player is selecting tradeoffs in pursuit of an intelligible objective. The interface previews known costs and explains uncertainty where reliable prediction is impossible.

## 4.3 The structure of a day

A day contains scheduled opportunities: a watch assignment, a briefing, research time, an optional social invitation, and a travel or survey objective. These are eligible activities with time windows and prerequisites, not a compulsory checklist.

World events can interrupt the schedule. The interruption creates explicit consequences: a meeting is postponed, another officer covers a shift, or a destination changes. The director must not pretend the original schedule still happened.

The player can remain in a quiet moment, choose the next available task, or advance to a selected event. During time advancement, the simulation processes meaningful scheduled changes and stops for a decision, important discovery, or safety exception. It does not run every uneventful second at full detail.

## 4.4 An example session

The player opens the game on a phone in their quarters. A message summarizes the last watch: a remote research installation reported inconsistent position readings. Over breakfast, the player reviews two traces and marks a question for the briefing.

At the science console, passive observation shows that the disagreement occurs only during a particular instrument cycle. The engineer suggests testing an independent receiver. The player reserves one, asks helm for a second vantage point, and compares the resulting measurements.

An object near the station appears to be responding to the ship’s field activity. The player chooses a low-impact test, discovers a repeatable relation, and recommends postponing an occupied shuttle launch. Another vessel objects because it needs the installation’s facilities.

The player pauses, saves, and synchronizes. Later on a laptop, the same investigation resumes with the map, evidence timeline, and engineering diagram visible side by side. The larger screen improves context, not the available answers.

After a negotiated solution, the evening may include a debrief, a revised instrument preset, and a conversation with the field lead about the delayed launch. Nothing requires the player to remain for the evening, but the ship should make remaining attractive.

## 4.5 Difficulty and failure

Difficulty should primarily vary uncertainty, competing priorities, margins, and assistance. It should not deliberately make the interface obscure. Pause is available during normal gameplay, including demanding encounters. A later challenge setting may change this, but the default must suit interruption-prone mobile play.

An encounter can end with a rescue but no explanation, useful observations but failed contact, withdrawal with everyone safe, damaged equipment, lost trust, or a scientific correction. Catastrophic loss is possible only where clearly communicated and justified by the fiction. Provide recoverable saves rather than making permanent loss the default.

# 5. Bridge stations and meaningful technical work

## 5.1 A common station contract

Every substantive station exposes four things: observations with provenance, controls that issue actual commands, a preview of relevant costs or constraints, and a history of what changed. Its automation can execute routine procedures; its manual tools let the player ask questions the routine procedure did not anticipate.

A control is justified only when changing it can alter an observation, capability, consequence, or plan. Remove decorative controls that imply simulation depth without providing it. Automated analysis may identify familiar patterns, but should distinguish a match from a verified explanation.

## 5.2 Science: the lead station

The science workspace has a contact list, instrument configuration, a live or historical trace, comparison tools, and an evidence notebook. Its core verbs are observe, focus, compare, calibrate, deploy, test, annotate, and publish.

Initial meaningful controls are sensor mode, target region, integration duration, resolution, reference source, and passive versus active operation. Do not expose dozens of frequencies before there is content that makes those choices understandable.

Measurements have units, timestamps, source instruments, estimated uncertainty, and known contamination. “No detection” must differ from “no instrument coverage.” A confident-looking numerical percentage should appear only when the model defines what that number means; otherwise use labels such as tentative, supported, and contradicted.

A hypothesis board lets the player connect evidence to candidate explanations. It does not need unrestricted natural-language reasoning. Authored hypothesis families can supply predicted observations and suggested discriminating tests. Notes support personal reasoning, while simulation outcomes remain independent of whether the player clicked the designer’s preferred hypothesis.

Mastery means selecting informative experiments, recognizing instrument limitations, and using prior knowledge appropriately. Repeating an identical scan should not reroll a mystery until it gives a convenient answer.

## 5.3 Engineering: the second deep station

Engineering displays power consumers, supply paths, thermal reservoirs, instrument dependencies, and current work orders. Core verbs are inspect, allocate, isolate, reroute, schedule, repair, and authorize.

Routine load balancing and maintenance are automatic. Manual intervention matters during unusual operations, damaged equipment, or experiments outside validated procedures. A useful problem is deciding how to isolate a sensor without interrupting an occupied habitat module, not continually restoring power to arbitrary rooms.

Each proposed change should show affected systems and known safety restrictions. Explanations might read: “The independent receiver can operate for this test, but the backup supply cannot also support the fabrication request.” A model-based projection is labeled as an estimate, especially when an unknown phenomenon is involved.

Repair work uses task duration, available specialists, access conditions, and parts. It does not begin as a soldering minigame. The player’s contribution is diagnosis and prioritization.

## 5.4 Navigation and operations: initially bounded

Navigation presents relative motion, safe approach envelopes, travel plans, probe trajectories, and reference uncertainty. Autopilot handles normal steering. The player selects useful positions and constraints rather than continuously flying a large vessel with a phone joystick.

Operations coordinates instruments, crew tasks, shuttle availability, fabrication queues, and mission dependencies. Initially these functions can be shared panels rather than separate fully developed careers. Reservations matter because two plans may require the same instrument or specialist.

## 5.5 Communications and command

Communications combines signal characterization with authored exchanges. Context, translation confidence, declared intent, and demonstrated behavior affect available responses. A scientific observation may unlock a useful communication method; presenting evidence can matter more than selecting a flattering dialogue line.

Command is initially a decision layer: summarize evidence, compare plans, request consent, set priorities, and choose a course within delegated authority. The player can delegate details to officers and receive explanations. They need not operate every station to complete an encounter.

A separate tactical career, comprehensive medical simulation, and full captain campaign are later systems. Defensive and medical consequences can still exist as bounded ship capabilities and NPC responsibilities.

# 6. Ship encounters, away missions, and consequence

## 6.1 Encounters are relationships under uncertainty

An unidentified ship has a true state, an observable signature, its own intentions, and capabilities not necessarily visible to the player. Detection is not identification, and identification is not knowledge of intent.

A typical encounter allows the player to observe, adjust separation, establish a channel, request or offer assistance, share selected evidence, deploy a probe, or withdraw. The other vessel reacts to the actual situation and its policies. Scanning, approaching, and deploying equipment are actions with social as well as technical meaning.

Do not make every contact hostile or every unexpected result a deception. Trustworthy interactions are necessary for uncertainty to mean something.

## 6.2 Superior technology

Technological asymmetry changes the available problem. A superior vessel might prevent transit, ignore a defensive system, or communicate through a channel the crew has never used. The interface still shows consequences and measurable limits.

For each advanced capability, content authors must specify its operating conditions, observable effects, limitations, and at least one way to investigate it without immediately destroying the encounter. The player may discover only part of that specification.

A successful outcome can be demonstrating personhood, avoiding an automatic exclusion rule, requesting supervised access, rescuing someone during a permitted interval, or accepting that access is currently impossible. The game must not always reveal a conveniently exploitable weakness.

## 6.3 Away missions

The first release uses **orbital support and remote probes**. The player selects team objectives, assigns equipment, tracks communications and location uncertainty, interprets samples, and coordinates recovery. Field personnel provide authored reports derived from task progress and conditions.

The team is not an escort-health bar that drains to force excitement. Hazards follow defined causes. Communications can be delayed or obscured without inventing knowledge the ship does not possess.

Directly controlled away exploration is a later extension of the same verbs and equipment. It is not necessary to build a second first-person action game before validating the starship game.

## 6.4 Persistent consequences

Record commitments, assistance, losses, scientific claims, consent, and institutional responses. An officer may remember that the player accepted their safety recommendation. A partner may remember that promised data was never delivered.

Avoid a single universal morality score. Different institutions can reasonably value the same action differently. Consequences should be explained through characters and records rather than hidden numerical punishment.

# 7. Life aboard the ship and progression

## 7.1 Everyday technology

The domestic fabricator produces meals and ordinary goods from stored patterns and feedstock. Choosing a meal is an expression of taste and routine, not a mandatory survival task. The industrial fabrication queue uses the same resource concepts, but normal meals should not force the player to manage a shipwide spreadsheet.

Quarters offer lighting, furnishings, personal records, messages, and a window or exterior feed. The lounge offers conversations, shared meals, observation, and optional recreational activities. The ship’s library connects research findings with readable technical explanations.

Keep a small number of interactions rich. A meal discussed with an officer after a difficult encounter contributes more than hundreds of food names with no context.

## 7.2 Crew continuity

NPCs have duties, knowledge, a few personal goals, and relationship memories. Only relevant nearby characters need detailed spatial behavior. A chief engineer can complete a maintenance task without their 3D body walking through every corridor in real time.

NPC technical behavior must use available evidence and authorized commands. Personality affects priorities and willingness to take risks, not access to secret world truth. Colleagues should offer useful assistance before the player has exhausted every possible action.

## 7.3 Progression

Professional progression unlocks responsibility, instruments, and procedures through demonstrated work. It should not lock basic measurement accuracy behind levels. Qualifications teach a capability and confirm that the player can use it.

Scientific progression adds models, reference datasets, calibrated presets, and occasional hardware refits. A discovery may influence a later research message or installed instrument. Not every discovery becomes an upgrade, and not every upgrade makes an earlier technique obsolete.

Personal progression creates familiarity: a preferred table, an ongoing friendship, a revised room, and a shared professional history. These rewards must be visible outside mission summaries.

# 8. Interface, controls, accessibility, and presentation

## 8.1 Three presentation modes

**Ship mode** offers walking, looking, and contextual interaction in bounded 3D spaces. It provides atmosphere and spatial continuity. It must not be required for routine navigation between every task.

**Station mode** opens a readable application interface over or instead of the 3D scene. Essential instruments use HTML, CSS, SVG, or purpose-built chart canvases. The user is not expected to tap tiny controls rendered onto a distant 3D monitor.

**Personal terminal mode** offers reports, messages, saved traces, the schedule, and research from anywhere permitted by the fiction. A low-graphics mode can provide the full core campaign through stations and scene transitions.

These are three presentations of one world, not separate progression systems.

## 8.2 Phone and laptop behavior

On a phone, show one principal task at a time with persistent encounter status and obvious routes to evidence, controls, and colleagues. Preserve panel state when moving between views. Portrait must support core work; landscape may reveal comparison panels.

On a laptop, the same instruments can occupy a multi-panel workspace. Add keyboard shortcuts, contextual mouse controls, and user-adjustable layouts. A bigger screen offers simultaneous context, not exclusive capabilities or more accurate measurements.

Use task presets such as Observe, Diagnose, and Coordinate instead of imposing a desktop window manager on touch devices. Complex controls should have numeric or step-based alternatives to precise dragging.

## 8.3 Interface language

The ship’s software should feel mature, calm, and accountable. Use consistent labels, units, severity, histories, and undo where a change is reversible. Each warning explains the condition, likely consequence, and available response.

A result distinguishes observation, interpretation, and recommendation. For example: “Receiver B measured a repeating delay” is an observation. “The installation may be generating it” is an interpretation. “Compare against the shuttle receiver” is a recommendation.

Keep a discoverable event timeline and evidence provenance. On return from an interruption, present what was happening, what remains unresolved, and the next planned action. Do not make the player remember a technical puzzle from yesterday without notes.

## 8.4 Accessibility requirements

All essential actions must work without hover, color-only cues, audio-only information, or rapid precision input. Support text scaling, subtitles, reduced motion, keyboard navigation, visible focus, and a station-only alternative to first-person movement.

Use semantic controls and provide textual summaries for graphical findings. A spectrum can have a table of peaks and a plain-language trend summary without automatically identifying its cause. Announcements should be useful rather than continuously overwhelming assistive technology.

Adopt a project target of at least 44 by 44 CSS pixels for principal touch controls. This is a design preference informed by W3C’s enhanced target-size criterion, not a statement that the general minimum is 44 pixels. The WCAG 2.2 minimum criterion uses 24 by 24 CSS pixels with specified exceptions. [R8]

## 8.5 Visual and audio direction

Use warm inhabited architecture, restrained equipment displays, visible material quality, and readable differences between domestic and industrial spaces. Avoid familiar franchise fonts, interface arrangements, uniforms, insignia, sound effects, or ship shapes.

Prioritize atmosphere over photorealism: coherent lighting, well-composed exterior views, localized machinery sound, quiet crew activity, and legible animation. Audio begins through an explicit user interaction. Every important sound also has a visual indication.

# 9. Replayability and the content model

## 9.1 Three content layers

**Everyday activities** provide shipboard continuity: routine surveys, conversations, briefings, training, research follow-ups, and recreation. They can be scheduled and varied, but should be optional or delegable when familiar.

**Systemic encounter families** define bounded causal problems. They select compatible initial conditions and participants, then let the simulation produce evidence and outcomes.

**Authored story anchors** carry major revelations, specific relationships, and ethical conflicts. They can accept multiple approaches and consequences without pretending every scene is generated.

A content library is useful only when its pieces produce different decisions. Ten names for the same broken receiver are not ten encounters.

## 9.2 What may vary

Vary the underlying cause within a reviewed family, environmental interference, available reference instruments, local traffic, requested commitments, crew availability, time pressure, and prior relationships. Not every combination is valid.

A good variant changes the best test, the relevant tradeoff, or the acceptable outcome. One receiver problem may need a new observation angle. Another may require comparing an independent power supply. A third may be correctly diagnosed but diplomatically impossible to investigate further without permission.

Keep scientific laws, ordinary equipment behavior, and established facts stable across campaigns. Player expertise must transfer.

## 9.3 Director responsibilities and restrictions

The director selects eligible opportunities, coordinates pacing, and schedules consequences. It considers current commitments, novelty, recent intensity, unresolved threads, and available content. It should sometimes select nothing.

It may introduce a compatible situation at a credible time. It must not secretly change a committed cause, make an NPC forget evidence to restore suspense, or damage equipment simply because the player solved a problem efficiently.

Persist selected content IDs, generated parameters, random-stream state, and scheduling decisions. A reload is not an opportunity to recast the mystery.

## 9.4 A bounded composition model

Prefer authored encounter families with explicit slots over a universal story grammar. A family might allow three causes, two kinds of environmental complication, and several participant roles. Compatibility rules reject combinations that remove all meaningful actions or contradict world history.

Generate the situation, validate required capabilities and evidence opportunities, then commit it. Use a reviewed fallback when generation fails. Do not keep secretly rerolling an already observed world.

Replayability is an outcome to test, not a numerical property of the Cartesian product of content files. Watch whether players use different reasoning, not merely whether two seeds have different metadata.

# 10. Fictional science and simulation boundaries

## 10.1 The science bible

Maintain a small authoritative document for each technological principle. It identifies what the technology can do, what it consumes, what it cannot do, what instruments can observe, and which systems depend on it.

Initial principles are controlled transit fields, bounded field-based protection and containment, ordinary and exotic sensing channels, molecular fabrication from feedstock, and highly capable but non-omniscient automation. Matter transport and unrestricted simulation rooms are excluded initially because they would expand both production scope and worldbuilding obligations.

Label fictional principles explicitly. Physical consistency within the game is a design goal; validated real-world feasibility of faster-than-light travel is not a claim.

## 10.2 Core modeled systems

Power models sources, consumers, storage, connection limits, and load priorities. Thermal models heat inputs, cooling transfers, and safe operating ranges. Sensors model target properties, configuration, geometry, interference, reference quality, and uncertainty. Navigation models relative positions, travel plans, and safe envelopes at a gameplay-appropriate level.

Fabrication models feedstock, patterns, queue capacity, and completion. Crew models tasks, qualifications, availability, knowledge, and significant relationship events. Phenomena contribute defined effects to these existing systems.

Do not simulate individual atoms, every person in a settlement, or detailed orbital mechanics unless a validated activity requires them. An abstraction is acceptable when it preserves the decisions and consequences the interface promises.

## 10.3 Example causal model

For a bounded thermal reservoir, use an explicit energy balance: stored thermal energy changes by net heat power multiplied by elapsed simulation time. Temperature follows from that energy and an effective heat capacity. Identify which terms are fictional or deliberately simplified.

An instrument’s operating mode draws power and produces heat. Temperature can affect measurement noise according to a documented instrument model. The observation model then combines that noise with target emissions, environmental effects, and reference quality.

The result is a reusable chain: an engineering decision can affect a science measurement for an understandable reason. Do not turn this into a universal “more power means better scan” rule.

## 10.4 Advanced phenomena

An advanced phenomenon is not permitted to overwrite arbitrary game variables. It supplies typed effects through defined extension points: reference-frame distortion, signal transfer, field coupling, material transformation, or communication behavior, for example.

A new phenomenon requiring a new physical capability is an engine feature plus content, not “just another episode.” Review its implications for all existing encounters, interfaces, and save versions.

# 11. Product scope and explicit exclusions

## 11.1 The first playable slice

The first slice contains one ship, science and a small engineering panel, one encounter family with three causally distinct initial configurations, two helpful officers, a brief quiet scene, and a reliable save. It must run on an actual phone and a laptop.

It should include the beginning and end of an experience: a reason to investigate, useful instrumentation, at least two viable responses, consequences, and a moment aboard the ship afterward. A sophisticated console with no satisfying activity is not a successful slice.

## 11.2 The first complete release

A proposed ceiling is one ship, two deep stations, supporting navigation and communications, four inhabited spaces, six principal officers, six authored story anchors, and roughly eight systemic encounter families. Orbital support provides the away-mission layer.

Use a provisional target of a 6 to 10 hour first expedition, with repeatable systemic play afterward. This is a product-shaping hypothesis, not an estimate or promise. Content density and playtesting determine the eventual length. Cut counts before sacrificing instrument depth, understandable choices, or save reliability.

Cross-device saves, offline play for downloaded content, and touch-complete interfaces are release requirements. Elaborate visual polish is not allowed to postpone testing those requirements until the end.

## 11.3 Explicitly later

Defer cooperative multiplayer, simultaneous multi-device stations, player-owned fleets, unrestricted procedural planets, direct-action away missions, a comprehensive medical career, player-authored executable mods, fully voiced branching dialogue, and runtime generative-AI dependence.

A larger universe, additional careers, and further expeditions are expansion directions. The first release must be satisfying without them.

# 12. Recommended technology and runtime architecture

## 12.1 Baseline stack

Use **TypeScript** for domain logic, content tooling, and the application. Use **Three.js** for the 3D layer and **HTML/CSS with React** for station applications and other substantial interfaces. React is a presentation choice, not the owner of campaign state.

Use **Vite** for development and production builds, **Vitest** for domain and contract tests, and **Playwright** for browser workflows. These are selected tools, not mandatory components of the game’s fictional systems. Pin supported versions after a compatibility spike rather than embedding assumed current version numbers in this design. [R10, R11, R12]

Use IndexedDB for structured local saves, Cache Storage for downloaded application and content assets, and a service worker for offline request handling. A dedicated simulation worker is separate from that service worker. IndexedDB is asynchronous and transactional; service workers have a browser-managed lifecycle rather than serving as permanent game processes. [R3, R5, R6]

No Python backend is required. A small optional cloud service handles identity and save replication. It does not run the world. Prefer a managed service behind a narrow adapter, but select the vendor only after checking authorization, atomic update support, exportability, quotas, and operating cost.

## 12.2 Runtime structure

```text
Browser application
  Main thread
    React / HTML station interfaces
    Three.js scene, audio, input, and camera
    Session and lifecycle coordinator
           | validated commands
           | observation projections and acknowledgements
  Dedicated simulation worker
    Authoritative campaign state
    Domain systems, tasks, scheduler, encounter state
    NPC decisions and knowledge models
    Local persistence adapter -> IndexedDB

  Service worker -> versioned application/content caches

Optional HTTPS save service
  Authentication + private immutable snapshots
  Atomic campaign-head updates + revision history
```

A Web Worker can execute scripts separately from the main UI thread and communicates through messages. It cannot directly manipulate the document. Treat this as a useful execution boundary, not proof that the simulation will be fast enough without profiling. [R2]

## 12.3 Rendering choice

Start with Three.js’s WebGLRenderer and feature-detect WebGL 2. The current renderer uses WebGL 2 and does not support WebGL 1. Provide an understandable compatibility message and retain a station-only path where feasible. WebGPU is a later rendering option, not a release dependency. [R1]

Use bounded rooms, modular assets, simple navigation, and authored animation before adding a full physics package. The game needs reliable interaction more than general-purpose rigid-body dynamics.

# 13. Simulation ownership and module boundaries

## 13.1 A modular application, not a distributed simulation

Organize the repository around responsibilities. These can begin as directories in one application rather than separately published packages.

```text
src/
  domain/       entities, units, commands, events, knowledge
  simulation/   ship systems, observations, tasks, scheduler
  narrative/    encounter runtime, director, dialogue conditions
  contracts/    validated worker, save, content, and sync messages
  adapters/     worker host, IndexedDB, cloud save, browser lifecycle
  ui/           station views, terminal, responsive design system
  scene/        Three.js rooms, interaction, animation, audio cues
content/
  canon/        technology, institutions, cast, scientific rules
  encounters/   versioned definitions and localization keys
tools/          validators, scenario runner, replay inspector
tests/          invariants, fixtures, migrations, browser workflows
```

The domain must not import Three.js, React, browser storage, fetch, system time, or a global random generator. Those capabilities are injected through narrow adapters. The simulation must be runnable in a headless test process.

## 13.2 State ownership

The simulation worker owns mutable campaign state. UI stores contain projections, selected panels, chart zoom, pending input, and other presentation state. They must not become a second authoritative copy of power levels, task completion, or discoveries.

The scene owns transient presentation details such as animation phase and camera interpolation. Meaningful player location, room transitions, and interactions are committed through the simulation when they affect the campaign. A cosmetic camera movement does not require a database write.

Use plain serializable records with stable IDs and composition. Do not start with a generalized entity-component framework merely because the world contains entities. Introduce specialized storage only after profiling or clear authoring needs justify it.

## 13.3 Update discipline

Commands enter an ordered queue. At a simulation boundary, validate permissions, target existence, capabilities, and resource requirements. Evaluate subsystem changes using a documented dependency order or a read-then-commit phase where simultaneous changes matter.

Reserve shared resources explicitly. Two tasks cannot both assume they exclusively own the same probe or instrument. Failures produce structured reasons that the interface can explain.

Domain events record outcomes such as a measurement completed, a field limit exceeded, or a promise accepted. Avoid an unbounded global event bus in which every handler can mutate everything else. Systems have named responsibilities and bounded event processing.

## 13.4 NPCs share the machinery

An NPC policy reads its permitted knowledge and task context, chooses a supported action, and submits the same command type available to a player in that role. It does not directly repair state behind the interface.

Use small behavior/state machines and priority-based task selection initially. A general planning AI is not necessary for competent officers. The hard part is making their decisions understandable and coordinating shared resources.

# 14. Time, determinism, and performance

## 14.1 Simulation time

Use an integer campaign tick and a controlled clock. Begin with a 100 millisecond simulation step for local ship systems as a profiling hypothesis. Slower systems execute on scheduled ticks. Render interpolation is separate.

The initial design target is 30 frames per second for the 3D phone experience and up to 60 on stronger devices. Station charts redraw only when their data or interaction changes. Crew scheduling and narrative opportunities are event-driven or infrequent. These are targets, not measured capabilities.

When a frame or worker update is delayed, cap catch-up work and prioritize responsiveness. Do not create an unlimited backlog that freezes the application. Time advancement runs bounded batches, yields to the interface, and stops at meaningful boundaries.

## 14.2 Pause and interruptions

Default behavior is that campaign time stops when the app is hidden or closed. The ship does not accumulate damage or finish an expedition while the user is away. Time advancement is an explicit game action.

A dedicated worker is not a promise of continued execution when the operating system suspends the application. Treat the hidden visibility transition as a prompt to pause and request a checkpoint, while relying on previously completed autosaves for abrupt termination. [R7]

## 14.3 Reproducibility

Use seeded, versioned random streams for world generation, encounter choices, NPC variation, and measurement noise. Cosmetic randomness is separate. Save stream state and use stable entity and command ordering.

An encounter seed alone is insufficient for reproducing a bug. Capture engine and content versions, the starting checkpoint, commands, and relevant scheduled decisions. A short command journal supports debugging; full event sourcing is not a prerequisite.

The goal is reproducible behavior within a supported build and controlled test environment. Do not promise bit-for-bit determinism across every browser and processor. Use explicit integer or fixed-point representations for critical discrete quantities where needed, numerical tolerances for physical approximations, and cross-browser regression fixtures.

## 14.4 Mobile rendering and memory

Load the current room and only necessary nearby assets. Use authored visibility boundaries, baked or restrained lighting, reusable geometry, compressed assets where tested, and capped internal rendering resolution. High display pixel density should not automatically multiply rendering work without limit. Three.js documents explicit control of drawing-buffer size for responsive rendering. [R9]

Pause the 3D render loop when an opaque full-screen station makes it invisible. Keep the simulation running only as required by the chosen time mode. Prefer a quality ladder that reduces shadows, effects, and pixel count before changing meaningful information.

Maintain explicit resource ownership and release GPU resources when no longer used. Removing a scene object does not by itself dispose of its geometries, materials, and textures. [R13]

## 14.5 Initial engineering budgets

On the selected minimum phone, aim for a simulation step below 5 milliseconds at the 95th percentile during the slice, input feedback below 100 milliseconds, and a sustained playable 30-frame-per-second room. Measure a continuous session, not only a cold-start demonstration.

Keep initial offline content deliberately small; use a provisional compressed download budget of 25 MB for the first slice and a 5 MB budget for a typical compressed campaign snapshot. These are investigation thresholds, not arbitrary release laws. Record actual transfer, decoded memory, save time, message volume, and thermal behavior before fixing production budgets.

# 15. State, commands, observations, and knowledge

## 15.1 Four distinct kinds of state

**World truth** contains actual objects, capabilities, resources, field conditions, NPC intentions, and committed causes.

**Observed state** contains measurements and reports accessible to a particular observer, including uncertainty, timing, and provenance.

**Interpreted knowledge** contains hypotheses, classifications, known procedures, claims, and beliefs. It can be incomplete or wrong.

**Presentation state** contains panel arrangement, zoom, selection, camera, and preferences. It must not determine physical outcomes.

Do not send hidden cause labels to normal instrument components. A client-side single-player game cannot make its internal truth secret from determined inspection; this boundary exists for coherent gameplay and maintainability, not anti-cheat security.

## 15.2 Command and projection flow

A command envelope contains a command ID, actor ID, session ID, expected relevant revision where needed, and a typed payload. The worker validates it and returns accepted, rejected, or completed with a structured reason and authoritative revision.

For slow operations, acceptance starts a task rather than pretending completion is immediate. Retries must not create duplicate probes, reservations, or fabrication jobs. Save relevant deduplication state at checkpoints.

Project only the data required by the active views, with sequence numbers and a resynchronization path. Batch changes and downsample historical telemetry. Avoid cloning the entire universe on every tick. Worker messages use structured cloning or explicitly transferred data, which has serialization constraints. [R4]

## 15.3 Example flow

The player requests a comparison scan. The command identifies the target, instrument preset, duration, and reference instrument. The worker checks the references and reserves required capacity. Engineering state determines whether those reservations can be honored.

When the task completes, the observation system calculates measurements from the actual target and conditions. It creates evidence records and emits a completion event. The UI receives the observation, not the hidden explanation. The NPC analyst can then interpret the same accessible evidence.

A story condition may notice that the crew has obtained a discriminating observation. It can enable relevant dialogue, but it must not replace the measurement with a fixed narrative answer.

# 16. Local saves, recovery, and application lifecycle

## 16.1 Save content

A save includes the campaign clock, ship and relevant universe state, stable entity IDs, crew knowledge and tasks, active encounters, scheduler queue, decisions and commitments, random-stream state, player progression, and semantic player location.

It also identifies the save schema, simulation version, required content manifest, and revision ancestry. Save active task intent and progress, not closures, object prototypes, graphics objects, or transient browser resources.

Keep device-specific controls, graphics settings, and panel layouts separate from campaign state. A laptop layout should not overwrite the phone’s usable layout.

## 16.2 Checkpoint strategy

Create a consistent snapshot at a simulation boundary. Write the checkpoint record and update the local campaign-head pointer in a single IndexedDB transaction. Maintain a small ring of previous valid checkpoints. IndexedDB provides transactional operations, but storage protection is still required at the product level. [R3]

Start with periodic autosaves around every 20 to 30 seconds, plus checkpoints after important decisions, encounter transitions, and explicit saves. Tune frequency against measured write cost and acceptable recovery loss. Show the timestamp of the last completed save, not merely the last attempt.

On visibility change, request an additional pause and save. Do not rely on unload events or assume that a last-second asynchronous write will finish. The recovery promise is return to the last completed valid checkpoint, not guaranteed preservation of an action immediately before the operating system kills the app. [R7]

## 16.3 Storage durability and export

Browser storage has quotas and may be evicted. Request persistent storage where available, inspect the result, and communicate any limits. An installed PWA is not by itself a backup. Provide manual export/import and optional cloud copies. Handle quota failures without overwriting the last valid checkpoint. [R5]

An export is a versioned campaign package containing state, required content identifiers, and an integrity checksum. It is not a promise that copyrighted asset bundles travel with it. Imports validate size, structure, supported versions, and content references before changing the active campaign.

## 16.4 Offline readiness and updates

Offline play requires the application and needed content to have been downloaded. Show which expedition packs are ready, their size, and whether required assets are missing. An uncached external link or unopened large content pack cannot be assumed available offline. [R6]

Do not mix an old simulation worker, new interface code, and untested content definitions in one running session. Download updates separately, checkpoint, and switch builds at a safe restart. Preserve the old checkpoint before migration. Service-worker update behavior requires deliberate coordination rather than blind forced activation. [R14]

Migrate copied state with explicit versioned transformations and validate the result before replacing the active head. If a newer save cannot be read, explain which update is required and preserve the file. Do not silently drop unknown tasks or phenomena to make it load.

# 17. Cross-device synchronization

## 17.1 The product contract

A player can save on one connected device and resume that uploaded campaign on another. They can also play locally while offline. The latest unsynchronized state on an offline phone cannot appear on a laptop until it is transferred.

Expose understandable states: Saved on this device, Upload pending, Synced, Offline, and Conflict needs attention. Provide an explicit “Save and switch device” action that checkpoints, uploads, waits for acknowledgement, and reports success or failure.

Only one active campaign controller is supported at a time. Simultaneous laptop-and-phone stations are multiplayer-like coordination and remain out of scope.

## 17.2 Revision model

Store immutable snapshot revisions and a small mutable campaign-head record. Each revision includes its parent or preserved base ancestry, device ID, content requirements, and payload checksum. Local history and cloud history must retain enough ancestry to distinguish a descendant from a divergent branch.

Uploading first stores the complete immutable payload. Publishing it then uses an atomic compare-and-swap against the expected remote head. A failed head update must not overwrite another device’s progress. Make retries idempotent and clean up unattached uploads later.

Do not order truth by device timestamps. Wall clocks can disagree. Revision ancestry and the server’s atomic head update decide whether an upload can advance the campaign.

## 17.3 Conflict behavior

When the local version is unchanged and the cloud has advanced, download and validate the cloud head. When local progress descends from the known cloud head and no remote change occurred, upload it. When both sides advanced from a common ancestor, preserve both.

A conflict screen describes branches in terms the player recognizes: device, ship day, current encounter, last major decision, and save time. The player can continue one branch, retain the other as a separate campaign, or cancel.

Never automatically merge arbitrary world snapshots. Combining “the crew departed” from one branch with “the crew remained aboard” from another can create an impossible history. A generic collaborative-document merge algorithm is not the right default for this simulation.

## 17.4 Service security and local concurrency

The sync service verifies campaign ownership on every read and write, restricts payload sizes, validates metadata, rate-limits abusive traffic, and keeps privileged credentials off the client. Treat saves as private user data. A checksum detects corruption; it does not replace authorization.

Use a single-writer session coordinator for multiple tabs on the same device. A lease or locking implementation must prevent a stale owner from continuing to commit after takeover. Other tabs show read-only status or an explicit transfer flow rather than silently running competing simulations.

Retain a bounded number of cloud revisions and offer export and account deletion. Establish backup, retention, and restoration procedures before claiming cloud saves protect player progress.

# 18. Content production, tooling, and validation

## 18.1 The content unit

An encounter definition contains identity and version, intended experience, required capabilities, cast roles, eligibility rules, a hidden causal model, parameter ranges, evidence opportunities, permitted interventions, dialogue conditions, resolution conditions, persistent consequences, and regression seeds.

Routine content should use declarative data and registered effects. Avoid a new general-purpose scripting language in the first release. Exceptional code is allowed behind a named extension with tests and documented constraints; “data-driven” does not mean every possible story can be authored without engineering.

Separate localized text from logic. References use stable keys rather than display names. Numbers, dates, and measurements are formatted through shared UI utilities.

## 18.2 Authoring workflow

Begin with the player decision: what is uncertain, why does it matter, and what can the player meaningfully change? Then define the true cause and its boundaries. Design observable evidence from that cause, not backwards from a mandatory sequence of clicks.

Write at least two reasonable approaches or explain why a narrower encounter is justified. Include cautious withdrawal, referral, or a partial outcome where appropriate. Specify what persists after completion and how the crew discusses it.

Run schema and reference checks, test canonical seeds, play through on a phone, and review it against the science bible. Only then add it to director selection. Preserve representative saves for future regression testing.

## 18.3 Essential tools

Start with a headless scenario runner, a structured state inspector, an observation-versus-truth view, a command log, and a content validator. A simple development panel that reloads one scenario is more valuable initially than a polished visual editor.

Add an editor when repeated authoring work exposes a stable workflow. It should display prerequisites, causal dependencies, consumed resources, possible outcomes, and validation failures. It must not hide unsupported combinations behind attractive diagrams.

## 18.4 Automated validation

Check missing IDs, unsupported capabilities, invalid ranges, unreachable mandatory tasks, contradictory participant roles, exhausted resource requirements, and content-version incompatibility. Verify known seeds against expected observations and safe outcomes.

For mysteries requiring a specific conclusion, require adequate independent evidence paths and ensure a plausible test can separate the intended alternatives under supported conditions. For deliberately unresolved mysteries, validate safe exit and honest reporting instead.

Automated reachability and scripted agents can reveal broken cases. They cannot prove that a human will find an inference understandable or a story emotionally compelling. Human playtests remain a release gate.

## 18.5 Canon and content compatibility

Each new scientific principle lists affected systems, older encounters, manuals, NPC procedures, and saves. An active encounter must either retain compatible definitions or receive an explicit migration. Do not replace its cause by updating a shared content file under a saved campaign.

A new cosmetic meal or conversation can be additive. Changing what a transit field can do is a rules change. Treat these as different classes of work and review them accordingly.

# 19. Development sequence and release gates

## 19.1 Gate A: feasibility spike

Build a minimal Three.js room, a touch-friendly instrument panel, a worker exchanging representative state, and a checkpoint that survives reload. Exercise them on an actual target iPhone and Android phone as well as a laptop. Test offline loading and an interrupted session.

**Pass condition:** the stack can support the intended interaction on the proposed minimum devices without a fundamental input, storage, or rendering blocker. Do not infer this from desktop emulation alone.

## 19.2 Gate B: station proof

Build one bounded causal model, science observations, a small power/thermal dependency, and three materially different configurations. Add an NPC explanation and a manual describing the real rules.

**Pass condition:** testers can explain what they observed, why they chose a test, and how the result changed their plan. A skilled player should distinguish configurations through evidence rather than learning a fixed click sequence.

If this fails, simplify or redesign the activity before constructing a large simulation platform.

## 19.3 Gate C: experiential vertical slice

Connect a quiet opening, a technical encounter, a consequential decision, and a shipboard aftermath. Include a modest bridge and one domestic space. Add pause, time advancement, accessible station controls, and resumable mid-encounter saves.

**Pass condition:** the experience contains both mastery and a desire to remain aboard. Test whether players understand the fictional technology and whether quiet activities feel optional but appealing.

## 19.4 Gate D: device continuity

Implement cloud snapshot replication, explicit handoff, version compatibility checks, conflict preservation, local single-writer coordination, and export/import. Test a real phone-to-laptop transfer and deliberately divergent offline branches.

**Pass condition:** ordinary switching is understandable; injected failures never silently replace a newer branch; updates preserve a recoverable checkpoint. This gate occurs before producing the full expedition.

## 19.5 Gate E: content multiplication

Have a second author, or the original author after a break, create another encounter using the established tools and documentation. Add an engineering-led variation and an orbital-support activity.

**Pass condition:** most work is content authoring using existing primitives, but unsupported mechanics are surfaced honestly. Record authoring effort, validation failures, and how much bespoke code was needed.

Do not build a larger director until several individually enjoyable encounters exist.

## 19.6 Gate F: complete expedition

Produce the bounded cast, rooms, systemic families, and story anchors. Integrate pacing, progression, dialogue continuity, migrations, device tests, and accessible alternatives. End with a satisfying conclusion and optional continued shipboard life.

**Pass condition:** the entire campaign is completable on a phone, resumable on a laptop, understandable without hidden developer knowledge, and robust against the tested interruption and update scenarios.

These are evidence gates, not calendar estimates. A small team should reduce breadth whenever a gate exposes weak foundations.

# 20. Testing, observability, and operating the product

## 20.1 Test layers

Use unit and property-oriented tests for system equations, resource bounds, task reservations, command validation, and knowledge filtering. Add encounter fixtures for canonical observations, outcomes, and replay logs. Use save round-trip and migration tests for every supported version.

Browser tests cover essential controls, orientation changes, scaled text, offline readiness, synchronization, and error recovery. Playwright can emulate viewport and input characteristics; physical-device tests are still necessary for device memory, lifecycle behavior, and sustained performance. [R12]

Create a repeatable failure matrix: network loss during upload, quota exhaustion, termination after a completed checkpoint, an outdated cached build, missing content, duplicate command delivery, two open tabs, and two offline branches.

## 20.2 Important invariants

Resources cannot be spent twice. A task cannot complete before its requirements are met. A measurement identifies its source and observation time. An unobserved secret cannot appear in a normal UI projection. A loaded save must preserve committed encounter identity. A failed sync must not erase either branch.

Do not assert that every encounter can always be won. Assert that supported generation produces understandable opportunities and valid resolution or exit paths, and that failure follows the modeled conditions.

## 20.3 Debugging and telemetry

Provide a development overlay with engine/content versions, seed, current tick, pending commands, task reservations, simulation duration, message size, render statistics, and recent warnings. Allow export of a reproducible diagnostic package with explicit user consent.

Production analytics should be optional and minimal. Useful measures include time to a first meaningful observation, use of assistance, abandoned hypotheses, stalled encounters, reload recovery, and sync failures. Do not upload private notes or full campaign contents merely to count feature usage.

## 20.4 Delivery and operations

Ship immutable versioned assets through HTTPS hosting. Run type checks, content validation, unit tests, save migrations, and browser smoke tests before release. Keep a tested rollback path and preserve backward-readable checkpoints where supported.

Monitor save-service failures and authorization errors independently from gameplay analytics. Define who can restore backups, how a player reports a lost save, and how a disabled service still permits local play and export.

# 21. Change management and design governance

## 21.1 The design document as a living contract

Keep the Markdown version in the repository. Treat formatted copies as readable snapshots, not independent sources of truth. Record meaningful changes with a version, rationale, affected requirements, migration implications, and tests.

Use short architecture decision records for consequential choices. Each records context, decision, alternatives rejected, consequences, and a condition that would justify revisiting it. Do not preserve a weak decision merely because it appears in version 0.1.

## 21.2 A feature change proposal

Every substantial proposal should state the player benefit, the decision or experience it adds, the existing systems it reuses, and the new state it introduces. It also states phone interaction, accessibility, performance, save compatibility, content consequences, and test strategy.

A feature that adds only more buttons is not automatically more depth. A feature that requires continuous background execution violates the default time contract. A feature that requires a desktop-only interface violates platform parity unless explicitly classified as a nonessential tool.

## 21.3 Definition of done

A gameplay feature is complete when its controls have real effects, its information is truthful within the knowledge model, NPCs can interact with it where relevant, it survives save/load, it is usable on touch and keyboard, it has documented behavior and tests, and it contributes to a playable encounter.

An encounter is complete when its causal model is documented, supported variants are validated, evidence and outcomes are understandable, quiet and consequential aftermath exists where appropriate, and it works in a saved campaign after interruption.

## 21.4 Originality and production rights

Maintain an originality review for names, visual language, music, interfaces, characters, and specific story expression. Track asset provenance and licenses, including fonts and audio. The target is the emotional experience of competent exploration, not a renamed recreation of protected franchise material.

U.S. copyright guidance distinguishes ideas from protected expression, and trademark guidance separately concerns identifiers of commercial source. This document does not establish that any title or design is legally cleared. Obtain appropriate clearance review before commercial release. [R15, R16]

# 22. Risks, tradeoffs, and unresolved decisions

## 22.1 Primary risks

**Technical work feels like chores.** Counter with automation, informative choices, real consequences, and early playtests. Reduce controls that do not change decisions.

**Procedural content feels like reskinned homework.** Counter with bounded cause variation, social constraints, different interventions, and authored anchors. Reject cosmetic variation as a substitute for new reasoning.

**The project expands into several unfinished games.** Protect two deep stations, orbital support, a small cast, and a few lived-in rooms. Keep direct away exploration and multiplayer outside the first release.

**The crew solves everything or is useless.** Let NPCs perform routine work, offer hypotheses and explanations, and ask for judgment at meaningful tradeoffs. Tune assistance instead of making them secretly omniscient or artificially incompetent.

**Mobile performance or interruption destroys immersion.** Test real devices from the first gate, provide a low-graphics mode, checkpoint frequently, and make recovery legible.

**Updates or synchronization destroy trust.** Preserve immutable revisions, reject unsupported versions, test divergence, and never silently merge causal histories.

## 22.2 Decisions to resolve through prototypes

Choose minimum supported devices after measurement. Decide how much free movement improves the experience compared with room navigation. Test whether the player prefers a fixed science identity or more frequent role changes. Determine whether engineering deserves equal initial depth or should first support science.

Choose the cloud vendor and authentication approach only after implementing and testing the required revision protocol. Decide the initial offline pack size from actual assets. Fix the final cast names, ship design, story length, and content counts after the vertical slice establishes production cost and appeal.

## 22.3 Final design test

The project succeeds when a player can say: “I understood enough to make a thoughtful decision, my equipment behaved consistently, my colleagues felt capable, and afterward I wanted to spend a little more time on the ship.”

A larger galaxy, more simulation variables, or more generated episodes cannot substitute for that experience.

---

# Appendix A. Worked encounter specification

## A.1 A Place Already Occupied

**Purpose:** Teach the difference between an observation and a reference-system error, connect science with engineering, and foreshadow the Continuance without explaining it.

**Opening:** A civilian survey installation reports that a maintenance probe appears to occupy two nearby positions. Its staff are competent and have already checked common faults. They ask Meridian to verify the readings before resuming traffic.

**True initial state:** The installation sits near an active Continuance reference node. The node responds to particular active field measurements by imposing a repeatable correction on coupled instruments. It does not move the probe, alter memories, or interfere with unrelated equipment.

**Stable rules:** The response requires a supported field coupling, varies predictably with geometry and operating mode, and has a bounded recovery interval. An independent optical reference can provide an uncoupled comparison within its own measurement limits.

**Opening uncertainty:** A real moving object, a receiver fault, and a reference-system effect are all plausible. The game does not label the node as the cause in the player’s contact list.

## A.2 Evidence and intervention

A passive optical track and an active ranging track disagree during particular cycles. An independent receiver repeats some but not all of the discrepancy. Isolating a shared reference path changes the effect. A changed observation angle reveals a spatial relationship to an apparently unimportant structure.

The player can compare instruments, request installation logs, reposition Meridian, isolate a receiver, deploy an unoccupied probe, or propose a pause in active field operations. Each action uses ordinary game systems and produces results from the cause.

A survey vessel waiting to depart provides a social constraint. Its operator needs reliable information, not a universal persuasion check. Share evidence and explain a safer procedure, request a delay, or accept that the departure will proceed under an explicitly documented risk assessment.

## A.3 Outcomes

A cautious outcome establishes a safe operating procedure without identifying the infrastructure. A stronger scientific outcome documents the coupling and supplies a useful reference dataset. A contact-oriented outcome identifies a structured response that later supports communication.

A poor but survivable outcome loses an unoccupied probe or damages trust through unsupported claims. Withdrawal remains valid. No occupied shuttle is secretly launched because the player spent time reading a manual while paused.

Afterward, a crew conversation refers to the player’s actual decision. The scientific library stores the supported finding and its remaining uncertainty. A later encounter can recognize the instrument procedure without assuming the player understood the Continuance.

## A.4 Reviewed replay variants

A second instance in the encounter family may instead involve a conventional shared-reference fault. A third may involve signal saturation from nearby traffic. These are separately authored causal configurations with distinguishing evidence, not arbitrary switches activated after the player chooses a test.

The story-anchor instance uses the Continuance cause and remains stable within that campaign. Generic family instances can use the other causes, preventing the opening symptom from always identifying the answer.

For testing, include seeds with all required equipment available, an independent receiver already reserved, a cooperative installation, and a partner unwilling to delay. Validate safe alternatives rather than requiring every seed to yield the best scientific outcome.

# Appendix B. Content and save contracts

## B.1 Encounter blueprint

The following is conceptual schema guidance, not an implemented scripting language. Named effects and predicates must exist in a versioned registry before content can use them.

```yaml
id: encounter.reference_disagreement
version: 1
kind: systemic_family
required_capabilities:
  - sensor.passive_track
  - sensor.active_range
  - operations.reserve_instrument
eligibility:
  location_role: survey_installation
  no_conflicting_major_incident: true
roles:
  requesting_party: installation_operator
  optional_party: departing_survey_vessel
cause_selection:
  commit_once: true
  variants:
    - reference_node_coupling
    - shared_reference_fault
    - receiver_saturation
validation:
  distinguishable_under_supported_conditions: true
  safe_exit_required: true
  prerequisite_ids_resolve: true
resolutions:
  - safe_procedure_established
  - cause_supported_by_evidence
  - investigation_referred
  - withdrawn_with_record
follow_up:
  preserve_evidence: true
  record_commitments: true
  debrief_key: debrief.reference_disagreement
```

The resolved encounter instance stores the selected cause, parameters, assigned entities, evidence records, current tasks, and consequences. It does not rerun selection when loaded.

## B.2 Save envelope

A production schema should define types, limits, validation, migrations, and canonical checksum serialization. A conceptual envelope is:

```text
campaignId, revisionId, parentRevisionId
schemaVersion, simulationVersion, contentManifest
simulationTick, lastAppliedCommandSequence
randomStreamStates, schedulerState
worldState, knowledgeState, activeEncounterState
playerState, crewState, commitments, evidenceIndex
payloadChecksum, createdAt, deviceId
```

The timestamp is descriptive, not conflict authority. A content manifest identifies immutable versions or hashes required to interpret the saved state. Large trace archives may be separate indexed records, provided export and sync include all records needed to resume and understand an active investigation.

## B.3 Recommended documentation set

Keep this overview alongside a science bible, a UI design system, architecture decisions, content authoring guidance, a save compatibility policy, and a supported-device test matrix. These can begin as short Markdown files rather than a documentation platform.

# Appendix C. Requirement traceability and decision register

## C.1 Baseline requirement checks

| ID | Requirement | Primary verification |
|---|---|---|
| G-01 | Instruments derive observations from shared state. | Same scenario through player, NPC, and headless tests. |
| G-02 | Scientific rules remain stable across variants. | Canon fixtures and cross-encounter regression tests. |
| G-03 | Core campaign is fully playable on a phone. | Physical-device end-to-end playthrough. |
| G-04 | Quiet shipboard life is optional but meaningful. | Vertical-slice observation and player interviews. |
| G-05 | Routine work is automated or delegable. | No mandatory repetitive upkeep in campaign review. |
| A-01 | Simulation is independent of presentation. | Headless runner without browser or renderer imports. |
| A-02 | Save/load preserves active investigations. | Mid-task round trips and migration fixtures. |
| A-03 | Offline operation is explicit and testable. | Cached-pack airplane-mode workflow. |
| A-04 | Cross-device divergence never silently overwrites. | Two-device offline branch and failed-upload tests. |
| A-05 | Content additions declare capability requirements. | Schema, reference, and scenario validation. |
| A-06 | Hidden causes do not leak into ordinary views. | Projection and dialogue permission tests. |
| A-07 | Updates preserve a recoverable campaign. | Upgrade, failed migration, and rollback exercises. |

## C.2 Initial architecture decisions

**ADR-001:** One TypeScript application with a renderer-independent domain. Revisit only for a demonstrated platform or performance limitation.

**ADR-002:** Local authoritative simulation in a dedicated worker, not a cloud-hosted universe. Revisit for an explicitly approved multiplayer product.

**ADR-003:** HTML-based essential consoles with Three.js environments. Revisit individual widgets for a measured interaction benefit, not visual uniformity alone.

**ADR-004:** Snapshot-based persistence plus a bounded diagnostic command journal. Full event sourcing is not required.

**ADR-005:** Immutable cloud save revisions with atomic head updates and explicit branch conflicts. No automatic merge of world histories.

**ADR-006:** Bounded encounter families plus authored anchors. No universal procedural story generator in the first release.

**ADR-007:** Science and engineering first; orbital support before direct away exploration. Expansion requires a passed core-experience gate.

**ADR-008:** Simulation stops while the user is away. Offline elapsed real time has no campaign consequences by default.

**Revision history:** Version 0.1 establishes the proposed fiction, gameplay, bounded release scope, local-first web architecture, content contracts, and development gates. No performance measurements, implementation results, legal clearance, or production estimates are claimed.

# Appendix D. Technical references

Sources checked December 22, 2026. These support platform behavior and technical constraints; the setting, mechanics, numerical budgets, and architecture choices are proposed design work. Verify documentation again when pinning dependencies or changing supported browsers.

**R1. Three.js: WebGLRenderer.** WebGL 2 requirement and renderer capabilities.
https://threejs.org/docs/pages/WebGLRenderer

**R2. MDN: Web Workers API.** Worker execution, messaging, and document-access boundary.
https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API

**R3. MDN: IndexedDB API.** Asynchronous structured storage and transactions.
https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API

**R4. MDN: The structured clone algorithm.** Supported message/storage values and serialization limitations.
https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm

**R5. MDN: Storage quotas and eviction criteria; StorageManager.persist().** Quotas, eviction, and conditional persistence requests.
https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist

**R6. web.dev: Service workers; Assets and data.** Offline request handling, asset preparation, and worker lifecycle.
https://web.dev/learn/pwa/service-workers
https://web.dev/learn/pwa/assets-and-data

**R7. MDN: Document visibilitychange event.** The hidden transition as a lifecycle signal.
https://developer.mozilla.org/en-US/docs/Web/API/Document/visibilitychange_event

**R8. W3C WAI: Understanding Success Criterion 2.5.8, Target Size (Minimum).** Minimum size, exceptions, and distinction from the enhanced criterion.
https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum

**R9. Three.js: Responsive Design.** Canvas layout and drawing-buffer sizing.
https://threejs.org/manual/pages/responsive.html

**R10. Vite: Getting Started.** Development and production build tooling.
https://vite.dev/guide/

**R11. Vitest: Getting Started.** Testing framework and setup guidance.
https://vitest.dev/guide/

**R12. Playwright: Emulation.** Device parameter, viewport, and touch emulation.
https://playwright.dev/docs/emulation

**R13. Three.js: Cleanup.** Explicit disposal of graphics resources.
https://threejs.org/manual/pages/cleanup.html

**R14. web.dev: The service worker lifecycle.** Update activation, running clients, and version coordination.
https://web.dev/articles/service-worker-lifecycle

**R15. U.S. Copyright Office: What is Copyright?** Distinction between ideas and expression; general background, not clearance of this project.
https://www.copyright.gov/what-is-copyright/

**R16. USPTO: What is a trademark?** Source-identifying names and symbols; general background, not a trademark search.
https://www.uspto.gov/trademarks/basics/what-trademark
