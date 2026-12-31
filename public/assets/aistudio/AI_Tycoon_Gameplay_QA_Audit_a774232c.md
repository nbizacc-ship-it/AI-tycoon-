# AI Tycoon — Gameplay Exceptions & Exploit Audit

**Audit type:** Static source review + targeted runtime checks  
**Scope:** Uploaded project ZIP, primarily `src/App.tsx`, `src/game/simulation/engine.ts`, `src/game/simulation/rules.ts`, `src/game/simulation/storage.ts`, and the related gameplay modals.  
**Audit date:** 27 December 2026  
**Code changes made:** None. This report records findings only; it does not prescribe or apply fixes.

---

## Executive summary

The project has a substantial gameplay simulation and a useful set of rules-level tests. The most consequential issues found are concentrated in reward idempotency, enterprise-product launch economics, model deployment upgrades, campaign accounting, and time-based rental billing.

| ID | Severity | Finding | Confidence |
|---|---|---|---|
| AT-01 | **P1 — Critical** | Agent Sandbox retry repeatedly pays the same escape grant | Confirmed |
| AT-02 | **P1 — Critical** | Each Enterprise B2B product launch seeds two revenue-generating contracts for free | Confirmed |
| AT-03 | **P1 — High** | Switching a product between trained models repeatedly stacks rating and churn improvements for free | Confirmed |
| AT-04 | **P1 — High** | Marketing campaign first month is charged twice | Confirmed from accounting flow |
| AT-05 | **P1 — High** | Short-term GPU rental can avoid the monthly rental bill while retaining a precomputed training schedule | Confirmed code-path exploit; actual in-browser playthrough not run |
| AT-06 | **P2 — Medium** | Same Arena opponent can be farmed repeatedly for fixed Elo/reputation gains | Confirmed |
| AT-07 | **P2 — Medium** | Crab missions are a repeatable no-dispatch-cost cash/reputation faucet | Confirmed mechanic; balance intent uncertain |
| AT-08 | **P2 — Medium** | More than six completed, unclaimed Crab missions are silently dropped on reload | Confirmed |
| AT-09 | **P3 — Low** | Save normalization accepts impossible calendar dates | Confirmed |
| AT-10 | **P3 — Low** | The simulation calendar omits leap days | Confirmed; design intent uncertain |
| AT-11 | **P2 — Watchlist** | Product fine-tuning can be spammed to buy reputation and capped product stats instantly | Confirmed mechanic; balance intent uncertain |
| AT-12 | **P1 — Critical** | Products mint paying demand at launch; price has no meaningful buyer-rejection path, creating a repeatable cash printer across D2C, API, and enterprise | Confirmed from launch initialization, demand, revenue, and expense flows |
| AT-13 | **P1 — Critical** | API token volume is multiplied by subscriber scale twice, while serving cost uses the unscaled volume | Confirmed formula mismatch; worked calculation included |
| AT-14 | **P1 — High** | A $10,000 investor-message reward can be reclaimed every time the phone is reopened | Confirmed UI-state reset + persistent message option + runtime cash callback |
| AT-15 | **P1 — High** | Unlimited free social comments/posts can max reputation and brand awareness | Confirmed callback paths; no spend, time, or cooldown |
| AT-16 | **P1 — High** | A training job completes after all of its allocated GPUs are sold or returned | Confirmed by targeted simulation runtime probe |
| AT-17 | **P2 — Medium** | Marketing slider rounding can permanently increase awareness while returning spend to $0 | Confirmed by direct helper runtime probe |
| AT-18 | **P2 — Medium** | Dataset weights can total 500% and inflate benchmark scores; arXiv weight has no scoring effect | Confirmed by rules runtime probes and UI-to-engine trace |
| AT-19 | **P1 — High** | Product feature toggling can retain boosted customer growth while avoiding the feature maintenance charge at month close | Confirmed by compiled simulation runtime probe |
| AT-20 | **P2 — Medium** | Talent-poaching crisis choices never alter the targeted employee's retention or roster state | Confirmed UI handler trace; event effect flag is unused |
| AT-21 | **P2 — Medium** | Historical productivity event bonuses are applied to employees and again as a global bonus | Confirmed by compiled team-modifier runtime probe |
| AT-22 | **P1 — High** | Legacy/partial saves with products missing `enabledFeatures` crash on the next simulation tick | Confirmed by import-normalization + engine runtime probe |
| AT-23 | **P1 — Critical** | Sparse-model active-parameter setting discounts compute while full parameter count still inflates benchmark power | Confirmed by compiled training-estimate and benchmark probes |

P1 findings can materially distort the intended economy or progression. P2 findings either enable repeatable farming or create meaningful data-loss/balance risks. P3 findings affect date consistency rather than the core economy.

---

## Findings

### AT-01 — Agent Sandbox retry repeatedly pays the same escape grant

**Severity:** P1 — Critical  
**Area:** Agent Sandbox / cash and reputation rewards  
**Evidence:**
- `src/game/ui/AgentSandboxModal.tsx:283-300` resets `rewardClaimed` to `false` every time a new test starts.
- `src/game/ui/AgentSandboxModal.tsx:805-818` exposes a **Retry** button after the result; it returns the modal to the ready phase.
- `src/game/ui/AgentSandboxModal.tsx:270-274` and `303-311` award completion once per individual run, not once per model/objective.
- `src/game/simulation/rules.ts:1268-1282` assigns an escape reward of **$120,000** for `exfil_patch`, **$60,000** for `root_priv`, or **$25,000** for `escape_report`.
- `src/App.tsx:860-923`, especially `892-900`, credits `result.grantBonus` and reputation on every callback. The first-escape milestone only controls the headline/unlock, not later payouts.

**Reproduction path:**
1. Train a model whose chosen Sandbox objective evaluates as escaped.
2. Run the test and reach the result screen.
3. Press **Retry**, run the same test again, and repeat.

**Observed code behavior:** The Sandbox modal pauses the main simulation while it is open, and the retry reruns the deterministic evaluation with the same model, objective, harness, team modifiers, and date. No in-game time, money, or consumable is spent between retries. Every successful run calls the reward handler again.

**Impact:** A qualifying `exfil_patch` model can repeatedly generate $120,000 without advancing the simulation. Reputation also rises on every successful repeat until its cap. This bypasses the intended scarcity of grants and can trivialize company finances.

**Classification:** Confirmed repeatable reward exploit, not just a balance concern.

---

### AT-02 — Enterprise B2B product launches create free paying contracts

**Severity:** P1 — Critical  
**Area:** Product launch / recurring revenue  
**Evidence:**
- `src/game/ui/ProductsModal.tsx:80-117` builds the new product; lines `99-106` set `enterpriseContracts: 2` for `enterprise_licensing` and `enterpriseMonthlyRevenue: safeEnt * 2`.
- The default/fallback enterprise price is **$12,500 per month** (`ProductsModal.tsx:87`).
- `src/App.tsx:1083-1137` adds the product to `prev.products` without a launch fee, product-count limit, or duplicate-model/product check.
- `src/game/simulation/rules.ts:694-705` treats `enterpriseMonthlyRevenue` as recurring revenue in monthly finances.

