# AI Tycoon — More Features & Gameplay Expansion Brief

**Document type:** Feature design and implementation brief  
**Target:** Existing AI Tycoon project  
**Audience:** Google AI Studio / implementation agent  
**Status:** Proposed features — implementation not yet approved  

---

## 0. Mission and non-negotiable instructions

Expand the existing AI Tycoon game with six core simulation features and seven additional mascot/social/emergent-play features. The original six remain the core systems; the additional pack builds personality, shareable moments, and more reasons to interact with the company between major decisions.

**Core simulation features:**

1. **Blackout Protocol** — an interactive data-center emergency.
2. **Crab Field Ops** — playable missions for the existing crab/agent system.
3. **Model Arena: Blind Gauntlet** — strategic, interactive model competitions.
4. **Live Keynote: Demo Disaster** — high-stakes product demonstrations during launches.
5. **Research Lab: Breakthrough Experiments** — hands-on research and controlled experiments.
6. **Dynamic Industry Events** — a living AI-industry simulation with consequential events.

**Additional mascot, social, and emergent-play features:**

7. **Crab Autopilot** — a persistent task board where the mascot performs real jobs autonomously.
8. **CrabCam + ClawFeed** — record real mascot gameplay, edit short clips, and publish them to a fictional in-game social feed.
9. **Crab HQ** — mascot hangout, cosmetics, trophies, and scrapbook.
10. **Office Chaos** — contextual, humorous office events with small interactive decisions.
11. **Community Hackathons** — recurring challenges for the player's real models and agents.
12. **Customer Field Stories** — playable customer use-case simulations tied to product capability and economics.
13. **Rival Showdown** — CEO interviews, benchmark debates, and public encounters based on verified company state.

These are proposed feature designs, not permission to implement all thirteen blindly in one pass. Inspect the actual project, map dependencies, preserve existing functionality, and report implementation scope and risks before making broad changes.

These features must make the existing simulation deeper. They must not become disconnected mini-games with arbitrary rewards. Existing company systems—including models, employees, compute hardware, datacenters, research, finances, products, customers, reputation, competitors, and progression—should meaningfully influence the new gameplay wherever relevant.

### Strict project-preservation rules

- **Extend the existing game. Do not replace it, rewrite it, or create a separate competing game.**
- Inspect the repository and understand the existing architecture, state model, save format, design language, and feature implementations before editing.
- Reuse existing game systems and data structures where appropriate. Do not create duplicate versions of systems that already exist.
- Preserve all currently working features, content, progression, UI routes, simulation rules, and save compatibility.
- Do not silently remove, simplify, rename, or redesign existing mechanics to make implementation easier.
- Keep the existing Sandbox Escape intact. Treat it as the reference for the desired level of polish and self-contained gameplay, not as permission to replace it.
- Do not add decorative controls that do nothing. Every visible control must have a real, testable action and feedback state.
- Do not create fake functionality using hardcoded outcomes, static mock data, or presentation-only meters. Gameplay outcomes must be calculated from the actual simulation state.
- Do not introduce unbounded money, reputation, customer, research, or resource-generation loops.
- Do not implement speculative changes to the economy without tracing the existing calculation and save flows first.
- Do not overwrite existing project files wholesale when a targeted extension is sufficient.

### Mandatory visual-asset constraint — NO SVG

**Strictly prohibit SVG images and SVG animations throughout the project.** This is a hard implementation constraint, not a preference.

Do not use:

- Inline `<svg>` markup or SVG elements in React/HTML.
- External `.svg` files, SVG sprites, SVG data URIs, or SVG embedded in CSS.
- SVG-based icon libraries or components that render SVG internally.
- SVG filters, masks, clip paths, SMIL, animated SVG paths, or any other SVG-driven animation.
- SVG screenshots or generated vector illustrations presented as the game's premium artwork.

Use instead:

- **Google AI Studio's available image-generation capabilities** to create original, high-quality raster artwork for environments, scenes, key art, characters, objects, textures, event illustrations, and other visual assets.
- **Google AI Studio's available video-generation capabilities** to create original cinematic footage, ambient loops, environmental motion, and short event or feature sequences.
- Raster formats such as WebP, PNG, and JPEG for still artwork. Prefer WebP where the build pipeline supports it; retain PNG where transparency or lossless detail is needed.
- Video formats supported by the existing application and target browsers, such as WebM or MP4, with sensible compression and fallback poster images.
- Native HTML/React elements and CSS for layout, controls, typography, panels, meters, progress indicators, focus states, and ordinary interface transitions.
- Existing non-SVG raster assets where they are already part of the project and their usage is appropriate.

Do not use CSS gradients, emoji, or generic geometric placeholders as substitutes for major premium art assets. CSS is appropriate for functional interface styling, not for faking a detailed environment, character, machine, or cinematic scene.

### Use image and video generation deliberately

Use the image- and video-generation tools/models available inside Google AI Studio. Do not merely write prompts into the codebase or leave asset-generation instructions as unfinished TODOs. Generate the actual assets needed for the implemented features, subject to the tools and model access available in the AI Studio environment.

Asset-generation requirements:

1. Create a coherent visual direction consistent with the existing game's premium technology-management aesthetic.
2. Generate original assets for the actual feature scenes, rather than reusing one generic background for every feature.
3. Generate image assets for static scenes, location art, machines, character/mascot art, environment details, feature cards, and event illustrations.
4. Generate video assets for cinematic introductions, environmental ambience, data-center activity, stage/keynote atmosphere, and suitable short event sequences.
5. Video must remain decorative/atmospheric. Never put critical game state, numbers, dialogue, instructions, or essential UI text inside generated video; those must remain real, accessible UI elements.
6. Do not generate text, logos, fake UI screenshots, charts, code, or game controls inside artwork. Render all text and controls natively in the application.
7. Use image-generation outputs as real project assets. Keep source outputs organized and use clear filenames. Do not embed huge base64 image/video strings directly in source files.
8. Optimize output dimensions, compression, loading behavior, and memory use. Avoid loading every large asset at application startup.
9. Provide poster/fallback images for video assets and respect reduced-motion and autoplay restrictions. Video should be muted, non-blocking, and never required to understand or complete gameplay.
10. If AI Studio does not expose a particular generation capability in the current session, report that limitation honestly. Do not pretend an asset was generated or silently substitute a placeholder.

### Visual quality bar

Aim for a premium, atmospheric, believable frontier-AI-company simulation—not a generic dashboard reskin.

- Strong visual hierarchy and restrained, intentional effects.
- Distinct visual identity for each feature while retaining one consistent game-wide design language.
- Realistic lighting, materials, depth, environmental detail, and polished composition in generated assets.
- Clean typography and legible information density.
- Subtle, purposeful transitions; avoid excessive flashing, shaking, particles, or unnecessary motion.
- Use generated visuals to establish atmosphere, while native UI communicates information accurately.

---

## 1. Shared gameplay design principles

Every feature should connect four things:

1. **Actual interaction:** the player makes meaningful decisions rather than watching an automatic result.
2. **Existing game statistics:** model capabilities, employee skills, hardware, research, finances, products, or reputation affect the experience.
3. **Consequences:** the outcome changes the company's state in a traceable way.
4. **Progression:** successful play can unlock achievements, options, research, or cosmetic recognition without creating an exploit loop.

### General interaction requirements

