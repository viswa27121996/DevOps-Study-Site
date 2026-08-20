import type { Chapter, CommandEntry } from "../schema";

const azureDevopsCommands: CommandEntry[] = [
  {
    id: "az-pipelines-create",
    command: "az pipelines create",
    syntax: "az pipelines create --name <name> --repository <repo> --branch <branch> --yml-path <path>",
    description:
      "Creates a new Azure Pipelines pipeline pointed at a repository and a YAML file path, wiring up the trigger and first run from the CLI instead of the web UI.",
    example: "$ az pipelines create --name app-ci --repository app --branch main --yml-path azure-pipelines.yml\nPipeline 'app-ci' created and queued.",
    devOpsUseCase: "Bootstrapping a new pipeline as part of a repo scaffolding script, so every new service gets a CI pipeline without a human clicking through the portal.",
    productionUseCase: "Platform teams script `az pipelines create` inside a 'new service' onboarding tool so every microservice repo automatically gets a standardized pipeline definition.",
    commonMistake: "Pointing `--yml-path` at a file that doesn't exist yet in the target branch, causing the pipeline to be created but immediately fail on its first run.",
    interviewQuestion: "How would you script the creation of a new pipeline for every new microservice repo, instead of manually creating it in the Azure DevOps portal each time?",
  },
  {
    id: "az-pipelines-run",
    command: "az pipelines run",
    syntax: "az pipelines run --name <name> [--branch <branch>] [--variables key=value]",
    description:
      "Manually queues a run of an existing pipeline, optionally overriding the branch or passing runtime variable values, without needing a code push or PR event.",
    example: "$ az pipelines run --name app-ci --branch release/1.4 --variables environment=staging\nRun 12345 queued.",
    devOpsUseCase: "Re-running a deployment pipeline against a specific release branch on demand, for example to redeploy after a manual hotfix.",
    productionUseCase: "Runbooks for manual production redeploys often shell out to `az pipelines run` so on-call engineers can trigger a known-good pipeline without touching the portal during an incident.",
    commonMistake: "Forgetting that `--variables` only overrides variables already declared as settable-at-queue-time in the YAML — passing an arbitrary new variable name silently does nothing.",
    interviewQuestion: "What's the difference between a pipeline that runs from a CI trigger and one queued manually with `az pipelines run`, in terms of what context (branch, variables) is available?",
  },
  {
    id: "az-devops-service-endpoint-create",
    command: "az devops service-endpoint azurerm create",
    syntax: "az devops service-endpoint azurerm create --azure-rm-service-principal-id <id> --azure-rm-subscription-id <sub> --azure-rm-subscription-name <name> --azure-rm-tenant-id <tenant> --name <endpointName>",
    description:
      "Creates an Azure Resource Manager service connection (service endpoint) from the CLI, registering the service principal credentials that pipelines will reference by name — never by raw secret.",
    example: "$ az devops service-endpoint azurerm create --name prod-subscription --azure-rm-subscription-id <sub-id> ...\nService endpoint 'prod-subscription' created.",
    devOpsUseCase: "Provisioning a new service connection as part of infrastructure-as-code for the Azure DevOps project itself, rather than a manual portal click-through per project.",
    productionUseCase: "Platform teams manage service connections via Terraform's `azuredevops` provider or this CLI so every project gets consistently scoped, auditable connections instead of ad hoc, over-privileged ones.",
    commonMistake: "Creating a single organization-wide service connection scoped to an entire subscription and reusing it everywhere, instead of narrowly-scoped connections per environment/resource group.",
    interviewQuestion: "Why would you create separate service connections per environment (dev/staging/prod) instead of one connection with broad access reused everywhere?",
  },
  {
    id: "az-pipelines-variable-group-create",
    command: "az pipelines variable-group create",
    syntax: "az pipelines variable-group create --name <name> --variables key=value [--authorize true]",
    description:
      "Creates a Variable Group in the Library — a named set of key/value pairs (or Key Vault-linked secrets) that any pipeline can reference by group name.",
    example: "$ az pipelines variable-group create --name shared-app-config --variables logLevel=info --authorize true\nVariable group 'shared-app-config' created.",
    devOpsUseCase: "Centralizing configuration values (log levels, feature flags, non-secret endpoints) that many pipelines across a project need to stay in sync.",
    productionUseCase: "A platform team links a Variable Group to an Azure Key Vault so database connection strings and API keys are pulled live at pipeline run time, never stored in Azure DevOps itself.",
    commonMistake: "Storing an actual secret as a plain (non-secret) variable-group value instead of marking it secret or linking the group to Key Vault, leaving it visible in plaintext in the Library UI and logs.",
    interviewQuestion: "How do Variable Groups let you share configuration across multiple pipelines without duplicating it, and how do you keep an actual secret inside one properly protected?",
  },
  {
    id: "az-boards-work-item-create",
    command: "az boards work-item create",
    syntax: "az boards work-item create --title <title> --type <type> --project <project>",
    description:
      "Creates a new work item (User Story, Bug, Task, etc.) on Azure Boards from the CLI, useful for scripting work item creation from external systems.",
    example: "$ az boards work-item create --title \"Fix null pointer in checkout\" --type Bug --project Storefront\nWork item #4821 created.",
    devOpsUseCase: "Auto-filing a Bug work item from a failed pipeline or a production alert, closing the loop between monitoring and the team's backlog.",
    productionUseCase: "An incident-response automation creates a Bug work item and links it to the triggering alert whenever a production health check fails, so nothing gets lost after the immediate fire is out.",
    commonMistake: "Auto-creating work items on every transient failure without deduplication, flooding the backlog with near-duplicate noise that gets ignored.",
    interviewQuestion: "How would you wire pipeline or monitoring alert failures into automatic Azure Boards work item creation without flooding the team's backlog?",
  },
  {
    id: "az-repos-pr-create",
    command: "az repos pr create",
    syntax: "az repos pr create --source-branch <branch> --target-branch <branch> --title <title>",
    description:
      "Creates a pull request against an Azure Repos Git repository from the CLI, optionally setting reviewers, work item links, and auto-complete options.",
    example: "$ az repos pr create --source-branch feature/retry-logic --target-branch main --title \"Add retry logic to payment client\"\nPull request #217 created.",
    devOpsUseCase: "Automating PR creation at the end of a bot-driven change (e.g. an automated dependency bump) so a human still reviews and merges it.",
    productionUseCase: "Dependency-update bots and IaC drift-remediation tools use `az repos pr create` to open a reviewable PR for every proposed change instead of committing directly to a protected branch.",
    commonMistake: "Targeting the wrong branch (e.g. defaulting to `main` when the team's trunk is `develop`), creating a PR against a branch with unrelated in-flight history.",
    interviewQuestion: "Why would an automated bot open a PR via `az repos pr create` instead of pushing directly to the protected main branch?",
  },
];