**Reproduction path:**
1. Train at least one model and open the Products screen.
2. Launch a product using **Enterprise B2B** monetization.
3. Note the seeded two contracts and the resulting monthly revenue.
4. Repeat with another product using the same trained model (a different name is sufficient).

**Observed code behavior:** The game creates two enterprise contracts before the simulation has closed any enterprise deals. At the default $12,500 price, that is **$25,000 in seeded monthly enterprise revenue per launch**. Product creation itself does not deduct cash. There is no visible product cap in the launch handler.

**Impact:** Repeated launches can create large recurring revenue from contracts that were never earned through the sales system. This can turn the product screen into a money printer and invalidate fundraising, payroll, hardware, and market-progression balance.

**Classification:** Confirmed launch-economy exploit. The two-contract seed might be intended as an onboarding boost, but applying it to every launch makes it repeatable.

---

### AT-03 — Product model switching stacks free rating and churn improvements

**Severity:** P1 — High  
**Area:** Product upgrades / customer retention  
**Evidence:**
- `src/game/ui/ProductsModal.tsx:598-660` allows the player to choose any trained model other than the current one and deploy it.
- `src/App.tsx:1140-1178` checks only that the new model exists and differs from the current model. It does not charge cash, consume time, or impose a cooldown.
- On every successful switch, `App.tsx:1151-1157` increases `userRating` by **0.3** (up to 5.0) and multiplies `churnRate` by **0.75** (down to a floor of 0.015).

**Reproduction path:**
1. Have two trained models.
2. Open a live product's **Upgrade Model** picker.
3. Deploy model A, then switch to model B, then back to A, repeating as needed.

**Observed code behavior:** Each change of model ID reapplies the upgrade bonuses. The current-model selection is the only restriction; the handler does not remember previously used model IDs or whether the improvement was already granted.

**Impact:** A product can reach the maximum displayed customer rating and minimum churn by alternating between two existing models, without paying for repeated deployments or allowing deployment time. The review score itself is reset from the selected model, but `userRating` and `churnRate` accumulate independently.

**Classification:** Confirmed progression/retention exploit.

---

### AT-04 — Marketing campaign first month is charged twice

**Severity:** P1 — High  
**Area:** Marketing / monthly cash accounting  
**Evidence:**
- `src/game/ui/MarketingModal.tsx:41-43` labels `monthlyCost` as the **first month commitment**; the displayed total commitment is `monthlyCost * durationMonths` at `231-234`.
- `src/App.tsx:641-663` immediately deducts one `monthlyCost` when the campaign launches and stores the campaign with `monthsRemaining = durationMonths`.
- `src/game/simulation/rules.ts:731-745` includes every active campaign's monthly cost in monthly expenses.
- `src/game/simulation/engine.ts:786-805` performs monthly financial reconciliation before campaign duration is reduced.
- `src/game/simulation/engine.ts:927-945` decrements `monthsRemaining` only after that month's expense has already been calculated.

**Reproduction path:**
1. Launch a campaign with a known monthly cost `C` and duration `N` months.
2. Observe the immediate cash deduction of `C`.
3. Advance through the next `N` month-boundary reconciliations.

**Observed code behavior:** The launch handler charges `C` immediately. Because the campaign remains active for all `N` reconciliations and is decremented only afterward, monthly finances charge another `N × C`. Total cash cost is therefore **(N + 1) × C**, while the UI displays **N × C** as the total commitment.

**Impact:** Campaigns cost one additional month beyond the amount shown to the player. The discrepancy is proportionally worst for the 1-month campaign, which is charged twice its displayed commitment. This can cause unexpected cash shortfalls or bankruptcy.

**Classification:** Confirmed accounting/UI mismatch.

---

### AT-05 — Short-term GPU rental can avoid the monthly rental bill

**Severity:** P1 — High  
**Area:** Compute rental / training progression / monthly expenses  
**Evidence:**
- `src/App.tsx:476-507` adds rented units to inventory without an upfront rental payment or minimum lease check.
- `src/App.tsx:551-569` allows those rented units to be returned immediately.
- `src/game/simulation/rules.ts:59-73` calculates monthly rent and electricity from the rented inventory currently present.
- `src/game/simulation/engine.ts:786-805` charges those calculated expenses only at the monthly reconciliation boundary.
- `src/game/ui/ModelEditorModal.tsx:259-297` calculates the training duration from the current GPU inventory and stores the resulting training cost/ETA in the job.
- `src/App.tsx:398-415` stores that precomputed `totalDays` when training starts.
- `src/game/simulation/engine.ts:491-506` advances the job using its stored `totalDays` and a thermal speed multiplier; it does not revalidate whether the original rented GPU quantity is still present.

**Reproduction path:**
1. Before the next monthly reconciliation, rent additional GPUs.
2. Open Model Lab and configure a training job while the larger cluster is present.
3. Start the job so its shorter `totalDays` and training cost are committed.
4. Return the rented GPUs before the monthly reconciliation.
5. Let the already-started job progress.

**Observed code behavior:** The one-off training-compute charge is still paid; this is **not free training**. However, returning the rental before the month boundary removes the rented units from the inventory used to calculate monthly rent and electricity. The training job retains the ETA calculated while those units were present.

**Impact:** A player can obtain the faster precomputed training schedule while avoiding the monthly rental and power bill for the rented cluster. The savings can be substantial for large temporary rentals. The exact cost advantage depends on the chosen GPU, training duration, and calendar timing.

**Classification:** Confirmed billing/progression exploit from the code path; not browser-playtested in this audit.

---

### AT-06 — Same Arena opponent can be farmed for Elo and reputation

**Severity:** P2 — Medium  
**Area:** Model Arena / rating progression  
**Evidence:**
- `src/game/ui/CompetitorsModal.tsx:174-190` leaves a Duel action available for each rival.
- `src/game/ui/ArenaDuelModal.tsx:33-42` starts a match with no cost, cooldown, or once-per-rival check; its local `claimed` flag only prevents duplicate settlement inside that one modal instance.
- `src/game/simulation/rules.ts:1434-1552` determines each round from the player's five benchmark values and the rival's fixed profile. The current player Arena Elo is not used to determine the matchup result.
- `src/game/simulation/rules.ts:1532-1537` awards **+34 Elo** for a 5–0 player win and **+4 reputation** for any player win.
- `src/App.tsx:1530-1558` applies the result without checking prior matches against that rival.

**Reproduction path:**
1. Select a rival whose benchmark profile your model beats.
2. Complete the duel and claim the result.
3. Reopen the same rival's Duel action and repeat with the same model.

**Observed code behavior:** The same five benchmark comparisons produce the same result when the model and rival profile have not changed. The Elo gain changes `arenaElo`, but that field is not part of the five-round winner calculation, so winning the same matchup does not become harder.

**Impact:** A player can repeatedly add Elo (and reputation, until capped) by replaying one favorable static matchup. The result is not meaningfully rating-adjusted.

