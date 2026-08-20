import type { Chapter } from "../schema";
import { azureCommands } from "./commands";

export const azureFundamentals: Chapter = {
  id: "azure-fundamentals",
  slug: "fundamentals",
  categoryId: "azure",
  title: "Azure Fundamentals",
  description:
    "The Azure resource hierarchy (tenant through resource), Azure Resource Manager as the single control plane behind the Portal/CLI/Terraform, core networking (VNet, NSG, private endpoints, the LB/App Gateway/Front Door ladder), compute choices (VM through AKS), storage, and databases — explained end to end with the production failure modes an SRE actually gets paged for.",

  summary:
    "Azure is a set of managed services layered on top of Microsoft's global datacenters, all provisioned and governed through one control plane: Azure Resource Manager (ARM). Every resource you create lives inside a hierarchy — tenant, management group, subscription, resource group, region — that exists to answer three questions at every level: who can do what here (identity and RBAC), what does this cost and who pays for it (billing and tags), and what fails together if a region or service goes down (blast radius). Whether you click a button in the Portal, run an `az` command, or apply Terraform, you are issuing the exact same authenticated, authorized ARM API call underneath — which is why understanding ARM, the hierarchy, and a handful of core services (VNets, VMs/AKS/App Service, Storage Accounts, and managed databases) gets you most of the way to being productive and dangerous-in-a-good-way on the platform.",

  whyItExists: `**The general cloud value proposition, from a DevOps/SRE lens:**

- **No more capacity planning for physical hardware.** Before cloud, "we need more capacity" meant a purchase order, a lead time measured in weeks, a physical rack, and someone driving to a datacenter — capacity decisions were made months ahead of actual demand, and being wrong in either direction was expensive (idle hardware, or a stockout during a launch). In Azure, "more capacity" is an API call that resolves in minutes, and can even be automatic (a VM Scale Set or AKS cluster autoscaler reacting to real load).
- **Pay for what you use, not what you provisioned for peak.** A fleet sized for Black Friday sat mostly idle the other 364 days a year under the old model. Elastic compute means you can scale down during quiet periods and scale up ahead of (or automatically during) a spike, paying roughly in proportion to actual usage rather than worst-case provisioning.
- **Managed services remove undifferentiated operational work.** Patching a database's OS and engine, configuring replication for high availability, running nightly backups, rotating TLS certificates on a load balancer — none of this is where your team creates unique value, and all of it is exactly the kind of work a managed service (Azure SQL, AKS's control plane, App Service, Key Vault-issued certs) takes off your plate. This is arguably the single biggest lever cloud gives an SRE team: fewer 3am pages for problems that were never specific to your business logic in the first place.
- **Global reach without building global infrastructure.** Standing up infrastructure in a second geographic region used to mean a second real-world datacenter relationship. In Azure it means picking a different \`--location\` value.

**But cloud also introduces new problems that a pre-cloud team never had to solve:**

- **Cost sprawl.** When capacity is an API call instead of a purchase order, nothing structurally stops a team from leaving oversized resources running, forgetting to deallocate a test environment, or fanning out managed services faster than anyone is tracking spend against. Cost governance (tags, budgets, Azure Advisor, Cost Management) becomes a first-class operational discipline, not an afterthought.
- **IAM complexity.** A single on-prem Active Directory domain is simple compared to a multi-subscription, multi-management-group Azure tenant with dozens of built-in roles, custom roles, managed identities, and service principals — the attack surface and the number of ways to get authorization subtly wrong both grow substantially.
- **Region and Availability Zone failure planning becomes your responsibility, not the provider's.** Azure guarantees the *infrastructure* behind a region or zone is resilient, but it does not automatically make *your application* resilient to a region or zone outage — that's an architecture decision (multi-AZ, multi-region, active-active vs. active-passive) you still have to make and pay for deliberately.
- **A blurrier boundary between "infrastructure" and "code."** When your load balancer, your database's failover behavior, and your DNS all live behind an API instead of a physical rack, your Terraform/Bicep templates *are* your infrastructure documentation — and drift between what's declared and what's actually running becomes a real, ongoing risk in a way it structurally couldn't be when infrastructure changes required physically touching a machine.`,

  simpleExplanation: `**Simple:** Think of Azure as a very large, very well-run shopping mall. You don't own the building, the electricity, or the security guards — you rent exactly the space you need (a subscription and resource groups), the mall enforces who's allowed into which shop (RBAC via Entra ID), you get billed for exactly the space and utilities you used, and if you need a bigger storefront next month, you don't have to build an extension — you just rent more space. The mall also has multiple wings in different cities (regions) so that if one wing has a fire, your business can still operate out of another one — but only if you actually decided to open a second storefront there ahead of time.

**Engineer:** Azure is a globally-distributed set of managed compute, storage, networking, and platform services, all exposed through one authenticated, authorized, versioned control-plane API — Azure Resource Manager. Every resource is scoped inside a hierarchy (tenant → management group → subscription → resource group → resource) that Azure RBAC and Azure Policy both attach to at any level, and every resource lives in a specific region (and can optionally be spread across that region's independent Availability Zones) whose physical failure domain you have to design around explicitly — the platform gives you the building blocks for high availability (zone-redundant storage, zonal VM placement, cross-region replication, traffic-manager-style global routing) but does not turn them on for you by default.`,

  underTheHood: `Every single way you interact with Azure — clicking "Create" in the Portal, running an \`az\` command, applying a Terraform \`azurerm_*\` resource, deploying a Bicep file — ends up as the exact same thing underneath: an authenticated HTTPS request to the **Azure Resource Manager (ARM)** REST API. ARM is the single control plane for the entire platform; there is no back door that mutates a resource without going through it.

Walking through what actually happens when you run \`az vm create\` (or \`terraform apply\`, or click a button — the path is identical from this point on):

1. **The client builds an ARM API request.** The CLI/Terraform/Portal serializes your desired resource definition into a JSON payload and issues a PUT (or PATCH) against \`https://management.azure.com/subscriptions/{sub}/resourceGroups/{rg}/providers/{provider}/{resourceType}/{name}\`.
2. **Authentication via Microsoft Entra ID.** ARM verifies who's calling — a user's interactive token, a service principal's client secret/certificate, a managed identity's token, or a federated workload-identity token from a CI system. If this fails, the request never reaches anything else on this list.
3. **Authorization via Azure RBAC.** ARM checks whether the authenticated identity has a role assignment that permits this specific action (e.g. \`Microsoft.Compute/virtualMachines/write\`) at this scope (the resource group, or a parent scope it inherits from) — role assignments are evaluated additively down the resource hierarchy, so a role granted at the subscription level applies to every resource group underneath it too.
4. **Azure Policy evaluation.** If any Azure Policy assignments apply at this scope (e.g. "deny any Storage Account without \`https\`-only traffic enforced," "require a \`costcenter\` tag on every resource"), they're evaluated here — a \`deny\`-effect policy can reject the request outright before anything is provisioned, the same way a Kubernetes admission webhook can reject a manifest.
5. **ARM routes the request to the correct Resource Provider.** Azure isn't one monolithic service — it's a large set of independently-owned **resource providers**, each responsible for one family of resources: \`Microsoft.Compute\` (VMs, scale sets), \`Microsoft.Network\` (VNets, NSGs, load balancers), \`Microsoft.Storage\`, \`Microsoft.ContainerService\` (AKS), \`Microsoft.Sql\`, \`Microsoft.KeyVault\`, and dozens more. ARM's job at this step is purely to route your request to the provider that actually knows how to fulfill it; ARM itself has no idea how to provision a VM.
6. **The resource provider provisions the actual resource.** \`Microsoft.Compute\` talks to the underlying hypervisor fabric to allocate a VM; \`Microsoft.Network\` programs the software-defined network fabric; \`Microsoft.ContainerService\` stands up (or updates) the managed AKS control plane. This is where the real infrastructure work happens — everything before this step was authentication, authorization, and routing.
7. **ARM persists the resource's state and returns a result.** The resource's properties, provisioning state, and metadata are recorded so that subsequent reads (\`az vm show\`, a Portal refresh, a Terraform \`plan\`) reflect current state, and the original caller gets back a success/failure response — often asynchronously, since many operations (a VM finishing boot, an AKS cluster finishing its control-plane rollout) take longer than a single HTTP request-response cycle, which is why long-running ARM operations return a polling URL rather than blocking.

**Why this matters practically:** because the Portal, CLI, Bicep, and Terraform are all just different front-ends generating the same ARM calls, they are fundamentally interchangeable and (mostly) consistent with each other — a resource created by hand in the Portal can be imported into Terraform state and managed from then on, and a resource created by Terraform can be inspected (though shouldn't be edited) in the Portal. It also explains a very common real-world pain point: **configuration drift**. If someone edits a resource directly in the Portal after it was created by Terraform, ARM has no memory of "this resource is supposed to be managed by Terraform" — it just accepts whatever authorized request comes in next, Portal or CLI or IaC, and the next \`terraform plan\` will show a diff between what Terraform's state file believes exists and what ARM now actually reports.`,

  architecture: {
    type: "flow",
    direction: "vertical",
    caption:
      "Azure's resource hierarchy (governance/identity/billing scope) flowing down into a typical production networking path (Entra ID tenant → ... → resource group → region/AZ → VNet/subnet → edge → compute → data)",
    nodes: [
      {
        id: "tenant",
        label: "Tenant (Microsoft Entra ID)",
        description:
          "The top-level Entra ID directory holding every user, group, service principal, and managed identity for an organization — the root of all authentication. One tenant can contain many subscriptions. Common misconfiguration: treating tenant boundaries loosely in a merger/acquisition or multi-org scenario, ending up with guest-user sprawl and unclear ownership of who is actually authoritative for an identity.",
      },
      {
        id: "management-group",
        label: "Management Group",
        description:
          "An organizational container above subscriptions, used to apply Azure Policy and RBAC once across many subscriptions at a time (e.g. one management group per business unit or environment tier). Common misconfiguration: skipping management groups entirely and applying policy/RBAC per-subscription by hand, which silently drifts as new subscriptions are created and forget to inherit the same guardrails.",
      },
      {
        id: "subscription",
        label: "Subscription",
        description:
          "The primary billing boundary and a hard isolation boundary for some resource limits/quotas. Every resource lives in exactly one subscription. Common misconfiguration: using a single subscription for every environment (dev/staging/prod all mixed together), which makes both cost attribution and blast-radius containment nearly impossible.",
      },
      {
        id: "resource-group",
        label: "Resource Group",
        description:
          "A container for resources that share a lifecycle — typically created and destroyed together. RBAC and cost views are commonly scoped here. Common misconfiguration: grouping resources by resource *type* (\"all storage accounts\") instead of by application/lifecycle, which defeats the entire purpose — you can no longer tear down or reason about one application's footprint as a unit.",
      },
      {
        id: "region-az",
        label: "Region & Availability Zones",
        description:
          "A region is a geographic area with one or more physically separate datacenters (Availability Zones) that have independent power, cooling, and networking. Resources deployed across multiple AZs survive a single datacenter's failure; resources pinned to one AZ (or one that doesn't support zones) do not. Common misconfiguration: assuming 'deployed in Azure' automatically means 'resilient to a datacenter failure' — without explicit zone-redundant configuration, a single-AZ outage takes the resource down regardless of how reliable Azure's overall infrastructure is.",
      },
      {
        id: "vnet-subnet",
        label: "Virtual Network & Subnets",
        description:
          "The private, software-defined network boundary within a region, carved into subnets that segment workloads (app tier, data tier, private-endpoint tier) for both routing and security purposes. Common misconfiguration: a flat, single-subnet VNet with everything in it, so a security rule that should only apply to the database tier ends up either too permissive (applied VNet-wide) or impossible to express cleanly.",
      },
      {
        id: "nsg-routing",
        label: "NSG & Route Table",
        description:
          "The Network Security Group is a stateful allow/deny firewall attached to a subnet or NIC; the Route Table overrides Azure's default system routes (e.g. to force traffic through a firewall/NVA appliance). Common misconfiguration: an NSG rule allowing inbound traffic from `0.0.0.0/0` (any source) 'just to get something working,' left in place indefinitely.",
      },
      {
        id: "edge",
        label: "Edge: Public IP / Load Balancer / App Gateway / Front Door",
        description:
          "The internet-facing entry point — anything from a bare public IP straight on a VM, up through a Layer-4 Load Balancer, a Layer-7 Application Gateway (with WAF), to Azure Front Door's global anycast edge. Common misconfiguration: exposing a public IP directly on a VM/App Service instead of terminating all inbound traffic at one governed edge layer, losing centralized WAF/TLS/rate-limiting coverage.",
      },
      {
        id: "compute",
        label: "Compute: VM / VMSS / App Service / Container Apps / AKS",
        description:
          "Where your workload actually executes — chosen based on how much operational control you need versus how much you want Azure to manage for you. Common misconfiguration: defaulting to raw VMs for a stateless web app that would be far simpler, cheaper, and more resilient on App Service or Container Apps, taking on patching/scaling/HA responsibility that wasn't necessary.",
      },
      {
        id: "data",
        label: "Data: Storage Account / Azure SQL / Cosmos DB / PostgreSQL",
        description:
          "The persistence layer — object/file/queue/table storage, or a managed relational/NoSQL database. Common misconfiguration: choosing local-redundant (LRS) storage or a single-region database for data that's actually business-critical, so a regional/zone failure is also a data-loss or extended-downtime event rather than just a compute failover.",
      },
    ],
  },

  howItWorks: `## Core concepts

**Tenant** — the Microsoft Entra ID directory that is the ultimate root of identity for an organization: every user, group, service principal, and managed identity lives in exactly one tenant. Subscriptions trust exactly one tenant for authentication (though a subscription can be transferred between tenants in specific scenarios). It exists because authentication has to be anchored somewhere org-wide, independent of how many subscriptions or projects that org later spins up.

**Management Group** — a container above subscriptions purely for applying Azure Policy and RBAC once across many subscriptions instead of repeating the same configuration per subscription. It exists to solve governance at scale: without it, "every subscription must enforce this security baseline" is a manual, per-subscription checklist instead of one assignment that automatically covers every subscription (including future ones) under that management group.

**Subscription** — the billing boundary and the scope at which many quotas/limits are enforced (e.g. total vCPU cores per region). It exists because an organization needs a hard line for "whose budget did this cost" and "what's the blast radius if this whole boundary is compromised or deleted" — most companies use separate subscriptions per environment (dev/staging/prod) or per major business unit for exactly this reason.

**Resource Group** — a logical container for resources that share a lifecycle, most commonly used to scope RBAC, apply tags for cost tracking, and enable "delete everything for this app/environment in one command." It exists because "which resources belong together" is a question every operational task (teardown, cost attribution, access control) needs answered, and resource groups are the one place that answer is authoritative.

**Region** — a specific geographic area (e.g. East US, West Europe) containing one or more physically independent datacenters. **Availability Zone** — a physically separate datacenter within a region, with independent power, cooling, and networking from other zones in the same region, connected by low-latency, high-bandwidth links. They exist because a single datacenter is a single point of failure no matter how well-run it is — spreading a workload across zones (or, for disaster-level events, across regions entirely) is the only way to survive the loss of one facility.

**Tags** — arbitrary key-value metadata (e.g. \`env=prod\`, \`costcenter=platform\`, \`owner=payments-team\`) attached to any resource or resource group. They exist because the resource hierarchy alone (subscription/resource group) is often too coarse for cost attribution and inventory — tags let you slice spend and ownership along dimensions the hierarchy itself doesn't capture.

**RBAC (Role-Based Access Control)** — the authorization model that determines who can do what at which scope, via role assignments (a security principal + a role definition + a scope). It exists because "can this identity create/read/delete this specific kind of resource, here specifically" needs a single consistent enforcement point across every resource type — RBAC is that point, and every ARM call is checked against it.

**Managed Identity** — an identity automatically created and managed by Azure *for a specific resource* (a VM, an App Service, an AKS cluster), usable to authenticate to other Azure services without any credential ever being stored, rotated, or leaked by a human. It exists to solve the "how does my app authenticate to Key Vault/Storage/SQL without a hardcoded secret" problem structurally, rather than relying on developers to handle secrets correctly every time.

## Networking

**VNet (Virtual Network)** — a private, software-defined network scoped to a region, giving your resources isolated IP address space and a boundary for routing and security policy. It exists so cloud resources get the same private-network isolation an on-prem network provided, without needing physical switches/routers.

**Subnet** — a subdivision of a VNet's address space, the actual scope most Azure networking features (NSGs, route tables, delegation to a specific service like App Service VNet integration) attach to. Subnetting exists so different tiers of an application (web, app, data) can have different security rules and routing behavior rather than one flat, undifferentiated network.

**NSG (Network Security Group)** — a stateful, priority-ordered allow/deny firewall attached to a subnet or a NIC. It exists to enforce least-privilege network access at the packet level — by default, nothing from the internet can reach a VNet's resources until an NSG rule explicitly allows it.

**Route Table** — overrides Azure's default system routes (which normally route VNet-internal traffic directly and internet-bound traffic straight out). It exists for scenarios like forcing all outbound traffic through a network virtual appliance (firewall, proxy) for inspection, instead of letting it egress directly.

**Public IP vs. Private IP** — a public IP is internet-routable and exposes a resource directly to the internet; a private IP is only reachable from within the VNet (or a peered/connected network). The distinction exists because "reachable from the internet" should be a deliberate, narrow decision, not a default — most resources in a well-architected environment have only a private IP.

**Private Endpoint vs. Service Endpoint** — both let VNet resources reach a PaaS service (Storage, SQL, Key Vault) without traversing the public internet, but they solve it differently. A **Service Endpoint** keeps the PaaS service's public endpoint but optimizes the route and lets the service's firewall restrict access to specific subnets — the service is still reachable via a public IP from outside your VNet unless its own firewall blocks that. A **Private Endpoint** actually injects a private IP for that specific PaaS resource directly into your VNet (via a private DNS zone mapping its normal hostname to that private IP) — the service effectively becomes part of your private network, with no public exposure at all. Private Endpoints are the stronger, now generally-preferred pattern; Service Endpoints are a lighter-weight, older mechanism still seen in existing environments.

**NAT Gateway** — provides a stable, shared set of public IPs for *outbound-only* traffic from a subnet, instead of every VM needing its own public IP (or fighting over a Load Balancer's limited SNAT port allocation under load). It exists specifically to solve **SNAT port exhaustion** — a real production failure mode where many VMs behind a Load Balancer, making many simultaneous outbound connections, run out of available source ports and start silently failing new outbound connections.

**Load Balancer vs. Application Gateway vs. Front Door vs. WAF** — these solve traffic distribution at different layers and different scopes, and are frequently confused:
- **Load Balancer** operates at Layer 4 (TCP/UDP) — it doesn't understand HTTP at all, just distributes connections across a backend pool based on a health probe. Fast, simple, regional.
- **Application Gateway** operates at Layer 7 (HTTP/HTTPS) within a region — it understands paths, hostnames, and headers, can terminate TLS, and can route based on URL path or host. Optionally bundles a **WAF (Web Application Firewall)** — a rule engine (commonly OWASP Core Rule Set-based) that inspects HTTP request content for known attack patterns (SQL injection, XSS) and blocks matches before they ever reach your application.
- **Front Door** operates at Azure's global edge, in front of multiple regions — it does global HTTP(S) load balancing/failover across regions, edge caching, and can also carry a WAF. It exists for the specific problem Application Gateway can't solve alone: routing a user to the *nearest healthy region* and failing over globally if one region goes down.
- In a well-architected multi-region app, these often stack: Front Door (global entry + WAF) → regional Application Gateway (path routing + regional WAF) → regional Load Balancer (spreading TCP connections across VM/AKS backends).

**VPN Gateway vs. ExpressRoute** — both connect an on-premises network to a VNet, but differently. A **VPN Gateway** creates an encrypted tunnel over the public internet — cheaper and faster to stand up, but subject to internet variability (latency, jitter, best-effort throughput). **ExpressRoute** is a private, dedicated circuit through a connectivity provider that never touches the public internet — higher bandwidth, more predictable latency, and typically an SLA-backed connection, but it costs more and takes longer to provision (physical circuit setup). VPN is the right default for most connectivity; ExpressRoute is chosen when workloads have strict, predictable-latency or high-throughput requirements (e.g. a large on-prem data migration, or a hybrid architecture where milliseconds of jitter genuinely matter).

## Compute

**VM (Virtual Machine)** — a full, general-purpose machine you fully control: choose the OS, install anything, and you own patching, scaling, and availability configuration yourself. Choose it when you need OS-level control (specific kernel modules, legacy software with unusual dependencies) that no higher-level service can accommodate.

**VM Scale Sets (VMSS)** — a group of identical, load-balanced VMs that can scale in/out automatically based on metrics or a schedule, and roll out updates across instances in a controlled way. Choose it over standalone VMs whenever you need more than one instance of the same VM-based workload for capacity or availability.

**App Service** — a fully managed platform for web apps and APIs: you deploy code (or a container image) and Azure handles the OS, runtime patching, scaling, and load balancing across instances. Choose it for typical stateless web apps/APIs where you don't need OS-level control — it's the lowest-operational-overhead option for that shape of workload.

**Function Apps (Azure Functions)** — a serverless compute model that runs your code in response to triggers (HTTP request, queue message, timer) and scales to zero when idle, billed per execution rather than per always-on instance. Choose it for event-driven, bursty, or infrequent workloads where paying for an always-on instance would be wasteful.

**Container Apps** — a managed platform for running containers with built-in scaling (including scale-to-zero) and Kubernetes-based primitives (revisions, traffic splitting, KEDA-based event-driven autoscaling) *without* you managing a Kubernetes control plane or nodes at all. Choose it when you want containers and microservice patterns (multiple revisions, gradual traffic shifting) but don't need or want full Kubernetes API surface and operational responsibility.

**AKS (Azure Kubernetes Service)** — a managed Kubernetes control plane where you still own and operate the node pools and everything you deploy onto the cluster, in exchange for the full Kubernetes API and ecosystem (custom controllers/operators, Helm charts, service meshes, fine-grained scheduling). Choose it when you specifically need Kubernetes' extensibility and portability, are running many services that benefit from shared cluster infrastructure, or are already standardized on Kubernetes tooling — not as a default first choice for a single simple app.

**Choosing among them, practically:** the general gradient is control versus operational overhead. VM gives maximum control and maximum operational responsibility. App Service/Container Apps/Functions give increasing amounts of "Azure manages this for you" at the cost of some flexibility. AKS sits apart from that gradient — it trades the *simplicity* of the PaaS options for the *portability and extensibility* of the full Kubernetes ecosystem, at the cost of you still operating node pools and cluster-level concerns. The number one anti-pattern is choosing AKS by default "because that's what we know" for a workload that would be simpler, cheaper, and lower-maintenance on App Service or Container Apps.

## Storage

**Storage Account** — the top-level namespace for Blob, File, Queue, and Table storage; its globally-unique name becomes part of every data endpoint's hostname. It exists as the single billing/management/replication boundary that all four storage services underneath it share.

**Blob storage** — unstructured object storage (files, backups, images, logs) accessed over HTTP(S), the Azure equivalent of S3. **File storage** — fully managed SMB/NFS file shares that can be mounted like a traditional network drive, for workloads that specifically need a filesystem interface rather than an object API. **Queue storage** — a simple, at-least-once message queue for decoupling application components. **Table storage** — a NoSQL key-value store for simple, high-scale structured data without the overhead of a full database.

**Access tiers (Hot / Cool / Archive)** — Blob storage lets you set a per-blob or per-account access tier trading storage cost against retrieval cost/latency: **Hot** is optimized for frequently-accessed data (higher storage cost, lowest access cost/latency); **Cool** is for infrequently accessed data kept for at least 30 days (lower storage cost, higher access cost); **Archive** is for rarely-accessed data kept for months/years (lowest storage cost, but retrieval can take hours, not milliseconds). Getting this wrong in either direction is a real cost lever — Hot-tiering data nobody reads wastes money every month; Archive-tiering data that turns out to need frequent access creates painful retrieval latency and cost.

**SAS (Shared Access Signature)** — a time-limited, scope-limited token granting access to specific storage resources (e.g. "read-only access to this one blob, expiring in one hour") without sharing the storage account's master key. It exists so you can grant narrow, temporary, revocable access (e.g. to a client uploading a file directly to Blob storage) without handing out account-wide credentials.

**Replication (LRS / ZRS / GRS / GZRS)** — **LRS** (Locally Redundant Storage) keeps three synchronous copies within a single datacenter — survives disk/node failure, not a datacenter outage. **ZRS** (Zone-Redundant Storage) synchronously replicates across three Availability Zones in the region — survives a full datacenter/zone failure. **GRS** (Geo-Redundant Storage) asynchronously replicates to a secondary, distant region — survives a regional disaster, but the secondary copy can lag behind (data loss on failover is possible for very recent writes). **GZRS** combines both: zone-redundant in the primary region, plus async geo-replication to a secondary region. Choosing among these is a direct, deliberate trade of cost against exactly which failure domain your data needs to survive.

## Databases

**Azure SQL Database** — a fully managed relational database, wire-compatible with SQL Server, with automated backups, patching, and built-in high-availability options. Choose it for relational, transactional workloads with an existing SQL Server-oriented team/toolchain, or where strong relational consistency and complex joins/transactions are core requirements.

**Cosmos DB** — a globally-distributed, multi-model NoSQL database with single-digit-millisecond latency SLAs, tunable consistency levels (from strong to eventual), and native multi-region write support. Choose it when you need horizontal scale-out beyond what a single relational instance can offer, global active-active distribution, or a flexible schema (document/key-value/graph) — and when your team is prepared to design around its data-modeling and partitioning requirements, which differ meaningfully from relational design.

**Azure Database for PostgreSQL / MySQL** — fully managed open-source relational database engines, for teams already standardized on Postgres or MySQL who want managed patching/backup/HA without giving up wire-level compatibility with the open-source engine and its ecosystem (extensions, existing tooling, existing team expertise). Choose these over Azure SQL specifically when the team's existing skillset, application drivers, or extension requirements are Postgres/MySQL-specific rather than SQL Server-specific.

**Choosing among them, practically:** if the data is fundamentally relational and the team already thinks in SQL Server, Azure SQL is the default. If the team is Postgres/MySQL-native (open-source ecosystem, specific extensions, existing migration from self-hosted), the corresponding managed open-source option preserves that investment. Cosmos DB is the right call specifically when you have a genuine need for global distribution, extreme scale, or flexible/semi-structured data models — reaching for it "because it's Azure's fanciest database" for a workload that's really just a few relational tables with normal traffic is a common and costly overcorrection.`,

  realWorldExample: `**Scenario:** A retail company's order-processing web app, running in Azure's East US region, starts throwing 5xx errors and timeouts across the board. Customers can't check out. The on-call SRE has about five minutes to figure out "is this us, or is this Azure" before escalating further.

**Step 1 — Check Azure Service Health, not just the app's own dashboards.** The Azure Portal's Service Health blade (or the Service Health REST API/webhook, ideally already wired into the team's alerting) reports active service issues and planned maintenance for the subscription's actual resources, in the actual regions they're deployed in — as distinct from the general azure.status.microsoft.com page, which reports broad, sometimes irrelevant, platform-wide status. Service Health confirms: yes, there is an active issue affecting Virtual Machines and Storage in East US, acknowledged by Microsoft, with an incident ID and an estimated next-update time.

**Step 2 — Check Resource Health for the specific affected resources.** Resource Health (per-resource, under each resource's own blade) shows whether *this specific VM/VMSS/AKS node pool* is reporting itself as Unavailable due to a platform-level event versus a user-caused issue (e.g. the VM was stopped, or is unresponsive for an unrelated reason). This distinction matters immediately: a platform-level Unavailable means there is nothing to fix on the application side — the right action is failover, not debugging your own code.

**Step 3 — Determine what the architecture actually supports.** This is where prior design decisions either pay off or don't:
- If the app was deployed **across multiple Availability Zones within East US**, and the outage is zone-scoped (not affecting the whole region), traffic should already be draining away from the affected zone automatically via the zone-redundant Load Balancer/Application Gateway — the SRE's job is to *confirm* this is happening (check per-zone health/traffic metrics), not manually intervene.
- If the outage is **region-wide**, and the app was deployed **only in East US with no secondary region**, there is no failover to execute — the honest, immediate action is to declare the incident, communicate expected impact and Microsoft's own ETA to stakeholders, and wait; no amount of application-level troubleshooting fixes a regional platform outage.
- If the app **does have a secondary region** (e.g. West US, in an active-passive or active-active configuration behind Azure Front Door or Traffic Manager), the mitigation is to fail traffic over to the healthy region — either automatically (if health-probe-based failover was configured, which is the better design) or manually redirecting Front Door's routing if it wasn't.

**What actually happened in this incident:** the app had been deployed only in a single Availability Zone within East US (the team had checked a box for "zone redundant" on the Load Balancer, but the underlying App Service Plan had never been reconfigured to run zone-redundant instances after a migration a year earlier — a classic "we thought we had HA" gap that nobody had verified end to end since). With no working zone or regional redundancy, the honest mitigation was "wait for Microsoft," and the true root cause discovered afterward was an unverified assumption about redundancy configuration that had silently drifted out of sync with what the team believed was deployed.

**The lasting lesson:** "deployed in Azure" is not the same as "resilient to an Azure outage." Multi-AZ and multi-region resilience are architecture decisions that have to be deliberately built, deliberately tested (a chaos/failover drill, not just a configuration checkbox), and periodically re-verified — because compute/App Service Plan changes, storage replication settings, and DNS/traffic-routing configuration can all silently drift out of the resilient state they were originally set up in, and the only way to find out before an incident is to actually simulate the failure.`,

  commands: azureCommands,

  lab: {
    objective:
      "Use the Azure CLI to build the exact resource hierarchy and networking path covered in this chapter's architecture diagram by hand: a resource group, a VNet with two subnets (app and data tiers), an NSG locking down the app subnet, and a VM — then verify connectivity end to end and clean everything up.",
    architecture:
      "Resource Group → VNet (10.0.0.0/16) → Subnet: app (10.0.1.0/24, NSG-protected) + Subnet: data (10.0.2.0/24) → VM (in the app subnet, private IP only) → verified via a temporary jump path, then torn down.",
    prerequisites: [
      "Azure CLI installed and authenticated (`az login`) against a subscription you have Contributor access to",
      "A unique naming convention decided ahead of time for anything globally-unique (storage account names, DNS labels) to avoid collisions",
      "Comfort with basic `ssh`/`curl` for connectivity verification",
    ],
    steps: [
      "Set your working subscription explicitly and confirm it: `az account set --subscription \"<your-subscription>\"` then `az account show -o table` — never assume the default.",
      "Create the resource group: `az group create --name rg-lab-eastus --location eastus`.",
      "Create the VNet with its first subnet (app tier): `az network vnet create --resource-group rg-lab-eastus --name vnet-lab --address-prefix 10.0.0.0/16 --subnet-name subnet-app --subnet-prefix 10.0.1.0/24`.",
      "Add the second subnet (data tier): `az network vnet subnet create --resource-group rg-lab-eastus --vnet-name vnet-lab --name subnet-data --address-prefix 10.0.2.0/24`.",
      "Create an NSG for the app subnet and associate it: `az network nsg create --resource-group rg-lab-eastus --name nsg-app`, then `az network vnet subnet update --resource-group rg-lab-eastus --vnet-name vnet-lab --name subnet-app --network-security-group nsg-app`.",
      "Add a rule allowing inbound SSH only from your own current IP (never `0.0.0.0/0`): `az network nsg rule create --resource-group rg-lab-eastus --nsg-name nsg-app --name allow-ssh-from-me --priority 100 --direction Inbound --access Allow --protocol Tcp --source-address-prefixes <your-public-ip>/32 --destination-port-ranges 22`.",
      "Create the VM in the app subnet, with a public IP for lab purposes only: `az vm create --resource-group rg-lab-eastus --name vm-lab01 --image Ubuntu2204 --vnet-name vnet-lab --subnet subnet-app --admin-username azureuser --generate-ssh-keys --size Standard_B2s`.",
      "Verify connectivity: `ssh azureuser@<public-ip-from-previous-output>` and confirm you land on the VM; then from inside the VM, confirm its private IP is in the 10.0.1.0/24 range with `hostname -I`.",
      "Confirm the NSG is actually doing its job: temporarily remove your allow rule (`az network nsg rule delete --resource-group rg-lab-eastus --nsg-name nsg-app --name allow-ssh-from-me`) and re-attempt the SSH connection — it should now hang/time out, proving the NSG (not luck) was what let you in before. Re-create the rule afterward if you want to keep working.",
      "Clean up everything in one step: `az group delete --name rg-lab-eastus --yes --no-wait`.",
    ],
    expectedOutput:
      "After creation, `az network vnet subnet list --resource-group rg-lab-eastus --vnet-name vnet-lab -o table` shows both subnets with their correct address prefixes; `ssh` succeeds while the allow rule exists and hangs once it's deleted, directly demonstrating the NSG's effect rather than just trusting the configuration on paper. `az group delete` removes the resource group and every resource inside it in one asynchronous operation.",
    challenge:
      "Redo the lab, but instead of a public IP directly on the VM, remove the public IP entirely, add an Azure Bastion resource to the VNet, and connect through Bastion instead — reflecting how production environments actually avoid exposing management ports to the internet at all.",
    solution:
      "Recreate the VM with `--public-ip-address \"\"` (no public IP). Provision a small dedicated `AzureBastionSubnet` (a required, reserved subnet name) inside the VNet, deploy a Bastion resource pointing at it, and connect via `az network bastion ssh --name <bastion-name> --resource-group rg-lab-eastus --target-resource-id <vm-resource-id> --auth-type ssh-key --username azureuser`. The VM never has a public IP at any point — Bastion terminates the browser/CLI session and proxies it privately over the VNet, which is the production-grade equivalent of what the base lab approximated with a public IP and a locked-down NSG rule.",
    interviewTakeaway:
      "The single most valuable habit this lab builds: never trust that a network security control is doing what you think it's doing — actually test the negative case (remove the rule, confirm access breaks) the same way you'd test a positive case, because an NSG rule that looks correct in the Portal/CLI output is not proof it's the thing actually granting or blocking access in practice.",
  },

  troubleshootingScenarios: [
    {
      id: "vm-unreachable-nsg",
      title: "VM unreachable (NSG rule blocking traffic)",
      symptoms: [
        "SSH/RDP or an application port on a VM times out from a specific source, but the VM shows as Running and healthy in the Portal",
        "The same VM is reachable from some sources (e.g. inside the VNet) but not others (e.g. the internet, or a specific on-prem range)",
      ],
      possibleCauses: [
        "An NSG attached to the subnet or the VM's NIC has no explicit allow rule for the calling source/port, and falls through to the implicit deny-from-internet default rule",
        "An NSG rule exists but has a higher priority number than a conflicting deny rule, so the deny is evaluated first and wins",
        "A Route Table associated with the subnet is redirecting traffic through an NVA/firewall appliance that is itself blocking or misrouting the traffic",
        "The VM's own OS-level firewall (e.g. `ufw`, Windows Firewall) is separately blocking the port, independent of the NSG entirely",
      ],
      commands: [
        "az network nsg list --resource-group <rg> -o table",
        "az network nsg rule list --resource-group <rg> --nsg-name <nsg> -o table",
        "az network watcher test-connectivity --resource-group <rg> --source-resource <vm-id> --dest-address <target> --dest-port <port>",
        "az vm run-command invoke --resource-group <rg> --name <vm> --command-id RunShellScript --scripts \"sudo ufw status\"",
      ],
      rootCause:
        "`az network nsg rule list` (sorted by priority) shows exactly which rule — explicit or the implicit default deny — is evaluated first for the traffic in question; Network Watcher's `test-connectivity` goes further and reports the exact hop/rule that dropped the packet, distinguishing an NSG block from a routing or OS-firewall issue in one call.",
      fix:
        "Add or reprioritize an NSG rule to explicitly allow the required source/port at a priority number lower than any conflicting deny rule, correct the Route Table if traffic is being misrouted through an NVA, or fix the VM's own OS-level firewall if the NSG was never actually the blocker.",
      prevention:
        "Default every subnet to deny-most-things-explicitly rather than relying on implicit rules, document why each NSG rule exists (source, purpose, expiry if temporary), and run Network Watcher connectivity checks as part of any new network path's rollout instead of only testing manually.",
    },
    {
      id: "private-endpoint-dns",
      title: "Private endpoint DNS not resolving correctly",
      symptoms: [
        "A VM/AKS pod inside the VNet still resolves a PaaS resource's hostname (e.g. a Storage Account or Key Vault) to its public IP instead of the expected private IP",
        "Connectivity works from outside the VNet (over the public endpoint) but the private endpoint appears to have no effect from inside it",
      ],
      possibleCauses: [
        "No Private DNS Zone is linked to the VNet for that service's private-endpoint DNS zone (e.g. `privatelink.blob.core.windows.net`)",
        "A Private DNS Zone exists but isn't linked to *this specific* VNet (common in hub-and-spoke topologies where the zone is linked to the hub but a spoke VNet was missed)",
        "The client is using a custom DNS server (not Azure-provided DNS) that isn't configured to forward private-link zone queries correctly",
        "The Private Endpoint was created after the client already cached the public DNS resolution (client-side or resolver-side TTL caching)",
      ],
      commands: [
        "az network private-endpoint list --resource-group <rg> -o table",
        "az network private-dns link vnet list --resource-group <rg> --zone-name privatelink.blob.core.windows.net -o table",
        "nslookup <storage-account>.blob.core.windows.net",
        "az network private-dns record-set a list --resource-group <rg> --zone-name privatelink.blob.core.windows.net",
      ],
      rootCause:
        "`nslookup` from inside the affected VNet showing the service's *public* IP (not a 10.x/private address) is the direct symptom; cross-checking whether the relevant Private DNS Zone is actually linked to *this* VNet (not just created somewhere in the subscription) almost always identifies the gap, since an unlinked zone silently has zero effect on resolution.",
      fix:
        "Link the correct `privatelink.*` Private DNS Zone to the affected VNet (`az network private-dns link vnet create`), ensure custom DNS servers forward the relevant zone queries to Azure-provided DNS or the private zone directly, and flush any stale client-side DNS cache after making the fix.",
      prevention:
        "In hub-and-spoke architectures, use Azure Policy to automatically link every required Private DNS Zone to every new spoke VNet rather than relying on a manual per-VNet checklist, and always verify private-endpoint DNS resolution as an explicit step right after provisioning, not just the endpoint's existence in the Portal.",
    },
    {
      id: "app-service-503",
      title: "App Service deployment succeeds but app returns 503",
      symptoms: [
        "`az webapp deployment source config-zip` (or a CI/CD deploy step) reports success",
        "Requests to the app's URL return `503 Service Unavailable` immediately or after a delay",
      ],
      possibleCauses: [
        "The app failed to start (crashed on startup) due to a missing environment variable/connection string, an unhandled exception, or a runtime/version mismatch between the deployed code and the App Service's configured stack version",
        "The App Service Plan is out of capacity/quota for the tier (e.g. hit its instance or memory limit) and can't actually run the new deployment's instances",
        "A deployment slot swap left the app pointing at an unhealthy slot, or a health check/warm-up path itself is failing",
        "The app is cold-starting on a tier/plan without \"Always On\" enabled, and the very first request after idle is timing out during startup",
      ],
      commands: [
        "az webapp log tail --resource-group <rg> --name <app-name>",
        "az webapp show --resource-group <rg> --name <app-name> --query state",
        "az webapp config appsettings list --resource-group <rg> --name <app-name>",
        "az webapp deployment list-publishing-profiles --resource-group <rg> --name <app-name>",
      ],
      rootCause:
        "`az webapp log tail` streamed immediately after a fresh deploy attempt almost always shows the actual startup exception or missing-config error directly in the platform's own startup logs — a 503 with no obvious application error in normal logs is the signature of the app never successfully starting in the first place, as opposed to an app that started and then errored on a specific request.",
      fix:
        "Correct the missing/incorrect app setting or connection string, align the runtime stack version between the deployment artifact and the App Service configuration, or scale the App Service Plan to a tier with enough capacity; if the issue is cold-start related, enable \"Always On\" (not available on the Free/Shared tier) so the app doesn't unload when idle.",
      prevention:
        "Deploy to a staging slot first and confirm a successful health check there before swapping to production, keep app settings/connection strings in Key Vault references rather than hand-typed values that can silently drift from what the code expects, and enable Always On plus a warm-up path for any customer-facing app.",
    },
    {
      id: "managed-identity-403",
      title: "Managed identity role assignment missing causing 403 from a dependent service",
      symptoms: [
        "An application running on a VM/App Service/AKS pod with a managed identity enabled gets a `403 Forbidden` (or `AuthorizationFailed`) calling another Azure service (Key Vault, Storage, SQL)",
        "The same managed identity authenticates successfully (gets a token) but is rejected by the target service specifically, not by Entra ID itself",
      ],
      possibleCauses: [
        "The managed identity was never granted an RBAC role assignment on the target resource (authentication succeeded, but there's no authorization at all)",
        "A role assignment exists but at the wrong scope (e.g. assigned on a different resource group than the one actually containing the target resource)",
        "The wrong role was assigned (e.g. a Reader role that doesn't include the specific data-plane action the app is trying to perform, such as reading a Key Vault secret's *value* versus just its metadata)",
        "The target resource's own access policy/firewall (for resources still using the legacy access-policy model instead of RBAC) wasn't updated in addition to (or instead of) an RBAC assignment",
      ],
      commands: [
        "az role assignment list --assignee <managed-identity-principal-id> --all -o table",
        "az role assignment list --scope <target-resource-id> -o table",
        "az keyvault show --name <vault> --query properties.enableRbacAuthorization",
        "az monitor activity-log list --resource-id <target-resource-id> --status Failed",
      ],
      rootCause:
        "`az role assignment list --assignee <principal-id> --all` showing zero results (or a role assignment scoped somewhere other than the actual target resource) is the direct confirmation that authentication succeeded but authorization never existed — this is distinct from a token/authentication failure, which would fail before the target service ever evaluates a permission.",
      fix:
        "Create the correct role assignment (e.g. `Key Vault Secrets User`, `Storage Blob Data Reader`) at the specific resource scope the identity actually needs, matching the exact data-plane action being attempted rather than an unrelated management-plane role, and — for resources still on the legacy access-policy model — update that policy in addition to any RBAC assignment.",
      prevention:
        "Standardize on the RBAC authorization model (not legacy access policies) for Key Vault and other resources that support both, treat 'grant the managed identity access' as a mandatory, code-reviewed step of provisioning a new dependency (not an afterthought discovered via a production 403), and use Azure Policy to flag managed identities with zero role assignments as a signal something was missed.",
    },
    {
      id: "region-service-outage",
      title: "Region/service outage affecting a production app",
      symptoms: [
        "Elevated 5xx errors, timeouts, or complete unavailability across an entire application, with no recent deployment or config change to explain it",
        "The pattern affects multiple unrelated resources/apps simultaneously, not just one service",
      ],
      possibleCauses: [
        "An actual Azure platform incident affecting one or more services in the deployed region (confirmed via Service Health, not assumed)",
        "A single-region or single-AZ deployment with no failover path, so any regional/zonal disruption is a full outage rather than a degraded-but-surviving state",
        "A shared dependency (DNS, a specific storage account, a regional Key Vault) that many otherwise-independent services all rely on, turning one platform issue into an apparently unrelated multi-service incident",
        "Traffic-routing/failover configuration (Front Door/Traffic Manager health probes) that exists on paper but was never actually verified to trigger correctly during a real failure",
      ],
      commands: [
        "az account show -o table",
        "(Portal) Service Health blade — filter by subscription and affected region/service",
        "(Portal) Resource Health blade — per affected resource",
        "az monitor activity-log list --resource-group <rg> --status Failed --start-time <iso8601>",
      ],
      rootCause:
        "Service Health confirming an acknowledged Microsoft-side incident for the exact services/region in question is the deciding fact that separates 'this is an Azure outage, stop debugging your own code' from 'this looks like an outage but is actually something in our own configuration' — Resource Health per-resource then narrows whether *your specific* resources are the ones affected, versus a broader regional issue that happens to not be hitting you.",
      fix:
        "If a failover path exists (multi-AZ or multi-region), execute or confirm automatic failover is actually occurring and traffic is draining to healthy infrastructure; if no failover path exists, there is no application-level fix — communicate expected impact and Microsoft's ETA to stakeholders and monitor Service Health for resolution.",
      prevention:
        "Design and actually test (not just configure) multi-AZ and, for critical services, multi-region resilience — a periodic failover drill is the only way to know a health-probe-based failover truly works, since configuration can silently drift out of a resilient state over time without anyone noticing until the real outage arrives.",
    },
  ],

  commonMistakes: [
    "Writing NSG rules with `source-address-prefixes '*'` (equivalent to 0.0.0.0/0) 'temporarily' to unblock testing, and never tightening them — the single most common finding in real Azure security reviews.",
    "Hardcoding credentials/connection strings in app settings or source code instead of using managed identities plus Key Vault — creating exactly the credential-leak risk managed identities exist to eliminate.",
    "Deploying business-critical workloads to a single region (or a single Availability Zone) with no tested failover path, discovering the gap only during a real regional outage.",
    "Skipping resource tagging (`env`, `costcenter`, `owner`) at creation time, making cost attribution and ownership tracing nearly impossible months later when the tag would actually matter.",
    "Ignoring Azure Advisor and Cost Management recommendations as noise, missing early, low-effort signals about idle/oversized resources, missing redundancy, or avoidable security exposure.",
    "Treating the Portal as the source of truth for infrastructure that's supposed to be managed by Terraform/Bicep — manual Portal edits silently drift from IaC state until the next `plan`/`apply` either reverts them unexpectedly or fights with them.",
  ],

  bestPractices: [
    "Structure resource groups by application + environment + lifecycle, not by resource type, so an entire environment's blast radius and cost are both easy to reason about and safe to tear down as a unit.",
    "Use managed identities plus Key Vault for every credential an Azure-hosted workload needs, and scope every RBAC role assignment to the narrowest resource and role that satisfies the actual need.",
    "Tag every resource at creation time (`env`, `costcenter`, `owner` at minimum) and enforce it with Azure Policy rather than relying on humans to remember.",
    "Deliberately design and periodically test multi-AZ (at minimum) and multi-region (for critical services) resilience — a failover path that has never been tested is not a verified failover path.",
    "Prefer Private Endpoints over public endpoints plus firewall rules for PaaS services your workloads depend on, and verify DNS resolution end to end after provisioning, not just the endpoint's existence.",
    "Run `az deployment group create --what-if` (or Terraform `plan`) as a mandatory gate before every production infrastructure change, and treat unexpected resource replacements it reveals as a stop-and-investigate signal, not noise to click through.",
  ],

  comparisons: [
    {
      id: "compute-choices",
      title: "Compute choices",
      columns: ["VM", "App Service", "Container Apps", "AKS"],
      rows: [
        {
          aspect: "Control level",
          values: [
            "Full OS-level control — you choose the kernel, install anything, configure everything",
            "No OS access — you control application code/config and a handful of platform settings only",
            "Container-level control — you control the image and app config, not the underlying host or orchestration layer",
            "Full Kubernetes API surface — you control workloads, networking policy, and cluster-level configuration, but not the managed control plane itself",
          ],
        },
        {
          aspect: "Scaling model",
          values: [
            "Manual, or via a separate VM Scale Set configuration you own",
            "Built-in autoscale rules (metric- or schedule-based) managed by the platform",
            "Built-in autoscale including scale-to-zero, with KEDA-based event-driven triggers",
            "HorizontalPodAutoscaler / cluster autoscaler — powerful but something you configure and operate yourself",
          ],
        },
        {
          aspect: "Operational overhead",
          values: [
            "Highest — you own OS patching, scaling configuration, and availability design end to end",
            "Low — Azure patches the OS/runtime and handles load balancing across instances for you",
            "Low — no nodes or control plane to manage, only your container and its config",
            "Moderate to high — control plane is managed by Azure, but node pools, upgrades, and cluster add-ons are still your responsibility",
          ],
        },
        {
          aspect: "Ideal use case",
          values: [
            "Legacy software, specific OS/kernel dependencies, or workloads no higher-level service can accommodate",
            "Typical stateless web apps and APIs where minimizing operational overhead matters more than infrastructure control",
            "Containerized microservices needing simple scaling and traffic-splitting without adopting full Kubernetes",
            "Teams standardized on Kubernetes, needing its extensibility (operators, service mesh, CRDs) or running many services that benefit from shared cluster infrastructure",
          ],
        },
      ],
    },
    {
      id: "edge-traffic-options",
      title: "Load Balancer vs Application Gateway vs Front Door",
      columns: ["Load Balancer", "Application Gateway", "Front Door"],
      rows: [
        {
          aspect: "OSI layer",
          values: [
            "Layer 4 (TCP/UDP) — no visibility into HTTP content",
            "Layer 7 (HTTP/HTTPS) — understands paths, hosts, headers",
            "Layer 7, at Azure's global edge — understands HTTP plus global routing/failover",
          ],
        },
        {
          aspect: "Scope",
          values: ["Regional", "Regional", "Global (multi-region)"],
        },
        {
          aspect: "WAF support",
          values: ["None", "Optional, built in", "Optional, built in"],
        },
        {
          aspect: "Ideal use case",
          values: [
            "Fast, simple distribution of raw TCP/UDP connections across a regional backend pool",
            "Path/host-based routing, TLS termination, and WAF protection for HTTP(S) traffic within one region",
            "Routing users to the nearest healthy region, edge caching, and global failover across regions",
          ],
        },
      ],
    },
  ],

  relatedConcepts: [
    { label: "Terraform Fundamentals", href: "/terraform/fundamentals" },
    { label: "Kubernetes Fundamentals", href: "/kubernetes/fundamentals" },
    { label: "Networking Fundamentals", href: "/networking/fundamentals" },
    { label: "Monitoring", href: "/monitoring" },
  ],

  interviewQuestions: [
    {
      id: "q-beginner",
      level: "beginner",
      question: "What is the Azure resource hierarchy, from top to bottom, and what is each level actually for?",
      answer:
        "Tenant (the Microsoft Entra ID directory — root of identity) → Management Group (applies policy/RBAC across many subscriptions at once) → Subscription (the billing boundary and scope for many quotas) → Resource Group (a container for resources that share a lifecycle) → individual resources. Each level exists to answer a specific governance question: who can access this, what does it cost, and what fails together if something goes wrong at that level.",
    },
    {
      id: "q-intermediate",
      level: "intermediate",
      question: "What's the difference between a Private Endpoint and a Service Endpoint, and why would you choose one over the other?",
      answer:
        "A Service Endpoint keeps a PaaS service's public endpoint but optimizes the network path from your VNet and lets the service's own firewall restrict access to specific subnets — the service can still be reachable via its public IP unless separately blocked. A Private Endpoint injects an actual private IP for that specific resource into your VNet, with a private DNS mapping, so the service has no public exposure at all. Private Endpoints are the stronger, generally-preferred pattern for anything handling sensitive data or requiring strict network isolation; Service Endpoints are a lighter-weight, older mechanism.",
    },
    {
      id: "q-advanced",
      level: "advanced",
      question: "Walk through what actually happens between running `az vm create` and a VM being provisioned.",
      answer:
        "The CLI serializes the request into an ARM API call (a PUT against the management.azure.com REST endpoint). ARM authenticates the caller via Entra ID, authorizes the action via Azure RBAC at the relevant scope, evaluates any applicable Azure Policy (which can reject the request outright), and then routes the request to the Microsoft.Compute resource provider, since ARM itself doesn't know how to provision anything — it's a router and policy/authorization gate. Microsoft.Compute talks to the underlying hypervisor fabric to actually allocate and boot the VM, and ARM persists the resulting state so subsequent reads (CLI, Portal, Terraform plan) reflect it. Because the Portal, CLI, Bicep, and Terraform all generate the same ARM calls, they're fundamentally interchangeable front-ends to the same control plane.",
    },
    {
      id: "q-scenario",
      level: "scenario",
      question: "A managed identity on an App Service is getting a 403 trying to read a Key Vault secret, even though the app clearly authenticated successfully. What do you check first?",
      answer:
        "Check `az role assignment list --assignee <principal-id> --all` — a 403 after successful authentication almost always means authorization was never granted, not a credentials problem. Confirm whether a role assignment exists at all, whether it's scoped to the correct Key Vault (not a different resource or resource group), and whether it's the right role for the specific data-plane action being attempted (e.g. Key Vault Secrets User for reading secret values, not a management-plane Reader role). Also check whether the vault is using the legacy access-policy model instead of RBAC, in which case an RBAC assignment alone won't be enough.",
    },
    {
      id: "q-architecture",
      level: "architecture",
      question: "Design a highly available application on Azure that needs to survive both an Availability Zone failure and a full regional outage. What do you actually put in place?",
      answer:
        "Within the primary region: deploy compute across multiple Availability Zones (zone-redundant VM Scale Set/AKS node pools or a zone-redundant App Service Plan), use a zone-redundant Load Balancer/Application Gateway in front of it, and use zone-redundant storage (ZRS) and a database configured for zone-redundant high availability. For regional failure: deploy a second, independent regional stack (active-passive or active-active depending on cost/complexity tolerance), replicate data across regions (geo-redundant storage, and a database with cross-region replication/failover such as auto-failover groups), and put Azure Front Door or Traffic Manager in front of both regions with health-probe-based automatic failover. Critically, none of this counts as 'done' until it's been tested with an actual failover drill — configuration that looks correct but has never been exercised under real failure conditions is not a verified resilience posture.",
    },
    {
      id: "q-senior",
      level: "senior",
      question: "Your organization's Azure spend has grown 3x in six months with no corresponding growth in traffic or headcount. How do you approach diagnosing and fixing this?",
      answer:
        "Start with Cost Management's cost analysis, broken down by subscription/resource group/tag, to find where the growth actually is rather than guessing. Cross-reference against tagging coverage — if a large share of spend is on untagged resources, that's itself the first finding: cost can't be attributed to a team or workload, which is usually why it grew unnoticed. Run Azure Advisor's cost recommendations for oversized/idle resources (VMs running at low utilization, unattached disks, idle App Service Plans). Check for common sprawl patterns: forgotten dev/test environments left running, storage accounts on Hot tier that should be Cool/Archive, and resources duplicated across regions without a clear resilience rationale behind the duplication. Fix the immediate waste, then put structural guardrails in place — mandatory tagging via Azure Policy, budgets with alerts at the subscription/resource-group level, and a recurring (not one-time) Advisor review — so the same drift doesn't silently reoccur.",
    },
  ],

  quickRecall: `Azure resource hierarchy:

Tenant (Entra ID) -- identity root
   |
Management Group -- policy/RBAC across many subscriptions
   |
Subscription -- billing boundary, quota scope
   |
Resource Group -- lifecycle container (RBAC + tags + teardown unit)
   |
Region + Availability Zones -- physical failure domain (must be designed for, not assumed)
   |
Resources: VNet/Subnet -> NSG/Route Table -> LB/App Gateway/Front Door -> Compute (VM/VMSS/App Service/Container Apps/AKS) -> Data (Storage/SQL/Cosmos/Postgres)

Every front-end (Portal, CLI, Bicep, Terraform) -> same ARM API call:
  authenticate (Entra ID) -> authorize (RBAC) -> policy check (Azure Policy) -> route to Resource Provider -> provision -> persist state

Compute decision cheat sheet:
  Need OS-level control / legacy dependency        -> VM (+ VMSS for scale)
  Stateless web app/API, minimize ops overhead      -> App Service
  Event-driven / bursty / scale-to-zero             -> Function App
  Containers, simple scaling, no K8s ops desired     -> Container Apps
  Need full Kubernetes API / already K8s-standardized -> AKS

Edge traffic ladder:
  Load Balancer (L4, regional) -> Application Gateway (L7, regional, WAF) -> Front Door (L7, global, WAF, multi-region failover)

Networking cheat sheet:
  Private Endpoint  -> private IP injected into VNet, no public exposure (preferred)
  Service Endpoint   -> optimized route + firewall restriction, service still has a public IP
  NAT Gateway        -> fixes outbound SNAT port exhaustion
  VPN Gateway        -> encrypted tunnel over internet (cheap, variable)
  ExpressRoute        -> private dedicated circuit (predictable, costly)

Storage replication cheat sheet:
  LRS  -> survives disk/node failure only
  ZRS  -> survives a full AZ/datacenter failure
  GRS  -> survives a regional disaster (async, possible data loss on failover)
  GZRS -> ZRS in primary + GRS to secondary region`,

  selfCheck: [
    {
      id: "sc-1",
      question: "A team wants a PaaS resource (e.g. a Storage Account) to have zero public internet exposure at all, reachable only from inside their VNet. What should they configure?",
      options: [
        {
          text: "A Service Endpoint on the subnet, plus a firewall rule on the Storage Account restricting access to that subnet",
          correct: false,
          explanation: "Incorrect — a Service Endpoint optimizes the route and lets you restrict access by subnet, but the Storage Account still has a public endpoint reachable from outside the VNet unless every other access path is also separately locked down; it doesn't eliminate public exposure the way a Private Endpoint does.",
        },
        {
          text: "A Private Endpoint for the Storage Account, with the corresponding Private DNS Zone linked to the VNet",
          correct: true,
          explanation: "Correct — a Private Endpoint injects a private IP for that specific resource directly into the VNet, and with the matching privatelink DNS zone linked, the resource's normal hostname resolves to that private IP with no public exposure at all.",
        },
        {
          text: "A Network Security Group rule denying all inbound traffic from the internet to the Storage Account",
          correct: false,
          explanation: "Incorrect — NSGs apply to VNet subnets/NICs, not to a PaaS service's own public endpoint; they can't be attached to a Storage Account directly and don't remove its public internet reachability.",
        },
      ],
    },
    {
      id: "sc-2",
      question: "An App Service's managed identity call to Key Vault returns 403 Forbidden, even though the identity clearly obtained a valid Entra ID token. What does this most directly indicate?",
      options: [
        {
          text: "The managed identity isn't enabled on the App Service at all",
          correct: false,
          explanation: "Incorrect — if the identity weren't enabled or couldn't authenticate, the call would fail at the authentication stage (typically a 401), before Key Vault ever evaluated a permission; a 403 specifically means authentication succeeded but authorization was denied.",
        },
        {
          text: "The managed identity has no RBAC role assignment (or an incorrectly scoped one) granting it access to this specific Key Vault",
          correct: true,
          explanation: "Correct — a 403 after successful authentication is the signature of an authorization gap: the identity is who it claims to be, but no role assignment (or the wrong scope/role) grants it permission to perform this action on this resource.",
        },
        {
          text: "The Key Vault's DNS name isn't resolving correctly from the App Service",
          correct: false,
          explanation: "Incorrect — a DNS resolution failure would produce a connection error (unable to reach the host at all), not an HTTP 403 response from the service, which requires the request to have actually reached Key Vault.",
        },
      ],
    },
    {
      id: "sc-3",
      question: "During a live incident, Azure Service Health confirms an active platform issue affecting Storage in your deployed region, and your app is single-region with no failover configured. What is the correct immediate action?",
      options: [
        {
          text: "Manually fail over traffic to a secondary region as quickly as possible",
          correct: false,
          explanation: "Incorrect — there is no secondary region in this scenario; failover is only an available action when a tested secondary deployment and traffic-routing path actually exist ahead of time, not something you can improvise during the incident itself.",
        },
        {
          text: "Communicate expected impact and Microsoft's stated ETA to stakeholders, and monitor Service Health for resolution, since there is no application-level fix for a confirmed platform-level regional issue",
          correct: true,
          explanation: "Correct — once Service Health confirms a platform-level issue and no failover path exists, the honest and correct action is transparent communication and monitoring, not debugging application code that isn't the actual cause.",
        },
        {
          text: "Restart the application's VMs/App Service instances to force them to reconnect",
          correct: false,
          explanation: "Incorrect — restarting compute does nothing to fix a platform-level Storage incident and risks compounding the outage with unnecessary additional downtime during the restart itself.",
        },
      ],
    },
  ],

  flashcards: [
    {
      id: "fc-1",
      front: "What is Azure Resource Manager (ARM), and why does it matter that the Portal, CLI, and Terraform all go through it?",
      back: "ARM is Azure's single control-plane API — every operation (Portal click, CLI command, Terraform apply) ultimately becomes an authenticated, authorized ARM API call that gets routed to the right resource provider. Because they're all just different front-ends to the same API, they're fundamentally interchangeable, but that also means a resource changed by hand in the Portal can silently drift from what Terraform's state file believes is true.",
    },
    {
      id: "fc-2",
      front: "What's the difference between a Private Endpoint and a Service Endpoint?",
      back: "A Service Endpoint optimizes the route from a VNet to a PaaS service and lets the service restrict access by subnet, but the service keeps a public endpoint. A Private Endpoint injects an actual private IP for that specific resource into the VNet (via a linked private DNS zone), removing public exposure entirely — the stronger, now generally-preferred pattern.",
    },
    {
      id: "fc-3",
      front: "What does a NAT Gateway solve that a Load Balancer alone doesn't?",
      back: "SNAT port exhaustion — when many VMs behind a Load Balancer make many simultaneous outbound connections, they can run out of available source ports allocated through the Load Balancer and start silently failing new outbound connections. A NAT Gateway provides a stable, larger pool of outbound ports/IPs specifically for outbound traffic.",
    },
    {
      id: "fc-4",
      front: "Load Balancer vs Application Gateway vs Front Door — one-line distinction for each?",
      back: "Load Balancer: Layer 4, regional, no HTTP awareness. Application Gateway: Layer 7, regional, path/host routing plus optional WAF. Front Door: Layer 7, global edge, routes to the nearest healthy region and can fail over across regions.",
    },
    {
      id: "fc-5",
      front: "Why is a managed identity preferable to a stored credential for an app authenticating to Key Vault or Storage?",
      back: "A managed identity is automatically created and managed by Azure for a specific resource, with no secret ever stored, rotated, or exposed to leak — RBAC then grants that identity exactly the access it needs, eliminating the entire class of hardcoded-credential risk.",
    },
    {
      id: "fc-6",
      front: "What's the practical difference between LRS, ZRS, and GRS storage replication?",
      back: "LRS keeps three copies within a single datacenter (survives disk/node failure only). ZRS synchronously replicates across three Availability Zones in-region (survives a full datacenter/zone failure). GRS asynchronously replicates to a distant secondary region (survives a regional disaster, but recent writes can be lost on failover since replication is async).",
    },
  ],
};