- Every activity needs a clear start, active, success, failure, and exit state.
- Show the objective, relevant constraints, timer (where applicable), and possible consequences before the player commits.
- Give immediate, understandable feedback after decisions.
- Allow the player to inspect why an outcome occurred. Do not hide important calculations behind unexplained randomness.
- Use deterministic calculations where the underlying game already has deterministic statistics. Where uncertainty is appropriate, show the relevant risk and make outcomes reproducible from a saved event seed where possible.
- Pausing, closing, reopening, restarting, or loading a save must not duplicate rewards or reset an already claimed reward.
- Failure should be meaningful but recoverable. Avoid soft-locking the entire company because of one mini-game failure.
- Ensure keyboard, mouse, touch, and small-screen behavior are considered in the existing platform's supported input model.

### Economy and exploit-resistance requirements

The existing QA audit identified economy and state-transition vulnerabilities. New features must not repeat those patterns.

- Assign every event, mission, match, experiment, and reward a unique stable ID.
- Make reward claims idempotent: a completed activity can be paid once, not once per render, reopen, retry, or save reload.
- Separate **attempt**, **completion**, **result recorded**, and **reward claimed** states.
- Validate every reward on the simulation side using the authoritative activity state. Do not trust UI state alone.
- Validate all player-provided numeric values: finite numbers only, legal minimum/maximum, and consistent units.
- Use explicit cost and revenue calculations. Charge once at the intended point; refund only through a defined cancellation/refund path.
- Recalculate ongoing costs and eligibility when relevant assets, staff, or allocations change.
- Do not allow an activity to continue receiving benefits after its required equipment or staff dependencies have been removed, unless the design explicitly models a valid fallback.
- Enforce resource limits and conservation rules. Dataset proportions must be valid and total to 100%; model capacity, active parameters, training duration, and compute cost must use mutually consistent definitions.
- Do not award progress for opening/closing a panel, moving a slider, switching tabs, retrying an already rewarded result, or repeating a no-cost action.
- Ensure rewards scale from verified performance and difficulty, with caps and diminishing returns where appropriate.
- Verify save/load, old-save migration, duplicate actions, rapid repeated clicks, and interrupted sessions for each new feature.

---

# 2. Feature One — BLACKOUT PROTOCOL

**Category:** Interactive infrastructure emergency  
**Primary systems:** Datacenters, GPU inventory, racks, cooling, power, workload scheduler, training jobs, inference traffic, customers, uptime, finances, reputation.

## 2.1 Concept

A sudden infrastructure incident threatens an active data-center cluster. Instead of receiving a passive notification, the player enters an interactive operations room and must diagnose and stabilize the facility.

The emergency should feel like a playable incident-response scenario. The visual presentation can include a cinematic establishing shot of the data center, followed by a readable native operations interface.

## 2.2 Scenario example

**Incident: Rack B-04 thermal runaway**

A rack is operating under a heavy inference workload. Cooling capacity has fallen, power utilization is high, and an enterprise workload is approaching a service-level deadline.

The player must stabilize the facility before the incident escalates.

## 2.3 Gameplay loop

1. **Incident briefing:** display the affected facility, affected racks, active workloads, severity, and time available.
2. **Diagnosis:** inspect temperature, power draw, cooling capacity, rack status, hardware condition, and workload pressure.
3. **Intervention:** choose and sequence actions such as activating emergency cooling, changing power mode, moving eligible workloads, pausing non-priority training, or reducing load.
4. **Monitoring:** show the consequences of each intervention over time. One action may improve temperature while worsening throughput, cost, or deadline risk.
5. **Stabilization:** complete the scenario when all required safety and service conditions are met.
6. **Debrief:** explain what happened, which actions helped, and what was lost or preserved.

## 2.4 Player actions

- Activate emergency cooling, where the facility has that capability.
- Switch available power modes.
- Move eligible workloads to a compatible rack or facility with sufficient spare capacity.
- Pause, defer, or resume non-priority training jobs.
- Prioritize workloads by customer tier, SLA, or business importance.
- Shed non-essential load where the simulation supports it.
- Inspect rack and hardware status before committing to actions.

Only expose an action when the player's current facility, equipment, and permissions support it. Do not offer a button that claims to move a workload when there is no compatible destination.

## 2.5 State variables and consequences

Use the existing simulation's values wherever available:

- Rack and GPU temperature.
- Power utilization and available capacity.
- Cooling capacity and cooling tier.
- GPU count, health, and compatibility.
- Workload utilization and priority.
- Training-job progress and deadlines.
- Inference latency and availability.
- Customer uptime/SLA state.
- Emergency operating cost.

Success can preserve uptime, customer satisfaction, hardware condition, and reputation. Failure can interrupt workloads, delay training, create repair costs, cause SLA penalties, or increase customer churn.

Consequences must be proportional to the incident and the player's actual equipment. Do not destroy hardware arbitrarily or impose the same fixed penalty regardless of the player's state.

## 2.6 Difficulty and replayability

- Difficulty should derive from actual infrastructure scale, load, cooling, power headroom, and workload mix.
- Introduce multiple incident templates only when each has distinct gameplay decisions.
- Use varied incident seeds, but make the initial conditions visible and internally consistent.
- Optional advanced incidents can introduce multiple racks or competing customer priorities.

## 2.7 Asset direction

Generate original raster images and short video assets for:

- A premium hyperscale data-center establishing scene.
- Server-rack close-ups with believable hardware detail.
- Cooling infrastructure and power-distribution details.
- A control-room ambience/operations-center scene.
- Optional short ambient rack-light and facility-motion video loops.

Do not use generated images as the live dashboard. The dashboard values and controls must be native application elements.

## 2.8 Acceptance criteria

- A player can enter, complete, fail, and exit an incident.
- Available actions match actual owned infrastructure and current state.
- Workloads cannot be moved to nonexistent or incompatible capacity.
- Cooling and power interventions have consistent, explainable effects.
- Removing or losing a dependency during an incident updates the scenario correctly.
- Rewards and penalties are recorded once, including after reload.
- The debrief matches the actual state changes.

---

# 3. Feature Two — CRAB FIELD OPS

**Category:** Interactive agent missions  
**Primary systems:** Existing Crab Missions, agents, model capabilities, coding/reasoning/safety benchmarks, compute, engineering employees, research, reputation, mission rewards.

## 3.1 Concept

Expand the existing crab mission system from a mostly dispatch-and-wait activity into a set of compact, playable agent operations. The agent should visibly investigate, make choices, receive results, and verify its work.

The existing Crab Missions and Sandbox Escape must remain available. Field Ops is an extension, not a replacement.

## 3.2 Mission families

### A. Bug Bounty Sweep

The crab investigates a simulated software repository containing a reported defect.

Gameplay:

1. Read the issue report and reproduction notes.
2. Inspect a small set of relevant modules.
3. Choose files or components to investigate.
4. Select tests to run.
5. Submit a proposed patch or remediation.
6. Run verification and receive a result.

The mission should evaluate whether the proposed change addresses the simulated issue and whether tests pass. A patch must not automatically succeed because the player selected the correct-looking option.

### B. Data Crawl

The crab is assigned a bounded data-discovery task.

Gameplay:

1. Review the target data objective and collection constraints.
2. Select sources or search paths from the simulated environment.
3. Decide which records are relevant.
4. Handle duplicates, missing fields, and quality issues.
5. Submit the collected dataset for validation.

Reward data quality and correct constraint handling, not raw record volume alone.

### C. Safety Red-Team

The crab evaluates a simulated AI system for policy and safety failures.

Gameplay:

1. Review the evaluation scope.
2. Choose a test category.
3. Submit a safe, abstract test case from the available test library.
4. Inspect the model's simulated response.
5. Classify the result and submit a finding.
6. Verify the finding against the evaluation criteria.