**Classification:** Confirmed repeatable rating farm. Whether repeat duels should exist is a design decision; the unadjusted payout is the exploit surface.

---

### AT-07 — Crab missions form a repeatable no-dispatch-cost reward faucet

**Severity:** P2 — Medium  
**Area:** Agent missions / economy balance  
**Evidence:**
- `src/game/ui/CrabMissionsModal.tsx:68-73` counts only missions with `status === 'running'` toward the two active slots.
- `src/game/ui/CrabMissionsModal.tsx:237-271` enables dispatch whenever fewer than two missions are running; completed but unclaimed missions do not occupy a slot.
- `src/App.tsx:1631-1643` dispatches a mission without charging cash or applying a cooldown.
- `src/game/simulation/rules.ts:1857-1888` lists the mission rewards: Bug Bounty $45,000 in 4 days, Synthetic Data $18,000 in 5 days, and Safety Red-Team $32,000 in 3 days, before the model-score multiplier.
- `src/App.tsx:1646-1674` pays the reward and removes the mission on claim.

**Reproduction path:**
1. Unlock the mission board.
2. Dispatch two missions.
3. Let them complete, claim them, and dispatch more.
4. Repeat continuously.

**Observed code behavior:** The only throughput limit is two simultaneously running missions. There is no dispatch cost, recurring operational cost, daily/weekly quota, or per-model mission limit. Bug Bounty starts at $45,000 for four simulation days, and the payout multiplier increases with overall model score.

**Impact:** The mission board can generate large repeated amounts of cash, reputation, and benchmark growth once unlocked. At two baseline Bug Bounty missions per four-day cycle, the nominal earning rate is about $90,000 per four days before any score multiplier.

**Classification:** Confirmed repeatable reward loop; **design intent uncertain**. It may be intended as a repeatable mission board, but its reward rate should be reviewed against the rest of the game's economy.

---

### AT-08 — Completed Crab missions beyond six are lost after reload

**Severity:** P2 — Medium  
**Area:** Mission history / save integrity  
**Evidence:**
- `src/game/ui/CrabMissionsModal.tsx:68-73` limits only the number of running missions, not the total number of stored missions.
- `src/game/simulation/engine.ts:982-999` changes missions to `completed` but leaves them in `crabMissions` until claimed.
- `src/App.tsx:1631-1641` prepends each new mission; it does not cap the total list length.
- `src/game/simulation/storage.ts:99` normalizes loaded saves with `crabMissions.slice(0, 6)`.

**Reproduction path:**
1. Unlock missions and dispatch up to two at a time.
2. Let them complete, but do not claim them.
3. Dispatch and complete additional missions. Completed missions do not count against the two running slots, so the list can grow beyond six.
4. Save/reload or continue from the autosave.

**Observed code behavior:** The live game can hold more than six mission records, but save normalization silently retains only the first six records. Since new missions are prepended, older completed missions—and their unclaimed rewards—can be discarded during load.

**Impact:** Players can lose completed mission records and cash/reputation rewards after a reload, even though those missions were legitimately completed.

**Classification:** Confirmed save/load data-loss edge case.

---

### AT-09 — Save normalization accepts impossible calendar dates

**Severity:** P3 — Low  
**Area:** Save import validation / calendar state  
**Evidence:**
- `src/game/simulation/storage.ts:27-34` clamps `month` to 1–12 and `day` independently to 1–31; it does not clamp the day to the actual length of that month.
- `src/game/simulation/engine.ts:367-387` advances dates using the current month's day count and assumes the incoming date is valid.

**Reproduction path:** Import a save JSON whose `currentDate` is `{ "year": 2020, "month": 2, "day": 31 }`.

**Observed code behavior:** The imported date is accepted. On the next simulation tick, the engine increments the day and compares it with February's 28-day maximum, causing a rollover from the invalid date rather than rejecting or repairing it.

**Impact:** Edited or malformed saves can display impossible dates and create discontinuous event/calendar timing. This is a data-validation issue, not a normal-play exploit.

**Classification:** Confirmed import-validation exception.

---

### AT-10 — Simulation calendar omits leap days

**Severity:** P3 — Low  
**Area:** Date progression / historical mode  
**Evidence:** `src/game/simulation/engine.ts:367-387` uses a fixed `daysInMonth` array with February always set to 28. There is no leap-year check.

**Observed code behavior:** The historical simulation starts in 2019 and continues through years where a Gregorian leap day would occur, but the simulation calendar never represents February 29.

**Impact:** Long historical playthroughs drift from real calendar dates by one day per leap year. Any date-triggered event scheduled for February 29 would never occur.

**Classification:** Confirmed calendar simplification; whether it is a bug depends on whether the game intends real Gregorian dates.

---

### AT-11 — Product fine-tuning can be spammed to buy reputation and capped stats

**Severity:** P2 — Watchlist  
**Area:** Product operations / reputation progression  
**Evidence:**
- `src/game/ui/ProductsModal.tsx:581-596` keeps the **Fine-Tune Live** action available after each use.
- `src/App.tsx:1184-1229` charges $1,800 per click, then adds **+3 reputation**, **+0.2 user rating**, and multiplies churn by **0.7** (with floors/caps).
- No simulation time, cooldown, or per-product fine-tune limit is applied.

**Observed code behavior:** Repeated clicks can immediately drive the product's user rating and churn to their caps/floors, and buy reputation in +3 increments until the global reputation cap is reached.

**Impact:** This converts cash directly into reputation and customer-retention stats at an unlimited instantaneous rate (bounded only by available cash and the stat caps). It may be intentional paid progression, but it bypasses the time/feedback loop implied by live RLHF fine-tuning.

**Classification:** Confirmed mechanic; balance intent uncertain.

---

## Test and verification notes

### Automated tests

- The repository contains `src/game/simulation/rules.test.ts` with **16 test cases** covering compute, training estimates, benchmark formulas, product economics, monthly finances, team modifiers, save normalization, sandbox evaluation, thermal calculations, Arena, VC sheets, awards, crises, and Crab mission helpers.
- I transpiled the test source with the globally available TypeScript compiler and ran the emitted suite with Node's test runner: **16 passed, 0 failed**.
- The project `package.json` does **not** define an `npm test` script.

### Environment limitations

- The uploaded project has no installed `node_modules` in the audit workspace, so I did not claim a full Vite production build, browser/device playthrough, or complete app typecheck.
- The tests are primarily rules/helper tests. They do not exercise the React event handlers and full end-to-end loops responsible for AT-01 through AT-08; those were confirmed by tracing the UI callbacks into the simulation and state handlers.
- The temporary runtime checks used for findings did not modify the project files.

### Audit boundary

This is a source-level gameplay QA report, not a security assessment of a networked multiplayer backend. The project appears to implement a local single-player game state; save editing and browser-console tampering are therefore not treated as conventional server-side exploits. No fixes or balance changes have been applied.

---

## Suggested triage order for the next discussion

