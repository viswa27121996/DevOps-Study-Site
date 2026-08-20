import type { Chapter } from "../schema";
import { helmCommands } from "./commands";

export const helmFundamentals: Chapter = {
  id: "helm-fundamentals",
  slug: "fundamentals",
  categoryId: "helm",
  title: "Helm Fundamentals",
  description:
    "Charts, the Go template engine, releases and revision history, environment-specific values overlays, upgrade/rollback, hooks, and dependencies — how Helm turns raw Kubernetes YAML into a versioned, repeatable deployment unit.",
  summary:
    "Helm packages a set of Kubernetes manifests into a chart — a reusable template plus a values.yaml of defaults — and installs it as a named, versioned release. Every install or upgrade renders the templates locally through a Go template engine, merges values from the chart's defaults, an environment-specific values file, and any --set overrides, and records the exact result in-cluster so it can be listed, inspected, and rolled back later. Almost every real Helm incident (a bad upgrade, a wrong-environment values file, a rejected manifest) comes down to understanding that rendering and applying are two separate steps, and that Helm's real superpower is the revision history it keeps for you.",

  whyItExists: `Before Helm, the standard way to deploy to Kubernetes was hand-written (or hand-copied) YAML manifests — Deployments, Services, ConfigMaps, Ingresses — checked into git and applied with \`kubectl apply -f\`. That works for one app in one environment, but it breaks down fast at any real scale:

- **Copy-pasted manifests drift.** Deploying the same app to dev, staging, and prod usually meant three near-identical folders of YAML that started identical and slowly diverged as someone patched one environment's replica count or resource limit and forgot the others — with no single source of truth for what should be the same versus intentionally different.
- **No templating.** Raw YAML has no variables, no conditionals, no loops. Needing a different image tag, a different number of replicas, or an extra environment variable per environment meant either maintaining fully separate YAML files per environment or reaching for ad-hoc \`sed\`/\`envsubst\` scripting glued onto \`kubectl apply\` — fragile, undocumented, and different on every team.
- **No versioning or rollback of a release as a single unit.** \`kubectl apply\` mutates live objects one manifest at a time with no built-in concept of "everything that made up this deployment, as of this moment, that I can revert to as a whole." If a deploy touching five manifests went bad, there was no single command to say "put all five back exactly as they were before this deploy" — you were reconstructing that by hand from git history or memory, under pressure.
- **No packaging or reuse.** Every team needing something common — an ingress controller, a Redis instance, a logging sidecar — either wrote their own YAML from scratch or copied someone else's without an easy way to track updates, dependencies, or configuration options.

Helm addresses all of this at once: a **chart** is a versioned, shareable package of Kubernetes YAML templates plus a values file describing what's configurable. A **release** is a named, installed instance of a chart, and Helm tracks every revision of it in the cluster — so rendering, applying, versioning, and rolling back a whole set of related Kubernetes objects becomes one coherent workflow instead of a pile of separate \`kubectl\` commands and tribal knowledge.`,

  simpleExplanation: `**Simple:** A chart is like a recipe, and values.yaml is the list of ingredient substitutions you're allowed to make (use almond milk instead of regular, use 2 eggs instead of 3). \`helm install\` follows the recipe with your chosen substitutions and hands you the finished dish — the actual Kubernetes manifests, cooked and served to the cluster. \`helm upgrade\` is cooking the same recipe again with a tweaked ingredient list; \`helm rollback\` is "actually, go back to how you made it last time, that was better."

**Engineer:** A chart is a directory of Go-templated Kubernetes manifest files plus a \`values.yaml\` of defaults and a \`Chart.yaml\` of metadata. \`helm install\`/\`helm upgrade\` merge values from three layers (chart defaults, an environment-specific values file, and any \`--set\` flags — with \`--set\` winning over a values file, which wins over chart defaults), execute the Go template engine against that merged value set to produce plain Kubernetes YAML, and then apply that YAML to the cluster via the Kubernetes API exactly as \`kubectl apply\` would. The difference from raw \`kubectl apply\` is that Helm also records the rendered result and its inputs as a new numbered **revision** of a named **release**, stored in-cluster as a Secret (by default) — which is what makes \`helm history\` and \`helm rollback\` possible: rolling back isn't magic, it's just re-applying the manifests from a previously recorded revision.`,

  underTheHood: `Here's exactly what happens when you run \`helm install payments-api ./charts/payments-api -f values-prod.yaml --set image.tag=1.9.2\`:

1. **Load the chart.** The Helm client reads the chart directory (or unpacks a \`.tgz\`): \`Chart.yaml\` for metadata, \`values.yaml\` for defaults, everything under \`templates/\` as Go template source, and \`charts/\` for any subchart dependencies.
2. **Merge values, in precedence order.** Helm builds one final values object by layering, lowest priority first: the chart's own \`values.yaml\` defaults, then any parent chart values for dependencies, then each \`-f\` values file **in the order given** (later files override earlier ones), then any \`--set\`/\`--set-string\`/\`--set-file\` flags last — these win over everything. In this example: chart defaults get overridden by \`values-prod.yaml\`, and \`image.tag\` gets overridden one more time by the explicit \`--set\`.
3. **Render templates locally — nothing touches the cluster yet.** Helm's Go template engine walks every file under \`templates/\`, substituting \`{{ .Values.xxx }}\` references, evaluating \`{{ if }}\`/\`{{ range }}\` control structures, and calling any named templates defined in \`_helpers.tpl\`. Built-in objects like \`.Release.Name\`, \`.Release.Namespace\`, and \`.Chart.Version\` are also available to templates at this stage. The output is plain, ordinary Kubernetes YAML — Helm's template engine has no awareness of what a Deployment or Service *is*; it's pure text templating.
4. **Client-side validation.** Helm parses the rendered YAML to confirm it's syntactically valid and (for \`install\`/\`upgrade\`, unless using \`--no-hooks\` or a plain \`--dry-run\` template render) checks it against the Kubernetes API's OpenAPI schema for the target cluster version — this is why a chart can render fine as *text* but still get rejected at apply time if a field doesn't match the schema.
5. **Run pre-install hooks, if any.** Any template annotated \`helm.sh/hook: pre-install\` (commonly a Job — e.g. a schema migration) is created and Helm waits for it to complete successfully before proceeding. A failing pre-install hook aborts the install.
6. **Apply to the cluster.** Helm sends the rendered manifests to the Kubernetes API server — the same API calls \`kubectl apply\` would make — creating or updating each object.
7. **Run post-install hooks, if any.** Templates annotated \`helm.sh/hook: post-install\` run after the main resources are created (e.g. a smoke-test Job or a Slack notification job).
8. **Record the release.** Helm writes a new object (a Secret by default, historically a ConfigMap) into the release's namespace containing the release name, revision number (1, since this is a first install), the fully rendered manifest, the exact values used, and status — this record is the entire reason \`helm list\`, \`helm status\`, \`helm history\`, and \`helm rollback\` work at all; there's no separate hidden database, it's just more objects in the cluster.

An \`helm upgrade\` repeats steps 1–4 and 6–8 against the *existing* release (incrementing the revision number and diffing against the currently deployed manifests before applying), and a \`helm rollback\` skips templating entirely — it re-applies the already-rendered manifests captured in a previous revision's stored record.`,

  architecture: {
    type: "flow",
    direction: "vertical",
    caption: "From values and a chart to running cluster state",
    nodes: [
      {
        id: "values",
        label: "values.yaml (+ overrides)",
        description: "Chart defaults merged with an environment-specific values file and any --set flags, in that precedence order — this is the input configuration, not yet Kubernetes YAML.",
      },
      {
        id: "template-engine",
        label: "Helm Template Engine",
        description: "Go templates in templates/ and _helpers.tpl are executed against the merged values — substituting {{ .Values.x }}, evaluating {{ if }}/{{ range }}, and expanding named helpers — entirely client-side, with no cluster contact yet.",
      },
      {
        id: "k8s-yaml",
        label: "Rendered Kubernetes YAML",
        description: "The template engine's output: plain, ordinary Deployment/Service/ConfigMap manifests — indistinguishable from YAML someone wrote by hand, and validated against the cluster's OpenAPI schema before being sent.",
      },
      {
        id: "k8s-api",
        label: "Kubernetes API Server",
        description: "Helm sends the rendered manifests here via the same API calls kubectl apply would make; the API server validates, admits, and persists the desired state to etcd.",
      },
      {
        id: "cluster",
        label: "Cluster (running objects + release record)",
        description: "Controllers reconcile the applied objects into running Pods/Services, and Helm writes a Secret recording this revision's manifests, values, and status — the basis for helm history and helm rollback.",
      },
    ],
  },

  howItWorks: `**Chart structure** — a chart is a directory with a required layout:
- \`Chart.yaml\` — metadata: chart \`name\`, chart \`version\` (the package's own version, bumped every time the chart changes), \`appVersion\` (the version of the application it deploys — independent of chart version), and dependency declarations.
- \`values.yaml\` — the chart's default configuration values, referenced in templates as \`.Values.xxx\`.
- \`templates/\` — Go-templated Kubernetes manifest files (Deployment, Service, ConfigMap, Ingress, etc.). Each file renders into one or more YAML documents.
- \`templates/_helpers.tpl\` — named template snippets (conventionally prefixed with the chart name, e.g. \`{{ define "payments-api.labels" }}\`) for reusable fragments like standard labels or a full resource name, avoiding repetition across templates.
- \`charts/\` — optional subcharts (dependencies) vendored or fetched via \`helm dependency build\`.

**The template engine** — Helm templates are Go's \`text/template\` syntax plus the Sprig function library, layered with Helm-specific built-in objects: \`.Values\` (the merged values), \`.Release\` (name, namespace, revision, is-install/is-upgrade), \`.Chart\` (Chart.yaml fields), and \`.Files\` (non-template files in the chart). \`{{ .Values.replicaCount }}\` substitutes a value; \`{{ if .Values.ingress.enabled }}...{{ end }}\` conditionally includes a whole block; \`{{ range .Values.env }}...{{ end }}\` loops over a list. Because this is pure text substitution, indentation matters — a common source of "chart renders but Kubernetes rejects it" bugs is a value substituted at the wrong indent level, producing YAML that's syntactically fine but structurally wrong (e.g. a key nested one level too deep).

**Releases and revisions** — a release is a named, installed instance of a chart in a specific namespace; the same chart can be installed multiple times under different release names (e.g. \`payments-api-blue\`, \`payments-api-green\`). Every \`helm install\`/\`upgrade\`/\`rollback\` against that release creates a new incrementing revision, and Helm retains a configurable number of past revisions (default 10, via \`--history-max\`) so \`helm rollback <release> <revision>\` can restore an exact prior state.

**Repositories and dependencies** — a chart repository is just an HTTP(S) endpoint serving an \`index.yaml\` listing available charts and versions (or, increasingly, an OCI registry). \`helm repo add\`/\`helm repo update\` manage the local cache of known repositories. A chart can declare dependencies (subcharts) in \`Chart.yaml\`'s \`dependencies\` list, each with its own \`condition\`/\`tags\` to enable or disable it and an \`alias\` if the same subchart is used more than once; \`helm dependency build\` fetches and vendors them into the parent chart's \`charts/\` directory before packaging.

**Environment-specific values (the overlay pattern)** — rather than maintaining entirely separate charts per environment, one chart ships a single \`values.yaml\` of sane defaults, and each environment supplies a small \`values-dev.yaml\`/\`values-staging.yaml\`/\`values-prod.yaml\` file overriding only what actually differs (replica count, resource limits, ingress hostname, feature flags). Passing multiple \`-f\` files layers them left-to-right, later files winning — so a common pattern is \`-f values.yaml -f values-prod.yaml\` to be explicit, even though the chart's own \`values.yaml\` is always the implicit base layer.

**Upgrade and rollback** — \`helm upgrade\` renders the new desired state and applies only what changed, incrementing the revision; \`helm rollback\` doesn't re-render anything, it re-applies the manifests exactly as recorded for a target revision, which is why rollback is fast and reliable even if the current chart source has since changed.

**Hooks** — templates annotated with \`helm.sh/hook: pre-install\`, \`post-install\`, \`pre-upgrade\`, \`post-upgrade\`, \`pre-delete\`, or \`post-delete\` (typically Kubernetes Jobs) run at the corresponding point in the release lifecycle — common uses are a pre-upgrade database migration Job or a post-install smoke test. \`helm.sh/hook-weight\` orders multiple hooks of the same type, and \`helm.sh/hook-delete-policy\` controls whether a hook resource is cleaned up before the next run, on success, or on failure.

**Secrets in charts** — baking real secret values into \`values.yaml\` (even a "prod" values file) means the secret ends up in plaintext in git history and in Helm's stored release record in-cluster, readable by anyone with access to either. The values-driven pattern is fine for referencing a secret indirectly (e.g. \`envFrom.secretRef.name: payments-api-db-creds\`), but the actual secret material should be provisioned by something outside the chart's values — Sealed Secrets (secrets encrypted at rest in git, decrypted only by a controller in-cluster), external-secrets (syncing from a real secret store like Key Vault/Vault/AWS Secrets Manager into a Kubernetes Secret), or a CSI secrets store driver (mounting secrets directly from Key Vault/Vault without ever creating a Kubernetes Secret object at all). Kubernetes Secrets themselves — what they are and their own limitations — are covered in depth in the Kubernetes chapter; the point here is specifically that a chart's values files are the wrong place for the material itself.`,

  realWorldExample: `**Scenario:** A Friday afternoon deploy of \`payments-api\` to production goes out via \`helm upgrade payments-api ./charts/payments-api -f values-prod.yaml\` — except a recent refactor of the CI pipeline had reordered a variable, and the job actually resolved \`values-prod.yaml\` to a stale symlink pointing at \`values-staging.yaml\`. The upgrade "succeeds" (Helm applied a chart with a real, valid values file — just the wrong one), and within minutes: replica count drops from 12 to 2 (staging's setting), a staging-only feature flag flips on in prod, and the staging environment's lower resource limits cause pods to start getting OOM-killed under real production traffic.

Investigation and recovery:
1. \`helm history payments-api -n payments\` → shows the new revision, but doesn't immediately reveal *which* values file was used — it confirms *that* something changed and *when*.
2. \`helm get values payments-api -n payments --revision <bad-revision>\` compared against \`helm get values payments-api -n payments --revision <previous-good-revision>\` → immediately shows the smoking gun: replica count, resource limits, and a feature flag all matching staging's known values, not prod's.
3. Immediate mitigation: \`helm rollback payments-api <previous-good-revision> --wait --timeout 3m\` — since rollback re-applies the previously recorded manifests directly, this restores the correct replica count and resource limits within seconds, without needing to re-render anything or track down the symlink bug first.
4. Root cause fixed separately and calmly after the incident: the CI pipeline's symlink resolution bug is fixed, and a values-file **content check** (not just a path check) is added as a pipeline guard.

**How this would have been caught before it ever reached prod:** running \`helm diff upgrade payments-api ./charts/payments-api -f values-prod.yaml\` (or at minimum \`helm upgrade --dry-run\`) as a required, reviewed step before the real upgrade would have rendered a diff showing replica count going from 12 to 2 and a feature flag flipping — an unmistakable signal that the wrong values were about to go out, days or minutes before it actually happened, and cheap enough to run on every single deploy.`,

  commands: helmCommands,

  lab: {
    objective:
      "Package a small chart, install it as a release, modify its values, upgrade it, and then roll it back — directly experiencing the render-then-apply model and the revision history that makes rollback possible.",
    architecture:
      "Local chart directory → helm lint/template (local render) → helm package → helm install (revision 1) → edit values → helm upgrade (revision 2) → helm rollback (revision 3, restoring revision 1's manifests) → helm history for the full timeline.",
    prerequisites: [
      "A local Kubernetes cluster (minikube, kind, or Docker Desktop's Kubernetes) with kubectl configured against it",
      "Helm 3 installed locally",
      "A basic chart to start from — `helm create demo-chart` scaffolds one with a Deployment, Service, and sensible defaults",
    ],
    steps: [
      "Scaffold a chart: `helm create demo-chart`, then simplify its values.yaml down to just `replicaCount`, `image.repository`, `image.tag`, and a basic `service.port`.",
      "Validate before touching the cluster: `helm lint ./demo-chart` and `helm template demo-first ./demo-chart | less` — confirm the rendered YAML looks correct and no lint errors appear.",
      "Package it: `helm package ./demo-chart --version 0.1.0`, producing `demo-chart-0.1.0.tgz`.",
      "Install it as a release: `helm install demo-first ./demo-chart-0.1.0.tgz --set replicaCount=2`. Confirm with `kubectl get pods` that 2 pods came up, and `helm status demo-first` shows `STATUS: deployed`.",
      "Check the recorded state: `helm get values demo-first` (should show just your `--set` override) and `helm get values demo-first --all` (should show the full merged values including chart defaults).",
      "Make a change: bump `replicaCount` to 4 in values.yaml (or via `--set`) and run `helm upgrade demo-first ./demo-chart --set replicaCount=4 --wait`. Confirm `kubectl get pods` now shows 4 pods and `helm history demo-first` shows two revisions.",
      "Deliberately break it: upgrade again with an invalid image tag, e.g. `helm upgrade demo-first ./demo-chart --set image.tag=does-not-exist --wait --timeout 30s`, and watch it fail (or time out with pods stuck in `ImagePullBackOff`).",
      "Recover: `helm rollback demo-first 2 --wait` to return to the last known-good revision (4 replicas, working image), and confirm `kubectl get pods` and `helm history demo-first` reflect the recovery as a new revision.",
    ],
    expectedOutput:
      "`helm history demo-first` should show at least 4 revisions (install, successful upgrade, failed/bad upgrade, rollback) with clear status per revision, and the final running state should match revision 2's configuration (4 replicas, working image) even though the chart source on disk was never reverted.",
    challenge:
      "Create `values-dev.yaml` and `values-prod.yaml` overlay files that each only override `replicaCount` and `resources` (leave everything else to the chart's defaults), then run `helm diff upgrade demo-first ./demo-chart -f values-prod.yaml` (install the helm-diff plugin first if needed) and confirm it shows exactly the fields that would change — nothing else.",
    solution:
      "The rollback works without needing the original bad `--set` command reversed by hand because Helm never re-derives revision 2's manifests from current chart source — it replays the exact rendered YAML stored in revision 2's release record. This is also why `helm diff upgrade` is trustworthy as a pre-deploy safety check: it renders the proposed new state exactly the way `helm upgrade` would, and diffs it against the live, currently-recorded state, so the size of the diff is a direct preview of the blast radius of running the real upgrade.",
    interviewTakeaway:
      "Being able to explain that `helm rollback` replays a stored manifest rather than re-templating from source is a strong signal of real Helm experience — it explains both why rollback is fast/reliable and why it can't undo anything outside Helm's own management (like a migration a hook already ran).",
  },

  troubleshootingScenarios: [
    {
      id: "upgrade-fails-partway",
      title: "helm upgrade fails partway through and leaves the release in a bad state",
      symptoms: [
        "`helm upgrade` returns an error or times out mid-run",
        "`helm list` shows the release status as `failed` or `pending-upgrade`",
        "A subsequent `helm upgrade` attempt refuses to run, or the cluster shows a mix of old and new resource versions",
      ],
      possibleCauses: [
        "A new resource (or an updated one) failed to become ready within the default or configured timeout (bad image, failing readiness probe, insufficient cluster resources)",
        "The upgrade was run without `--atomic`, so Helm applied what it could and stopped without automatically reverting the partial change",
        "A previous upgrade or install on the same release is still marked `pending` in Helm's release history because it was interrupted (e.g. the CI job/connection was killed) rather than completing or failing cleanly",
      ],
      commands: ["helm list -n <namespace>", "helm status <release>", "helm history <release>", "kubectl get pods -n <namespace>", "kubectl describe pod <pod>"],
      rootCause: "`helm status` and `kubectl describe pod` on the new Pods almost always show the concrete failure (CrashLoopBackOff, ImagePullBackOff, failing readiness probe) that stalled the rollout; `helm history` shows whether this upgrade actually completed, failed, or is stuck pending.",
      fix: "If the release is stuck `pending-upgrade`/`pending-install` from an interrupted run, `helm rollback <release> <last-good-revision>` (Helm 3 can generally roll back out of a pending state) restores a clean, known-good state; then re-run the upgrade properly once the underlying cause (bad image, insufficient resources) is fixed.",
      prevention: "Always run upgrades with `--atomic --wait --timeout <reasonable-value>` in automated pipelines so a failed upgrade automatically rolls back instead of leaving a half-applied release, and gate the deploy on `helm diff upgrade` beforehand to catch obviously bad changes before they're ever applied.",
    },
    {
      id: "wrong-values-file-for-environment",
      title: "Wrong values file used for an environment",
      symptoms: [
        "A production deploy behaves like staging/dev — wrong replica count, wrong resource limits, a dev-only feature flag enabled",
        "The deploy pipeline reports success, but application behavior or capacity is clearly off immediately afterward",
        "`helm get values` on the release doesn't match what's expected for that environment",
      ],
      possibleCauses: [
        "A CI/CD pipeline variable or file path resolved to the wrong environment's values file (a copy-paste pipeline config error, a stale symlink, or a branch/environment mismatch)",
        "A values file was manually edited locally and applied against the wrong cluster context (`kubectl config current-context` pointed at prod while the engineer intended staging)",
        "Multiple values files were passed to `-f` in the wrong order, so a later file's overrides silently won over the intended environment-specific one",
      ],
      commands: ["helm get values <release> -n <namespace> --revision <N>", "helm get values <release> -n <namespace> --all", "kubectl config current-context", "helm history <release>"],
      rootCause: "Comparing `helm get values` for the bad revision against the last known-good revision directly shows exactly which fields don't match the intended environment — this is far faster than trying to reason about which values file 'should' have been used from pipeline logs alone.",
      fix: "`helm rollback <release> <last-good-revision>` restores correct behavior immediately; separately, fix the actual cause (broken path/symlink, wrong pipeline variable, wrong cluster context) so it can't recur.",
      prevention: "Make the values file path an explicit, validated pipeline parameter tied to the target environment (never a convention-based guess or a symlink), require `helm diff upgrade` output as part of the deploy approval, and always confirm `kubectl config current-context` (or use per-environment service accounts/kubeconfigs) before any manual Helm command against a real cluster.",
    },
    {
      id: "chart-renders-but-k8s-rejects",
      title: "Chart renders successfully but Kubernetes rejects the manifest (schema mismatch)",
      symptoms: [
        "`helm template` or `helm lint` completes with no errors",
        "`helm install`/`upgrade` fails with an API server error like 'ValidationError' or 'unknown field'",
        "The error only appears against a real cluster, never in local template rendering",
      ],
      possibleCauses: [
        "The chart targets an older Kubernetes API version (e.g. `extensions/v1beta1` Ingress) that's been removed in the target cluster's version",
        "A value substituted at the wrong YAML indentation level produced a field nested under the wrong parent key — syntactically valid YAML, but structurally wrong for that resource's schema",
        "A required field was left empty because an expected value was never set and the template had no default/fallback for it",
      ],
      commands: ["helm template <release> <chart> -f <values>", "kubectl apply --dry-run=server -f -", "kubectl explain <resource>.<field>", "helm install ... --debug --dry-run"],
      rootCause: "`helm template` only proves the output is well-formed YAML — it has no awareness of the Kubernetes resource schema at all. Piping that output through `kubectl apply --dry-run=server` sends it to the real API server for schema validation without actually persisting anything, which is what catches this class of error before a real apply.",
      fix: "Fix the template to use the current, supported API version/field for the target cluster's Kubernetes version, and correct the indentation or missing value causing the structural mismatch; re-validate with `kubectl apply --dry-run=server` before applying for real.",
      prevention: "Add `kubectl apply --dry-run=server` (or a full `helm upgrade --dry-run` against a real cluster context, not just `helm template`) as a required CI gate, and keep chart API versions current when upgrading cluster Kubernetes versions rather than discovering deprecations at deploy time.",
    },
  ],

  commonMistakes: [
    "Baking real secret values directly into a values.yaml (even a 'prod' one) — it ends up in plaintext in git history and in Helm's in-cluster release record; use Sealed Secrets, external-secrets, or a CSI secrets store driver to inject the actual material instead.",
    "Running `helm install` in a pipeline that might execute more than once, instead of `helm upgrade --install`, causing the second and subsequent runs to fail outright because the release already exists.",
    "Treating a clean `helm lint`/`helm template` run as proof a deploy will succeed — neither validates the rendered manifests against the real cluster's API schema; only `kubectl apply --dry-run=server` or an actual apply does.",
    "Running `helm upgrade` in automation without `--atomic --wait`, so a failed rollout can leave the release half-applied with no automatic recovery.",
    "Forgetting to bump a chart's `version` in Chart.yaml before `helm package`, silently producing an artifact that overwrites (or is rejected as a duplicate of) a previously published package.",
    "Assuming `helm rollback` undoes everything a bad release did — it only reverts the Kubernetes objects Helm manages, not side effects like a database migration a hook already ran.",
  ],

  bestPractices: [
    "Use the base `values.yaml` for sane, environment-agnostic defaults and small `values-<env>.yaml` overlay files for only what actually differs per environment — never fully duplicate the whole values file per environment.",
    "Gate every production deploy on `helm diff upgrade` (or at minimum `helm upgrade --dry-run` plus `kubectl apply --dry-run=server`) so the actual blast radius of a change is visible and reviewable before it's applied for real.",
    "Always run upgrades in automation with `--atomic --wait --timeout <value>` so a failed rollout automatically reverts instead of leaving a half-applied release.",
    "Never put real secret material in values files; reference secrets by name (`secretRef`) and provision the actual values via Sealed Secrets, external-secrets, or a cloud provider's CSI secrets store driver.",
    "Pin chart versions explicitly (both your own charts and third-party ones) rather than always installing 'latest,' so deployments stay reproducible and reviewable.",
    "Keep `Chart.yaml`'s `version` and `appVersion` distinct and both meaningful — bump `version` on every chart change (even values-only changes) and `appVersion` when the deployed application version changes.",
  ],

  relatedConcepts: [
    { label: "Kubernetes Fundamentals", href: "/kubernetes/fundamentals" },
    { label: "Docker Fundamentals", href: "/docker/fundamentals" },
    { label: "GitOps", href: "/gitops" },
  ],

  interviewQuestions: [
    {
      id: "q-beginner",
      level: "beginner",
      question: "What problem does Helm solve that raw `kubectl apply -f` on hand-written YAML doesn't?",
      answer:
        "Raw YAML has no templating (no variables/conditionals per environment), no versioning of a whole set of related manifests as one unit, and no built-in rollback — deploying to multiple environments means either duplicating near-identical YAML or ad-hoc scripting, and reverting a bad multi-manifest deploy means reconstructing the old state by hand. Helm packages manifests as a templated chart with a values file, installs them as a named, versioned release, and records every revision so the whole set can be upgraded or rolled back together with one command.",
    },
    {
      id: "q-intermediate",
      level: "intermediate",
      question: "Explain the values precedence order when you run `helm upgrade` with a chart's default values.yaml, an environment values file passed with -f, and a --set flag all setting the same key.",
      answer:
        "The chart's own values.yaml is the base layer with the lowest precedence. Any values file(s) passed with -f are layered on top, in the order given, each one overriding matching keys from the base and from earlier -f files. --set (and --set-string/--set-file) flags are applied last and win over everything else. So in a conflict, --set > later -f files > earlier -f files > chart's values.yaml defaults.",
    },
    {
      id: "q-advanced",
      level: "advanced",
      question: "Walk through exactly what Helm does, step by step, between running `helm upgrade` and the new Pods actually running in the cluster.",
      answer:
        "Helm loads the chart and merges values (chart defaults, -f files in order, then --set flags). It executes the Go template engine against the merged values to render plain Kubernetes YAML entirely client-side — no cluster contact yet. It validates the rendered YAML is syntactically correct and checks it against the target cluster's OpenAPI schema. Any pre-upgrade hooks (e.g. a migration Job) run and must succeed. Helm then diffs the new rendered manifests against the currently deployed ones and applies the changes to the Kubernetes API server, the same way kubectl apply would. Any post-upgrade hooks run afterward. Finally, Helm writes a new incremented revision record (a Secret by default) capturing the rendered manifests, the values used, and status — which is what later powers helm history and helm rollback.",
    },
    {
      id: "q-scenario",
      level: "scenario",
      question: "A `helm upgrade` in your pipeline reports success, but customers are seeing errors immediately afterward, and it turns out the wrong environment's values file was used. How do you recover immediately, and how would you have caught this before it happened?",
      answer:
        "Immediate recovery: `helm rollback <release> <last-good-revision> --wait` — this re-applies the manifests recorded from the last known-good revision directly, without needing to figure out the values-file bug first, restoring correct behavior within seconds. Root cause afterward: compare `helm get values <release> --revision <bad>` against the last-good revision to confirm exactly which fields were wrong, and fix the actual pipeline defect (wrong path, stale symlink, wrong pipeline variable). To have caught it beforehand: require `helm diff upgrade` (or at minimum `helm upgrade --dry-run` reviewed by a human) as a mandatory pre-deploy step — it would have shown the wrong replica count/resource limits/feature flags as a visible diff before the real upgrade ever ran.",
    },
    {
      id: "q-senior",
      level: "senior",
      question: "How would you design a Helm-based deployment process, at scale across many teams and environments, to minimize both bad-deploy blast radius and secret leakage risk?",
      answer:
        "Standardize on a small number of shared base charts (or a chart-writing template/linter) with a strict values.yaml-plus-values-<env>.yaml overlay convention, so environment differences are visible, minimal, and reviewable diffs rather than fully duplicated YAML per team. Require every production upgrade to run through `helm diff upgrade` (or dry-run plus `kubectl apply --dry-run=server`) as a mandatory, human-reviewed CI gate, and enforce `--atomic --wait --timeout` on every automated upgrade so failed rollouts revert automatically instead of leaving partial state. Ban real secret material from values files entirely at the chart-linting level — require secrets to be referenced by name only, provisioned via Sealed Secrets, external-secrets, or a CSI secrets store driver so the actual values never live in a values file, git history, or Helm's in-cluster release record. Keep chart versions pinned and explicitly bumped, publish internal charts to a single trusted repository, and retain enough revision history (`--history-max`) per release that a rollback target is always available when an incident review needs one.",
    },
  ],

  quickRecall: `Helm request path for "helm upgrade":

Chart defaults (values.yaml)
      ↓ overridden by
-f values-<env>.yaml (later files win)
      ↓ overridden by
--set flags (highest precedence)
      ↓
Go Template Engine renders → plain Kubernetes YAML (client-side, no cluster yet)
      ↓
Validated against cluster's API schema
      ↓
pre-upgrade hooks run (if any)
      ↓
Applied to Kubernetes API server (same as kubectl apply)
      ↓
post-upgrade hooks run (if any)
      ↓
New revision recorded (Secret) → powers helm history / helm rollback

helm rollback = re-apply a STORED prior revision's manifests, no re-templating.
helm template = pure local render, no cluster contact, no schema validation.
helm diff upgrade = render + diff against live cluster state, before applying for real.
Chart version (package) ≠ appVersion (deployed app version) — bump both independently.`,

  selfCheck: [
    {
      id: "sc-1",
      question: "You run `helm rollback payments-api 3` after a bad deploy. What exactly does Helm do?",
      options: [
        { text: "It checks out the chart source as it was at revision 3 and re-renders the templates against current cluster state", correct: false, explanation: "Incorrect — rollback does not re-run the template engine or need the original chart source at all; that's what makes it fast and reliable even if the chart source has since changed." },
        { text: "It re-applies the exact Kubernetes manifests that were already rendered and stored for revision 3, as a new revision", correct: true, explanation: "Correct — Helm stores the fully rendered manifests for every revision; rollback replays that stored output directly rather than re-templating anything." },
        { text: "It deletes all revisions after revision 3 and restores the release's history to end at revision 3", correct: false, explanation: "Incorrect — rollback creates a new revision (e.g. revision 4) that restores revision 3's state; it does not delete or rewrite prior history." },
      ],
    },
    {
      id: "sc-2",
      question: "A chart passes `helm lint` and `helm template` with no errors, but `helm install` fails against a real cluster with a Kubernetes API validation error. Why can this happen?",
      options: [
        { text: "helm lint and helm template only check chart structure and template syntax/rendering — neither validates the output against the target cluster's actual API schema", correct: true, explanation: "Correct — both are client-side/text-level checks. Only sending the rendered manifests to a real API server (via install, upgrade, or kubectl apply --dry-run=server) validates against that cluster's live schema." },
        { text: "helm lint and helm template are outdated tools that no longer work with current Helm versions", correct: false, explanation: "Incorrect — both are actively maintained, standard Helm subcommands; the issue is what they check, not that they're broken or deprecated." },
        { text: "The chart must have a syntax error that helm lint failed to catch", correct: false, explanation: "Incorrect — a schema validation error from the API server is a different class of problem than a template syntax error; the rendered YAML can be perfectly well-formed and still violate the resource's schema (e.g. using a removed API version)." },
      ],
    },
  ],

  flashcards: [
    { id: "fc-1", front: "What is the values precedence order in Helm from lowest to highest priority?", back: "Chart's own values.yaml defaults, then -f values files in the order given (later overrides earlier), then --set/--set-string/--set-file flags, which win over everything." },
    { id: "fc-2", front: "Why is `helm rollback` fast and reliable even if the chart source has since changed?", back: "It doesn't re-render templates from source at all — it re-applies the exact Kubernetes manifests that were already rendered and stored for the target revision, as a new revision." },
    { id: "fc-3", front: "Why shouldn't real secret values be baked into a chart's values.yaml, even a 'prod' one?", back: "It ends up in plaintext in git history and in Helm's in-cluster release record (a Secret storing the full rendered manifests and values). Use Sealed Secrets, external-secrets, or a CSI secrets store driver to inject the actual material instead, referencing it by name in values." },
    { id: "fc-4", front: "What does `helm diff upgrade` show that `helm upgrade --dry-run` does not?", back: "helm diff upgrade (a popular plugin) renders the proposed change and diffs it against what's actually currently deployed in the cluster, showing exactly what would change. helm upgrade --dry-run only shows the rendered manifests in isolation, without comparing them to live cluster state." },
  ],

  comparisons: [
    {
      id: "helm-vs-kubectl",
      title: "Raw kubectl apply vs Helm",
      columns: ["kubectl apply -f", "Helm"],
      rows: [
        { aspect: "Templating across environments", values: ["None — separate YAML files per environment, or ad-hoc sed/envsubst scripting", "Built-in Go template engine with values.yaml + per-environment overlay files"] },
        { aspect: "Versioning a whole deploy as one unit", values: ["No concept of a unit — each manifest is applied independently", "A release with an incrementing revision number covering every resource the chart manages"] },
        { aspect: "Rollback", values: ["Manual — reconstruct prior manifests from git history and reapply by hand", "helm rollback <release> <revision> re-applies a stored prior revision directly"] },
        { aspect: "Packaging and reuse", values: ["Copy-paste YAML between teams/projects, no versioned distribution format", "Charts packaged as versioned .tgz artifacts, distributed via chart repositories/OCI registries"] },
      ],
    },
  ],
};
