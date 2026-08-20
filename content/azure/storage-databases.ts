import type { Chapter } from "../schema";
import { azureStorageDatabasesCommands } from "./storage-databases-commands";

export const azureStorageDatabases: Chapter = {
  id: "azure-storage-databases",
  slug: "storage-databases",
  categoryId: "azure",
  title: "Azure Storage & Databases",
  description:
    "A deep, production-focused look at Azure's data layer: exactly how Blob/File/Queue/Table storage differ, what LRS/ZRS/GRS/RA-GRS replication actually protects against (quantified as RPO, not vibes), how SAS tokens grant narrow access without sharing account keys, lifecycle policies and access tiers as a cost lever, and real decision criteria for choosing between Azure SQL, SQL Managed Instance, Cosmos DB, and managed PostgreSQL/MySQL.",

  summary:
    "Azure Fundamentals covered storage and databases briefly, as one box on a bigger diagram. This chapter is that box, expanded to the depth an SRE actually needs: the four Storage Account services and when each is the right tool, the real mechanics of replication (what LRS/ZRS/GRS/RA-GRS each survive, and what they don't), SAS tokens as narrowly-scoped alternatives to account keys, lifecycle policies that move cold data to cheaper tiers automatically, and a genuine decision framework for choosing among Azure SQL, SQL Managed Instance, Cosmos DB, and managed PostgreSQL/MySQL based on what your application and team actually need rather than which one sounds most impressive in an architecture diagram.",

  whyItExists: `A single generic "disk" abstraction was good enough for a single server. It is not good enough at cloud scale, for two independent reasons.

**Reason one: access patterns genuinely differ.** An application log file, a shared configuration directory mounted by dozens of containers, a burst of order-placed events waiting to be processed, and a user's session data keyed by session ID are not the same kind of data, and forcing them all through one storage primitive is either wasteful or broken:
- Unstructured blobs (images, backups, logs, video) don't need a filesystem's directory semantics or a database's query engine — they need cheap, durable, HTTP-addressable object storage. That is Blob storage.
- Some workloads genuinely need a real shared filesystem — multiple machines or containers reading and writing the same directory tree concurrently, the way an on-prem NFS/SMB share worked. That is Azure Files, and it is specifically what backs a ReadWriteMany persistent volume in Kubernetes when pods on different nodes need to share files.
- Decoupling two components of a system (an API that accepts a request, a worker that processes it later) needs a queue, not a database table being polled — that is Queue storage.
- High-scale, schemaless key-value lookups where you know the key and want the value fast, without a full relational engine's overhead, is Table storage (or its more capable cousin, Cosmos DB's Table API).

**Reason two: durability and availability are not one-size-fits-all, and they cost real money in proportion to how much protection you buy.** "Store this data" is not a complete requirement — the real question is always "store this data such that it survives ___," and the blank matters:
- Survive a single disk or server failing? Cheap, and the default almost everywhere.
- Survive an entire datacenter (one Availability Zone) burning down or losing power? More expensive, because it means synchronously writing multiple copies across physically separate facilities.
- Survive an entire Azure region going offline — the datacenter equivalent of a city-wide event? More expensive still, because it means asynchronously shipping data hundreds of miles away, continuously, whether or not you ever need it.

Nobody would pay for cross-region replication on a scratch cache that can be rebuilt in five minutes. Everybody should be paying for it on the database backing customer orders. A generic "disk" has no way to express that distinction — Azure's storage tiers, replication SKUs, and database service tiers exist specifically so you can dial in exactly the durability and access pattern each piece of data actually needs, instead of over-paying for data that doesn't matter or under-protecting data that does.`,

  simpleExplanation: `**Simple:** Think of Azure's data services like the different kinds of storage a physical business actually uses. Blob storage is a warehouse full of boxes — you don't care about the internal structure, you just want to drop a box in and pull it back out by its label, cheaply, and at massive scale. Azure Files is a shared filing cabinet that several people in the office can open and edit at the same time. Queue storage is a ticket dispenser — the counter takes a ticket now and someone processes it later, in order, without the customer waiting at the counter. Table storage is a giant, simple phone book — look someone up by name, get their number back, no complex cross-referencing needed. And the replication tiers (LRS/ZRS/GRS) are just answering "how many backup copies of the warehouse do you want, and how far away should they be" — one copy down the hall, three copies across town, or a copy in another city entirely — each option costing more than the last.

**Engineer:** Azure Storage Accounts expose four distinct data-plane services (Blob, File, Queue, Table), each with a purpose-built API and access pattern rather than a shared generic filesystem. Durability is a separate, orthogonal axis controlled by the account's replication SKU (LRS/ZRS/GRS/RA-GRS/GZRS), which determines how many synchronous or asynchronous copies of the data exist and across how many physically independent failure domains. On the database side, Azure SQL Database, SQL Managed Instance, Cosmos DB, and managed PostgreSQL/MySQL are not interchangeable "pick whichever" options — they represent genuinely different data models (relational vs. multi-model NoSQL), genuinely different scaling models (vertical/read-replica vs. horizontally-partitioned global distribution), and genuinely different consistency guarantees, and choosing among them is a real architectural decision with real consequences if gotten wrong, not a preference.`,

  underTheHood: `**Replication tiers, precisely — what each one actually does and what it protects against:**

**LRS (Locally Redundant Storage).** Three synchronous copies of every write, all within a single datacenter (one physical facility). Because the copies are synchronous, a write is only acknowledged once all three copies are durable — there's no lag to reason about within the datacenter. What it protects against: a failed disk, a failed storage node, even a failed rack, since the three copies are spread across distinct hardware. What it does NOT protect against: the datacenter itself becoming unavailable — a power outage, a fire, a networking failure affecting the whole facility. All three copies of an LRS account live in the same building. If that building goes offline, so does your data, full stop, regardless of how many "copies" existed.

**ZRS (Zone-Redundant Storage).** Three synchronous copies, but spread across three physically separate Availability Zones within the same region — each zone has independent power, cooling, and networking. A write is acknowledged once it's durable across zones, so there is still no meaningful lag between zones (this is synchronous replication, just across a metro-area distance instead of within one building). What it protects against: everything LRS protects against, plus the loss of an entire datacenter/zone. What it does NOT protect against: an event that takes out the whole region (all zones at once) — rare, but not impossible, and ZRS gives you zero protection against it because every copy is still in the same region.

**GRS (Geo-Redundant Storage).** LRS in the primary region (three synchronous local copies), PLUS asynchronous replication of every write to a secondary, paired region hundreds of miles away. This is the critical detail people get wrong: the geo-replication leg is asynchronous. Microsoft's published target is a Recovery Point Objective (RPO) of 15 minutes under typical conditions — meaning if the primary region fails at some instant, the secondary region's data reflects the state of roughly 15 minutes earlier (or worse, if replication was already lagging before the failure), not the exact instant of failure. This is a real, quantifiable, non-zero amount of possible data loss — "geo-redundant" does not mean "zero data loss on a regional failure," it means "bounded, but nonzero, data loss."

**RA-GRS (Read-Access Geo-Redundant Storage).** Identical replication mechanics to GRS, with one addition: the secondary region's copy is exposed as a separate, readable endpoint (a distinct hostname) even while the primary region is healthy — not just a dormant failover target. This lets you serve read traffic from the secondary region for disaster-recovery-readiness verification or geographically-local reads, at the cost of that secondary data being up to the same ~15-minute RPO behind the primary.

**GZRS / RA-GZRS.** The combination: zone-redundant (synchronous, 3-AZ) in the primary region, plus asynchronous geo-replication to a secondary region on top — the strongest, most expensive tier, protecting against a zone failure with zero data loss and a regional failure with the same bounded RPO as GRS.

**SAS (Shared Access Signature), precisely.** A storage account's master key (or an Entra ID identity with an RBAC role) can do anything the account permits — full read/write/delete across every container and blob. Handing that key to a third party, embedding it in a client application, or pasting it into a script is handing out unlimited, unexpiring, unscoped access to everything in the account; if it leaks, the only remediation is rotating the key, which invalidates every other consumer of that same key at the same time. A SAS token solves this structurally: it is a cryptographically signed set of query-string parameters — signed with the account key or a user delegation key, but never containing the key itself — that grants a specific, narrow, time-boxed capability: these permissions (e.g. read-only), on this resource (a single blob, or a container), until this exact expiry timestamp, optionally restricted to this IP range or requiring HTTPS. The signature can be verified without the recipient ever holding a credential capable of doing anything beyond what's encoded in the token, and because it expires on its own, a leaked SAS token is a bounded, self-limiting incident instead of an open-ended one. This is exactly analogous to the difference between handing someone your house keys versus handing them a one-time guest code that stops working at 6pm.`,

  architecture: {
    type: "flow",
    direction: "vertical",
    caption:
      "How an application actually reads/writes data in Azure: authenticating via managed identity rather than an embedded key, through a Storage Account endpoint, replicated according to the account's configured tier, down to physically durable storage.",
    nodes: [
      {
        id: "application",
        label: "Application",
        description:
          "The workload (a VM, App Service, container, or AKS pod) that needs to read or write data. Common misconfiguration: the application code has a storage account connection string or access key hardcoded in its configuration, meaning that credential now has to be tracked, rotated, and protected everywhere the app is deployed.",
      },
      {
        id: "managed-identity",
        label: "Managed Identity + RBAC (auth, no embedded keys)",
        description:
          "The application authenticates to Entra ID as its own managed identity and presents that token to the storage/database endpoint, which checks it against an RBAC role assignment (e.g. Storage Blob Data Contributor, scoped to one container) rather than a shared secret. Common misconfiguration: granting the identity a broad role (Contributor on the whole resource group) instead of the narrowest data-plane role on the single resource actually needed, turning a scoped identity into a de facto master key.",
      },
      {
        id: "endpoint",
        label: "Storage Account / Database Endpoint",
        description:
          "The actual data-plane endpoint the request lands on — a Blob/File/Queue/Table endpoint under the Storage Account's globally-unique hostname, or a database's connection endpoint (Azure SQL, Cosmos DB, PostgreSQL). Common misconfiguration: the endpoint is left fully public with no firewall rule or private endpoint, so authentication is the only thing standing between the internet and the data plane, instead of network isolation being a second independent layer.",
      },
      {
        id: "service-type",
        label: "Blob container (representative path — Blob/File/Queue/Table each have their own access pattern)",
        description:
          "For this diagram, Blob is the representative path: the object lands in a specific container, at whichever access tier (Hot/Cool/Archive) is configured for that data. Common misconfiguration: every blob defaults to Hot tier forever because nobody configured a lifecycle policy, so infrequently-read data (old logs, completed job outputs) accumulates at the most expensive per-GB storage cost indefinitely.",
      },
      {
        id: "replication",
        label: "Replication (LRS / ZRS / GRS / RA-GRS)",
        description:
          "Every write is replicated according to the account's configured SKU — synchronously within a datacenter (LRS), synchronously across three Availability Zones (ZRS), or additionally asynchronously to a paired secondary region (GRS/RA-GRS). Common misconfiguration: assuming a higher replication tier means zero replication lag — GRS/RA-GRS's secondary-region copy is asynchronous and can genuinely lag behind the primary by minutes, which matters enormously the moment you actually need to fail over.",
      },
      {
        id: "durable-storage",
        label: "Durable Storage (physical disks, across 1-3 facilities depending on tier)",
        description:
          "The actual physical durability layer — the number of independent facilities holding a copy is exactly what the replication tier bought you, and nothing more. Common misconfiguration: treating 'it's in the cloud, it's backed up' as a blanket assumption, when the specific SKU chosen determines precisely which failure scenarios are actually survivable and which are not.",
      },
    ],
  },

  howItWorks: `## The four Storage Account services

**Blob storage** is unstructured object storage: you put a file (any bytes at all — an image, a backup archive, a log file, a video) in under a key/path, and retrieve it the same way, over HTTPS. There is no directory-locking or file-handle semantics — it is fundamentally an object store, not a filesystem, which is exactly why it scales so cheaply to enormous volumes of data. This is what backs most application file storage, static website hosting, backup targets, and data-lake landing zones.

**File storage (Azure Files)** is a genuinely different thing: a fully managed SMB/NFS file share that behaves like an actual network filesystem — you can mount it with a drive letter or a mount point, multiple clients can open and write to the same directory tree concurrently, and applications that expect real file-handle/locking semantics (not just an object API) work against it unmodified. This is the specific service that backs a Kubernetes ReadWriteMany PersistentVolume — when multiple pods on different nodes all need to read and write the same shared directory (a shared upload area, a shared cache of rendered assets), Blob storage's object API can't provide that; Azure Files' actual filesystem semantics can.

**Queue storage** is a simple, at-least-once message queue: one component enqueues a message, another dequeues and processes it independently, on its own schedule. It exists to decouple producers from consumers in time — the producer doesn't block waiting for the consumer to be ready, and a burst of incoming work gets buffered instead of overwhelming whatever processes it downstream.

**Table storage** is a schemaless NoSQL key-value store: each entity is looked up by a partition key plus a row key, with no fixed schema across rows and no relational query engine behind it. It exists for high-scale, simple lookups (session state, device telemetry, audit trails) where a full relational or document database's overhead and cost aren't justified by the actual access pattern, which is almost always "give me the value for this exact key."

## Access tiers and lifecycle management for Blob storage

Blob storage lets you set an access tier that trades storage cost against retrieval cost and latency:

- **Hot** — highest per-GB storage cost, lowest access cost and latency. The right default for data read/written frequently.
- **Cool** — lower storage cost, higher per-access cost, intended for data kept at least 30 days and accessed infrequently (monthly, not daily). Data is still available with millisecond latency — the tradeoff is purely cost, not speed.
- **Archive** — lowest storage cost by a wide margin, but the data is offline: reading it requires an explicit rehydration operation that can take several hours (standard priority) before the blob becomes readable again. Archive is for data you are legally or operationally required to retain but essentially never expect to read — treating it as "slightly slower Cool storage" is a real production mistake, because an application that assumes synchronous, millisecond access to an Archive-tier blob will simply fail or hang until rehydration finishes.

**Lifecycle management policies** exist so nobody has to remember to do this by hand: a rule-based policy (matched by container/prefix) automatically moves blobs to Cool after N days since last modification, to Archive after N more days, and deletes them entirely after a final retention period — all enforced by the platform on a schedule, immune to the very common failure mode of "we meant to clean this up" simply never happening.

## Choosing a database: real decision criteria, not a features table

**Azure SQL Database** is a fully managed, wire-compatible relational database (PaaS) — Azure owns patching, backups, and (optionally) built-in zone-redundant high availability; you own schema and queries. Choose it when the workload is genuinely relational (foreign keys, complex joins, multi-statement transactions matter) and you don't need the deepest, most obscure SQL Server engine features or instance-level access — this is the right default for most new relational workloads on Azure.

**SQL Managed Instance** is a step closer to running SQL Server itself: near-complete SQL Server engine and feature compatibility (cross-database queries, SQL Server Agent, linked servers, CLR), running inside a dedicated virtual network, still with Azure managing the underlying patching/HA. Choose it specifically for lift-and-shift migrations of an existing SQL Server workload that depends on instance-level features Azure SQL Database's simpler model doesn't support — it exists to make "we already have a real SQL Server database and can't easily rewrite around its instance-level dependencies" a solvable migration, not a reason to stay on self-managed VMs.

**Cosmos DB** is a globally-distributed, multi-model NoSQL database with tunable consistency levels (Strong through Eventual) and native multi-region active-active write support, billed on provisioned or autoscaled Request Units rather than vCores. Choose it when you have a genuine need for horizontal scale beyond a single relational instance, low-latency reads/writes from multiple geographic regions simultaneously, or a flexible/semi-structured schema — and when the team is prepared to design around partition-key selection and Cosmos DB's data-modeling constraints, which are meaningfully different from relational design and unforgiving if gotten wrong after the fact (repartitioning an existing container is not a trivial operation).

**Managed PostgreSQL / MySQL** are fully managed versions of the open-source engines — the right call specifically when an existing application already speaks Postgres/MySQL (its drivers, its extensions, its query patterns) and migrating to a different engine's SQL dialect would be pure, valueless rework. This is the most common real-world case: "we already run Postgres, we just want to stop operating patching/backups/HA ourselves" — not a case for re-evaluating the whole data model from scratch.

**A concrete decision walk-through:**
- Existing app already uses PostgreSQL, team knows Postgres, no need for global distribution → managed PostgreSQL Flexible Server. Rewriting this onto Cosmos DB or Azure SQL would be pure unforced migration cost for zero benefit.
- Greenfield service that genuinely needs single-digit-millisecond latency for users on three continents, writing to their nearest region → Cosmos DB with multi-region writes. A single-region relational database, no matter how well-tuned, cannot make a write in Singapore land with low latency for a database that only exists in East US.
- An existing SQL Server workload with SQL Server Agent jobs, linked servers, and cross-database queries that a lift-and-shift needs to preserve → SQL Managed Instance, not Azure SQL Database, specifically because those instance-level features are the blocker.
- A new relational service with no unusual instance-level SQL Server dependencies and no global-distribution requirement → Azure SQL Database, the lowest-operational-overhead relational default.`,

  realWorldExample: `**Scenario:** An application team runs their order-processing database's backing Storage Account (holding exported order archives and invoice PDFs) on Standard_LRS. When asked, during an architecture review months earlier, whether the data would survive a regional Azure outage, the team's honest answer was "yes — it's replicated." Nobody had actually re-verified what "replicated" meant for their specific SKU.

**What actually happened:** during a real Azure incident affecting a subset of services in their primary region, the region itself remained technically up, but the specific datacenter (Availability Zone) hosting their Storage Account's facility experienced a prolonged outage. Requests to the storage account began failing entirely — not degraded, not slow, simply unreachable. The team's first assumption, informed by the word "replicated" from the earlier review, was that Azure would transparently serve their data from another copy while the affected facility recovered. That assumption was wrong, and it was wrong specifically because of what LRS is.

**The actual gap:** LRS keeps three synchronous copies of data, but all three copies live inside the same single datacenter. There was never a second facility, let alone a second region, holding any copy of that data. When the one facility housing all three LRS copies became unavailable, there was no other copy to serve from — this is not a bug or an edge case, it's exactly what LRS was always documented to do (and not do). The team had conflated "three copies exist" with "the data is protected against a facility-level failure," when the entire point of LRS is that all three copies share the same fate as the facility they're in.

**What it would have taken to actually survive this:** at minimum, ZRS — spreading those three copies across three physically independent Availability Zones instead of one datacenter — would have meant the loss of a single facility didn't take the storage account down at all, since the other two zones' copies remain live and serving. Full protection against a whole-region event (not what actually happened here, but the next level up) would have required GRS or RA-GRS, with the explicit understanding that failing over to the secondary region accepts up to roughly a 15-minute RPO of data loss for anything written just before the failure — or, for a workload where even that is unacceptable, an active-active multi-region application design that writes to more than one region continuously rather than relying on a cold failover at all.

**The lasting lesson:** "replicated" is not a single fact — it's a spectrum (LRS → ZRS → GRS → RA-GRS → GZRS), and each step up that spectrum protects against a specific, larger failure domain at a specific, higher cost. The failure here wasn't choosing LRS — LRS is a perfectly reasonable, cost-appropriate choice for genuinely disposable or easily-regenerated data. The failure was believing LRS provided a level of protection it was never designed to provide, and never re-verifying that belief against the actual SKU running in production until an outage did the verification for them.`,

  commands: azureStorageDatabasesCommands,

  lab: {
    objective:
      "Provision a Storage Account, upload a blob, generate a short-lived read-only SAS token for it and verify the token both works and correctly expires, then separately compare the provisioning experience and required parameters for an Azure SQL Database versus a Cosmos DB account.",
    architecture:
      "Resource Group -> Storage Account (Standard_ZRS) -> Blob container -> uploaded blob -> SAS token (5-minute expiry) -> verified access, then verified expiry -> separately: Azure SQL logical server + database, and a Cosmos DB account, provisioned side by side to compare required inputs.",
    prerequisites: [
      "Azure CLI installed and authenticated (az login) against a subscription with Contributor access",
      "A unique naming convention decided ahead of time for the globally-unique storage account name",
      "curl available for verifying SAS URL access from the command line",
    ],
    steps: [
      "Create a resource group: az group create --name rg-lab-storage --location eastus",
      "Create a zone-redundant Storage Account: az storage account create --resource-group rg-lab-storage --name stlabstorage001 --location eastus --sku Standard_ZRS --kind StorageV2 --min-tls-version TLS1_2",
      "Create a container: az storage container create --account-name stlabstorage001 --name reports --auth-mode login",
      "Upload a test file as a blob: az storage blob upload --account-name stlabstorage001 --container-name reports --name test-report.txt --file ./test-report.txt --auth-mode login",
      "Generate a read-only SAS token expiring 5 minutes from now (adjust the timestamp to your current UTC time + 5 minutes): az storage blob generate-sas --account-name stlabstorage001 --container-name reports --name test-report.txt --permissions r --expiry 2026-08-17T12:05:00Z --https-only --auth-mode login --as-user",
      "Build the full SAS URL (blob URL + '?' + the generated SAS string) and verify access works: curl -I \"https://stlabstorage001.blob.core.windows.net/reports/test-report.txt?<sas-token>\" should return HTTP 200.",
      "Wait until after the expiry timestamp, then repeat the same curl command — it should now return HTTP 403, proving the token's expiry is actually enforced server-side and not just a UI convention.",
      "Separately, provision an Azure SQL Database and observe its required inputs: az sql server create --resource-group rg-lab-storage --name sql-lab-server-001 --admin-user sqladmin --admin-password '<StrongPassword123!>' --location eastus, then az sql db create --resource-group rg-lab-storage --server sql-lab-server-001 --name lab-db --service-objective GP_S_Gen5_2 — note it needs a logical server, an admin credential, and a service objective/tier.",
      "Provision a Cosmos DB account and compare: az cosmosdb create --resource-group rg-lab-storage --name cosmos-lab-001 --default-consistency-level Session --locations regionName=eastus failoverPriority=0 — note there is no admin password at creation, but there is an explicit consistency level and an explicit list of regions with failover priorities, reflecting its fundamentally different (globally-distributed, multi-model) architecture.",
      "Clean up everything: az group delete --name rg-lab-storage --yes --no-wait",
    ],
    expectedOutput:
      "The curl request against the valid SAS URL returns HTTP 200 with the file's contents; the same request after the expiry timestamp returns HTTP 403 Forbidden or an AuthenticationFailed error, directly demonstrating that expiry is enforced rather than assumed. Comparing the two database creation commands side by side makes the architectural difference concrete: Azure SQL asks for a server + admin credential + performance tier (a classic RDBMS provisioning shape), while Cosmos DB asks for a consistency level and a set of regions with failover priorities (a globally-distributed system's provisioning shape) — no shared vocabulary between the two beyond 'a database gets created.'",
    challenge:
      "Redo the SAS portion of the lab, but scope the token to an entire container instead of a single blob, and compare what that means for blast radius if the token leaks; then generate a second SAS token restricted to a specific source IP range using --ip and confirm a request from a different IP is rejected even before the expiry is reached.",
    solution:
      "Generate a container-scoped SAS with az storage container generate-sas --account-name stlabstorage001 --name reports --permissions rl --expiry <timestamp> --auth-mode login --as-user — this single token now grants read/list access to every blob in the container, not just one, meaning a leak exposes everything in that container rather than one file. Adding --ip <your-ip>-<your-ip> to the generate-sas call restricts the token to only be honored from that source IP; testing the URL from a different network (or a different egress IP) should return an AuthorizationFailure even though the token hasn't expired yet, showing that scope (blob vs. container), permission (read vs. read+list), IP restriction, and expiry are four independent dimensions of a SAS token's blast radius, not one setting.",
    interviewTakeaway:
      "The core habit this lab builds: don't just configure a SAS token's expiry and assume it works as described — actually observe both the success case and the failure case (valid token works, expired token is rejected, wrong-IP token is rejected) the same way you'd test any other access control, because a token that looks correctly scoped in the command you ran is not proof it behaves that way until you've watched it fail on the negative case too.",
  },

  troubleshootingScenarios: [
    {
      id: "blob-403-forbidden",
      title: "Application suddenly gets 403 Forbidden accessing Blob storage",
      symptoms: [
        "Requests that were working yesterday against a blob or container now consistently return 403 Forbidden or AuthorizationFailure",
        "The failure started at a specific, identifiable point in time rather than being present since deployment",
      ],
      possibleCauses: [
        "A SAS token embedded in the application (or handed to a client) reached its configured expiry timestamp",
        "A Storage Account firewall rule or private endpoint configuration changed, blocking traffic from the application's current source (a new subnet, a new NAT IP, a scaled-out instance in a different AZ)",
        "An RBAC role assignment backing a managed identity's access was removed or modified (e.g. during an unrelated access-review cleanup)",
        "The Storage Account's key was rotated, and something was still using the old key directly instead of a SAS token or managed identity",
      ],
      commands: [
        "az storage account show --name <account> --query networkRuleSet",
        "az role assignment list --assignee <principal-id> --scope <storage-account-resource-id>",
        "az monitor activity-log list --resource-id <storage-account-resource-id> --status Failed",
        "az storage account keys list --account-name <account> --query [].value",
      ],
      rootCause:
        "Checking the exact timestamp the 403s began against both the SAS token's known expiry and the activity log for any configuration change (firewall rule update, role assignment removal, key rotation) around that same timestamp almost always identifies which of the four causes it is — a 403 that starts precisely at a SAS expiry timestamp is definitionally the token expiring, not a network or RBAC change.",
      fix:
        "Reissue a fresh SAS token (and fix whatever process let the old one expire silently in production), restore the required firewall/private-endpoint rule or RBAC role assignment if a change caused the regression, or migrate the caller off a raw account key onto managed identity/RBAC or a scoped SAS token if key rotation was the trigger.",
      prevention:
        "Never let a SAS token's expiry be a surprise — track and alert on tokens approaching expiry the same way you'd track a TLS certificate, prefer managed identity + RBAC over any key- or SAS-based access wherever the caller is itself an Azure resource, and treat any firewall/network-rule change on a production storage account as a reviewed, tested change rather than a quick edit.",
    },
    {
      id: "archive-tier-rehydration-hang",
      title: "Archive-tier blob access hangs or fails because rehydration wasn't accounted for",
      symptoms: [
        "A request to read a specific blob times out or fails, while other blobs in the same container read normally",
        "The failing blob was recently moved to Archive tier (manually, or by a lifecycle policy) and the application made no code change around that time",
      ],
      possibleCauses: [
        "The blob is in Archive tier, which is offline storage — it must be explicitly rehydrated (moved back to Hot or Cool) before it can be read at all, and rehydration can take hours, not milliseconds",
        "The application assumed all blob reads are synchronous and fast regardless of tier, with no handling for the case where a read needs to trigger (and wait out) a rehydration",
        "A lifecycle policy moved data to Archive that the application still expected to read on a normal, frequent basis — a tiering decision made without checking actual access patterns",
      ],
      commands: [
        "az storage blob show --account-name <account> --container-name <container> --name <blob> --query properties.blobTier",
        "az storage blob set-tier --account-name <account> --container-name <container> --name <blob> --tier Hot --rehydrate-priority Standard",
        "az storage blob show --account-name <account> --container-name <container> --name <blob> --query properties.rehydratePriority",
      ],
      rootCause:
        "az storage blob show reporting blobTier as Archive on the specific failing blob directly explains the symptom — there is no partial or degraded read of an Archive-tier blob, it simply isn't accessible until a rehydration operation is explicitly triggered and completes.",
      fix:
        "Trigger rehydration with az storage blob set-tier targeting Hot or Cool, using --rehydrate-priority High for time-sensitive cases (still not instant, but faster than Standard priority), and have the application either wait/poll for rehydration completion or fail gracefully with a clear 'this data is archived, retrieval in progress' message instead of hanging.",
      prevention:
        "Only move data to Archive tier that is genuinely expected to be read rarely or never, model retrieval-latency requirements explicitly before writing a lifecycle policy rule (not just cost), and have applications distinguish an Archive-tier 'not yet available' response from a genuine error rather than treating both as the same failure.",
    },
    {
      id: "cosmos-db-429-throttling",
      title: "Cosmos DB requests unexpectedly throttled with 429",
      symptoms: [
        "Intermittent 429 (Too Many Requests) responses from Cosmos DB under normal or moderately elevated load",
        "The application's request rate hasn't obviously changed, but throttling started or worsened recently",
      ],
      possibleCauses: [
        "The container's provisioned Request Units (RU/s) are insufficient for the current query/write pattern's actual RU cost",
        "A hot partition — one partition key value receiving disproportionately more traffic than others — is exhausting its share of the container's total RU/s even though the container's aggregate RU/s looks sufficient on paper",
        "A newly added, expensive query pattern (a large cross-partition query, an unindexed property being filtered on) is consuming far more RU per request than expected",
        "Autoscale throughput is enabled but its configured maximum ceiling is itself too low for the actual peak",
      ],
      commands: [
        "az cosmosdb sql container throughput show --account-name <account> --resource-group <rg> --database-name <db> --name <container>",
        "az monitor metrics list --resource <cosmos-account-resource-id> --metric TotalRequestUnits --interval PT1M",
        "az monitor metrics list --resource <cosmos-account-resource-id> --metric NormalizedRUConsumption --interval PT1M",
      ],
      rootCause:
        "NormalizedRUConsumption consistently near or at 100% at the exact times 429s occur confirms RU exhaustion as the direct cause; checking whether that consumption is spread evenly or concentrated on a narrow set of partition-key values distinguishes a genuine under-provisioning problem from a hot-partition design problem that more RU/s alone won't fully fix.",
      fix:
        "Increase provisioned RU/s (or raise the autoscale ceiling) to match actual peak demand, and if a hot partition is the real cause, address the partition-key design itself (a partition key with better cardinality/distribution) since no amount of aggregate RU/s fixes one partition key absorbing a disproportionate share of traffic.",
      prevention:
        "Choose partition keys deliberately for even distribution before going to production, monitor NormalizedRUConsumption continuously (not just after an incident), and default to autoscale throughput for genuinely unpredictable workloads instead of a fixed RU/s guess that has to be manually revisited every time traffic patterns shift.",
    },
    {
      id: "connection-pool-exhaustion",
      title: "Database connection pool exhausted under load",
      symptoms: [
        "A relational database (Azure SQL/PostgreSQL/MySQL) starts rejecting new connections or requests queue and time out under load that isn't obviously higher than normal peak",
        "The database's own CPU/memory metrics look healthy, but the application reports connection timeouts or 'too many connections' errors",
      ],
      possibleCauses: [
        "A high-concurrency application (many short-lived requests, e.g. a web app or serverless function) is opening a new database connection per request instead of reusing pooled connections, quickly exhausting the database's maximum connection limit",
        "Multiple application instances (scaled-out replicas, or serverless functions scaling out aggressively) are each maintaining their own local connection pool, and the sum across all instances exceeds the database's actual connection limit even though no single instance looks unreasonable",
        "No connection pooler (e.g. PgBouncer in front of PostgreSQL, or the database's own built-in pooling features) is in place at all between a high-instance-count application tier and the database",
      ],
      commands: [
        "az postgres flexible-server parameter show --resource-group <rg> --server-name <server> --name max_connections",
        "az monitor metrics list --resource <db-resource-id> --metric active_connections --interval PT1M",
        "az sql db show --resource-group <rg> --server <server> --name <db> --query currentSku",
      ],
      rootCause:
        "active_connections metrics climbing to (or hovering right at) the database's configured max_connections limit at the exact times requests start failing directly confirms connection exhaustion as the mechanism, as distinct from a genuine compute/IO bottleneck, which would show up as elevated CPU or storage latency instead.",
      fix:
        "Introduce (or correctly configure) a connection pooler between the application tier and the database so many short-lived application-level requests share a smaller, bounded pool of actual database connections, and/or reduce each application instance's own pool size so the aggregate across all scaled-out instances stays under the database's real connection limit.",
      prevention:
        "Size connection pools explicitly against the database's actual connection limit divided by the maximum expected instance count (not per-instance in isolation), default to a pooler for any high-concurrency relational workload rather than adding one reactively after an incident, and load-test scale-out scenarios (not just single-instance load) before they're needed in production.",
    },
  ],

  commonMistakes: [
    "Assuming LRS protects against a datacenter/region failure because 'it's replicated' without checking that all LRS copies live in the same single facility — the single most common and most consequential misconception in this whole chapter.",
    "Embedding storage account keys or database connection strings with raw credentials directly in application config or source control, instead of managed identity + RBAC for Azure-hosted callers, or short-lived, narrowly-scoped SAS tokens for external/client access.",
    "Never configuring a lifecycle management policy, so blobs that are read rarely (or never) after their first 30 days sit at Hot-tier pricing indefinitely, quietly inflating storage cost every month with no one noticing.",
    "Reaching for Cosmos DB by default because it sounds like the most 'cloud-native' choice, without an actual requirement for its global distribution, scale, or flexible schema — paying for partition-key design complexity and operational overhead a relational database would have handled more simply.",
    "Running a high-concurrency application against a relational database with no connection pooler in front of it, discovering connection-limit exhaustion only under real production load rather than during load testing.",
    "Moving data to Archive tier purely to save cost without checking whether the application (or a human process) actually expects to read it on a normal timeline — discovering the multi-hour rehydration delay only during an urgent, time-sensitive retrieval.",
  ],

  bestPractices: [
    "Choose a replication tier (LRS/ZRS/GRS/RA-GRS/GZRS) by explicitly naming the failure domain the data needs to survive — disk, datacenter, or region — rather than picking whichever tier sounds safest without quantifying what it actually buys.",
    "Default to managed identity + RBAC for any Azure-hosted caller, and short-lived, narrowly-scoped SAS tokens (specific blob, minimal permission, short expiry) for anything else — never a raw account key in application config.",
    "Set a lifecycle management policy on every Storage Account holding data with a known access pattern, so tiering and deletion happen automatically instead of depending on someone remembering to run a cleanup script.",
    "Choose a database engine based on actual data model, scaling, and consistency requirements — existing team/tooling investment, need for global distribution, or need for full SQL Server feature parity — not on which option seems most modern.",
    "Put a connection pooler in front of any relational database serving a high-concurrency or high-instance-count application, and size the pool against the database's real connection limit divided by maximum expected instance count.",
    "Periodically re-verify (not just configure once) what redundancy tier is actually running on production data, since replication SKUs can be changed after initial setup without every stakeholder being aware it happened.",
  ],

  comparisons: [
    {
      id: "sql-cosmos-postgres",
      title: "Azure SQL vs Cosmos DB vs PostgreSQL/MySQL",
      columns: ["Azure SQL Database", "Cosmos DB", "PostgreSQL / MySQL (Flexible Server)"],
      rows: [
        {
          aspect: "Data model",
          values: [
            "Relational — tables, foreign keys, joins, multi-statement ACID transactions",
            "Multi-model NoSQL — document, key-value, graph, or column-family depending on API; schemaless within a container",
            "Relational — open-source engine semantics, same relational model as Azure SQL but wire-compatible with Postgres/MySQL drivers and extensions",
          ],
        },
        {
          aspect: "Scaling model",
          values: [
            "Primarily vertical (larger vCore/DTU tier) plus read replicas for read scale-out; single primary write region unless using auto-failover groups",
            "Horizontal, partition-key-based scale-out across unlimited logical partitions, with native multi-region active-active write support",
            "Primarily vertical plus read replicas; single-region write, similar scaling ceiling to Azure SQL",
          ],
        },
        {
          aspect: "Consistency guarantees",
          values: [
            "Strong consistency by default — standard relational transactional guarantees (ACID)",
            "Five tunable levels from Strong to Eventual (Session, Bounded Staleness, Consistent Prefix in between) — a deliberate latency/consistency tradeoff per workload",
            "Strong consistency by default, same as Azure SQL — standard relational ACID guarantees",
          ],
        },
        {
          aspect: "Ideal use case",
          values: [
            "New relational workloads with an existing SQL Server-oriented team, without unusual instance-level engine feature dependencies",
            "Workloads genuinely needing global low-latency reads/writes, massive horizontal scale, or a flexible/semi-structured schema — with a team ready to design around partition keys",
            "An existing application already built on Postgres/MySQL, or a team standardized on the open-source ecosystem's drivers/extensions/tooling",
          ],
        },
      ],
    },
  ],

  relatedConcepts: [
    { label: "Azure Fundamentals", href: "/azure/fundamentals" },
    { label: "Terraform Fundamentals", href: "/terraform/fundamentals" },
    { label: "Kubernetes Fundamentals", href: "/kubernetes/fundamentals" },
    { label: "DevSecOps Fundamentals", href: "/devsecops/fundamentals" },
  ],

  interviewQuestions: [
    {
      id: "q-beginner",
      level: "beginner",
      question: "What are the four services under an Azure Storage Account, and what is each one actually for?",
      answer:
        "Blob storage is unstructured object storage (files, images, backups, logs) accessed over HTTP(S) — no filesystem semantics, just put/get by key. File storage (Azure Files) is a real, mountable SMB/NFS network filesystem, used when multiple clients need actual shared file-handle/locking semantics, such as a Kubernetes ReadWriteMany volume. Queue storage is a simple, at-least-once message queue used to decouple components in time. Table storage is a schemaless NoSQL key-value store for simple, high-scale lookups by partition key and row key.",
    },
    {
      id: "q-intermediate",
      level: "intermediate",
      question: "What's the practical difference between GRS and RA-GRS, and what does the 'RA' actually give you?",
      answer:
        "Both replicate asynchronously from a primary region to a paired secondary region, with the same bounded RPO (Microsoft's stated target is around 15 minutes). Plain GRS's secondary copy is a dormant failover target only — it isn't reachable for reads while the primary is healthy. RA-GRS exposes that secondary region's data through a separate, distinct readable endpoint even during normal operation, letting you serve reads from it (accepting that it may be slightly behind the primary) or continuously verify disaster-recovery readiness, rather than only discovering whether the secondary actually works at failover time.",
    },
    {
      id: "q-advanced",
      level: "advanced",
      question: "Explain exactly what a SAS token is, cryptographically and practically, and why it's safer to hand out than an account key.",
      answer:
        "A SAS token is a set of query-string parameters (permissions, resource scope, expiry, optional IP/protocol restrictions) signed with either the storage account's key or a user delegation key derived from Entra ID — the signature proves the token is authentic and unmodified, but the token itself never contains the account key or any credential capable of acting beyond what's encoded in those parameters. Practically, this means a leaked SAS token exposes only the specific resource, permission, and time window it was scoped to, and self-expires — versus a leaked account key, which grants unlimited access to everything in the account indefinitely until the key is rotated, which itself breaks every other legitimate consumer of that same key.",
    },
    {
      id: "q-scenario",
      level: "scenario",
      question: "A Cosmos DB-backed API starts returning intermittent 429s under load that hasn't obviously grown. How do you diagnose and fix this?",
      answer:
        "Check the container's NormalizedRUConsumption metric — if it's pegged near 100% at the times 429s occur, RU exhaustion is confirmed as the mechanism. Then determine whether consumption is spread evenly across partition keys or concentrated on one hot partition key: if it's evenly spread, the fix is straightforward — raise provisioned RU/s or switch to (or raise the ceiling on) autoscale throughput. If it's a hot partition, raising aggregate RU/s alone won't fully fix it, because one partition key is still bound by its own share of that throughput — the actual fix requires revisiting the partition-key design for better distribution.",
    },
    {
      id: "q-senior",
      level: "senior",
      question: "Design the storage and database architecture for a customer-facing order-processing system that must survive a full regional Azure outage with minimal, well-understood data loss. What do you actually specify, and what tradeoffs are you accepting?",
      answer:
        "For Blob/File storage holding order artifacts (invoices, exports), use RA-GRS or GZRS rather than LRS/ZRS, explicitly accepting and documenting the roughly 15-minute geo-replication RPO as the maximum acceptable data loss on a full failover — if that RPO is unacceptable, the alternative is an active-active multi-region design where the application itself writes to more than one region continuously, not a passive geo-replicated tier at all. For the database, if it's relational, use auto-failover groups across two Azure SQL Database (or Managed Instance) regions with a defined failover policy and grace period; if it's Cosmos DB, configure multiple write regions with explicit failover priorities and an appropriate consistency level for the actual latency/consistency tradeoff the business needs. Critically, none of this is a genuine disaster-recovery posture until it has actually been exercised with a real failover drill — a geo-replication configuration that has never been tested is a hypothesis, not a verified capability, and the drill is what reveals the true RPO/RTO in practice rather than the documented target.",
    },
  ],

  quickRecall: `Storage replication cheat sheet:

LRS   -> 3 sync copies, ONE datacenter only    -> survives disk/node failure. NOT datacenter/region loss.
ZRS   -> 3 sync copies across 3 AZs in-region  -> survives a full datacenter/zone failure. NOT region loss.
GRS   -> LRS primary + async copy to 2nd region -> survives region loss. ~15 min RPO (data loss possible).
RA-GRS -> GRS + secondary region is READABLE   -> same RPO as GRS, secondary usable for reads/DR checks.
GZRS  -> ZRS primary + async geo-replication   -> zone loss = zero data loss; region loss = same ~15 min RPO.

SAS token = signed URL, scoped permission + expiry, NO account key ever shared. Leak = bounded, self-expiring.
Access tiers: Hot (frequent, cheap access) -> Cool (30+ days, cheaper storage) -> Archive (cheapest, HOURS to rehydrate).
Lifecycle policy = automatic tiering/deletion on a schedule, no human required.

Database decision matrix:
  Already on Postgres/MySQL, no global-scale need     -> managed PostgreSQL/MySQL Flexible Server
  New relational service, no exotic SQL Server needs  -> Azure SQL Database
  Lift-and-shift SQL Server (Agent jobs, linked svrs)  -> SQL Managed Instance
  Global low-latency multi-region writes, flexible schema, huge scale -> Cosmos DB (design partition keys carefully)

Cosmos DB 429 = RU exhaustion. Fix: raise RU/s or autoscale ceiling; if one partition key is hot, fix partition design, not just RU/s.
Connection pool exhaustion = too many short-lived connections vs. no pooler. Fix: add a pooler (e.g. PgBouncer), size pool against real DB connection limit / instance count.`,

  selfCheck: [
    {
      id: "sc-1",
      question: "A Storage Account is configured with Standard_LRS. During an incident, the single datacenter hosting it becomes completely unavailable. What happens to the data?",
      options: [
        {
          text: "It remains fully available, since LRS keeps three separate copies",
          correct: false,
          explanation: "Incorrect — LRS keeps three copies, but all three live within the same single datacenter. If that datacenter becomes unavailable, all three copies are unavailable with it; the count of copies never mattered for this specific failure mode.",
        },
        {
          text: "It becomes unavailable, because all three LRS copies reside in the same single datacenter",
          correct: true,
          explanation: "Correct — LRS protects against disk/node/rack-level hardware failure within one facility, but provides zero protection against the loss of that facility itself, since every copy is physically located there.",
        },
        {
          text: "It automatically fails over to a secondary region with no data loss",
          correct: false,
          explanation: "Incorrect — LRS has no secondary region at all; that behavior (with a nonzero RPO, not 'no data loss') describes GRS/RA-GRS, an entirely different and higher replication tier that would need to have been explicitly configured.",
        },
      ],
    },
    {
      id: "sc-2",
      question: "Why is a SAS token generally preferred over handing out a Storage Account's master key for granting a third party access to one file?",
      options: [
        {
          text: "A SAS token is faster to generate than retrieving the account key",
          correct: false,
          explanation: "Incorrect — generation speed isn't the relevant property here; both are quick CLI/API calls. The actual reason is about scope and blast radius, not convenience.",
        },
        {
          text: "A SAS token grants only a specific, time-limited, scoped capability (e.g. read-only on one blob until a set expiry) without ever exposing the account's master key, so a leak is bounded and self-expiring",
          correct: true,
          explanation: "Correct — the master key grants unlimited access to everything in the account indefinitely, and if it leaks, remediation means rotating it and breaking every other legitimate consumer. A SAS token is narrowly scoped and expires on its own, making a leak a contained, bounded incident.",
        },
        {
          text: "A SAS token works even if the Storage Account's firewall blocks all traffic",
          correct: false,
          explanation: "Incorrect — a SAS token is an authorization mechanism, not a network bypass; if a firewall or private-endpoint configuration blocks the request's source at the network layer, a valid SAS token doesn't override that.",
        },
      ],
    },
  ],

  flashcards: [
    {
      id: "fc-1",
      front: "What does LRS actually protect against, and what does it explicitly NOT protect against?",
      back: "LRS keeps three synchronous copies within a single datacenter, protecting against disk/node/rack-level hardware failure. It does NOT protect against the loss of that datacenter itself — all three copies share the same facility and the same fate if it goes down.",
    },
    {
      id: "fc-2",
      front: "What is the Recovery Point Objective (RPO) implication of GRS/RA-GRS replication, and why does it matter?",
      back: "GRS/RA-GRS replicates asynchronously to a secondary region, with Microsoft's published target RPO of roughly 15 minutes — meaning up to about 15 minutes of the most recent writes can be lost if a failover happens. 'Geo-redundant' does not mean zero data loss on a regional failure; it means bounded, nonzero data loss.",
    },
    {
      id: "fc-3",
      front: "What's the key difference between Blob storage and Azure Files, and where does that distinction show up in Kubernetes?",
      back: "Blob storage is an unstructured object store (put/get by key, no filesystem semantics). Azure Files is an actual mountable SMB/NFS network filesystem with real file-handle/locking semantics. Azure Files is specifically what backs a Kubernetes ReadWriteMany PersistentVolume, since pods on different nodes need genuine shared-filesystem access that Blob's object API can't provide.",
    },
    {
      id: "fc-4",
      front: "When would you choose Cosmos DB over Azure SQL Database or managed PostgreSQL, and what's the risk of choosing it without that need?",
      back: "Choose Cosmos DB when you genuinely need horizontal scale-out beyond a single relational instance, low-latency multi-region active-active writes, or a flexible/semi-structured schema, and the team is prepared to design around partition keys. Choosing it by default without that need means paying for global-distribution complexity and operational overhead a relational database would have handled more simply and cheaply.",
    },
  ],
};
