import type { CommandEntry } from "../schema";

export const monitoringCommands: CommandEntry[] = [
  {
    id: "promtool-check-config",
    command: "promtool check config",
    syntax: "promtool check config <prometheus.yml>",
    description:
      "Statically validates a Prometheus configuration file (scrape_configs, rule_files, alerting/remote_write blocks) against Prometheus's own config schema, without needing a running Prometheus instance to test against.",
    example: "$ promtool check config prometheus.yml\nChecking prometheus.yml\n  SUCCESS: 2 rule files found\nSUCCESS",
    devOpsUseCase:
      "Running as a pre-merge CI check on any pull request that touches prometheus.yml, so a typo (bad job name, malformed relabel_config) is caught before it's ever deployed.",
    productionUseCase:
      "Validating a generated prometheus.yml (e.g. rendered by a config-management tool or Helm template) immediately before a config reload, so a bad render doesn't take down scraping cluster-wide.",
    commonMistake:
      "Assuming a config that passes `promtool check config` is guaranteed to work — it only validates syntax and schema, not whether the scrape targets are actually reachable or whether relabeling produces the labels you expect.",
    interviewQuestion:
      "Why would you run `promtool check config` in CI even though Prometheus itself would also reject a bad config on reload?",
  },
  {
    id: "promtool-check-rules",
    command: "promtool check rules",
    syntax: "promtool check rules <rules.yml>",
    description:
      "Validates the syntax of recording and alerting rule files — checks that every PromQL expression parses, that rule groups are well-formed, and that alert annotations/labels are structurally valid.",
    example:
      "$ promtool check rules alerts.yml\nChecking alerts.yml\n  SUCCESS: 3 rules found\nSUCCESS",
    devOpsUseCase:
      "Catching a broken PromQL expression in an alerting rule (e.g. a typo'd metric name or unbalanced parenthesis) in CI, before it's loaded into a live Prometheus and silently fails to fire.",
    productionUseCase:
      "Part of a GitOps pipeline for alert rules: every change to the alerting-rules repo runs `promtool check rules` before the corresponding ConfigMap/rule file is synced to the cluster.",
    commonMistake:
      "Only checking that rules parse and never test-running them with `promtool test rules` against sample data — a rule can be syntactically valid but never actually fire on real data due to a logic error (e.g. wrong comparison direction).",
    interviewQuestion:
      "What's the difference between `promtool check rules` and `promtool test rules`, and why would you want both in a CI pipeline for alerting rules?",
  },
  {
    id: "promtool-query-instant",
    command: "promtool query instant",
    syntax: "promtool query instant <server-url> '<promql-expr>'",
    description:
      "Runs a one-shot PromQL query against a live Prometheus server's HTTP API from the command line and prints the current result set — useful for quick checks without opening the web UI.",
    example:
      '$ promtool query instant http://localhost:9090 \'up{job="node-exporter"}\'\nup{instance="10.0.1.5:9100", job="node-exporter"} => 1 @[1700000000]',
    devOpsUseCase:
      "Quickly confirming a target is up, or that a metric exists at all, from a terminal/SSH session where the Grafana/Prometheus UI isn't conveniently reachable.",
    productionUseCase:
      "Scripting a health check in a deploy pipeline that queries an error-rate PromQL expression right after a rollout and fails the pipeline if it's above threshold, without needing a full Grafana alert to exist yet.",
    commonMistake:
      "Forgetting that an instant query only returns the value at one point in time — using it to eyeball 'is this metric healthy' when the real question requires a range query (`query range`) to see the trend.",
    interviewQuestion:
      "When would you reach for `promtool query instant` from a script versus building a proper Grafana panel or alert for the same PromQL expression?",
  },
  {
    id: "curl-prometheus-api",
    command: "curl (Prometheus HTTP API)",
    syntax: "curl -s 'http://<prometheus-host>:9090/api/v1/query?query=<url-encoded-promql>' | jq",
    description:
      "Hits Prometheus's HTTP API directly (`/api/v1/query` for instant queries, `/api/v1/query_range` for a time range, `/api/v1/targets` for scrape target health) — the same API that Grafana and every other Prometheus client use under the hood.",
    example:
      "$ curl -s 'http://localhost:9090/api/v1/query?query=up' | jq '.data.result'\n[\n  {\"metric\": {\"job\": \"node-exporter\"}, \"value\": [1700000000, \"1\"]}\n]",
    devOpsUseCase:
      "Debugging exactly what Prometheus returns for a given PromQL expression, independent of any dashboard rendering, when a Grafana panel shows something unexpected.",
    productionUseCase:
      "Building a lightweight custom health-check or automation script (e.g. a pre-deploy gate) that pulls a specific metric's current value via the HTTP API rather than depending on the Grafana UI being reachable.",
    commonMistake:
      "Forgetting to URL-encode the PromQL expression (spaces, curly braces, quotes) when building the query string by hand, causing a confusing 400 or a query that silently matches the wrong series.",
    interviewQuestion:
      "How does Grafana actually get the data it renders in a panel — what API call is happening underneath, and how would you reproduce it with curl?",
  },
  {
    id: "promql-rate-example",
    command: "PromQL rate() query",
    syntax: "rate(<counter_metric>[<range>]) e.g. rate(http_requests_total{status=~\"5..\"}[5m])",
    description:
      "`rate()` computes the per-second average rate of increase of a counter over the given time range, correctly handling counter resets (e.g. a process restart resetting the counter to 0) — this is the standard way to turn a monotonically increasing counter into a meaningful 'requests per second' or 'errors per second' number.",
    example:
      'rate(http_requests_total{status=~"5.."}[5m]) / rate(http_requests_total[5m])\n# => fraction of requests in the last 5 minutes that returned a 5xx status',
    devOpsUseCase:
      "The canonical way to build an error-rate or throughput panel/alert in Grafana — nearly every 'requests per second' or 'error rate %' panel is a `rate()` expression over a counter metric.",
    productionUseCase:
      "Defining a production alerting rule that fires when the 5xx error rate (as computed by this exact expression) exceeds 1% for 5 minutes, rather than alerting on the raw error counter, which only ever goes up and is meaningless without a rate.",
    commonMistake:
      "Using `rate()` on a gauge (a metric that can go up or down, like current memory usage) instead of a counter — the result is meaningless, because `rate()` assumes any decrease is a counter reset, not real data.",
    interviewQuestion:
      "Why can't you just alert directly on a raw counter metric's value, and what does `rate()` do differently that makes counters usable for alerting?",
  },
  {
    id: "amtool-alert",
    command: "amtool alert",
    syntax: "amtool alert query [--alertmanager.url=<url>] [matcher...]",
    description:
      "Queries Alertmanager for currently active alerts, optionally filtered by label matchers — shows exactly what Alertmanager thinks is firing right now, which can differ from what Prometheus's own /alerts page shows if there's a routing or connectivity problem between the two.",
    example:
      '$ amtool alert query --alertmanager.url=http://localhost:9093 severity=critical\nAlertname       Starts At                Summary\nHighErrorRate   2024-01-15 10:32:01 UTC  Error rate above 5% for checkout',
    devOpsUseCase:
      "Confirming during an incident whether Alertmanager actually received and is holding a given alert, as a diagnostic step separate from checking Prometheus's own rule evaluation state.",
    productionUseCase:
      "Used by on-call engineers to double check 'is anything else currently firing that I should know about' during an incident, without needing to open the Alertmanager web UI.",
    commonMistake:
      "Assuming that because Prometheus's /alerts page shows an alert as firing, a human was necessarily paged — Alertmanager routing, grouping, or silence rules can suppress notification even while the alert is technically active; `amtool alert` on Alertmanager itself is the way to confirm what Alertmanager received.",
    interviewQuestion:
      "An alert shows as firing in Prometheus's own UI, but nobody was paged. What's your first diagnostic step, and why does the problem likely live in Alertmanager rather than Prometheus?",
  },
  {
    id: "amtool-silence-add",
    command: "amtool silence add",
    syntax: "amtool silence add [--alertmanager.url=<url>] [--duration=2h] [--comment=\"...\"] matcher...",
    description:
      "Creates a silence in Alertmanager — a time-boxed rule that suppresses notifications for alerts matching the given label matchers, without stopping Prometheus from still evaluating and recording them as firing.",
    example:
      '$ amtool silence add --duration=2h --comment="planned DB maintenance" alertname=HighErrorRate service=checkout',
    devOpsUseCase:
      "Suppressing expected noise during planned maintenance (a DB failover, a node pool upgrade) so on-call isn't paged for a known, intentional condition.",
    productionUseCase:
      "Standard first step of any planned maintenance runbook: silence the affected alerts for the maintenance window's duration plus buffer, so the team isn't paged for self-inflicted, expected alerts.",
    commonMistake:
      "Silencing too broad a label matcher (e.g. silencing an entire service instead of the specific alert expected during maintenance) and missing an unrelated real incident that happens to overlap with the maintenance window.",
    interviewQuestion:
      "What's the difference between silencing an alert in Alertmanager and disabling the underlying alerting rule in Prometheus, and why does that distinction matter operationally?",
  },
  {
    id: "logcli-query",
    command: "logcli query",
    syntax: 'logcli query --limit=100 --since=1h \'{job="checkout"} |= "error"\'',
    description:
      "The command-line client for Grafana Loki — runs a LogQL query (a label selector, like `{job=\"checkout\"}`, followed by optional line filters like `|= \"error\"`) directly against Loki's HTTP API from a terminal, without opening Grafana's Explore view.",
    example:
      '$ logcli query --since=30m \'{namespace="payments", app="checkout"} |= "timeout"\'\n2024-01-15T10:31:58Z {app="checkout"} level=error msg="db connection timeout after 5s"',
    devOpsUseCase:
      "Fast log triage from a terminal/SSH session during an incident, especially in scripts or when piping output to `grep`/`jq` for further filtering.",
    productionUseCase:
      "Used in an incident to quickly pull every log line matching a specific error string across all replicas of a service for a given time window, correlating with a metrics-based alert's fired timestamp.",
    commonMistake:
      "Writing a LogQL query with an overly broad label selector (e.g. matching an entire namespace with many high-volume apps) instead of narrowing labels first — Loki indexes only labels, so a broad label selector forces it to linearly scan far more log volume than necessary.",
    interviewQuestion:
      "How does LogQL's `{job=\"x\"} |= \"error\"` execute differently under the hood than an Elasticsearch full-text search for the same string, and why does that affect how you should write the query?",
  },
  {
    id: "grafana-cli-plugins-install",
    command: "grafana-cli plugins install",
    syntax: "grafana-cli plugins install <plugin-id>",
    description:
      "Downloads and installs a Grafana plugin (a data source, panel type, or app plugin) from the Grafana plugin catalog into the Grafana server's plugin directory, requiring a Grafana restart to take effect.",
    example: "$ grafana-cli plugins install grafana-piechart-panel\ninstalling grafana-piechart-panel @ 1.6.4\n... Installed grafana-piechart-panel successfully",
    devOpsUseCase:
      "Provisioning a Grafana instance's required plugins (e.g. a specific cloud data source plugin) as part of an automated install/configuration-management step, rather than clicking through the UI.",
    productionUseCase:
      "Baking plugin installation into a Grafana container image build or Helm chart's init step so every environment (dev/staging/prod) has an identical, reproducible plugin set rather than manually-installed drift.",
    commonMistake:
      "Installing a plugin directly on a running production Grafana instance via the CLI without restarting Grafana afterward, then assuming it's active — the plugin isn't loaded until a restart, so it silently doesn't appear.",
    interviewQuestion:
      "Why would you bake `grafana-cli plugins install` into your Grafana image/provisioning pipeline instead of installing plugins by hand on a running instance?",
  },
  {
    id: "kubectl-port-forward-monitoring",
    command: "kubectl port-forward (to Prometheus/Grafana)",
    syntax: "kubectl port-forward svc/<prometheus-or-grafana-svc> <localPort>:<remotePort> -n monitoring",
    description:
      "Tunnels a local port through the Kubernetes API server directly to the Prometheus or Grafana Service running inside the cluster, letting you reach either one's web UI from your laptop without an Ingress or public exposure — the same generic `kubectl port-forward` mechanism used throughout the Kubernetes chapter, applied specifically to the monitoring stack.",
    example:
      "$ kubectl port-forward svc/prometheus-server 9090:80 -n monitoring\nForwarding from 127.0.0.1:9090 -> 9090\n$ kubectl port-forward svc/grafana 3000:80 -n monitoring",
    devOpsUseCase:
      "Reaching an in-cluster Prometheus's `/targets` page or Grafana's dashboard UI for debugging, when neither is exposed via Ingress (common in locked-down clusters where monitoring is internal-only).",
    productionUseCase:
      "During an incident, an SRE port-forwards directly to the Prometheus pod to check `/targets` and `/api/v1/rules` state when the normal Grafana-fronted view is itself part of what's suspected to be broken.",
    commonMistake:
      "Relying on `kubectl port-forward` as the standard way for a whole team to access Grafana/Prometheus day-to-day — it's a single fragile tunnel tied to one person's terminal session, not a substitute for a properly authenticated Ingress route.",
    interviewQuestion:
      "If your Grafana dashboards are inaccessible during an incident, how would you still confirm whether Prometheus itself is healthy and scraping successfully?",
  },
];