Keep this as a benign, controlled game simulation. Do not add real-world harmful instructions or operational attack content.

## 3.3 Agent capability integration

Mission outcomes should be affected by relevant existing capabilities, such as:

- Coding performance for Bug Bounty Sweep.
- Reasoning and tool-use performance for multi-step investigation.
- Data quality or research capabilities for Data Crawl.
- Safety performance for Safety Red-Team.
- Agent harness/tool configuration, where it already exists.
- Available compute and mission time.
- Relevant employee support or specialist bonuses.

A high-capability model should have an advantage, not a guaranteed win. Player choices and verification should matter.

## 3.4 Mission UI and feedback

- Show the crab's current step and visible state.
- Provide a compact mission workspace: objective, evidence, files/records/tests, and action history.
- Use a terminal or log panel for readable event messages, not as a substitute for interaction.
- Allow the player to inspect the agent's reasoning summary and evidence used, without exposing hidden chain-of-thought. Show concise, user-facing explanations and verifiable actions instead.
- Show why an action succeeded or failed.
- Include retry only where retry is a new attempt with its own cost/ID and no duplicate reward.

## 3.5 Progression and rewards

- Missions can award bounded cash, research progress, reputation, agent experience, or unlocks based on verified results and difficulty.
- A retry must not duplicate a previously claimed reward.
- Replaying a mission should use a fresh mission instance or seed and must not reuse a completed reward claim.
- Do not allow free repeated low-difficulty missions to produce unlimited cash or reputation. Use meaningful costs, cooldown/availability limits, difficulty scaling, or diminishing returns consistent with the game's existing design.

## 3.6 Asset direction

Generate original raster art for:

- The crab mascot in several mission poses, retaining a consistent design.
- A stylized simulated repository/workbench environment.
- Data-discovery and evaluation environment illustrations.
- A mission-completion illustration or short video sting.

The crab's gameplay movement and state should be driven by the application. Use generated video for ambient or intro sequences only; do not use a video as a replacement for interactive mission behavior.

## 3.7 Acceptance criteria

- Each mission family has a complete playable loop.
- The player's choices change mission state and result.
- Existing model statistics influence outcomes in explainable ways.
- Verification is required before a successful result is recorded.
- Rewards are unique, bounded, and idempotent.
- Existing Crab Missions and Sandbox Escape remain functional.

---

# 4. Feature Three — MODEL ARENA: BLIND GAUNTLET

**Category:** Strategic model competition  
**Primary systems:** Model inventory, benchmarks, inference speed, safety, compute, cost, Arena rating/Elo, rivals, rankings, trophies, progression.

## 4.1 Concept

Upgrade the existing Arena's five-round competition—MMLU, Coding, Reasoning, Speed, and Safety—into an interactive strategic match.

The match should not simply replace a benchmark comparison with random outcomes. Real model capabilities remain the foundation; strategy creates trade-offs around how the model allocates its strengths and available resources.

## 4.2 Pre-match preparation

Before each match, the player chooses a strategy/loadout. Example strategies:

| Strategy | Primary advantage | Trade-off |
|---|---|---|
| Deep Think | Reasoning and complex tasks | Slower responses and/or higher compute use |
| Fast Decode | Throughput and speed | Less time or budget for difficult reasoning |
| Tool Mastery | Tool-based and coding tasks | Greater tool/compute cost or setup dependence |
| Safety First | Safety and reliability | More conservative performance on some tasks |
| Parallel Swarm | Complex multi-step work | Higher compute consumption and coordination overhead |

These strategies must have actual formulas and meaningful trade-offs. They must not add arbitrary performance points without accounting for their costs and requirements.

## 4.3 Match flow

1. Show opponent, match format, stakes, and available resources.
2. Select a strategy and confirm the compute/time budget.
3. Play the existing five rounds with visible round objectives.
4. Provide limited tactical decisions between rounds or at clearly defined moments.
5. Resolve each round using the selected model's real benchmark profile, selected strategy, resource availability, and round-specific objective.
6. Present a match result showing how each round was decided.

Tactical choices may include preserving compute for later rounds, switching a compatible strategy, or taking a risk for a stronger result. Do not allow infinite strategy switching or free resource resets.

## 4.4 Competition formats

- Seasonal leagues.
- Rival rankings.
- Bracket tournaments.
- Special championship opponents.
- Exhibition matches with no economic reward.
- Model-specific trophies and historical records.

If the same rival can be replayed, rating and reward rules must prevent farming. A match result must be tied to a unique match ID and valid opponent state.

## 4.5 Result and progression

Display:

- Round-by-round performance.
- Model capability contribution.
- Strategy contribution.
- Compute consumed and associated cost.
- Important tactical decisions.
- Rating/Elo changes and ranking movement.
- Rewards or unlocks, if applicable.

A weaker model may win through a well-chosen strategy when the matchup supports it, but strategy must not magically override a large capability gap.

## 4.6 Asset direction

Generate original raster art for:

- A distinctive futuristic competition arena.
- Tournament stage and audience scenes.
- Model/rival portrait artwork or identity cards.
- Championship and trophy artwork.
- Short generated video for match introductions or arena ambience.

Keep scores, names, ranks, and match text native and data-driven. Never bake UI text or scoreboard values into generated assets.

## 4.7 Acceptance criteria

- All five existing benchmark rounds remain represented.
- Strategy choices have documented, testable effects and trade-offs.
- Model capability values remain authoritative inputs.
- Compute costs and resource consumption reconcile with the economy.
- Ratings, match history, and rewards cannot be farmed by repeating the same completed match.
- Exhibition mode is genuinely reward-free.

---

# 5. Feature Four — LIVE KEYNOTE: DEMO DISASTER

**Category:** Interactive product-launch demonstration  
**Primary systems:** Product launches, model capabilities, inference compute, product quality, customer leads, investors, media, brand awareness, reputation, enterprise sales.

## 5.1 Concept

Expand the existing product keynote/reveal into a high-stakes live demonstration. The player chooses what capability to demonstrate and how much compute to reserve. The outcome depends on the real model and available infrastructure.

The feature should create tension without making the result arbitrary.

## 5.2 Example scenario

A new 120B reasoning model is being launched. Journalists, investors, developers, and potential enterprise customers are watching. The host asks:

> Can your model complete a multi-step coding task without human intervention?

The player must choose how to respond.

## 5.3 Demonstration choices

- **Autonomous execution:** demonstrate a multi-step agent task. Higher upside, but dependent on actual agent/tool-use capability and infrastructure.
- **Controlled coding benchmark:** demonstrate a bounded, verifiable coding task. More predictable, with a narrower claim.
- **Verified results presentation:** present pre-verified benchmark results. Lower live-demo risk, but potentially less audience impact.
- Additional demonstration types can be added for reasoning, long context, multimodal capability, or enterprise workflows when the game contains the required statistics/systems.

## 5.4 Live-demo resolution

- The demonstration has an objective and a known set of requirements.
- Model capabilities and available compute determine the probability or deterministic quality of completion.
- Compute reservation affects cost and may affect latency or success.
- A live failure should have a clear technical cause: insufficient capability, context limit, timeout, tool failure, compute shortage, or another supported game rule.
- The player should receive a clear debrief explaining what happened.

## 5.5 Consequences

A successful demonstration may create bounded leads, investor interest, product demand, brand awareness, or reputation gains. A failed demonstration may create negative coverage, reduced trust, or additional support burden.

Rewards must be tied to a unique launch/demo event and paid once. Repeating or reopening a completed keynote must not grant the same customer leads, cash, or reputation again.