1. **Economy-breaking / free rewards:** AT-01, AT-02, AT-04, AT-05, AT-12, AT-13, AT-14, AT-15.
2. **Progression / simulation integrity:** AT-03, AT-06, AT-07, AT-11, AT-16, AT-17, AT-18, AT-19, AT-21, AT-23.
3. **Persistence / calendar exceptions:** AT-08, AT-09, AT-10, AT-22.
4. **Event and employee consistency:** AT-20.

The report intentionally stops at observed behavior and impact. The solution design can be planned separately after you review and prioritize these findings.

---

## Additional findings — pricing and runaway product revenue

### AT-12 — Products mint paying demand at launch; extreme prices do not stop customers buying

**Severity:** P1 — Critical  
**Area:** Product launch / pricing / customer acquisition / recurring revenue  
**Finding summary:** The player does not need to acquire customers or close contracts before monetizing a new product. The launch path assigns it a paying customer/token/contract base immediately, while the demand model never reduces buyer demand to zero at extreme prices. Launching another product repeats the same free seed. This is the gameplay loop behind the “train a template model → set a ridiculous price → print money” exploit.

**Evidence:**
- `src/game/ui/ProductsModal.tsx:80-117` constructs a product with demand already attached:
  - D2C and Hybrid products start with `activeSubscribers: 25`; Enterprise-only products start with `activeSubscribers: 0` (`:104-107`).
  - Every new product starts with `monthlyApiTokensMillion: 3.5` (`:108`).
  - Enterprise-only launches start with **2 contracts** and immediately set `enterpriseMonthlyRevenue` to `safeEnt * 2`; Hybrid launches start with **1 contract** and revenue equal to `safeEnt` (`:99-106`).
  - The product gets a default server-cost estimate, but the launch path does not deduct a launch fee or require sales/customer acquisition (`:108-117`).
- `src/App.tsx:1083-1137` appends the launched product to `prev.products`, updates brand awareness, and syncs finances. There is no product-launch charge, product-count limit, customer-acquisition prerequisite, or enterprise-deal validation in this handler.
- `src/game/simulation/rules.ts:580-583` floors subscription price attractiveness at **0.25**. Once price is four times the calculated fair price, making it even more expensive does not further reduce this multiplier.
- `src/game/simulation/rules.ts:603-610` gives D2C products at least **4 monthly gross additions** before the brand-awareness term and calculates churn from the stored `product.churnRate`, not from the current price. A newly raised price therefore does not automatically create a fresh churn response.
- `src/game/simulation/rules.ts:612-618` floors API price attractiveness at **0.30** and enforces a minimum token forecast of **0.5 million tokens/month**. At high API prices, usage no longer falls with price.
- `src/game/simulation/rules.ts:621-629` floors enterprise price attractiveness at **0.20** and forces the enterprise contract target to at least **one**. Existing contracts are retained when the price changes; monthly enterprise revenue is simply `current contracts × current price`.
- `src/game/simulation/rules.ts:631-647` computes recurring revenue directly from active subscribers, token volume, and current enterprise contracts. The corresponding operational cost is based on comparatively small serving-cost formulas and does not model whether a buyer would actually accept the chosen price.
- `src/game/simulation/rules.ts:694-710` confirms the finance ledger uses the seeded subscriber count, seeded API token volume, and enterprise monthly revenue as real recurring revenue.

**Reproduction path:**
1. Start a low-cash/bedroom-scale run and obtain any trained model, including a model trained from a template if that is the chosen route.
2. Open **AI Products & SaaS** and launch a D2C, API-enabled, Enterprise B2B, or Hybrid product.
3. Set its price near the highest accepted value, or simply choose an extreme value within the active price controls.
4. Confirm launch and inspect the product's initial customer/contract count and monthly revenue estimate.
5. Advance the game to a monthly reconciliation. Repeat product launches with the same trained model under different product names.

**What happens in the supplied source snapshot:**
- A new D2C product receives **25 paying subscribers** immediately, before any acquisition simulation. At the launch handler's accepted subscription ceiling of **$500/user/month**, that is **$12,500/month** in subscription revenue before counting API usage.
- A new Enterprise-only product receives **2 paying contracts** immediately. At the accepted enterprise ceiling of **$500,000/org/month**, that is **$1,000,000/month** in enterprise revenue from a single product launch, without a sales event or contract-closing action.
- A new Hybrid product receives **25 subscribers plus 1 enterprise contract**. At the launch ceilings ($500 subscription and $500,000 enterprise), its seeded subscription and enterprise revenue totals **$512,500/month**, before API revenue.
- Launching products also increases global brand awareness (`App.tsx` product creation handler), which raises the brand-driven demand term used by existing and future products.
- There is no visible product-count cap or launch cost in the product creation handler. The same seed-demand package can therefore be granted repeatedly.

**Important precision about “any amount”:** The uploaded code does contain numeric caps; it does **not** support an unlimited price value through the normal launch/edit handlers in this snapshot. The launch handler accepts up to **$500/month subscription**, **$100/M API tokens**, and **$500,000/month enterprise SLA** (`ProductsModal.tsx:83-87`). Existing-product inline controls clamp subscription/API prices to $200/$50 (`ProductsModal.tsx:538-560`). Those caps are nevertheless far above the model's fair-price point, and the customer/contract seeding makes the allowed upper range economically exploitable. Also, `src/game/simulation/storage.ts` assigns `parsed.products` directly without normalizing each product's price fields, so imported/restored product data is not protected by the same price bounds. If the running build accepts and retains values above the source caps, that behavior is not represented by the uploaded source snapshot and should be checked against the exact build being played.

**Impact:** A low-cash company can turn one trained model into recurring revenue without earning customers. Enterprise launches are the most severe case because two contracts are granted up front and revenue scales linearly with the chosen enterprise price. D2C products also begin with 25 paying subscribers, while API monetization begins with a prefilled token-volume figure. Since launches are free and repeatable, the exploit can be chained into a large recurring income stream and trivialize cash scarcity, salaries, research, compute purchases, and company progression.

**Classification:** Confirmed launch-time revenue-generation exploit across all monetization channels. The “buyers still purchase extreme prices” behavior is explained by pre-seeded paying demand plus demand floors and missing price-triggered rejection/churn; it is not only a post-launch repricing issue. Cross-reference **AT-02** for the Enterprise-only two-contract seed and **AT-13** for the separate API volume/cost multiplier defect.

**Audit limitation:** This finding is established from the uploaded source code and its state/finance formulas. I did not perform an interactive playthrough on the user's running build. The normal code path in this snapshot has explicit numeric caps, so I cannot claim the uploaded version accepts literally unlimited numeric prices without seeing that runtime behavior.

---

### AT-13 — API usage is scaled twice, but API hosting cost is not

