import type { Chapter } from "../schema";
import { gitopsCommands } from "./commands";

export const gitopsFundamentals: Chapter = {
  id: "gitops-fundamentals",
  slug: "fundamentals",
  categoryId: "gitops",
  title: "GitOps Fundamentals",
  description:
    "Git as the single source of truth for cluster and application state, pull-based reconciliation with Argo CD and Flux, drift detection, and why a controller inside the cluster continuously pulling from Git is fundamentally different — and more secure — than a pipeline pushing changes in from outside.",
  summary:
    "GitOps is an operating model where a Git repository is the single source of truth for what should be running, and a controller living inside the cluster (Argo CD or Flux) continuously compares that declared desired state against the live cluster and reconciles any difference — rather than a CI pipeline pushing changes into the cluster from outside using cluster credentials. That single architectural flip — pull instead of push — is what makes GitOps more secure (the cluster's credentials never leave it) and more resilient (reconciliation just resumes after any interruption, and 'what should be running' is always answerable by reading Git).",

  whyItExists: `Before GitOps, the standard CI/CD pattern for Kubernetes was **push-based**: a CI pipeline (Jenkins, Azure DevOps, GitHub Actions) built an image, then used a stored \`kubeconfig\` or service account token to run \`kubectl apply\`/\`helm upgrade\` directly against the cluster from outside. This created a few recurring, painful problems:

- **The CI system became a cluster superuser.** Any pipeline that could deploy to production had to hold credentials capable of writing to that cluster. If the CI system was compromised, misconfigured, or simply had an overly broad token, that was effectively a direct path to the cluster — the blast radius of a CI breach now included every cluster it could reach.
- **Config drift accumulated invisibly.** During an incident, an engineer would often run a quick \`kubectl edit\` or \`kubectl scale\` directly against the cluster to stop the bleeding — completely reasonable in the moment — but then move on without ever reflecting that change back into the Helm chart or manifests in version control. Weeks later, nobody could explain why the "documented" replica count in Git didn't match what was actually running.
- **"What's running in production" required querying the cluster directly.** There was no single artifact you could point to and say "this is authoritative" — the manifests in Git, the CI pipeline's last successful run, and the cluster's live state could all disagree with each other, and reconstructing the truth meant manually diffing all three.

GitOps fixes this by moving the direction of control: instead of an external system pushing into the cluster, an in-cluster controller (Argo CD or Flux) pulls from Git and continuously makes the cluster match it. Git becomes not just documentation of intent but the actual mechanism of enforcement — if it's not in Git, it doesn't stay running, and the cluster's credentials never have to be handed to anything outside it.`,

  simpleExplanation: `**Simple:** GitOps is like a thermostat instead of manually adjusting a space heater. With a thermostat, you set the desired temperature on the dial (Git), and the thermostat continuously checks the actual room temperature and turns the heater on or off by itself to match it — even if someone opens a window and the room cools down, the thermostat notices and corrects it without you doing anything. The old way was someone constantly walking over and manually flipping the heater's switch (\`kubectl apply\`) every time the room felt cold, and if they got busy or forgot, the room just stayed wrong.

**Engineer:** In push-based CI/CD, a pipeline outside the cluster runs \`kubectl apply\`/\`helm upgrade\` using cluster credentials it holds, changing cluster state as a one-time, imperative action triggered by a build. In GitOps, a controller running *inside* the cluster (Argo CD or Flux) is the one holding cluster credentials, and it continuously polls (or receives a webhook for) a Git repository, renders the manifests it finds there, diffs them against live cluster state, and applies any difference — on a recurring loop, not a one-shot push. The CI pipeline's job shrinks to just building an image and committing a manifest/config change to Git; it never touches the cluster directly at all.`,

  underTheHood: `Here's exactly what Argo CD's reconciliation loop does, repeated continuously for every Application it manages:

1. **Detect a change in Git.** Argo CD either polls the configured Git repository on an interval (default: every 3 minutes) or receives a webhook from the Git host (GitHub/GitLab/Azure Repos) notifying it of a push, which triggers an immediate refresh instead of waiting for the next poll.
2. **Render the manifests.** Argo CD checks out the target repo/path/revision and renders the actual Kubernetes manifests from whatever format is configured — plain YAML, a Kustomize overlay (\`kustomize build\`), or a Helm chart (\`helm template\` with the Application's specified values). The output is a fully resolved set of Kubernetes objects, exactly as \`kubectl apply\` would eventually receive them.
3. **Diff against live cluster state.** Argo CD queries the Kubernetes API server for the current live state of every resource the Application owns, and computes a field-by-field diff between the rendered "desired" manifests and that live state. This diff is what produces the **Sync Status**: \`Synced\` if there's no difference, \`OutOfSync\` if there is — regardless of whether the difference came from a new Git commit or from someone manually editing the cluster.
4. **Check the sync policy.** If the Application's \`syncPolicy\` is \`automated\`, Argo CD proceeds to apply the diff immediately. If it's manual, Argo CD simply reports \`OutOfSync\` and waits for an explicit \`argocd app sync\` (CLI, UI, or API call) before touching anything.
5. **Apply the difference.** When allowed to proceed, Argo CD applies only the computed diff — creating missing resources, updating changed fields, and (only if \`prune: true\` is set) deleting resources that exist live but are no longer declared in Git.
6. **Evaluate health.** Separately from sync status, Argo CD runs resource-specific health checks (a Deployment is \`Healthy\` once its rollout completes and pods pass readiness probes; a Job is \`Healthy\` once it completes successfully) to produce the **Health Status** — this is why an Application can be \`Synced\` (manifests match Git) yet \`Degraded\` (the resulting Pods are crash-looping).
7. **Repeat, forever.** The loop immediately starts over. This is the entire mechanism behind drift detection and correction: if someone runs \`kubectl edit deployment\` directly against the cluster, the very next iteration of this loop recomputes the diff, sees the live state no longer matches Git, marks the Application \`OutOfSync\`, and — if \`selfHeal: true\` is set on an automated sync policy — immediately reverts the manual change back to whatever Git declares, with no human involved.

Flux's Kustomization controller works on the same fundamental loop (fetch source → build → diff → apply → re-check on an interval), just with slightly different terminology (a \`GitRepository\` source object plus a \`Kustomization\` object rather than a single \`Application\`).`,

  architecture: {
    type: "flow",
    direction: "vertical",
    caption: "The GitOps pull-based reconciliation loop",
    nodes: [
      {
        id: "developer",
        label: "Developer",
        description: "Makes a change — a new image tag, a replica count, a config value — and opens a pull request against the GitOps config repository, not against the cluster.",
      },
      {
        id: "git",
        label: "Git",
        description: "The pull request is reviewed and merged, becoming the new committed state of the repository — this commit is now the single source of truth for what should be running.",
      },
      {
        id: "desired-state",
        label: "Desired State",
        description: "The manifests, Kustomize overlays, or Helm values in that repo path represent the fully declared, versioned target state for one or more environments.",
      },
      {
        id: "argocd",
        label: "Argo CD",
        description: "Running inside the cluster, it polls (or is webhook-notified of) the Git change, renders the manifests, and diffs them against what's actually live in the cluster right now.",
      },
      {
        id: "kubernetes",
        label: "Kubernetes",
        description: "If the sync policy allows it, Argo CD applies the diff through the Kubernetes API server, updating the live objects (Deployments, Services, ConfigMaps) to match Git.",
      },
      {
        id: "application",
        label: "Application",
        description: "The running Pods reflect the new desired state; Argo CD keeps watching and will detect (and, if configured, revert) any future drift between this live state and Git.",
      },
    ],
  },

  howItWorks: `GitOps rests on a small set of ideas that every troubleshooting question eventually comes back to:

**Pull, not push.** The defining architectural distinction is *who initiates the change*. In push-based CI/CD, an external pipeline holds cluster credentials and pushes changes in on its own schedule (whenever a build finishes). In GitOps, an in-cluster controller holds those credentials and pulls from Git on its own schedule (polling interval or webhook), then reconciles. The cluster's credentials never have to leave the cluster, and the external CI system never needs write access to it — only to the Git repository.

**Declarative desired state, not imperative commands.** Git doesn't store "run this command" — it stores "this is what should exist." That distinction is what makes reconciliation idempotent and repeatable: the controller doesn't care what sequence of past commands got the cluster into its current state, only whether current state matches declared state right now.

**Sync status vs health status are two different questions.** Sync status answers "does live state match Git?" Health status answers "is what's running actually working?" An Application can be Synced but Degraded (correct manifests applied, but the Pod is crash-looping for an unrelated reason like a bad image or missing secret), or OutOfSync but still Healthy (a manual scale-up made things "wrong" relative to Git but the Pods are running fine).

**Sync policies control how automatic reconciliation is.** \`automated\` sync applies a detected diff without human intervention; adding \`selfHeal: true\` extends that to also automatically revert manual drift, not just apply new Git commits; \`prune: true\` additionally allows deleting resources removed from Git (without it, orphaned resources are left running). \`manual\` sync policy only ever reports \`OutOfSync\` and waits for an explicit sync command — useful for environments where every production change should have an explicit, auditable "go" moment.

**Drift is just a diff, structurally identical either direction.** Whether the difference between live state and Git came from a brand-new commit or from someone's manual \`kubectl edit\`, the controller computes the exact same kind of diff and treats it the same way. This is precisely why GitOps both deploys changes *and* corrects drift with the same mechanism — there's no separate "drift detection feature," it's a side effect of the same continuous reconciliation loop.

**Argo CD vs Flux, conceptually.** Argo CD organizes work around an \`Application\` custom resource (one Git repo path → one deployable unit), typically managed via a UI/CLI and often an "app of apps" pattern for fleets. Flux organizes work around a \`GitRepository\` source object plus one or more \`Kustomization\` objects that each reconcile a path from that source, leaning more CLI/GitOps-native with fewer built-in UI affordances. Both implement the identical pull-based reconciliation loop underneath.`,

  realWorldExample: `**Scenario:** During a traffic spike incident, an on-call engineer runs \`kubectl scale deployment payments-api --replicas=10\` directly against the production cluster to relieve load immediately — a reasonable, fast mitigation. The incident resolves, traffic normalizes, and the engineer moves on to the postmortem without updating Git, where the Deployment's replica count is still declared as \`replicas: 4\`.

A few hours later, Argo CD's next scheduled reconciliation (or a webhook-triggered one from an unrelated commit merging elsewhere in the repo) runs its normal loop: it renders the manifests from Git, sees \`replicas: 4\`, diffs that against the live cluster's \`replicas: 10\`, and — because this Application has \`selfHeal: true\` — applies the difference and scales the Deployment back down to 4. From Argo CD's point of view, this isn't a bug: it did exactly its job, correcting what looked like unauthorized drift back to the declared source of truth. From the engineer's point of view, it looks like the cluster "silently undid" their emergency fix, and if traffic hasn't fully settled yet, the service can start struggling again.

**Why this happened:** the manual \`kubectl scale\` was never reflected back into Git, so as far as GitOps is concerned, \`replicas: 4\` was still the correct desired state the whole time. The mitigation was real but temporary, and nothing made it durable.

**The correct process:** either (a) commit the emergency change to Git immediately as part of the incident response — \`replicas: 10\` in the manifest, pushed and merged — so the very next reconciliation reinforces the fix instead of reverting it, or (b) if an in-progress incident specifically requires the cluster to be left alone for a window, deliberately pause reconciliation for that Application (\`syncPolicy: none\`, or Argo CD's sync-window/freeze functionality) and explicitly re-enable it once Git has been updated to match. What's never safe is making a manual change and assuming it will simply persist — in a GitOps-managed cluster, Git is what persists, not whatever's currently live.`,

  commands: gitopsCommands,

  lab: {
    objective:
      "Point Argo CD at a sample Git repository, observe automatic reconciliation after a Git commit, then make a manual change directly against the cluster and observe the controller detect and revert the drift.",
    architecture:
      "Local/dev Kubernetes cluster (kind/minikube) → Argo CD installed in-cluster → sample GitOps config repo (a single Deployment manifest) → Argo CD Application watching that repo path → observe both a Git-driven sync and a manually-introduced drift correction.",
    prerequisites: [
      "A local Kubernetes cluster (kind or minikube) with Argo CD installed (`kubectl create namespace argocd && kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml`)",
      "The `argocd` CLI installed and logged in against the local Argo CD instance",
      "A Git repository (can be a personal GitHub repo) containing a single simple Deployment manifest, e.g. an nginx Deployment with `replicas: 2`",
    ],
    steps: [
      "Create the Argo CD Application pointing at your repo: `argocd app create demo --repo <your-repo-url> --path . --dest-server https://kubernetes.default.svc --dest-namespace default --sync-policy automated --self-heal`.",
      "Run `argocd app sync demo` once to perform the initial sync, then confirm with `argocd app get demo` that Sync Status is `Synced` and Health Status is `Healthy`.",
      "Edit the manifest in your Git repo, changing `replicas: 2` to `replicas: 4`, commit, and push.",
      "Watch `argocd app get demo` (or `--watch` via `argocd app get demo -w` if supported by your version) and confirm that within the polling interval (or immediately if you trigger `argocd app sync demo` manually), the live Deployment scales to 4 replicas, matching Git.",
      "Now introduce manual drift: run `kubectl scale deployment demo --replicas=1 -n default` directly against the cluster, bypassing Git entirely.",
      "Run `argocd app get demo` immediately — it should briefly show `OutOfSync`, and within one reconciliation cycle, automatically scale the Deployment back to 4 replicas (matching Git) because `--self-heal` was enabled at creation.",
    ],
    expectedOutput:
      "After the manual `kubectl scale` to 1 replica, Argo CD detects the live replica count no longer matches the Git-declared value of 4, marks the Application `OutOfSync`, and — because self-heal is enabled — automatically reverts the live state back to 4 replicas without any human intervention, confirming the drift-correction loop end-to-end.",
    challenge:
      "Repeat the experiment with a fresh Application created *without* `--self-heal` (`syncPolicy: automated` but self-heal off). Introduce the same manual `kubectl scale` drift and observe that the Application shows `OutOfSync` but does *not* automatically revert the replica count — confirming that automated sync alone only reacts to new Git commits, while self-heal is what specifically corrects manually-introduced drift.",
    solution:
      "Without self-heal, Argo CD's automated sync policy still triggers on new Git revisions (because that's a change to desired state it needs to reconcile toward), but it treats live-state-only drift more conservatively and won't proactively act on it. Self-heal closes that gap by treating *any* detected diff — whether from a new commit or from live drift — as something to correct on the very next reconciliation, which is exactly why enabling it is what makes manual `kubectl` changes get silently reverted.",
    interviewTakeaway:
      "Being able to explain the precise difference between `automated` sync and `automated` + `selfHeal` is a strong signal in interviews: automated sync reconciles toward *new Git state*; self-heal additionally reconciles *away from* any live drift, which is the actual mechanism that makes manual `kubectl` fixes disappear if they aren't also committed to Git.",
  },

  troubleshootingScenarios: [
    {
      id: "app-stuck-outofsync",
      title: "Argo CD Application stuck in 'OutOfSync' and won't reconcile",
      symptoms: [
        "`argocd app get <app>` repeatedly shows `OutOfSync` even after triggering `argocd app sync`",
        "No obvious error is shown in the UI or CLI output — the sync operation appears to complete but the status doesn't change",
        "The same manifests, applied manually with `kubectl apply`, work fine",
      ],
      possibleCauses: [
        "A resource has a field that's being mutated by an in-cluster admission webhook or mutating controller after Argo CD applies it (e.g. a defaulted field, an injected sidecar, or a mutating webhook adding annotations), so Argo CD's next diff sees a permanent, unresolvable difference",
        "The Application's sync policy is `manual` and no one has actually triggered a sync recently — 'OutOfSync' by itself is not an error, just a pending state",
        "A `syncPolicy.syncOptions` setting like `Validate=false` is masking a schema validation failure that's silently preventing the apply from taking full effect",
        "The rendered manifest itself has a typo or invalid field that the Kubernetes API silently ignores or defaults differently than Argo CD's diff expects",
      ],
      commands: [
        "argocd app get <app> --hard-refresh",
        "argocd app diff <app>",
        "argocd app manifests <app>",
        "kubectl get <resource> -o yaml",
      ],
      rootCause: "`argocd app diff` shows exactly which fields Argo CD thinks differ between Git and live state — most often revealing a field being injected/mutated by something else in the cluster after Argo CD applies it.",
      fix: "If a mutating webhook or controller legitimately owns that field, configure Argo CD to ignore differences on it via the Application's `spec.ignoreDifferences` for that specific resource/field path, rather than fighting an endless diff loop.",
      prevention: "When onboarding a new resource type to GitOps management, check upfront whether any admission webhook or controller (like a service mesh sidecar injector) will mutate it post-apply, and pre-configure `ignoreDifferences` for those known fields.",
    },
    {
      id: "manual-fix-keeps-reverting",
      title: "A manual emergency fix keeps getting reverted by the controller",
      symptoms: [
        "An engineer makes a manual `kubectl` change during an incident and it appears to work, but reverts back to the old (wrong) value within minutes",
        "This happens repeatedly no matter how many times the manual change is reapplied",
        "The team is confused why the cluster 'keeps undoing' their fix",
      ],
      possibleCauses: [
        "The Application has `selfHeal: true`, so any manual drift from Git is detected and reverted on the very next reconciliation loop — by design, not malfunction",
        "The fix was never actually committed to Git, so as far as the controller is concerned, the old value is still the correct desired state",
        "The team assumed a one-time `kubectl apply` would 'stick' the same way it would in a non-GitOps cluster",
      ],
      commands: [
        "argocd app get <app>",
        "argocd app history <app>",
        "argocd app set <app> --sync-policy none",
      ],
      rootCause: "The manual change was a live-state-only edit; Git still declares the old value, and self-heal's entire purpose is to make live state match Git, so it reverted the manual change exactly as configured.",
      fix: "Commit the actual fix to Git and let the controller reconcile toward the corrected desired state, so the fix is now what self-heal enforces instead of what it fights. If the incident requires the cluster to be left alone temporarily, explicitly disable sync (`--sync-policy none` or a sync window/freeze) first, and re-enable it only once Git matches the intended state.",
      prevention: "Establish and document an explicit 'emergency change during GitOps incident' runbook: commit to Git first when possible, or deliberately pause sync with a clear plan to re-enable it, rather than assuming a manual kubectl change will persist.",
    },
    {
      id: "synced-but-not-healthy",
      title: "Sync succeeds but the Application's health check never turns Healthy",
      symptoms: [
        "`argocd app get <app>` shows `Sync Status: Synced` but `Health Status: Degraded` or stuck on `Progressing` indefinitely",
        "The manifests were applied without error, but Pods aren't reaching a running/ready state",
        "The team assumes 'Synced' means the deployment succeeded and is confused why the app isn't actually up",
      ],
      possibleCauses: [
        "The Pods are crash-looping or failing readiness probes for a reason unrelated to Argo CD — a bad image, missing ConfigMap/Secret, or an application-level startup failure",
        "A custom resource (CRD-based) has no health check logic defined for Argo CD, so it's stuck reporting 'Progressing' forever regardless of its actual state",
        "A rolling update's new ReplicaSet never becomes ready because of a resource quota or node capacity constraint, so the rollout never completes",
      ],
      commands: [
        "argocd app get <app>",
        "kubectl get pods -n <namespace>",
        "kubectl describe pod <pod> -n <namespace>",
        "kubectl logs <pod> -n <namespace>",
      ],
      rootCause: "Sync status and health status are answering different questions — sync confirms the manifests were applied as declared, health confirms the resulting workload is actually functioning. A crash-looping Pod from a bad image is a health problem, not a sync problem, and Argo CD applied exactly what Git said to.",
      fix: "Treat this as a normal Kubernetes troubleshooting problem once you've confirmed sync succeeded — check Pod events and logs to find the real failure (bad image tag, missing secret, failing liveness probe) and fix that root cause; Argo CD will reflect the Application as Healthy automatically once the underlying resources genuinely recover.",
      prevention: "Define custom health checks in Argo CD for any CRD-based resources so 'Progressing forever' doesn't mask real failures, and always check both Sync and Health status together rather than treating 'Synced' alone as confirmation of a successful deploy.",
    },
  ],

  commonMistakes: [
    "Giving the CI pipeline cluster credentials anyway 'just in case' alongside a GitOps controller, defeating the entire security benefit of the pull-based model by reintroducing an external system with cluster write access.",
    "Making manual cluster changes during an incident with no plan to reconcile them back into Git afterward, so the very next automatic sync (especially with self-heal enabled) silently reverts the fix.",
    "Storing secrets in plaintext directly in the Git repository the GitOps controller reads from — Git history is effectively permanent, and anyone with repo read access gets the secret too.",
    "Using one giant monorepo with no clear structure or naming convention, so it's unclear which path corresponds to which environment or Application, and 'what's deployed where' becomes a spelunking exercise.",
    "Treating 'Synced' as proof a deployment succeeded without also checking Health Status, missing crash-looping Pods or failed rollouts that sync status alone doesn't surface.",
    "Enabling automated sync with self-heal on every Application uniformly, without considering that some environments (production, especially) may want a deliberate manual gate before changes land.",
  ],

  bestPractices: [
    "Grant the GitOps controller only read access to the Git repository it reconciles from, and never grant the CI pipeline write access to the cluster — keep the pull direction strictly one-way.",
    "Use a sealed-secrets or external-secrets pattern (encrypted-at-rest references, or pulling from a dedicated secrets manager at apply time) instead of ever committing plaintext credentials to the GitOps repo.",
    "Structure the repository with a clear, consistent convention (e.g. `clusters/<env>/<app>` or separate repos per environment) so it's immediately obvious what's deployed where just by browsing the repo.",
    "Enable `selfHeal` deliberately per environment based on risk tolerance — often fine for dev/staging, and a considered decision (with sync windows/freezes available for incidents) for production.",
    "Always commit emergency `kubectl` fixes back to Git as soon as the immediate incident is stable, treating the manual change as temporary by definition, not as the final state.",
    "Define custom health checks for any custom resources (CRDs) managed via GitOps so the controller can accurately report Healthy/Degraded instead of leaving them permanently 'Progressing'.",
  ],

  relatedConcepts: [
    { label: "Kubernetes Fundamentals", href: "/kubernetes/fundamentals" },
    { label: "Git Fundamentals", href: "/git/fundamentals" },
    { label: "CI/CD Fundamentals", href: "/cicd/fundamentals" },
  ],

  interviewQuestions: [
    {
      id: "q-beginner",
      level: "beginner",
      question: "What is GitOps, in one or two sentences?",
      answer:
        "GitOps is an operating model where a Git repository is the single source of truth for what should be running in a cluster, and a controller (Argo CD or Flux) continuously reconciles the live cluster state to match what's declared in Git — rather than a pipeline manually pushing changes into the cluster.",
    },
    {
      id: "q-intermediate",
      level: "intermediate",
      question: "What's the difference between GitOps (pull-based) and traditional CI/CD (push-based) deployment?",
      answer:
        "In push-based CI/CD, an external pipeline holds cluster credentials and pushes changes into the cluster (via kubectl apply/helm upgrade) as a one-time action triggered by a build. In GitOps, an in-cluster controller holds the cluster credentials itself and pulls from Git on its own schedule (polling or webhook), continuously reconciling live state toward Git. The direction of control and where the credentials live are the fundamental difference — not just tooling choice.",
    },
    {
      id: "q-advanced",
      level: "advanced",
      question: "Walk through exactly how Argo CD's reconciliation loop detects and corrects configuration drift.",
      answer:
        "Argo CD polls or is webhook-notified of the Git repository, renders the manifests (YAML, Kustomize, or Helm) to get the fully resolved desired state, then queries the Kubernetes API for the live state of every resource the Application owns and diffs the two. If that diff is non-empty, the Application is marked OutOfSync regardless of whether the difference came from a new Git commit or a manual kubectl change — the mechanism can't distinguish the two. If the sync policy is automated (and selfHeal is enabled), Argo CD applies the diff to bring live state back in line with Git; this loop then repeats indefinitely, which is exactly what continuously re-detects and re-corrects any future drift.",
    },
    {
      id: "q-scenario",
      level: "scenario",
      question: "An engineer manually ran `kubectl scale` during an incident, and a few hours later Argo CD reverted it back to a stale replica count. Why did this happen, and what should have been done instead?",
      answer:
        "It happened because the manual scale was never committed to Git — Git still declared the old replica count, so when Argo CD's next reconciliation ran (with self-heal enabled), it correctly treated the live state as drift from the declared source of truth and reverted it, exactly as designed. The correct process is to commit the emergency fix to Git as part of incident response so the next reconciliation reinforces it instead of fighting it, or to explicitly pause sync (sync freeze/manual policy) for the duration of the incident if the cluster genuinely needs to be left alone, then re-enable it once Git is updated to match.",
    },
    {
      id: "q-senior",
      level: "senior",
      question: "Why is the pull-based GitOps model considered more secure and more resilient than push-based CI/CD, at an architectural level?",
      answer:
        "More secure: cluster credentials never have to leave the cluster or be handed to an external system — the CI pipeline only ever needs write access to the Git repo, not the cluster, which shrinks the blast radius of a CI compromise to 'someone can propose a bad change,' not 'someone has direct cluster access.' More resilient: because the controller reconciles continuously and idempotently rather than executing a one-time imperative push, a temporary network partition, a failed pipeline run, or any interruption simply means reconciliation resumes once connectivity returns — no in-flight deployment state is left ambiguous. And because Git is the actual mechanism enforcing state (not just documentation of intent), 'what should be running' is always answerable by reading Git, whereas a push-based pipeline's execution history doesn't give you that same durable, declarative source of truth.",
    },
  ],

  quickRecall: `GitOps reconciliation loop:

Developer → PR → Git (merged commit = desired state)
      ↓ (poll interval or webhook)
Argo CD / Flux — renders manifests (YAML / Kustomize / Helm)
      ↓
Diff rendered manifests vs live cluster state (via K8s API)
      ↓
   Synced?  ──yes──> nothing to do, loop again later
      │no
      ↓
Sync policy automated? ──no──> report OutOfSync, wait for manual sync
      │yes
      ↓
Apply the diff (prune if configured) → re-check Health Status
      ↓
Repeat forever → this same loop IS drift detection + correction

Push-based CI/CD: pipeline OUTSIDE cluster holds cluster creds, pushes in.
GitOps: controller INSIDE cluster holds creds, pulls from Git.
Sync Status = does live match Git? Health Status = is it actually working?
selfHeal: true → reverts manual kubectl drift, not just new commits.
Manual incident fix → ALWAYS also commit to Git, or it gets reverted.`,

  selfCheck: [
    {
      id: "sc-1",
      question: "What is the fundamental architectural difference between GitOps and traditional push-based CI/CD?",
      options: [
        { text: "GitOps uses YAML manifests while traditional CI/CD uses shell scripts", correct: false, explanation: "Incorrect — both approaches can use YAML manifests; the manifest format isn't what distinguishes them." },
        { text: "In GitOps, a controller inside the cluster pulls from Git and reconciles; in push-based CI/CD, an external pipeline pushes changes in using cluster credentials it holds", correct: true, explanation: "Correct — the direction of control and where cluster credentials live is the defining architectural difference." },
        { text: "GitOps only works with Kubernetes while push-based CI/CD only works with virtual machines", correct: false, explanation: "Incorrect — GitOps is strongly associated with Kubernetes in practice, but the distinction is about push vs pull control flow, not the target platform type." },
      ],
    },
    {
      id: "sc-2",
      question: "An Argo CD Application shows 'Synced' but 'Degraded'. What does this most likely mean?",
      options: [
        { text: "Argo CD failed to apply the manifests from Git at all", correct: false, explanation: "Incorrect — 'Synced' specifically means the manifests were successfully applied and match what's declared in Git; a failed apply would show as OutOfSync or an error, not Synced." },
        { text: "The manifests were applied successfully, but the resulting workload (e.g. Pods) isn't actually healthy — for reasons like a bad image or failing readiness probe", correct: true, explanation: "Correct — Sync Status confirms live state matches Git; Health Status is a separate, resource-specific check on whether what's running is actually functioning correctly." },
        { text: "Git and the live cluster are out of sync and Argo CD is refusing to reconcile", correct: false, explanation: "Incorrect — that description matches 'OutOfSync', not 'Synced'; here the sync succeeded, but health is a separate concern." },
      ],
    },
  ],

  flashcards: [
    { id: "fc-1", front: "What's the core architectural difference between GitOps and push-based CI/CD?", back: "In GitOps, a controller inside the cluster (Argo CD/Flux) pulls from Git and reconciles continuously, holding the cluster credentials itself. In push-based CI/CD, an external pipeline holds cluster credentials and pushes changes in from outside." },
    { id: "fc-2", front: "Why is pull-based GitOps considered more secure than push-based deployment?", back: "Cluster credentials never have to leave the cluster or be exposed to an external CI system — the CI pipeline only ever needs write access to the Git repo, not the cluster itself, shrinking the blast radius of a CI compromise." },
    { id: "fc-3", front: "What's the difference between an Argo CD Application's Sync Status and its Health Status?", back: "Sync Status answers 'does live cluster state match what's declared in Git?' Health Status answers 'is the resulting workload actually functioning?' An Application can be Synced but Degraded (correct manifests applied, but Pods crash-looping) or OutOfSync but Healthy." },
    { id: "fc-4", front: "Why does a manual kubectl fix made during an incident sometimes get silently reverted?", back: "If the Application has selfHeal enabled, the GitOps controller treats any live-state drift from Git — including manual kubectl changes — the same way it treats stale state, and reconciles it back to whatever Git declares on the next loop. The fix must be committed to Git to persist." },
  ],
};