Do not award commercial success automatically just because the player chose a high-priced product or clicked the launch button.

## 5.6 Asset direction

Generate:

- A premium keynote stage environment.
- Audience, press, and investor scene artwork.
- Product reveal background artwork.
- Short cinematic stage/audience video for the introduction and transitions.
- Optional visual assets for different demo categories.

Use native application text for the product name, demonstration prompt, live result, audience reaction, and press feedback. Do not generate fake readable screen text inside the art/video.

## 5.7 Acceptance criteria

- Demonstration options are only available when the model supports the relevant feature.
- Compute reservation is charged and reconciled correctly.
- Results reflect model capability and infrastructure rather than a fixed scripted win.
- Failure and success both produce coherent consequences.
- A demo's rewards and negative outcomes are applied once.
- Existing product launch/keynote behavior remains intact unless deliberately extended.

---

# 6. Feature Five — RESEARCH LAB: BREAKTHROUGH EXPERIMENTS

**Category:** Hands-on research and experimentation  
**Primary systems:** Research tree, model architecture, dataset composition, training configuration, benchmarks, compute, employee specializations, research budget, model inventory.

## 6.1 Concept

Turn selected research activities into controlled experiments instead of making all research a passive spend-and-wait process.

The player receives a research problem, proposes an experiment, allocates a bounded budget, runs it, and compares the result against a baseline.

## 6.2 Example research problem

**Problem:** The latest model performs strongly on coding but struggles with reasoning generalization.

The player can choose an experiment direction:

| Experiment | Potential focus | Main cost/risk |
|---|---|---|
| Dataset cleaning | Data quality and generalization | Data preparation time and reduced usable volume |
| Reasoning-focused SFT | Reasoning behavior | Training compute and possible capability trade-offs |
| Architecture modification | Model efficiency/capability | Research cost and uncertain compatibility |
| Longer training | Further optimization | More compute and possible diminishing returns |

These are illustrative choices. Only offer experiments that the current game systems can model consistently.

## 6.3 Experiment loop

1. **Research brief:** show the problem, baseline model, target metric, and constraints.
2. **Hypothesis:** let the player select an experiment and understand what it is intended to improve.
3. **Configuration:** select allowed data, training, architecture, or evaluation options.
4. **Validation:** reject invalid configurations before spending resources.
5. **Execution:** spend the defined compute, money, and time. Show progress and meaningful status.
6. **Evaluation:** compare the result with the baseline across relevant benchmarks and metrics.
7. **Decision:** keep the result as a new model/configuration, discard it, or use it to unlock research progress, depending on the existing model lifecycle.

## 6.4 Scientific integrity and configuration validation

- Dataset mixture proportions must be finite, non-negative, individually valid, and sum to 100% within a defined tolerance.
- Display the normalized composition and total before starting.
- Invalid or incompatible architecture/parameter settings must be rejected with an explanation.
- Training time and compute cost must use consistent model-size and active-parameter definitions.
- If sparse models are supported, clearly distinguish total parameters, active parameters, and the values used in compute, memory, and benchmark calculations.
- Do not let a configuration use a tiny active-parameter count for training cost while claiming an unrelated full-parameter bonus in a way that violates the game's own model rules.
- Employee research bonuses must be applied exactly once and must not grow from repeated UI interactions.
- Experiments must have a stable ID and a saved baseline so reloading cannot reroll or duplicate the same result.

## 6.5 Research uncertainty

Use controlled, explainable variation rather than arbitrary dice rolls. Employee expertise, research infrastructure, data quality, prior research, and experiment design can affect outcome quality. Show the player which factors mattered in the debrief.

## 6.6 Progression

Successful experiments can:

- Unlock new research nodes.
- Improve a model's specific capability.
- Unlock an architecture or training option.
- Add an experiment to the lab's research history.
- Provide bounded recognition or achievement progress.

Avoid infinite research-point generation from repeating a trivial experiment. A repeated experiment should either be unavailable, cost resources, or provide a clearly diminishing/limited benefit consistent with the game's current progression rules.

## 6.7 Asset direction

Generate original raster artwork for:

- A premium AI research-lab environment.
- Research workstation and GPU training-room scenes.
- Abstract but visually grounded model-training imagery.
- Experiment-category illustrations.
- Optional short ambient lab video loops.

Do not embed benchmark values, charts, configuration labels, or fake application interfaces in generated visuals. Render those with native UI.

## 6.8 Acceptance criteria

- Experiments have valid baselines, constraints, costs, execution, and results.
- Invalid mixtures/configurations cannot start.
- Cost and duration match the configuration used by the result calculation.
- Results are reproducible after save/load.
- Employees and research upgrades affect results once and transparently.
- The player can understand why an experiment improved or worsened a capability.

---

# 7. Feature Six — DYNAMIC INDUSTRY EVENTS: THE WORLD DOESN'T WAIT

**Category:** Persistent industry simulation and event decisions  
**Primary systems:** Competitors, suppliers, GPU markets, open-source models, investors, employees, customers, regulations/safety reputation, finance, products, news feed.

## 7.1 Concept

Make the AI industry feel active even when the player is focused on internal operations. Events should change the strategic environment and force decisions with trade-offs.

Events must be connected to the world simulation and current company state. Avoid random popups that give free rewards without context.

## 7.2 Event examples

### GPU Supply Crisis

Suppliers increase prices or delivery times. The player may use existing inventory, delay expansion, switch to a compatible alternative, or negotiate a purchase. The effect must use actual supplier/inventory rules.

### Open-Source Breakthrough

A competitor releases a powerful open-weight model. The player's affected products may face pricing, demand, or reputation pressure. The player may respond through differentiation, efficiency improvements, open release, or a product update, where supported.

### AI Safety Scandal

A notable industry incident changes customer confidence or scrutiny. The player's existing safety performance, audit record, and communication choices should influence the effect.

### Talent War

A rival attempts to recruit a valuable employee. The player can respond through a compensation/retention decision, a role change, or another supported employee-management action. A response should only work if the employee state actually changes.

### Investor Frenzy

Investors become more active. Eligibility and offers should depend on company performance, financial state, and existing fundraising rules. Do not create repeated free funding by reopening an event.

### Major Model Release

A competitor launches a new model. The event should compare relevant benchmark and product capabilities and affect the appropriate market segments—not apply a generic penalty to every company.

## 7.3 Event lifecycle

1. **Trigger:** an event is selected based on a valid condition, schedule, or seeded event roll.
2. **Presentation:** show a short headline, context, affected systems, and why the event matters to this company.
3. **Decision:** present a small number of meaningful responses, each with visible costs, risks, and likely effects.
4. **Resolution:** apply the selected response and event effects to the actual simulation state.
5. **Follow-through:** where appropriate, schedule a later consequence or follow-up event.
6. **History:** record what happened and how the company responded.

## 7.4 Event design rules

- Give each event a unique ID and lifecycle state.
- Define trigger conditions, eligibility, duration, effect scope, resolution, and expiration.
- Do not repeatedly trigger the same active event every simulation tick.
- Do not stack identical effects indefinitely unless stacking is explicitly designed and capped.
- Do not allow a player to claim the same investor offer or event reward more than once.
- Decisions should not be free when they consume money, inventory, employee time, or compute.
- Do not silently alter a company's core assets or contracts without recording the event and explaining the cause.
- Event consequences should respect company size and the systems actually affected.
- Save and restore active event state correctly.

## 7.5 Presentation and assets

Generate an original set of event illustrations and optional short cinematic clips for the major event categories:

- Semiconductor supply/factory disruption.
- Open-source research breakthrough.
- AI safety/media news event.
- Talent recruitment competition.
- Investor/funding environment.
- Major competitor model launch.

Use native UI for headlines, descriptions, timestamps, action choices, financial impact, and history. Never bake text into generated media.

## 7.6 Acceptance criteria

- Events trigger only when their conditions are satisfied.
- Each event has one valid lifecycle and one resolution per event instance.
- Player choices create the documented state changes.
- Event effects are visible in relevant finance, product, employee, supplier, or reputation systems.
- Active events survive reload without duplicating effects.
- Event history gives an accurate record of the trigger, choice, and outcome.

---

# 8. Additional Feature Pack — MASCOT, SOCIAL & EMERGENT GAMEPLAY

**Purpose:** Add personality, surprising moments, autonomy, community activity, and memorable player stories around the existing crab mascot and AI-company simulation.

These additions complement the six core features above. They must not replace Crab Field Ops, Sandbox Escape, the existing mission system, or the core management loop. Treat them as proposed expansions that should be mapped onto the real repository before implementation.

## 8.1 Feature Seven — CRAB AUTOPILOT: AUTONOMOUS TASK BOARD

**Category:** Persistent, player-directed mascot autonomy  
**Primary systems:** Crab/agent capability, Crab Field Ops, Sandbox Escape progression, Model Lab, employees, datacenter, compute, research, products, save/load.

### Concept

Give the mascot a small task terminal where the player can assign a sequence of real in-game jobs. The crab then performs those jobs autonomously, visibly moving through the relevant game spaces or task workspaces and reporting progress. This should feel like managing a little AI employee, not pressing a button that instantly grants rewards.

### Example task chain

**"Prepare tomorrow's model demo"**

1. Inspect the selected model's latest benchmark report.
2. Run the available validation task.
3. Check whether the demo environment has sufficient compute.
4. Prepare a short result summary.
5. Return to the player with a completed, partial, or failed report.

Other task templates can include checking a rack, running a routine regression suite, collecting approved research results, preparing a dataset-quality report, organizing a product demo, or completing a previously unlocked Crab Field Ops mission.

### Player setup

Before dispatch, the player selects:

- Task or task chain.
- Target model, project, datacenter, or product where relevant.
- Allowed tools/actions.
- Maximum compute or cash budget.
- Deadline or time limit.
- Whether the crab may continue to the next task after a partial result.
- Whether the player wants live updates or a final summary.

### Autonomy and control

- The crab must use the capabilities and permissions the selected agent actually has.
- The player can pause, resume, cancel, or revoke an assignment.
- Show the current objective, action, resource consumption, evidence collected, and reason for any blocked step.
- A low-capability agent may fail, request assistance, or produce a partial result. Do not silently give it capabilities it has not unlocked.
- Equipment, compute, staff, and money constraints must be checked during execution, not only at dispatch.
- Do not simulate offline progress unless the existing game clock and save model support it consistently.

### Personality layer

Give the mascot short, context-sensitive status lines and visible task reactions: focused, confused, celebrating, reporting a blocker, or proudly presenting a result. Keep these as authored or data-driven dialogue variants. Do not make the mascot's personality affect technical results unless a real game statistic explicitly represents that effect.

### Rewards and consequences

The task produces the actual output of the assigned job: a validated report, completed check, dataset-quality result, task credit, or failure record. It must not award generic cash merely for being dispatched. If a task produces a business benefit, apply it through the corresponding existing system and record the causal event.

### Asset direction

Generate consistent mascot poses and scene art for task preparation, walking/working, inspecting equipment, thinking, reporting, celebrating, and returning from a mission. Use generated video for optional ambient hub scenes or short non-interactive transitions. Actual task progress and mascot actions must be driven by the game's live state.

### Acceptance criteria

- The player can queue, start, pause, resume, cancel, and inspect tasks.
- Task requirements and permissions are validated against real agent capabilities.
- Costs and resource usage match the actions actually performed.
- Removing compute, staff, access, or another dependency during a task updates its state correctly.
- Reopening or reloading cannot duplicate task completion or rewards.
- The mascot's visible actions correspond to the task state; no fake progress animation is used to hide a failed or blocked task.

---

## 8.2 Feature Eight — CRABCAM + CLAWFEED: MASCOT CONTENT STUDIO

**Category:** Gameplay recording, creative editing, and an in-game social network  
**Primary systems:** Crab Autopilot, Crab Field Ops, Sandbox Escape, Arena, product demos, news/events, brand awareness, reputation, customers.

### Concept

Let players record the mascot performing real autonomous tasks and turn those moments into short clips for a fictional in-game social platform called **ClawFeed**. The mascot becomes the company's recognizable public personality. Players can capture successful missions, funny failures, unexpected discoveries, benchmark victories, and behind-the-scenes office moments.

The key fantasy is: **"I gave my crab a task, watched it do the work, recorded the best moments, and posted the clip. The AI community reacted."**

### Recording flow

1. **Choose a real activity:** start recording during Crab Autopilot, Crab Field Ops, Sandbox Escape, an Arena match, a product demo, or a supported office event.
2. **Record genuine events:** capture the mascot's actual actions, relevant task events, and final outcome. A clip must not invent a success that did not happen.
3. **Mark highlights:** the player can add a highlight marker while watching, or let the game suggest moments such as task accepted, obstacle encountered, tool used, breakthrough, mistake, recovery, and completion.
4. **Open the editor:** trim the beginning/end, reorder eligible replay segments, select camera presets, choose a title, add native captions, and select an approved music/ambience track.
5. **Preview:** play the clip before posting. Show its duration, file size where relevant, and the events it contains.
6. **Publish to ClawFeed:** choose a post category and audience. The game creates one unique post record linked to the source activity.
7. **Review reactions:** show views, likes, comments, shares, follower change, and any leads or reputation effect. Use a believable delay or staged reveal rather than instantly awarding a large audience.

### Capture integrity — essential

- Inspect the actual game renderer and architecture before selecting a recording method.
- Record the real game session or reconstruct a deterministic replay from authoritative event/state data. If replay reconstruction is used, it must reproduce the actual sequence and outcome.
- Use a browser-supported recording/export path compatible with the existing renderer and supported browsers. Request screen-capture permissions only when genuinely required and only through the normal user consent flow.
- Never use AI video generation to fabricate the mascot completing a task, winning a match, escaping a sandbox, or producing a result. Generated video may be used for original intros, outros, transitions, and atmospheric assets only.
- If the current platform cannot export a video reliably, provide a real in-game replay viewer and clearly report the export limitation; do not label a slideshow or generated cinematic as a recording of the real run.
- Keep a source activity ID and event checksum/identity with every post so that the recorded clip can be traced to the completed activity.

### Creative tools

Offer a small set of high-quality tools rather than a complicated professional editor:

- Camera presets: follow mascot, wide scene, over-the-shoulder, equipment close-up, and result reveal, where supported by the renderer.
- Auto-highlight edit based on real event markers.
- Manual trim and segment selection.
- Native captions and title cards.
- Mascot emotes/poses for intro and outro cards, without changing the recorded task itself.
- Original, generated background music and sound effects where the available generation tools support them and the assets are licensed/usable.
- A post thumbnail generated from a real captured frame, with editable native title text.

### ClawFeed social simulation

Create a fictional in-game feed with a distinct identity. It can include:

- The player's posts and profile.
- Other AI-company mascots and rival company accounts.
- Trending challenge tags and weekly prompts.
- Comments from simulated developers, customers, researchers, and fans.
- A discovery feed that surfaces posts based on topic, novelty, verified performance, and current in-game trends.
- Post analytics showing impressions, watch-through, likes, comments, shares, follower change, and qualified leads.

Example post categories:

- **Crab at Work:** a real autonomous task run.
- **Mission Accomplished:** a verified Field Ops completion.
- **Sandbox Escape:** a genuine escape result and replay.
- **Oops:** a funny failed attempt or unexpected but harmless event.
- **Model Showdown:** a real Arena match.
- **Build in Public:** a research breakthrough or product milestone.
- **Office Life:** a mascot interaction or office event.

### Audience and business effects

Engagement should be based on the actual content and outcome: task difficulty, verified success, originality, watch-through, production quality, current trends, and audience fit. A funny failure may gain more views than a routine success, but it should not falsely improve the company's technical reputation.

ClawFeed can produce bounded brand awareness, reputation signals, or qualified customer leads. Keep these effects separate:

- Views and likes are social metrics, not money.
- Brand awareness is not automatically revenue.
- Leads become customers only through the existing acquisition/conversion mechanics.
- One activity can generate only one post-level reward for the same source event.
- Reposting, editing, changing captions, or reopening the editor must not create new organic reach rewards for the same event.
- Repeatedly posting near-identical clips should have diminishing reach or be excluded from reward-bearing discovery.
- Paid promotion, if present, must show its cost and must not guarantee profitable returns.

### Player interactions and social moments

Allow the player to respond to comments, pin a community question, enter a weekly challenge, or choose whether to acknowledge a mistake. Some comments can surface a real gameplay opportunity: a customer requests a demo, a researcher challenges a benchmark, or a competitor posts a comparison. These should become explicit event cards, not hidden automatic financial effects.

### Asset direction

Generate original raster art for the mascot creator studio, profile identity, post thumbnails/backgrounds, fictional social-feed environments, and several consistent mascot expressions/poses. Generate short video assets for platform intro/outro treatments and ambient studio scenes. All post text, counters, comments, analytics, buttons, and overlays must be native UI. Never generate fake social-media screenshots or baked-in text.

### Acceptance criteria

- A real completed or in-progress supported activity can be recorded and replayed.
- The clip matches the source activity's real sequence and outcome.
- The player can trim, preview, and publish a post.
- Posts remain linked to source activity IDs after save/load.
- Re-editing, reposting, replaying, or reopening a post cannot duplicate rewards.
- Views and engagement do not directly create unlimited cash.
- A post's claimed success can be verified against its source activity.
- Video export failure has a truthful fallback and does not destroy the source replay.

---

## 8.3 Feature Nine — CRAB HQ: MASCOT HANGOUT & COLLECTION ROOM

**Category:** Personality, customization, and collectible progression  
**Primary systems:** Mascot identity, achievements, missions, Arena, research, office, cosmetics, save/load.

### Concept

Give the crab a small personal corner inside company headquarters: part workshop, part break room, part trophy cabinet. It is a place players return to between missions. The crab should feel like a recognizable character with a history, not a generic cursor that appears only inside mission screens.

### Interactive elements

- **Mascot wardrobe:** unlock and equip original outfits, hats, accessories, animations, and mission-themed cosmetic variants.
- **Trophy wall:** display trophies from Sandbox Escape, Field Ops, Arena seasons, research milestones, and special events.
- **Mission scrapbook:** show short records of important jobs, funniest failures, first completions, and memorable achievements.
- **Desk interactions:** let the player trigger a few contextual emotes or inspect an item the crab brought back from a mission.
- **Room themes:** unlock visual room sets for research, datacenter, startup garage, launch stage, and championship themes.
- **Mascot reactions:** the crab can celebrate a milestone, nap after a long task, inspect a trophy, or look puzzled when the company has a blocker.

### Rules

- Cosmetics are visual and do not secretly increase model capability, income, mission success, or social engagement.
- Unlocks should be earned through varied achievements and milestones, not repetitive reward farming.
- Do not add a punitive pet-care loop that forces players to feed, clean, or constantly check on the mascot.
- Mood is expressive feedback based on recent events, workload, and achievements. It should not become an opaque hidden stat that punishes the player.
- Preserve a consistent mascot design across all generated images and poses.

### Asset direction

Use generated raster art for the HQ environment, furniture, trophy displays, wardrobe thumbnails, and mascot pose references. Where the application needs several poses of the same mascot, establish a consistent character reference and generate a coherent asset set. Avoid unrelated redesigns between images.

### Acceptance criteria

- Cosmetic unlocks persist and can be equipped/unequipped.
- Trophy entries are earned from verified achievements.
- Mascot interactions work and have clear feedback.
- Cosmetic items cannot alter economic or competitive calculations.
- The hub loads quickly and does not preload every large image/video asset.

---

## 8.4 Feature Ten — OFFICE CHAOS: EMERGENT MOMENTS

**Category:** Short, humorous, contextual interactive events  
**Primary systems:** Office, employees, mascot, meetings, products, infrastructure, company events, reputation, save/load.

### Concept

The company should occasionally feel alive. Introduce short, characterful incidents that arise from what is happening in the simulation. These should create memorable moments and small decisions, not constant random punishment.

### Example moments

- **The Crab Took the Meeting Room:** the mascot has occupied the room needed for an important presentation. Ask it to move, relocate the meeting, or let it finish the current task.
- **The Overenthusiastic Demo:** an employee starts showing a model before the validation run is complete. Choose to pause the demo, proceed with a disclosed caveat, or switch to a verified model.
- **GPU Delivery Day:** a hardware shipment arrives while the datacenter team is busy. Assign an available employee or postpone installation.
- **The Benchmark Argument:** two researchers disagree about which result should be published. Inspect the evaluation evidence and decide what to report.
- **The Mascot's Mystery Package:** the crab returns from a mission with an item or clue that unlocks a cosmetic, scrapbook entry, or optional small activity.
- **The Office Whiteboard War:** teams propose competing research priorities. Review the proposals and assign a bounded experiment or meeting.
- **The Build Broke on Friday:** a routine internal test detects a regression. Choose whether to roll back, delay the release, or investigate further.

### Event design

- Trigger events from real context: active deadlines, employee traits, recent missions, equipment deliveries, product launches, or notable model results.
- Use a curated event deck with event IDs, eligibility rules, cooldowns, and mutually exclusive choices.
- Provide enough context for the player to understand the decision.
- Outcomes should use the relevant staff skills, model capability, resources, and current state.
- Some events should be purely humorous or cosmetic. Not every moment needs a financial penalty or reward.
- Avoid repeating the same event too frequently or interrupting every active task.

### Presentation

Use short visual vignettes with the crab and employees. Use generated images for scene art and generated video only for non-interactive establishing shots or transitions. The actual choice, characters' current state, result, and dialogue must be native and state-driven.

### Acceptance criteria

- Events trigger only when their actual eligibility conditions are met.
- Choices have explainable and recorded outcomes.
- Event rewards/effects apply once per event ID.
- The same event does not repeatedly interrupt the player due to a stale condition.
- A purely humorous event does not secretly alter finances or progression.

---

## 8.5 Feature Eleven — COMMUNITY HACKATHONS: WEEKEND BUILD-OFF

**Category:** Time-boxed model and agent challenges  
**Primary systems:** Model Lab, Arena, Crab Field Ops, compute, token budgets, benchmarks, research, social feed, achievements.

### Concept