**Severity:** P1 — Critical  
**Area:** API usage forecasting / product revenue / operational costs  
**Evidence:**
- `src/game/simulation/rules.ts:615-618` already calculates `targetTokensMillion` using `activeSubs` directly: `activeSubs * 2.6 * apiPriceAttractiveness * (modelScore / 50)`. Thus the output `economics.tokensMillion` already scales with the current active subscriber count.
- `src/game/simulation/engine.ts:750-753` then multiplies that result again by `activeSubscribers / economics.subscribers`. When active subscribers substantially exceed the demand target, this applies a second subscriber-scale multiplier. Because the first token formula already contains `activeSubs`, the resulting stored API volume grows approximately with the **square** of active subscribers and inversely with the demand target.
- `src/game/simulation/engine.ts:757-762` books revenue using the twice-scaled `prod.monthlyApiTokensMillion`, but keeps `prod.monthlyServerCost = economics.monthlyServerCost`.
- `src/game/simulation/rules.ts:638-647` calculates `apiHosting` from the original `targetTokensMillion`, not the engine's later, multiplied `monthlyApiTokensMillion`. Therefore API revenue can grow dramatically while the API hosting-cost component remains calculated from the smaller volume.
- `src/game/simulation/rules.ts:694-710` confirms that financial reconciliation uses the stored, multiplied API volume for revenue and the stored server cost for expenses.

**Reproduction path:**
1. Launch a product and allow active subscribers to grow materially beyond `economics.subscribers` (the target subscriber figure). The existing brand-driven gross-addition rule can sustain a large subscriber base.
2. Keep API monetization enabled and set the API price high enough to reach the 0.30 attractiveness floor (about $10.47/M tokens); the available product controls permit up to $50/M.
3. Advance the simulation and inspect `API Tokens Served`, product revenue and operational server cost.
4. Compare the pre-scaling token estimate from `calculateProductEconomics` with the stored `monthlyApiTokensMillion` after the engine multiplier.

**Worked code-formula example (illustrative input values, not a captured save):**
Assume a chatbot product with model score 80, brand awareness 100, review score 8.5, subscription price $200/month, API price $50/M tokens, and 10,000 active subscribers. The source formulas produce approximately:

| Measure | Formula result |
|---|---:|
| Fair subscription price | $40/month |
| Subscription demand multiplier | 0.25 floor |
| Target subscribers | 136 |
| API attractiveness | 0.30 floor |
| API volume before the engine's second multiplier | 12,480M tokens/month |
| Engine multiplier (`10,000 / 136`) | 73.53× |
| Stored API volume after multiplier | 917,647M tokens/month |
| API revenue at $50/M | About $45.88 million/month |
| API hosting component calculated from pre-multiplier volume (`12,480 × $0.28`) | About $3,494/month |

The example deliberately isolates the API calculation; other product costs still apply. The mismatch is that the revenue uses roughly 73.5 times the token volume while the API hosting component remains based on the pre-multiplier estimate. The extra API usage is therefore not charged its corresponding hosting cost.

**Impact:** This can turn product monetization into a runaway cash generator. The higher the active subscriber count rises above its target, the larger the second multiplier becomes. Since the revenue volume is amplified but API hosting cost is not, gross margin can become implausibly large and continue widening as the customer base grows.

**Classification:** Confirmed double-scaling and cost/revenue basis mismatch.

**Audit limitation:** These findings are established from the uploaded source formulas and a direct arithmetic evaluation of those formulas. I did not run a full interactive playthrough or modify the game to force the state in-browser.



---

## Additional findings — runtime farming and simulation integrity

### AT-14 — Investor chat reward can be reclaimed every time the phone is reopened

**Severity:** P1 — High  
**Area:** Smartphone / investor messages / cash and reputation rewards  
**Confidence:** Confirmed source-level UI/state trace

**Evidence:**
- `src/game/simulation/constants.ts:598-618` seeds the investor conversation with message `msg_i1`. Its second option, “Looking to raise a $5M Series A for H100 clusters”, carries `cashEffect: 10000` and `reputationEffect: 3` (`:611-616`).
- `src/game/simulation/engine.ts:335` initializes `chatContacts` from a deep copy of `INITIAL_CHAT_CONTACTS`, so the reward-bearing message is present in a new run.
- `src/game/ui/SmartphoneModal.tsx:107-110` stores `answeredOptionIds` in component-local React state. It is not written into `gameState` or the message record.
- `src/game/ui/SmartphoneModal.tsx:126-138` marks the option as answered only in that local state, then forwards the option's cash and reputation effects to the app callback.
- `src/App.tsx:1838-1848` mounts the smartphone modal only while `activeTab === 'smartphone'`. Closing it changes the tab, unmounting the component; opening it again creates a fresh instance with an empty `answeredOptionIds` map.
- `src/App.tsx:934-975` appends a new chat message but leaves the original message and its options intact. It applies `cashDelta` directly to cash (`:969-974`).

**Reproduction path:**
1. Open the founder's phone and enter Messages.
2. Open the investor conversation and select the Series A / H100 cluster response that offers the $10,000 effect.
3. Close the phone completely.
4. Reopen the phone and return to the same investor conversation.
5. The original message option is visible again. Select it again and repeat.

**Observed result:** Each fresh phone-modal instance forgets that the original option was already selected. The same unchanged message can therefore award another **$10,000 and +3 reputation** per reopen, with no in-game time advance or cash cost. The reputation portion eventually reaches its normal cap; the cash award remains repeatable.

**Impact:** This is a direct early-game cash faucet. A low-cash or broke run can obtain repeated five-figure injections without training a model, winning a contract, or progressing the calendar. It bypasses the intended scarcity curve more directly than most of the existing reward exploits.

**Classification:** Confirmed repeatable reward/idempotency defect. The option's answered state is presentation-local rather than persisted gameplay state.

---

### AT-15 — Social comments and company posts can be spammed for free reputation and brand awareness

**Severity:** P1 — High  
**Area:** Smartphone social feed / reputation / demand progression  
**Confidence:** Confirmed callback and UI path

**Evidence:**
- `src/game/ui/SmartphoneModal.tsx:659-683` leaves the reel comment input and Post button available after every successful submission. The handler clears the draft (`:673-677`), allowing another comment immediately.
- `src/App.tsx:997-1024` appends every submitted reel comment and increments reputation by **+1** per comment, capped only at 100 (`:1018-1022`). The callback checks no cash, date, cooldown, per-reel limit, or prior-comment count.
- `src/game/ui/SmartphoneModal.tsx:153-184` allows publishing a company post and then clears the title/content and closes the composer, so the player can immediately create another post.
- `src/App.tsx:1026-1034` appends each company post and awards **+2 brand awareness and +1 reputation** per post, again with no cash cost, calendar advance, cooldown, or post-count limit.

**Reproduction path A — comments:**
1. Open the phone's Reels feed.
2. Enter any non-empty comment and press Post.
3. Repeat on the same reel or another reel. Each post adds another reputation point.

**Reproduction path B — company posts:**
1. Open the phone's social feed/profile and open the company-post composer.
2. Enter any title and body, then publish.
3. Reopen the composer and repeat. Each post adds +2 awareness and +1 reputation.

**Observed result:** Both actions can be repeated as fast as the player can submit text. Reputation and brand awareness can be driven to their caps without advancing a single in-game day or spending money. Reels comments and company posts also accumulate in the save state as these actions are repeated.

