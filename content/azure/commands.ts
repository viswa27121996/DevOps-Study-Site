import type { CommandEntry } from "../schema";

export const azureCommands: CommandEntry[] = [
  {
    id: "az-login",
    command: "az login",
    syntax: "az login [--service-principal -u <appId> -p <password|cert-path> --tenant <tenantId>] [--identity]",
    description:
      "Authenticates the Azure CLI against Microsoft Entra ID — interactively via a browser/device-code flow for a human, or non-interactively as a service principal or managed identity for automation. Every subsequent `az` command runs as whichever identity this call established.",
    example:
      '$ az login --service-principal -u $ARM_CLIENT_ID -p $ARM_CLIENT_SECRET --tenant $ARM_TENANT_ID\n[\n  {\n    "cloudName": "AzureCloud",\n    "id": "3fa2b1c4-...",\n    "isDefault": true,\n    "name": "Production Subscription"\n  }\n]',
    devOpsUseCase:
      "Every CI/CD pipeline stage that runs `az` commands starts with a non-interactive service-principal (or workload-identity/OIDC federated) login, never a human's interactive session.",
    productionUseCase:
      "A deployment pipeline authenticates as a scoped service principal with Contributor only on the target resource group, so a leaked pipeline credential can't reach unrelated subscriptions.",
    commonMistake:
      "Using a personal interactive `az login` session (or a broadly-scoped, owner-level service principal) inside CI/CD instead of a purpose-built, narrowly-scoped identity — this ties pipeline reliability to one person's account and violates least privilege.",
    interviewQuestion:
      "What's the difference between authenticating the Azure CLI as a user, a service principal, and a managed identity, and when would you use each in a CI/CD pipeline?",
  },
  {
    id: "az-account-set",
    command: "az account set",
    syntax: "az account set --subscription <name-or-id>",
    description:
      "Sets the active subscription for all subsequent `az` commands in the current session — necessary because one authenticated identity can have access to many subscriptions, and most commands operate against whichever one is currently 'default.'",
    example:
      '$ az account set --subscription "Production Subscription"\n$ az account show --query name -o tsv\nProduction Subscription',
    devOpsUseCase:
      "Switching between dev/staging/prod subscriptions in the same terminal session without re-authenticating each time.",
    productionUseCase:
      "Explicitly setting the subscription at the top of every deployment script (rather than relying on whatever happens to be default) so the script behaves the same regardless of who runs it or what their personal default subscription is.",
    commonMistake:
      "Assuming the subscription shown as default by `az account list` is always the intended target, and running a destructive command against the wrong subscription because the CLI's default silently carried over from a previous session.",
    interviewQuestion:
      "Why should a deployment script always explicitly call `az account set --subscription` rather than relying on the CLI's current default?",
  },
  {
    id: "az-group-create",
    command: "az group create",
    syntax: "az group create --name <rg-name> --location <region> [--tags key=value ...]",
    description:
      "Creates a Resource Group — the container and scoping boundary for a related set of resources that share a lifecycle. Almost nothing else can be created until a resource group exists to hold it.",
    example:
      '$ az group create --name rg-payments-prod-eastus --location eastus --tags env=prod team=payments\n{\n  "id": "/subscriptions/.../resourceGroups/rg-payments-prod-eastus",\n  "location": "eastus",\n  "properties": { "provisioningState": "Succeeded" }\n}',
    devOpsUseCase: "The first step of nearly every provisioning script or Terraform run — nothing else can be created until this exists.",
    productionUseCase:
      "Structuring resource groups per environment+region+app (e.g. `rg-payments-prod-eastus`) so an entire environment can be torn down, cost-attributed, or access-controlled as one unit via RBAC at the group scope.",
    commonMistake:
      "Dumping unrelated resources from many different apps and lifecycles into one giant shared resource group, making it impossible to tear down, cost-attribute, or apply RBAC to any single app in isolation.",
    interviewQuestion:
      "What is a Resource Group actually for, and what goes wrong if every resource in a subscription lives in a single one?",
  },
  {
    id: "az-vm-create",
    command: "az vm create",
    syntax:
      "az vm create --resource-group <rg> --name <vm-name> --image <image> --vnet-name <vnet> --subnet <subnet> --admin-username <user> --generate-ssh-keys [--size <sku>] [--public-ip-address \"\"]",
    description:
      "Provisions a virtual machine, optionally creating the NIC, public IP, and OS disk in the same call if they don't already exist — the most common way to stand up compute for a quick test or a script-driven environment.",
    example:
      '$ az vm create --resource-group rg-lab-eastus --name vm-web01 --image Ubuntu2204 --vnet-name vnet-lab --subnet subnet-app --admin-username azureuser --generate-ssh-keys --size Standard_B2s --public-ip-address ""\n{\n  "fqdns": "",\n  "privateIpAddress": "10.0.1.4",\n  "powerState": "VM running"\n}',
    devOpsUseCase: "Scripting reproducible ad hoc VMs for testing or labs without hand-clicking through the Portal.",
    productionUseCase:
      "In production this call is almost always wrapped inside Terraform/Bicep so the VM's exact configuration is version-controlled and reproducible — but the underlying ARM API call is identical either way.",
    commonMistake:
      "Omitting `--public-ip-address \"\"` and accepting the default, which attaches a public IP directly to a VM that should only ever be reachable through a private path (bastion, VPN, or a load balancer/Application Gateway).",
    interviewQuestion:
      "Why would you deliberately create a VM with no public IP address at all, and how would you then reach it for management?",
  },
  {
    id: "az-vm-list",
    command: "az vm list",
    syntax: "az vm list [-g <rg>] [-d] [-o table|json]",
    description:
      "Lists VMs, optionally scoped to a resource group. `-d` (--show-details) enriches the output with live power state and IP addresses via an extra call per VM — slower, but far more useful for triage than the base command.",
    example:
      "$ az vm list -g rg-payments-prod-eastus -d -o table\nName      ResourceGroup                PowerState    PublicIps    PrivateIps\n--------  ---------------------------  ------------  -----------  ------------\nvm-web01  rg-payments-prod-eastus       VM running                 10.0.1.4",
    devOpsUseCase: "Quick inventory/triage during an incident to see which VMs exist and their current power state before drilling into any one of them.",
    productionUseCase:
      "Confirming, immediately after a scale-set or deployment change, exactly which VM instances currently exist and whether they're running or deallocated.",
    commonMistake:
      "Running `az vm list` without `-d` and assuming the output includes power state — the base command only returns static configuration, not live status, leading to stale assumptions during an incident.",
    interviewQuestion: "What's the difference between `az vm list` and `az vm list -d`, and why does that difference matter during an incident?",
  },
  {
    id: "az-network-vnet-create",
    command: "az network vnet create",
    syntax:
      "az network vnet create --resource-group <rg> --name <vnet> --address-prefix <cidr> --subnet-name <subnet> --subnet-prefix <cidr>",
    description:
      "Creates a Virtual Network — the private, isolated network boundary within a region — along with an initial subnet in the same call. Additional subnets are added afterward with `az network vnet subnet create`.",
    example:
      "$ az network vnet create --resource-group rg-payments-prod-eastus --name vnet-payments --address-prefix 10.0.0.0/16 --subnet-name subnet-app --subnet-prefix 10.0.1.0/24",
    devOpsUseCase: "Standing up the network boundary before any compute attaches to it — CIDR planning has to happen before VM/AKS/App Service VNet-integration steps.",
    productionUseCase:
      "Sizing the VNet address space deliberately larger (e.g. a /16) than the initial subnets need, so future subnets (a database tier, a private-endpoint subnet, an AKS node subnet) can be added later without re-addressing the whole network.",
    commonMistake:
      "Choosing a CIDR range that overlaps an on-premises network or another VNet that will later be peered or VPN-connected — this usually isn't discovered until someone tries to actually peer the networks, at which point every affected route is ambiguous and it typically requires a full re-IP.",
    interviewQuestion:
      "Why is VNet address-space planning something you should get right on day one, and what breaks later if two VNets you need to peer have overlapping CIDR ranges?",
  },
  {
    id: "az-network-nsg-rule-create",
    command: "az network nsg rule create",
    syntax:
      "az network nsg rule create --resource-group <rg> --nsg-name <nsg> --name <rule-name> --priority <100-4096> --direction Inbound|Outbound --access Allow|Deny --protocol Tcp|Udp|* --source-address-prefixes <cidr|*> --destination-port-ranges <port>",
    description:
      "Adds a rule to a Network Security Group — the stateful, priority-ordered allow/deny firewall applied at the subnet or NIC level. Lower priority numbers evaluate first and the first match wins; NSGs also carry implicit default rules (allow VNet-internal traffic, allow Azure Load Balancer health probes, deny everything else inbound from the internet) that apply when nothing more specific matches.",
    example:
      "$ az network nsg rule create --resource-group rg-payments-prod-eastus --nsg-name nsg-app --name allow-https-from-appgw --priority 100 --direction Inbound --access Allow --protocol Tcp --source-address-prefixes 10.0.2.0/24 --destination-port-ranges 443",
    devOpsUseCase: "Locking a subnet or NIC down to only the specific source ranges and ports it actually needs, instead of leaving it wide open.",
    productionUseCase:
      "Restricting inbound access to an app subnet to only the Application Gateway subnet's CIDR on port 443 — nothing else on the VNet, let alone the internet, can reach it directly.",
    commonMistake:
      "Creating a rule with `--source-address-prefixes '*'` (equivalent to 0.0.0.0/0) 'temporarily' to unblock something during testing, and never tightening it afterward — the single most common real-world NSG misconfiguration found in security reviews.",
    interviewQuestion: "How does NSG rule priority evaluation work, and what do the implicit default rules do if no explicit rule matches a packet?",
  },
  {
    id: "az-aks-create",
    command: "az aks create",
    syntax:
      "az aks create --resource-group <rg> --name <cluster-name> --node-count <n> --enable-managed-identity --network-plugin azure --vnet-subnet-id <subnet-id> --generate-ssh-keys [--enable-cluster-autoscaler --min-count <n> --max-count <n>]",
    description:
      "Provisions a managed AKS cluster — Azure runs and patches the control plane (API server, etcd, scheduler) for you; you're responsible only for the node pools and everything deployed on top of them.",
    example:
      "$ az aks create --resource-group rg-platform-prod-eastus --name aks-platform-prod --node-count 3 --enable-managed-identity --network-plugin azure --vnet-subnet-id $SUBNET_ID --enable-cluster-autoscaler --min-count 3 --max-count 10",
    devOpsUseCase: "Standing up a new cluster for a platform team without needing to run and patch a control plane by hand — exactly the undifferentiated ops work managed Kubernetes removes.",
    productionUseCase:
      "Enabling `--enable-managed-identity` so nodes authenticate to other Azure resources (ACR, Key Vault) via a managed identity instead of a stored credential, and `--network-plugin azure` (Azure CNI) when pods need real, routable VNet IPs for private-endpoint or on-prem connectivity.",
    commonMistake:
      "Leaving cluster autoscaler disabled with a fixed node count, so a legitimate workload spike results in pods stuck Pending with 'insufficient CPU/memory' instead of the node pool actually growing to absorb it.",
    interviewQuestion: "What does Azure actually manage for you in AKS versus what you're still responsible for operating yourself?",
  },
  {
    id: "az-aks-get-credentials",
    command: "az aks get-credentials",
    syntax: "az aks get-credentials --resource-group <rg> --name <cluster-name> [--admin] [--overwrite-existing]",
    description:
      "Downloads the cluster's kubeconfig (merging it into your local `~/.kube/config`) so `kubectl` can authenticate to the AKS API server via Entra ID-backed credentials, without you handling a raw certificate or static token by hand.",
    example: '$ az aks get-credentials --resource-group rg-platform-prod-eastus --name aks-platform-prod\nMerged "aks-platform-prod" as current context in /home/user/.kube/config',
    devOpsUseCase: "The standard first step after cluster creation, or whenever a new engineer needs access, before running any `kubectl` command against the cluster.",
    productionUseCase:
      "Using Entra ID-integrated RBAC (rather than `--admin`, which issues a static admin certificate that bypasses Entra ID auth entirely) so cluster access follows the same identity and conditional-access policies as everything else in the organization.",
    commonMistake:
      "Habitually using `--admin` for day-to-day access because it's 'easier' — this bypasses Entra ID/RBAC entirely via a cluster-admin certificate, meaning access can't be centrally revoked or audited per user.",
    interviewQuestion: "What's the security difference between `az aks get-credentials` with and without the `--admin` flag?",
  },
  {
    id: "az-storage-account-create",
    command: "az storage account create",
    syntax:
      "az storage account create --resource-group <rg> --name <account-name> --location <region> --sku Standard_LRS|Standard_GRS|Standard_ZRS --kind StorageV2 [--access-tier Hot|Cool] [--min-tls-version TLS1_2]",
    description:
      "Creates a Storage Account — the top-level namespace for Blob, File, Queue, and Table storage. The globally-unique name becomes part of every data endpoint URL (e.g. `mystorageacct.blob.core.windows.net`), and the SKU determines the replication strategy: how many copies of your data exist, and across how many datacenters.",
    example:
      "$ az storage account create --resource-group rg-payments-prod-eastus --name stpaymentsprodeus --location eastus --sku Standard_ZRS --kind StorageV2 --min-tls-version TLS1_2",
    devOpsUseCase: "Provisioning backing storage for anything from application blob storage to Terraform remote state itself.",
    productionUseCase:
      "Choosing `Standard_ZRS` (zone-redundant, synchronously replicated across three Availability Zones in-region) over `Standard_LRS` (a single datacenter only) for data that must survive an AZ failure without any application-level replication logic.",
    commonMistake:
      "Defaulting to `Standard_LRS` for production data without evaluating whether the workload actually needs zone or geo redundancy — an AZ failure then means real data unavailability, not just a theoretical risk on a slide.",
    interviewQuestion: "What's the practical difference between LRS, ZRS, and GRS replication, and what specific failure does each one actually protect you from?",
  },
  {
    id: "az-webapp-deployment-source-config-zip",
    command: "az webapp deployment source config-zip",
    syntax: "az webapp deployment source config-zip --resource-group <rg> --name <app-name> --src <path-to-zip>",
    description:
      "Deploys a zipped application package directly to an App Service, triggering Azure's Kudu/Oryx build-and-deploy pipeline (detects the runtime, restores dependencies, restarts the app) — one of several ways to push code to App Service alongside container-image deployment or deployment-slot-based CI/CD.",
    example:
      '$ az webapp deployment source config-zip --resource-group rg-payments-prod-eastus --name app-checkout-api --src ./release.zip\n{\n  "status": 4,\n  "complete": true,\n  "message": "Deployment successful."\n}',
    devOpsUseCase: "Scripting a deployment step in a pipeline for a simple App Service app that doesn't yet use deployment slots or container images.",
    productionUseCase:
      "Deploying to a staging deployment slot first (a separate `--slot` target), running smoke tests against it, and only then swapping slots — so a bad deploy never touches the production slot's already-warmed-up instances directly.",
    commonMistake:
      "Deploying straight to the production slot with no staging slot and no swap — the app pool restarts and serves cold-start requests (and any startup errors) directly to live production traffic instead of being caught in a slot swap first.",
    interviewQuestion: "What is a deployment slot in App Service, and how does a slot swap reduce deployment risk compared to deploying directly to production?",
  },
  {
    id: "az-role-assignment-create",
    command: "az role assignment create",
    syntax: "az role assignment create --assignee <principal-id-or-appId> --role <role-name-or-id> --scope <resource-id>",
    description:
      "Grants a security principal (user, group, service principal, or managed identity) a role at a specific scope — a management group, subscription, resource group, or individual resource. This is Azure RBAC, the authorization layer ARM evaluates on every single API call.",
    example:
      '$ az role assignment create --assignee $AKS_IDENTITY_PRINCIPAL_ID --role "Key Vault Secrets User" --scope /subscriptions/.../resourceGroups/rg-payments-prod-eastus/providers/Microsoft.KeyVault/vaults/kv-payments-prod',
    devOpsUseCase: "Granting an AKS cluster's or App Service's managed identity just enough access — e.g. read secrets from one specific Key Vault — instead of embedding a credential in application config.",
    productionUseCase:
      "The standard pattern for eliminating hardcoded connection strings and API keys: the app authenticates as its managed identity, and a role assignment at the narrowest possible scope (the single Key Vault, not the whole resource group) grants exactly the access it needs.",
    commonMistake:
      "Assigning `Contributor` or `Owner` at the subscription scope to a service principal or managed identity that only ever needs to read one secret from one Key Vault — massively over-privileging a credential relative to what it actually does.",
    interviewQuestion: "Why does the scope of an Azure RBAC role assignment matter as much as the role itself, and what's the risk of assigning a broad role at too high a scope?",
  },
  {
    id: "az-keyvault-secret-set",
    command: "az keyvault secret set",
    syntax: "az keyvault secret set --vault-name <vault> --name <secret-name> --value <secret-value>",
    description:
      "Writes a secret (or a new version of an existing one) into Key Vault. Key Vault stores secrets, keys, and certificates encrypted at rest, access-controlled via Azure RBAC or an access policy, with every access logged.",
    example:
      '$ az keyvault secret set --vault-name kv-payments-prod --name db-connection-string --value "Server=...;Database=...;"\n{\n  "id": "https://kv-payments-prod.vault.azure.net/secrets/db-connection-string/abc123",\n  "attributes": { "enabled": true }\n}',
    devOpsUseCase: "Centralizing application secrets in one auditable place instead of scattering them across App Service app settings, Kubernetes Secrets, or — worst case — source code.",
    productionUseCase:
      "An application reads this secret at startup via its managed identity (no credential needed to reach Key Vault itself); rotating the secret means writing a new version here, with no redeploy required if the app periodically re-reads it.",
    commonMistake:
      "Storing a secret's raw value directly in a pipeline YAML file or an App Service application setting 'temporarily' instead of Key Vault, where it then sits in plaintext somewhere with far broader read access and no access logging.",
    interviewQuestion: "Why is Key Vault considered a better home for a database connection string than an App Service application setting or a Kubernetes ConfigMap?",
  },
  {
    id: "az-monitor-metrics-list",
    command: "az monitor metrics list",
    syntax:
      "az monitor metrics list --resource <resource-id> --metric <metric-name> --interval PT1M --aggregation Average|Total|Maximum [--start-time <iso8601> --end-time <iso8601>]",
    description:
      "Queries Azure Monitor's platform metrics for a specific resource over a time range — the CLI equivalent of the Metrics blade in the Portal, useful for scripting alerting checks or pulling metrics into an external system.",
    example:
      '$ az monitor metrics list --resource /subscriptions/.../virtualMachines/vm-web01 --metric "Percentage CPU" --interval PT1M --aggregation Average --start-time 2026-08-17T00:00:00Z --end-time 2026-08-17T01:00:00Z',
    devOpsUseCase: "Pulling a resource's recent metric history from a script during an incident, or as part of a custom health-check tool that doesn't go through the Portal or a full monitoring stack.",
    productionUseCase: "A pre-deployment gate script that queries the last 15 minutes of error-rate/latency metrics on a resource before proceeding to the next rollout stage, failing the pipeline if metrics already look unhealthy.",
    commonMistake:
      "Assuming platform metrics (CPU%, network in/out) tell you anything about application-level health (request latency, error rate) — those require Application Insights or custom metrics, not the built-in platform metrics every resource exposes automatically.",
    interviewQuestion: "What's the difference between Azure Monitor platform metrics and Application Insights application-level telemetry, and why might a resource look healthy on platform metrics while the application itself is failing?",
  },
  {
    id: "az-group-delete",
    command: "az group delete",
    syntax: "az group delete --name <rg-name> [--yes] [--no-wait]",
    description:
      "Deletes a Resource Group and every resource inside it. Deletion is deep — there's no separate step to empty it first — and once confirmed, cannot be undone via the CLI.",
    example: "$ az group delete --name rg-lab-eastus --yes --no-wait\n(command returns immediately; deletion proceeds asynchronously)",
    devOpsUseCase: "Tearing down an entire ephemeral environment (a lab, a PR preview environment, a load-test environment) in one command instead of deleting resources individually.",
    productionUseCase: "Automated cleanup jobs that delete resource groups tagged `ephemeral=true` past their expiry — resource-group-per-environment structuring is what makes teardown a single, safely-scoped operation.",
    commonMistake:
      "Running `az group delete` against a shared resource group that, unknown to the caller, also contains a few resources belonging to a different, unrelated system — exactly the failure mode good resource-group boundaries are meant to prevent.",
    interviewQuestion: "Why is `az group delete` considered one of the most dangerous single commands in the Azure CLI, and how does resource-group design either limit or worsen its blast radius?",
  },
  {
    id: "az-resource-list",
    command: "az resource list",
    syntax: "az resource list [--resource-group <rg>] [--tag key=value] [-o table]",
    description:
      "Lists resources across a subscription or scoped to a resource group, and can filter by tag — one of the few commands that cuts across resource types (VMs, storage accounts, VNets, and more) in a single query, useful for inventory and cost-attribution audits.",
    example:
      "$ az resource list --tag env=prod -o table\nName                Type                                        ResourceGroup\n------------------  ------------------------------------------  ---------------------------\nvm-web01            Microsoft.Compute/virtualMachines            rg-payments-prod-eastus\nstpaymentsprodeus   Microsoft.Storage/storageAccounts            rg-payments-prod-eastus",
    devOpsUseCase: "Auditing what actually exists in a subscription against Terraform state to catch drift — resources created manually and never captured in IaC.",
    productionUseCase: "A monthly cost-governance script that lists every resource missing a required `costcenter` tag, so untagged spend can be traced back to a team before it becomes unattributable.",
    commonMistake:
      "Relying on the Portal's resource list view instead of `az resource list --tag` for governance audits — the CLI version is scriptable and repeatable, while manually reviewing the Portal doesn't scale and isn't auditable itself.",
    interviewQuestion: "How would you use `az resource list` to find every resource in a subscription that's missing a required tag, and why does that matter for cost management?",
  },
  {
    id: "az-account-show",
    command: "az account show",
    syntax: "az account show [--query <jmespath>] [-o table|json|tsv]",
    description:
      "Prints details of the currently active subscription/context — identity, subscription ID, tenant ID, and which subscription is currently the default target for any command that doesn't explicitly specify `--subscription`.",
    example:
      "$ az account show -o table\nEnvironmentName    HomeTenantId    IsDefault    Name                      State\n------------------  --------------  -----------  ------------------------  -------\nAzureCloud          3fa2b1c4-...    True         Production Subscription  Enabled",
    devOpsUseCase: "A quick sanity check before running anything destructive — confirming exactly which subscription and tenant context is currently active.",
    productionUseCase: "Embedding `az account show --query id -o tsv` at the top of deployment scripts to log the exact subscription ID a run executed against, for audit trails.",
    commonMistake:
      "Skipping this check before a destructive command and assuming the session's active subscription is the intended one — especially dangerous on a shared jump box or CI agent where a previous job may have left a different subscription active.",
    interviewQuestion: "Why is `az account show` a good habit to run immediately before any destructive command in a shared or automated environment?",
  },
  {
    id: "az-deployment-group-create",
    command: "az deployment group create",
    syntax: "az deployment group create --resource-group <rg> --template-file <main.bicep|template.json> --parameters <params.json|key=value ...>",
    description:
      "Submits an ARM template or Bicep file to be deployed against a resource group — the direct CLI front-end to the exact same ARM API that Terraform's azurerm provider, the Portal, and Bicep's own tooling all ultimately call.",
    example:
      "$ az deployment group create --resource-group rg-payments-prod-eastus --template-file main.bicep --parameters environment=prod vmSize=Standard_D2s_v5",
    devOpsUseCase: "Deploying infrastructure declaratively from a Bicep/ARM template as part of a CI/CD pipeline, with the full deployment history retained and viewable via `az deployment group list`.",
    productionUseCase: "Running the companion `--what-if` flag before this command in a pipeline to preview exactly what would change, as a mandatory gate before any production infrastructure change actually applies.",
    commonMistake:
      "Deploying ARM/Bicep changes directly without ever running a `--what-if` preview first, and getting surprised by an unexpected resource replacement — which for some resource types means delete-then-recreate, including data loss — that a preview would have caught.",
    interviewQuestion: "What does `az deployment group create --what-if` do, and why is it good practice to run it before every production infrastructure change?",
  },
];