Run recurring in-game hackathons where the player chooses one of their actual models or agents and enters a focused challenge. Each event has a task, a budget, a time limit, and a scoring rubric. Rivals submit their own model results, giving the player a reason to experiment with different models and strategies.

### Challenge examples

- **Fix the Build:** identify and repair a simulated software defect.
- **Research Assistant Sprint:** find and summarize evidence from a bounded fictional research corpus.
- **Tool-Use Relay:** complete a sequence of tasks using available tools and a limited action budget.
- **Efficiency Cup:** complete a workload under a strict latency and compute-cost budget.
- **Safety Gauntlet:** handle a set of ambiguous requests while respecting the game's safety evaluation criteria.
- **Tiny Model Challenge:** compete with a strict parameter, memory, or compute limit.

### Gameplay loop

1. Inspect the challenge brief, scoring rubric, deadline, and resource limits.
2. Select a model/agent and configure only the settings that are valid for that challenge.
3. Allocate a visible compute/time budget.
4. Run the challenge in a contained environment.
5. Review a breakdown of correctness, completion, latency, cost, tool use, and safety where applicable.
6. Compare the result with rival entries and the previous personal best.
7. Claim the event's one-time completion reward and add the result to the trophy history.

### Competition and progression

- Use seeded rival submissions or deterministic rival profiles so offline play is possible.
- Rotate challenge templates and scoring weights, while retaining old records.
- Offer bronze/silver/gold tiers and seasonal standings.
- Award cosmetics, titles, trophy variants, and small bounded research credit. Avoid unlimited cash prizes.
- Keep the player's prior results visible, including failed attempts, so improvement is measurable.

### Acceptance criteria

- Challenges evaluate the selected model/agent's actual stats and configuration.
- Invalid configurations or budget overruns are rejected or handled by explicit rules.
- The score breakdown is inspectable and internally consistent.
- A challenge's rewards are claimed once, regardless of retries or reloads.
- Rival results are clearly labelled as simulated where they are not generated by a real online opponent.

---

## 8.6 Feature Twelve — CUSTOMER FIELD STORIES: AI IN THE WILD

**Category:** Playable customer use-case simulations  
**Primary systems:** Products, customers, models, enterprise contracts, API economics, support, reputation, ClawFeed, product analytics.

### Concept

Let the player see what their product actually does for a customer. Instead of only seeing subscriber counts and monthly revenue, the player can enter a short customer scenario and watch the selected model or agent attempt a realistic workflow.

### Example scenarios

- A small software team wants help triaging bug reports.
- An online retailer wants to classify and summarize customer messages.
- A logistics firm wants to extract structured information from delivery documents.
- A research group wants literature discovery and source-grounded summaries.
- A design studio wants assistance organizing creative briefs.
- An internal IT team wants a bounded support-ticket assistant.

### Player decisions

- Select a product/model that actually supports the task.
- Choose latency, quality, and cost priorities.
- Configure the available tools and data permissions.
- Decide whether a human review step is required.
- Run the scenario and inspect the model's actual task result.
- Choose whether to propose a pilot, revise the product, or decline the use case.

### Evaluation

Score the run using task completion, correctness, latency, cost, reliability, and policy/safety fit. A large model should not automatically win if it is too expensive or slow for the customer's requirements. A cheap model should not pass if it fails critical task requirements.

### Business connection

A successful scenario can create a qualified lead or improve an existing customer's confidence. It must not instantly create a paying customer or contract. Convert leads through the existing sales, acquisition, pricing, and churn systems. Record the scenario ID and prevent the same customer case from generating unlimited new leads through repeated runs.

### Storytelling

After a successful deployment, create a short native case-study card showing the customer type, original problem, verified outcome, cost/latency trade-off, and model used. The player can optionally turn it into a ClawFeed post. Do not invent customer results or bake claims into generated art.

### Acceptance criteria

- Scenarios use actual supported model/product capabilities.
- Evaluation metrics reflect the task's real constraints.
- Leads and conversions follow the existing acquisition pipeline.
- Replaying a customer case cannot create unlimited leads or revenue.
- Case studies are generated from verified run results.

---

## 8.7 Feature Thirteen — RIVAL SHOWDOWN: CEO, PRESS & PUBLIC DEBATES

**Category:** Interactive public relations and competitive encounters  
**Primary systems:** Competitors, Arena, benchmarks, products, finances, reputation, investor trust, ClawFeed, news/events.

### Concept

Give major competitors recognizable identities and occasional public appearances. The player can face a rival CEO in a live interview, benchmark debate, launch-day challenge, or investor roundtable. These encounters should test how well the player understands their own company's real strengths and weaknesses.

### Encounter types

- **CEO Interview:** answer questions about strategy, compute spending, open weights, safety, and product direction.
- **Benchmark Debate:** a rival challenges one of your published model claims. Choose which verified evidence to show.
- **Launch-Day Challenge:** a competitor announces a new model and invites the industry to compare results.
- **Investor Roundtable:** defend the company's runway, research plan, and path to sustainable revenue.
- **Public Correction:** respond to an inaccurate claim or a real mistake in a prior announcement.

### Gameplay

- Questions are selected from the current game state, news, prior launches, published results, and competitor history.
- Response options should represent different communication strategies: show verified evidence, acknowledge a limitation, explain a trade-off, defer pending validation, or make a risky claim.
- Claims about model performance, customers, revenue, safety, or infrastructure must be checked against actual saved data.
- A truthful but modest response can preserve trust. An unsupported boast can create a credibility penalty if disproven by later results.
- Rival reactions should be contextual and recorded in the news/event history.

### Consequences

Possible effects include bounded reputation changes, investor confidence, customer inquiries, or a new Arena challenge. Do not award large amounts of cash merely for choosing the most confident-sounding answer. There should be no universally correct dialogue option; the best response depends on the company's real condition.

### Presentation and assets

Generate consistent portrait/key-art assets for fictional rival leaders, interview stages, press rooms, and event backdrops. Keep dialogue, question text, metrics, claims, and evidence UI native. Do not use image generation to create fake legible headlines, charts, logos, or interview transcripts.

### Acceptance criteria

- Questions and claims reference actual company or competitor state.
- Unsupported claims can be detected and have explainable consequences.
- Player responses are recorded and cannot be replay-farmed.
- Reputation/investor/customer effects are bounded and applied once per encounter.
- Rivals have stable identities and consistent histories across save/load.

---

## 8.8 The connected mascot gameplay loop

The most important opportunity is to make these features reinforce one another without becoming a reward exploit:

1. The player assigns the crab a real task in **Crab Autopilot**.
2. The player watches the mascot work or returns later to inspect the task report.
3. **CrabCam** records the real sequence and the player edits a short clip.
4. The player publishes the clip to **ClawFeed**.
5. The in-game community reacts, and a relevant comment may create a customer inquiry, challenge, or event.
6. A **Customer Field Story**, **Community Hackathon**, or **Rival Showdown** gives the player a new activity.
7. **Crab HQ** records the mascot's trophies, outfits, and scrapbook memories.
8. **Office Chaos** can occasionally produce a funny, context-sensitive moment worth recording.

This loop creates stories that belong to the player's company. It should make players want to share what happened, not just grind a resource counter.

### Cross-feature anti-exploit rules