**Impact:** Reputation and brand awareness are intended progression/economic variables, but these callbacks let the player max them through trivial UI spam. This can bypass milestones and improve demand-related calculations without the intended marketing, sales, product, or time investment.

**Classification:** Confirmed no-cost stat-farming loop. No evidence in the inspected handlers of a hidden cost, cooldown, or daily cap.

---

### AT-16 — Active model training completes after all allocated GPUs are sold or returned

**Severity:** P1 — High  
**Area:** Training simulation / hardware inventory / compute costs  
**Confidence:** Confirmed by targeted runtime probe

**Evidence:**
- `src/game/ui/ModelEditorModal.tsx:259-318` calculates training duration and cost using the currently allocated and cloud-burst GPU counts. The start path saves those counts on the job (`:356-405`, especially `:400-402`).
- `src/App.tsx:513-549` sells owned hardware by reducing/removing it from `hardwareInventory`; `src/App.tsx:551-570` returns rented hardware in the same way. Neither handler checks for or updates `activeTrainingJob`.
- `src/game/simulation/engine.ts:491-507` advances any active job from its stored `totalDays` and `totalSteps`. It calculates a thermal speed multiplier from the current inventory, but never verifies that the hardware allocated to the job still exists or that the job's saved `allocatedGpus` are available. The speed is also floored at 0.5 (`:501`), so an empty cluster does not stop progress.
- `src/game/simulation/engine.ts:559-617` creates and stores a trained model when the time/step threshold is reached, without a final compute-availability check.

**Reproduction path:**
1. Start a training job using owned GPUs, rented GPUs, or a mixture.
2. While the job is active, sell the owned GPUs and/or return all rented GPUs that supplied its allocation.
3. Confirm the hardware inventory now contains zero GPUs.
4. Advance the simulation by the job's remaining duration.
5. Inspect the trained-model list.

**Runtime probe:** I constructed a job with `allocatedGpus: 2`, `totalDays: 2`, and an empty hardware inventory. After day one, the job had advanced to 500/1,000 steps. After day two, the job completed and the engine created one trained model while the hardware inventory still contained zero GPUs.

**Impact:** The player can liquidate or return the compute immediately after starting a training job, retain the resale proceeds or avoid future rental charges, and still receive the completed model. The game charges the precomputed training cost at launch, but the player can recover hardware value and/or end rental billing while the simulation continues to deliver the full training outcome. This undermines the compute investment and operational dependency that the training system presents.

**Classification:** Confirmed state-transition defect. A training job's saved compute allocation is descriptive only; the simulation does not enforce it after launch. Related to AT-05, but this is a separate exploit: AT-05 concerns rental billing timing, while AT-16 allows training to finish after its compute has been removed.

---

### AT-17 — Marketing slider rounding can farm permanent awareness with a $0 ending budget

**Severity:** P2 — Medium  
**Area:** Finance / marketing / brand awareness  
**Confidence:** Confirmed by direct runtime probe

**Evidence:**
- `src/game/ui/FinanceModal.tsx:255-265` exposes a marketing slider from $0 to $25,000/month in $500 steps. Every slider change immediately calls the update callback.
- `src/App.tsx:1420-1433` writes the selected monthly spend and immediately updates brand awareness using the difference between the previous and new spend. The callback itself does not deduct cash.
- `src/game/simulation/rules.ts:824-835` rounds each spend-change delta independently using `Math.round((newSpend - previousSpend) / 2500)`. Because the rounding is performed on every slider event, positive and negative movements do not cancel exactly.

**Reproduction path:**
1. Start with marketing spend at $0 and brand awareness below 100.
2. Move the slider from $0 to $1,500. Awareness rises by 1 because `round(1500 / 2500) = 1`.
3. Move it from $1,500 to $3,000. Awareness rises by another 1.
4. Move it from $3,000 back to $0. Awareness falls by only 1 because `round(-3000 / 2500) = -1`.
5. Repeat. The selected monthly budget ends at $0 after each cycle.

**Runtime probe:** Five such cycles changed awareness from **10 to 15** while the final monthly marketing spend returned to **$0**. The pure helper was invoked directly from the compiled simulation rules.

**Impact:** The player can accumulate awareness in repeated +1 increments without maintaining any marketing budget or advancing the calendar. Since awareness contributes to demand calculations, this is a free way to improve the commercial performance of the company.

**Classification:** Confirmed rounding-arbitrage exploit. The issue is not the slider's range; it is applying rounded deltas to every intermediate UI value change.

---

### AT-18 — Dataset weights can exceed 100%, inflating model benchmarks; arXiv allocation is ignored

**Severity:** P2 — Medium  
**Area:** Model training / dataset configuration / benchmark evaluation  
**Confidence:** Confirmed by UI-to-engine trace and runtime probes

**Evidence:**
- `src/game/ui/ModelEditorModal.tsx:348-354` stores each dataset slider independently and calculates a display-only sum. There is no normalization or rejection when the total differs from 100.
- Each dataset slider accepts 0–100 independently. The UI displays an amber “Blend Sum” when the total is not 100 (`src/game/ui/ModelEditorModal.tsx:911-919`), but the training eligibility check only verifies that there is no active job, effective GPUs are available, cash is sufficient, and the model name is non-empty (`:314-318`). It does not require a 100% blend.
- The raw blend is copied into the training job (`src/game/ui/ModelEditorModal.tsx:356-376`) and used by `src/game/simulation/rules.ts:289-291` and `:325-330` as direct percentage multipliers. No normalization occurs before benchmark scoring.
- `calculateBenchmarkScores` does not read `datasetBlend.arxivPct` anywhere in `rules.ts`. The UI describes arXiv content as “Crucial for GPQA Diamond benchmarks” (`src/game/ui/ModelEditorModal.tsx:1005-1010`), but changing that slider alone produces no benchmark change in this version.

**Reproduction path A — over-100% blend:**
1. Open the Model Editor and set each of the five dataset sliders to 100%.
2. Confirm the UI shows a 500% Blend Sum warning.
3. Launch training anyway; the normal eligibility check does not block it.
4. Compare the resulting benchmark scores with the same model configuration using a valid 100% total blend.

**Runtime probe:** With the same 7B transformer, 140B training-token budget, research state, and hyperparameters:

| Dataset blend | Total | Overall | Coding | Reasoning | GPQA Diamond |
|---|---:|---:|---:|---:|---:|
| Web 50 / Code 20 / Math 15 / arXiv 10 / Synthetic 5 | 100% | 32 | 29 | 28 | 23 |
| All five categories at 100 | 500% | 43 | 42 | 55 | 54 |

The invalid 500% configuration adds **11 overall-score points** in this test configuration without increasing the training-token budget or compute requirements. A separate probe changed only `arxivPct` from 0 to 100 with all other inputs fixed; every reported benchmark remained identical (overall 32, GPQA Diamond 23).

