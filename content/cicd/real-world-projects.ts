import type { Chapter, CommandEntry } from "../schema";

const realWorldProjectCommands: CommandEntry[] = [
  {
    id: "az-acr-build",
    command: "az acr build",
    syntax: "az acr build --registry <registryName> --image <repo:tag> .",
    description:
      "Builds a Docker image directly inside Azure Container Registry (no local Docker daemon needed on the build agent) and pushes the resulting image to that same registry in one step.",
    example: "$ az acr build --registry acrstudyapp --image python-app:a1b2c3d .\nQueued a build with ID: ca3\nRun ID: ca3 was successful after 42s",
    devOpsUseCase: "Running the Docker build/push step of Project 1 or Project 2's pipeline without needing a Docker-in-Docker setup on the CI agent.",
    productionUseCase: "Teams whose CI agents are locked down (no privileged Docker socket access) use `az acr build` so the registry itself performs the build in an isolated, managed environment.",
    commonMistake: "Tagging the image with a mutable tag like `latest` instead of the git SHA, making it impossible to trace which exact commit produced the image running on the VM or in AKS.",
    interviewQuestion: "Why might a pipeline use `az acr build` instead of `docker build` + `docker push` as two separate steps?",
  },
  {
    id: "az-vm-run-command-invoke",
    command: "az vm run-command invoke",
    syntax: "az vm run-command invoke --resource-group <rg> --name <vmName> --command-id RunShellScript --scripts '<script>'",
    description:
      "Executes an arbitrary shell script on an Azure VM remotely through the Azure VM Agent extension, without an interactive SSH session — used in Project 1's deploy stage to pull and restart the container.",
    example: "$ az vm run-command invoke --resource-group rg-studyapp --name vm-python-app --command-id RunShellScript --scripts \"docker pull acrstudyapp.azurecr.io/python-app:a1b2c3d && docker stop app || true && docker rm app || true && docker run -d --name app -p 80:8000 acrstudyapp.azurecr.io/python-app:a1b2c3d\"\n{\n  \"value\": [ { \"code\": \"ProvisioningState/succeeded\", \"message\": \"Enable succeeded\" } ]\n}",
    devOpsUseCase: "The deploy stage of a Project 1-style pipeline, run non-interactively from a Microsoft-hosted or self-hosted pipeline agent instead of maintaining SSH keys.",
    productionUseCase: "Single-VM or small-fleet deployments where a full orchestrator is overkill still need a scripted, auditable, non-interactive deploy path rather than a person SSHing in by hand.",
    commonMistake: "Forgetting to stop/remove the previous container by the same name first, so the second deploy fails with a 'container name already in use' error.",
    interviewQuestion: "How would you deploy a new container image to a single Azure VM from a pipeline without SSHing in manually or keeping long-lived SSH keys in the pipeline?",
  },
  {
    id: "az-aks-get-credentials",
    command: "az aks get-credentials",
    syntax: "az aks get-credentials --resource-group <rg> --name <clusterName> --overwrite-existing",
    description:
      "Downloads the AKS cluster's kubeconfig and merges it into the local/pipeline agent's kubeconfig so subsequent kubectl commands target that cluster.",
    example: "$ az aks get-credentials --resource-group rg-studyapp --name aks-studyapp --overwrite-existing\nMerged \"aks-studyapp\" as current context in /root/.kube/config",
    devOpsUseCase: "The first step of Project 2 and Project 4's deploy stage, run inside the pipeline before any kubectl apply so the pipeline agent can reach the right cluster.",
    productionUseCase: "Pipeline deploy stages authenticate as a scoped service connection/managed identity and fetch fresh, short-lived cluster credentials at run time rather than storing a static kubeconfig as a pipeline secret.",
    commonMistake: "Caching a kubeconfig from a previous run instead of re-fetching credentials every deploy, so a rotated cluster certificate or changed context silently causes deploys to fail or target the wrong cluster.",
    interviewQuestion: "Why does a pipeline re-fetch AKS credentials on every run instead of storing a kubeconfig once as a secret?",
  },
];

