import type { Chapter } from "../schema";

export const sreFundamentals: Chapter = {
  id: "sre-fundamentals",
  slug: "fundamentals",
  categoryId: "sre",
  title: "SRE Fundamentals",

  description:
    "Site Reliability Engineering as a discipline: SLIs, SLOs, SLAs, error budgets and burn rate, the four Golden Signals, toil, blameless postmortems, and the exact arithmetic behind 'how much downtime does a 99.9% SLO actually allow' — the single most interview-tested topic on this site.",

  summary:
    "SRE treats reliability as a measured, bounded engineering problem instead of an unbounded aspiration. You pick a Service Level Indicator (SLI) — a precise measurement of user-facing behavior — set a Service Level Objective (SLO) as an internal target for that SLI over a time window, and derive an error budget: the amount of unreliability you're allowed before you must stop shipping features and prioritize reliability work instead. Burn rate tells you how fast that budget is being consumed right now, which is what pages should actually be based on — not 'is anything imperfect,' but 'are we about to run out of budget.' Everything else in the discipline (Golden Signals, toil reduction, blameless postmortems, capacity planning) exists to keep that budget honest and to make sure the same incident doesn't quietly happen again.",

  whyItExists: `Traditional Ops/DevOps reliability work is usually framed as an unbounded mandate: "keep it up," "be as reliable as possible," "don't let it break." That sounds responsible, but it's operationally incoherent — it gives engineering no way to reason about the real trade-off between shipping velocity and reliability, because there's no number attached to "reliable enough." In practice this produces one of two failure modes: teams either over-invest in reliability (gold-plating a service nobody needed five nines from, at the cost of feature velocity), or under-invest until a bad enough outage forces a reactive scramble, with no agreed-upon threshold that would have triggered action earlier.

Site Reliability Engineering, as defined by Google's SRE books, is the application of software-engineering rigor — measurement, automation, treating operations as an engineering problem with engineering solutions rather than a purely manual, reactive discipline — to running production systems. Concretely, SRE differs from traditional Ops in a few specific, load-bearing ways:

**Reliability is quantified, not aspirational.** Instead of "keep it up," you define an SLI (the exact thing you measure) and an SLO (the exact target for it over a time window). "99.9% of requests complete successfully in under 300ms, measured over a rolling 30 days" is falsifiable and dashboardable in a way "be reliable" never is.

**Reliability is bounded, not maximized.** The SLO implies its inverse: an error budget — the amount of unreliability you're allowed to have and still be meeting the target. Once that budget defines "success," the natural next step is that it also defines "too much" — when the budget is exhausted, there's a pre-agreed consequence (typically: pause non-critical feature releases, redirect engineering effort to reliability work) rather than an ad hoc argument every time. This is the mechanism that resolves the reliability-vs-velocity trade-off: as long as budget remains, ship fast; once it's gone, the team's own prior agreement — not a manager's mood — forces a pause.

**Operations problems get engineering solutions, capped by a toil budget.** Classic Ops absorbs an ever-growing amount of manual, repetitive work (restarting things, manually running the same remediation script, hand-editing configs) as a system scales, because nothing forces that work to be automated away. SRE explicitly caps the fraction of an engineer's time that can go to this kind of "toil" (commonly capped around 50%), which creates constant pressure to automate a repeated manual task out of existence rather than normalizing it as "just what the on-call rotation does."

**Failure is treated as a data source, not a blame target.** Blameless postmortems exist because SRE treats an incident primarily as evidence about where the system's model of itself was wrong — punishing the human who happened to be holding the pager when it broke destroys the incentive for anyone to report the full, honest sequence of events next time, which is the only way the same failure gets prevented rather than merely apologized for.

None of this replaces DevOps practices (CI/CD, IaC, automation) — SRE is best understood as a specific, opinionated, measurement-driven way of operationalizing "reliability" as one of the things a software team engineers for, with the same rigor it applies to features.`,

  simpleExplanation: `**Simple:** SRE is like a budget for how unreliable you're allowed to be. If your service is supposed to be up 99.9% of the time, that means you're "allowed" about 43 minutes of downtime a month — no more, no less. As long as you're under that number, ship new features as fast as you want. The moment you blow through it, everyone stops shipping features and fixes reliability instead. It's not "never break anything" — it's "you have a small, known amount of breaking room, spend it wisely."

**Engineer:** SRE operationalizes reliability as a quantity, not a quality. You define a Service Level Indicator (SLI) — a precise, continuously measured signal of user-facing behavior (e.g. the proportion of HTTP requests returning a non-5xx status within a latency threshold). You set a Service Level Objective (SLO) — an internal target for that SLI over a rolling window (e.g. 99.9% over 30 days). The SLO's complement is the error budget: the (1 − SLO) fraction of the window you're permitted to spend on failures. Burn rate is the current rate of error-budget consumption relative to the sustainable rate that would exactly exhaust the budget at the end of the window — and it's what alerting should page on, because a burn rate of 1x means "on track to just barely meet the SLO," while a burn rate of 10x+ means "if this continues, the SLO will be blown well before the window ends," which is the only thing that actually justifies waking someone up at 3am.`,

  underTheHood: `The exact arithmetic behind error budgets is the single most commonly interview-tested calculation in SRE. Walk through it precisely.

**Step 1 — total time in the window.** A 30-day month has 30 × 24 × 60 = 43,200 minutes.

**Step 2 — apply the allowed failure fraction.** An SLO of 99.9% availability allows (100% − 99.9%) = 0.1% of that window to be "down" (by whatever your SLI defines as down) and still meet the target:

43,200 minutes × 0.1% (0.001) = **43.2 minutes** of allowed downtime per 30-day month.

That's it — that's the entire error budget for that period. Once you've been down for a cumulative 43.2 minutes in the current 30-day window, you have zero budget left; any further downtime is now an SLO breach, not "within tolerance."

**Step 3 — burn rate: how fast is the budget being spent.** The budget being 43.2 minutes doesn't tell you whether that's a crisis or a Tuesday — that depends entirely on how fast it's being consumed relative to how much of the window remains. Two outages that each consume the full 43.2-minute budget:

- **Spread across the month**, a few minutes here and there from routine blips — this is a slow, steady burn. By the time you notice via a weekly dashboard review, the appropriate response is a ticket: investigate the recurring source, fix it before next month.
- **Consumed all at once, in a single 1-hour outage** — this is an extremely high burn rate. The sustainable pace would spend that same 43.2 minutes over the full 720 hours (30 days × 24h) of the month; spending all of it in 1 hour means you're burning roughly **720× faster than sustainable** (720 hours ÷ 1 hour). That is exactly the signal that should page a human immediately — not "an error happened," but "at this rate, we will blow through an entire month's error budget before anyone would otherwise notice."

This is why mature SRE alerting pages on **burn rate over a short window** (e.g. "we've burned 2% of the 30-day budget in the last hour" — a fast-burn alert) in addition to a slower, longer-window check (e.g. "we've burned 10% of the budget over the last 6 hours" — a slow-burn alert that still deserves same-day attention but not a 3am page). A single static "any 5xx" alert can't distinguish these two situations; burn-rate-based alerting can.

**The full downtime-budget table**, computed precisely (not approximated) for a 365-day year, a 30-day month, and a 7-day week:

| SLO tier | Allowed downtime / year | Allowed downtime / 30-day month | Allowed downtime / week |
|---|---|---|---|
| 99% | 87.6 hours (3.65 days) | 7.2 hours (432 min) | 1.68 hours (100.8 min) |
| 99.9% | 8.76 hours (525.6 min) | 43.2 min | 10.08 min |
| 99.95% | 4.38 hours (262.8 min) | 21.6 min | 5.04 min |
| 99.99% | 52.56 min | 4.32 min (259.2 sec) | 1.008 min (60.48 sec) |
| 99.999% | 5.256 min (315.36 sec) | 25.92 sec | 6.048 sec |

Notice the shape of this table: **each additional "9" cuts the allowed downtime by roughly 10×.** Going from 99.9% to 99.99% doesn't sound like a big jump on paper, but it's the difference between "43 minutes a month, enough for a full deploy-and-rollback cycle to go wrong" and "4.3 minutes a month, barely enough for one bad blip." This is exactly why teams should never casually pick 99.99% or 99.999% as an SLO without first checking whether their architecture, deploy process, and on-call response time can plausibly operate within a downtime budget measured in single-digit minutes or seconds per month — chasing an extra 9 has real, often disproportionate, engineering cost.`,

  architecture: {
    type: "flow",
    direction: "vertical",
    caption: "The SLO lifecycle — a closed loop, not a one-time setup: each postmortem feeds back into how the next SLO is defined.",
    nodes: [
      {
        id: "define-sli",
        label: "Define SLI",
        description:
          "Decide precisely what to measure — the Service Level Indicator. Not \"is the service healthy\" but a specific, computable ratio: e.g. \"proportion of HTTP requests to /checkout that return non-5xx within 300ms.\" If the SLI is vague or unmeasurable, everything downstream (SLO, error budget, alerting) inherits that vagueness.",
      },
      {
        id: "set-slo",
        label: "Set SLO",
        description:
          "Attach a target and a time window to the SLI — e.g. \"99.9% of requests over a rolling 30 days.\" The SLO should be set from real user expectations and historical performance data, not copy-pasted from a vendor's marketing page or picked because it sounds impressive; an SLO nobody can realistically hit (or one so loose it's meaningless) breaks the whole downstream mechanism.",
      },
      {
        id: "measure",
        label: "Measure continuously",
        description:
          "Instrument the SLI in production (via metrics/traces feeding a system like Prometheus) and compute it continuously over the rolling window, not just when someone remembers to check. This is what turns the SLO from a document into a live, queryable number.",
      },
      {
        id: "error-budget",
        label: "Track Error Budget",
        description:
          "Derive the remaining budget directly from the SLO and the measured SLI: (1 − SLO) of the window is the total allowance; subtract what's already been consumed. This number should be visible on a dashboard the whole team can see — it's the single source of truth for \"can we ship the risky thing this week.\"",
      },
      {
        id: "burn-rate-alert",
        label: "Burn-rate Alert",
        description:
          "Page based on the *rate* of budget consumption, not on raw error counts — a fast burn (e.g. the budget would be fully consumed within a few hours at the current rate) pages immediately; a slow burn (would exhaust the budget in days, not hours) can wait for business-hours triage. This is what keeps alerting proportional to actual urgency instead of noisy.",
      },
      {
        id: "incident-response",
        label: "Incident Response",
        description:
          "A human (or automated remediation) responds to the page, mitigates the immediate impact (rollback, failover, scale-up), and restores the SLI — the goal in this phase is stopping the bleeding, not yet understanding root cause in full.",
      },
      {
        id: "postmortem",
        label: "Blameless Postmortem",
        description:
          "After mitigation, the team documents what happened, why the system's actual behavior diverged from its assumed behavior, and what structural (not individual-blame) changes prevent recurrence — written on the assumption that everyone involved acted reasonably given what they knew at the time.",
      },
      {
        id: "feedback",
        label: "Feedback into next SLO",
        description:
          "Findings feed back into the top of the loop: maybe the SLI needs to measure something it currently misses, maybe the SLO's target or window was unrealistic, maybe the alert thresholds need tuning. SRE is a closed loop, not a one-time setup — this is the step teams most often skip, leaving the same gap to bite them again next quarter.",
      },
    ],
  },

  howItWorks: `**SLI vs SLO vs SLA — the distinction that gets tested in almost every SRE interview:**

- **SLI (Service Level Indicator)** is the actual measured thing — a number you compute from real telemetry. Example: "the percentage of requests to the checkout API that complete in under 300ms, measured over the last 30 days." It's just a measurement; it has no target attached yet.
- **SLO (Service Level Objective)** is the internal target for that SLI, over a defined window: "99.9% of requests in under 300ms, over a rolling 30 days." This is what error budgets and burn-rate alerting are computed against. SLOs are set by the team that owns the service, informed by what users actually need and what the architecture can realistically sustain.
- **SLA (Service Level Agreement)** is the external, usually contractual, promise made to customers — and it should almost always be set *looser* than the internal SLO, to leave margin. If your real target is 99.9%, you might promise customers only 99.5% in the SLA, with financial penalties (service credits, refunds) if you fall below that. The gap between SLO and SLA is deliberate safety margin: it lets you miss your internal target sometimes without ever breaching a contract, and it accounts for the fact that SLAs are harder to renegotiate than an internal target.

A common and costly mistake is setting the SLO equal to (or looser than) the SLA — that leaves zero internal margin, meaning any SLO miss is simultaneously a contractual breach with financial consequences.

**Toil** is repetitive, manual, operational work that is automatable, scales linearly with service size or traffic, and has no enduring value once done (it doesn't permanently improve the service — you'll just do it again tomorrow). Examples: manually restarting a stuck process because "that's just what you do," hand-running the same log-cleanup script every time disk fills up, manually approving the same category of routine request. SRE teams explicitly cap the percentage of time (commonly around 50%) spent on toil, because uncapped toil grows to consume all available engineering time as a system scales — every hour spent on toil is an hour not spent on the automation that would eliminate that toil permanently. Tracking toil as its own metric (not just "we're busy") is what makes it visible enough to actually reduce.

**Capacity planning** is forecasting future resource needs (compute, storage, connections, quotas) from expected growth in traffic/data, before you hit a hard limit under load — informed by historical growth trends, planned product launches, and known seasonal patterns (e.g. a retail flash sale). Good capacity planning treats headroom as a designed property (e.g. "provision to handle 3× current peak traffic") rather than something discovered the hard way during an incident. It also has to account for *dependency* capacity, not just your own service's — scaling your own pods up is meaningless if the database connection pool, a downstream rate limit, or a shared queue can't absorb the same increase.

**The four Golden Signals** — the four signals Google's SRE book identifies as sufficient, together, to characterize almost any service's health:

- **Latency** — how long requests take. A spike here means requests are taking longer than normal to complete; watch it split by success vs. failure, since a fast error (e.g. an immediate 500) and a slow success have very different implications even at the same average latency.
- **Traffic** — the demand being placed on the system (requests/sec, concurrent connections, messages/sec depending on the workload). A spike can be organic growth, a marketing-driven surge, a retry storm from an upstream client, or literal abuse (a DDoS or scraping bot) — traffic alone doesn't tell you which, but it's the signal that usually explains *why* the other three are moving.
- **Errors** — the rate of requests failing, explicitly (5xx, exceptions) or implicitly (200 with wrong content, or a response that violates a business-logic invariant). A spike isolated to errors, with traffic and latency both flat, points toward something that changed in the code or config — most classically, a bad deploy — rather than a load problem.
- **Saturation** — how "full" the system is relative to its capacity (CPU, memory, disk I/O, connection pool usage, queue depth). Saturation is the leading indicator the other three often lag behind: a resource approaching its limit predicts rising latency and errors before they're fully visible, which is why alerting on saturation trends (not just hard thresholds) catches problems earlier.

Reading these four together, not in isolation, is what actually diagnoses an incident — a single signal moving rarely tells the whole story on its own.`,

  realWorldExample: `**Scenario 1 — reading the four Golden Signals together as a diagnostic pattern.**

Suppose an SRE is paged and sees, simultaneously: Traffic ↑, Latency ↑, Errors ↑, and CPU (saturation) ↑. Read together, this is a coherent, single story: a genuine increase in incoming demand (Traffic ↑) is pushing a resource — likely CPU, but could be a connection pool or thread pool — toward its limit (Saturation ↑). As that resource nears exhaustion, requests start queueing behind it, which raises average request duration (Latency ↑). Once queueing gets bad enough that requests exceed a timeout, or a resource is fully exhausted and starts rejecting work, some fraction of those queued requests start failing outright (Errors ↑). The four signals moving together, in that specific causal order, point straight at **capacity — the system is being asked to do more work than it currently has headroom for.** The fix is almost always some combination of scaling out (more replicas/instances), scaling up a specific bottlenecked resource, or shedding/rate-limiting excess load — not touching application logic.

Now contrast that with a **different pattern**: Errors ↑ alone, while Traffic and Latency both stay flat (or even Latency drops, because failing fast is quicker than succeeding). This is a very different story — there's no load problem here at all; demand hasn't changed and the system isn't struggling to keep up with volume. An isolated error spike with everything else flat is the signature of **something that changed in the system itself**, most classically a bad deploy (a new code path throwing an exception, a config change pointing at the wrong dependency, a broken database migration) rather than a resource question. The fix here is almost always a rollback or a targeted code/config fix, not adding capacity — and adding capacity in response to this pattern would do nothing, because the problem was never about having enough resources.

The core interview lesson: **don't reason about the Golden Signals one at a time.** The same "Errors ↑" fact means something completely different depending on whether it arrives bundled with a saturation/latency/traffic story (capacity problem) or arrives in isolation against an otherwise flat baseline (a change/regression problem).

**Scenario 2 — a 99.99% SLO with the error budget nearly exhausted mid-quarter.**

A service has a quarterly 99.99% availability SLO. Two months into the quarter, the error-budget dashboard shows 90% of the budget already consumed — at that pace, the SLO will be blown well before quarter-end. The correct response, in order:

1. **Freeze non-critical releases** against this service immediately — the error budget policy (agreed in advance, not improvised) is exactly what authorizes this pause without it being a political argument between product and engineering.
2. **Prioritize reliability work over new features** for the remainder of the budget shortfall — reallocate the team's near-term roadmap toward fixing whatever has been consuming the budget.
3. **Investigate the top burn-rate contributor specifically** — pull up the incidents/errors from the current quarter ranked by how much budget each one consumed, rather than treating "reliability work" as vague busywork; usually one or two incidents (a flaky dependency, a specific endpoint, a recurring deploy-time blip) account for the majority of the consumption, and fixing that one thing recovers far more budget than broad, unfocused hardening.
4. Only after the specific contributor is addressed and the burn rate has genuinely slowed does it make sense to resume normal feature velocity — resuming early, before the root cause is fixed, just repeats the same budget drain next month.

This is precisely why an error budget policy has to be written and agreed *before* it's needed — deciding "should we freeze releases" in the middle of an active budget crisis, under pressure from whichever stakeholder is most vocal that week, defeats the entire purpose of having a pre-agreed, numeric trigger.`,

  commands: [
    {
      id: "promql-fast-burn",
      command: "Fast-burn-rate alert query",
      syntax: "sum(rate(http_requests_total{code=~\"5..\"}[1h])) / sum(rate(http_requests_total[1h])) > (14.4 * (1 - 0.999))",
      description:
        "A multi-window, multi-burn-rate PromQL pattern (from Google's SRE workbook): compares the short-window error ratio against a multiple of the allowed error rate implied by the SLO. A burn-rate multiplier around 14.4x on a 1-hour window is the classic \"page immediately, budget will be gone in about 2 days at this rate\" threshold for a 99.9% SLO.",
      example:
        "sum(rate(http_requests_total{job=\"checkout\",code=~\"5..\"}[1h])) / sum(rate(http_requests_total{job=\"checkout\"}[1h])) > 0.0144",
      devOpsUseCase: "Wiring an Alertmanager rule that pages only when the error budget is being burned fast enough to matter, not on every transient blip.",
      productionUseCase: "The primary page-worthy alert behind an availability SLO in a Prometheus/Grafana-based observability stack.",
      commonMistake: "Alerting on a single short window only — a short-window-only alert fires (and clears) on brief blips that don't meaningfully threaten the budget, training the team to ignore pages.",
      interviewQuestion: "Why do mature SLO alerting setups use multiple burn-rate windows (e.g. 1h and 6h) instead of one?",
    },
    {
      id: "promql-error-budget-remaining",
      command: "Remaining error budget query",
      syntax: "1 - ((1 - slo_target) - sum(increase(http_requests_total{code=~\"5..\"}[30d])) / sum(increase(http_requests_total[30d])))",
      description:
        "Computes the fraction of the 30-day error budget still remaining by comparing the actual observed error ratio over the window against the allowed error ratio implied by the SLO target.",
      example: "budget_remaining_ratio = (allowed_errors - actual_errors) / allowed_errors",
      devOpsUseCase: "Feeding a team-visible dashboard panel showing 'error budget remaining' as a single, always-current number.",
      productionUseCase: "The number a release manager checks before approving a risky deploy in the current SLO window.",
      commonMistake: "Computing this only at quarter/month boundaries instead of continuously, so the team only discovers the budget is gone after it's already been exhausted for days.",
      interviewQuestion: "How would you compute remaining error budget from raw request/error counters in Prometheus?",
    },
    {
      id: "promql-latency-sli",
      command: "Latency SLI query",
      syntax: "histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le))",
      description:
        "Computes the p95 request latency from a Prometheus histogram metric — a common latency SLI basis (e.g. \"95% of requests complete under 300ms\").",
      example: "histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket{job=\"checkout\"}[5m])) by (le))",
      devOpsUseCase: "Defining the latency half of a combined availability+latency SLI for an HTTP service.",
      productionUseCase: "Backing a Grafana panel and a burn-rate alert for a latency-based SLO.",
      commonMistake: "Using an average instead of a percentile — averages hide the tail latency that actually causes user-visible timeouts.",
      interviewQuestion: "Why do SLIs almost always use a percentile (p95/p99) rather than an average for latency?",
    },
    {
      id: "sloth-generate",
      command: "sloth generate",
      syntax: "sloth generate -i slo-checkout.yaml -o ./prometheus-rules/",
      description:
        "Sloth is an SLO-as-code tool that takes a simple SLO definition (SLI query, target, time window) and generates the full set of Prometheus recording and multi-window burn-rate alerting rules for you, so teams don't hand-write the burn-rate math for every service.",
      example: "sloth generate -i slo-checkout.yaml -o ./prometheus-rules/checkout-slo.yaml",
      devOpsUseCase: "Standardizing SLO definitions as version-controlled YAML alongside application code, reviewed the same way as any other config change.",
      productionUseCase: "Generating consistent burn-rate alerting rules across dozens of services without every team re-deriving the multi-window math by hand.",
      commonMistake: "Hand-writing bespoke alert thresholds per service instead of generating them from the SLO definition — thresholds drift out of sync with the stated SLO over time.",
      interviewQuestion: "What's the advantage of defining SLOs as code (e.g. via Sloth or a similar tool) instead of ad hoc PromQL per service?",
    },
    {
      id: "promql-saturation",
      command: "Saturation (CPU throttling) query",
      syntax: "rate(container_cpu_cfs_throttled_periods_total[5m]) / rate(container_cpu_cfs_periods_total[5m])",
      description:
        "Computes the fraction of CPU scheduling periods in which a container was throttled — a saturation signal that can precede visible latency/error increases, since throttling adds delay before requests actually start failing.",
      example: "rate(container_cpu_cfs_throttled_periods_total{pod=\"checkout-7f8b9c\"}[5m]) / rate(container_cpu_cfs_periods_total{pod=\"checkout-7f8b9c\"}[5m])",
      devOpsUseCase: "Building the Saturation panel of a Golden Signals dashboard for a containerized service.",
      productionUseCase: "Catching a capacity problem before it shows up as customer-facing latency or errors.",
      commonMistake: "Only tracking raw CPU utilization percentage and missing throttling that can occur well before 100% utilization is reached.",
      interviewQuestion: "Why is CPU throttling a more direct saturation signal for a containerized workload than raw CPU utilization?",
    },
    {
      id: "toil-tracking",
      command: "Toil-time tracking convention",
      syntax: "Tag each on-call ticket/task as toil=true|false during triage",
      description:
        "Not a CLI tool but a lightweight practice: tagging operational work as toil or engineering at the point it's done, so the fraction of time spent on toil is an actual measured number instead of a vague impression, which is what makes a toil cap (e.g. under 50%) enforceable.",
      example: "Weekly on-call report: 18 tickets closed, 11 tagged toil (61%) -> over the target cap, escalate for automation investment.",
      devOpsUseCase: "Giving a team hard data to justify investing sprint time in automating a specific repeated manual task.",
      productionUseCase: "The evidence base behind a quarterly review of 'what should we automate next.'",
      commonMistake: "Treating 'we're busy' as equivalent to 'we're doing valuable engineering work' without distinguishing toil from work that produces lasting improvement.",
      interviewQuestion: "What makes a task toil rather than just 'operational work,' and why does SRE cap it?",
    },
  ],

  lab: {
    objective:
      "Given a service's real request and failure counts for a 30-day month, calculate its actual SLI, compare it against a stated SLO, compute the remaining error budget, and decide whether a risky deploy should proceed this week.",
    prerequisites: [
      "Basic comfort with percentages and ratios — no tooling required, this lab is pure calculation applied to realistic numbers",
      "Optional: a spreadsheet or calculator to check your arithmetic",
    ],
    steps: [
      "Given data: the `checkout` service handled 12,000,000 requests over the current 30-day rolling window, of which 5,400 resulted in a 5xx error.",
      "Calculate the actual SLI: successful requests = 12,000,000 - 5,400 = 11,994,600. SLI = 11,994,600 / 12,000,000 = 99.955%.",
      "The team's stated SLO for this service is 99.95% success rate over 30 days. Compare: is the actual SLI (99.955%) meeting, exactly at, or missing the SLO (99.95%)? (It's meeting it, but only barely.)",
      "Calculate the total error budget in request count: allowed failure rate = 100% - 99.95% = 0.05%. Allowed failures = 12,000,000 x 0.0005 = 6,000 requests.",
      "Calculate budget consumed so far: 5,400 actual failures out of 6,000 allowed = 90% of the entire month's error budget already used.",
      "Calculate budget remaining: 6,000 - 5,400 = 600 requests' worth of budget left, i.e. only 10% of the month's error budget remains.",
      "There are 10 days left in the current 30-day window. A risky deploy is scheduled for this week that historically causes a brief spike in 5xx errors during rollout. Decide: should it proceed as scheduled, or be delayed/de-risked?",
    ],
    expectedOutput:
      "SLI = 99.955%, technically still meeting the 99.95% SLO, but with only 10% (600 requests' worth) of the month's error budget remaining and 10 days still left in the window. Any further failures beyond ~600 requests over the rest of the month will breach the SLO.",
    challenge:
      "Recalculate assuming the SLO were instead 99.99% (not 99.95%) with the same traffic and failure counts, and determine whether the service is currently meeting or already breaching that tighter target.",
    solution:
      "At 99.99%, allowed failures = 12,000,000 x 0.0001 = 1,200 requests. Actual failures (5,400) already exceed the allowed 1,200 by more than 4x — the service would already be in active SLO breach, not just low on budget. This demonstrates concretely how much less room a tighter SLO tier leaves: the same real-world failure count is 'mostly fine, watch it' under one target and 'already broken' under a stricter one.",
    interviewTakeaway:
      "Given this data, the right call is to delay or de-risk the deploy (e.g. deploy behind a feature flag to a small percentage of traffic first, or schedule it for a lower-traffic window with fast rollback ready) rather than proceed as normal — with only 600 requests of budget left and 10 days remaining, a deploy that historically causes error spikes could easily push the service into an outright SLO breach. This is exactly the kind of budget-aware decision an error budget is meant to make possible: not a blanket 'no deploys ever,' but a specific, numeric read on how much risk the team can currently afford.",
  },

  troubleshootingScenarios: [
    {
      id: "error-budget-exhausted-mid-quarter",
      title: "Error budget exhausted mid-quarter",
      symptoms: [
        "The error-budget dashboard shows 100% of the quarter's (or month's) budget already consumed, with significant time still remaining in the window",
        "Product/engineering leadership is pushing to ship a large feature release regardless",
      ],
      possibleCauses: [
        "A single large incident (or a few) consumed most of the budget, rather than many small ones",
        "The SLO itself was set unrealistically tight relative to the system's actual architecture and failure modes",
        "There is no error budget policy actually agreed upon in advance, so 'exhausted' has no defined consequence",
        "Budget consumption wasn't tracked continuously, so the team only discovered the exhaustion well after the fact",
      ],
      commands: [
        "Query cumulative error-budget-consumed-by-incident over the window, ranked descending, to find the top contributor",
        "sum(increase(http_requests_total{code=~\"5..\"}[30d])) by (incident_id) — if incidents are tagged in metrics/logs",
        "Review the incident timeline against the error-budget dashboard to correlate exactly when the largest drops occurred",
        "Check whether the SLO's target/window were set from real historical data or picked arbitrarily",
      ],
      rootCause:
        "Almost always, budget exhaustion is concentrated in one or two specific incidents or a single chronically flaky dependency, not spread evenly across many small issues — the aggregate 'budget consumed' number hides this until you break it down by cause.",
      fix:
        "Freeze non-critical releases per the (ideally pre-agreed) error budget policy, identify and fix the top burn-rate contributor specifically rather than doing vague broad hardening, and only resume normal velocity once the burn rate has genuinely slowed.",
      prevention:
        "Write and socialize an error budget policy *before* it's ever needed, so the response is a pre-agreed mechanical trigger instead of a political negotiation during an active budget crisis; track budget consumption continuously and visibly, not just at period boundaries.",
    },
    {
      id: "alert-fatigue",
      title: "Alert fatigue — too many low-value pages, on-call burnout",
      symptoms: [
        "On-call engineers report being paged frequently for issues that turn out to self-resolve or require no action",
        "Real, actionable incidents get missed or delayed because engineers have started reflexively acknowledging and dismissing pages",
      ],
      possibleCauses: [
        "Alerts are based on raw thresholds (e.g. 'any 5xx') rather than burn rate relative to the error budget, so every transient blip pages",
        "Alerts fire on causes (high CPU, a single failed request) rather than symptoms (user-facing impact), catching many non-impactful blips",
        "No distinction between 'page a human now' and 'file a ticket for business hours' severities — everything pages the same way",
        "Alert thresholds were copy-pasted from another service without validating they fit this service's actual traffic/error baseline",
      ],
      commands: [
        "Pull a 30/90-day report of every page: was it actionable, did it require human intervention, did it correlate with real user impact",
        "Cross-reference paged alerts against the SLO/error-budget dashboard to see how many actually corresponded to meaningful budget consumption",
        "Review alert rules for ones based on raw counts/thresholds rather than burn-rate-over-a-window",
      ],
      rootCause:
        "The alerting is symptom-blind — it fires on internal signals (a metric crossing a fixed number) rather than on actual, budget-relevant user impact, so it can't distinguish a real emergency from routine noise.",
      fix:
        "Rebuild paging alerts around multi-window burn-rate thresholds tied to the SLO (fast burn pages immediately, slow burn files a ticket for business hours), and retire or downgrade any alert that historically never corresponded to real user-facing impact.",
      prevention:
        "Treat every alert as needing to justify its own existence periodically — track and review each alert's actionability rate, and require new alerts to be tied to a specific SLI/SLO rather than an arbitrary internal metric threshold.",
    },
    {
      id: "golden-signals-mystery-latency-spike",
      title: "Golden Signals show a latency spike with completely normal traffic and error rate",
      symptoms: [
        "p95/p99 latency has risen noticeably on a dashboard",
        "Traffic volume is flat/normal and the error rate is flat/normal — nothing else looks obviously wrong",
      ],
      possibleCauses: [
        "A downstream dependency (database, third-party API, internal service) has gotten slower without failing outright, and this service is waiting on it synchronously",
        "A slow, non-fatal resource leak (connection pool exhaustion building up, GC pauses lengthening) that hasn't yet caused outright failures",
        "A specific request pattern or a small subset of 'heavy' requests (a particular customer, a particular query shape) has increased in proportion without raising overall traffic count",
        "A recent, seemingly unrelated deploy introduced an inefficient code path (e.g. an N+1 query, a missing cache) that adds latency without causing errors",
      ],
      commands: [
        "Break latency down by endpoint/route rather than looking at an aggregate number — a mystery spike is often concentrated in one specific path",
        "Check downstream dependency latency dashboards directly (database query time, third-party API response time) rather than assuming the problem is local",
        "Correlate the start time of the latency rise precisely against the deploy history and any dependency-side changes",
        "Check saturation signals (connection pool usage, GC pause time, queue depth) even though CPU/error rate look normal — saturation can rise before it visibly breaks anything",
      ],
      rootCause:
        "Because traffic and errors are both flat, the cause is very unlikely to be a load/capacity problem in the classic sense — it's something specific that got slower (a dependency, a query pattern, a code path) without yet crossing into outright failure, which is exactly why isolated latency spikes require a narrower, more surgical investigation than a full four-signal capacity incident.",
      fix:
        "Once the specific slow dependency/code path/request pattern is identified, fix it directly (add a missing index or cache, parallelize a serial dependency call, patch the inefficient code path introduced by a recent deploy) rather than scaling out replicas, which won't help a latency problem that isn't caused by insufficient capacity.",
      prevention:
        "Instrument latency per-endpoint and per-dependency (not just as one aggregate number) from the start, so a narrow, isolated latency regression is visible and attributable immediately instead of looking like an unexplained mystery.",
    },
    {
      id: "recurring-postmortem-same-root-cause",
      title: "A postmortem keeps recurring — same root cause every incident despite 'fixes'",
      symptoms: [
        "Multiple postmortems over several months name the same or a very similar underlying root cause",
        "Each postmortem lists an action item that was completed, yet the same failure mode returns later",
      ],
      possibleCauses: [
        "The 'fix' each time addressed a symptom (restart the process, bump a timeout, add a manual runbook step) rather than the structural root cause",
        "Action items from previous postmortems were tracked as tickets but never actually prioritized or completed before the next incident",
        "The postmortem process focuses on narrating what happened without a rigorous 'why did our system/process allow this' analysis (e.g. no real 5-whys or contributing-factor analysis)",
        "Blame-oriented postmortems in the past discouraged people from surfacing the full, uncomfortable truth about a systemic gap, so the same gap was never actually named",
      ],
      commands: [
        "Diff the current postmortem's root cause and contributing factors against prior postmortems for this same service explicitly, in writing",
        "Check whether previous postmortems' action items were structural (code/architecture/process change) or purely reactive (restart, manual workaround)",
        "Verify whether prior action items were actually completed, and if not, why they were deprioritized",
      ],
      rootCause:
        "The organization has been treating the *symptom* of each incident as the thing to fix, rather than tracing back to the structural gap (a missing safeguard, an untested assumption, a process that relies on a human remembering a manual step) that keeps producing that same symptom under slightly different triggers.",
      fix:
        "Explicitly re-open the postmortem process for this recurring pattern and require the next action item to be structural (a code change, an added safeguard, an automated check) rather than another manual runbook step, and track it with the same priority as customer-facing feature work until it actually ships.",
      prevention:
        "Make postmortems genuinely blameless so people report the uncomfortable full truth rather than a sanitized version, require action items to be structural fixes (not just 'update the runbook'), and periodically audit whether past action items were actually completed rather than assuming a closed ticket means the fix shipped.",
    },
    {
      id: "slo-met-but-customers-still-unhappy",
      title: "SLO is technically being met, but customers still complain",
      symptoms: [
        "The dashboard shows the SLO comfortably met (e.g. 99.97% against a 99.9% target)",
        "Support tickets and customer complaints about reliability/performance continue at a level that doesn't match 'comfortably meeting target'",
      ],
      possibleCauses: [
        "The SLI doesn't actually measure what customers experience — e.g. it's measured at the load balancer, missing failures that happen client-side or in a CDN/edge layer",
        "The SLO's time window averages away short, sharp customer-impacting incidents (a 30-day window can look fine in aggregate while containing one very bad hour that customers definitely noticed)",
        "The SLI only covers one endpoint/flow (e.g. login) while customers are complaining about a different, unmeasured flow (e.g. checkout) that has no SLO coverage at all",
        "The SLO's success definition is too permissive (e.g. counts a slow-but-technically-200 response as 'success')",
      ],
      commands: [
        "Compare the SLI's exact measurement point (where in the request path it's captured) against where real user experience is actually determined",
        "Break down the aggregate SLI by shorter time buckets (hourly) to check whether it's hiding a short, sharp dip inside a fine-looking 30-day average",
        "Audit which specific endpoints/user flows have SLO coverage at all versus which are customer-facing but unmeasured",
      ],
      rootCause:
        "The SLI is measuring the wrong thing, at the wrong point, or over too coarse a window relative to what actually determines customer-perceived reliability — the SLO can be 'met' while genuinely not reflecting the customer experience it was meant to represent.",
      fix:
        "Redefine the SLI to be measured as close to the real user experience as possible (client-side or edge-measured where feasible), add SLO coverage for previously-unmeasured but customer-critical flows, and consider a shorter evaluation window or an additional short-window SLO alongside the long-window one so sharp dips aren't averaged away.",
      prevention:
        "Validate a new SLI against real customer complaint/support-ticket data before trusting it as the source of truth, and revisit SLI definitions periodically as the product's critical user flows change.",
    },
  ],

  commonMistakes: [
    "Treating SLOs as aspirational marketing targets instead of measured, enforced numbers with a real consequence attached when they're missed.",
    "Having no error budget policy at all, so when the budget is exhausted, nothing actually changes — the same feature velocity continues regardless, making the whole exercise theoretical.",
    "Blaming individuals by name in postmortems, which destroys psychological safety and ensures the next incident report is sanitized rather than fully honest.",
    "Creating far more alerts than the team can meaningfully act on, with no distinction between 'page now' and 'file a ticket,' training on-call engineers to ignore pages.",
    "Confusing SLA with SLO and setting the internal SLO equal to (or looser than) the external, contractual SLA — leaving zero internal safety margin before a miss becomes a financial/contractual breach.",
    "Picking an SLO tier (like 99.99% or 99.999%) because it sounds impressive, without checking whether the architecture, deploy process, and on-call response time can plausibly operate within that tier's downtime budget (measured in minutes or seconds per month).",
  ],

  bestPractices: [
    "Set SLOs from real historical performance and actual user expectations, not guesses or vendor marketing numbers, and revisit them periodically as the system and its users change.",
    "Write and socialize an error budget policy before it's ever needed — the exact, pre-agreed consequence of exhaustion (feature freeze, mandatory reliability sprint) should never be decided for the first time during an active crisis.",
    "Alert on burn rate relative to the error budget (multi-window, multi-burn-rate), not on raw error counts or thresholds copy-pasted between services.",
    "Run every postmortem as genuinely blameless, and require its action items to be structural fixes, not just updated runbook steps or manual workarounds.",
    "Track toil as an explicit, measured percentage of time, and treat crossing the cap as a trigger to invest in automation, not as a permanent staffing gap to just absorb.",
    "Make the error-budget-remaining number visible to the whole team (not buried in a report), so 'can we ship the risky thing this week' has a real, current, numeric answer instead of a guess.",
  ],

  comparisons: [
    {
      id: "sla-vs-slo-vs-sli",
      title: "SLA vs SLO vs SLI",
      columns: ["SLA", "SLO", "SLI"],
      rows: [
        {
          aspect: "Definition",
          values: [
            "A formal, often contractual promise to customers about a service level, typically with financial penalties/credits if missed",
            "An internal target for a specific SLI over a defined time window, deliberately set stricter than the SLA to leave a safety margin",
            "The actual measured indicator itself — a specific, computed ratio or measurement of real service behavior",
          ],
        },
        {
          aspect: "Who it's for",
          values: [
            "External — customers, legal/contracts, account management",
            "Internal — engineering, SRE, and product teams making day-to-day reliability-vs-velocity decisions",
            "Internal — the raw telemetry/metric engineers instrument, query, and dashboard",
          ],
        },
        {
          aspect: "Consequence of missing it",
          values: [
            "Contractual penalty: service credits, refunds, breach-of-contract risk, reputational/legal exposure",
            "The team's own error budget policy kicks in: feature freeze, mandatory reliability work, focused postmortem review",
            "Nothing directly — it's just a number; it only has consequences once compared against an SLO or SLA threshold",
          ],
        },
        {
          aspect: "Example value",
          values: [
            "99.9% monthly uptime guaranteed to customers, with service credits owed below that",
            "99.95% internal target over a rolling 30 days — deliberately tighter than the 99.9% SLA above it",
            "99.97% of requests returned successfully in the last 30 days (this quarter's measured, actual number)",
          ],
        },
      ],
    },
    {
      id: "horizontal-vs-vertical-scaling",
      title: "Horizontal vs Vertical Scaling",
      columns: ["Horizontal Scaling", "Vertical Scaling"],
      rows: [
        {
          aspect: "What changes",
          values: [
            "Add more instances/replicas of the same size",
            "Make an existing instance bigger (more CPU/RAM)",
          ],
        },
        {
          aspect: "Ceiling",
          values: [
            "Effectively unbounded — keep adding instances (assuming the workload can be distributed)",
            "Hard ceiling — the largest available machine size, and diminishing returns before that",
          ],
        },
        {
          aspect: "Downtime to scale",
          values: [
            "Usually none — new instances join a pool without disrupting existing ones",
            "Often requires a restart/resize event, causing at least brief unavailability of that instance",
          ],
        },
        {
          aspect: "Requirement",
          values: [
            "The workload must be able to run as multiple independent copies (stateless, or state externalized) behind a load balancer",
            "Works for anything, including inherently single-instance stateful systems that can't be trivially distributed",
          ],
        },
      ],
    },
  ],

  relatedConcepts: [
    { label: "Monitoring", href: "/monitoring" },
    { label: "Kubernetes Fundamentals", href: "/kubernetes/fundamentals" },
    { label: "DevSecOps", href: "/devsecops" },
  ],

  interviewQuestions: [
    {
      id: "q-beginner",
      level: "beginner",
      question: "What's the difference between SLI, SLO, and SLA?",
      answer:
        "An SLI (Service Level Indicator) is the actual measured thing, e.g. 'the percentage of requests completed in under 300ms.' An SLO (Service Level Objective) is the internal target for that SLI over a time window, e.g. '99.9% of requests in under 300ms, over 30 days.' An SLA (Service Level Agreement) is the external, usually contractual, promise made to customers — set looser than the SLO on purpose, often with financial penalties if missed, to leave the team margin before an internal miss becomes a contractual breach.",
    },
    {
      id: "q-intermediate",
      level: "intermediate",
      question: "How do you calculate an error budget from an SLO, and what does 'burn rate' mean?",
      answer:
        "The error budget is (1 - SLO target) applied to the length of the SLO's time window. For a 99.9% SLO over a 30-day month: 30 x 24 x 60 = 43,200 minutes total, x 0.1% = 43.2 minutes of allowed downtime for that month. Burn rate is how fast that budget is being consumed relative to the sustainable pace that would exhaust it exactly at the end of the window — e.g. consuming the entire 43.2-minute budget in a single 1-hour outage is roughly a 720x burn rate (720 hours in 30 days, all consumed in 1), which is what should trigger an immediate page, versus the same total downtime spread thinly across the whole month, which is a slow burn that can usually wait for a ticket.",
    },
    {
      id: "q-advanced",
      level: "advanced",
      question: "Why do the four Golden Signals need to be read together rather than one at a time?",
      answer:
        "Each signal in isolation is ambiguous. Traffic rising could be organic growth or abuse; Errors rising alone could be a bad deploy or a load problem; Latency rising alone could be a slow dependency or genuine saturation. But specific combinations tell a much more precise story: Traffic up + Saturation up + Latency up + Errors up together is a coherent capacity story (demand exceeding headroom causes queueing, which causes latency, which causes timeouts/errors) that calls for scaling or shedding load. Errors up alone, with Traffic and Latency both flat, points instead at something that changed in the system itself (a bad deploy or config change), which calls for a rollback, not more capacity. Reading the pattern across all four, not any single signal, is what actually distinguishes these two very different root causes and very different fixes.",
    },
    {
      id: "q-scenario",
      level: "scenario",
      question: "Your service has a 99.99% SLO but the error budget is being exhausted mid-quarter. What do you do?",
      answer:
        "Freeze non-critical releases against the service per the (ideally pre-agreed) error budget policy, and reprioritize the team's near-term work toward reliability instead of new features. Rather than doing vague, broad hardening, investigate the top burn-rate contributor specifically — pull incidents/errors ranked by how much budget each consumed; usually one or two specific issues (a flaky dependency, a particular endpoint, a recurring deploy-time blip) account for most of the consumption. Fix that specific contributor, confirm the burn rate has genuinely slowed, and only then resume normal feature velocity — resuming before the root cause is fixed just repeats the same budget drain.",
    },
    {
      id: "q-architecture",
      level: "architecture",
      question: "How would you design multi-window, multi-burn-rate alerting for a service's SLO, and why not just alert on a single threshold?",
      answer:
        "Use at least two windows: a short window (e.g. 1 hour) with a high burn-rate multiplier threshold (e.g. ~14.4x) that pages immediately for a fast, severe budget drain, and a longer window (e.g. 6 hours or more) with a lower multiplier that catches a slower, sustained drain that a short window alone might miss or that might self-resolve too quickly to page on. Requiring the alert to fire across both a short and a slightly longer window (rather than one) also filters out single brief blips that don't represent a sustained trend. A single fixed threshold on raw error rate can't make this distinction — it either fires on every transient blip (alert fatigue) or is set so loose that it misses a real, fast-draining incident.",
    },
    {
      id: "q-senior",
      level: "senior",
      question: "How is SRE different from traditional DevOps/Ops, concretely?",
      answer:
        "Traditional Ops/DevOps reliability work is usually an unbounded mandate ('keep it up,' 'be as reliable as possible'), which gives no principled way to balance reliability against shipping velocity, and tends to absorb an ever-growing amount of manual, repetitive work as the system scales. SRE applies software-engineering rigor to running production: it quantifies reliability as a specific, measured SLI/SLO rather than an aspiration; it bounds reliability work via an error budget with a pre-agreed policy for what happens when it's exhausted (rather than deciding ad hoc each time); it explicitly caps the fraction of time spent on toil, creating constant pressure to automate manual operational work out of existence instead of normalizing it; and it treats incidents as a data source via blameless postmortems focused on structural root cause, rather than treating an outage primarily as something to apologize for and move past. The common thread is that reliability becomes an engineered, measured property of the system with real numbers and real triggers attached, not a vague cultural value.",
    },
  ],

  quickRecall: `SLI = what you measure. SLO = your internal target. SLA = the (looser) external promise, often with financial penalties.

Error budget = (1 - SLO) x window length. Burn rate = how fast that budget is being spent right now.

Downtime budget table (recompute, don't guess):
  99%      -> 87.6 hr/yr    | 7.2 hr/month (432 min)   | 1.68 hr/week
  99.9%    -> 8.76 hr/yr    | 43.2 min/month           | 10.08 min/week
  99.95%   -> 4.38 hr/yr    | 21.6 min/month           | 5.04 min/week
  99.99%   -> 52.56 min/yr  | 4.32 min/month (259.2s)  | 1.008 min/week
  99.999%  -> 5.256 min/yr  | 25.92 sec/month          | 6.048 sec/week
  (each extra "9" cuts allowed downtime by roughly 10x)

Golden Signals, read TOGETHER not alone:
  Traffic up + Saturation up + Latency up + Errors up  => capacity problem (scale out / shed load)
  Errors up ALONE, traffic & latency flat              => bad deploy / regression (rollback, don't scale)

Error budget policy one-liner: budget exhausted => freeze non-critical releases, fix the top burn-rate contributor first, resume only once burn rate has actually slowed.

Toil = repetitive + manual + automatable + no enduring value -> cap it (~50%), don't normalize it.
Postmortems = blameless, and action items must be structural fixes, not "update the runbook."`,

  selfCheck: [
    {
      id: "sc-1",
      question:
        "A service has a 99.9% SLO measured over a rolling 30-day window. How much total downtime is it allowed in that 30-day window?",
      options: [
        {
          text: "About 43.2 minutes",
          correct: true,
          explanation:
            "Correct — 30 days x 24 x 60 = 43,200 minutes total; 0.1% of that (100% - 99.9%) is 43.2 minutes of allowed downtime for the month.",
        },
        {
          text: "About 8.76 hours",
          correct: false,
          explanation:
            "Incorrect — 8.76 hours is the allowed downtime per YEAR at 99.9%, not per 30-day month; it's easy to mix up the two windows, which is exactly why this distinction gets tested.",
        },
        {
          text: "About 7.2 hours",
          correct: false,
          explanation:
            "Incorrect — 7.2 hours (432 minutes) is the allowed monthly downtime for a 99% SLO, a full tier looser than 99.9%. Each additional '9' cuts the allowed downtime by roughly 10x.",
        },
      ],
    },
    {
      id: "sc-2",
      question:
        "A team advertises a customer-facing SLA of 99.9% uptime. What should their INTERNAL SLO be set to, and why?",
      options: [
        {
          text: "Exactly 99.9%, matching the SLA precisely, since that's the number they've committed to",
          correct: false,
          explanation:
            "Incorrect — setting the SLO exactly equal to the SLA leaves zero internal safety margin: any SLO miss becomes simultaneously a contractual breach with financial consequences, with no buffer at all.",
        },
        {
          text: "Tighter than 99.9% (e.g. 99.95% or higher), so there's margin before an internal miss becomes a contractual breach",
          correct: true,
          explanation:
            "Correct — the SLO should be stricter than the externally promised SLA on purpose. This gap is deliberate safety margin: it lets the team miss its internal target occasionally without ever breaching the customer contract.",
        },
        {
          text: "Looser than 99.9% (e.g. 99.5%), since the SLA is already a safe enough target to work toward",
          correct: false,
          explanation:
            "Incorrect — a looser internal SLO than the external SLA means the team could be 'meeting' its own target while already breaching the contractual promise to customers, which defeats the purpose of having an SLO at all.",
        },
      ],
    },
    {
      id: "sc-3",
      question:
        "During an incident, Errors spike sharply while Traffic and Latency both stay completely flat at their normal baseline. What does this pattern most likely indicate?",
      options: [
        {
          text: "A capacity/saturation problem — the system needs more replicas or resources to handle the load",
          correct: false,
          explanation:
            "Incorrect — a capacity problem's signature is Traffic, Saturation, Latency, AND Errors all rising together (queueing causes latency, which causes timeouts/errors). Flat traffic and flat latency argue against a load-driven cause.",
        },
        {
          text: "A bad deploy or configuration change — something in the system itself changed, independent of load",
          correct: true,
          explanation:
            "Correct — an isolated error spike with traffic and latency unchanged is the classic signature of a regression: new code, a bad config, or a broken dependency reference introduced by a recent change, not a load/capacity issue.",
        },
        {
          text: "Normal, expected variance that doesn't need investigation",
          correct: false,
          explanation:
            "Incorrect — a sharp Errors spike is not normal variance regardless of what the other signals are doing; it specifically needs investigation, and the flat traffic/latency here should point that investigation toward recent changes (deploys/config) rather than load.",
        },
      ],
    },
  ],

  flashcards: [
    {
      id: "fc-1",
      front: "What is an error budget, expressed as a formula?",
      back: "(1 - SLO target) x the length of the SLO's time window. E.g. for a 99.9% SLO over a 30-day (43,200-minute) month: (1 - 0.999) x 43,200 = 43.2 minutes of allowed downtime.",
    },
    {
      id: "fc-2",
      front: "What's the difference between SLI, SLO, and SLA in one line each?",
      back: "SLI = the measured indicator itself. SLO = the internal target for that indicator over a time window. SLA = the external, usually contractual promise, set looser than the SLO to leave margin.",
    },
    {
      id: "fc-3",
      front: "What does a high burn rate mean, and why does it matter more than the raw error count?",
      back: "It means the error budget is being consumed much faster than the sustainable pace that would exhaust it exactly at the end of the window (e.g. consuming a month's 43.2-minute budget in 1 hour is roughly a 720x burn rate). It matters because it's a leading indicator of whether the SLO will be blown before the window ends, which is what should actually trigger paging.",
    },
    {
      id: "fc-4",
      front: "What qualifies work as 'toil,' and why does SRE cap it?",
      back: "Toil is work that is repetitive, manual, automatable, and produces no enduring value (you'll just do it again). SRE caps the percentage of time spent on it (commonly ~50%) because uncapped toil grows to consume all available engineering time as a system scales, crowding out the automation that would eliminate it permanently.",
    },
    {
      id: "fc-5",
      front: "What pattern across the four Golden Signals indicates a capacity problem versus a bad-deploy problem?",
      back: "Capacity problem: Traffic up + Saturation up + Latency up + Errors up, all together. Bad-deploy/regression: Errors up in isolation, with Traffic and Latency both flat at baseline.",
    },
    {
      id: "fc-6",
      front: "Why must a postmortem be blameless, mechanically, not just as a nicety?",
      back: "Because naming individuals as the cause discourages honest, complete reporting of what actually happened next time — and a postmortem's value depends entirely on capturing the full, true sequence of events so the structural root cause can be fixed, not just apologized for.",
    },
  ],
};
