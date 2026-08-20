import type { Chapter } from "../schema";

export const cicdFundamentals: Chapter = {
  id: "cicd-fundamentals",
  slug: "fundamentals",
  categoryId: "cicd",
  title: "CI/CD Fundamentals",
  description:
    "The precise difference between Continuous Integration, Continuous Delivery, and Continuous Deployment, the stages of a real pipeline (build, test, package, artifact, release, deploy, rollback), and how a commit turns into a running production deployment.",
  summary:
    "CI/CD is the automation that turns a code change into a verified, deployable, and (optionally) deployed result without a human manually repeating the same build/test/ship steps every time. Continuous Integration automatically builds and tests every commit; Continuous Delivery goes further and automatically prepares every passing change into a releasable artifact, but a human still decides when it goes to production; Continuous Deployment removes that human gate entirely — anything that passes the pipeline ships to production automatically. Almost every real pipeline is a sequence of gates (build → test → package → artifact → release → deploy → rollback) that exist specifically to catch a bad change as early and cheaply as possible, before it reaches a customer.",

  whyItExists: `Before CI/CD became standard practice, teams shipped software in a way that created three chronic, expensive problems:

- **"Big bang" releases and integration hell** — developers worked in long-lived branches for weeks, then tried to merge everything together right before a release. Merging weeks of parallel, divergent work at once produced massive, painful conflicts and bugs that were nearly impossible to trace back to a single change, because dozens of changes landed at once.
- **Manual, multi-hour deployment runbooks** — deploying to production meant a person (often at 2am) following a long checklist by hand: copy files, run scripts in a specific order, restart services, hope nothing was missed. Runbooks like this are inherently error-prone — a skipped step or a step run out of order caused outages that had nothing to do with the code itself.
- **No fast feedback loop** — because integration and testing happened rarely (often only right before a release), a bug introduced by a commit might not be discovered for days or weeks, by which point nobody remembers exactly what changed, making it far more expensive to diagnose and fix than if it had been caught within minutes of being written.

CI/CD exists to replace all three with automation: every commit is integrated and tested immediately (catching integration and logic problems within minutes, not weeks), the exact steps needed to build and ship the app are codified once as a pipeline instead of a human-run checklist (eliminating manual, inconsistent runbooks), and — depending on how far the automation goes — releases become either much easier for a human to trigger confidently (Continuous Delivery) or fully automatic (Continuous Deployment).`,

  simpleExplanation: `**Simple:** CI/CD is an assembly line for software. Instead of a person carrying a change by hand through building it, testing it, and shipping it — repeating slightly different manual steps every single time — the change moves automatically down a line of stations, each one checking or preparing it a little further, until it's either ready to ship or ships itself.

**Engineer:** **Continuous Integration (CI)** means every commit (or every pull request) is automatically built and tested by a CI system, giving fast feedback on whether the change is safe to merge — this is about *integrating* code changes frequently and verifying them immediately, and stops at "the change is known-good." **Continuous Delivery** extends this: every change that passes CI is automatically carried all the way through packaging into a releasable, versioned artifact — the team could deploy it to production at any time with one click — but a human still explicitly decides *when* that happens (approval gate before production). **Continuous Deployment** removes that human gate entirely: every change that passes every stage of the pipeline (including automated tests and any required scans) is deployed straight to production automatically, with no manual approval step at all. The three terms describe an increasing amount of automation — CI is about integration and verification; Continuous Delivery is about the artifact always being release-ready; Continuous Deployment is about actually eliminating the human release button.`,

  underTheHood: `Here's what actually happens, mechanically, when a developer pushes a commit and a pipeline runs:

1. **Webhook fires.** The git hosting platform (GitHub, GitLab, Azure Repos, Bitbucket) detects the push/PR event and sends an HTTP webhook to the configured CI system, including the exact commit SHA, branch, and event type.
2. **The CI system checks out the exact commit.** The pipeline engine doesn't build "the branch as it currently is" — it checks out the precise commit SHA the webhook referenced, so what gets built and tested is byte-for-byte what was pushed, not something that may have changed since (a subtle but important correctness detail).
3. **An isolated build agent/container spins up.** Rather than reusing a long-lived, possibly-contaminated machine, most modern CI systems start a fresh, ephemeral build agent or container for the run — guaranteeing the build starts from a known, clean state with only the declared dependencies available, so "worked on my machine" can't quietly slip into "works because of leftover state on the CI box."
4. **The defined steps run in order, failing fast.** The pipeline definition (a YAML file, typically) lists an ordered sequence of steps — install dependencies, compile/build, run unit tests, run integration tests, run a security scan, build a container image, and so on. The engine runs them strictly in order and stops at the first failure rather than continuing — there's no value in running expensive integration tests against code that didn't even compile, or in packaging an image whose unit tests just failed.
5. **Artifacts are published to a registry with immutable versioning.** Once every required step passes, the pipeline publishes the build's output — a compiled binary, a package, or (for containerized apps) a Docker image — to an artifact repository or container registry, tagged with an immutable identifier (commonly the git SHA, or a build number) so that exact artifact can be referenced, promoted, and rolled back to later without ambiguity.
6. **A deployment stage is triggered or awaited.** Depending on how far the pipeline goes, it either stops here (Continuous Delivery — the artifact is ready, waiting on a human to approve the deploy) or automatically continues into deploying that exact artifact to an environment (Continuous Deployment — no human gate).

The throughline: every step exists to catch a problem as close to the moment it was introduced as possible, and to make the eventual deployment a replay of an already-verified, already-built artifact rather than a fresh, risky rebuild.`,

  architecture: {
    type: "flow",
    direction: "vertical",
    caption: "A typical containerized-application CI/CD pipeline, commit to production",
    nodes: [
      {
        id: "developer",
        label: "Developer",
        description: "Writes code locally and commits a change. What commonly breaks here: committing without running tests/linters locally first, so trivially-avoidable failures only surface minutes later in CI.",
      },
      {
        id: "git-push",
        label: "Git Push",
        description: "The commit is pushed to the shared remote repository (often via a pull request). What commonly breaks here: pushing directly to a protected branch, or a PR that bypasses required status checks.",
      },
      {
        id: "ci-trigger",
        label: "CI Trigger",
        description: "A webhook from the git host fires and the CI system picks up the exact commit SHA to build. What commonly breaks here: the pipeline trigger is misconfigured (wrong branch filter, wrong event type) so a real change silently doesn't kick off a run at all.",
      },
      {
        id: "build",
        label: "Build",
        description: "Dependencies are installed and the application is compiled/transpiled/packaged into a runnable form. What commonly breaks here: a dependency version drift between what a developer had locally and what the clean CI agent resolves, causing a build that worked locally to fail in CI.",
      },
      {
        id: "unit-tests",
        label: "Unit Tests",
        description: "Fast, isolated tests run against individual functions/modules to catch logic errors immediately. What commonly breaks here: flaky tests (timing-dependent or order-dependent) that fail intermittently regardless of whether the code is actually correct.",
      },
      {
        id: "security-scan",
        label: "Security Scan",
        description: "Static analysis, dependency vulnerability scanning, and/or secret scanning run against the code and its dependencies. What commonly breaks here: a known-CVE dependency or an accidentally committed credential fails the build — which is the scan doing its job, but is often misread as a 'broken pipeline.'",
      },
      {
        id: "docker-build",
        label: "Docker Build",
        description: "The application is packaged into a container image using the project's Dockerfile. What commonly breaks here: the image builds successfully but is much larger or slower than expected because of a missing multi-stage build or poor layer ordering.",
      },
      {
        id: "push-acr",
        label: "Push to ACR",
        description: "The built image is tagged with an immutable identifier (e.g. the git SHA) and pushed to a container registry such as Azure Container Registry. What commonly breaks here: pushing with a mutable tag like `latest`, which makes it impossible to know later exactly which image bytes are running in production.",
      },
      {
        id: "deploy",
        label: "Deploy",
        description: "The exact pushed image is deployed to the target environment (e.g. a Kubernetes cluster). What commonly breaks here: deploying without a rollout strategy, so a bad image immediately replaces every healthy running instance at once instead of rolling out gradually.",
      },
      {
        id: "smoke-test",
        label: "Smoke Test",
        description: "A small set of fast checks confirm the newly deployed version is actually up and answering basic requests correctly. What commonly breaks here: no smoke test exists at all, so a deployment that technically 'succeeded' (pods are running) but is actually broken (wrong config, failing health checks under real traffic) goes unnoticed until a user reports it.",
      },
      {
        id: "monitoring",
        label: "Monitoring",
        description: "Metrics, logs, and alerts continuously watch the new version's real behavior in production (error rates, latency, resource usage). What commonly breaks here: alert thresholds tuned for the old version's baseline don't get revisited, so a real regression doesn't trigger an alert until it's already user-visible.",
      },
      {
        id: "production",
        label: "Production",
        description: "The change is now live and serving real traffic. What commonly breaks here: no fast, tested rollback path exists, so when something is discovered wrong here, the fix takes far longer than the original deploy did.",
      },
    ],
  },

  howItWorks: `**Rollback strategies.** When a deployment turns out to be bad, there are two very different situations:

- **Redeploying a previous known-good artifact/image tag** — if nothing about the data model changed, rollback is simple and fast: point the deployment at the previous immutable image tag (e.g. the prior git SHA) and let the orchestrator roll it back out, the same way it rolled the new version in. Because artifacts are immutable and versioned, that previous image still exists byte-for-byte exactly as it was tested.
- **Database-aware rollback is much harder** — if the bad release included a database migration (a new column, a changed constraint, a data backfill), simply redeploying the old application code is not enough or can even be actively unsafe: the old code may not understand the new schema, or the migration may have already transformed data in a way that isn't cleanly reversible. This is why safe pipelines favor backward-compatible, additive migrations (expand/contract pattern) and treat "can we roll back the code without a matching, tested migration rollback plan" as a release-readiness question, not an afterthought discovered mid-incident.

**Artifact immutability.** A core CI/CD principle is: build the artifact (binary, package, or container image) exactly once, then deploy that *same* artifact to every environment (dev, staging, production) rather than rebuilding it separately per environment. This matters because rebuilding per environment reintroduces exactly the risk CI/CD was meant to eliminate — a dependency could resolve to a different version, a base image could have a new patch release, or an environment variable baked in at build time could differ, meaning what passed tests in staging is not actually byte-for-byte what reaches production. Tagging the one built artifact with an immutable identifier (a git SHA or content digest) and promoting that identical artifact through environments is what makes "if it passed staging, we know exactly what's going to production" a true statement rather than a hope.`,

  realWorldExample: `**Scenario:** A team ships a containerized web API. Their pipeline: a developer pushes a commit → the CI system (e.g. Azure Pipelines or GitHub Actions) triggers → it builds the app and runs unit/integration tests → on success, it builds a Docker image and pushes it to Azure Container Registry (ACR), tagged with the git SHA → a deployment stage updates the Kubernetes (AKS) deployment manifest to reference that new image tag and applies it to the cluster → a smoke test hits a \`/health\` endpoint and a couple of core API routes → monitoring watches error rate and latency for the next several minutes.

**With the test-stage gate in place:** a developer introduces a change that breaks an existing validation rule (say, it now silently accepts malformed input on an important field). The unit test suite includes a test asserting that malformed input is rejected; that test fails during the CI run. The pipeline stops immediately at the test stage — no image is built, nothing is pushed to ACR, nothing reaches AKS. The developer sees the failing test within minutes, in the same PR, with a clear stack trace pointing at the exact assertion that failed, and fixes it before it ever leaves their local review cycle.

**Without that gate** (imagine the same team had no automated test stage, just build → package → deploy): the broken validation logic would build successfully (it's valid, compiling code — just wrong), get pushed to ACR, and roll out to production. Malformed input would then start flowing into downstream systems that assumed it was already validated, likely surfacing hours or days later as a confusing data-integrity bug, investigated by an on-call engineer with no clear link back to "commit X removed a validation check" — exactly the slow, expensive, hard-to-trace failure mode CI/CD's early gates exist to prevent.`,

  lab: {
    objective:
      "Design (on paper/YAML) a CI/CD pipeline for a small containerized web app, including build, test, security scan, package, deploy stages, and an explicit rollback plan — without needing a real cloud account to complete the exercise.",
    architecture:
      "Git repository → CI pipeline definition (YAML) with staged jobs → container registry (simulated) → target environment (simulated) → rollback plan document.",
    prerequisites: [
      "Familiarity with YAML syntax",
      "A basic understanding of what the app being piped does (any small app — a simple REST API is enough) and that it has a Dockerfile and a unit test suite",
      "No live CI account or cluster is required — this lab is a design exercise",
    ],
    steps: [
      "List every stage your pipeline needs for this app, in order (e.g. checkout, install dependencies, build, unit tests, security/dependency scan, docker build, push to registry, deploy to staging, smoke test, manual approval, deploy to production).",
      "For each stage, write down: what specifically it checks or produces, and what should happen if it fails (stop the pipeline entirely? notify a channel? allow a manual override?).",
      "Write the pipeline as a YAML file (using whichever CI system's syntax you're most familiar with, e.g. GitHub Actions or Azure Pipelines) with one job/step per stage from your list.",
      "Decide and document the image tagging strategy: what identifier tags the built image (git SHA is recommended), and confirm the exact same tag is what gets promoted from staging to production rather than rebuilt per environment.",
      "Write an explicit rollback plan: how would you revert production to the previous version if the new one turns out to be bad, and separately, what would you do differently if the bad release included a database migration.",
      "Identify which stage in your pipeline is a Continuous Delivery boundary (an artifact is ready, but a human decides to deploy) versus where, if at all, you'd allow full Continuous Deployment (auto-deploy with no human gate) — and justify why that boundary sits where it does for this particular app.",
    ],
    expectedOutput:
      "A YAML pipeline definition with clearly separated stages, a written tagging/promotion strategy showing one artifact flows unmodified through every environment, and a written rollback plan that explicitly distinguishes a simple redeploy-previous-tag rollback from a migration-aware rollback.",
    challenge:
      "Extend the design to add a canary or blue/green deployment step between 'deploy' and 'full production traffic,' and describe exactly what automated signal (which metric, over what time window) would trigger an automatic rollback during that canary phase rather than waiting for a human to notice.",
    solution:
      "A complete answer places the human approval gate right before the production deploy stage (making everything before it Continuous Delivery), keeps the exact same image tag flowing from staging through to production (no rebuild), and separates rollback into: (1) no migration involved — redeploy the previous image tag, fast and safe; (2) migration involved — requires either a backward-compatible/additive migration that both old and new code can tolerate, or a documented data-safe reversal plan tested before the release, not improvised during an incident.",
    interviewTakeaway:
      "Being able to explain *where* the human approval gate sits in a pipeline — and that its position is exactly what separates Continuous Delivery from Continuous Deployment — is one of the most common ways interviewers probe whether a candidate actually understands the distinction versus reciting definitions.",
  },

  troubleshootingScenarios: [
    {
      id: "flaky-pipeline",
      title: "Pipeline passes locally but fails intermittently in CI",
      symptoms: [
        "Re-running the exact same commit's pipeline sometimes passes and sometimes fails, with no code change in between",
        "Developers start reflexively re-running failed pipelines rather than investigating them",
        "The failing test/step differs between runs, or fails only under load/parallel execution",
      ],
      possibleCauses: [
        "Tests depend on shared mutable state or execution order, so running in a different order or in parallel produces different results",
        "A test relies on real wall-clock time, network calls to an external service, or a fixed port that's occasionally already in use on the shared build agent",
        "Resource limits on the CI agent (CPU/memory) are tighter than a developer's local machine, causing timing-sensitive tests to fail under contention",
        "The CI agent isn't as clean/isolated as assumed — leftover state from a previous job on a reused agent is leaking in",
      ],
      commands: [],
      rootCause: "Re-running the failing stage in isolation multiple times, and diffing the CI agent's environment (parallelism settings, resource limits, injected env vars) against local, usually reveals either a race condition in the test suite itself or an external dependency the test silently relies on.",
      fix: "Make tests independent of execution order and isolated from shared state (use fresh fixtures/mocks instead of relying on a real external service or fixed port), and add retries only for genuinely flaky infrastructure calls — never as a substitute for fixing a real race condition.",
      prevention: "Treat any flaky test as a bug to fix immediately rather than tolerate, since a team that gets used to re-running failed pipelines has effectively disabled the safety the pipeline exists to provide.",
    },
    {
      id: "smoke-test-fails-no-rollback",
      title: "Deployment succeeded but smoke tests failed, and there's no automatic rollback configured",
      symptoms: [
        "The deploy stage reports success (pods/instances are running) but the immediately following smoke test stage fails",
        "The pipeline stops or alerts, but the bad version is still live and serving traffic",
        "An engineer has to manually intervene under time pressure to figure out how to revert",
      ],
      possibleCauses: [
        "The pipeline was built with a deploy stage and a smoke-test stage, but nobody wired the smoke-test failure to trigger an automatic rollback action",
        "The deployment strategy replaced all instances at once (no rolling/canary strategy), so there's no healthy old version left running to fall back on automatically",
        "The smoke test itself checks a superficial signal (process is up) rather than the actual behavior that broke",
      ],
      commands: [],
      rootCause: "The pipeline's failure-handling logic treats 'deploy stage succeeded' as the finish line, when the smoke test stage is meant to be a gate that can still veto the release — and no automated action was defined for that veto.",
      fix: "Add an explicit automated step: on smoke-test failure, redeploy the previous known-good image tag immediately, and only then alert a human — don't leave the broken version live while paging someone to investigate.",
      prevention: "Always design a rollback action as part of the same pipeline that does the deploy, and use a rollout strategy (rolling update, canary) that keeps old healthy instances available until the new version proves itself, rather than an all-at-once replacement.",
    },
    {
      id: "artifact-mismatch",
      title: "Artifact version deployed to production doesn't match what was tested in staging",
      symptoms: [
        "A bug reproduces in production but nobody can reproduce it in staging, even on 'the same version'",
        "Investigating the deployed image's digest in production shows it doesn't match the digest that was actually tested and approved in staging",
        "The deployment manifest references a tag like `latest` or a branch name rather than a specific, immutable identifier",
      ],
      possibleCauses: [
        "The pipeline rebuilds the image separately for each environment instead of promoting one immutable artifact, so a dependency or base image resolved differently between the staging build and the production build",
        "The deployment manifest uses a mutable tag (e.g. `latest` or `main`) instead of an immutable one (git SHA or content digest), so 'the same tag' silently pointed at different bytes at different times",
        "A manual, undocumented hotfix was applied directly to the production environment outside the pipeline",
      ],
      commands: [],
      rootCause: "Comparing the image digest actually running in production against the digest that was built and tested in staging reveals whether it's truly the same artifact or a rebuild/mutable-tag drift.",
      fix: "Switch to building the artifact exactly once, tagging it immutably (git SHA or digest), and promoting that identical artifact through every environment rather than rebuilding per environment or deploying by mutable tag.",
      prevention: "Ban `latest` and branch-name tags from any deployment manifest, and disallow manual out-of-pipeline changes to any environment so the pipeline remains the single source of truth for what's actually deployed.",
    },
  ],

  commonMistakes: [
    "No automated rollback plan — a bad deployment is discovered quickly by monitoring or a smoke test, but reverting it is still a manual, improvised scramble instead of a one-command redeploy of the previous artifact.",
    "Secrets embedded directly in pipeline scripts or configuration files instead of a secrets manager or the CI system's native secret storage, leaving credentials readable in source control history.",
    "Skipping the test stage (or making it non-blocking) under deadline pressure, which defeats the entire purpose of the gate — the change ships regardless of whether it's actually correct.",
    "Rebuilding the artifact separately per environment instead of promoting one immutable, already-tested artifact through dev/staging/production, reintroducing the exact 'it worked in staging but not prod' risk CI/CD is meant to remove.",
    "No smoke test (or health check) immediately after deploy, so a deployment that technically succeeded but is actually broken isn't caught until a real user notices.",
    "Treating flaky tests as normal and reflexively re-running failed pipelines instead of fixing the underlying race condition — this quietly disables the safety net the whole pipeline exists to provide.",
  ],

  bestPractices: [
    "Build the artifact exactly once and tag it immutably (git SHA or content digest); promote that same artifact unchanged through every environment rather than rebuilding per environment.",
    "Fail fast: order pipeline stages so the fastest, cheapest checks (build, unit tests) run before slower or more expensive ones (integration tests, security scans, full deploys), so a broken commit is rejected in minutes, not after a long run.",
    "Wire an automated rollback action to deployment/smoke-test failures rather than relying on a human to notice and manually revert under pressure.",
    "Keep secrets out of pipeline definitions and source control entirely — inject them at runtime from a dedicated secrets manager or the CI system's native secret store.",
    "Add a smoke test immediately after every deploy that checks real application behavior (not just 'the process is running'), and gate promotion to the next environment on it passing.",
    "Decide deliberately where the human approval gate sits (Continuous Delivery) versus where deploys are fully automatic (Continuous Deployment), based on the actual risk profile of the app — not as a default one way or the other.",
  ],

  relatedConcepts: [
    { label: "Azure DevOps Fundamentals", href: "/azure-devops/fundamentals" },
    { label: "Docker Fundamentals", href: "/docker/fundamentals" },
    { label: "Kubernetes Fundamentals", href: "/kubernetes/fundamentals" },
    { label: "GitOps", href: "/gitops" },
  ],

  interviewQuestions: [
    {
      id: "q-beginner",
      level: "beginner",
      question: "What does 'Continuous Integration' actually mean, and what problem does it solve?",
      answer:
        "Continuous Integration means every commit (or every pull request) is automatically built and tested as soon as it's pushed, rather than integrating everyone's work only right before a release. It solves 'integration hell' — the massive, hard-to-trace conflicts and bugs that show up when weeks of parallel work are merged together all at once — by surfacing problems within minutes of a change being made, while it's still fresh and easy to fix.",
    },
    {
      id: "q-intermediate",
      level: "intermediate",
      question: "What's the exact difference between Continuous Delivery and Continuous Deployment?",
      answer:
        "Both build on Continuous Integration and both mean every change that passes the pipeline ends up as a releasable, versioned artifact. The difference is what happens next: in Continuous Delivery, a human still explicitly decides when that artifact actually gets deployed to production (there's a manual approval gate before prod). In Continuous Deployment, that gate is removed entirely — anything that passes every automated stage (tests, scans, etc.) deploys straight to production automatically, with no human in the loop. Continuous Delivery guarantees 'we could release right now'; Continuous Deployment actually does release, every time, automatically.",
    },
    {
      id: "q-advanced",
      level: "advanced",
      question: "Why do pipelines build an artifact exactly once and promote it through environments, rather than rebuilding it for each environment?",
      answer:
        "Rebuilding per environment reintroduces the exact class of risk CI/CD exists to eliminate: a dependency could resolve to a slightly different version, a base image could pick up a new patch release, or a build-time environment variable could differ between builds — meaning what passed tests in staging isn't actually byte-for-byte what gets deployed to production. Building once, tagging that artifact immutably (a git SHA or content digest), and promoting that identical artifact through dev/staging/production guarantees that if it passed staging, that is provably what's running in production — no rebuild-introduced drift is possible.",
    },
    {
      id: "q-scenario",
      level: "scenario",
      question: "A deployment just went out, the deploy stage reported success, but users are reporting errors. Walk through how you'd handle this given no automatic rollback was ever configured.",
      answer:
        "First, confirm the actual deployed artifact's identity (image tag/digest) against what was tested in staging to rule out a mismatch, then check the smoke test/monitoring stage output — if it also failed or was never gated on, that's a process gap to flag immediately. In the moment, manually redeploy the previous known-good immutable artifact tag to restore service quickly, prioritizing recovery over root-causing under pressure. If the release included a database migration, first confirm whether the old code can safely run against the current schema before rolling back the app alone — a naive code-only rollback can be actively unsafe if the schema already changed. Afterward, the real fix is process: wire smoke-test/monitoring failures to trigger this same rollback automatically next time, so it's never a manual scramble again.",
    },
    {
      id: "q-senior",
      level: "senior",
      question: "How would you decide where in a pipeline to place the human approval gate for a given application, and how would you justify moving an app from Continuous Delivery to full Continuous Deployment?",
      answer:
        "The decision should be driven by the app's actual blast radius and the pipeline's proven ability to catch problems automatically, not by convention. Start by asking what a bad release would cost this specific app (a low-traffic internal tool vs. a customer-facing payments API) and how much of that risk the automated stages (tests, security scans, canary/smoke checks, automated rollback) genuinely cover already. Continuous Delivery is the right default while a team is still building confidence in its automated gates — the human approval is a deliberate backstop for exactly the risks the pipeline can't yet catch on its own. Moving to Continuous Deployment is justified only once test coverage, security scanning, staged/canary rollout, real-time monitoring, and automatic rollback are all mature and demonstrated to catch the failure modes that used to require a human's judgment — at which point the manual gate is mostly adding delay without adding real safety, and removing it is a natural next step rather than a risky shortcut.",
    },
  ],

  quickRecall: `CI/CD pipeline, commit to production:

Developer → Git Push → CI Trigger
      ↓
Build → Unit Tests → Security Scan
      ↓
Docker Build → Push to ACR (immutable tag: git SHA)
      ↓
Deploy → Smoke Test → Monitoring
      ↓
Production

CI = build + test every commit, automatically.
Continuous Delivery = CI + auto-package into a releasable artifact, HUMAN decides when to deploy to prod.
Continuous Deployment = CI + Delivery, but deploy to prod is ALSO automatic — no human gate.

Rollback: no migration → redeploy previous immutable tag (fast/safe).
          migration involved → needs a backward-compatible/tested rollback plan, not a naive code-only revert.

One artifact, built once, promoted unchanged through every environment — never rebuilt per environment.`,

  selfCheck: [
    {
      id: "sc-1",
      question: "A pipeline automatically builds and tests every commit, and automatically packages every passing commit into a versioned, releasable artifact — but a human still clicks a button to actually deploy to production. What is this?",
      options: [
        { text: "Continuous Integration only", correct: false, explanation: "Incorrect — Continuous Integration alone just means every commit is built and tested; it doesn't imply the change is also automatically packaged into a releasable artifact ready to ship." },
        { text: "Continuous Delivery", correct: true, explanation: "Correct — Continuous Delivery means every passing change is automatically prepared into a releasable artifact, but a human explicitly decides when it actually deploys to production. That manual gate is exactly what distinguishes it from Continuous Deployment." },
        { text: "Continuous Deployment", correct: false, explanation: "Incorrect — Continuous Deployment specifically means there is no human gate at all; every passing change deploys to production automatically. A manual 'click to deploy' step rules this out by definition." },
      ],
    },
    {
      id: "sc-2",
      question: "Why do CI/CD pipelines build an artifact once and promote the same immutable artifact through dev, staging, and production instead of rebuilding it fresh in each environment?",
      options: [
        { text: "Rebuilding per environment is not technically possible in most CI systems", correct: false, explanation: "Incorrect — it's technically possible and some pipelines mistakenly do it; the issue is that it's a bad practice, not a technical impossibility." },
        { text: "Rebuilding per environment can silently produce different bytes each time (dependency or base image drift), so what was tested in staging is no longer provably what reaches production", correct: true, explanation: "Correct — building once and tagging it immutably (e.g. by git SHA) guarantees the exact same artifact that passed staging is what's deployed to production, eliminating any rebuild-introduced drift." },
        { text: "It's only about saving CI compute costs, with no correctness implications", correct: false, explanation: "Incorrect — while it does save compute, the primary reason is correctness/traceability: guaranteeing the tested artifact and the deployed artifact are provably identical." },
      ],
    },
  ],

  flashcards: [
    { id: "fc-1", front: "What's the precise difference between Continuous Integration, Continuous Delivery, and Continuous Deployment?", back: "CI: every commit is automatically built and tested. Continuous Delivery: CI plus every passing change is automatically packaged into a releasable artifact, but a human decides when it deploys to production. Continuous Deployment: CI plus Delivery, but the deploy to production also happens automatically, with no human gate at all." },
    { id: "fc-2", front: "Why do pipelines run stages in a strict fail-fast order (build → test → package → deploy) instead of one big combined step?", back: "Each stage is a gate that catches a specific class of problem as cheaply and early as possible — there's no value running expensive integration tests or building an image from code that doesn't even compile. Failing fast at the earliest possible stage keeps feedback quick and avoids wasting time/resources on work built on a broken foundation." },
    { id: "fc-3", front: "Why is rolling back a deployment involving a database migration much harder than rolling back application code alone?", back: "The previous application code may not understand a new schema, or a migration may have already transformed data in a way that isn't cleanly reversible. Safe pipelines favor backward-compatible, additive migrations (expand/contract pattern) and treat a tested migration rollback plan as part of release readiness, not something improvised during an incident." },
    { id: "fc-4", front: "What does 'artifact immutability' mean in CI/CD, and why does it matter?", back: "It means an artifact (binary, package, or container image), once built and tagged (e.g. with a git SHA or content digest), never changes — the same tag always points to the same bytes. This matters because it lets you promote the exact same tested artifact through every environment, guaranteeing what passed staging is provably what reaches production." },
  ],

  comparisons: [
    {
      id: "ci-cd-vs-continuous-deployment",
      title: "CI vs Continuous Delivery vs Continuous Deployment",
      columns: ["Continuous Integration", "Continuous Delivery", "Continuous Deployment"],
      rows: [
        { aspect: "What happens automatically", values: ["Every commit is built and tested", "CI, plus every passing change is packaged into a releasable, versioned artifact", "CI + Delivery, plus the artifact is also deployed to production automatically"] },
        { aspect: "Human gate before production", values: ["N/A — doesn't reach production on its own", "Yes — a human explicitly approves/triggers the production deploy", "No — nothing manual gates the production deploy"] },
        { aspect: "Primary goal", values: ["Catch integration/logic problems within minutes of a commit", "Guarantee the team could release at any moment with full confidence", "Ship every verified change to users as fast as the pipeline can verify it"] },
        { aspect: "Typical use case", values: ["Any team, as a baseline practice", "Teams that want release-readiness at all times but still want a business/release-timing decision point", "Teams with mature automated testing, scanning, and rollback who want maximum release velocity"] },
      ],
    },
    {
      id: "deployment-vs-release",
      title: "Deployment vs Release",
      columns: ["Deployment", "Release"],
      rows: [
        {
          aspect: "What it means",
          values: [
            "The technical act of putting a new version of code onto infrastructure — it's running somewhere",
            "The business/product act of making a feature or version actually available to (some or all) users",
          ],
        },
        {
          aspect: "Are they the same moment?",
          values: [
            "Can happen far more often than releases — code can be deployed to production without being 'live' to anyone yet",
            "Can happen without a new deployment at all — e.g. flipping a feature flag that was already deployed dark",
          ],
        },
        {
          aspect: "Enabled by",
          values: ["CI/CD pipelines, artifact promotion, canary/blue-green infrastructure", "Feature flags, staged rollouts, and progressive exposure controls"],
        },
        {
          aspect: "Why the distinction matters",
          values: [
            "Decoupling deployment from release is what makes canary releases, dark launches, and instant rollback-by-toggle possible",
            "Lets product/business decide WHEN a feature goes live independently of WHEN engineering ships the code for it",
          ],
        },
      ],
    },
  ],
};