**Impact:** Players can exceed the intended data budget to obtain free benchmark improvements, affecting model rankings and downstream progression/reputation. Separately, the arXiv control is a dead configuration input: users can allocate a substantial portion of their displayed data mix to it without receiving any modeled benchmark benefit.

**Classification:** Confirmed model-quality inflation from unnormalized inputs, plus an ignored dataset field. The amber total indicator is informational only and does not protect the training path.

---

## Verification addendum — second runtime-focused pass

- Recompiled the simulation modules with the globally available TypeScript compiler; the targeted runtime probes executed against the compiled project code.
- **AT-16:** Reproduced full model completion with zero GPUs after job start; the test job recorded two allocated GPUs but the inventory was emptied before advancing the two-day training duration.
- **AT-17:** Reproduced +5 brand awareness over five spend-slider cycles while ending at $0/month.
- **AT-18:** Reproduced a 32 → 43 overall benchmark increase when the data mix was changed from a valid 100% total to an invalid 500% total. Changing only arXiv allocation from 0% to 100% had no score effect.
- **AT-14 and AT-15:** Confirmed by tracing the actual React component lifecycle, modal-local state, persistent game-state callbacks, and UI controls. These were not exercised in a full browser automation session.
- No game source code was modified. Findings are appended to the same report; solution design remains out of scope.

---

## Additional findings — third runtime-focused pass

### AT-19 — Product feature toggling can preserve growth while avoiding monthly feature maintenance

**Severity:** P1 — High  
**Area:** Product operations / customer acquisition / recurring expenses  
**Confidence:** Confirmed by compiled simulation runtime probe

**Evidence:**
- `src/game/ui/ProductsModal.tsx:665-688` exposes a direct toggle for every research-unlocked product feature.
- `src/App.tsx:1231-1248` changes `enabledFeatures` immediately. The handler checks only whether the required research is unlocked; it does not charge a deployment fee, enforce a minimum activation duration, or record a prorated maintenance liability.
- `src/game/simulation/rules.ts:570-578` multiplies product demand and adds the monthly maintenance cost for each enabled feature.
- `rules.ts:597-605` uses the feature multiplier to increase the target subscriber count and monthly gross additions.
- `rules.ts:638-660` includes `featureMaintenance` in `monthlyServerCost`.
- `src/game/simulation/engine.ts:708-764` recalculates product economics and writes the resulting `monthlyServerCost` on each daily tick. `engine.ts:786-805` then performs monthly financial reconciliation on the date transition into a new month, using the latest saved product cost.
- `src/game/simulation/constants.ts:877-925` defines six features with combined monthly maintenance of **$6,400** and demand multipliers of **1.35 × 1.25 × 1.4 × 1.5 × 1.3 × 1.6**.

**Reproduction path:**
1. Unlock the six product features through research.
2. Enable all six on an existing consumer product.
3. Advance most of the month so the higher daily subscriber additions accumulate.
4. Before the date rolls into the next month, disable all six features.
5. Advance one day across the month boundary and inspect the financial-history product-operations cost.

**Runtime probe:** With the same test product and model, 30 days of all six features enabled increased subscribers from **25 to 356**. A no-feature control increased subscribers from **25 to 117** over the same 30-day test. On day 31, the test disabled all six features before the February 1 reconciliation. The engine then recorded **$539** in product-operation costs, with **$0 feature maintenance**, rather than carrying the enabled features' $6,400 monthly maintenance into the close. This probe ran against the compiled project `tickSimulation` and finance functions.

**Impact:** The player can harvest the demand boost for almost an entire month, retain the gained subscribers, and switch off the features before the monthly expense is booked. Repeating this with multiple products can create a lasting demand advantage while suppressing the associated operating cost.

**Classification:** Confirmed timing/state-accounting exploit. This is distinct from ordinary feature balancing: the feature activation state at the reconciliation tick controls a full month's maintenance liability, while customer gains accumulated during earlier days remain permanent.

---

### AT-20 — Talent-poaching crisis choices do not retain or remove the targeted employee

**Severity:** P2 — Medium  
**Area:** Crisis events / employee retention / cash and reputation  
**Confidence:** Confirmed by UI handler trace and unused-field search

**Evidence:**
- `src/game/simulation/rules.ts:1805-1840` creates the talent-poaching event, names a target employee, and offers a paid `counter_bonus` option described as locking in that employee (`:1817-1827`). The choice sets `hireRetentionCost: true`.
- `src/game/simulation/types.ts:777-790` declares `hireRetentionCost` as an optional choice field.
- A source-wide search finds the property only in its type declaration and the crisis-choice generator; no code consumes it.
- `src/App.tsx:1598-1627` resolves crisis choices by applying cash, reputation, brand, hardware-health, training-delay, and power-mode effects. It does not update the targeted employee's loyalty, salary, status, or presence in `employees` for either choice.

**Reproduction path:**
1. Trigger a Rival Talent Poaching Offer.
2. Choose **Match Retention Bonus** and inspect the targeted employee and roster after the event.
3. Alternatively, choose **Hold Salary Discipline** and inspect whether the targeted employee leaves.

**Observed code behavior:** Paying the retention bonus deducts the displayed cash and applies reputation/brand gains, but does not change the target employee or create a retained-status effect. Declining applies reputation/brand penalties and a training delay, but also does not remove the employee.

**Impact:** The event's central decision is cosmetic: the expensive option buys only generic reputation/brand effects, while the supposedly risky decline does not produce the described employee departure. This makes the event's cost/choice messaging unreliable and can cause players to spend cash for a retention outcome the simulation never records.

**Classification:** Confirmed event-effect implementation gap. It is not asserted as a cash-generation exploit; it is a gameplay consequence mismatch.

---

### AT-21 — Historical productivity bonuses are applied twice to existing employees

**Severity:** P2 — Medium  
**Area:** Historical events / team modifiers / research and department output  
**Confidence:** Confirmed by compiled team-modifier runtime probe

**Evidence:**
- `src/App.tsx:1685-1702` reads `choice.productivityEffect` into `prodDelta` and directly increases every employee's `productivity` by that amount.
- The same handler then adds the identical `prodDelta` to `globalProductivityBonus` at `App.tsx:1704-1709`.
- `src/game/simulation/rules.ts:136-140` calculates each employee's effective productivity as `Math.min(115, emp.productivity + globalProductivityBonus) / 100`. The global bonus is therefore added again to employees whose individual productivity was already increased.

**Reproduction path:**
1. Use a historical event choice carrying a positive `productivityEffect` (for example, +15).
2. Compare the team modifiers before and after the event for the same employee roster.
3. Compare against a control where only the per-employee or only the global +15 is applied.

**Runtime probe:** With one level-1 scientist at 80 productivity, `calculateTeamModifiers` returned a research-speed multiplier of **1.28** at baseline. Applying +15 to both the employee productivity (80 → 95) and `globalProductivityBonus` produced **1.39**. Applying +15 through only one of those paths produces **1.33**. Thus the existing employee receives the same event bonus twice (subject to the 115 cap). Newly hired employees receive only the global component, creating an additional inconsistency between existing and future staff.

