import type { CommandEntry } from "../schema";

export const azureStorageDatabasesCommands: CommandEntry[] = [
  {
    id: "az-storage-blob-upload",
    command: "az storage blob upload",
    syntax:
      "az storage blob upload --account-name <account> --container-name <container> --name <blob-name> --file <local-path> [--tier Hot|Cool|Archive] [--auth-mode login]",
    description:
      "Uploads a single local file to a blob container. With --auth-mode login, the CLI authenticates as the signed-in user/identity via Entra ID and RBAC (Storage Blob Data Contributor or similar) instead of falling back to an account key — the same 'no embedded keys' pattern managed identity gives applications.",
    example:
      "$ az storage blob upload --account-name stpaymentsprodeus --container-name backups --name nightly/2026-08-17.tar.gz --file ./nightly.tar.gz --tier Cool --auth-mode login\n{\n  \"etag\": \"0x8DBB...\",\n  \"lastModified\": \"2026-08-17T02:00:11+00:00\"\n}",
    devOpsUseCase:
      "A nightly backup job in a pipeline uploads a compressed archive straight to Blob storage as its last step, tagging it into the Cool tier since it won't be read again unless there's a restore.",
    productionUseCase:
      "CI/CD pipelines authenticate with a workload-identity/federated token and an RBAC role scoped to one container, so the pipeline can write build artifacts without ever holding the storage account's master key.",
    commonMistake:
      "Uploading with an account key baked into the command (--account-key) inside a pipeline script or config file, instead of --auth-mode login backed by a scoped role assignment or managed identity.",
    interviewQuestion:
      "Why does authenticating a blob upload via Entra ID and RBAC (--auth-mode login) matter more in production than it looks like on the surface?",
  },
  {
    id: "az-storage-blob-generate-sas",
    command: "az storage blob generate-sas",
    syntax:
      "az storage blob generate-sas --account-name <account> --container-name <container> --name <blob-name> --permissions r --expiry <ISO8601> [--https-only] [--auth-mode login --as-user]",
    description:
      "Generates a Shared Access Signature — a signed query string that, appended to the blob's URL, grants exactly the permissions and time window specified (here, read-only until the expiry timestamp) without ever exposing the storage account's master key to whoever holds the link.",
    example:
      "$ az storage blob generate-sas --account-name stpaymentsprodeus --container-name reports --name q3-summary.pdf --permissions r --expiry 2026-08-17T15:00:00Z --https-only --auth-mode login --as-user\nsv=2025-05-05&sr=b&sp=r&se=2026-08-17T15%3A00%3A00Z&sig=XXXXXXXXXXXXXXXX",
    devOpsUseCase:
      "Generating a short-lived, read-only link so an external partner or a customer's browser can download one specific report file directly from Blob storage, without your application proxying the download.",
    productionUseCase:
      "A checkout flow lets a customer download their own invoice PDF via a SAS URL that expires in 15 minutes and is scoped to that single blob, instead of exposing a general-purpose download endpoint that has to reimplement its own authorization.",
    commonMistake:
      "Generating a SAS with a container-level or account-level scope and a multi-day/no-expiry window 'to be safe,' turning what should be a narrow, disposable credential into a long-lived, broadly-scoped one that's just as dangerous to leak as the master key.",
    interviewQuestion:
      "What exactly does a SAS token protect against that handing out the storage account key does not, and what's the risk of setting its expiry too far in the future?",
  },
  {
    id: "az-storage-account-management-policy-create",
    command: "az storage account management-policy create",
    syntax:
      "az storage account management-policy create --account-name <account> --resource-group <rg> --policy @policy.json",
    description:
      "Applies a lifecycle management policy to a Storage Account — a set of rules (matched by blob prefix/container) that automatically move blobs between access tiers or delete them after a defined number of days since last modification or last access, with no human running a cleanup script.",
    example:
      "$ az storage account management-policy create --account-name stpaymentsprodeus --resource-group rg-payments-prod-eastus --policy @lifecycle.json\n// lifecycle.json rule: tierToCool after 30 days, tierToArchive after 90 days, delete after 365 days",
    devOpsUseCase:
      "Automatically moving old application logs from Hot to Cool after a month and to Archive after a quarter, so nobody has to remember to run a cost-cleanup script.",
    productionUseCase:
      "A compliance-driven retention policy: raw event data lands in Hot, cools to Cool at 30 days, archives at 180 days, and is deleted outright at the 7-year mark required by a regulatory retention rule — enforced by policy, not institutional memory.",
    commonMistake:
      "Never configuring a lifecycle policy at all, so every blob ever written sits at Hot-tier pricing indefinitely — one of the most common, entirely avoidable sources of Storage Account cost creep.",
    interviewQuestion:
      "How does a lifecycle management policy remove a class of human error that manual tiering scripts can't, and what happens to blob costs over time without one?",
  },
  {
    id: "az-storage-account-show-replication",
    command: "az storage account show",
    syntax: "az storage account show --name <account> --resource-group <rg> --query \"[sku.name, statusOfPrimary, statusOfSecondary]\"",
    description:
      "Reads back a Storage Account's actual configuration, including its replication SKU (LRS/ZRS/GRS/RA-GRS/GZRS) and the live health status of its primary (and, for geo-replicated SKUs, secondary) region — the direct way to confirm what redundancy is actually configured, rather than assuming from memory.",
    example:
      "$ az storage account show --name stpaymentsprodeus --resource-group rg-payments-prod-eastus --query \"[sku.name, statusOfPrimary, statusOfSecondary]\" -o tsv\nStandard_GRS  available  available",
    devOpsUseCase:
      "During an incident review or an audit, confirming exactly which replication tier a given Storage Account is actually running, instead of trusting a runbook or a teammate's recollection.",
    productionUseCase:
      "A pre-deployment compliance check in a pipeline that fails the build if any Storage Account tagged data-classification=critical is found running on Standard_LRS instead of at least Standard_ZRS or Standard_GRS.",
    commonMistake:
      "Assuming a Storage Account's replication tier because it was 'probably set up correctly at creation time,' rather than actually querying it — replication SKUs can be changed later (including accidentally downgraded) without most people noticing.",
    interviewQuestion:
      "If you were auditing production Storage Accounts for disaster-recovery readiness, what single field would you check first, and why can't you assume it from how the account was originally provisioned?",
  },
  {
    id: "az-storage-account-failover",
    command: "az storage account failover",
    syntax: "az storage account failover --name <account> --resource-group <rg> [--failover-type Planned]",
    description:
      "Triggers a failover of a geo-redundant (GRS/RA-GRS/GZRS) Storage Account, promoting the secondary region to primary. This is a real, consequential action — because geo-replication is asynchronous, any writes to the original primary that hadn't yet replicated to the secondary at the moment of failure are lost.",
    example:
      "$ az storage account failover --name stpaymentsprodeus --resource-group rg-payments-prod-eastus\n(long-running operation; account's secondary region becomes the new primary once complete)",
    devOpsUseCase:
      "Executing a documented, tested disaster-recovery runbook during a genuine regional outage of the primary region, after confirming via Service Health that the primary region is actually down and unlikely to recover quickly.",
    productionUseCase:
      "A quarterly DR drill that intentionally exercises this command against a non-production account, so the team has actually verified how long failover takes and what the recovery point looks like, instead of discovering both for the first time during a real incident.",
    commonMistake:
      "Treating GRS as if it were synchronous and failing over casually, without accounting for the fact that any recent, not-yet-replicated writes are gone the moment failover completes — this command should be a deliberate, understood, last-resort action, not a routine one.",
    interviewQuestion:
      "Why is triggering a Storage Account failover a one-way, data-loss-risking decision rather than a routine operational switch, and what would you check before running it?",
  },
  {
    id: "az-sql-db-create",
    command: "az sql db create",
    syntax:
      "az sql db create --resource-group <rg> --server <sql-server-name> --name <db-name> --service-objective <tier> [--zone-redundant true]",
    description:
      "Provisions an Azure SQL Database (PaaS) inside an existing logical SQL server — a fully managed, wire-compatible relational database where Azure owns patching, backups, and (optionally) zone-redundant high availability, and you own schema, queries, and data.",
    example:
      "$ az sql db create --resource-group rg-payments-prod-eastus --server sql-payments-prod --name orders-db --service-objective GP_Gen5_2 --zone-redundant true",
    devOpsUseCase:
      "Standing up a new relational database for a service that needs strong transactional guarantees and complex joins, without operating the underlying SQL Server instance at all.",
    productionUseCase:
      "Choosing a General Purpose or Business Critical service objective with --zone-redundant true for a production order-processing database, so a single Availability Zone failure doesn't take checkout down.",
    commonMistake:
      "Provisioning at the cheapest Basic/Standard tier for a production workload because it 'worked fine in dev,' then discovering under real concurrency that DTU/vCore limits are throttling query throughput.",
    interviewQuestion:
      "What's actually different, operationally, between Azure SQL Database and running SQL Server yourself on a VM, and what do you give up in exchange for what you gain?",
  },
  {
    id: "az-cosmosdb-create",
    command: "az cosmosdb create",
    syntax:
      "az cosmosdb create --resource-group <rg> --name <account-name> --default-consistency-level Session|Strong|Eventual|BoundedStaleness|ConsistentPrefix --locations regionName=<region> failoverPriority=0 [--enable-multiple-write-locations true]",
    description:
      "Provisions a Cosmos DB account — the top-level resource that holds one or more databases/containers, sets the account's default consistency level, and defines which Azure regions it's replicated to (each with an explicit failover priority).",
    example:
      "$ az cosmosdb create --resource-group rg-catalog-prod-eastus --name cosmos-catalog-prod --default-consistency-level Session --locations regionName=eastus failoverPriority=0 --locations regionName=westus failoverPriority=1",
    devOpsUseCase:
      "Standing up a globally-distributed NoSQL backing store for a service that specifically needs multi-region low-latency reads/writes and a flexible document schema.",
    productionUseCase:
      "A product catalog service reads with Session consistency (each client sees its own writes immediately, without paying the full latency cost of Strong consistency) replicated across two regions, with automatic failover priority defined ahead of any incident.",
    commonMistake:
      "Reaching for Cosmos DB by default for a workload that's really just a handful of well-defined relational tables with normal traffic — paying for global distribution and partition-key design complexity that a relational database would have handled more simply and cheaply.",
    interviewQuestion:
      "What does Cosmos DB's tunable consistency level actually trade off, and why would you choose Session over Strong for most application workloads?",
  },
  {
    id: "az-postgres-flexible-server-create",
    command: "az postgres flexible-server create",
    syntax:
      "az postgres flexible-server create --resource-group <rg> --name <server-name> --location <region> --tier Burstable|GeneralPurpose|MemoryOptimized --sku-name <sku> --high-availability ZoneRedundant|SameZone [--storage-size <GB>]",
    description:
      "Provisions a fully managed PostgreSQL server — patching, backups, and (optionally) zone-redundant high availability handled by Azure — for teams standardized on the open-source Postgres engine, its drivers, and its extension ecosystem, rather than SQL Server.",
    example:
      "$ az postgres flexible-server create --resource-group rg-analytics-prod-eastus --name pg-analytics-prod --location eastus --tier GeneralPurpose --sku-name Standard_D2ds_v4 --high-availability ZoneRedundant --storage-size 128",
    devOpsUseCase:
      "Migrating a self-hosted PostgreSQL database to a managed service, preserving wire-level compatibility (same drivers, same extensions where supported) while eliminating self-managed patching and backup operations.",
    productionUseCase:
      "Choosing --high-availability ZoneRedundant for a production Postgres instance backing a customer-facing app, so a zone failure triggers an automatic failover to a standby replica in another zone instead of an outage.",
    commonMistake:
      "Leaving --high-availability unset (defaulting to no HA) for a production database because it 'was just a quick migration,' then treating a single-instance failure as an unplanned, unrehearsed outage instead of an automatic, tested failover.",
    interviewQuestion:
      "When would you choose Azure Database for PostgreSQL Flexible Server over Azure SQL Database for a new service, and what has to already be true about the team or application for that to be the right call?",
  },
  {
    id: "az-cosmosdb-sql-container-throughput-update",
    command: "az cosmosdb sql container throughput update",
    syntax:
      "az cosmosdb sql container throughput update --account-name <account> --resource-group <rg> --database-name <db> --name <container> --throughput <RU/s>",
    description:
      "Changes the provisioned Request Units per second (RU/s) for a Cosmos DB container — the unit that governs how much read/write capacity is available before requests start getting throttled with a 429 (Too Many Requests) response.",
    example:
      "$ az cosmosdb sql container throughput update --account-name cosmos-catalog-prod --resource-group rg-catalog-prod-eastus --database-name catalog --name products --throughput 2000",
    devOpsUseCase:
      "Scaling a container's provisioned throughput up ahead of a known traffic event (a sale, a marketing push) instead of discovering the current RU allocation is insufficient in production via a wave of 429s.",
    productionUseCase:
      "Switching a spiky-but-unpredictable workload's container from manual provisioned throughput to autoscale throughput, so RU/s scales automatically within a defined ceiling instead of being throttled during unplanned spikes.",
    commonMistake:
      "Provisioning RU/s based only on average load rather than peak/burst load, then treating the resulting 429 throttling in production as an application bug instead of a capacity-planning gap.",
    interviewQuestion:
      "A Cosmos DB-backed API is intermittently returning 429s under load. What's actually happening, and what are the two different ways to fix it?",
  },
];