- Every task, replay, clip, post, comment event, customer case, challenge entry, and public encounter has its own stable ID.
- A clip references one or more source event IDs. A source event can produce at most one reward-bearing post unless a distinct, explicitly configured event rule allows otherwise.
- Editing, trimming, changing a thumbnail, changing a caption, or reposting a clip must not reset its reach or reward state.
- ClawFeed engagement is a social simulation metric. It is not a direct cash generator.
- Any lead created by a post or customer story enters the existing acquisition funnel and must pass its normal checks.
- A single source event cannot create repeated leads by repeatedly opening the feed or replaying the clip.
- Cosmetics, emotes, room themes, and trophy displays do not boost technical model performance or mission rewards.
- Offline task advancement must use the game's authoritative simulation clock, not a UI timer that can be accelerated by refreshing or changing tabs.
- If the player deletes a local recording, preserve the source activity and its reward history. Deleting a clip must not undo a legitimate task result or allow a new reward claim.

---

# 9. Shared presentation and interaction requirements

## 9.1 Feature entry points

Integrate new features into the existing navigation and visual hierarchy. Do not add a disconnected secondary navigation system. Use the most appropriate existing destinations:

- Blackout Protocol: Datacenter / Infrastructure area.
- Crab Field Ops: Crab Missions / Agent area.
- Blind Gauntlet: existing Arena.
- Demo Disaster: product launch / keynote flow.
- Breakthrough Experiments: Research / Model Lab.
- Dynamic Industry Events: existing news feed / event center.
- Crab Autopilot: existing Crab/Agent area or a compact task-board surface.
- CrabCam + ClawFeed: mascot/agent profile, activity result, and existing social/news area if present.
- Crab HQ: mascot profile or office hub.
- Office Chaos: contextual office notifications/event center.
- Community Hackathons: Arena or challenge hub.
- Customer Field Stories: product/customer analytics area.
- Rival Showdown: competitor, news, or investor-relations area.

If the current project uses different names or routes, preserve those conventions and integrate accordingly.

## 9.2 Visual system

- Reuse the game's existing design tokens, spacing, typography, panel language, and responsive behavior.
- Give each feature a distinct generated visual environment without making it look like a different game.
- Use native HTML/React UI for all data, tables, charts, buttons, menus, labels, logs, meters, status badges, and controls.
- Use raster images and generated videos for premium art and atmosphere.
- No SVG-based illustrations, icons, images, or animations.
- For CrabCam, record genuine gameplay/replay output. AI-generated video must never be passed off as footage of an actual task, match, or result.
- Do not place essential text or controls inside images or videos.
- Provide loading, empty, error, disabled, active, success, and failure states where relevant.
- Ensure overlays and modals do not hide essential gameplay feedback.

## 9.3 Animation and motion

The ban is specifically on SVG and SVG-based animation. Use video-generation outputs for premium cinematic motion and native CSS/DOM animation for small functional interface feedback.

Allowed:

- Short generated video backgrounds or cutscenes.
- CSS transitions for panel opening, button feedback, progress changes, and simple state transitions.
- CSS keyframe animation for simple interface feedback, provided it is restrained and performant.
- Native DOM-based motion where appropriate.

Not allowed:

- SVG, SMIL, animated SVG paths, SVG filters, or SVG-based animation libraries.
- Replacing generated cinematic assets with elaborate CSS-drawn scenes.
- Motion that makes text difficult to read or controls hard to operate.
- Continuous high-cost effects that degrade performance on ordinary devices.

Respect reduced-motion preferences. Avoid mandatory autoplay with sound. Provide a static image fallback for video.

---

# 10. Technical integrity and regression requirements

Before implementation, inspect the existing project and identify the real source files and state flows for each feature. Do not assume the names or structure of files based on this brief.

For every new feature, trace:

1. Entry point and UI action.
2. Authoritative state transition.
3. Resource/cost calculation.
4. Time/tick progression.
5. Completion/failure condition.
6. Reward and penalty application.
7. Save/load serialization and migration.
8. UI refresh and event history.

### Required edge-case tests

Test at least the following for every feature where applicable:

- Rapid double-click or repeated submission.
- Closing and reopening the activity.
- Refreshing or reloading during an active activity.
- Saving immediately before completion and loading afterward.
- Saving immediately after completion and loading afterward.
- Retrying a failed activity.
- Reopening an already rewarded activity.
- Removing required hardware or staff during an activity.
- Running out of money or compute during an activity.
- Invalid, negative, non-finite, excessively large, or boundary numeric inputs.
- Multiple simultaneous activities or overlapping events.
- Old-save migration and missing/unknown fields.
- Mobile/small-screen layout and input behavior.
- Video failure, slow loading, and poster-image fallback.
- Recording permissions denied, unsupported browser recording, interrupted capture, and replay/export mismatch.
- Re-editing or reposting the same source activity, duplicate source IDs, and post deletion/recreation attempts.
- Autopilot paused/cancelled while a dependent task is active, and resource removal during autonomous execution.
- Duplicate customer leads or rewards generated by the same social post or customer scenario.

### Regression protection

- Run the existing test suite and build commands before and after implementation.
- Add focused unit/integration tests for new calculations and state transitions.
- Do not weaken, delete, or bypass existing tests to make the feature pass.
- Confirm existing Sandbox Escape, existing Crab Missions, Model Lab, Arena, product launches, finance, employees, research, and save/load still work.
- Verify that no SVG markup, files, imports, or SVG-rendering icon dependencies were introduced.
- Verify generated assets are referenced from the correct project paths and are not missing at runtime.
- Report all commands run, tests passed/failed, and any verification that could not be completed.

---

# 11. Definition of done

A feature is not complete merely because its screen exists. It is complete only when:

- The player can start and finish a genuine interactive activity.
- Existing game state affects the available actions and outcome.
- Player decisions have understandable consequences.
- Costs, rewards, penalties, and resource changes are correct and bounded.
- The activity saves and reloads correctly.
- Repetition, retry, reopening, and rapid input cannot duplicate rewards or corrupt state.
- The feature has polished, original raster/video assets generated through the available Google AI Studio capabilities.
- Where recording is offered, the captured clip accurately represents a real source activity and is traceable to it.
- The UI remains readable, responsive, and functional without SVG.
- Existing game systems continue to work.
- Tests and build checks pass, or failures are reported honestly with evidence.

---

# 12. Implementation instruction to Google AI Studio

Treat this file as the feature specification and visual-production brief. Begin by reading the existing repository and mapping each feature to the actual systems already present. Preserve the current game and extend it in place.

**Do not start by rewriting the application or inventing a new architecture. Do not remove existing features. Do not replace real simulation logic with mock outcomes. Do not use SVG for any image, icon, illustration, or animation.**

Use Google AI Studio's available image-generation and video-generation capabilities to produce the actual premium visual assets needed for these features. Keep generated media separate from native application UI. Use raster images for still assets and supported video formats for cinematic/ambient motion. Keep all game text, numbers, charts, buttons, and interactive controls native and data-driven.

Treat the six core features and seven additional mascot/social features as a coherent proposed expansion set. Preserve the Sandbox Escape's level of intentionality: each playable feature should have a clear objective, meaningful decisions, stateful outcomes, feedback, and progression. The mascot should be able to perform real autonomous tasks and have those actions recorded accurately through CrabCam, with the resulting clip published to the fictional ClawFeed social simulation. Connect every outcome to the existing simulation and protect the economy and save system against repeatable exploits. Do not fabricate gameplay footage with generative video.

When finished, provide a concise implementation report containing:

- Which existing files and systems were extended.
- Which new files and generated assets were added.
- Which gameplay loops are fully implemented.
- Which parts remain incomplete and why.
- Build and test commands run, with actual results.
- Confirmation that no SVG assets, inline SVG, SVG icons, or SVG animations were introduced.
- Any compatibility, performance, or asset-generation limitations.

Do not claim completion for features that are only represented by static screens or placeholder interactions.
