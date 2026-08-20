import type { CommandEntry } from "../schema";

export const gitopsCommands: CommandEntry[] = [
  {
    id: "argocd-login",
    command: "argocd login",
    syntax: "argocd login <server> [--username <user>] [--password <pass>] [--sso] [--insecure]",
    description:
      "Authenticates the Argo CD CLI against an Argo CD API server and stores a session token locally, so subsequent `argocd` commands don't need credentials passed every time.",
    example: "$ argocd login argocd.internal.company.com --sso\nOpening browser for authentication...\n'admin' logged in successfully",
    devOpsUseCase: "Authenticating from a laptop or CI runner before scripting Application inspection or sync commands against a cluster's Argo CD instance.",
    productionUseCase: "CI pipelines that need to trigger or poll a sync (rather than relying purely on webhook-driven auto-sync) log in with a scoped service-account token, not a human's SSO session.",
    commonMistake: "Using `--insecure` against a production Argo CD server out of convenience and never revisiting it, silently disabling TLS certificate verification for every future CLI call.",
    interviewQuestion: "How should a CI pipeline authenticate to Argo CD without holding direct Kubernetes cluster credentials?",
  },
  {
    id: "argocd-app-get",
    command: "argocd app get",
    syntax: "argocd app get <app-name> [--refresh] [--hard-refresh] [-o wide|json|yaml]",
    description:
      "Shows an Application's current sync status (Synced/OutOfSync), health status (Healthy/Degraded/Progressing), the target Git revision, and a resource-by-resource breakdown of what's deployed.",
    example: "$ argocd app get payments-api\nHealth Status: Healthy\nSync Status:   Synced to HEAD (a3f8c21)\nRepo:          https://github.com/org/gitops-config\nPath:          apps/payments-api/overlays/prod",
    devOpsUseCase: "The first command to run when investigating 'is what's in Git actually what's running?' for a given Application.",
    productionUseCase: "On-call engineers run this during an incident to instantly confirm whether the live cluster state matches the last known-good Git commit, before assuming an app-level bug.",
    commonMistake: "Trusting a stale cached status instead of passing `--hard-refresh`, which forces Argo CD to re-diff live cluster state against Git rather than showing its last-computed comparison.",
    interviewQuestion: "What's the difference between an Application's 'Sync Status' and its 'Health Status', and why can one be Synced while the other is Degraded?",
  },
  {
    id: "argocd-app-sync",
    command: "argocd app sync",
    syntax: "argocd app sync <app-name> [--prune] [--force] [--dry-run] [--resource <kind>:<name>]",
    description:
      "Triggers reconciliation for an Application right now: renders the manifests from Git and applies the diff against the live cluster, instead of waiting for the controller's next automatic poll.",
    example: "$ argocd app sync payments-api --prune\nApplication 'payments-api' synced successfully\nresource Deployment/payments-api  Synced",
    devOpsUseCase: "Manually forcing an immediate reconciliation right after merging a config change, instead of waiting out the default polling interval.",
    productionUseCase: "Applications configured with `syncPolicy: manual` require an explicit `argocd app sync` (often gated behind a change-approval step) before a merged Git change actually reaches the cluster.",
    commonMistake: "Running `sync` without `--prune` and assuming resources removed from Git were also removed from the cluster — without `--prune`, Argo CD applies additions/changes but leaves orphaned resources running.",
    interviewQuestion: "If an Application shows 'OutOfSync' but has `syncPolicy: automated`, why would you ever still need to run `argocd app sync` manually?",
  },
  {
    id: "argocd-app-history",
    command: "argocd app history",
    syntax: "argocd app history <app-name>",
    description:
      "Lists the ordered history of sync operations for an Application, each entry showing the Git revision that was synced and when, effectively acting as a deployment audit log.",
    example: "$ argocd app history payments-api\nID  DATE                           REVISION\n5   2026-08-15 09:12:03 +0000 UTC  a3f8c21\n4   2026-08-14 16:40:11 +0000 UTC  9d21fbe",
    devOpsUseCase: "Answering 'what was actually running before this incident started' by finding the Git revision deployed at a given timestamp.",
    productionUseCase: "During a post-incident review, correlating `argocd app history` timestamps against alert-firing times to confirm (or rule out) a specific deploy as the trigger.",
    commonMistake: "Confusing sync history with Git commit history — a single Git commit can trigger zero, one, or (after a manual re-sync) multiple sync history entries, so the two lists aren't 1:1.",
    interviewQuestion: "How would you use `argocd app history` together with Git log to pinpoint which deployed change caused a regression?",
  },
  {
    id: "argocd-app-rollback",
    command: "argocd app rollback",
    syntax: "argocd app rollback <app-name> <history-id>",
    description:
      "Re-applies a previous entry from an Application's sync history, redeploying the manifests exactly as they were rendered at that earlier Git revision.",
    example: "$ argocd app rollback payments-api 4\nApplication 'payments-api' rolled back to revision 9d21fbe",
    devOpsUseCase: "Fast-reverting a bad deploy to the last known-good state without needing to `git revert` and wait for a new sync first.",
    productionUseCase: "Used as an immediate incident-mitigation step, followed up afterward by also reverting the offending commit in Git — otherwise the very next automatic sync will redeploy the bad revision again.",
    commonMistake: "Rolling back via the CLI and considering the incident closed, without also fixing Git — the next reconciliation (automatic or triggered by an unrelated change) silently reintroduces the bad version because Git still points at it.",
    interviewQuestion: "Why is an `argocd app rollback` alone not a durable fix in a GitOps model, and what else must happen afterward?",
  },
  {
    id: "argocd-app-set",
    command: "argocd app set",
    syntax: "argocd app set <app-name> --sync-policy <automated|none> [--auto-prune] [--self-heal] [--revision <ref>]",
    description:
      "Updates an existing Application's configuration, most commonly its sync policy — switching between automated sync (with optional auto-pruning and self-healing) and manual sync.",
    example: "$ argocd app set payments-api --sync-policy automated --self-heal --auto-prune\napplication 'payments-api' updated successfully",
    devOpsUseCase: "Temporarily disabling automated sync (`--sync-policy none`) on an Application during an active incident so a deliberate manual mitigation isn't immediately reverted by the controller.",
    productionUseCase: "Enabling `--self-heal` on stable, low-risk Applications so any manual drift introduced via `kubectl` gets automatically corrected back to Git within the next reconciliation loop.",
    commonMistake: "Changing sync policy via `argocd app set` directly against the live Argo CD Application object instead of updating the Application's own manifest in Git — the next time that manifest is reapplied (e.g. via app-of-apps), the CLI change is silently overwritten.",
    interviewQuestion: "What does enabling 'self-heal' on an Argo CD Application actually change about how drift is handled, versus just having automated sync on?",
  },
  {
    id: "argocd-repo-add",
    command: "argocd repo add",
    syntax: "argocd repo add <repo-url> [--username <user>] [--password <pass>] [--ssh-private-key-path <path>]",
    description:
      "Registers a Git (or Helm chart) repository with Argo CD, including any credentials it needs, so Applications can reference that repo as a source without re-specifying auth per-Application.",
    example: "$ argocd repo add https://github.com/org/gitops-config --ssh-private-key-path ~/.ssh/argocd_deploy_key\nrepository 'https://github.com/org/gitops-config' added",
    devOpsUseCase: "One-time setup step when onboarding a new team's config repository to a shared Argo CD instance.",
    productionUseCase: "Using a read-only deploy key or a repo-scoped token when adding a private repo, so Argo CD's credential can never push to Git — only read from it, matching the pull-based security model.",
    commonMistake: "Registering a repo with a broad personal access token that also has write/push access, when Argo CD only ever needs read access to render and diff manifests.",
    interviewQuestion: "What level of Git repository access does Argo CD actually need, and why is granting it write access a red flag in review?",
  },
  {
    id: "flux-bootstrap",
    command: "flux bootstrap",
    syntax: "flux bootstrap <github|gitlab|git> --owner=<org> --repository=<repo> --path=<path> [--branch=<branch>]",
    description:
      "Installs the Flux controllers into a cluster and commits Flux's own manifests into a Git repository, wiring that repo's path as the source Flux will continuously reconcile itself and the cluster from.",
    example: "$ flux bootstrap github --owner=org --repository=gitops-fleet --path=clusters/prod\n► generating manifests\n✔ Kustomization apps applied successfully",
    devOpsUseCase: "First-time setup of GitOps for a new cluster, establishing the Git repo and path as that cluster's single source of truth from day one.",
    productionUseCase: "Bootstrapping a fleet of clusters (dev, staging, prod) each pointed at their own `clusters/<env>` path within one shared monorepo, or at separate per-environment repos.",
    commonMistake: "Re-running `flux bootstrap` casually against an already-bootstrapped cluster without understanding it will reconcile/overwrite the existing Flux system manifests in Git, potentially clobbering manual tweaks made outside the expected flow.",
    interviewQuestion: "What does `flux bootstrap` actually set up, and why does it commit manifests into Git rather than just installing controllers directly into the cluster?",
  },
  {
    id: "flux-get-kustomizations",
    command: "flux get kustomizations",
    syntax: "flux get kustomizations [--all-namespaces] [--watch]",
    description:
      "Lists Flux Kustomization objects and their current status: whether they're ready, the last applied Git revision, and how long since the last successful reconciliation.",
    example: "$ flux get kustomizations --all-namespaces\nNAME        READY  MESSAGE                        REVISION\napps        True   Applied revision: main/a3f8c21  main@sha1:a3f8c21",
    devOpsUseCase: "Quickly checking, across an entire cluster, which Kustomizations are currently reconciled successfully and which are failing or stalled.",
    productionUseCase: "Used in a cluster health dashboard or a pre-deploy check script to confirm every expected Kustomization reports `READY=True` before considering a rollout complete.",
    commonMistake: "Reading `REVISION` as 'what's in the live cluster right now' when a Kustomization can show a revision but not actually be Ready — meaning the last apply attempt failed and live state hasn't caught up to that revision yet.",
    interviewQuestion: "How is a Flux Kustomization conceptually similar to an Argo CD Application, and what does its READY status actually confirm?",
  },
  {
    id: "flux-reconcile-kustomization",
    command: "flux reconcile kustomization",
    syntax: "flux reconcile kustomization <name> [--with-source] [-n <namespace>]",
    description:
      "Forces an immediate reconciliation of a Kustomization (and, with `--with-source`, first force-fetches its Git source too), instead of waiting for the next scheduled reconciliation interval.",
    example: "$ flux reconcile kustomization apps --with-source\n► annotating GitRepository flux-system in flux-system namespace\n✔ Kustomization reconciliation completed",
    devOpsUseCase: "Immediately pulling in a just-merged Git change during testing, rather than waiting out Flux's default (often multi-minute) polling interval.",
    productionUseCase: "Triggered from a CI pipeline step right after a merge to `main`, so a deploy is observably fast even though the underlying model is still pull-based reconciliation, not a push.",
    commonMistake: "Forgetting `--with-source` and reconciling the Kustomization against a still-stale cached copy of the Git repository, so the 'reconcile' appears to do nothing because Flux hasn't actually re-fetched Git yet.",
    interviewQuestion: "Why might `flux reconcile kustomization` appear to have no effect immediately after a Git push, and what flag fixes that?",
  },
];