export const azureDevopsFundamentals: Chapter = {
  id: "azure-devops-fundamentals",
  slug: "fundamentals",
  categoryId: "azure-devops",

  title: "Azure DevOps Fundamentals",
  description:
    "Organizations, Projects, and the five services (Boards, Repos, Pipelines, Artifacts, Test Plans); Service Connections, Agent Pools, Environments and Approvals, Variable Groups and the Library; and a line-by-line breakdown of YAML pipeline mechanics — triggers, stages, jobs, templates, and deployment strategies.",

  summary:
    "Azure DevOps is a single platform that hosts an Organization's Projects, and each Project gets five integrated services: Boards (work tracking), Repos (Git hosting), Pipelines (CI/CD), Artifacts (package feeds), and Test Plans (manual/exploratory testing). Pipelines are defined as YAML checked into the same repo as the code they build, executed by an Agent (Microsoft-hosted or self-hosted) pulled from an Agent Pool, and they authenticate to external systems like Azure or a container registry through Service Connections rather than hardcoded credentials. Environments with Approval checks are the gate that turns 'a pipeline that can deploy to production' into 'a pipeline that requires a human to say yes before it deploys to production.'",

  whyItExists: `Before a platform like Azure DevOps, teams shipped software through some combination of:

- **Manual deployments** — an engineer SSHing or RDPing into a server, copying build output by hand, and running deployment steps from memory or a personal notes file. Every deployment was slightly different depending on who did it and what they remembered that day.
- **Tribal-knowledge runbooks** — the "real" deployment process lived in a wiki page, a Slack thread, or worse, in one senior engineer's head. When that person was on vacation or left the team, deployments got slower and riskier for everyone else.
- **Inconsistent environments** — dev, staging, and production drifted apart over time because there was no single, versioned, machine-executed definition of "how do we build and ship this." Config was applied by hand differently in each place, and "it worked in staging" stopped meaning anything.
- **No enforced gate before production** — without a formal approval step built into the deployment mechanism itself, "someone should really review this before it goes to prod" was a policy on paper, easy to skip under deadline pressure, and easy to forget entirely for a one-off hotfix.

Azure DevOps (and CI/CD platforms generally) exist to turn all of that into something that isn't a set of habits or hopes, but an executable, versioned, auditable definition: the pipeline YAML **is** the deployment process, checked into the same repo as the code, reviewed the same way a code change is reviewed, and impossible to skip an approval gate that's been configured to exist. Boards, Repos, Pipelines, Artifacts, and Test Plans together give a team one integrated system for "what are we building, where does the code live, how does it get built and shipped, where do the built packages go, and how do we know it actually works" — instead of five disconnected tools that have to be manually kept in sync.`,

  simpleExplanation: `**Simple:** Think of Azure DevOps like a factory that turns raw ingredients (your code) into a finished, shipped product (a running deployment). Boards is the whiteboard listing what needs to be built. Repos is the warehouse where the raw ingredients (source code) are stored and version-tracked. Pipelines is the assembly line itself — a fixed, repeatable sequence of stations that builds, tests, and ships the product the exact same way every single time, with a supervisor (an Approval gate) who has to sign off before the product is allowed to leave the final station and go out the door to customers (production).

**Engineer:** Azure DevOps is a SaaS platform (also available self-hosted as Azure DevOps Server) organizing work under an **Organization**, which contains one or more **Projects**. Each Project exposes five services: **Boards** (work item tracking — epics/features/user stories/bugs, backlogs, sprints, kanban boards), **Repos** (Git repository hosting with branch policies and pull requests), **Pipelines** (YAML-defined CI/CD, executed by agents pulled from Agent Pools), **Artifacts** (package feeds for npm/NuGet/Maven/pip/Universal Packages, so build outputs and shared internal libraries have a versioned home), and **Test Plans** (manual and exploratory test case management). Pipelines authenticate to external systems (an Azure subscription, a container registry, another cloud) via **Service Connections** — credentials or a service principal stored once, centrally, and referenced by name in YAML, never pasted inline. **Environments** group deployment targets and can require **Approvals** or other checks (like a required Azure Function-based gate, or a business-hours window) before a deployment stage against them is allowed to proceed.`,

  underTheHood: `The most useful way to understand Azure DevOps Pipelines is to trace exactly what the service does when it parses and runs a YAML file. Take this pipeline:

\`\`\`yaml
trigger:
  branches:
    include:
      - main
  paths:
    exclude:
      - docs/*

pr:
  branches:
    include:
      - main

variables:
  - group: shared-app-config
  - name: buildConfiguration
    value: Release

stages:
  - stage: Build
    jobs:
      - job: BuildJob
        pool:
          vmImage: "ubuntu-latest"
        steps:
          - script: echo Building $(buildConfiguration)
          - task: DotNetCoreCLI@2
            inputs:
              command: "build"
          - publish: "$(Build.ArtifactStagingDirectory)"
            artifact: "drop"

  - stage: Test
    dependsOn: Build
    jobs:
      - job: TestJob
        pool:
          vmImage: "ubuntu-latest"
        steps:
          - task: DotNetCoreCLI@2
            inputs:
              command: "test"

  - stage: Deploy
    dependsOn: Test
    condition: succeeded()
    jobs:
      - deployment: DeployToProd
        environment: "production"
        pool:
          vmImage: "ubuntu-latest"
        strategy:
          runOnce:
            deploy:
              steps:
                - download: current
                  artifact: "drop"
                - script: echo Deploying to production
\`\`\`

Here is exactly what Azure DevOps does with it, top to bottom:

1. **\`trigger\`/\`pr\` parsing at push time.** Azure Repos (or an external Git repo like GitHub, if linked) fires a webhook-style event to Azure Pipelines on every push and every PR update. Pipelines checks the event against the \`trigger\` block (for pushes) or the \`pr\` block (for PR updates) *before doing anything else* — here, a push to \`main\` that doesn't only touch \`docs/*\` matches \`trigger\`, so a CI run is queued; a PR targeting \`main\` matches \`pr\`, so a separate PR-validation run is queued. These are evaluated independently — a push and a PR against the same commit can both trigger runs.
2. **Run creation and variable resolution.** Once a run is queued, the service resolves \`variables\`: it fetches the \`shared-app-config\` Variable Group's current values from the Library (any Key Vault-linked secret values are pulled live from Key Vault at this point, not baked in earlier) and merges them with the inline \`buildConfiguration\` variable. Every variable is now a resolvable \`$(name)\` token for every subsequent stage.
3. **Stage graph construction.** Azure DevOps reads all three \`stage\` blocks and builds a dependency graph from their \`dependsOn\` values: \`Test\` depends on \`Build\`, \`Deploy\` depends on \`Test\` (and additionally has an explicit \`condition: succeeded()\`, meaning it only proceeds if every stage it depends on succeeded — this is actually the *default* condition, made explicit here for clarity). Stages without a \`dependsOn\` between them would run in parallel; here they're strictly sequential.
4. **Build stage: agent assignment.** For the \`Build\` stage's job, the service looks at \`pool: vmImage: ubuntu-latest\` and requests a matching agent from the **Microsoft-hosted Agent Pool**. A fresh, ephemeral Ubuntu VM is provisioned, the pipeline agent software connects back to Azure DevOps over a persistent connection, and the job's \`steps\` execute in order inside that VM: an inline \`script\` step runs in the shell, the \`DotNetCoreCLI@2\` task runs a Microsoft-published, versioned task script that wraps \`dotnet build\`, and the \`publish\` step uploads the contents of \`$(Build.ArtifactStagingDirectory)\` to Azure Pipelines' own artifact storage under the name \`drop\` — this artifact now exists independently of the (about to be destroyed) VM.
5. **VM teardown.** Once the Build stage's steps finish, the ephemeral Microsoft-hosted VM is discarded entirely — nothing on it persists between stages; this is why anything a later stage needs must be explicitly published as an artifact and re-downloaded, not assumed to still be on disk.
6. **Test stage.** Because \`Test\` \`dependsOn: Build\` and Build succeeded, a brand new agent VM is provisioned for the Test stage's job, and \`dotnet test\` runs via the same task.
7. **Deploy stage: the \`deployment\` job and the Environment gate.** \`Deploy\` is a \`deployment\` job (not a plain \`job\`) targeting \`environment: production\`. Before Azure Pipelines allows a single step in this job to execute, it checks every **check** configured on the \`production\` Environment in the portal — most commonly a manual **Approval**. The run pauses here, in a genuinely blocked, waiting state; nothing in this stage executes until a designated approver clicks Approve (or the check times out/is rejected, in which case the stage fails without ever running its steps).
8. **Deployment execution.** Once approved, the \`runOnce\` deployment strategy's \`deploy.steps\` run: \`download: current\` pulls the \`drop\` artifact published back in step 4 down onto this stage's own fresh agent, and the deployment script runs against it.
9. **Run completion and history.** The service records the full timeline — every stage, every approval decision and who made it, every published artifact, every log line — as an immutable run history entry, which is exactly what an auditor or an incident post-mortem pulls up later to answer "who approved this deploy, and what commit did it actually contain?"

The core mental model: **stages are the units that can require gates and run on independent agents; jobs are the units of parallelism/agent allocation within a stage; steps are literally what happens on the agent, in order.** An "environment" isn't a VM or a namespace by itself — it's a named, approval-gateable target that a \`deployment\` job records its history against.`,

  architecture: {
    type: "flow",
    direction: "vertical",
    caption: "What happens between a git push and a completed production deployment",
    nodes: [
      {
        id: "trigger",
        label: "Trigger (push / PR)",
        description: "A push to a watched branch (or a PR update) matches the YAML's `trigger`/`pr` block and causes Azure Repos/GitHub to notify Azure Pipelines that a run should start.",
      },
      {
        id: "queue",
        label: "Azure Pipelines queues a run",
        description: "The service creates a new run, resolves top-level variables (including pulling current values from any referenced Variable Groups/Key Vault), and builds the stage dependency graph from each stage's dependsOn.",
      },
      {
        id: "agent-pool",
        label: "Agent Pool assigns an agent",
        description: "For each job that's ready to start, the service requests a matching agent — a fresh ephemeral VM from a Microsoft-hosted pool, or an available machine from a self-hosted pool — based on the job's `pool` spec.",
      },
      {
        id: "steps",
        label: "Job executes steps / tasks",
        description: "On the assigned agent, the job's steps run in order: inline scripts, versioned Microsoft/marketplace tasks, and publish/download steps — exactly as declared in the YAML, top to bottom.",
      },
      {
        id: "artifacts",
        label: "Artifacts published",
        description: "Build output declared with `publish` is uploaded to Azure Pipelines' own artifact storage, decoupled from the ephemeral agent VM that produced it, so later stages can download it on a different agent.",
      },
      {
        id: "deploy-stage",
        label: "Deployment stage + Approval gate",
        description: "A `deployment` job targeting an Environment pauses before any step runs until every configured check (most commonly a manual Approval) on that Environment is satisfied.",
      },
      {
        id: "environment",
        label: "Environment",
        description: "The named, approval-gateable deployment target (e.g. `production`) that the deployment job's execution history is permanently recorded against — who approved it, what artifact was deployed, and when.",
      },
    ],
  },

  howItWorks: `**Organizations, Projects, and the five services.** An **Organization** is the top-level billing/administration boundary (e.g. \`dev.azure.com/mycompany\`); it contains one or more **Projects**, each an isolated workspace with its own Boards, Repos, Pipelines, Artifacts feeds, and Test Plans, plus its own security groups and permissions. A small company might run everything in one Project; a large enterprise typically has one Project per major product line or team, sharing the Organization for billing and cross-project reporting.

- **Boards** — work item tracking (Epics → Features → User Stories/Bugs → Tasks), backlogs, sprints, and Kanban boards. Work items can be linked to commits, PRs, and builds, so "what code actually fixed bug #4821" is a real, queryable link, not a comment in a commit message.
- **Repos** — Git repository hosting with branch policies (required reviewers, required passing builds, linked work item requirements before a PR can complete) — this is where merge-gate enforcement actually lives, not in the pipeline itself.
- **Pipelines** — YAML-defined CI/CD, the subject of the rest of this chapter.
- **Artifacts** — versioned package feeds (npm, NuGet, Maven, Python, Universal Packages) so a pipeline's build output, or a shared internal library, has a permanent, versioned home other pipelines and projects can pull from.
- **Test Plans** — manual and exploratory test case management, useful for the kinds of testing that aren't (yet, or ever will be) automated.

**Service Connections.** A Service Connection is a stored, named credential (a service principal, a personal access token, an SSH key, or a managed identity reference) that a pipeline references by name — e.g. \`azureSubscription: 'prod-subscription'\` — so the YAML itself never contains a secret. Azure DevOps calls out to the target system (Azure Resource Manager, an ACR registry, a Kubernetes cluster) using the stored credential on the pipeline's behalf, and the credential can be rotated or revoked centrally without touching a single YAML file. Scope it as narrowly as the deployment actually needs — a connection for the dev subscription shouldn't also have contributor access to the production subscription.

**Agent Pools — Microsoft-hosted vs self-hosted.** A **Microsoft-hosted agent** is a fresh, ephemeral VM (Ubuntu, Windows, or macOS images) provisioned per job and destroyed afterward — zero maintenance, but it has no access to your private network, comes with only what's pre-installed on the image (plus whatever you install at job start), and has a monthly included-minutes cap before you pay per minute. A **self-hosted agent** is a persistent machine (VM, on-prem box, or container) you register into your own Agent Pool. You need self-hosted agents when: the deployment target is on a private network the public internet can't reach (an on-prem server, a VNet-isolated resource with no public endpoint); you need custom, heavyweight, or licensed tooling pre-installed that's impractical to install fresh on every run; or you're running enough pipeline minutes that a self-hosted agent's fixed compute cost beats Microsoft-hosted per-minute billing at scale. The tradeoff is that a self-hosted agent is fully your responsibility to patch, secure, and — critically — clean up between jobs, since (unlike an ephemeral Microsoft-hosted VM) it doesn't automatically get a clean filesystem for the next run.

**Environments and Approvals.** An Environment is a named record of a deployment target (e.g. \`staging\`, \`production\`) that a \`deployment\`-type job deploys against and that automatically accumulates deployment history. Checks configured on an Environment — most commonly a manual **Approval** (one or more named approvers must explicitly sign off) — run *before* the deployment job's steps execute, and the run sits in a genuinely paused, waiting state until the check passes, is rejected, or times out. Other check types exist too (a required Azure Function that must return success, a business-hours gate, an invoked REST API check), but manual Approval before production is the one that shows up in almost every real pipeline.

**Variable Groups and the Library.** The Library is the project-level home for **Variable Groups** (named sets of key/value pairs, optionally linked live to an Azure Key Vault so secret *values* are never actually stored in Azure DevOps, only fetched at run time) and **Secure Files** (arbitrary files — certificates, signing keys, kubeconfig files — uploaded once, referenced by pipelines via a \`DownloadSecureFile\` task, and never visible in plaintext through the UI). Both let many pipelines share the same configuration/secrets/files without duplicating them per pipeline, and both centralize where a rotation or revocation actually has to happen.

**YAML mechanics, in order of nesting:**

- **\`trigger\` vs \`pr\`** — \`trigger\` governs CI: which branch pushes cause a run (with optional \`paths: include/exclude\` to skip runs for changes that don't matter, like docs-only edits). \`pr\` governs pull request validation runs, triggered when a PR is opened/updated against a matching target branch — these are evaluated completely independently from \`trigger\`, so the same commit can kick off both a CI run and a PR-validation run.
- **\`stages\` → \`jobs\` → \`steps\` → \`tasks\`/\`script\`** — a pipeline is one or more **stages** (major phases, each optionally gated and each getting its own fresh agent per job); each stage has one or more **jobs** (the unit of parallelism and agent allocation — two jobs in the same stage with no dependency between them run concurrently, each on its own agent); each job is a strict, ordered sequence of **steps**, which are either an inline \`script\`/\`bash\`/\`powershell\` command or a \`task\` — a versioned, packaged unit of pre-built automation (\`DotNetCoreCLI@2\`, \`AzureCLI@2\`, \`Docker@2\`, etc.) maintained by Microsoft or the Marketplace.
- **\`variables\` and \`parameters\`** — \`variables\` are resolved at run time (including pulling Variable Group/Key Vault values live) and referenced as \`$(name)\`; they can differ between runs of the *same* stored YAML. \`parameters\` are resolved at **compile time**, before the pipeline even starts running — they can change the actual shape of the pipeline (skip a whole stage, choose a different template, alter a loop), referenced as \`\${{ parameters.name }}\`, and are how you build genuinely conditional pipeline structure rather than just conditional values.
- **\`templates\`** — a separate YAML file containing reusable stages/jobs/steps, pulled in with \`- template: path/to/file.yml\` (optionally passing \`parameters\`). This is how a platform team ships one standardized "how our org builds and deploys a .NET service" template that every product team's pipeline extends, instead of every team hand-rolling and drifting its own copy.
- **\`condition\` and \`dependsOn\`** — \`dependsOn\` declares the stage/job dependency graph (and, without it, sibling stages/jobs default to running in parallel). \`condition\` is a boolean expression (\`succeeded()\`, \`failed()\`, \`eq(variables['Build.SourceBranch'], 'refs/heads/main')\`) evaluated before a stage/job/step runs — \`succeeded()\` on all direct dependencies is actually the implicit default if you omit \`condition\` entirely, which is why it's easy to forget it's there until you need something else, like \`always()\` to force a cleanup step to run even after a failure.
- **\`deployment\` jobs and strategies** — a \`deployment\`-type job (instead of a plain \`job\`) is required to target an \`environment\` and get Approval-gate behavior, and it records deployment history against that Environment. Its \`strategy\` controls the rollout mechanics: \`runOnce\` (deploy once, straightforwardly — the default for most simple deployments), \`rolling\` (deploy to a subset of targets at a time, useful for multi-instance/VM-scale-set deployments so the whole fleet is never down at once), and \`canary\` (deploy to a small initial slice, evaluate, then progressively increase — most meaningful when paired with real health-check gating between increments).
- **\`matrix\` strategy** — lets a single job definition run multiple times in parallel with different variable values substituted in (e.g. testing against \`{ Python38: { pyVersion: '3.8' }, Python311: { pyVersion: '3.11' } }\`), each combination getting its own agent — the YAML-native way to fan a test job out across multiple versions/configurations without copy-pasting the job.
- **Runtime expressions** — \`$[ ]\` syntax, evaluated at the start of run time (later than compile-time \`\${{ }}\` parameter expansion, but before a step actually executes) — used for things like referencing another stage/job's output variable across a stage boundary, where the value genuinely isn't known until an earlier stage has actually run.
- **Secrets/Variable Groups in YAML** — a Variable Group is referenced with \`variables: - group: name\`, after which every variable in that group is available as \`$(name)\` for the rest of the file, exactly like any other variable — the difference is where the value physically comes from (the Library, potentially proxied live from Key Vault) rather than anything different about the syntax that consumes it. Secret-flagged variables are automatically masked (\`***\`) in run logs to prevent accidental disclosure.`,

  realWorldExample: `**Scenario:** A team's release pipeline had a single \`Deploy\` stage that ran immediately after \`Test\` passed, with no Environment or Approval configured — it was set up quickly early in the project "to get moving" and nobody circled back to add a gate before it went to production traffic.

A Friday afternoon hotfix branch merged to \`main\` to patch a minor UI bug. The merge also happened to include an unrelated, half-finished change from a rebase mistake — a feature flag default that should have stayed off got flipped on in the same commit. CI ran, tests passed (the flag change had no test coverage), and the pipeline deployed straight to production within minutes of the merge, because there was no pause point where a human could look at what was actually about to ship.

The half-finished feature immediately started serving to real users, causing a spike in support tickets before anyone on the team even knew a deploy had happened.

**What Environments + Approvals would have prevented:** If the \`Deploy\` stage had been a \`deployment\` job targeting a \`production\` Environment with a manual Approval check, the pipeline would have built, tested, and then **paused** — the run would sit in a waiting state, and Azure DevOps would notify the designated approvers rather than silently proceeding. A reviewer glancing at the diff or the linked work items before clicking Approve is a second, structurally-enforced chance to catch "wait, why is this feature flag flipped" — not a policy anyone has to remember to follow, but a gate the pipeline mechanically cannot skip past unresolved. The fix the team actually made afterward: create a \`production\` Environment, add a manual Approval requiring sign-off from a tech lead, and require that the \`Deploy\` stage's job be a \`deployment\` job targeting it — closing the gap between "tests passed" and "a human looked at this before it reached customers."`,

  commands: azureDevopsCommands,

  lab: {
    objective:
      "Build a two-stage YAML pipeline (Build then Deploy) where the Deploy stage targets an Environment with a manual Approval gate, and confirm the run genuinely pauses until it's approved.",
    architecture:
      "Azure Repos (or a linked GitHub repo) → azure-pipelines.yml → Azure Pipelines run → Build stage on a Microsoft-hosted agent → Deploy stage as a `deployment` job targeting a `production` Environment with an Approval check.",
    prerequisites: [
      "An Azure DevOps organization and project (the free tier is sufficient) with a Git repo containing a trivial app or even just a placeholder file",
      "Permission in the project to create Environments and configure Approvals (project Administrator or equivalent)",
    ],
    steps: [
      "In Azure Pipelines, create a new pipeline pointed at your repo, and let it generate a starter `azure-pipelines.yml`.",
      "Replace it with a two-stage pipeline: a `Build` stage with a job that runs a simple `script` step (e.g. `echo Building` and `publish` a small file as an artifact named `drop`), and a `Deploy` stage with `dependsOn: Build` containing a `deployment` job.",
      "In the portal, go to Pipelines → Environments, create a new Environment named `production` (no resources need to be added to it for this lab).",
      "On the `production` Environment, add a Check → Approvals, and add yourself (or a teammate) as a required approver.",
      "In the YAML's Deploy stage, set the deployment job's `environment: production`, with a `runOnce` strategy whose `deploy.steps` download the `drop` artifact and run a simple `script` step (e.g. `echo Deploying to production`).",
      "Commit and push the YAML to trigger a run. Confirm the Build stage completes, and the Deploy stage shows as waiting/pending, not running.",
      "Open the run, find the pending Approval, and either approve or reject it — confirm the Deploy stage only executes its steps after you approve, and never runs at all if you reject.",
    ],
    expectedOutput:
      "The pipeline run's timeline clearly shows the Build stage completing, then the Deploy stage entering a paused, waiting-for-approval state — with the actual deployment step's logs showing zero activity until the approval is granted, at which point they execute and complete normally.",
    challenge:
      "Add a second Environment, `staging`, with no approval required, and a `Deploy-Staging` stage that runs automatically right after `Build` — so the pipeline auto-deploys to staging but still requires an explicit human approval before production, all in the same YAML file.",
    solution:
      "This works because Environments are independent, named gate configurations — a `deployment` job targeting `staging` with no checks configured proceeds immediately, while one targeting `production` with an Approval check pauses, even though both are `deployment` jobs in the same pipeline file. The gate lives on the Environment's configuration in the portal, not in the YAML syntax itself, which is exactly why the same YAML shape can have very different real-world behavior for two different Environment targets.",
    interviewTakeaway:
      "Being able to state precisely *where* the approval gate actually lives — on the Environment's configured checks, not as a YAML keyword — is a strong signal in an interview that you've actually built one of these, not just read about it; it also explains why 'add an approval' is a portal/API action on the Environment, not a line you add to the pipeline file.",
  },

  troubleshootingScenarios: [
    {
      id: "no-agent-available",
      title: "Pipeline is stuck queued with 'no agent available' / never starts running",
      symptoms: [
        "The pipeline run sits in a 'Queued' state indefinitely instead of progressing to 'Running'",
        "The job's log (once it eventually starts, or via the queue detail) references waiting for an agent in a specific pool",
        "This started happening after switching a job's `pool` to a self-hosted pool, or after hitting a Microsoft-hosted parallel-job limit",
      ],
      possibleCauses: [
        "A self-hosted agent pool has zero online, idle agents matching the job's required demands (capabilities/tags)",
        "The organization has exhausted its Microsoft-hosted parallel job limit (free tier grants a small number of concurrent jobs; running many pipelines/stages at once queues the rest)",
        "The job's `pool` name is misspelled or refers to a pool that exists in a different project/organization",
        "All self-hosted agents in the pool are currently busy running other jobs and none will free up soon",
      ],
      commands: [
        "Check Organization Settings → Agent Pools → pool → Agents tab for online/offline status",
        "Check Organization Settings → Parallel jobs for current Microsoft-hosted usage/limit",
        "Review the exact `pool:` name in the failing job's YAML against the pool list",
      ],
      rootCause: "Almost always either a genuinely exhausted parallel-job limit (Microsoft-hosted) or every self-hosted agent in the named pool being offline or already busy.",
      fix: "For Microsoft-hosted limits, request a parallel-job increase (free grant for public/open-source projects, or a paid increase) or stagger pipeline concurrency. For self-hosted, bring more agents online, verify agent service status on the host machines, or correct a misspelled pool name in the YAML.",
      prevention: "Monitor self-hosted agent pool health (agent count and online status) as its own alert, and size the Microsoft-hosted parallel-job grant to actual peak concurrent pipeline usage rather than discovering the limit mid-incident.",
    },
    {
      id: "service-connection-auth-failure",
      title: "Pipeline fails at a deployment task with a service connection authentication error",
      symptoms: [
        "A task like `AzureCLI@2` or `AzureWebApp@1` fails immediately with an authentication/authorization error, before it even attempts the actual deployment action",
        "The same service connection worked previously and nobody believes anything was changed",
        "The error message mentions an expired secret, invalid client, or insufficient permissions",
      ],
      possibleCauses: [
        "The underlying service principal's client secret expired (Azure AD app registration secrets have a fixed expiry, commonly 6-24 months, and are easy to forget about)",
        "The service principal's role assignment on the target subscription/resource group was removed or narrowed by an unrelated access-review cleanup",
        "The service connection was scoped to a specific resource group, and the deployment now targets a different or newly created resource group outside that scope",
        "Someone manually edited or recreated the service connection in the portal and didn't re-verify it",
      ],
      commands: [
        "In the portal: Project Settings → Service connections → the connection → Verify",
        "Check the linked Azure AD app registration's Certificates & secrets tab for an expired secret",
        "Check the service principal's role assignments on the target subscription/resource group in the Azure portal",
      ],
      rootCause: "Service connection 'Verify' in the portal directly tests the stored credential against the target system and reports exactly why authentication is failing — expired secret vs. missing role assignment produce distinctly different verify errors.",
      fix: "Rotate/renew the expired secret (or switch to a managed identity/workload identity federation-based connection to eliminate secret expiry entirely), or re-grant the missing role assignment scoped correctly to what the pipeline actually needs to touch.",
      prevention: "Prefer workload identity federation (no stored secret at all) over a client-secret-based service principal where the platform supports it, and if secrets are unavoidable, track their expiry dates with a calendar reminder or an automated pre-expiry alert well before the deadline.",
    },
    {
      id: "variable-group-not-resolving-in-template",
      title: "Variable group values show as literal `$(name)` or empty instead of resolving, inside a template",
      symptoms: [
        "A step's output shows the literal text `$(myVariable)` instead of the expected value",
        "The same variable group works fine in the main pipeline file but not when the same logic is moved into a `template.yml`",
        "No error is thrown — the pipeline just silently uses the wrong (empty or literal) value",
      ],
      possibleCauses: [
        "The `variables: - group: name` reference was declared in the main pipeline but the template file expects the value passed in as a `parameters` entry instead, and nobody wired that through",
        "The variable group reference is scoped to a stage/job that doesn't actually contain the step trying to use it — variable group scope follows normal YAML nesting, it isn't automatically global everywhere",
        "The variable is genuinely a compile-time `parameter` being referenced with runtime `$(name)` syntax instead of `${{ parameters.name }}`, so it's never substituted",
        "The variable group wasn't authorized for use by this specific pipeline (Library → variable group → Pipeline permissions), so the pipeline silently gets no values from it",
      ],
      commands: [
        "Add a temporary debug step: `script: echo $(myVariable)` at the exact scope where it's failing, to see the raw resolved (or unresolved) value",
        "Check Library → variable group → Pipeline permissions to confirm this pipeline is authorized",
        "Compare the exact scope (pipeline-level vs stage-level vs job-level) where the `group:` reference is declared against where it's consumed",
      ],
      rootCause: "Most often either a template.yml expecting the value as an explicit passed-in `parameter` rather than inheriting the calling file's variable group automatically, or a pipeline-authorization gap on the variable group itself.",
      fix: "Either explicitly pass the needed values into the template as `parameters` from the calling YAML, or move the `variables: - group:` declaration to a scope that actually covers where the template's steps run, and authorize the pipeline against the variable group in the Library if it wasn't already.",
      prevention: "Be deliberate about whether a template should receive configuration via `parameters` (explicit, self-documenting, works regardless of the caller's variable groups) versus relying on inherited variables (implicit, breaks if the caller's structure changes) — prefer explicit parameters for anything a template genuinely depends on.",
    },
  ],

  commonMistakes: [
    "Hardcoding secrets (connection strings, API keys, passwords) directly as plain-text pipeline variables in YAML instead of using a secret-flagged variable or a Key Vault-linked Variable Group — plaintext values are visible to anyone with read access to the pipeline definition.",
    "Deploying straight to production with no Environment/Approval gate configured, so a bad merge or an untested change can reach real users within minutes of a push with no structural point where a human could catch it.",
    "Building one giant, unmaintainable YAML file for every pipeline instead of extracting shared logic into `templates`, leading to copy-pasted drift where a fix applied to one team's pipeline never makes it into the other nine copies.",
    "Running self-hosted agents with no cleanup between jobs, letting build artifacts, cached credentials, or state from a previous run leak into (or interfere with) the next job that happens to land on the same machine.",
    "Scoping a single service connection to broad, over-privileged access (e.g. subscription Owner) and reusing it across every environment, instead of narrowly-scoped, per-environment connections that limit blast radius if a pipeline is ever compromised.",
    "Confusing `variables` (runtime, resolved per run) with `parameters` (compile-time, shape the pipeline itself) and being surprised when a `${{ parameters.x }}` reference doesn't behave like a `$(variable)` reference would.",
  ],

  bestPractices: [
    "Keep the pipeline YAML in the same repository as the code it builds and deploys, versioned and reviewed through the same pull request process as any other change.",
    "Require a manual Approval check on every Environment that represents production (or anything customer-facing), so 'tests passed' is never the only gate before real traffic sees a change.",
    "Extract shared build/deploy logic into `templates` referenced by every team's pipeline, so a fix or standard applied once actually reaches everyone instead of living in N drifted copies.",
    "Use Variable Groups linked to Azure Key Vault for anything secret, and scope Service Connections as narrowly as each pipeline actually needs — never one broad connection reused everywhere.",
    "Prefer workload identity federation (no stored client secret) for service connections where the target platform supports it, eliminating an entire class of expiring-secret incidents.",
    "Tag deployed artifacts with an immutable identifier (git SHA or build number) and record it against the Environment's deployment history, so 'what exactly is running in production right now' is always answerable from the run history, not from memory.",
  ],

  relatedConcepts: [
    { label: "CI/CD Fundamentals", href: "/cicd/fundamentals" },
    { label: "Git Fundamentals", href: "/git/fundamentals" },
    { label: "Terraform Fundamentals", href: "/terraform/fundamentals" },
  ],

  interviewQuestions: [
    {
      id: "q-beginner",
      level: "beginner",
      question: "What are the five services included in an Azure DevOps Project, and what does each one do?",
      answer:
        "Boards (work item tracking — epics/features/stories/bugs, backlogs, sprints, Kanban boards), Repos (Git repository hosting with branch policies and pull requests), Pipelines (YAML-defined CI/CD executed by agents), Artifacts (versioned package feeds for npm/NuGet/Maven/pip/Universal Packages), and Test Plans (manual and exploratory test case management). All five live inside a Project, which itself lives inside an Organization.",
    },
    {
      id: "q-intermediate",
      level: "intermediate",
      question: "What problem do Service Connections solve, and why shouldn't a pipeline just embed a service principal's client secret directly as a variable?",
      answer:
        "A Service Connection stores a credential (service principal, PAT, managed identity reference) once, centrally, and lets any authorized pipeline reference it by name so the pipeline YAML itself never contains the actual secret. This means the credential can be rotated or revoked in one place without touching every pipeline that uses it, access can be scoped narrowly per environment, and the secret never appears in a code diff, a YAML review, or a fork's copy of the file — all of which would happen if it were embedded as a plain variable.",
    },
    {
      id: "q-advanced",
      level: "advanced",
      question: "Walk through exactly what Azure DevOps does internally between a `git push` to main and a deployment stage actually pausing for approval.",
      answer:
        "The push fires an event that's checked against the YAML's `trigger` block; if it matches, a run is queued and top-level `variables` are resolved (including live values from any referenced Variable Groups/Key Vault). The service builds a dependency graph from each stage's `dependsOn`, then for each stage whose dependencies are satisfied, requests an agent from the specified pool, runs that job's steps/tasks in order on that agent, and tears the agent down afterward (for Microsoft-hosted) — anything needed later must be explicitly published as an artifact. When a `deployment` job targeting an Environment is reached, the service checks every configured check on that Environment (e.g. a manual Approval) before executing a single step in that job; if a check is pending, the run genuinely pauses in a waiting state until it's approved, rejected, or times out.",
    },
    {
      id: "q-scenario",
      level: "scenario",
      question: "A variable group's values resolve correctly in the main pipeline file but show up as unresolved literal text inside a template.yml the pipeline references. How do you debug and fix this?",
      answer:
        "First confirm the variable group is actually authorized for this specific pipeline under Library → variable group → Pipeline permissions — a silent authorization gap looks identical to a resolution failure. Then check scope: a `variables: - group:` declaration only covers the YAML scope it's nested in, so if the template's steps run in a job/stage the declaration doesn't cover, it won't resolve there either. If the template was actually designed to receive configuration explicitly, the fix is to pass the needed values in as `parameters` from the calling file rather than relying on the group to be implicitly inherited — explicit parameters are also more maintainable since the template's dependencies are visible at its own definition instead of hidden in whatever variable groups a caller happens to have declared.",
    },
    {
      id: "q-senior",
      level: "senior",
      question: "You're standardizing CI/CD across 40 microservice teams on Azure DevOps. How do you prevent both pipeline-definition drift and secret sprawl at that scale?",
      answer:
        "Ship one or a small number of centrally maintained YAML `templates` (build, test, deploy patterns per stack) that every team's pipeline extends with `- template:` rather than letting each team hand-roll its own — a fix or new required step applied to the template reaches all 40 teams on their next run, instead of requiring 40 individual PRs. Centralize secrets in a small number of Key Vault-linked Variable Groups scoped per environment (not per team), with narrowly-scoped Service Connections per environment rather than broad, shared, over-privileged ones — prefer workload identity federation so there's no client secret to rotate or leak at all. Require a manual Approval check on every production Environment as a non-negotiable platform standard, enforced by only the platform team having permission to create/modify Environments, so no individual team pipeline can quietly ship without a gate. Finally, treat the templates and shared Library assets themselves as versioned, reviewed infrastructure — changes to them go through the same PR review as any other code, since they now sit on the critical path for every team's deployments.",
    },
  ],

  quickRecall: `Azure DevOps structure:
Organization
  └─ Project
       ├─ Boards     (work items, backlog, sprints)
       ├─ Repos      (Git hosting, branch policies, PRs)
       ├─ Pipelines  (YAML CI/CD)
       ├─ Artifacts  (package feeds)
       └─ Test Plans (manual/exploratory testing)

Pipeline run path:
push/PR → trigger/pr match → run queued → variables resolved (Variable Groups/Key Vault)
      → stage dependency graph (dependsOn) built
      → per stage: agent requested from pool → job's steps/tasks run in order → agent torn down
      → publish/download move artifacts between stages
      → deployment job hits Environment → Approval check → PAUSED until approved
      → deploy steps run → recorded in Environment history

variables = runtime, $(name), can change per run
parameters = compile-time, \${{ }}, can change pipeline SHAPE
templates = shared reusable YAML, referenced with parameters
Service Connection = stored credential, referenced by name, never in YAML
Microsoft-hosted agent = ephemeral VM, no private network access, capped minutes
Self-hosted agent = persistent machine, needed for private network/custom tools/cost at scale`,

  selfCheck: [
    {
      id: "sc-1",
      question: "A `Deploy` stage's `deployment` job targets an Environment named `production` that has a manual Approval check configured. What happens when the run reaches that stage?",
      options: [
        { text: "The stage's steps start running immediately, and the approval is just logged for audit purposes afterward", correct: false, explanation: "Incorrect — a configured Approval check is enforced before execution, not logged after the fact; the whole point of the check is to block the steps from running at all until it's satisfied." },
        { text: "The run pauses in a genuinely waiting state, and no step in that job executes until an approver approves (or the check is rejected/times out)", correct: true, explanation: "Correct — Environment checks like Approval gate the deployment job's execution entirely; the pipeline is truly blocked, not just displaying a warning, until the check resolves." },
        { text: "The stage is skipped automatically since no explicit approver was named directly in the YAML", correct: false, explanation: "Incorrect — approvers are configured on the Environment's check in the portal, not in the YAML file itself, and the stage waits for that configured approval rather than being skipped." },
      ],
    },
    {
      id: "sc-2",
      question: "In Azure Pipelines YAML, what's the key practical difference between `variables` and `parameters`?",
      options: [
        { text: "There is no real difference — they're two names for the same runtime substitution mechanism", correct: false, explanation: "Incorrect — they resolve at different times and are used for different purposes; conflating them leads to surprises like a `${{ parameters.x }}` reference not behaving like `$(variable)`." },
        { text: "`variables` are resolved at run time and can differ between runs of the same YAML; `parameters` are resolved at compile time and can change the pipeline's actual structure", correct: true, explanation: "Correct — variables use `$(name)` and are resolved as the run executes (including live Variable Group/Key Vault values); parameters use `${{ parameters.name }}` and are substituted before the pipeline even starts running, so they can add/remove/alter stages, jobs, or templates entirely." },
        { text: "`parameters` can only hold secret values, while `variables` can only hold non-secret values", correct: false, explanation: "Incorrect — secrecy is an orthogonal property (a variable can be flagged secret and masked in logs); the variables-vs-parameters distinction is about when they resolve and what they can affect, not about secrecy." },
      ],
    },
  ],

  flashcards: [
    { id: "fc-1", front: "What are the five services inside an Azure DevOps Project?", back: "Boards (work tracking), Repos (Git hosting), Pipelines (CI/CD), Artifacts (package feeds), and Test Plans (manual/exploratory testing) — all scoped within a Project, which lives inside an Organization." },
    { id: "fc-2", front: "Why does a pipeline reference a Service Connection by name instead of embedding a service principal's secret directly?", back: "So the credential is stored and rotated in one central place, scoped as narrowly as needed, and never appears in the YAML file itself — meaning it's never visible in a code diff, a review, or a forked copy of the pipeline." },
    { id: "fc-3", front: "When do you need a self-hosted agent instead of a Microsoft-hosted one?", back: "When the deployment target is on a private network the public internet can't reach, when you need custom/heavyweight/licensed tooling pre-installed, or when your pipeline minute volume is high enough that a self-hosted machine's fixed cost beats Microsoft-hosted per-minute billing." },
    { id: "fc-4", front: "Where does the actual 'gate' for a manual Approval before production live — in the YAML, or somewhere else?", back: "On the target Environment's configured checks in the portal (Pipelines → Environments → Environment → Checks), not as a keyword in the YAML file. A `deployment` job just declares which Environment it targets; the Environment's own configuration determines whether execution pauses for approval." },
  ],
};