export const cicdRealWorldProjects: Chapter = {
  id: "cicd-real-world-projects",
  slug: "real-world-projects",
  categoryId: "cicd",
  title: "CI/CD Real-World Projects",
  commands: realWorldProjectCommands,
  description:
    "Four concrete, increasingly complex end-to-end CI/CD project walkthroughs on Azure — from a single Python app deployed to a VM, through a containerized AKS deployment, through Terraform-managed infrastructure with an approval gate, up to a full production-style platform wired into Prometheus, Grafana, and on-call alerting.",

  summary:
    "This chapter is four real projects of increasing complexity, not four more paragraphs of pipeline theory: Project 1 deploys a Python app to a single Azure VM through Docker and ACR; Project 2 takes a containerized app all the way to AKS; Project 3 adds Terraform with a mandatory human approval gate between plan and apply; and Project 4 stitches everything together into a full production-style platform where a single commit provisions infrastructure, ships the application, and is watched end-to-end by Prometheus, Grafana, and an SRE on call. Each project is a rung on a ladder — the limitations you hit at the end of one project are exactly the reason the next one exists.",

  whyItExists: `Interviewers almost never ask "define Continuous Integration" in a senior or scenario round — they ask "walk me through how you'd design a CI/CD pipeline for this service," and expect you to reason about a complete, concrete system: what triggers it, what stages exist and why, where the risky steps are gated, and what happens when something in production goes wrong. Knowing the abstract stage list (build, test, package, deploy) is necessary but not sufficient to answer that question convincingly — you need to have actually reasoned through a full system at least a few times so the shape of a real answer is already in your head rather than something you're inventing live under pressure.

Real production pipelines are also never abstract stage lists in practice — they are these exact patterns, composed. A team running Kubernetes on Azure is, in practice, running some variant of Project 2 or Project 4 from this chapter, whether or not anyone calls it that. A team managing its own cloud infrastructure as code is running some variant of Project 3. Studying the CI/CD Fundamentals chapter's stage-by-stage theory tells you *what a pipeline stage is*; walking through these four projects tells you *what a pipeline actually looks like when it exists to ship something real* — including the parts that theory tends to skip over, like what happens when a VM already has a container running under the same name, or why a Terraform pipeline needs a human to read a diff before anything is allowed to apply.`,

  simpleExplanation: `**Simple:** Think of these four projects as a video game with increasing difficulty levels. Level 1: put one app on one machine and keep it running — simple, but if that machine dies, everything dies with it. Level 2: put the app in a cluster that can restart it, scale it, and route traffic to it automatically. Level 3: don't just manage the app anymore — manage the actual servers and networking underneath it as code too, with a safety check before any change to real infrastructure is allowed to happen. Level 4: connect all of it together and add eyes on it — so when something breaks at 3am, a human gets paged with enough information to fix it, instead of a customer finding out first.

**Engineer:** **Project 1** (Python app → Azure Pipeline → Docker Build → ACR → Azure VM) is the simplest possible real deployment: one pipeline, one registry, one VM, no orchestration. **Project 2** (containerized app → Azure DevOps → Docker → ACR → AKS) replaces the single VM with a Kubernetes cluster, trading manual scaling and a single point of failure for a scheduler that handles rolling updates, self-healing, and horizontal scaling. **Project 3** (Terraform + Azure DevOps: Git → Terraform Validate → Terraform Plan → Approval → Terraform Apply → Azure Infrastructure) shifts from deploying an *application* to deploying the *infrastructure the application runs on*, as version-controlled code, with an explicit human approval gate between seeing the plan and applying it. **Project 4** (Developer → Azure Repos → Azure Pipeline → Terraform → Azure Infrastructure → ACR → AKS → Ingress → Application → Prometheus → Grafana → Alert → SRE) is all three previous projects combined into one platform, plus the observability and incident-response loop that turns "the app is running" into "we'd actually know if it stopped working correctly."`,

  underTheHood: `**Project 1 — Python application: Git → Azure Pipeline → Docker Build → ACR → Azure VM**

This is the project to reach for when the honest answer to "do we need Kubernetes for this" is no — a small internal tool, a single-instance API, a batch job runner. The whole point is: one pipeline, one image, one VM, nothing fancier.

Plain-text flow diagram for Project 1:

  Developer
      |
      v
  Git Push  (Azure Repos)
      |
      v
  Azure Pipeline triggers on push to main
      |
      v
  STAGE: Build          -> checkout code, set up Python, pip install -r requirements.txt, run pytest
      |
      v
  STAGE: Docker Build    -> docker build -t python-app:<gitSHA> .
      |
      v
  STAGE: Push to ACR     -> az acr login, docker push acrname.azurecr.io/python-app:<gitSHA>
      |
      v
  STAGE: Deploy to VM    -> az vm run-command invoke: docker pull <new tag>, stop/remove old container, docker run new container
      |
      v
  Azure VM (single instance) now serving traffic

Stage by stage, what the pipeline YAML skeleton looks like:

- **Build stage** — checks out the repo, installs a pinned Python version, runs \`pip install -r requirements.txt\`, and runs the test suite (\`pytest\`). This stage's pass/fail gate is simple: any failing test or a non-zero install exit code stops the pipeline here — nothing downstream (no image is built) if the code itself isn't verified to work.
- **Docker Build stage** — runs \`docker build\`, tagging the resulting image with the git SHA (never \`latest\`), producing an image that bundles the already-tested application code with its runtime.
- **Push stage** — authenticates to Azure Container Registry (via a service connection/managed identity, not a static username/password baked into the YAML) and pushes the tagged image. The gate here is simply "did the push succeed" — a failed push (auth expired, network blip, registry quota) stops the pipeline before anything is deployed.
- **Deploy stage** — reaches the target Azure VM (via the Azure VM run-command extension, or SSH with a pipeline-managed key) and runs a short script: pull the new image, stop and remove any existing container with the same name, then run the new container. This is the stage most people get wrong the first time — see the troubleshooting scenarios below for exactly why skipping the "stop and remove the old container" step breaks the second deploy, not the first.

What's simple — and limited — about this approach: there's no orchestration layer at all. If the VM crashes, reboots, or runs out of disk, nothing automatically restarts the container or reschedules it elsewhere — a human has to notice and intervene. Scaling means manually provisioning a second VM and manually figuring out how traffic gets split across both, there's no built-in load balancing or self-healing, and the single VM is a single point of failure for the entire application. Project 1 is a completely legitimate choice for a genuinely small, low-traffic, non-critical service — but the moment uptime or scale actually matters, these limitations are exactly why Project 2 exists.`,

  architecture: {
    type: "flow",
    direction: "vertical",
    caption: "Project 4 — the complete production-style platform, commit to on-call alert",
    nodes: [
      {
        id: "developer",
        label: "Developer",
        description: "Writes code and infrastructure changes (application code plus Terraform files) locally and pushes a commit. Both the app and the infrastructure it runs on live in version control together.",
      },
      {
        id: "azure-repos",
        label: "Azure Repos",
        description: "Hosts the Git repository; a push or completed pull request to the tracked branch fires the pipeline trigger with the exact commit SHA.",
      },
      {
        id: "azure-pipeline",
        label: "Azure Pipeline",
        description: "Orchestrates the whole run as multiple stages/jobs — some managing infrastructure via Terraform, others building and deploying the application — sharing the same triggering commit.",
      },
      {
        id: "terraform",
        label: "Terraform",
        description: "Runs validate, then plan, then (after human approval) apply, to provision or update the underlying Azure infrastructure the application depends on as version-controlled code rather than manual portal clicks.",
      },
      {
        id: "azure-infra",
        label: "Azure Infrastructure",
        description: "The actual provisioned resources — resource group, virtual network, AKS cluster, ACR instance, managed identities, and role assignments — created/updated by the Terraform apply step.",
      },
      {
        id: "acr",
        label: "ACR",
        description: "Azure Container Registry stores the freshly built, immutably-tagged application image, which AKS's kubelet identity has been granted AcrPull access to (via Terraform-managed role assignment).",
      },
      {
        id: "aks",
        label: "AKS",
        description: "The Kubernetes cluster pulls the new image and rolls it out using a rolling update strategy, restarting or rescheduling failed pods automatically — the self-healing and scaling Project 1 lacked.",
      },
      {
        id: "ingress",
        label: "Ingress",
        description: "Routes external traffic into the cluster to the correct service based on hostname/path, terminating TLS and providing a single stable entry point instead of exposing pods directly.",
      },
      {
        id: "application",
        label: "Application",
        description: "The running workload itself, now serving real user traffic and exposing a metrics endpoint for scraping.",
      },
      {
        id: "prometheus",
        label: "Prometheus",
        description: "Continuously scrapes the application's and cluster's metrics endpoints, storing time-series data and evaluating alerting rules against it.",
      },
      {
        id: "grafana",
        label: "Grafana",
        description: "Visualizes the metrics Prometheus collected as dashboards, giving engineers a human-readable view of latency, error rate, and resource usage over time.",
      },
      {
        id: "alert",
        label: "Alert",
        description: "A Prometheus alerting rule crosses its threshold (e.g. error rate or latency sustained above a limit) and fires, routing through an alert manager to a paging system.",
      },
      {
        id: "sre",
        label: "SRE",
        description: "Gets paged with the alert, uses the Grafana dashboards and underlying metrics/logs to diagnose the issue, and — if needed — rolls back the exact immutable image/infrastructure change that caused it.",
      },
    ],
  },

  howItWorks: `**Project 2 — Containerized application: Git → Azure DevOps → Docker → ACR → AKS**

Plain-text flow diagram for Project 2:

  Developer
      |
      v
  Git Push  (Azure Repos)
      |
      v
  Azure DevOps Pipeline triggers
      |
      v
  STAGE: Build & Test    -> install deps, run unit/integration tests
      |
      v
  STAGE: Docker Build    -> docker build -t app:<gitSHA> .
      |
      v
  STAGE: Push to ACR     -> docker push acrname.azurecr.io/app:<gitSHA>
      |
      v
  STAGE: Deploy to AKS   -> az aks get-credentials, kubectl set image / apply manifest referencing new tag
      |
      v
  AKS rolls out new pods (rolling update), old pods drained only once new ones are healthy
      |
      v
  Kubernetes Service / Ingress routes traffic to the new pods

This keeps the same build → test → docker build → push stages as Project 1, but the deploy stage is fundamentally different in kind, not just in target. Instead of scripting "SSH in and restart a container," the deploy stage authenticates to the AKS cluster (\`az aks get-credentials\`) and updates a Kubernetes Deployment manifest to reference the new image tag, then applies it — Kubernetes itself handles rolling the new pods in and the old ones out, restarting any pod that crashes, and can horizontally scale the number of replicas. The pass/fail gate for this stage is the rollout status itself: the pipeline should wait on (e.g. \`kubectl rollout status\`) the deployment and fail the stage if the rollout doesn't reach a healthy state within a timeout, rather than declaring success the instant \`kubectl apply\` returns.

This solves every structural limitation Project 1 had: no single point of failure (multiple pod replicas across nodes), self-healing (Kubernetes restarts crashed pods automatically), and horizontal scaling is a replica count, not a manual VM provisioning exercise. What it does *not* solve is how the AKS cluster itself, the ACR instance, the networking, and the identity/role wiring between them got created in the first place — in a mature setup, none of that should be a manual "someone clicked through the Azure portal once" exercise, which is exactly the gap Project 3 closes.

**Project 3 — Terraform + Azure DevOps: Git → Terraform Validate → Terraform Plan → Approval → Terraform Apply → Azure Infrastructure**

Plain-text flow diagram for Project 3:

  Developer
      |
      v
  Git Push  (.tf files describing Azure infrastructure)
      |
      v
  Azure DevOps Pipeline triggers
      |
      v
  STAGE: Terraform Validate  -> terraform validate  (syntax/schema check, no credentials or state needed)
      |
      v
  STAGE: Terraform Plan      -> terraform plan -out=tfplan  (shows exact add/change/destroy diff against real state)
      |
      v
  GATE: Manual Approval      -> a human reviews the plan output before anything is allowed to proceed
      |
      v
  STAGE: Terraform Apply     -> terraform apply tfplan  (applies the EXACT reviewed plan, not a freshly recomputed one)
      |
      v
  Azure Infrastructure created/updated (resource groups, networking, AKS, ACR, identities, role assignments)

Why "terraform plan" runs as its own pipeline stage before an approval gate, specifically: \`terraform plan\` is the only place a human (or an automated policy check) can see the *exact* diff — precisely which resources will be created, changed in place, or destroyed — before any of it actually happens against real infrastructure. Placing a mandatory approval gate right after the plan stage and right before the apply stage means nothing touches real Azure resources until a person has read that exact diff and explicitly signed off on it. This is the infrastructure equivalent of a code review gate, and it exists for the same reason: a plan that shows "1 to add, 0 to change, 1 to destroy" when the author only expected an addition is a chance to catch a mistake (e.g. a resource being unintentionally replaced due to a changed immutable attribute) before it deletes something in production, not after.

What \`terraform validate\` catches that \`terraform plan\` doesn't: \`terraform validate\` checks the configuration's internal syntax and schema correctness (is the HCL well-formed, are required arguments present, are types correct) without needing any provider credentials, network access, or access to the real state file at all — it can run instantly, in isolation, even offline. \`terraform plan\` goes much further and requires exactly what \`validate\` doesn't: authenticated provider access and the current state, because it has to compare the configuration against what's *actually* deployed right now to compute a real diff. Running validate first is a fast, cheap, credential-free gate that catches trivial mistakes (a typo'd argument name, a missing required field) in seconds, so the pipeline doesn't burn time authenticating to Azure and computing a full plan for a configuration that wouldn't even parse.

A critical detail this project setup depends on: the apply stage should apply the *saved plan file* (\`tfplan\`) produced by the plan stage, not re-run \`terraform plan\` and apply its fresh output. If apply recomputed the plan itself, the diff a human approved and the diff that actually gets applied could differ if real infrastructure changed in between (someone else's manual change, a race with another pipeline run) — applying the exact saved plan file is what guarantees the approved diff and the applied diff are provably the same thing.`,

  realWorldExample: `**Project 4 — the complete production-style platform, end to end.**

A developer commits a change that touches both the application code and a Terraform file (say, they're adding a new environment variable that requires a new Azure Key Vault secret reference). That commit lands in Azure Repos and triggers a single Azure Pipeline with parallel concerns inside it: an infrastructure track and an application track, both keyed off the same commit SHA.

On the infrastructure track: \`terraform validate\` runs first as a cheap, credential-free syntax/schema check, then \`terraform plan\` produces a diff against the real Azure state showing exactly what the new Key Vault reference will add or change, then the pipeline pauses at a mandatory manual approval gate — an SRE or platform engineer reads the plan, confirms it only adds the expected resource and doesn't unexpectedly touch anything else, and approves it. Only then does \`terraform apply\` run against the exact approved plan file, updating the real Azure infrastructure (the AKS cluster's configuration, networking, identity/role assignments including the AcrPull role that lets the AKS kubelet identity pull from ACR — see the troubleshooting section for what happens when that role assignment is missing or drifts).

On the application track, running against that same commit: the app is built, tested, packaged into a Docker image tagged with the git SHA, and pushed to ACR. Once both tracks succeed, the deploy stage authenticates to AKS and rolls out the new image as a Deployment update; Kubernetes performs a rolling update, replacing pods gradually and only removing old healthy pods once new ones pass their readiness checks. An Ingress controller in front of the cluster routes real external traffic to the new pods based on hostname/path, terminating TLS at the edge rather than exposing pods directly.

Once the new version is live and receiving traffic, it doesn't just run silently — Prometheus continuously scrapes its \`/metrics\` endpoint (request rate, error rate, latency histograms, resource usage) alongside cluster-level metrics from AKS itself, and Grafana turns that time-series data into dashboards an engineer can actually read at a glance. A Prometheus alerting rule is watching the same data for a specific bad condition — say, HTTP 5xx rate sustained above a threshold for five minutes — and when that condition is met, the alert fires and routes through an alert manager to a paging system. An SRE gets paged, pulls up the relevant Grafana dashboard to see exactly when the error rate started climbing, cross-references that timestamp against the deployment history (which commit/image tag went out and when), and if the new release is the cause, rolls back to the previous known-good image tag — the same immutable-artifact rollback principle from the CI/CD Fundamentals chapter, just now happening inside a fully observable system instead of a black box.

This ties directly back to the monitoring and SRE material elsewhere on this site: the CI/CD pipeline is what got the change safely into production in the first place (with Terraform's plan-then-approve gate protecting the infrastructure underneath it), but it's the monitoring chapter's Prometheus/Grafana stack and the SRE chapter's alerting/on-call/incident-response practices that close the loop — turning "we shipped it" into "we would actually know, within minutes, if shipping it made things worse."`,

  lab: {
    objective:
      "Sketch the full pipeline stages (as YAML, on paper or in a text file) for Project 3 — Terraform-managed Azure infrastructure with a mandatory approval gate — for a small sample setup (e.g. a resource group, an AKS cluster, and an ACR instance), including the explicit pass/fail gate for every stage.",
    architecture:
      "Git repository containing .tf files → Azure Pipeline with staged jobs (validate, plan, manual approval environment, apply) → Azure subscription (can be a free/sandbox subscription or purely a design exercise with no real apply).",
    prerequisites: [
      "Basic familiarity with Terraform syntax (resource blocks, providers, state) — see the Terraform Fundamentals chapter if this is new",
      "Basic familiarity with Azure Pipelines YAML stages/jobs/environments — see the Azure DevOps Fundamentals chapter for the syntax mechanics",
      "No live Azure subscription is strictly required to complete the design exercise, though applying against a free-tier sandbox subscription is a good stretch goal",
    ],
    steps: [
      "List the Azure resources this sample setup needs (resource group, AKS cluster, ACR instance, and the AcrPull role assignment connecting AKS's kubelet identity to the ACR instance) and write minimal Terraform resource blocks for each.",
      "Write a pipeline stage that runs `terraform validate` and define its pass/fail gate: any syntax or schema error fails the stage immediately, before any credentials are used.",
      "Write a pipeline stage that runs `terraform plan -out=tfplan` and publishes the plan output as a reviewable artifact; define its gate as 'plan command must exit zero and produce a plan file' — not 'zero changes,' since a plan showing real changes is the expected, healthy case.",
      "Define an Azure DevOps Environment with a manual approval check, and place it explicitly between the plan stage and the apply stage — write down who is allowed to approve it and what they're expected to check in the plan output before approving.",
      "Write the apply stage so it explicitly applies the saved plan file (tfplan) from the plan stage rather than recomputing a fresh plan, and explain in writing why that distinction matters.",
      "Add a final verification stage after apply that confirms the AcrPull role assignment actually exists (e.g. by querying it), so a broken cross-resource wiring is caught by the pipeline itself rather than discovered later when AKS fails to pull an image.",
    ],
    expectedOutput:
      "A YAML pipeline definition with four clearly separated stages (validate, plan, approval gate, apply) plus a verification stage, each with an explicitly written pass/fail gate, and a short written justification for why the approval gate sits specifically between plan and apply rather than anywhere else.",
    challenge:
      "Extend the design so the plan stage posts a summary of the diff (resources to add/change/destroy) as a comment on the triggering pull request, so reviewers can see the infrastructure impact of a change without leaving the PR — and describe what should happen if a second, conflicting pipeline run tries to apply while the first run's plan is still awaiting approval.",
    solution:
      "A complete answer keeps validate credential-free and first, treats a non-empty plan diff as normal (not a failure), places the approval gate strictly between plan and apply so a human always reviews the exact diff before it can touch real infrastructure, applies the saved plan file rather than a freshly recomputed one so the approved and applied diffs are provably identical, and either serializes pipeline runs against the same state (so a second run's plan is computed against the first run's already-applied changes, or is blocked/queued until the first completes) rather than allowing two applies to race against the same Terraform state.",
    interviewTakeaway:
      "Being able to explain precisely why the approval gate sits between plan and apply — and why apply must use the saved plan file, not a fresh one — is one of the clearest ways to demonstrate real Terraform-in-CI experience versus having only read about it.",
  },

  troubleshootingScenarios: [
    {
      id: "acr-push-ok-aks-pull-fails",
      title: "Pipeline can push images to ACR, but AKS can't pull them",
      symptoms: [
        "The pipeline's push-to-ACR stage completes successfully every time",
        "Pods in AKS referencing the new image get stuck in ImagePullBackOff or ErrImagePull",
        "`kubectl describe pod` shows an authentication/authorization error when pulling from the registry, not a 'image not found' error",
      ],
      possibleCauses: [
        "The AKS cluster's kubelet managed identity was never granted the AcrPull role on the ACR instance (common when ACR and AKS were created separately, by different people, or at different times)",
        "AKS was attached to a different ACR instance than the one the pipeline is actually pushing to (a naming/environment mismatch between pipeline variables and the cluster's actual configuration)",
        "The AcrPull role assignment exists but was scoped to the wrong resource (e.g. assigned on a resource group the ACR isn't actually in)",
      ],
      commands: [
        "az aks check-acr --name <clusterName> --resource-group <rg> --acr <acrName>",
        "az role assignment list --assignee <kubeletIdentityObjectId> --scope <acrResourceId>",
      ],
      rootCause: "The pipeline's credentials (a service connection/service principal) are separate from the AKS cluster's own runtime identity (the kubelet identity) — successfully pushing an image only proves the pipeline's identity has write access; it says nothing about whether the cluster's own identity has been granted read (AcrPull) access.",
      fix: "Grant the AKS kubelet identity the AcrPull role on the ACR instance (either via `az aks update --attach-acr` for a straightforward attach, or as an explicit Terraform azurerm_role_assignment resource in Project 3/4-style pipelines so it's version-controlled and reapplied automatically if it ever drifts).",
      prevention: "Manage the AcrPull role assignment as part of the same Terraform configuration that provisions both the AKS cluster and the ACR instance, and add a pipeline verification step after apply that confirms the role assignment actually exists, rather than discovering the gap only when the first deployment tries to pull an image.",
    },
    {
      id: "terraform-apply-works-locally-fails-in-ci",
      title: "terraform apply works when run locally but fails in the Azure DevOps pipeline",
      symptoms: [
        "A developer runs `terraform plan`/`apply` on their own machine successfully",
        "The exact same configuration fails in the pipeline's apply stage with an authentication or authorization error",
        "The error mentions an invalid client secret, an expired token, or insufficient permissions on the service principal",
      ],
      possibleCauses: [
        "The Azure DevOps service connection backing the pipeline's Terraform stage uses a service principal whose client secret has expired (a common oversight since service principal secrets typically have a fixed expiry, unlike a developer's interactively-refreshed `az login` session)",
        "The service connection's service principal was granted access to a different subscription or resource group than the one the Terraform configuration actually targets",
        "The developer's local Terraform run is using their own elevated personal Azure AD permissions, which are broader than the intentionally scoped-down service principal the pipeline uses",
      ],
      commands: [
        "az ad sp credential list --id <servicePrincipalAppId>",
        "az role assignment list --assignee <servicePrincipalAppId>",
      ],
      rootCause: "A developer's local Terraform session authenticates through their own interactive Azure AD login (which silently re-authenticates and typically carries broad personal permissions), while the pipeline authenticates as a distinct service principal with its own separate credential lifecycle and intentionally narrower role assignments — 'it works for me locally' proves the configuration is valid, not that the pipeline's identity can actually apply it.",
      fix: "Rotate the expired service principal secret (or switch the service connection to a workload identity federation credential that doesn't expire the same way), and explicitly grant that service principal the specific roles the Terraform configuration needs on the specific scope it targets, rather than assuming it inherits a developer's access.",
      prevention: "Track service principal credential expiry with an alert well before it lapses (or move to workload identity federation to remove expiring secrets from the equation entirely), and always test a new Terraform configuration's permissions against the actual pipeline service connection's scope, not just a developer's personal, more permissive login.",
    },
    {
      id: "vm-deploy-second-release-fails",
      title: "A Project-1-style VM deploy works for the first release but fails on the second",
      symptoms: [
        "The very first deployment to the Azure VM succeeds and the app runs correctly",
        "The second (and every subsequent) deployment fails during the deploy stage",
        "The error from Docker specifically complains that a container with that name already exists / is already in use",
      ],
      possibleCauses: [
        "The deploy script only runs `docker run` for the new image and never stops/removes the previously running container with the same name first",
        "The deploy script assumes the VM starts from a clean state every time, which is true for infrastructure provisioning but not for a long-lived VM being redeployed to repeatedly",
      ],
      commands: [
        "az vm run-command invoke --resource-group <rg> --name <vm> --command-id RunShellScript --scripts 'docker ps -a'",
      ],
      rootCause: "Unlike a fresh AKS pod rollout (where Kubernetes itself manages replacing old pods with new ones), a single-VM deploy script has to explicitly manage the lifecycle of the previous container itself — the first deploy has no prior container to conflict with, so the missing cleanup step is invisible until the second deploy tries to reuse the same container name.",
      fix: "Add explicit `docker stop <name> || true` and `docker rm <name> || true` steps before the `docker run` step in the deploy script, so the script is idempotent and safe to run repeatedly regardless of whether a previous container exists.",
      prevention: "Treat every deploy script as if it will run against a VM that already has the previous version running (because after the first release, it always will), and test the deploy stage by running it at least twice in a row during pipeline design, not just once.",
    },
    {
      id: "terraform-plan-shows-unexpected-destroy",
      title: "terraform plan shows a resource being destroyed and recreated when only a minor change was intended",
      symptoms: [
        "A small, seemingly cosmetic change to a Terraform resource (e.g. a tag or a name) produces a plan showing that resource will be destroyed and a new one created, instead of updated in place",
        "The approval-gate reviewer almost approves it without noticing, since the change in the .tf file looks trivial",
      ],
      possibleCauses: [
        "The changed attribute is one Azure's provider marks as ForceNew (immutable after creation) for that resource type, so any change to it can only be achieved by destroy-then-recreate, not an in-place update",
        "The reviewer is reading the .tf file diff instead of the actual `terraform plan` diff, which is exactly the gap the plan-then-approve gate exists to close",
      ],
      commands: ["terraform plan -out=tfplan", "terraform show tfplan"],
      rootCause: "Not every attribute on an Azure resource can be updated in place — some are immutable by the provider's design, and changing them is only representable as destroy-and-recreate, which can mean real downtime or data loss depending on the resource.",
      fix: "Read the actual `terraform plan` output (not just the source diff) before approving, specifically checking for any resource marked for destruction that wasn't intentionally meant to be destroyed, and if an in-place update is required but not possible, plan a deliberate migration (e.g. create the replacement resource first, migrate traffic/data, then remove the old one) instead of letting a routine apply silently take the resource down.",
      prevention: "Make 'read the plan, not just the diff' an explicit, written expectation for anyone with approval-gate authority, and flag any resource marked ForceNew in code review comments so a seemingly small change doesn't sail through as if it were a safe in-place update.",
    },
  ],

  commonMistakes: [
    "Deploying to a single Azure VM (Project 1) for a service that actually needs high availability or horizontal scale, instead of recognizing when the project's limitations mean it's time to move to Project 2's AKS-based approach.",
    "Granting the AKS kubelet identity broad, cluster-wide or subscription-wide roles instead of the narrowly-scoped AcrPull role on just the specific ACR instance it needs to pull from.",
    "Letting the Terraform apply stage recompute its own plan instead of applying the exact plan file that was reviewed and approved, breaking the guarantee that what was approved is what actually gets applied.",
    "Treating the manual approval gate in Project 3 as a rubber stamp — approving without actually reading the plan output for unexpected destroys/replacements, especially for resources marked ForceNew.",
    "Reusing a single, broadly-scoped service connection/service principal across every environment (dev/staging/prod) instead of narrowly-scoped, per-environment service connections, so a compromised or misconfigured pipeline in one environment can't touch another.",
    "Building a full observability stack (Project 4's Prometheus/Grafana/alerting) only after a production incident forces the issue, instead of wiring metrics scraping and a baseline alerting rule in from the very first production deployment.",
  ],

  bestPractices: [
    "Match the project's complexity to the actual availability/scale requirement — Project 1's single-VM simplicity is a legitimate choice for a genuinely low-stakes service, not something to avoid on principle.",
    "Manage cross-resource wiring (like the AKS-to-ACR AcrPull role assignment) as version-controlled Terraform, not a manual one-time CLI command someone ran once and forgot about.",
    "Always place a Terraform apply's approval gate right after the plan stage and apply the exact saved plan file, never a freshly recomputed one, so the reviewed diff and the applied diff are provably identical.",
    "Make every VM-based deploy script idempotent (safe to run repeatedly against a VM that already has the previous version running) rather than assuming a clean-slate machine on every deploy.",
    "Wire Prometheus scraping and at least one meaningful alerting rule (error rate, latency, or availability) into the very first production rollout of a new service, not as a follow-up task after the first incident.",
    "Use narrowly-scoped, per-environment service connections/service principals for both the application deploy pipeline and the Terraform pipeline, so credentials for dev can never accidentally touch prod.",
  ],

  relatedConcepts: [
    { label: "Azure DevOps Fundamentals", href: "/azure-devops/fundamentals" },
    { label: "Terraform Fundamentals", href: "/terraform/fundamentals" },
    { label: "Kubernetes Fundamentals", href: "/kubernetes/fundamentals" },
    { label: "Monitoring Fundamentals", href: "/monitoring/fundamentals" },
    { label: "SRE Fundamentals", href: "/sre/fundamentals" },
  ],

  interviewQuestions: [
    {
      id: "q-beginner",
      level: "beginner",
      question: "In Project 1 (Python app → Azure Pipeline → Docker Build → ACR → Azure VM), why is the built image tagged with the git SHA instead of a name like `latest`?",
      answer:
        "Tagging with the git SHA gives every built image a unique, immutable identifier tied to the exact commit that produced it, so at any point later you can say precisely which code is running on the VM and roll back to a specific previous version unambiguously. A mutable tag like `latest` gets overwritten by every new build, so 'the image tagged latest' silently points to different bytes over time, making it impossible to know for certain what's actually deployed or to reliably roll back to a specific earlier version.",
    },
    {
      id: "q-intermediate",
      level: "intermediate",
      question: "What specifically does Project 2 (AKS) solve that Project 1 (single Azure VM) can't, and what does it cost you to get that?",
      answer:
        "Project 2 solves Project 1's core structural weaknesses: there's no single point of failure (multiple pod replicas across nodes instead of one VM), Kubernetes automatically restarts crashed pods and performs rolling updates with health-check gating instead of an all-or-nothing manual container swap, and scaling is a replica count change instead of manually provisioning and load-balancing additional VMs. The cost is real added complexity: you now need a running Kubernetes cluster to operate and secure, manifests/Helm charts to author and maintain, and typically a Terraform-managed setup (Project 3-style) to provision that cluster and its supporting infrastructure reliably — none of which Project 1 requires at all.",
    },
    {
      id: "q-advanced",
      level: "advanced",
      question: "In Project 3, why does terraform validate run before terraform plan, given that plan would presumably catch the same syntax errors anyway?",
      answer:
        "terraform validate checks the configuration's internal syntax and schema correctness (well-formed HCL, required arguments present, correct types) without needing any provider credentials, network access, or the real state file — it's fast, cheap, and can run in complete isolation. terraform plan requires all of that: it has to authenticate to the real provider and read the actual current state to compute a genuine diff, which is slower and depends on external systems being reachable. Running validate first means a trivial typo or schema mistake is caught in seconds without spending the time or credentials needed to authenticate and compute a full plan — it's a cheap gate placed before a more expensive one, the same fail-fast principle as running unit tests before integration tests in an application pipeline.",
    },
    {
      id: "q-scenario",
      level: "scenario",
      question: "Walk me through how you'd design a CI/CD pipeline for a brand-new containerized service from scratch, given no existing infrastructure at all.",
      answer:
        "I'd start with Project 3's shape for the infrastructure itself: a Terraform configuration (in its own repo or clearly separated directory) defining the resource group, AKS cluster, ACR instance, and the role assignment connecting AKS's kubelet identity to ACR, run through a pipeline stage sequence of validate, plan, a mandatory human approval gate, then apply against the exact approved plan file — this gets the underlying platform provisioned safely and repeatably before any application exists on it. Once that infrastructure exists, I'd add Project 2's application pipeline on top: build and test the app, build and tag its Docker image with the git SHA, push to the now-existing ACR, authenticate to the now-existing AKS cluster, and deploy via a rolling update, gating success on the rollout actually reaching a healthy state rather than just the apply command succeeding. From day one of the very first production deployment, I'd also wire in Project 4's observability layer — a Prometheus scrape target on the app's metrics endpoint and at least one baseline alerting rule (error rate or latency) routed to whoever's on call — specifically so the team finds out about a bad deploy from an alert within minutes, not from a customer complaint hours later. I'd explicitly avoid jumping straight to Project 1's single-VM approach here since the premise is a real, presumably-scaling containerized service, not a small internal tool.",
    },
    {
      id: "q-senior",
      level: "senior",
      question: "How would you decide, for a specific new service, which of these four project patterns is the right starting point — and how would you know it's time to graduate from one to the next?",
      answer:
        "The decision should hinge on the service's actual availability requirement, expected scale, and how much of its own infrastructure it needs to own, not on defaulting to whatever the team used last time. Project 1 (single VM) is the right and honest choice for something genuinely low-traffic and non-critical, where the operational simplicity of one VM outweighs the risk of it being a single point of failure — I'd graduate off it the moment either uptime actually matters or manual scaling becomes a recurring pain, which is exactly when Project 2's AKS-based self-healing and horizontal scaling starts paying for its added complexity. Project 3's Terraform-with-approval-gate pattern isn't really an alternative to Projects 1/2 so much as a prerequisite maturity step underneath either of them — the moment infrastructure is provisioned more than once, or by more than one person, or needs to be reproducible in a second environment, manual portal-driven provisioning becomes the actual risk, and codifying it with a reviewed plan-then-apply gate is the fix. Project 4 isn't a separate rung so much as the recognition that a pipeline which successfully deploys code and infrastructure but has no observability wired to it hasn't actually finished the job — I'd treat 'do we have metrics, dashboards, and at least one meaningful alert on this service' as a required completion criterion for going to production at all, not an optional nice-to-have layered on after an incident forces it.",
    },
  ],

  quickRecall: `Four CI/CD projects, increasing complexity:

Project 1 (simple):     Git -> Azure Pipeline -> Docker Build -> ACR -> Azure VM
                         (single VM, no orchestration, manual scaling, single point of failure)

Project 2 (orchestrated): Git -> Azure DevOps -> Docker -> ACR -> AKS
                         (rolling updates, self-healing, horizontal scaling)

Project 3 (IaC):         Git -> Terraform Validate -> Terraform Plan -> APPROVAL -> Terraform Apply -> Azure Infra
                         (validate = syntax only, no creds; plan = real diff against state; approval gate sits between plan and apply; apply uses the SAVED plan file)

Project 4 (full platform): Developer -> Azure Repos -> Azure Pipeline -> Terraform -> Azure Infra -> ACR -> AKS -> Ingress -> App -> Prometheus -> Grafana -> Alert -> SRE
                         (infra + app pipeline combined, plus the observability loop that pages an SRE when something breaks)

Key gotchas: AKS needs an explicit AcrPull role assignment on the kubelet identity to pull from ACR (pushing != pulling).
VM deploys must stop/remove the old container by name before running the new one (fails on the 2nd deploy, not the 1st).
Terraform apply in CI can fail even when it works locally — the pipeline's service principal has its own separate, expiring credentials and its own separate role assignments.`,

  selfCheck: [
    {
      id: "sc-1",
      question: "A pipeline's push-to-ACR stage always succeeds, but pods in AKS referencing the new image are stuck in ImagePullBackOff. What is the most likely root cause?",
      options: [
        { text: "The Docker image itself is corrupted during the build stage", correct: false, explanation: "Incorrect — a corrupted image would typically show as a runtime crash after a successful pull, not an authentication/authorization failure during the pull itself, and a successful push implies the image was built and uploaded correctly." },
        { text: "The AKS cluster's kubelet identity was never granted the AcrPull role on the ACR instance, so it can't authenticate to pull the image even though the pipeline's own identity could push it", correct: true, explanation: "Correct — the pipeline's credentials proving write (push) access to ACR are entirely separate from the AKS cluster's own runtime identity, which needs its own AcrPull role assignment to read (pull) images. This is a very common gap when ACR and AKS are provisioned separately." },
        { text: "The image tag used in the Kubernetes manifest doesn't exist in the registry at all", correct: false, explanation: "Incorrect — a nonexistent tag typically produces a 'manifest not found' or 'not found' style error, not an authentication/authorization error, which is the specific symptom described here." },
      ],
    },
    {
      id: "sc-2",
      question: "In Project 3, why must the Terraform apply stage use the saved plan file (tfplan) from the plan stage, rather than letting apply recompute its own plan?",
      options: [
        { text: "Recomputing a plan during apply is slower and wastes pipeline compute time, which is the only real downside", correct: false, explanation: "Incorrect — while recomputing does cost extra time, the real reason is a correctness/safety guarantee, not just performance." },
        { text: "Using the exact saved plan file guarantees the diff a human reviewed and approved at the gate is provably the same diff that gets applied, even if real infrastructure changed in between", correct: true, explanation: "Correct — if apply recomputed its own plan, the diff actually applied could differ from what was approved if the underlying infrastructure changed between the plan and apply stages (e.g. a manual change or a race with another pipeline run), breaking the whole point of the approval gate." },
        { text: "terraform apply cannot technically run without a plan file argument in any configuration", correct: false, explanation: "Incorrect — terraform apply can run without a saved plan file (it will simply compute a fresh plan and prompt/apply it); using a saved plan file is a deliberate best practice choice, not a technical requirement of the tool." },
      ],
    },
  ],

  flashcards: [
    { id: "fc-1", front: "What are the four CI/CD real-world projects in increasing order of complexity, and what does each add over the previous one?", back: "Project 1: Git -> Azure Pipeline -> Docker Build -> ACR -> Azure VM (simplest, no orchestration). Project 2: Git -> Azure DevOps -> Docker -> ACR -> AKS (adds orchestration: rolling updates, self-healing, scaling). Project 3: Git -> Terraform Validate -> Plan -> Approval -> Apply -> Azure Infrastructure (adds infrastructure-as-code with a human review gate). Project 4: the full platform combining infra + app pipelines plus Prometheus/Grafana/alerting/SRE on top." },
    { id: "fc-2", front: "Why does a pipeline that can successfully push an image to ACR sometimes fail to have AKS pull that same image?", back: "Pushing and pulling use two entirely separate identities: the pipeline's own service connection/service principal proves write access when pushing, while AKS pulls images using its own cluster kubelet identity, which needs its own explicit AcrPull role assignment on the ACR instance. A successful push says nothing about whether that separate pull-side role assignment exists." },
    { id: "fc-3", front: "What's the difference between what terraform validate catches and what terraform plan catches?", back: "terraform validate checks only internal syntax/schema correctness (well-formed HCL, required arguments, correct types) with no provider credentials or state access needed, so it's fast and can run in isolation. terraform plan requires real provider authentication and the actual current state, because it computes a genuine diff between the configuration and what's really deployed right now." },
    { id: "fc-4", front: "Why does a Project-1-style single-VM deploy fail on the second release even though the first release worked fine?", back: "The deploy script only ran `docker run` for the new container without first stopping and removing the previous one, so it worked the first time (no prior container existed) but fails on every subsequent deploy with a 'container name already in use' error. The fix is making the deploy script idempotent: always stop/remove any existing container by that name before starting the new one." },
  ],
};
