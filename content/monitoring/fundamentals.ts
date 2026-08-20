import type { Chapter } from "../schema";
import { monitoringCommands } from "./commands";

export const monitoringFundamentals: Chapter = {
  id: "monitoring-fundamentals",
  slug: "fundamentals",
  categoryId: "monitoring",
  title: "Monitoring Fundamentals",
  description:
    "The Prometheus pull model end to end (exporters, scraping, PromQL, recording/alerting rules, Alertmanager), Grafana, centralized logging, distributed tracing, and how the three observability pillars — metrics, logs, and traces — work together to triage a real production incident.",

  summary:
    "Monitoring and observability answer two different questions. Monitoring watches for failure modes you already anticipated: predefined metrics, thresholds, and dashboards that tell you when something you expected to break has broken. Observability is the broader capability to ask new questions about a system's internal state that you did not predict in advance, by combining metrics (what/when), traces (where in the request path), and logs (why, in detail) so that even a novel failure mode can be diagnosed from the data the system already emits, without shipping new code to add visibility. Prometheus is the dominant metrics engine in this space: it pulls (scrapes) time-series data from HTTP endpoints on a schedule, stores it as samples keyed by metric name plus labels, and evaluates PromQL-based alerting rules on its own schedule, handing anything that fires to Alertmanager for deduplication, grouping, and routing. Grafana visualizes that data (and logs, and traces) across pluggable data sources. Getting this right is what turns 'someone call the engineer who wrote it' into a system where any on-call engineer can diagnose an unfamiliar failure using data alone.",

  whyItExists: `**Before proper monitoring existed (tribal knowledge operations):**
- The only signal that something was wrong was a human noticing — a customer complaint, a manual check, or the application falling over hard enough to be obvious. There was no dashboard showing degradation building up before it became an outage.
- When something did break, the fix was "page whoever wrote this" — institutional knowledge lived in one or two people's heads, not in any system, so on-call rotations were meaningless outside that small circle.
- There was no historical data to diagnose intermittent issues. A problem that happened at 3am and resolved itself by 9am left no trace — nobody could say whether it had happened before, how often, or what else was happening on the system at the same time.
- Alert thresholds, if they existed at all, were based on gut feel ("that number looks kind of high") rather than any baseline derived from actual historical behavior, so alerts were either constantly noisy or dangerously silent.
- Capacity planning was guesswork — "let's add two more servers, that should be enough" — because there was no time-series record of actual growth in load to extrapolate from.

**After proper monitoring (metrics + dashboards + alerting as first-class infrastructure):**
- Every meaningful signal (request rate, error rate, latency, resource usage) is continuously collected as time-series data, so degradation is visible on a dashboard minutes or hours before it becomes a customer-facing outage.
- Alerting rules are defined declaratively against real historical baselines, so pages are based on actual deviation from normal, not a hunch, and any on-call engineer — not just the original author — has a documented, data-backed reason to act.
- Historical data means an intermittent 3am issue can be correlated after the fact: what else changed at that exact time (a deploy, a traffic spike, a dependency's own incident), turning "it happened again, who knows why" into an actual root-cause investigation.
- Capacity planning becomes a data exercise: extrapolate real growth trends from months of stored time series instead of guessing.

**Monitoring vs. observability — the precise distinction:**
Monitoring is watching *known* failure modes through *predefined* metrics and dashboards — you decided in advance what to measure (CPU, error rate, queue depth) and built alerts and dashboards around those specific signals. It answers questions you thought to ask before the incident happened.

Observability is a property of the system, not a tool: it's the ability to ask *new* questions about a system's *internal* state that you did *not* predict in advance, using the data the system already exposes — without shipping new instrumentation code first. This is only possible by combining the three pillars: metrics tell you *that* something changed and roughly *when*; traces tell you *where* in a distributed request path the problem lives; logs tell you *why*, in fine-grained detail, at that specific location. A system can have excellent monitoring (twenty carefully tuned dashboards) and still have poor observability, if none of those dashboards happen to cover the specific failure mode that occurs — observability is what lets you investigate that unanticipated failure anyway, by drilling from metrics into traces into logs.`,

  simpleExplanation: `**Simple:** Monitoring is like a car's dashboard — a speedometer, a fuel gauge, an engine temperature light. It tells you about a fixed, predefined set of things the car's designers decided were worth watching, and it's great as long as the problem you're having is one of those things. Observability is being able to pop the hood and actually diagnose a rattling noise the dashboard never had a light for — because you can see and probe the engine's actual internal state, not just the handful of gauges someone pre-selected.

**Engineer:** Monitoring is a closed, predefined set of metrics and dashboards built around known failure modes — you decide in advance what "healthy" looks like for each signal, and alerting fires when a signal crosses a threshold you set. Observability is a broader property: the combination of metrics, logs, and traces (plus the tooling to correlate them, like a shared trace ID or timestamp) that lets you construct an answer to a question you never anticipated needing to ask, entirely from data the system is already emitting. In practice, most production systems need both — monitoring to catch the failure modes you already know about fast and cheaply (a threshold breach is much cheaper to detect than a full investigation), and observability so that when something genuinely novel breaks, you're not stuck waiting for someone to add a new log line and redeploy before you can even start debugging.`,

  underTheHood: `Prometheus is built around a **pull model**, which is the single most distinctive architectural decision in the whole system, so it's worth tracing exactly how it works end to end:

1. **Exporters expose metrics.** Most systems don't natively speak Prometheus's format, so an *exporter* runs alongside them and translates the system's native stats into Prometheus's plain-text exposition format, served over a simple HTTP endpoint (conventionally \`/metrics\`). \`node_exporter\` exposes host-level OS metrics (CPU, memory, disk, network); \`postgres_exporter\` exposes database internals; many applications expose their own \`/metrics\` endpoint directly via a client library (e.g. \`prom-client\` for Node.js, the official \`client_golang\`) instead of needing a separate exporter process at all.

2. **Prometheus scrapes on a schedule.** Prometheus itself does not receive pushed data by default — it is configured (via \`scrape_configs\` in \`prometheus.yml\`) with a list of *targets* (host:port + path) and a \`scrape_interval\` (commonly 15s or 30s), and on that schedule it makes an outbound HTTP GET to each target's \`/metrics\` endpoint and parses whatever text it gets back. This is the "pull" in pull model: Prometheus initiates every collection; targets are passive and simply respond when asked.

3. **Samples are stored as labeled time series.** Every line in the scraped output becomes one *sample*: a metric name (e.g. \`http_requests_total\`), a set of key-value *labels* (e.g. \`{method="GET", status="200", job="checkout"}\`), a numeric value, and a timestamp. The combination of metric name plus its exact label set defines one unique *time series* — Prometheus's storage engine (its own custom time-series database, TSDB) is optimized specifically for this append-only, labeled-sample write pattern and for fast range queries over it later.

4. **PromQL queries the stored series.** PromQL (Prometheus Query Language) is the language used to select, filter, and aggregate across these time series — everything from a simple instant lookup (\`up\`) to a rate over a counter (\`rate(http_requests_total[5m])\`) to complex multi-series aggregations (\`sum by (job) (rate(...))\`). Every Grafana panel, every alerting rule, and every \`promtool query\` invocation is ultimately just a PromQL expression evaluated against this TSDB.

5. **Recording rules pre-compute expensive queries.** A recording rule runs a PromQL expression on a schedule (independent of any dashboard being open) and saves the *result* back into the TSDB as a new time series with its own name — so a dashboard that would otherwise re-run an expensive, high-cardinality aggregation on every page load instead just reads the cheap, pre-computed result. This matters a lot at scale: without recording rules, a heavily-used dashboard can itself become a source of query load on Prometheus.

6. **Alerting rules evaluate PromQL on a schedule and fire to Alertmanager.** An alerting rule is also just a PromQL expression, evaluated periodically (e.g. every 30s or 1m) — when the expression's result is non-empty for a configured \`for\` duration (to avoid firing on a single noisy blip), Prometheus considers the alert "firing" and sends it to Alertmanager over HTTP. Prometheus itself has no concept of paging, Slack messages, or on-call schedules — it only decides *that* a condition is true and hands the alert off.

7. **Alertmanager handles everything downstream of "this is true."** Alertmanager receives firing alerts from one or more Prometheus servers and applies: *deduplication* (the same alert reported by multiple Prometheus replicas becomes one notification), *grouping* (many related alerts, e.g. one per pod in a crashing Deployment, are batched into a single notification instead of paging someone twenty times), *silencing* (a time-boxed rule suppressing notifications for alerts matching given labels, e.g. during planned maintenance), and *routing* (matching each alert's labels against a routing tree to decide which receiver — Slack channel, PagerDuty service, email list — should actually be notified, and with what urgency).

The critical operational consequence of this pull model: if Prometheus itself is down, or a target is unreachable, or a firewall blocks the scrape, the *target* looks perfectly healthy from its own point of view — the failure only shows up as that target going \`DOWN\` on Prometheus's \`/targets\` page. Diagnosing "why is this alert not firing" or "why is this data missing" therefore almost always starts with checking whether the scrape itself is succeeding, before ever doubting the PromQL expression or the alerting rule logic.`,

  architecture: {
    type: "flow",
    direction: "vertical",
    caption:
      "The Prometheus pull-based metrics pipeline: from an application's internal counters to a human looking at a dashboard or getting paged",
    nodes: [
      {
        id: "application",
        label: "Application",
        description:
          "The running service that has internal state worth measuring — request counts, latencies, queue depths, error counts. On its own, this state is invisible outside the process; it has to be deliberately instrumented (via a client library) to become observable at all. This is where 'we didn't instrument that code path' breaks monitoring before anything else even runs.",
      },
      {
        id: "metrics-endpoint",
        label: "Metrics Endpoint (/metrics)",
        description:
          "An HTTP endpoint (served by the app itself via a client library, or by a separate exporter process sitting alongside it) that exposes current metric values in Prometheus's plain-text exposition format. Commonly breaks when the endpoint isn't actually registered/routed, is protected by auth Prometheus isn't configured to satisfy, or is simply forgotten when a new service is deployed without its scrape config.",
      },
      {
        id: "prometheus-scrape",
        label: "Prometheus (scrape / pull)",
        description:
          "On a configured scrape_interval, Prometheus makes an outbound HTTP GET to each target's /metrics endpoint and parses the response. This is the 'pull' half of the pull model — commonly breaks due to network/firewall/DNS issues between Prometheus and the target, a target that's simply down, or a scrape_timeout shorter than the endpoint's real response time under load.",
      },
      {
        id: "tsdb",
        label: "Time Series Database (TSDB)",
        description:
          "Prometheus's own embedded storage engine, which appends every scraped sample (metric name + label set + value + timestamp) as part of a uniquely identified time series. Commonly breaks (or degrades) due to cardinality explosions — a label with too many unique values multiplies the number of distinct time series, growing memory and disk usage far faster than expected.",
      },
      {
        id: "promql",
        label: "PromQL",
        description:
          "The query language used to select, filter, and aggregate stored time series — powers dashboards, recording rules, and alerting rules alike. Commonly breaks (silently) via wrong function choice (e.g. rate() on a gauge instead of a counter), missing label filters that accidentally match zero or too many series, or query timeouts on unbounded/expensive aggregations.",
      },
      {
        id: "grafana",
        label: "Grafana",
        description:
          "Queries Prometheus (and other data sources — Loki for logs, Tempo/Jaeger for traces) via PromQL/LogQL/TraceQL and renders the results as panels on dashboards. Commonly breaks due to a misconfigured or unreachable data source, a panel's query returning zero series because of a mismatched template variable, or dashboard JSON drifting out of sync between environments.",
      },
      {
        id: "dashboard-alert",
        label: "Dashboard / Alert",
        description:
          "The end result: a human looking at a trend on a dashboard, or an alerting rule firing and routing through Alertmanager to a Slack/PagerDuty/email notification. This is only as good as every upstream stage — a perfectly correct alerting rule is worthless if the underlying scrape has been failing for an hour and nobody noticed the target was DOWN.",
      },
    ],
  },

  howItWorks: `**The four pillars: metrics, logs, traces, and events**

*Metrics* are numeric measurements sampled over time (a counter, a gauge, a histogram) — cheap to store and query at scale, ideal for "is X within a normal range right now, and how has it trended." They answer *that* something is happening and roughly *when*, but carry little detail about *why*.

*Logs* are discrete, timestamped text records emitted by a running process — a specific error message, a specific request's parameters, a specific stack trace. They're far richer in detail than metrics but far more expensive to store and search at high volume, and they answer *why* something happened at a specific point, once you already know roughly where and when to look.

*Traces* capture the end-to-end path of a single request as it moves through a distributed system, broken into individual spans per hop — they answer *where* in a multi-service request path time was actually spent or an error actually originated, which neither metrics nor logs alone can localize efficiently in a system with many services.

*Events* are discrete, often lower-volume markers of something notable happening — a deployment, a config change, a scaling action, a Kubernetes object transition. They're not a measurement or a request; they're context that makes the *other* three pillars interpretable (e.g. a metrics dashboard showing a step-change in latency is far easier to explain once you can see a deploy event annotated at the exact same timestamp).

**Grafana**

A *data source* is a configured connection to a backend that can answer queries — Prometheus (PromQL), Loki (LogQL), Tempo/Jaeger (TraceQL/trace search), a SQL database, and many others; Grafana itself stores no telemetry data, it only queries and renders. A *dashboard* is a saved collection of *panels* (individual visualizations — a time-series graph, a stat tile, a table, a heatmap), each backed by one or more queries against one or more data sources. *Template variables* let a dashboard be parameterized (e.g. a dropdown for \`$environment\` or \`$service\`) so one dashboard definition can be reused across every service or environment instead of duplicating a dashboard per target. Grafana *alerting* evaluates queries on a schedule (similar in spirit to Prometheus alerting rules, but managed and routed within Grafana itself, or delegated to an external Alertmanager) and can notify through the same kinds of channels. *Annotations* are markers overlaid directly on a graph's timeline — often auto-generated from deploy events or incident markers — so a sudden change in a metric's shape can be visually correlated against "oh, that's exactly when we deployed."

**Centralized logging**

Shipping logs off the host matters because a host that crashes, gets rescheduled, or is simply auto-scaled away takes its local log files with it — if logs aren't shipped somewhere durable and centrally queryable before that happens, the only record of what went wrong disappears along with the machine. Centralizing logs also means you can search across every instance of a service at once, instead of SSHing into each host individually and hoping you picked the right one.

*Log levels* (DEBUG, INFO, WARN, ERROR, sometimes FATAL/CRITICAL) let a system emit fine-grained detail during development or investigation while keeping production log volume (and cost) manageable by filtering to WARN/ERROR by default, with the ability to temporarily raise verbosity when actively debugging.

*Structured (JSON) logging* means each log line is a machine-parseable object with consistent named fields (\`timestamp\`, \`level\`, \`service\`, \`request_id\`, \`message\`, ...) instead of free-form text — this is what makes logs actually *queryable* ("give me every log line where \`request_id=abc123\`") rather than something you can only \`grep\` and hope the message format happens to match.

*Loki's label-based indexing* versus *Elasticsearch's full-text indexing* is a deliberate, load-bearing tradeoff: Loki indexes only a small set of labels (like Prometheus does for metrics) and stores the actual log content as compressed, unindexed chunks — this makes Loki dramatically cheaper to run and easy to query *if* your query narrows by label first (e.g. \`{app="checkout"}\`) before searching text within that narrowed set. Elasticsearch fully indexes the content of every log line, enabling fast free-text search across arbitrarily unstructured content with no need to pre-narrow by label, at the cost of significantly higher storage and indexing overhead per log line. In short: Loki is cheap and label-first; Elasticsearch is expensive and content-first — pick based on whether your logs already carry good structured labels or whether you genuinely need arbitrary full-text search across everything.

*Promtail* and *Fluent Bit* are log shippers — lightweight agents that run on each host or as a DaemonSet in Kubernetes, tail log files (or read container stdout/stderr), optionally parse/enrich each line (extract labels, add metadata), and forward the result to a centralized backend (Loki, Elasticsearch, or another sink) — they are the thing that actually gets logs off the host before it disappears.

**Distributed tracing**

A *trace* is the end-to-end journey of one single request as it moves through a distributed system, from the moment it enters (say, at a frontend or API gateway) through every downstream service it touches. A *span* is one unit of work within that trace — one hop, one function call, one downstream RPC — each with its own start time, duration, and metadata, and each span is linked to its parent span so the whole trace can be reconstructed as a tree.

\`\`\`
User -> Frontend -> API Gateway -> Service A -> Service B -> Database
        [span 1]    [span 2]       [span 3]     [span 4]     [span 5]
        └──────────────────── one trace, one trace ID ─────────────────┘
\`\`\`

Each arrow above is a hop, and each hop contributes one *span* to a single, shared trace. *Context propagation* is the mechanism that ties these spans together across process/service boundaries: the originating service generates a trace ID (and a span ID for its own span), and that trace ID is carried forward on every outbound call — conventionally via an HTTP header (e.g. \`traceparent\` in the W3C Trace Context standard) — so that when Service B receives a request from Service A, it knows which trace it belongs to and can emit its own span as a child of Service A's span, rather than starting an unrelated, disconnected trace of its own. Without context propagation implemented consistently across every service in the path, a trace simply stops at whichever hop failed to forward the header — the request keeps working, but the trace visually "breaks" at that exact point.

*OpenTelemetry (OTel)* is the vendor-neutral, now-industry-standard specification and set of libraries for generating this instrumentation (metrics, logs, and traces alike) in a consistent way, so an application isn't locked into one specific tracing backend's proprietary SDK. An OpenTelemetry *Collector* is a standalone process that receives telemetry (over OTLP, its native protocol) from instrumented applications, can process it (batch, filter, add attributes, sample), and exports it onward to one or more backends — decoupling "how my app emits telemetry" from "which backend I currently store it in." *Jaeger* and *Grafana Tempo* are two common tracing backends that store and let you query/visualize traces once they've been collected — Jaeger is the older, widely-adopted CNCF project with its own storage and UI; Tempo is designed to store traces cheaply (object storage-backed, no separate indexing engine) and integrates tightly with Grafana for visualization, often paired with the same label conventions used across Loki and Prometheus for easy cross-pillar correlation.`,

  realWorldExample: `**Scenario:** A p99 latency alert fires for a public API — the alerting rule (\`histogram_quantile(0.99, rate(http_request_duration_seconds_bucket[5m])) > 2\`) has been breaching 2 seconds for the last 10 minutes across the fleet.

**Step 1 — Metrics: which endpoint, and when did it start?** The on-call engineer opens the API's Grafana dashboard and breaks the p99 latency panel down by \`route\` using a \`by (route)\` aggregation. This immediately narrows the problem from "the whole API is slow" to "only \`POST /checkout\` is slow — every other route is normal." Looking at the same panel's history, the degradation has a clean step-change starting at a specific timestamp, not a gradual drift — that timestamp is cross-referenced against Grafana's deploy annotations, and it lines up almost exactly with a deploy 12 minutes earlier. Metrics have now answered *what* (checkout latency) and roughly *when* (right after a specific deploy) — but not *why*, and not *where in the request path*.

**Step 2 — Traces: which downstream span is actually slow?** The engineer pulls a handful of slow traces for \`POST /checkout\` from the tracing backend (Tempo/Jaeger), filtered to the last 15 minutes. Looking at the span breakdown for one of these traces, the frontend span, API gateway span, and the checkout service's own span are all fast (each under 50ms) — but a child span for a call to the inventory service is taking 1.8 of the total 2.1 seconds. Traces have now answered *where*: the bottleneck isn't the checkout service's own code, it's specifically its call to the inventory service.

**Step 3 — Logs: what's actually happening inside the inventory service?** The engineer now searches centralized logs (Loki/Elasticsearch), filtered by the inventory service's label and the exact time window from the trace, and — critically — using the \`request_id\`/\`trace_id\` field captured in the slow trace's span metadata to find the exact matching log lines for that specific request. The logs show the inventory service logging repeated \`WARN: connection pool exhausted, waiting for available connection\` messages starting right at the deploy timestamp. Cross-referencing the deploy's changelog reveals the deploy changed the inventory service's database connection pool size configuration as an unrelated side effect of a config refactor, shrinking it well below what checkout's new traffic pattern needs.

**Why all three pillars were necessary, not just one:** Metrics alone would have shown "checkout is slow" but never pointed at inventory — everything upstream of the slow call looks metrics-healthy from checkout's own dashboard. Traces alone would have shown "the slow part is the inventory call" but not *why* the inventory service itself was slow to respond — a span duration is a symptom, not a cause. Logs alone, without the trace_id to narrow to the exact failing request and the exact time window, would have been an overwhelming firehose across every service — searching logs blind, without knowing which service and which few minutes to look at, is exactly the kind of investigation that used to take hours of guesswork before tracing existed to point the way first. Metrics found the *what/when*, traces found the *where*, and logs found the *why* — in that order, each pillar narrowing the search space for the next.`,

  commands: monitoringCommands,

  lab: {
    objective:
      "Stand up a minimal Prometheus + Grafana + exporter stack locally, write a PromQL error-rate query, build a Grafana panel from it, and configure an alerting rule end to end.",
    architecture:
      "docker-compose: node_exporter (exposes host metrics on :9100/metrics) -> Prometheus (scrapes node_exporter on a 15s interval, evaluates alerting rules) -> Alertmanager (receives fired alerts) -> Grafana (queries Prometheus as a data source, renders a dashboard).",
    prerequisites: [
      "Docker and Docker Compose installed locally",
      "Basic familiarity with editing YAML config files",
    ],
    steps: [
      "Create a `docker-compose.yml` defining three services: `prometheus` (image `prom/prometheus`, mounting a `prometheus.yml` config, port 9090), `node-exporter` (image `prom/node-exporter`, port 9100), and `grafana` (image `grafana/grafana`, port 3000).",
      "Write `prometheus.yml` with a `scrape_configs` entry targeting `node-exporter:9100` on a 15s `scrape_interval`, and a `rule_files` entry pointing at an `alerts.yml` you'll create next.",
      "Run `docker compose up -d` and confirm all three containers are running with `docker compose ps`.",
      "Open Prometheus's `/targets` page (http://localhost:9090/targets) and confirm the `node-exporter` target shows State `UP`.",
      "In the Prometheus UI's expression browser, write and run a PromQL query for CPU usage rate: `rate(node_cpu_seconds_total{mode=\"idle\"}[5m])` — confirm it returns a series per CPU core.",
      "Validate your config files from the terminal before ever reloading Prometheus: `promtool check config prometheus.yml` and `promtool check rules alerts.yml`.",
      "Write an alerting rule in `alerts.yml` that fires if idle CPU time drops (i.e. real CPU usage rises) above 90% for 2 minutes, then reload Prometheus's config (`kill -HUP` on the process, or `docker compose restart prometheus`).",
      "Log into Grafana (http://localhost:3000, default admin/admin), add Prometheus (http://prometheus:9090) as a data source, and build a new dashboard panel plotting the same CPU rate() query.",
      "Generate load on the host (e.g. `yes > /dev/null &` a few times) to intentionally push CPU usage up, and confirm both the Grafana panel reflects it and the Prometheus alerting rule transitions from `inactive` to `pending` to `firing` on the `/alerts` page.",
    ],
    expectedOutput:
      "Prometheus's /targets page shows node-exporter as UP; the Grafana panel shows a live CPU usage graph matching what the Prometheus expression browser returns; after generating load, the alerting rule visibly transitions through pending to firing within the configured `for` duration, and (if Alertmanager is wired up) a corresponding alert appears in Alertmanager's UI or configured receiver.",
    challenge:
      "Add Alertmanager to the compose stack, configure Prometheus to send alerts to it, and set up a route that would deliver to a real notification channel (e.g. a webhook receiver you stand up locally to inspect the payload) — then intentionally misconfigure the route's label matcher so the alert fires in Prometheus but never reaches your receiver, and diagnose it using only `amtool`.",
    solution:
      "`amtool alert query --alertmanager.url=http://localhost:9093` will show whether Alertmanager received the alert at all (if not, the problem is Prometheus's `alerting.alertmanagers` config or network connectivity to Alertmanager); if the alert does show up in Alertmanager but never reached the receiver, `amtool config routes test` (or manually tracing the routing tree against the alert's labels) will show that the route's label matcher doesn't actually match the alert's labels — the same root cause as the 'nobody was paged' troubleshooting scenario in this chapter.",
    interviewTakeaway:
      "The habit this lab builds: never assume an alerting rule reaching 'firing' state in Prometheus is the same thing as a human being notified — those are two separate systems (Prometheus evaluates conditions; Alertmanager owns notification), connected by a config you can and should independently verify with `amtool`.",
  },

  troubleshootingScenarios: [
    {
      id: "target-down",
      title: "Prometheus target shows as DOWN in /targets",
      symptoms: [
        "The Prometheus `/targets` page shows a target's State as `DOWN` with a red indicator",
        "Dashboards and alerts relying on that target's metrics show gaps or 'No data'",
      ],
      possibleCauses: [
        "The target process/exporter isn't running or crashed",
        "A network policy, firewall, or security group is blocking Prometheus from reaching the target's port",
        "The target's /metrics endpoint requires authentication Prometheus isn't configured to provide",
        "DNS resolution for the target's hostname is failing from Prometheus's own network location",
        "The scrape_timeout is shorter than how long the endpoint actually takes to respond under load",
      ],
      commands: [
        "curl -v http://<target-host>:<port>/metrics",
        "promtool check config prometheus.yml",
        "kubectl get pods -n monitoring (if Prometheus itself is running in-cluster)",
        "kubectl exec -it <prometheus-pod> -- wget -O- http://<target>:<port>/metrics",
      ],
      rootCause:
        "The 'Error' column on the /targets page states the exact failure directly — connection refused (process down or wrong port), context deadline exceeded (network/firewall block or timeout too short), or a 401/403 (auth misconfiguration) — always read this message first rather than guessing.",
      fix:
        "Restart or fix the target process if it's down, open the required network path (firewall rule/NetworkPolicy/security group) if it's a connectivity block, add the correct `basic_auth`/`bearer_token`/TLS config to the scrape_config if auth is required, or raise `scrape_timeout` if the endpoint is simply slow under load.",
      prevention:
        "Alert on the `up` metric itself (`up == 0`) as a first-class alert separate from any metric the target exposes, so a target going DOWN is never silently invisible just because its dependent alerts also went quiet.",
    },
    {
      id: "high-cardinality",
      title: "A metric has extremely high cardinality, causing memory/OOM issues",
      symptoms: [
        "Prometheus's memory usage grows steadily and eventually OOMKills or becomes unresponsive",
        "Queries against a specific metric become extremely slow",
        "`prometheus_tsdb_head_series` (Prometheus's own internal metric for active series count) is far higher than expected",
      ],
      possibleCauses: [
        "A label is being set to a high-cardinality value — a raw user ID, a request ID, a full URL with query parameters, or a raw IP address — multiplying the number of distinct time series by every unique value that label ever takes",
        "A metric is being emitted per-instance with an unbounded label like a pod name that churns constantly (in a cluster with frequent autoscaling/rescheduling), creating a new time series every time a pod restarts",
        "A label combination that was fine at small scale becomes explosive as the number of services/instances grows",
      ],
      commands: [
        "curl -s http://localhost:9090/api/v1/status/tsdb | jq '.data.seriesCountByMetricName'",
        "promtool query instant http://localhost:9090 'topk(10, count by (__name__)({__name__=~\".+\"}))'",
        "curl -s http://localhost:9090/api/v1/label/__name__/values | jq length",
      ],
      rootCause:
        "Prometheus's TSDB allocates real memory and disk per unique time series (unique metric name + label set combination); a single label with unbounded cardinality (e.g. user_id) can turn one logical metric into millions of physically distinct series, which is fundamentally different from — and far more expensive than — simply having a lot of data points for a small, fixed set of series.",
      fix:
        "Remove the offending high-cardinality label from the metric entirely (move that detail to logs/traces instead, where it belongs), or use `metric_relabel_configs` to drop the label at scrape time as an immediate mitigation while the instrumentation itself is fixed at the source.",
      prevention:
        "Treat label cardinality as a reviewed part of any new metric's design — a label's value set should be small and bounded (status codes, a handful of environment names, a fixed set of routes), never a raw identifier that's unique per request or per user.",
    },
    {
      id: "alert-fired-no-page",
      title: "An alert fired in Prometheus but nobody was paged",
      symptoms: [
        "Prometheus's `/alerts` page shows an alert in `firing` state",
        "No Slack message, PagerDuty page, or email notification was ever received for it",
      ],
      possibleCauses: [
        "Prometheus isn't actually configured to send to Alertmanager at all (missing/misconfigured `alerting.alertmanagers` block)",
        "Alertmanager received the alert but its routing tree's label matchers don't match this alert's labels, so it falls through to a default receiver nobody is watching",
        "An active silence (possibly left over from earlier planned maintenance) matches this alert's labels and is suppressing it",
        "The configured receiver's own delivery is broken — an expired Slack webhook, a wrong PagerDuty integration key",
      ],
      commands: [
        "amtool alert query --alertmanager.url=<url>",
        "amtool silence query --alertmanager.url=<url>",
        "curl -s http://localhost:9090/api/v1/alertmanagers",
        "amtool config show --alertmanager.url=<url>",
      ],
      rootCause:
        "This is almost always a routing/config problem between two separate systems, not a Prometheus problem — `amtool alert query` against Alertmanager directly tells you whether Alertmanager ever received the alert at all; if it did, `amtool silence query` and the routing tree config narrow it to either an active silence or a routing tree mismatch.",
      fix:
        "Add/correct the `alerting.alertmanagers` block in Prometheus's config if it never reached Alertmanager at all, fix the routing tree's label matchers (or the alerting rule's labels) so they actually align, expire an over-broad leftover silence, or fix the receiver's own credentials/webhook.",
      prevention:
        "Regularly test the full notification path end to end (a synthetic test alert through to the real receiver), set silences with the narrowest possible label matchers and an explicit expiry, and alert on Alertmanager's own notification failure metrics so a broken receiver is itself visible.",
    },
    {
      id: "grafana-no-data",
      title: "Grafana dashboard panel shows 'No data'",
      symptoms: [
        "A previously working panel now shows an empty graph with a 'No data' message",
        "Other panels on the same dashboard, or the same data source, may be fine",
      ],
      possibleCauses: [
        "The data source itself is unreachable or misconfigured (wrong URL, expired credentials)",
        "A dashboard template variable (e.g. $environment or $service) doesn't match any actual label value for the current selection",
        "The underlying PromQL/LogQL query's label filters no longer match anything, because the metric/service was renamed or its labels changed",
        "The selected time range predates when this metric started being emitted, or is outside the data source's retention window",
      ],
      commands: [
        "Test the data source connection directly in Grafana's data source settings page",
        "Run the panel's exact query in Prometheus's own expression browser to isolate whether it's a Grafana problem or a query/data problem",
        "curl -s '<prometheus-url>/api/v1/query?query=<the-exact-panel-query>'",
      ],
      rootCause:
        "Reproducing the panel's exact query directly against the data source (bypassing Grafana entirely) is the fastest way to split the problem in two — if the raw query also returns nothing, the issue is the query/data itself (labels, retention, cardinality); if the raw query returns data but Grafana still shows nothing, the issue is Grafana-side (data source config, template variable substitution, panel query editor mismatch).",
      fix:
        "Correct the data source URL/credentials if the connection itself is broken, fix the template variable's query so its options match real label values again, update the panel's query to the metric/label's current name, or widen the selected time range.",
      prevention:
        "Version-control dashboard JSON alongside the services they monitor so a metric rename is a single reviewed change that updates both the emitting code and the dashboard together, and avoid template variables whose option list depends on a query that itself can silently return empty.",
    },
    {
      id: "trace-missing-hop",
      title: "Traces are missing/broken for one hop in the request path",
      symptoms: [
        "A trace visually 'ends' at a service, then a new, disconnected trace starts at the next service downstream",
        "Some services in the request path show rich span detail; one specific service consistently shows nothing",
      ],
      possibleCauses: [
        "The service in question was never instrumented with tracing at all (no OpenTelemetry SDK integrated)",
        "The service is instrumented but doesn't propagate the incoming trace context header (e.g. `traceparent`) onto its own outbound calls, so it starts a fresh, unrelated trace instead of continuing the existing one",
        "A middleware, proxy, or load balancer in front of that service strips the tracing headers before they reach the application",
        "The service's tracing SDK is configured to export to a different backend or Collector endpoint than the rest of the fleet, so its spans exist but are invisible from the shared trace view",
      ],
      commands: [
        "curl -v -H 'traceparent: 00-<trace-id>-<span-id>-01' http://<service>/<endpoint>  (manually check whether the header survives a hop)",
        "Check the service's OpenTelemetry SDK/exporter configuration for the correct Collector endpoint",
        "Inspect the Collector's own logs/metrics for received vs. exported span counts from this service",
      ],
      rootCause:
        "The most common root cause by far is simply that context propagation was never implemented in that specific service's outbound HTTP/gRPC client — instrumentation is not automatically transitive; every service in a request path independently needs to both read the incoming trace context and forward it on every outbound call it makes.",
      fix:
        "Add the missing context propagation to the offending service (usually a one-line addition when using an OpenTelemetry auto-instrumentation library for a supported framework/HTTP client), and confirm the fix by checking that a new trace through that service now shows as one continuous trace rather than two separate ones.",
      prevention:
        "Standardize on OpenTelemetry auto-instrumentation libraries for common frameworks/HTTP clients wherever possible (rather than hand-rolled tracing code per service), and add a smoke test that verifies a synthetic request's trace ID appears unbroken across every hop before a new service is considered 'production ready.'",
    },
    {
      id: "logs-missing-window",
      title: "Logs are missing for a specific time window",
      symptoms: [
        "Searching centralized logs (Loki/Elasticsearch) for a known incident time window returns nothing or far less than expected",
        "Logs from before and after the window are present and normal",
      ],
      possibleCauses: [
        "The log shipper (Promtail/Fluent Bit) crashed or was restarted during that window and lost its buffered-but-not-yet-shipped log lines",
        "The shipper's local buffer overflowed under a sudden burst of log volume (e.g. an error storm), dropping lines rather than blocking the application",
        "The centralized logging backend itself was down or rejecting writes during that window (ingestion errors, rate limiting)",
        "The host/pod that generated the logs was terminated (e.g. OOMKilled, rescheduled) before the shipper could flush its remaining buffer",
      ],
      commands: [
        "kubectl logs -n logging <promtail-or-fluent-bit-pod> --previous",
        "kubectl get pods -n logging -o wide (check for restarts around the missing window)",
        "Check the logging backend's own ingestion metrics/logs for rejected writes or ingestion errors during the window",
      ],
      rootCause:
        "Cross-referencing the shipper's own restart/crash timestamps (via `kubectl get pods` restart count and `--previous` logs) against the exact missing window almost always shows the shipper itself was down, crash-looping, or had its buffer overflow at precisely that time — logs don't disappear from a running, healthy shipper under normal conditions.",
      fix:
        "Fix the underlying cause of the shipper crash/restart (resource limits, a bad config reload), increase the shipper's local buffer size and/or configure backpressure instead of silent drop for burst scenarios, and ensure the logging backend has capacity headroom for ingestion spikes during incidents (which is exactly when log volume is highest).",
      prevention:
        "Monitor the log shippers themselves as a first-class monitored component (their own uptime, buffer utilization, and drop counters), not just the applications they ship logs for — a monitoring stack that doesn't monitor its own logging pipeline has a blind spot precisely during the incidents that matter most.",
    },
  ],

  commonMistakes: [
    "Using an unbounded, high-cardinality value (a raw user ID, request ID, or full URL) as a metric label — this silently multiplies the number of distinct time series and can take down Prometheus's memory long before anyone notices the actual metric was misdesigned.",
    "Alerting purely on symptoms (e.g. 'latency is high') with no runbook link or context in the alert — the person paged at 3am has no starting point and has to reconstruct the entire investigation from scratch every single time.",
    "Building dashboards with no clear owner — dashboards silently rot as the underlying metrics/labels change, and nobody notices until an incident, when the dashboard everyone assumed was reliable turns out to have shown 'No data' for weeks.",
    "Only logging errors, with no surrounding context (request ID, relevant input, upstream/downstream identifiers) — an error log with no way to correlate it to a specific request or trace is far less useful than a slightly more verbose one that can be.",
    "Never alerting on the absence of data itself — a target silently going DOWN, or a log shipper silently crashing, produces no error, only silence, and a monitoring stack that only alerts on bad values (never on missing values) has a systematic blind spot for exactly this failure mode.",
    "Treating 'we added Prometheus and Grafana' as equivalent to 'we have observability' — collecting metrics is necessary but not sufficient; without traces and structured logs correlated by a shared identifier, novel failure modes still require blind guesswork to diagnose.",
  ],

  bestPractices: [
    "Design metric labels deliberately with a small, bounded set of possible values, and push any high-cardinality detail (user IDs, request IDs, full parameters) down into logs and trace attributes instead, where it belongs.",
    "Attach a runbook link and enough context (which service, what the alert means, what to check first) directly in every alert's annotations, so the alert itself is the starting point of the investigation, not just a name.",
    "Assign an explicit owning team to every production dashboard and alerting rule, and review/prune them periodically — an unowned dashboard is a dashboard nobody will notice has broken.",
    "Adopt structured (JSON) logging with a consistent set of fields across every service, and propagate a shared request/trace ID through logs, metrics exemplars, and trace spans so all three pillars can be correlated on that one identifier.",
    "Alert explicitly on the absence of expected data (a target going DOWN, an expected log stream going silent, a scheduled job that should have run but didn't) in addition to alerting on bad values — silence is itself a failure signal.",
    "Use recording rules for any PromQL expression that's expensive and queried repeatedly (dashboards, alerting rules), so dashboard load doesn't become a source of query load on Prometheus itself.",
  ],

  comparisons: [
    {
      id: "monitoring-vs-observability",
      title: "Monitoring vs Observability",
      columns: ["Monitoring", "Observability"],
      rows: [
        {
          aspect: "Approach",
          values: [
            "Predefined metrics and dashboards built around failure modes you already anticipated in advance",
            "A property of the system — the combined ability to ask new, unanticipated questions using metrics, logs, and traces together",
          ],
        },
        {
          aspect: "Question it answers",
          values: [
            "'Is this specific thing I already decided to watch currently healthy?'",
            "'Why is this system behaving this way, even though I never built a dashboard for this exact scenario?'",
          ],
        },
        {
          aspect: "Tooling",
          values: [
            "Prometheus + Grafana dashboards, static alerting thresholds",
            "Metrics + centralized structured logs + distributed tracing, correlated via a shared identifier (trace ID/request ID)",
          ],
        },
        {
          aspect: "When it falls short",
          values: [
            "A genuinely novel failure mode has no pre-built dashboard or alert covering it, so nothing fires and nothing is visible until a human notices the symptom externally",
            "Requires the underlying instrumentation (structured logs, propagated trace context) to actually exist ahead of time — you cannot retroactively add observability to data that was never captured",
          ],
        },
        {
          aspect: "Typical first step in an incident",
          values: [
            "Check the specific dashboard/alert that fired",
            "Start from whatever signal fired, then pivot across pillars (metric to trace to log) to localize an unfamiliar cause",
          ],
        },
      ],
    },
    {
      id: "azure-monitor-vs-prometheus",
      title: "Azure Monitor vs Prometheus",
      columns: ["Azure Monitor", "Prometheus"],
      rows: [
        {
          aspect: "Model",
          values: [
            "Fully-managed Azure service — metrics are pushed/collected automatically from Azure resources with no infrastructure to run yourself",
            "Self-hosted (or managed-Prometheus) pull-based system — you deploy it and it scrapes /metrics endpoints on a schedule",
          ],
        },
        {
          aspect: "Best fit",
          values: [
            "Azure platform resources (VMs, App Services, AKS control-plane metrics) with minimal setup",
            "Application-level custom metrics and Kubernetes workloads, especially in multi-cloud or portable setups",
          ],
        },
        {
          aspect: "Query language",
          values: ["KQL (Kusto Query Language)", "PromQL"],
        },
        {
          aspect: "Typical pairing",
          values: [
            "Often used alongside Prometheus, not instead of it — Azure Monitor for platform/infra signals, Prometheus for application/Kubernetes signals",
            "Commonly the metrics backend visualized in Grafana",
          ],
        },
      ],
    },
  ],

  relatedConcepts: [
    { label: "SRE", href: "/sre" },
    { label: "Kubernetes Fundamentals", href: "/kubernetes/fundamentals" },
    { label: "Azure Fundamentals", href: "/azure/fundamentals" },
  ],

  interviewQuestions: [
    {
      id: "q-beginner",
      level: "beginner",
      question: "What is the difference between monitoring and observability?",
      answer:
        "Monitoring is watching known failure modes through predefined metrics and dashboards — you decided in advance what to measure and alert on. Observability is the broader ability to ask new questions about a system's internal state that you didn't predict in advance, by combining metrics, logs, and traces. A system can have lots of dashboards (good monitoring) and still be hard to debug when something genuinely novel breaks (poor observability), if the failure doesn't match anything those dashboards were built to show.",
    },
    {
      id: "q-intermediate",
      level: "intermediate",
      question: "Explain Prometheus's pull model. Why does Prometheus scrape targets instead of having applications push metrics to it?",
      answer:
        "Prometheus is configured with a list of scrape targets and a scrape_interval; on that schedule it makes an outbound HTTP GET to each target's /metrics endpoint and parses the response into labeled time series samples. This means targets are passive — they just expose current state whenever asked — and Prometheus itself controls collection timing and load, which makes it straightforward to tell when a target is unreachable (it simply shows as DOWN on /targets) and avoids every instrumented process needing to know Prometheus's address and manage its own push scheduling/retry/backoff logic.",
    },
    {
      id: "q-advanced",
      level: "advanced",
      question: "Walk through what happens, end to end, when a PromQL alerting rule's condition becomes true, up to a human being notified.",
      answer:
        "Prometheus evaluates the alerting rule's PromQL expression on its own schedule; if the result is non-empty and stays non-empty for the rule's configured `for` duration, the alert transitions from inactive to pending to firing. Prometheus then sends the firing alert (with its labels and annotations) to Alertmanager over HTTP. Alertmanager deduplicates it against any other instances of the same alert, groups it with related alerts per its grouping config, checks it against any active silences, and evaluates it against the routing tree's label matchers to determine which receiver(s) should be notified — only then does an actual Slack message, PagerDuty page, or email get sent. A break at any one of these stages (rule never fires, Prometheus not configured to reach Alertmanager, a stale silence, a routing tree mismatch, a broken receiver) can result in 'the condition was true but nobody was paged.'",
    },
    {
      id: "q-scenario",
      level: "scenario",
      question: "An alert shows as firing in Prometheus's own /alerts page, but the on-call engineer never got paged. How do you diagnose this?",
      answer:
        "Treat it as a two-system problem, not a Prometheus problem. Run `amtool alert query` directly against Alertmanager to confirm whether it ever received the alert at all — if not, the issue is Prometheus's alerting.alertmanagers configuration or network connectivity between the two. If Alertmanager did receive it, check `amtool silence query` for an active silence matching the alert's labels (often a leftover from earlier planned maintenance), and check the routing tree's label matchers against the alert's actual labels for a mismatch sending it to a default/unwatched receiver. Finally, verify the receiver's own delivery config (Slack webhook, PagerDuty integration key) hasn't expired or broken.",
    },
    {
      id: "q-architecture",
      level: "architecture",
      question: "How would you design monitoring for a production application from scratch?",
      answer:
        "Start with the four golden-signal-style metrics per service (request rate, error rate, latency distribution via histograms, and saturation of key resources), instrumented with deliberately bounded, low-cardinality labels. Layer structured JSON logging with a consistent field set and a propagated request/trace ID across every service. Add distributed tracing via OpenTelemetry auto-instrumentation so request paths across services are visible without hand-rolled code, exporting through a Collector to a backend like Tempo or Jaeger. Build Grafana dashboards per service (owned by that service's team) sourced from Prometheus, Loki, and the tracing backend, correlated via shared labels/IDs. Define alerting rules on symptom-level signals that map to actual user impact (error rate, latency, saturation) rather than every possible internal metric, each with a runbook link, routed through Alertmanager with sane grouping and routing so on-call is paged meaningfully rather than flooded. Critically, also alert on the absence of expected data (targets going DOWN, log shippers going silent) so the monitoring system's own blind spots are themselves monitored.",
    },
    {
      id: "q-senior",
      level: "senior",
      question: "Your team has Prometheus, Grafana, and centralized logging in place, but incidents still take hours to root-cause. What's likely missing, and how would you fix it?",
      answer:
        "The most common gap at this stage is distributed tracing and, more specifically, a shared correlation identifier — without a trace ID (or at minimum a request ID) propagated across services and attached to metrics exemplars, log lines, and trace spans alike, an engineer has to manually guess which service and which time window to search logs for, which is slow and error-prone in a multi-service architecture. The fix is to introduce OpenTelemetry instrumentation for tracing across the service fleet, standardize structured logging to always include the trace/request ID, and build the habit (and dashboard tooling) of pivoting from an alerting metric straight into the matching traces, then straight into the matching logs for the slow/erroring span — turning root-cause analysis from a manual search into a guided, three-step drill-down.",
    },
  ],

  quickRecall: `Metrics pipeline (Prometheus pull model):
Application -> /metrics endpoint -> Prometheus scrapes (scrape_interval) -> TSDB (labeled time series)
      -> PromQL (dashboards, recording rules, alerting rules) -> Alertmanager (dedupe, group, silence, route) -> Slack/PagerDuty/email

Three-pillar triage order for an unfamiliar incident:
1. METRICS   -> what changed, and roughly when (which service/endpoint, correlate against deploy annotations)
2. TRACES    -> where in the request path the time/error actually is (which downstream span)
3. LOGS      -> why, in detail, at that exact hop (filter by trace_id/request_id + the narrowed time window)

Monitoring = predefined metrics/dashboards for known failure modes.
Observability = metrics + logs + traces together, letting you answer questions you never predicted in advance.

Troubleshooting cheat sheet:
- Target DOWN         -> curl the /metrics endpoint directly / check network+auth / check scrape_timeout
- High cardinality      -> check TSDB series count by metric name / find the unbounded label / drop or redesign it
- Fired but no page    -> amtool alert query against Alertmanager / check silences / check routing tree matchers
- Grafana 'No data'    -> run the exact query directly against the data source / check template variables
- Broken trace hop     -> confirm context propagation (traceparent header) is implemented in that specific service
- Missing log window   -> check the log shipper's own restarts/crashes and buffer overflow around that window`,

  selfCheck: [
    {
      id: "sc-1",
      question: "A Prometheus alerting rule's PromQL condition has been true for 3 minutes, but the rule's `for` duration is set to 5 minutes. What state is the alert in right now?",
      options: [
        {
          text: "Firing",
          correct: false,
          explanation: "Incorrect — an alert only transitions to firing once its condition has remained true continuously for the full `for` duration; 3 minutes of 5 isn't enough yet.",
        },
        {
          text: "Pending",
          correct: true,
          explanation: "Correct — pending is exactly this in-between state: the condition is currently true, but the `for` duration hasn't fully elapsed yet, so Prometheus hasn't promoted it to firing (and therefore hasn't sent it to Alertmanager yet).",
        },
        {
          text: "Inactive",
          correct: false,
          explanation: "Incorrect — inactive means the condition is not currently true at all; here the condition is true, just not yet true for long enough to satisfy the `for` duration.",
        },
      ],
    },
    {
      id: "sc-2",
      question: "A team adds `user_id` as a label on a request-count metric so they can filter by user in Grafana. What is the most likely consequence?",
      options: [
        {
          text: "Nothing significant — Prometheus stores labels efficiently regardless of how many unique values a label takes",
          correct: false,
          explanation: "Incorrect — Prometheus's TSDB allocates a distinct time series per unique label combination, so a label with as many unique values as there are users multiplies storage and memory dramatically.",
        },
        {
          text: "A cardinality explosion that can significantly increase Prometheus's memory usage and query latency, potentially leading to OOM",
          correct: true,
          explanation: "Correct — user_id is unbounded and effectively unique per user, so it turns one logical metric into a huge number of physically distinct time series, which is the textbook cardinality-explosion mistake.",
        },
        {
          text: "The metric will simply be rejected by Prometheus at scrape time as invalid",
          correct: false,
          explanation: "Incorrect — Prometheus doesn't reject high-cardinality labels as invalid; it happily stores them, which is exactly what makes this mistake dangerous rather than immediately obvious.",
        },
      ],
    },
    {
      id: "sc-3",
      question: "During an incident, an engineer has a slow trace showing a specific downstream span is the bottleneck. What's the most effective next step to find the root cause?",
      options: [
        {
          text: "Search all centralized logs across every service for the word 'error' during the last hour",
          correct: false,
          explanation: "Incorrect — this is exactly the unfocused, firehose approach that's slow; without narrowing by the specific service and exact time window, this generates far too much noise to be efficient.",
        },
        {
          text: "Search the specific downstream service's logs, filtered to the exact time window and (if available) the trace/request ID from that slow span",
          correct: true,
          explanation: "Correct — the trace has already localized the problem to one specific service and one specific request; using its trace/request ID and timestamp to filter logs turns a broad search into a precise lookup of exactly what that request experienced.",
        },
        {
          text: "Immediately roll back the most recent deploy of any service in the request path",
          correct: false,
          explanation: "Incorrect — rolling back before confirming which change actually caused the issue risks masking the real cause or rolling back the wrong service entirely; the trace has already pointed at a specific span, so that's where to look first.",
        },
      ],
    },
  ],

  flashcards: [
    {
      id: "fc-1",
      front: "What is the core architectural difference between Prometheus's model and a push-based metrics system?",
      back: "Prometheus pulls: it scrapes each configured target's /metrics endpoint on a schedule (scrape_interval), so targets are passive and a target going unreachable is directly visible as DOWN on Prometheus's own /targets page.",
    },
    {
      id: "fc-2",
      front: "In one sentence, what's the difference between monitoring and observability?",
      back: "Monitoring watches known failure modes through predefined metrics/dashboards; observability is the ability to ask new, unanticipated questions about a system by combining metrics, logs, and traces.",
    },
    {
      id: "fc-3",
      front: "What is a span, and what is a trace?",
      back: "A trace is the end-to-end journey of one request through a distributed system; a span is one unit of work within that trace (one hop/service call), linked to its parent span so the whole path can be reconstructed.",
    },
    {
      id: "fc-4",
      front: "Why can adding a label like user_id or request_id to a Prometheus metric cause an outage?",
      back: "It creates a cardinality explosion — Prometheus stores one distinct time series per unique label combination, so an unbounded label multiplies memory/disk usage by the number of unique values it ever takes, which can OOM the server.",
    },
    {
      id: "fc-5",
      front: "What's the key tradeoff between Loki and Elasticsearch for log storage?",
      back: "Loki indexes only labels and stores log content as unindexed compressed chunks (cheap, but best when you can narrow by label first); Elasticsearch fully indexes log content for fast free-text search across everything (more capable for arbitrary search, but far more expensive to run).",
    },
    {
      id: "fc-6",
      front: "An alert is firing in Prometheus but nobody was paged. Where do you look, and why?",
      back: "Look at Alertmanager, not Prometheus — use amtool to check whether Alertmanager received the alert at all, whether an active silence is suppressing it, and whether the routing tree's label matchers actually route it to a real receiver; firing and being notified are two separate systems connected by config.",
    },
  ],
};