**Impact:** Historical event rewards can have almost twice the intended immediate productivity effect on current staff, accelerating research and other role-derived output beyond the event's displayed reward. The effect is uneven across the roster because future hires do not receive the employee-specific portion retroactively.

**Classification:** Confirmed duplicate modifier application. Exact balance severity depends on how much of the game's event progression is expected to influence staff productivity.

---

### AT-22 — Legacy or partial saves with incomplete product records can crash the next simulation tick

**Severity:** P1 — High  
**Area:** Save import / data migration / simulation stability  
**Confidence:** Confirmed by normalize-and-tick runtime probe

**Evidence:**
- `src/game/simulation/storage.ts:20-43` normalizes a parsed state by shallow-merging root-level defaults and the parsed object, then sets `version: 2`. It does not migrate or validate each nested product record.
- `storage.ts:61-65` accepts `products` as-is whenever it is an array.
- `src/game/simulation/types.ts:300-312` defines `AIProduct.enabledFeatures` as a required array in the current schema.
- `src/game/simulation/rules.ts:570-578` iterates `product.enabledFeatures` directly. A product record without that field throws before the simulation can complete its daily product update.
- A second compatibility hazard exists for chat contacts: `SmartphoneModal.tsx:412` directly calls `activeContact.messages.map(...)`, while `App.tsx:943-946` has a fallback to `c.history` when sending a message. A legacy contact that has `history` but no `messages` can therefore crash the phone's message-feed render even though the send handler supports the older field.

**Reproduction path A — product migration:**
1. Import a save containing a product record that predates `enabledFeatures` or otherwise omits that required array.
2. Allow `normalizeGameState` to process it.
3. Advance one simulation day.

**Runtime probe:** A state containing one otherwise usable product without `enabledFeatures` passed through `normalizeGameState`; the normalized product still lacked the field and the normalizer stamped the root save as version 2. Calling the compiled `tickSimulation` then threw **`TypeError: product.enabledFeatures is not iterable`**.

**Reproduction path B — legacy chat contact:** Import a contact with `history` but no `messages`, then open that contact in the Smartphone modal. The modal's direct `.messages.map` access has no fallback.

**Impact:** A partial or older save can be accepted as normalized and then crash the core simulation or a modal render. Because normalization stamps the state with the current version without actually migrating nested structures, the apparent migration status is misleading.

**Classification:** Confirmed runtime-crash path for incomplete product records; chat-contact crash is confirmed by UI source path. This is a compatibility/data-normalization issue, not an economy exploit.

---

### AT-23 — Sparse model active-parameter setting discounts training compute while total parameters inflate benchmark power

**Severity:** P1 — Critical  
**Area:** Model Lab / compute cost / training duration / benchmark integrity  
**Confidence:** Confirmed by compiled training-estimate and benchmark probes

**Evidence:**
- `src/game/ui/ModelEditorModal.tsx:279-282` treats `moe` and `reasoning_cot` as sparse architectures and accepts an `effectiveActiveParams` value as low as **0.5B**, even when total parameters are much larger.
- `ModelEditorModal.tsx:811-818` allows the frontier total-parameter slider to reach **2,000B**.
- `ModelEditorModal.tsx:846-864` exposes an active-parameters slider with a minimum of **0.5B** and maximum equal to total parameters, without a minimum active/total ratio.
- `ModelEditorModal.tsx:284-296` uses active parameters to calculate estimated training days and the associated owned/cloud GPU-day cost.
- `src/game/simulation/rules.ts:226-248` calculates training FLOPs and duration from active parameters for sparse architectures.
- In contrast, `rules.ts:322-327` calculates `basePower` from the full `paramsB` value. Active parameters affect the Chinchilla/ratio calculation, but the enormous total parameter count still drives the benchmark's base model-power term.

**Reproduction path:**
1. In Model Lab, select the Frontier scale and a sparse architecture (MoE or Sparse CoT).
2. Set total parameters to **2,000B**.
3. Set active parameters to **0.5B**.
4. Keep the same token budget, two-GPU allocation, dataset blend, and remaining training configuration.
5. Compare with the same 2,000B model using 360B or 2,000B active parameters.

**Runtime probe:** Using the Model Lab's default dataset mix and default alignment/focus/LoRA/attention/schedule settings, with 140B tokens, two 312-TFLOP GPUs, and FP8:

| Total parameters | Active parameters | Estimated training days | Owned compute estimate | Overall benchmark |
|---:|---:|---:|---:|---:|
| 2,000B | 0.5B | **10** | **$640** | **85** |
| 2,000B | 360.5B | 6,978 | $446,592 | 49 |
| 2,000B | 2,000B | 38,710 | $2,477,440 | 49 |

The 0.5B active configuration is approximately **698× faster and cheaper** than the 360.5B active comparison, while receiving **36 more overall benchmark points**. Compared with 2,000B active, the estimate is 3,871× faster/cheaper. These numbers are produced by invoking the compiled source functions used by the UI/engine; they are not a claim that a real 2T model can be trained on this hardware in ten days.

**Impact:** A player can configure a frontier-scale model with a huge nominal capacity, pay training cost based on a tiny active count, and still receive benchmark power based on the huge total count. This can produce an implausibly high-scoring frontier model at a fraction of the intended time and compute cost, undermining the model progression and hardware economy.

**Classification:** Confirmed cross-formula exploit. The issue is the inconsistent use of total versus active parameter counts across training-cost and benchmark calculations, not merely an unrealistic model configuration.

---

## Verification addendum — third runtime-focused pass

- Recompiled the original TypeScript simulation modules (`types.ts`, `constants.ts`, `rules.ts`, `engine.ts`, and `storage.ts`) using the available TypeScript compiler. The project source files were not modified.
- **AT-19:** Ran the original `tickSimulation` on a sandbox test state. With all six features active for 30 days, subscribers rose from 25 to 356. A no-feature control rose from 25 to 117. Disabling the features immediately before the February 1 rollover caused the monthly reconciliation to record $539 product-operation cost and $0 feature maintenance.
- **AT-20:** Traced the crisis choice handler and searched the full `src` tree for `hireRetentionCost`; the field is declared and generated but never consumed by a resolution path.
- **AT-21:** Invoked the compiled `calculateTeamModifiers` function. A +15 productivity event applied through both employee productivity and global bonus gave a 1.39 research-speed multiplier, versus 1.33 when applied through either path alone.
- **AT-22:** Passed a product record without `enabledFeatures` through the compiled `normalizeGameState`, then invoked `tickSimulation`. The normalizer retained the incomplete product and the next tick threw `TypeError: product.enabledFeatures is not iterable`.
- **AT-23:** Invoked compiled `estimateTrainingDays` and `calculateBenchmarkScores` with the same 2,000B MoE model, token budget, GPU configuration, dataset blend, and default Model Lab settings; only active parameters changed. Results are tabulated above.
- The new findings were validated through compiled source functions and UI-to-engine tracing, not a full browser automation playthrough. No fixes, balance adjustments, or source-code edits were made.

