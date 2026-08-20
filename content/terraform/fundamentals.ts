import type { Chapter } from "../schema";
import { terraformCommands } from "./commands";

export const terraformFundamentals: Chapter = {
  id: "terraform-fundamentals",
  slug: "fundamentals",
  categoryId: "terraform",
  title: "Terraform Fundamentals",
  description:
    "Declarative infrastructure as code end to end: the init/plan/apply lifecycle, the dependency graph, state and remote backends, state locking, modules, drift detection, and the production failure modes every platform/SRE engineer gets paged for — walked through against a real Azure Resource Group -> VNet -> Subnets -> VM/AKS example.",

  summary:
    "Terraform is a declarative infrastructure-as-code tool: you describe the infrastructure you want in `.tf` configuration files, and Terraform figures out how to make the real world match it. It does this by building a dependency graph from your configuration, comparing that desired state against a state file that records what it believes is actually deployed (refreshed by querying real provider APIs), computing a diff, and showing you that diff as a reviewable execution plan before it ever changes anything. Only after you approve the plan does `terraform apply` walk the graph and call provider APIs — Azure, AWS, GCP, Kubernetes, anything with an API — in the correct dependency order. The state file is the single most important (and most fragile) artifact in the whole system: lose it, corrupt it, or let two applies race on it unlocked, and Terraform loses track of what it owns.",

  whyItExists: `**Before infrastructure as code (manual click-ops):**
- Engineers created resource groups, virtual networks, VMs, and clusters by hand in the Azure/AWS portal — every environment (dev, staging, prod) was built slightly differently because a human, not a machine, executed each step.
- There was no artifact anywhere describing what infrastructure was *supposed* to look like — the portal's current state *was* the only documentation, and it was already out of date the moment anyone made an undocumented change.
- Config drift was invisible and cumulative: someone would tweak a firewall rule or resize a VM directly in the console "just for now," and six months later nobody could explain why staging behaved differently from prod, because no record of that change existed anywhere.
- Disaster recovery meant reconstructing infrastructure from memory, screenshots, and tribal knowledge — rebuilding a destroyed environment could take days and never came out byte-for-byte identical to what was lost.
- Reviewing an infrastructure change meant reviewing a person's typed steps or a runbook, not a diffable artifact — there was no equivalent of a pull request for "add a subnet."

**After Terraform (declarative, reviewable, reconciled state):**
- Infrastructure is described once, in version-controlled \`.tf\` files, and every environment is built from the same code path — dev and prod differ only by variables, not by which human happened to click which buttons.
- Every single change goes through \`terraform plan\` first: a computed, human-readable diff of exactly what will be added, changed, or destroyed, reviewed in a pull request before anyone runs \`apply\` — infrastructure changes get the same code-review rigor as application code.
- Drift becomes *detectable*, not just theoretically preventable: the next \`plan\` after any out-of-band manual change will surface it explicitly as an unexpected diff, because Terraform actively refreshes and compares against real provider state every time.
- Disaster recovery becomes "re-run apply against the same configuration" (assuming state and any needed data — like database backups — survive), instead of manual reconstruction from memory.
- The \`.tf\` configuration itself *is* the documentation — always current, because it's the same artifact that actually produced the infrastructure, not a separate document that can silently go stale.

Terraform exists because "describe what infrastructure should exist, let a tool figure out how to get there safely, and make every change reviewable before it happens" turned out to be valuable enough, and hard enough to build well, that it was worth solving once as a general-purpose, multi-cloud tool rather than every team writing bespoke provisioning scripts per cloud provider.`,

  simpleExplanation: `**Simple:** Terraform is like an architectural blueprint paired with a construction crew that never stops checking the building against it. You draw the blueprint (your \`.tf\` files) — "this lot needs a foundation, then a building on it, then two wings." Before the crew touches anything, they show you exactly what they're about to build or change, room by room, so you can approve it first. Then they build it, and from that point on, if anyone changes the building without going through the blueprint (a wall moved, a window bricked up), the crew notices the very next time they walk through and check.

**Engineer:** Terraform is a declarative infrastructure-as-code tool. It parses your configuration into a dependency graph (resource A must exist before resource B if B references an attribute of A), refreshes a state file by querying the real provider APIs for each tracked resource's current attributes, diffs the refreshed actual state against your declared desired state, and produces an execution plan describing exactly which resources need to be created, updated in place, or destroyed and recreated — and in what order — to close that gap. \`apply\` then walks the graph and calls each provider's API accordingly, updating the state file after every individual resource operation so state and reality never drift further apart than a single in-flight change.`,

  underTheHood: `**\`terraform init\`** — the setup phase, run once per working directory (and again whenever providers/backend/modules change):
1. Reads the \`required_providers\` block in your configuration and downloads the matching provider plugin binaries (e.g. \`hashicorp/azurerm\`) from the Terraform Registry (or a private mirror) into \`.terraform/providers\`, recording exact resolved versions in \`.terraform.lock.hcl\` so every teammate and CI run gets byte-identical provider versions.
2. Configures the **backend** — where the state file will actually live. A local backend just writes \`terraform.tfstate\` to disk (fine for solo experiments, unsafe for teams). A remote backend (Azure Storage + a blob lease for locking, S3 + DynamoDB for locking, Terraform Cloud) stores state centrally so every engineer and every pipeline run reads/writes the same source of truth instead of a scattered pile of local files.
3. Initializes any child modules referenced via \`module\` blocks — downloading them from their source (a Git repo, the public/private Registry, or a local path) into \`.terraform/modules\`.

**\`terraform plan\`** — the "what would happen" phase, and the one true safety gate:
1. Parses every \`.tf\` file in the working directory (plus variable files, environment variables, and any \`-var\` flags) into a single merged configuration, then builds a **dependency graph**: every resource that references another resource's attribute (e.g. a subnet referencing a VNet's ID) becomes a graph edge, so Terraform knows the VNet must exist before the subnet can be created.
2. **Refreshes state** — for every resource already tracked in the state file, Terraform calls the provider's read API to fetch that resource's *actual current* attributes from the real cloud account, not just trusting what was last recorded. This is exactly how drift gets surfaced: if a human resized a VM in the portal, this refresh call sees the real (changed) size.
3. **Diffs** the refreshed actual state against the desired state expressed in your configuration, resource by resource, attribute by attribute.
4. Produces the **execution plan**: a list of every resource to create (+), update in place (~), destroy (-), or destroy-and-recreate (-/+), along with the exact ordering the dependency graph requires. Nothing about real infrastructure changes during this step — it is entirely read-only against the provider APIs (aside from optionally writing a refreshed copy of state).

**\`terraform apply\`** — the execution phase:
1. If not given a previously saved plan file, computes a fresh plan first (same process as above) and requires confirmation (typed \`yes\`, or \`-auto-approve\` in automation) before proceeding.
2. Walks the dependency graph and calls the relevant provider API for each resource **in the correct order** — a subnet's create call only fires after its VNet's create call has actually succeeded and returned an ID, because the subnet's configuration depends on that ID.
3. Where the graph allows it (no dependency relationship between two resources), Terraform parallelizes API calls for speed — this is why unrelated resources in a plan often show as creating simultaneously.
4. **Updates the state file immediately after each individual resource operation succeeds** — not once at the very end. This is precisely why a failure partway through an apply doesn't corrupt state: everything successfully created before the failure is already durably recorded, and only the resource that failed (and anything downstream of it) is left un-reconciled, visible on the next \`plan\` as remaining work.
5. If a provider API call fails (quota exceeded, invalid parameter, transient network error), Terraform stops, reports the error, and leaves state exactly reflecting what has actually been created so far — the fix is almost always to resolve the underlying error and simply run \`apply\` again, letting Terraform pick up where it left off rather than starting over.`,

  architecture: {
    type: "flow",
    direction: "vertical",
    caption: "From `.tf` configuration to real cloud resources — the full Terraform init/plan/apply/state lifecycle",
    nodes: [
      {
        id: "tf-code",
        label: "Terraform Code (.tf files)",
        description:
          "Your declared desired state — resources, variables, outputs, modules — written in HCL. This is the single source of truth for what infrastructure *should* exist; it's version-controlled and reviewed like any other code. Nothing happens to real infrastructure just by editing these files.",
      },
      {
        id: "init",
        label: "terraform init",
        description:
          "Downloads provider plugins matching `required_providers` (recorded in `.terraform.lock.hcl` for reproducibility), configures the backend where state will live, and fetches any referenced modules. Fails fast if the backend is unreachable (e.g. no network/auth to the Azure Storage account holding state) or if provider version constraints across modules are unsatisfiable.",
      },
      {
        id: "provider",
        label: "Provider (e.g. azurerm)",
        description:
          "A plugin translating Terraform's generic resource model into calls against a specific API — the Azure Resource Manager REST API, in the azurerm provider's case. Each resource type Terraform supports (VNet, VM, AKS cluster) is implemented here as CRUD calls against that real API. Provider authentication failures (expired service principal secret, missing role assignment) surface at this layer, during plan or apply.",
      },
      {
        id: "plan",
        label: "terraform plan",
        description:
          "Builds the dependency graph, refreshes state by querying the provider for every tracked resource's real current attributes, diffs that against your desired configuration, and produces an execution plan. This is where drift first becomes visible — an unexpected `~` next to a resource you didn't touch means something changed it outside Terraform.",
      },
      {
        id: "execution-plan",
        label: "Execution Plan",
        description:
          "A concrete, ordered list of create/update/destroy/replace actions, reviewable by a human before anything real happens. Saved with `-out` so the exact reviewed plan (not a freshly recomputed one) is what `apply` later executes — the core safety mechanism behind every CI/CD Terraform pipeline.",
      },
      {
        id: "apply",
        label: "terraform apply",
        description:
          "Walks the dependency graph and calls the provider's create/update/delete APIs in the correct order, parallelizing independent branches of the graph. Updates the state file after each individual resource operation succeeds, so a failure partway through leaves state accurately reflecting exactly what was actually created — not corrupted, just incomplete.",
      },
      {
        id: "cloud-resources",
        label: "Cloud Resources",
        description:
          "The real, running infrastructure — resource groups, networks, VMs, clusters — that now exists because the provider's API calls succeeded. This is the actual thing being managed; everything else in this diagram exists to safely reconcile this layer toward your declared configuration.",
      },
      {
        id: "state",
        label: "Terraform State",
        description:
          "The record of which real-world resources Terraform believes it owns and what their attributes were as of the last refresh — the mapping between your `.tf` resource addresses and real cloud resource IDs. Without it, Terraform has no way to know a `azurerm_resource_group.main` block in code corresponds to a specific already-existing resource group, and would try to create a duplicate. State locking (via the backend) prevents two concurrent applies from racing on this file and corrupting it or double-creating resources.",
      },
    ],
  },

  howItWorks: `**Providers** — plugins that translate Terraform's generic resource/data-source model into calls against one specific API (Azure, AWS, GCP, Kubernetes, GitHub, Datadog — anything with an API has a provider). A configuration declares which providers it needs and their version constraints in a \`required_providers\` block, and configures credentials/region/subscription in a \`provider\` block. Without a provider, Terraform has generic graph/state machinery but no idea how to actually talk to any specific system.

**Resources** — the core building block: a declared piece of real infrastructure Terraform creates, updates, and destroys (\`azurerm_resource_group\`, \`azurerm_virtual_network\`, \`azurerm_kubernetes_cluster\`). Each resource block's arguments become the desired state Terraform will reconcile the real object toward.

**Data sources** — a read-only lookup of something that already exists but isn't managed by *this* Terraform configuration (an existing resource group created by another team, the current Azure subscription's ID, an existing image). They exist so configuration can reference real, external facts without taking ownership of (and risking accidentally destroying) whatever they point at.

**Variables** — parameterize a configuration so the same code produces different results per environment (\`var.environment\`, \`var.vm_size\`) — this is what lets one set of \`.tf\` files describe dev, staging, and prod without duplicating logic, differing only in variable values (often supplied via separate \`.tfvars\` files per environment).

**Outputs** — expose specific values from a configuration (a resource's generated ID, an IP address, a cluster name) for use by another process, a downstream pipeline stage, or a parent module that calls this one as a child — the mechanism for passing data *out* of a Terraform run.

**Locals** — named expressions computed once and reused throughout a configuration (e.g. a computed naming-convention string combining environment + app name), existing purely to avoid repeating the same expression in ten places and to give it one clear name.

**Modules** — a reusable, self-contained package of resources with its own inputs (variables) and outputs, called from a root configuration like a function call. They exist so a well-tested pattern (e.g. "a standard AKS cluster with our required node pools and RBAC settings") can be written once and reused across every team/environment that needs it, instead of every team copy-pasting and subtly diverging the same 200 lines of HCL.

**Remote state and backends** — the backend determines *where* the state file physically lives and whether it supports locking. A local backend keeps \`terraform.tfstate\` on one engineer's disk — invisible to CI, invisible to teammates, and trivially lost. A remote backend (Azure Storage account + blob lease, S3 + DynamoDB, Terraform Cloud) centralizes state so CI pipelines and every engineer read and write the exact same source of truth, and — critically — most remote backends support locking.

**State locking** — why it matters: state is a single file describing everything Terraform owns. If two people (or two pipeline runs) run \`apply\` against the same state at the same time with no locking, both read the same "before" state, both compute their own plan against it, and both write their own "after" state back — whichever write happens last silently overwrites the other's changes in the state file, even though both applies may have actually executed against real infrastructure. Worse, both processes might independently decide a resource doesn't exist yet and both create it, resulting in two real resources but state that only remembers one — an orphaned, unmanaged duplicate that keeps costing money and that \`plan\` will never mention again. Locking (a blob lease in Azure Storage, a DynamoDB conditional write in AWS) makes the second concurrent \`apply\` fail immediately with a lock-held error instead of silently racing.

**The dependency graph** — Terraform never blindly applies resources top-to-bottom as they're written in a file. It builds a directed graph from every reference between resources (a subnet's \`virtual_network_name\` argument referencing a VNet resource creates an edge: VNet before subnet) and walks it in topological order, parallelizing anything with no dependency relationship. This is what makes ordering in a \`.tf\` file irrelevant to the actual creation order — the graph, not file layout, decides it.

**\`count\` vs \`for_each\`** — both create multiple instances of a resource/module from one block, but \`count\` indexes instances numerically (\`0\`, \`1\`, \`2\`...) based on a list's length, while \`for_each\` indexes by a stable key from a map or set of strings. The practical difference matters enormously when the underlying collection changes: removing item index 1 from a 3-item list under \`count\` shifts every subsequent index down, which Terraform interprets as "destroy and recreate" for every shifted resource; removing the same item under \`for_each\` (keyed by name) only affects that one specific key, leaving everything else untouched. \`for_each\` is almost always the safer choice whenever the collection can change over time.

**Dynamic blocks** — generate repeated nested configuration blocks (like multiple \`ingress\` rules inside a network security group resource) programmatically from a list/map, instead of hand-writing a fixed number of near-identical nested blocks — needed because HCL doesn't allow a variable number of static nested blocks any other way.

**\`depends_on\`** — an explicit dependency declaration for the rare case where one resource genuinely depends on another but *no attribute reference* exists between them for Terraform to infer it from automatically (e.g. an IAM policy that must exist before an application starts, with no direct attribute link in the config). It should be a last resort — an implicit dependency via a real attribute reference is almost always preferable because it's self-documenting and can't silently go stale.

**Workspaces** — let one configuration maintain multiple independent state files (e.g. named \`dev\`/\`staging\`) selected via \`terraform workspace select\`, referenced in code via \`terraform.workspace\`. Useful for quick, low-stakes parallel copies of the same infrastructure, but most teams avoid using them as the *sole* isolation between dev and production, since all workspaces typically share the same backend and often the same cloud credentials — a much weaker isolation boundary than fully separate state files/backends per environment.

**Drift** — the state where real-world infrastructure no longer matches what's recorded in the state file (and by extension, what the \`.tf\` configuration declares) because *someone changed something outside Terraform* — a manual portal tweak during an incident, another automation tool touching the same resource, or a cloud provider itself modifying something (e.g. an auto-applied security patch changing a default). Drift happens because Terraform only reconciles state at the moment you run \`plan\`/\`apply\` — it isn't a continuously running control loop like a Kubernetes controller, so anything that changes between runs simply diverges silently until the next plan. \`terraform plan\` surfaces drift by refreshing state against real provider APIs before diffing, so any out-of-band change shows up as an unexpected \`~\` (or occasionally \`-/+\`) in the very next plan output, even though nobody touched the \`.tf\` files.`,

  realWorldExample: `**The scenario:** provision a standard Azure application landing zone with Terraform — a Resource Group, a Virtual Network with two Subnets, a VM in one subnet, and an AKS cluster in the other, with an application running on the AKS cluster.

**Resource dependency chain:**
\`\`\`
azurerm_resource_group.main
        │
        ▼
azurerm_virtual_network.main  (lives inside the resource group)
        │
        ├──▶ azurerm_subnet.vm_subnet      (carved out of the VNet)
        │            │
        │            ▼
        │     azurerm_linux_virtual_machine.app   (NIC placed in vm_subnet)
        │
        └──▶ azurerm_subnet.aks_subnet     (carved out of the VNet, separate CIDR)
                     │
                     ▼
              azurerm_kubernetes_cluster.main   (nodes' NICs placed in aks_subnet)
                     │
                     ▼
              Application (Deployment/Service manifests applied via the
              kubernetes/helm provider, or a separate CI/CD step against
              the cluster's kubeconfig)
\`\`\`

**How a real engineer structures this as modules:**
- A **\`modules/networking\`** module takes \`address_space\`, environment name, and subnet CIDR blocks as inputs, and creates the Resource Group, Virtual Network, and both Subnets, exporting the VNet ID and each subnet's ID as outputs. This is reusable across every environment (dev/staging/prod) and every application team that needs "a standard VNet with an app subnet and an AKS subnet," without each team hand-rolling networking from scratch.
- A **\`modules/vm\`** module takes a subnet ID (from the networking module's output) plus VM size/image inputs, and creates the NIC and \`azurerm_linux_virtual_machine\` — it depends entirely on the networking module's subnet output, expressed as \`subnet_id = module.networking.vm_subnet_id\`, which is exactly the kind of attribute reference that makes Terraform's dependency graph automatically sequence "VNet/subnet must exist before VM" with no manual \`depends_on\` needed.
- A **\`modules/aks\`** module takes the AKS subnet ID plus cluster sizing/version inputs, and creates the \`azurerm_kubernetes_cluster\` resource with its node pool wired to that subnet — again an automatic implicit dependency via the subnet ID reference.
- The **root module** (the top-level configuration a pipeline actually runs \`plan\`/\`apply\` against) simply calls all three: \`module "networking" { ... }\`, \`module "vm" { subnet_id = module.networking.vm_subnet_id ... }\`, \`module "aks" { subnet_id = module.networking.aks_subnet_id ... }\` — composing reusable building blocks rather than one enormous flat file of resources.
- The **application** running on the AKS cluster is deliberately *not* provisioned by this same Terraform run in most real setups — Terraform provisions the cluster (the platform), and a separate CI/CD pipeline (using \`kubectl\`/Helm/Argo CD against the cluster Terraform's output exposed the kubeconfig/cluster name for) deploys and updates the application on top of it. Mixing "provision the platform" and "deploy the app" into one Terraform run is avoided because application deploys happen far more frequently than infrastructure changes, and coupling them means every app deploy carries the blast radius of a full infrastructure apply.

**Why this order matters operationally:** if the AKS subnet's CIDR is later resized in code, Terraform's graph knows the AKS cluster's node pool (which references that subnet) must be evaluated for replacement *after* the subnet change — and because resizing a subnet in place isn't always possible depending on what's already deployed in it, this is exactly the kind of change a careful engineer reviews in the \`plan\` output before approving, since it may show as a disruptive \`-/+\` replace on the AKS cluster rather than a quiet in-place update.`,

  commands: terraformCommands,

  lab: {
    objective:
      "Write a minimal Terraform configuration provisioning an Azure Resource Group and a Storage Account, run the full init/plan/apply lifecycle, then intentionally cause drift by editing a tag directly in the Azure Portal, and observe exactly how the next `plan` detects and reports it.",
    architecture:
      "Terraform CLI (local) → azurerm provider → Azure Resource Manager API → Resource Group + Storage Account, with local state file tracking both.",
    prerequisites: [
      "Terraform CLI installed locally (`terraform version` to confirm)",
      "An Azure subscription and the Azure CLI logged in (`az login`), or a service principal with Contributor rights on the target subscription",
      "The `azurerm` provider configured with valid authentication (via Azure CLI auth, or explicit client_id/client_secret/tenant_id/subscription_id)",
    ],
    steps: [
      "Create a working directory with a `main.tf` declaring `terraform { required_providers { azurerm = { source = \"hashicorp/azurerm\", version = \"~> 3.90\" } } }` and a `provider \"azurerm\" { features {} }` block.",
      "Add an `azurerm_resource_group` resource (e.g. name `rg-tf-lab`, a region) and an `azurerm_storage_account` resource inside it (globally unique name, `account_tier = \"Standard\"`, `account_replication_type = \"LRS\"`).",
      "Run `terraform init` and confirm the azurerm provider downloads successfully.",
      "Run `terraform validate` to catch any syntax errors before touching the cloud.",
      "Run `terraform plan -out=tfplan` and review the output — confirm it shows exactly 2 resources to add and nothing else.",
      "Run `terraform apply tfplan` and confirm both resources report `Creation complete`.",
      "Run `terraform state list` to confirm both resources are now tracked.",
      "In the Azure Portal, manually add or change a tag on the storage account (something Terraform's config doesn't declare, simulating an out-of-band emergency change).",
      "Run `terraform plan` again (no `-out` needed this time) and observe that it reports a `~` change on the storage account's tags — reverting your manual tag back to what the configuration declares, since Terraform doesn't know about a tag it didn't put there and now wants to reconcile it back to desired state (or, if your config doesn't manage tags at all, observe instead exactly which attribute did trigger the diff).",
      "Clean up: `terraform destroy` to remove both resources and avoid ongoing cost.",
    ],
    expectedOutput:
      "After `apply`, `terraform state list` shows both `azurerm_resource_group.main` and `azurerm_storage_account.main`. After the manual portal edit, the subsequent `terraform plan` output explicitly shows a `~` (update in place) line for the storage account with the old and new tag values, proving that `plan`'s refresh step queried real Azure state and caught the out-of-band change — even though nobody touched a `.tf` file.",
    challenge:
      "Instead of a tag, manually delete the storage account entirely from the Azure Portal, then run `terraform plan`. Predict what the plan will show before running it.",
    solution:
      "`terraform plan` will show a `+` (create) for the storage account, not an error — because the refresh step calls the provider's read API for that resource and gets a 'not found' response, Terraform concludes the resource no longer exists in reality and plans to recreate it from scratch to match desired state, exactly as if it had never been created. This is an important distinction from drift-on-an-existing-resource: full deletion outside Terraform is detected and healed the same way a legitimate net-new resource would be added, not flagged as a special error.",
    interviewTakeaway:
      "The core habit this lab builds: `terraform plan` is not just a preview of your own pending code changes — it's also a live drift detector, because it always refreshes real provider state before diffing. Never assume 'nothing changed in the .tf files' means 'plan will show nothing' in a shared environment.",
  },

  troubleshootingScenarios: [
    {
      id: "state-lock-stuck",
      title: "State lock stuck / held (a crashed apply never released the lock)",
      symptoms: [
        "`terraform plan` or `terraform apply` immediately fails with `Error acquiring the state lock` before doing anything else",
        "The error message includes a Lock ID, who supposedly holds it, and when it was created",
      ],
      possibleCauses: [
        "A previous `terraform apply` was killed (CI job cancelled, laptop lost network, process OOM-killed) before it could release the lock in its cleanup step",
        "Two people or two CI pipeline runs genuinely tried to run apply concurrently against the same state/workspace",
        "A stale lock is still held from a run that actually finished, if the backend's lock-release step itself failed independently",
      ],
      commands: [
        "terraform force-unlock <LOCK_ID>",
        "terraform plan  # after unlocking, to confirm state is actually in a sane, expected condition",
        "az storage blob show --account-name <acct> -c <container> -n <state-key> --query properties.lease   # inspect the Azure Storage blob lease directly, if using an azurerm backend",
      ],
      rootCause:
        "The error output itself contains the exact Lock ID and (for most backends) who/what acquired it and when — the root cause is almost always that whatever process held the lock never reached its own cleanup/unlock step, not that the backend itself is broken.",
      fix:
        "First confirm no other apply is genuinely still running (check the CI system / ask the team) — force-unlocking while a real apply is mid-flight can let two applies race destructively. Once confirmed safe, run `terraform force-unlock <LOCK_ID>` using the exact Lock ID from the error message, then run a fresh `terraform plan` to confirm state looks consistent before trusting it again.",
      prevention:
        "Set reasonable CI job timeouts so a hung job is killed (and, on supported backends, its lock reaped) rather than left indefinitely holding a lock; avoid manually Ctrl-C'ing a local `terraform apply` mid-run, since that's the single most common way a lock gets orphaned; and use a backend with robust native locking (Azure Storage lease, S3+DynamoDB) rather than a local-only or lock-unaware backend for any team/CI usage.",
    },
    {
      id: "drift-detected",
      title: "Drift detected — plan shows changes nobody made in code",
      symptoms: [
        "`terraform plan` reports `~` (update in place) or `-/+` (replace) changes for resources, even though no one edited the `.tf` files since the last successful apply",
        "The diffed attributes are things like tags, security rules, or sizing that someone plausibly changed 'temporarily' through the portal",
      ],
      possibleCauses: [
        "A manual emergency change was made directly in the cloud console (portal click-ops) during an incident and never backported to the Terraform configuration",
        "Another automation tool or process (a policy engine, a separate script, an autoscaler) is modifying the same resource outside Terraform's awareness",
        "The cloud provider itself changed a default or auto-applied a maintenance update that altered an attribute Terraform tracks",
      ],
      commands: [
        "terraform plan   # re-run to see the current diff in detail; the refresh step is what surfaces drift",
        "terraform state show <resource-address>   # compare exactly what Terraform has recorded against the plan's proposed change",
        "terraform plan -refresh-only   # isolate just the state-vs-reality diff without proposing any config-driven changes on top",
      ],
      rootCause:
        "`plan`'s refresh step queries the real provider API for every tracked resource before diffing against your configuration — any attribute that doesn't match what's declared, regardless of who or what changed it, shows up as drift. `plan -refresh-only` isolates this cleanly by refreshing state without also considering any of your own pending config edits.",
      fix:
        "Decide deliberately: either the manual change should become the new permanent desired state (update the `.tf` configuration to match it, so the next normal `apply` is a no-op), or it was truly a temporary emergency deviation and should be reverted by running a normal `apply` to push the resource back to what the configuration declares.",
      prevention:
        "Restrict who has direct write access to portal/console resources that Terraform manages (RBAC scoped to break-glass/emergency accounts only), require any emergency manual change to be followed by a same-day PR updating the corresponding `.tf` config, and run scheduled drift-detection plans (e.g. a nightly CI job running `plan -detailed-exitcode`) so drift is caught within hours, not discovered accidentally weeks later.",
    },
    {
      id: "failed-apply-partial",
      title: "Failed apply partway through — some resources created, then an error",
      symptoms: [
        "`terraform apply` reports several resources created successfully, then stops with an error on a later resource",
        "Re-running `plan` afterward shows a mix of resources already correctly reflected and some still needing changes",
      ],
      possibleCauses: [
        "A transient provider API error (rate limiting, a momentary 5xx from the cloud API) on one specific resource call",
        "An invalid parameter that only the provider's API — not `terraform validate` — could catch (e.g. a VM size not available in the target region)",
        "A quota/limit on the cloud subscription being hit partway through creating a batch of similar resources",
        "A dependent resource created successfully but its provider took longer than an internal timeout to reach a ready state",
      ],
      commands: [
        "terraform apply   # simply re-running is usually correct; Terraform resumes from state, not from scratch",
        "terraform state list   # confirm exactly what's already tracked as successfully created before deciding next steps",
        "terraform plan   # see precisely what remains to reconcile before re-applying",
      ],
      rootCause:
        "Because Terraform updates the state file after every individual resource operation succeeds (not only at the very end of the whole apply), a partial failure leaves state accurately reflecting exactly what was actually created — the failure is isolated to the one resource (and anything downstream of it in the graph) that didn't finish, not a corrupted or inconsistent state file.",
      fix:
        "Read the specific error for the resource that failed (almost always a genuine provider-side problem — quota, invalid parameter, transient fault) and fix that root cause, then simply re-run `terraform apply` — Terraform will skip everything already correctly created and only act on what still needs reconciling.",
      prevention:
        "Request/verify cloud quota headroom before large provisioning changes, use `-parallelism=N` to reduce concurrent API calls against a rate-limited provider/account, and treat any apply failure as informative rather than alarming — the state file's per-resource update guarantee means Terraform's own bookkeeping is trustworthy even mid-failure.",
    },
    {
      id: "resource-already-exists",
      title: "\"Resource already exists\" error on apply",
      symptoms: [
        "`terraform apply` fails with an error like `A resource with the ID ... already exists` or a provider-specific conflict/409 error",
        "The resource genuinely exists in the cloud account, but `terraform state list` shows it is not tracked in this configuration's state",
      ],
      possibleCauses: [
        "The resource was created manually (click-ops) or by another tool, and someone then wrote a matching Terraform resource block intending to 'take it over' without first importing it",
        "The resource was previously managed by Terraform but got removed from state (via `state rm`, a state file replacement, or a workspace/backend migration) while the real resource was never actually destroyed",
        "A naming collision with an entirely unrelated resource that happens to require a globally unique name (e.g. an Azure Storage Account name) in the same scope",
      ],
      commands: [
        "terraform state list   # confirm the resource is genuinely NOT already tracked",
        "az resource show --ids <resource-id>   # (or the equivalent for your provider) confirm the real resource's exact current configuration",
        "terraform import <resource-address> <provider-specific-resource-id>",
        "terraform plan   # after import, must show zero unexpected changes before trusting it",
      ],
      rootCause:
        "Terraform's create call is unconditional by design — it doesn't check whether something with that name/ID already exists before trying to create it, because in the normal case nothing does. This error means the resource block's target already exists for real, and the only correct next step is to bring it under management via `import` rather than trying to force a create.",
      fix:
        "Run `terraform import <resource-address> <id>` to record the existing resource in state, then run `terraform plan` and carefully reconcile any diff it shows — adjusting the `.tf` resource block's arguments until plan reports zero changes, confirming the configuration now accurately describes the real resource before anyone applies anything further.",
      prevention:
        "Before writing a new resource block for infrastructure that might already exist (a shared/foundational resource like a resource group another team manages), check with the team and use a `data` source (read-only reference) instead of a managed `resource` block if this configuration shouldn't actually own its lifecycle.",
    },
    {
      id: "provider-auth-failure",
      title: "Provider authentication failure",
      symptoms: [
        "`terraform plan`/`apply` fails immediately with an authentication/authorization error (401/403, 'building AzureRM Client: obtain subscription() from Azure CLI', or similar) before any resource-level action is attempted",
        "The same configuration worked previously and nothing in the `.tf` files changed",
      ],
      possibleCauses: [
        "A service principal's client secret expired (a very common cause in CI, since secrets are typically time-bound and rotation is easy to forget)",
        "The local engineer's Azure CLI session expired (`az login` token timeout) when using CLI-based auth rather than a service principal",
        "The service principal/identity lost a role assignment (someone tightened RBAC, or the SP was scoped to the wrong subscription/resource group)",
        "Environment variables or a credentials file the provider expects (`ARM_CLIENT_ID`, `ARM_CLIENT_SECRET`, `ARM_TENANT_ID`, `ARM_SUBSCRIPTION_ID`) are missing, misnamed, or pointing at the wrong environment in a CI runner",
      ],
      commands: [
        "az account show   # confirm which identity/subscription the Azure CLI (or CI's az login step) is actually authenticated as",
        "az ad sp show --id <client-id>   # confirm the service principal exists and check its credential expiry",
        "echo $ARM_CLIENT_ID  # (and ARM_TENANT_ID / ARM_SUBSCRIPTION_ID) — confirm CI environment variables are actually set and correct",
        "terraform plan   # re-run after fixing credentials to confirm the failure is resolved",
      ],
      rootCause:
        "The failure happens before any resource-level plan/apply logic runs at all, because the provider can't even establish an authenticated session — narrowing it to 'credentials expired/missing' versus 'credentials valid but insufficiently privileged' is done by checking exactly which identity is authenticated (`az account show`) and cross-referencing its actual role assignments against what the target resources require.",
      fix:
        "Rotate/renew the expired service principal secret (or re-run `az login` for interactive/local use), correct any missing or mistyped `ARM_*` environment variables in the CI runner's secret configuration, or grant the missing RBAC role assignment (e.g. Contributor on the target resource group/subscription) to the identity Terraform authenticates as.",
      prevention:
        "Use short-lived, automatically rotated credentials (federated/OIDC-based authentication from CI to Azure AD instead of long-lived client secrets, where supported) so expiry stops being a manual-rotation problem, and alert on service-principal-secret expiry dates well ahead of time rather than discovering it via a failed pipeline run.",
    },
    {
      id: "state-corruption",
      title: "State file corruption or accidental manual edit",
      symptoms: [
        "`terraform plan`/`apply` fails with a JSON parsing error, or with errors referencing resources/attributes that don't match what's actually in your configuration",
        "`terraform state list` returns unexpected results, missing resources, or fails outright",
        "Someone recalls manually opening and editing `terraform.tfstate` directly (rather than through `terraform state` subcommands) to 'quickly fix' something",
      ],
      possibleCauses: [
        "A human hand-edited the state JSON directly instead of using `terraform state mv`/`rm`/`import`, and introduced a structurally invalid or inconsistent edit",
        "A partial/interrupted write to the state file (e.g. a crashed process, or a backend outage mid-write) left it truncated or malformed",
        "State was overwritten by an unrelated/older version due to a backend misconfiguration (e.g. pointing at the wrong storage key/container after a copy-paste error)",
      ],
      commands: [
        "terraform state pull > state-backup-$(date +%s).json   # capture the current (possibly bad) state before touching anything further",
        "terraform state list   # see how far basic state operations still function",
        "terraform validate   # confirm the current configuration itself is fine, isolating the problem to state specifically",
        "terraform state push <known-good-backup.json>   # restore from a prior good backup once one is confirmed valid, if the backend doesn't already version state automatically",
      ],
      rootCause:
        "Nearly always traced back to state being modified through a path other than the `terraform state <subcommand>` interface (or the backend's own versioning) — direct JSON edits skip Terraform's internal consistency checks and can produce a file that's syntactically JSON but semantically inconsistent (referencing a resource type/schema version that no longer matches the provider actually in use).",
      fix:
        "Restore from the most recent known-good state backup — most remote backends (Azure Storage with blob versioning, S3 with versioning + Terraform Cloud's built-in history) retain prior versions specifically for this scenario; pull that version, validate it looks sane with `terraform plan` (expect it to show whatever legitimate drift/changes accumulated since that backup), and proceed from there. If no backup exists, resources may need to be re-imported into a freshly initialized state file one at a time.",
      prevention:
        "Never hand-edit the state JSON file directly — always use `terraform state mv/rm/import` or `apply`, which maintain internal consistency; enable versioning on the backend storage (Azure Storage blob versioning, S3 bucket versioning) specifically so any bad write can be rolled back; and restrict who has write access to the state backend, since state contains not just structure but often sensitive attribute values in plaintext.",
    },
  ],

  commonMistakes: [
    "Hardcoding secrets (passwords, API keys, connection strings) directly as string literals in `.tf` files, which then get committed to version control and preserved forever in git history even if later removed.",
    "Committing the state file (`terraform.tfstate`) to git — besides the merge-conflict nightmare of a JSON blob multiple people edit, state frequently contains sensitive resource attributes in plaintext (passwords, keys) that a git history then preserves indefinitely.",
    "Using local state in any team setting — a state file that lives only on one engineer's laptop can't be read by CI, can't be shared safely with teammates, has no locking, and is one disk failure away from being gone entirely.",
    "Blindly running `terraform apply -auto-approve` (or approving a plan without actually reading it) — the entire point of the plan step is a human review checkpoint before anything real changes; skipping it defeats the core safety mechanism of the whole tool.",
    "Not pinning provider and module version constraints (or pinning them too loosely, e.g. no upper bound) — an unpinned provider can silently resolve to a new major version between runs that changes resource schemas or default behaviors, breaking a previously-working configuration with no code change at all.",
    "Using `count` for a list of resources that can shrink or reorder over time instead of `for_each` — removing an item from the middle of the list shifts every subsequent numeric index, causing Terraform to plan a destroy-and-recreate cascade for resources that shouldn't have been touched at all.",
  ],

  bestPractices: [
    "Always use a remote backend with locking (Azure Storage + lease, S3 + DynamoDB, Terraform Cloud) for any configuration touched by more than one person or by CI, never local state.",
    "Save plans with `terraform plan -out=tfplan` in CI and apply that exact saved file, so the plan a human reviewed and approved is guaranteed to be the plan that actually executes.",
    "Keep secrets out of `.tf` files entirely — use a secrets manager (Azure Key Vault, AWS Secrets Manager) referenced via a `data` source, or inject them as environment variables / a CI secret store, never as literal values in version control.",
    "Pin provider and module versions with a sensible range (e.g. `~> 3.90`) and commit the `.terraform.lock.hcl` file, so every engineer and every CI run resolves the exact same provider version.",
    "Prefer `for_each` over `count` for any collection of resources that might change membership over time, keyed by a stable identifier rather than a positional index.",
    "Run a scheduled drift-detection job (a nightly CI pipeline running `terraform plan -detailed-exitcode` and alerting if it reports changes) so out-of-band manual changes are caught within hours, not discovered accidentally weeks later.",
  ],

  comparisons: [
    {
      id: "terraform-vs-arm-bicep",
      title: "Terraform vs ARM/Bicep",
      columns: ["Terraform", "ARM / Bicep"],
      rows: [
        {
          aspect: "Multi-cloud support",
          values: [
            "Cloud-agnostic by design — the same tool (with different providers) manages Azure, AWS, GCP, Kubernetes, SaaS APIs, and more in one workflow and even one configuration",
            "Azure-only — ARM templates and Bicep (which compiles down to ARM JSON) exist specifically as Azure's native deployment mechanism and have no meaningful multi-cloud story",
          ],
        },
        {
          aspect: "State management",
          values: [
            "Maintains its own explicit state file mapping configuration to real resource IDs — gives fine-grained control (state locking, import, targeted moves) but also means state can drift, get corrupted, or need active management",
            "Stateless from the user's perspective — Azure Resource Manager itself tracks deployment history and current resource state server-side; no separate state file to lock, corrupt, or lose",
          ],
        },
        {
          aspect: "Syntax",
          values: [
            "HCL (HashiCorp Configuration Language) — designed specifically to be human-readable and diff-friendly for infrastructure, with a large ecosystem of examples and a relatively gentle learning curve",
            "Bicep is a cleaner, purpose-built DSL that compiles to ARM's verbose native JSON — easier to read than raw ARM JSON, but still Azure-schema-shaped rather than a general-purpose configuration language",
          ],
        },
        {
          aspect: "Ecosystem / maturity",
          values: [
            "Enormous community, the de facto standard for multi-cloud IaC, a public Registry with modules/providers for nearly every system imaginable, and it's the tool most commonly asked about in DevOps/SRE interviews",
            "Deeply integrated with Azure-specific features often available in ARM/Bicep before (or exclusively via) the azurerm Terraform provider catches up, since it's Microsoft's own first-party tooling",
          ],
        },
      ],
    },
  ],

  relatedConcepts: [
    { label: "Azure Fundamentals", href: "/azure/fundamentals" },
    { label: "Kubernetes Fundamentals", href: "/kubernetes/fundamentals" },
    { label: "Azure DevOps Fundamentals", href: "/azure-devops/fundamentals" },
  ],

  interviewQuestions: [
    {
      id: "q-beginner",
      level: "beginner",
      question: "What is the difference between `terraform plan` and `terraform apply`?",
      answer:
        "`terraform plan` computes and displays what Terraform would do — which resources it would create, update in place, or destroy — without changing any real infrastructure; it's a read-only preview built by diffing refreshed real-world state against your desired configuration. `terraform apply` actually executes those changes by calling the relevant provider APIs, updating the state file as it goes. In practice, `apply` computes a plan too (unless given a previously saved one) and asks for confirmation before proceeding.",
    },
    {
      id: "q-intermediate",
      level: "intermediate",
      question: "What is Terraform state, and why can't Terraform work without it?",
      answer:
        "State is a file (JSON) that maps every resource address in your configuration to the real-world resource it corresponds to, along with a cached copy of that resource's attributes. Without it, Terraform would have no way to know that an `azurerm_resource_group.main` block in code is the *same* resource group that already exists in Azure — every plan would see the resource declared in config but nothing recorded as already existing, and would try to create a duplicate. State is also what lets `plan` compute a precise diff instead of comparing against nothing.",
    },
    {
      id: "q-advanced",
      level: "advanced",
      question: "Explain exactly what happens during `terraform plan`'s refresh step, and why that's the mechanism that detects drift.",
      answer:
        "For every resource already tracked in state, `plan` calls the provider's read API to fetch that resource's actual current attributes directly from the real cloud account — it does not simply trust the last-recorded values in the state file. It then diffs those freshly-refreshed actual attributes against what the `.tf` configuration declares as desired. If a human (or another tool) changed something outside Terraform since the last apply, this refresh call will observe the changed real value, and the subsequent diff against declared configuration will surface it as an unexpected `~` or `-/+` change — even though the configuration files themselves haven't been touched. This refresh-then-diff behavior is exactly what makes `plan` double as a drift detector, not just a preview of your own pending edits.",
    },
    {
      id: "q-scenario",
      level: "scenario",
      question: "A `terraform apply` in CI creates 4 out of 6 resources successfully, then fails with a provider quota error on the 5th. What is the state of the system, and what do you do next?",
      answer:
        "Because Terraform updates the state file after every individual resource operation succeeds — not only once at the very end — the 4 successfully created resources are already accurately recorded in state; only the 5th resource (and anything in the graph that depended on it) remains unreconciled. State is not corrupted, just incomplete. The correct response is to resolve the actual root cause (request additional quota, or reduce the batch size/parallelism) and simply re-run `terraform apply` — it will skip everything already correctly created and pick up exactly where it left off, rather than needing any manual state surgery.",
    },
    {
      id: "q-architecture",
      level: "architecture",
      question: "You're designing the Terraform layout for an Azure landing zone with a VNet, two subnets, a VM, and an AKS cluster. How would you structure this as modules, and why?",
      answer:
        "Separate a `modules/networking` module (Resource Group, VNet, both Subnets) that exports subnet IDs as outputs, from a `modules/vm` module and a `modules/aks` module that each consume the relevant subnet ID as an input variable. The root configuration composes all three, wiring `module.aks.subnet_id = module.networking.aks_subnet_id`-style references. This structure means Terraform's dependency graph automatically infers 'networking must exist before the VM/AKS cluster' from the actual attribute references, with no manual `depends_on` needed, and each module can be independently reused, tested, and versioned — a team standing up a second AKS cluster in a different subnet doesn't need to re-author networking logic, just call the same module again with different inputs. The application layer running on top of AKS is deliberately kept out of this same Terraform run, provisioned instead by a separate CI/CD pipeline against the cluster's kubeconfig, because app deploys change far more frequently than the underlying platform and shouldn't carry a full infrastructure-apply blast radius.",
    },
    {
      id: "q-senior",
      level: "senior",
      question: "How do you prevent two engineers (or two CI pipeline runs) from corrupting shared Terraform state by applying concurrently, and what specifically goes wrong if you don't?",
      answer:
        "Use a remote backend that supports native locking — an Azure Storage backend acquires a blob lease before any write, an S3+DynamoDB backend uses a conditional write against a lock table — so that a second concurrent `plan`/`apply` fails immediately with a lock-held error instead of proceeding. Without locking, two concurrent applies each read the same 'before' state, independently compute their own plan and execute their own provider API calls, and then each write their own 'after' state back — whichever write lands last silently overwrites the other's recorded changes, even though both sets of real API calls may have actually executed. In the worst case, both processes independently conclude a resource doesn't exist yet and both create it, producing two real, duplicate cloud resources while state only ever remembers one — the other becomes an orphaned, unmanaged resource that keeps costing money and that no future `plan` will ever mention, since Terraform has no record of it at all.",
    },
  ],

  quickRecall: `Terraform init -> plan -> apply -> state lifecycle:

terraform init
      |  downloads provider plugins (locked in .terraform.lock.hcl)
      |  configures the backend (where state lives + locking)
      |  fetches referenced modules
      v
Provider (azurerm/aws/etc.) -- translates resources into real API calls
      v
terraform plan
      |  parse config -> build dependency graph
      |  REFRESH: query provider APIs for real current attributes  <- drift surfaces here
      |  diff refreshed actual state vs desired config
      v
Execution Plan (+ create / ~ update / - destroy / -/+ replace) -- human review gate
      v
terraform apply
      |  walk dependency graph in correct order (parallelize independent branches)
      |  call provider create/update/delete APIs
      |  update state file after EACH resource succeeds (not just at the end)
      v
Cloud Resources  <-- the real, running infrastructure
      v
Terraform State  -- the map of config address -> real resource ID + cached attributes
      (remote backend + locking prevents concurrent-apply corruption)

Troubleshooting cheat sheet:
- State lock stuck        -> terraform force-unlock <LOCK_ID>  (confirm no real apply still running first)
- Drift detected           -> terraform plan / plan -refresh-only  (decide: update config to match, or apply to revert)
- Failed apply partway     -> just re-run terraform apply; state after each resource is already correct, not corrupted
- "Resource already exists"-> terraform import <address> <id>, then plan until it shows zero changes
- Provider auth failure    -> az account show / check ARM_* env vars / rotate expired service principal secret
- State corruption         -> terraform state pull (backup) -> restore last known-good version from backend history`,

  selfCheck: [
    {
      id: "sc-1",
      question: "Two engineers run `terraform apply` against the same state at the same time with no locking configured. What is the real risk?",
      options: [
        {
          text: "Terraform automatically merges both sets of changes into a single consistent state file",
          correct: false,
          explanation: "Incorrect — Terraform has no automatic merge logic for concurrent state writes; without locking, whichever write happens last simply overwrites the other's recorded state.",
        },
        {
          text: "Both applies might independently create the same resource, resulting in two real duplicate resources while state only remembers one, or one apply's state write silently overwrites the other's",
          correct: true,
          explanation: "Correct — without a lock, both processes can read the same 'before' state, act independently against real provider APIs, and then race to write their own 'after' state back, corrupting the record and potentially leaving orphaned, unmanaged duplicate resources.",
        },
        {
          text: "The second `apply` command will simply hang until the first one finishes, with no risk to state",
          correct: false,
          explanation: "Incorrect — that's what locking (when configured) causes; without locking, the second apply proceeds immediately rather than waiting, which is exactly the danger.",
        },
      ],
    },
    {
      id: "sc-2",
      question: "`terraform plan` shows an unexpected `~` change on a resource you're certain nobody edited in the `.tf` files. What does this indicate?",
      options: [
        {
          text: "Terraform has a bug and is misreporting the plan",
          correct: false,
          explanation: "Incorrect — an unexpected diff on unedited configuration is the expected, designed behavior of plan's refresh step, not a bug.",
        },
        {
          text: "The resource drifted — its real-world attributes were changed outside Terraform (manual portal edit, another tool, a provider-side change), and plan's refresh step detected the mismatch against desired state",
          correct: true,
          explanation: "Correct — plan always refreshes real provider state before diffing against your configuration; any out-of-band change since the last apply will surface exactly this way.",
        },
        {
          text: "The state file has been deleted and Terraform is falling back to creating everything from scratch",
          correct: false,
          explanation: "Incorrect — a missing state file would show every resource as a fresh `+` create, not a `~` update on a resource that already exists in both state and reality.",
        },
      ],
    },
    {
      id: "sc-3",
      question: "You need a collection of similar resources where items can be added or removed from the middle of the list over time. Should you use `count` or `for_each`, and why?",
      options: [
        {
          text: "`count`, because it's simpler syntax and works identically to `for_each` in every case",
          correct: false,
          explanation: "Incorrect — count indexes instances numerically by position, so removing a middle item shifts every subsequent index and causes Terraform to plan destroy/recreate for resources that shouldn't have changed at all.",
        },
        {
          text: "`for_each`, because it keys each instance by a stable identifier from a map/set, so removing one item only affects that specific key and leaves every other instance untouched",
          correct: true,
          explanation: "Correct — for_each's key-based identity means membership changes don't cascade into unrelated instances being destroyed and recreated, unlike count's positional indexing.",
        },
        {
          text: "Neither — Terraform requires a fixed, unchanging number of resources declared per block",
          correct: false,
          explanation: "Incorrect — both count and for_each exist specifically to handle a variable number of similar resources from one block; the collection can absolutely change over time.",
        },
      ],
    },
  ],

  flashcards: [
    {
      id: "fc-1",
      front: "Why is state locking critical, and what specifically can go wrong without it?",
      back: "Without locking, two concurrent applies can both read the same state, act independently against real provider APIs, and race to write their own updated state back — potentially creating duplicate real resources that state only partially remembers, or silently losing one apply's recorded changes entirely.",
    },
    {
      id: "fc-2",
      front: "What does `terraform plan`'s refresh step actually do, and why does that make plan a drift detector?",
      back: "For every resource in state, it calls the provider's real read API to fetch current actual attributes (not just trusting the cached state values), then diffs that against your declared configuration — so any out-of-band change since the last apply surfaces automatically as an unexpected diff, even with zero `.tf` edits.",
    },
    {
      id: "fc-3",
      front: "If `terraform apply` fails partway through, creating 4 of 6 resources, is state corrupted?",
      back: "No — Terraform writes state after each individual resource operation succeeds, not only at the end, so the 4 created resources are already accurately recorded. Re-running apply resumes from exactly where it left off rather than requiring manual repair.",
    },
    {
      id: "fc-4",
      front: "What's the practical difference between `count` and `for_each` when the underlying collection can change?",
      back: "`count` indexes instances by numeric position, so removing a middle item shifts every later index and triggers destroy/recreate cascades. `for_each` indexes by a stable key from a map/set, so removing one item only affects that specific key.",
    },
    {
      id: "fc-5",
      front: "You inherit a resource that already exists in the cloud (created manually) but isn't in Terraform state. What's the correct next step, and what must you check before trusting it?",
      back: "Run `terraform import <address> <id>` to record it in state, then run `terraform plan` and reconcile the resource block's arguments until plan shows zero changes — import alone doesn't guarantee your config matches the real resource's attributes.",
    },
    {
      id: "fc-6",
      front: "Why do most teams avoid Terraform workspaces as the sole separation between dev and production?",
      back: "All workspaces under one configuration typically share the same backend and often the same cloud credentials — a much weaker isolation boundary than fully separate state files/backends, so a mistake made while in the wrong workspace can affect production more easily.",
    },
  ],
};
