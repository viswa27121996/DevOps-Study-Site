import type { ArchitecturePattern } from "./schema";

export const architecturePatterns: ArchitecturePattern[] = [
  // ---------------------------------------------------------------------
  // 1. Basic VM Deployment
  // ---------------------------------------------------------------------
  {
    id: "basic-vm-deployment",
    slug: "basic-vm-deployment",
    title: "Basic VM Deployment",
    group: "infrastructure",
    summary:
      "One or two virtual machines running the application directly on the OS (no containers, no orchestrator), optionally sitting behind a basic load balancer for redundancy. This is the simplest possible production topology, and the baseline every other pattern in this studio is adding complexity on top of.",
    diagram: {
      type: "flow",
      direction: "vertical",
      caption: "Client request path for a two-VM basic deployment behind a load balancer",
      nodes: [
        {
          id: "client",
          label: "Client / Browser",
          description:
            "Sends an HTTPS request to the application's public DNS name. Has no idea how many VMs exist behind it or how the app is deployed.",
        },
        {
          id: "dns",
          label: "DNS (A record)",
          description:
            "Resolves the app's hostname to the load balancer's public IP (or, in the single-VM variant, directly to that VM's public IP). No health-aware routing happens here.",
        },
        {
          id: "lb",
          label: "Load Balancer (Azure Load Balancer / NGINX)",
          description:
            "Distributes incoming connections across the healthy VMs based on a basic health probe (e.g. TCP or HTTP check on a specific port). In the single-VM variant this tier doesn't exist at all — the VM's public IP is the endpoint.",
        },
        {
          id: "vm1",
          label: "VM 1 (App + Web Server)",
          description:
            "A virtual machine with the OS, a web server (Nginx/Apache/IIS), and the application runtime (Node/Java/.NET/Python) installed directly via package manager. The app process is managed by systemd (or an equivalent service manager), not by any orchestrator.",
        },
        {
          id: "vm2",
          label: "VM 2 (App + Web Server)",
          description:
            "An identical second instance, built from the same base image or configured by the same script/Ansible playbook as VM 1, so the load balancer can treat them interchangeably. If this VM doesn't exist, VM 1 is a hard single point of failure.",
        },
        {
          id: "disk",
          label: "Managed Disk / Local Storage",
          description:
            "Attached persistent disk for anything the app writes locally (uploads, logs). If the app writes state to local disk instead of externalizing it, that state is tied to that specific VM and isn't visible to the other VM.",
        },
        {
          id: "database",
          label: "Database (same VM, separate VM, or managed service)",
          description:
            "Often starts as a database engine installed on one of the app VMs (or a third dedicated VM) and later migrates to a managed database service as the team outgrows self-managed data infrastructure.",
        },
      ],
    },
    components:
      "One or two virtual machines (Azure VM / EC2 instance) with the application installed directly on the OS — a web server (Nginx, Apache, or IIS) plus the app runtime (Node.js, a JRE, .NET, Python) installed via apt/yum/a provisioning script, with the app process supervised by systemd (or an equivalent service manager) rather than any orchestrator. If there are two VMs, a basic Load Balancer (Azure Load Balancer Basic/Standard SKU, or a hand-rolled Nginx reverse proxy on a third VM) distributes traffic between them using a simple TCP/HTTP health probe. Persistent data typically lives on an attached managed disk, and the database is either installed on one of the app VMs, on a dedicated database VM, or (as the setup matures) a managed database service. There is no container runtime, no orchestrator, no cluster autoscaler — deployment is done by SSHing in and pulling/restarting the app, or by a simple script that does that over SSH to each VM in turn.",
    dataFlow:
      "Client resolves the app's DNS name to either the load balancer's public IP (two-VM setup) or the VM's own public IP (single-VM setup). The load balancer picks a healthy backend VM based on its health probe and forwards the TCP connection. The web server on that VM (Nginx/Apache/IIS) either serves static content directly or reverse-proxies the request to the application process running on the same VM, which reads/writes to local disk and/or queries the database, then the response flows back the same path in reverse.",
    networkFlow:
      "A Network Security Group (or security group) on each VM's NIC/subnet restricts inbound traffic to only the ports the app actually needs (443 from the internet, SSH/RDP ideally only from a bastion or via just-in-time access rather than 0.0.0.0/0). The load balancer, if present, sits in front with its own public IP, and the VMs themselves can be placed with only private IPs, reachable solely through the load balancer. Outbound internet access (for package updates, calling external APIs) goes either directly out through the VM's public IP or through a NAT gateway if the VMs are private-IP-only.",
    failurePoints: [
      "In the single-VM variant, that VM is a hard single point of failure — an OS crash, a bad deploy, a disk failure, or simply the underlying host having a hardware issue takes the entire application down with no automatic recovery.",
      "Even with two VMs behind a load balancer, if both were provisioned by hand rather than from the same golden image/script, configuration drift between them means the load balancer can silently be routing traffic to two VMs that don't actually behave identically.",
      "Deployments are typically done by SSHing into each VM and restarting the app process manually or via a simple script — there's no automatic rollback if the new version is broken, so a bad deploy can take down both VMs in sequence with no orchestrator to stop and reason about the rollout.",
      "If the app writes session state or uploaded files to local disk rather than an externalized store, that data doesn't exist on the other VM — a request that lands on VM 2 after being authenticated on VM 1 can fail unpredictably, and it looks like intermittent 'random' bugs rather than an architectural gap.",
      "OS-level patching commonly requires a reboot; without a documented patch-one-at-a-time rotation, patching both VMs at the same time (or patching the only VM in a single-VM setup) causes a full outage during the maintenance window.",
      "There's no autoscaling: a traffic spike beyond what the fixed VM size(s) can handle causes CPU/memory saturation and rising latency/timeouts, with no automatic mitigation until a human resizes or adds a VM.",
    ],
    scalingStrategy:
      "The first and easiest lever is vertical scaling — resizing the VM to a larger SKU — but this typically requires a reboot (and therefore brief downtime) and has a ceiling (the largest available VM size). Horizontal scaling means manually provisioning another identical VM (from the same image or configuration script) and adding it to the load balancer's backend pool — but without an orchestrator or autoscaling group, this is a manual, slow response to load, not an automatic one, and configuration management discipline (a shared image/Ansible playbook) is required to keep every VM identical as the fleet grows. This pattern's scaling ceiling is reached quickly compared to VM scale sets, containers, or Kubernetes, which is precisely why teams outgrow it once traffic becomes variable or the fleet grows past a handful of instances.",
    securityNotes:
      "Restrict inbound NSG/security-group rules to only the ports the app needs; disable direct SSH/RDP access from the public internet in favor of a bastion host or just-in-time VM access; run the application process as a non-root/non-administrator user; keep OS and package patching on a defined cadence rather than ad hoc; store secrets (database passwords, API keys) in a vault or at minimum a restricted-permission file, never hardcoded in the deployed application code; if there's no load balancer, the VM's public IP is a direct attack surface and needs the same scrutiny a load balancer's frontend would otherwise absorb.",
    monitoringNotes:
      "Without an orchestrator emitting rich object-level events, monitoring here means installing an agent on each VM (e.g. the Azure Monitor Agent) to collect CPU, memory, disk, and network metrics, plus shipping application and web-server logs somewhere centralized (Log Analytics, an ELK stack) since there's no built-in aggregation across VMs the way a cluster provides. Health probes at the load balancer are the only automated 'is this instance okay' signal that exists by default — anything deeper (is the app actually behaving correctly, not just accepting TCP connections) has to be built deliberately.",
    costConsiderations:
      "This is usually the cheapest way to get an application into production: you pay for VM compute, the attached disk, and bandwidth, with no orchestration or control-plane overhead. The tradeoff is utilization — VMs are typically sized for anticipated peak load and sit underutilized outside of it, since there's no automatic scale-down. Growing capacity means provisioning entirely new VMs by hand, which is slower and costs more in engineering time (toil) than an autoscaling group or Kubernetes node pool would, even though the raw infrastructure bill starts out lower.",
    recoveryStrategy:
      "Recovery is manual: re-image or redeploy the affected VM from a golden image/configuration script, restore application data from backup if local disk was lost, or fail traffic over to the surviving VM (in the two-VM case) while the broken one is rebuilt. Because there's no self-healing controller watching for failure, RTO is bounded by how quickly a human notices the outage (via alerting, or worse, a customer report) and manually intervenes — commonly 30 minutes to a few hours depending on on-call responsiveness and how well-documented the rebuild process is.",
    relatedConcepts: [
      { label: "Azure Fundamentals", href: "/azure/fundamentals" },
      { label: "Networking Fundamentals", href: "/networking/fundamentals" },
      { label: "Terraform Fundamentals", href: "/terraform/fundamentals" },
    ],
    interviewQuestions: [
      {
        id: "q-beginner",
        level: "beginner",
        question: "Why would a team deliberately choose a basic VM deployment instead of containers or Kubernetes?",
        answer:
          "For a small, low-traffic application, an internal tool, or an early-stage product, the operational simplicity of one or two VMs (no cluster to run, no container registry, no orchestrator to learn) can be the right tradeoff — the team can ship and iterate faster without paying the setup and ongoing operational cost of an orchestration platform they don't yet need. It becomes the wrong choice once traffic is variable enough to need autoscaling, once deployments need to be frequent and safe (rolling/canary), or once the fleet grows large enough that manual configuration management becomes unreliable.",
      },
      {
        id: "q-scenario",
        level: "scenario",
        question: "A single-VM deployment goes down at 3am with no on-call response for two hours. What architectural gaps does this expose, and what's the minimum change that would have prevented the outage from being total?",
        answer:
          "The core gap is a single point of failure with no automated recovery: nothing restarts a crashed process, and nothing reroutes traffic if the VM itself is unreachable. The minimum change is adding a second, identical VM behind a load balancer with a health probe — that alone turns 'the app is down' into 'the app degrades to reduced capacity' for the exact same class of failure. A further step (and the natural next architecture) is an autoscaling VM scale set or containerized deployment so unhealthy instances are automatically replaced rather than requiring a human to notice and rebuild them.",
      },
    ],
  },

  // ---------------------------------------------------------------------
  // 2. Three-Tier Architecture
  // ---------------------------------------------------------------------
  {
    id: "three-tier-architecture",
    slug: "three-tier-architecture",
    title: "3-Tier Architecture",
    group: "infrastructure",
    summary:
      "The application is split into three independently scaled and secured layers — presentation (web/frontend), application/logic (API/backend), and data (database) — with network rules enforcing that each tier can only talk to the tier directly next to it.",
    diagram: {
      type: "flow",
      direction: "vertical",
      caption: "Request path through the presentation, application, and data tiers, each in its own isolated subnet",
      nodes: [
        {
          id: "client",
          label: "Client / Browser",
          description: "Issues an HTTPS request to the public-facing hostname of the application.",
        },
        {
          id: "public-lb",
          label: "Public Load Balancer / Application Gateway",
          description:
            "The only internet-facing entry point. Terminates TLS, optionally applies WAF rules, and forwards traffic to the presentation tier.",
        },
        {
          id: "web-tier",
          label: "Presentation Tier (Web servers, public subnet)",
          description:
            "Serves the frontend (static assets or server-rendered pages) and calls the application tier for any dynamic data. This is the only tier with a route to the internet-facing load balancer.",
        },
        {
          id: "internal-lb",
          label: "Internal Load Balancer",
          description:
            "A private (non-internet-facing) load balancer that distributes calls from the presentation tier across the application tier's instances.",
        },
        {
          id: "app-tier",
          label: "Application / Logic Tier (API servers, private subnet)",
          description:
            "Runs the business logic and exposes an internal API. Its subnet's NSG only allows inbound traffic from the presentation tier's subnet — it has no route to or from the public internet at all.",
        },
        {
          id: "data-tier",
          label: "Data Tier (Database, most-restricted subnet)",
          description:
            "Holds the database (e.g. Azure SQL Database, PostgreSQL Flexible Server), reachable only via a private endpoint from the application tier's subnet. No other tier, and nothing on the internet, can reach it directly.",
        },
      ],
    },
    components:
      "A presentation tier of web servers (or a static frontend served from a CDN/storage) sitting in a public subnet behind an internet-facing Load Balancer or Application Gateway — this is the only tier that ever receives traffic directly from the internet. An application/logic tier of API servers in a private subnet, reachable only from the presentation tier (through an internal load balancer or direct service call), running the business logic. A data tier — a managed database (Azure SQL Database, PostgreSQL/MySQL Flexible Server, or a self-managed database cluster) — placed in the most restricted subnet or accessed via a private endpoint, reachable only from the application tier. Each tier typically scales as its own pool of instances (VM scale set, App Service plan, or container replicas) independent of the others.",
    dataFlow:
      "The client's request hits the public load balancer, which forwards it to a presentation-tier instance. The presentation tier renders the page shell and makes an internal call (over the internal load balancer) to the application tier for any dynamic data it needs. The application tier executes business logic and queries the data tier over a private connection, then returns a response to the presentation tier, which assembles the final page/response and sends it back through the public load balancer to the client.",
    networkFlow:
      "Three subnets, each with its own Network Security Group enforcing a deny-by-default posture: the presentation tier's subnet accepts inbound 443 from the internet (via the public load balancer) and nothing else; the application tier's subnet accepts inbound traffic only from the presentation tier's subnet/NSG (never from the internet directly); the data tier is reachable only via a private endpoint that itself accepts connections only from the application tier's subnet. This means even if an attacker somehow reaches the application tier, the data tier's network boundary is a second independent barrier, not just an application-level permission check.",
    failurePoints: [
      "If the application tier's NSG rule allows only the presentation tier's original subnet CIDR, and the presentation tier is later scaled into an additional subnet not covered by that rule, connectivity between tiers breaks silently — requests fail with generic timeouts that look like an application bug rather than a network rule gap.",
      "If the data tier's private endpoint DNS record isn't correctly resolved from the application tier's subnet (e.g. the private DNS zone isn't linked to the app tier's VNet), the app tier can't reach the database at all even though every NSG rule is configured correctly — this is one of the most common and hardest-to-diagnose 3-tier networking failures.",
      "A single database instance with no read replica or HA configuration is a bottleneck and single point of failure for the entire application, regardless of how well the web and app tiers scale.",
      "A misconfiguration that exposes the application tier's port directly on a public IP (even temporarily, e.g. during debugging) defeats the entire purpose of the tiering — the isolation this pattern provides is only as good as the NSG rules that are actually enforced, not the diagram intent.",
      "Connection pool exhaustion at the data tier as the application tier scales out — each new app tier instance opens its own pool of database connections, and without a pooler (e.g. PgBouncer) or a connection limit tuned to the database's actual max_connections, scaling the app tier can itself cause the database to reject connections.",
    ],
    scalingStrategy:
      "Each tier scales independently and for different reasons. The presentation and application tiers are stateless and scale horizontally behind their respective load balancers (autoscaling based on CPU/request rate). The data tier scales differently — vertically (a bigger database compute/storage tier) for write-heavy workloads, or via read replicas for read-heavy workloads — and as the application tier scales out, a connection pooler in front of the database becomes necessary so that N app tier instances times M connections-per-instance doesn't exceed the database's connection limit.",
    securityNotes:
      "NSGs enforce strict tier-to-tier isolation (deny-by-default, explicit allow rules only for the adjacent tier); the application tier is never directly internet-routable, closing off an entire class of attacks that don't even need an application vulnerability, just network reachability; the data tier has no public network access and is reached exclusively via a private endpoint; secrets like database connection strings are stored in a key vault (Azure Key Vault) and injected at runtime, not hardcoded in application configuration files; the public-facing Application Gateway/Load Balancer is the natural place to attach a WAF, since it's the only true internet-facing surface.",
    monitoringNotes:
      "Each tier needs its own dashboard tuned to what actually matters there: presentation tier — request rate, latency, and error rate at the public load balancer; application tier — API latency, error rate, and downstream (data tier) call duration; data tier — query duration, connection pool saturation, and replication lag if replicas are in use. Distributed tracing that correlates a single request across all three tiers (via a trace/correlation ID propagated from the presentation tier through to the data tier's query logs) is what actually lets you find which tier introduced a slowdown, rather than guessing from three separate dashboards.",
    costConsiderations:
      "Three separate compute pools (or App Service plans) need to be sized and paid for independently, plus the internal load balancer and private endpoint/NAT infrastructure needed to enforce tier isolation. The data tier is typically the single most expensive per-unit resource (managed database compute, storage, and backup retention), so right-sizing it — and adding read replicas only when actually justified by read load — matters more for cost than over-provisioning the web or app tiers. Spreading tiers across Availability Zones for resilience adds modest cross-zone bandwidth costs on top of the base compute.",
    recoveryStrategy:
      "Each tier recovers largely independently: an unhealthy presentation or application tier instance is detected by its load balancer's health probe and either automatically replaced (if running on a VM scale set/managed instance group or container platform) or manually redeployed; the data tier recovers via point-in-time restore or failover to a configured read replica/HA secondary. A complete 3-tier recovery drill should specifically verify that, after a data tier failover, the application tier can still resolve and reach the new primary through the same private endpoint DNS name — DNS/connection-string assumptions are a common gap that only surfaces during a real failover.",
    relatedConcepts: [
      { label: "Networking Fundamentals", href: "/networking/fundamentals" },
      { label: "Azure Fundamentals", href: "/azure/fundamentals" },
      { label: "SRE Fundamentals", href: "/sre/fundamentals" },
    ],
    interviewQuestions: [
      {
        id: "q-intermediate",
        level: "intermediate",
        question: "Why put the application tier in a private subnet with no direct internet route, instead of just relying on application-level authentication to protect it?",
        answer:
          "Defense in depth: application-level authentication can be bypassed by a vulnerability in the application itself (an auth bug, an injection flaw), but a network-level boundary that makes the application tier simply unreachable from the internet removes an entire attack surface regardless of what bugs exist in the application code. It also limits blast radius — even a fully compromised presentation-tier instance still can't reach the application tier over any port/protocol the NSG doesn't explicitly allow.",
      },
      {
        id: "q-senior",
        level: "senior",
        question: "The application tier has been scaled from 4 to 20 instances to handle a traffic spike, but the database is now rejecting new connections. Walk through how you'd diagnose and fix this in a 3-tier architecture.",
        answer:
          "First confirm the symptom is connection exhaustion, not query slowness, by checking the database's active/max connection count against its configured max_connections. Since each of the 20 app tier instances likely opens its own fixed-size connection pool, the total open connections now scale linearly with instance count — 20 instances times, say, 50 connections each can easily exceed a database that was sized when there were only 4 instances. The fix is either lowering the per-instance pool size proportionally to the new replica count, or — the more durable fix — introducing a connection pooler (like PgBouncer) between the app tier and the database so the app tier's connection count no longer scales 1:1 with instance count. This is the same class of problem covered in the microservices pattern: scaling one tier can silently overwhelm a downstream tier that wasn't scaled to match.",
      },
    ],
  },

  // ---------------------------------------------------------------------
  // 3. Microservices Architecture
  // ---------------------------------------------------------------------
  {
    id: "microservices-architecture",
    slug: "microservices-architecture",
    title: "Microservices Architecture",
    group: "infrastructure",
    summary:
      "The application is decomposed into independently deployable services, each owning its own datastore, communicating synchronously (HTTP/gRPC) for request/response needs and asynchronously (via a message broker) for event-driven workflows — behind a single API gateway. Independent scaling and deployment come at the cost of distributed-systems complexity that a monolith never has to deal with.",
    diagram: {
      type: "flow",
      direction: "vertical",
      caption: "A synchronous request (checkout) and the asynchronous event it triggers downstream",
      nodes: [
        {
          id: "client",
          label: "Client",
          description: "A web or mobile client making an API call, e.g. to place an order.",
        },
        {
          id: "gateway",
          label: "API Gateway (Azure API Management / Kong)",
          description:
            "The single ingress point for external traffic — handles authentication, rate limiting, and routing to the correct backend service, so clients never call individual services directly.",
        },
        {
          id: "orders-svc",
          label: "Orders Service",
          description:
            "Owns the order-placement workflow. Validates the request, writes the new order to its own database, and publishes an OrderCreated event — it does not call the Payments service synchronously to 'complete' the order.",
        },
        {
          id: "orders-db",
          label: "Orders Database",
          description:
            "A datastore owned exclusively by the Orders service — no other service is allowed to query it directly. This is what makes each service independently deployable: its schema can change without coordinating with any other team.",
        },
        {
          id: "broker",
          label: "Message Broker (Kafka / Azure Service Bus)",
          description:
            "Durably stores the OrderCreated event and delivers it to every interested consumer. Decouples the Orders service from needing to know who reacts to a new order, or whether they're currently available.",
        },
        {
          id: "payments-svc",
          label: "Payments Service",
          description:
            "Consumes the OrderCreated event, charges the customer via a payment provider, writes the result to its own database, and publishes a PaymentSucceeded or PaymentFailed event in turn.",
        },
        {
          id: "payments-db",
          label: "Payments Database",
          description: "Owned exclusively by the Payments service, isolated from every other service's datastore.",
        },
        {
          id: "inventory-svc",
          label: "Inventory Service",
          description:
            "Also consumes the OrderCreated event (independently of Payments) to reserve stock, demonstrating fan-out: one event, multiple independent reactions, none of which block each other.",
        },
      ],
    },
    components:
      "An API gateway (Azure API Management, Kong, or an equivalent) as the single ingress point, handling authentication, rate limiting, and request routing so clients never call internal services directly. A set of independently deployable services, each with its own codebase, CI/CD pipeline, and container image, communicating synchronously via REST or gRPC for request/response needs and asynchronously via a message broker (Kafka, Azure Service Bus, RabbitMQ) for event-driven workflows. Each service owns its own datastore — polyglot persistence is normal (one service on Postgres, another on Cosmos DB, another on Redis) — and no service is allowed to query another service's database directly. Service-to-service discovery happens via Kubernetes Service DNS or a service mesh (Istio/Linkerd) rather than hardcoded addresses, and the mesh (if present) also provides mutual TLS and traffic policy between services. Distributed tracing (OpenTelemetry feeding into Jaeger, Application Insights, or an equivalent) is what lets a single logical request be followed as it fans out across many services.",
    dataFlow:
      "Synchronous path: a client's request enters through the API gateway, which routes it to the owning service; that service may itself call one or more other services synchronously (over REST/gRPC) if it needs data it doesn't own, and each hop adds its own latency and failure possibility. Asynchronous path: a service that completes a unit of work publishes an event to the message broker describing what happened (e.g. OrderCreated); any number of other services independently consume that event and react (charge a card, reserve inventory, send a notification) without the publisher ever knowing who's listening or whether they succeeded — this is what actually decouples services from each other's availability.",
    networkFlow:
      "North-south traffic (from outside the cluster/VNet) is only ever allowed through the API gateway. East-west traffic (service-to-service, within the cluster) ideally flows through a service mesh's sidecar proxies, which enforce mutual TLS between services and can apply fine-grained traffic policy (retries, timeouts, circuit breaking) independent of the application code. Network policies (Kubernetes NetworkPolicy, or equivalent) restrict which services are even allowed to initiate connections to which others, so a compromised or buggy service can't reach arbitrary internal endpoints.",
    failurePoints: [
      "If the Orders service calls the Payments service synchronously and Payments becomes slow, without a configured timeout and circuit breaker, Orders' own request-handling threads/connections pile up waiting on Payments — this turns one slow downstream service into a cascading failure of the service that called it, then potentially the services that called that one.",
      "If the message broker's topic for order events has a replication factor of 1 and its single partition leader fails, any in-flight events between the Orders and Inventory services are lost outright, not merely delayed — replication factor and acknowledgment settings on the broker are a direct reliability decision, not an implementation detail.",
      "Changing an event's schema (adding a required field, renaming a field) without versioning breaks every consumer of that event simultaneously the moment the new schema is published, since consumers were written against the old shape — this is why schema registries and backward-compatible event evolution rules exist.",
      "Without a saga pattern or compensating transactions, a multi-service operation that's marked 'successful' in one service's database before a dependent step in another service actually confirms (e.g. Orders marks an order as paid optimistically, before Payments' event actually confirms the charge) leaves the system in a genuinely inconsistent state if the later step fails.",
      "A single misbehaving service (memory leak, retry storm against a downstream dependency) can exhaust a shared resource — a database connection pool, a broker's consumer group capacity — that other, otherwise-healthy services also depend on, meaning failure isolation between services is never automatic; it has to be deliberately engineered (bulkheads, per-service resource quotas).",
    ],
    scalingStrategy:
      "Each service is scaled independently based on its own load profile — the Orders service might need 20 replicas during a sale while Inventory needs only 3, and an HPA per service reacts to each service's own metrics rather than one global replica count. On the messaging side, broker topic partitions are scaled to match the desired consumer parallelism, since a consumer group can't have more actively-consuming instances than there are partitions.",
    securityNotes:
      "Mutual TLS between services (typically provided by a service mesh) so service-to-service traffic is encrypted and authenticated without every service team implementing it themselves; each service runs under its own least-privilege identity/service account so a compromised service can't act as any other service; the API gateway is the sole authenticated ingress point, with per-route rate limiting and authorization; NetworkPolicies restrict which services may even open a connection to which others, so lateral movement after a single service is compromised is constrained by the network layer, not just application logic.",
    monitoringNotes:
      "Distributed tracing is not optional here the way it might be for a monolith — a single user-facing request commonly spans five or more services, and without a trace correlating all of them, diagnosing 'why was this request slow' means manually cross-referencing timestamps across five separate log streams. Each service needs its own SLOs and dashboards (its own error rate/latency, not a blended cluster-wide average that hides which specific service is degraded), and a correlation ID must be propagated through both synchronous calls and asynchronous event headers so a trace doesn't dead-end the moment a request crosses from an HTTP call into a published event. Consumer lag on the message broker is a first-class metric — a consumer silently falling behind its topic's production rate is an outage in slow motion.",
    costConsiderations:
      "Microservices generally cost more in raw compute than an equivalent monolith, since every service pays its own baseline memory/runtime footprint even at idle, and there's redundant overhead multiplied across many small processes instead of one larger one. Operational cost also rises — more CI/CD pipelines, more dashboards, more services to be on-call for — plus the message broker itself is a managed piece of infrastructure with its own bill. The case for microservices is that at real scale, matching each service's actual resource needs independently (instead of over-provisioning one monolith sized for its single heaviest component) and enabling independent team velocity can make the total cost lower than the alternative — but this only pays off past a certain scale and organizational size, not by default.",
    recoveryStrategy:
      "Failure is isolated per service via circuit breakers and bulkheads, so one service's outage degrades only the functionality that depended on it rather than cascading system-wide. A consumer that was down can recover by replaying the message broker's retained event log from where it left off (its last committed offset), rather than having permanently lost the events it missed. Multi-service operations that partially failed are unwound via sagas — a defined sequence of compensating actions (e.g. release the inventory reservation, refund the charge) rather than a single all-or-nothing distributed transaction, since true distributed transactions across independently-owned databases aren't practical at this scale.",
    relatedConcepts: [
      { label: "Kubernetes Fundamentals", href: "/kubernetes/fundamentals" },
      { label: "Monitoring Fundamentals", href: "/monitoring/fundamentals" },
      { label: "CI/CD Fundamentals", href: "/cicd/fundamentals" },
    ],
    interviewQuestions: [
      {
        id: "q-intermediate",
        level: "intermediate",
        question: "What's the real tradeoff microservices are making, compared to a monolith?",
        answer:
          "Microservices trade the simplicity of a single deployable, single database, and in-process function calls for independent deployability and independent scaling per service. The cost is that what used to be a function call (which either returns or throws, in-process, near-instantly) becomes a network call that can time out, partially fail, or arrive out of order — so you need timeouts, retries, circuit breakers, and distributed tracing that a monolith simply doesn't need. Data consistency across services also becomes genuinely hard, since each service owns its own database and there's no single transaction spanning all of them.",
      },
      {
        id: "q-scenario",
        level: "scenario",
        question: "The Payments service starts responding slowly, and shortly afterward, the Orders service — which calls Payments synchronously — also becomes unresponsive and starts timing out for unrelated requests. What's happening, and how would you prevent it?",
        answer:
          "This is a cascading failure caused by a missing circuit breaker and timeout between Orders and Payments: Orders' request-handling threads/connections are blocking on a slow Payments call, and as enough of them pile up, Orders exhausts its own connection pool or thread pool and can no longer serve any request, including ones that don't touch Payments at all. The fix is adding an aggressive timeout on the Orders-to-Payments call plus a circuit breaker that stops sending requests to Payments once its failure/latency rate crosses a threshold, failing fast (and ideally with a documented fallback) instead of blocking Orders' own capacity. This is also a strong argument for making the order-to-payment link asynchronous via the message broker instead of a synchronous call in the first place.",
      },
    ],
  },

  // ---------------------------------------------------------------------
  // 4. AKS Production Architecture
  // ---------------------------------------------------------------------
  {
    id: "aks-production-architecture",
    slug: "aks-production-architecture",
    title: "AKS Production Architecture",
    group: "infrastructure",
    summary:
      "A realistic production Azure Kubernetes Service setup: Azure Front Door and Application Gateway in front of an AKS ingress controller, workloads split across system and user node pools, secrets pulled from Key Vault via the CSI driver, and the cluster autoscaler and Azure Monitor Container Insights keeping capacity and observability in sync with real load.",
    diagram: {
      type: "flow",
      direction: "vertical",
      caption: "Request path from the internet into an AKS cluster, plus the supporting platform components",
      nodes: [
        {
          id: "afd",
          label: "Azure Front Door",
          description:
            "Global entry point — anycast edge network, WAF, and TLS termination close to the user, routing to the regional Application Gateway. Provides global failover if you run AKS in more than one region.",
        },
        {
          id: "agw",
          label: "Application Gateway",
          description:
            "Regional Layer 7 load balancer, often paired with the Application Gateway Ingress Controller (AGIC) so Kubernetes Ingress objects directly configure the Application Gateway's routing rules.",
        },
        {
          id: "ingress",
          label: "AKS Ingress Controller (AGIC / NGINX)",
          description:
            "Watches Ingress resources inside the cluster and programs the actual routing (host/path rules, TLS) to the correct backend Kubernetes Service.",
        },
        {
          id: "service",
          label: "Kubernetes Service (ClusterIP)",
          description:
            "A stable virtual IP in front of the application's pods, updated automatically as pods are created, rescheduled, or fail readiness checks.",
        },
        {
          id: "pods",
          label: "Application Pods (user node pool)",
          description:
            "The actual running application containers, scheduled onto a dedicated user node pool so application workload churn never competes with the cluster's own critical system components for capacity.",
        },
        {
          id: "keyvault",
          label: "Azure Key Vault (via CSI Secrets Store driver)",
          description:
            "Secrets (connection strings, certificates, API keys) are mounted into pods directly from Key Vault at pod startup, using a workload identity — never stored as plain Kubernetes Secrets.",
        },
        {
          id: "system-pool",
          label: "System Node Pool (CoreDNS, metrics-server, konnectivity)",
          description:
            "A separate, tainted node pool reserved for the cluster's own critical add-ons, isolated from user workloads so a runaway application pod can never starve CoreDNS or the metrics pipeline of capacity.",
        },
        {
          id: "monitor",
          label: "Azure Monitor / Container Insights + Cluster Autoscaler",
          description:
            "Container Insights collects logs and metrics into Log Analytics for dashboards and alerts; the cluster autoscaler watches for unschedulable pods and adds nodes to the user node pool (or removes idle ones) automatically.",
        },
      ],
    },
    components:
      "Azure Front Door as the global entry point (anycast edge, WAF, TLS termination, and multi-region failover if applicable), handing off to a regional Application Gateway, commonly paired with the Application Gateway Ingress Controller (AGIC) so native Kubernetes Ingress resources directly drive the Application Gateway's routing — or alternatively an in-cluster NGINX ingress controller if AGIC isn't used. Inside the cluster: a system node pool (isolated via taints/tolerations) running only critical platform components (CoreDNS, metrics-server, the konnectivity agent) and a separate user node pool (or several, for different workload profiles) running application pods, so application workload churn can never starve the system pool of scheduling capacity. Azure CNI (rather than kubenet) for pod networking, giving pods real routable IPs within the VNet and enabling NSGs to apply at the pod level. The Azure Key Vault Provider for Secrets Store CSI Driver mounts secrets directly from Key Vault into pods using Azure Workload Identity, so application secrets never need to be duplicated into native Kubernetes Secret objects. The cluster autoscaler watches for Pending pods that can't be scheduled due to insufficient node capacity and adds nodes to the relevant node pool automatically (and removes them when idle), while the Horizontal Pod Autoscaler adjusts each Deployment's replica count based on observed load. Azure Monitor Container Insights collects cluster, node, and pod metrics/logs into Log Analytics for dashboards and alerting.",
    dataFlow:
      "A client request hits Azure Front Door, which applies WAF rules and TLS termination, then forwards to the regional Application Gateway. The Application Gateway (configured by AGIC from the cluster's Ingress resources) routes based on host/path to the correct backend pool, which points at the AKS ingress controller's Service. Inside the cluster, the Service load-balances across currently-Ready pods in the user node pool; a pod that needs a secret at startup requests it via the Key Vault CSI driver, which authenticates using the pod's workload identity and mounts the secret as a file/environment variable, entirely outside of native Kubernetes Secret storage.",
    networkFlow:
      "Azure CNI assigns each pod a real IP from the VNet's address space (not an overlay network), which means NSGs, Azure Firewall, and private endpoints can all apply policy at the pod level, not just the node level. The AKS API server can be deployed as a private cluster, reachable only from within the VNet (or peered networks) rather than over the public internet, closing off a major attack surface. Egress from pods to external services (container registries, external APIs) typically routes through a NAT Gateway or Azure Firewall for controlled, auditable outbound traffic rather than each node having its own public IP.",
    failurePoints: [
      "If the system node pool is undersized (too few nodes, or nodes too small) relative to the platform components it hosts, a node under memory/CPU pressure can trigger eviction of critical system pods like CoreDNS, degrading DNS resolution cluster-wide — this failure mode is invisible until the system pool is actually stressed, which is often during exactly the traffic spike you can least afford it.",
      "If the cluster autoscaler's configured maximum node count for the user node pool is set too low, a genuine traffic spike causes new pods to stay stuck Pending indefinitely once that ceiling is hit, even though the autoscaler is working correctly — it simply isn't permitted to add more capacity.",
      "If the managed identity/workload identity used by the Key Vault CSI driver loses its Key Vault access policy/RBAC role (e.g. during an unrelated permissions cleanup), every pod that mounts a secret at startup fails to start and CrashLoopBackOffs, which looks like an application bug but is actually an IAM regression.",
      "Running a single replica of the ingress controller (AGIC or NGINX) makes it a single point of failure for all cluster ingress traffic — a crash or a bad node taking down that one pod takes the entire cluster's external traffic down with it, regardless of how healthy the application pods behind it are.",
      "A private AKS API server that isn't reachable from a CI/CD pipeline's network (no VPN/private link/self-hosted agent in the VNet) blocks deployments entirely — this is a common gap between 'we made the cluster private for security' and 'our pipeline can no longer talk to it.'",
    ],
    scalingStrategy:
      "The cluster autoscaler adds/removes nodes to the user node pool based on Pending pods, while the HPA scales each Deployment's replica count based on CPU, memory, or custom metrics — the two work together (HPA decides how many pods are needed, cluster autoscaler ensures there's node capacity to schedule them). Separate node pools allow different scaling and sizing strategies per workload type — e.g. a spot-instance node pool for interruption-tolerant batch workloads at a fraction of the cost, alongside a regular node pool for latency-sensitive customer-facing services. The system node pool is typically fixed or scales conservatively, since it hosts a known, relatively stable set of platform components rather than variable application load.",
    securityNotes:
      "Azure AD/Entra ID integration provides Kubernetes RBAC tied to real organizational identities rather than static kubeconfig certificates; Azure Workload Identity federates a pod's Kubernetes service account to an Azure AD identity so pods can authenticate to Key Vault (and other Azure services) without any long-lived credential stored in the cluster; Azure Policy for AKS (backed by OPA/Gatekeeper) enforces cluster-wide guardrails (no privileged containers, required resource limits, approved registries only) at admission time; Azure CNI network policies (or Calico) enforce pod-to-pod NetworkPolicy at the actual network layer, not just intent; a private API server endpoint removes the control plane from public internet exposure entirely.",
    monitoringNotes:
      "Container Insights (part of Azure Monitor) collects node, pod, and container-level metrics and logs into Log Analytics, giving dashboards and alerting out of the box; for more detailed application-level metrics, Azure Monitor managed Prometheus plus Grafana is the standard pairing, scraping custom application metrics alongside cluster metrics. Diagnostic settings on the AKS resource itself send control-plane logs (API server audit logs, autoscaler decisions) to Log Analytics — essential for diagnosing 'why did the autoscaler not add a node' or 'who deleted this deployment' after the fact. Alert on node pressure conditions, pod restart rates, and HPA hitting its max replica ceiling — each of these is a leading indicator of an incident before it becomes a customer-visible outage.",
    costConsiderations:
      "System node pool nodes are typically small and few (e.g. 3 x Standard_D2s_v3 spread across zones) since they only host platform add-ons, while the user node pool is sized and autoscaled to match real application demand — right-sizing this split avoids paying for oversized system-pool capacity that's mostly idle. Spot node pools for workloads that can tolerate eviction (batch jobs, non-critical background processing) can cut compute cost significantly versus regular pay-as-you-go nodes. Azure Front Door and Application Gateway are both billed independently of AKS itself, and Log Analytics ingestion cost scales directly with log/metric volume — tuning retention periods and sampling rates on verbose logs (e.g. access logs) is often the single biggest lever for controlling the observability portion of the bill.",
    recoveryStrategy:
      "Node pools spread across multiple Availability Zones mean a single zone failure doesn't take the cluster down — the scheduler and cluster autoscaler simply favor the remaining healthy zones. Velero (or an equivalent) backs up cluster object state and persistent volume snapshots so a cluster (or specific namespaces) can be restored after accidental deletion or corruption. Because the entire cluster's desired state — Deployments, Services, Ingress rules, even the node pool configuration via Terraform — is defined declaratively and typically managed via GitOps (Flux/Argo CD), the strongest recovery story is that the cluster can be rebuilt from scratch onto a fresh AKS cluster from the same Git source of truth, rather than depending on any single cluster's continued existence.",
    relatedConcepts: [
      { label: "Kubernetes Fundamentals", href: "/kubernetes/fundamentals" },
      { label: "Azure Fundamentals", href: "/azure/fundamentals" },
      { label: "Helm Fundamentals", href: "/helm/fundamentals" },
      { label: "GitOps Fundamentals", href: "/gitops/fundamentals" },
    ],
    interviewQuestions: [
      {
        id: "q-intermediate",
        level: "intermediate",
        question: "Why does a production AKS cluster typically separate system and user node pools instead of running everything on one pool?",
        answer:
          "The system node pool hosts critical platform components (CoreDNS, metrics-server, the konnectivity agent) that the entire cluster depends on for basic function. If application workloads shared that pool and one pod had a memory leak or a traffic-driven scale-out consumed all available capacity, it could evict or starve those system components, degrading or breaking the whole cluster — not just the misbehaving application. Isolating system components onto their own tainted node pool (with tolerations only for the platform's own pods) guarantees they always have the resources they need regardless of what application workloads are doing.",
      },
      {
        id: "q-senior",
        level: "senior",
        question: "Your team wants to make the AKS API server private for security reasons. What has to change elsewhere in the platform for this not to break deployments and operations?",
        answer:
          "A private API server is only reachable from within the VNet (or peered/connected networks), so anything that currently reaches it over the public internet needs a new path: CI/CD pipeline agents need to run inside the VNet (self-hosted agents) or connect via a VPN/ExpressRoute/Private Link, developers' kubectl access needs a jump box or VPN into the network, and any external monitoring or GitOps controller pulling from the cluster needs the same private connectivity. This is a real operational tradeoff — the security benefit of removing the control plane from public exposure has to be weighed against the added complexity of ensuring every legitimate caller still has a private path in.",
      },
    ],
  },

  // ---------------------------------------------------------------------
  // 5. Highly Available Azure Architecture
  // ---------------------------------------------------------------------
  {
    id: "highly-available-azure-architecture",
    slug: "highly-available-azure-architecture",
    title: "Highly Available Azure Architecture",
    group: "infrastructure",
    summary:
      "A single-region design built to survive the loss of an entire Availability Zone: compute spread across three zones, a zone-redundant Application Gateway and load balancer, zone-redundant storage, and a database configured for zone-redundant high availability. This protects against an AZ failure — it explicitly does not protect against a full region outage.",
    diagram: {
      type: "flow",
      direction: "vertical",
      caption: "A single region's traffic path spread across three Availability Zones",
      nodes: [
        {
          id: "dns",
          label: "Azure DNS",
          description: "Resolves the application's hostname to the Application Gateway's public IP.",
        },
        {
          id: "agw",
          label: "Application Gateway v2 (zone-redundant)",
          description:
            "Deployed with zone redundancy, meaning its own instances are automatically spread across the region's Availability Zones — if one zone fails, the Gateway keeps serving traffic from its instances in the remaining zones with no manual intervention.",
        },
        {
          id: "compute-az1",
          label: "Compute — Availability Zone 1",
          description:
            "A subset of the application's VMSS instances or AKS node pool nodes, physically isolated (separate power, cooling, and networking) from the other two zones.",
        },
        {
          id: "compute-az2",
          label: "Compute — Availability Zone 2",
          description: "Another subset of instances, in a second independent zone, sharing no physical infrastructure with Zone 1 or Zone 3.",
        },
        {
          id: "compute-az3",
          label: "Compute — Availability Zone 3",
          description: "The third subset of instances, completing the spread so the loss of any single zone still leaves two-thirds of compute capacity healthy.",
        },
        {
          id: "sql",
          label: "Azure SQL Database (zone-redundant configuration)",
          description:
            "Configured with zone-redundant high availability (Premium/Business Critical tier): synchronous replicas are maintained in separate zones, and the service automatically fails over to a healthy-zone replica if the primary's zone becomes unavailable.",
        },
        {
          id: "zrs",
          label: "Zone-Redundant Storage (ZRS)",
          description:
            "Blob/file storage synchronously replicated across three zones, so a single zone's storage infrastructure failing doesn't lose or block access to data.",
        },
      ],
    },
    components:
      "A zone-redundant Application Gateway v2 (or Standard-tier Load Balancer configured for zone redundancy) as the entry point — in supported regions, this deployment mode automatically spans the gateway's own instances across all three Availability Zones. A compute layer (VM Scale Set or AKS node pool) explicitly configured with zones: [\"1\", \"2\", \"3\"], so instances are spread evenly across the physically independent zones rather than landing arbitrarily in just one or two. Azure SQL Database (or an equivalent managed database) configured for zone-redundant high availability — available on the Premium or Business Critical service tiers — which maintains synchronous replicas in separate zones and can fail over automatically. Zone-Redundant Storage (ZRS) for blob/file storage, replicating data synchronously across the three zones rather than within a single one. Azure Monitor watching per-zone health signals (backend pool health at the Application Gateway, replica health for SQL) so a zone-level degradation is visible operationally, not just handled silently by the platform.",
    dataFlow:
      "A client request resolves via DNS to the Application Gateway's public IP; the Application Gateway (itself zone-redundant) forwards the request to a healthy compute instance in whichever zone its health probes currently consider available. That instance queries Azure SQL Database, which is actively serving from whichever zone currently holds the primary replica, with synchronous replicas standing by in the other two zones. If a zone fails, the Application Gateway's health probes stop routing to that zone's compute instances within their probe interval, and Azure SQL Database automatically promotes a synchronous replica in a healthy zone to primary — both without any DNS change or human action.",
    networkFlow:
      "Traffic between zones within the same region stays entirely on Microsoft's private backbone network, never traversing the public internet, so cross-zone replication and failover don't introduce additional public network exposure. The Application Gateway's zone-redundant deployment means its frontend IP remains reachable even if the zone hosting some of its instances is down — there's no DNS or IP change required for zone-level failover, unlike a full regional failover.",
    failurePoints: [
      "This architecture protects specifically against a single Availability Zone failure (a power, cooling, or network issue affecting one physically isolated datacenter grouping) — it does NOT protect against a full region-wide outage where all three zones, or the region's shared control-plane services, are affected simultaneously; that requires the multi-region pattern.",
      "If the compute layer's autoscale rules don't rebalance evenly across the remaining healthy zones after one zone fails, the surviving zones can become disproportionately loaded — 'zone redundant' only helps if the remaining capacity is actually enough to absorb the failed zone's share of traffic.",
      "A zone-redundant Application Gateway or Load Balancer still depends on its health probe interval and threshold — during the window between a zone actually failing and the probe marking that zone's backends unhealthy, a portion of requests can still be routed there and fail.",
      "If Azure SQL Database's zone-redundant configuration wasn't actually enabled (it's a specific tier/configuration choice, not automatic), the database itself remains a single-zone dependency even though the compute and networking layers are zone-redundant — a partial HA setup that looks complete on a diagram but isn't.",
      "Non-zone-redundant dependencies elsewhere in the stack (a single-zone VM running a legacy component, a Key Vault or storage account left on LRS instead of ZRS) silently reintroduce a zone-level single point of failure into an otherwise zone-redundant design.",
    ],
    scalingStrategy:
      "Scaling happens within the region, balanced across the three zones — VMSS/AKS autoscale rules should be configured to add and remove instances evenly across zones rather than favoring one, and the Application Gateway v2's own autoscaling handles its frontend capacity independently of the backend compute. Azure SQL Database's zone-redundant tier can still scale its compute size (vCores) and storage independently of its zone-redundancy setting — zone redundancy is an availability property layered on top of, not a substitute for, normal database scaling.",
    securityNotes:
      "Zone redundancy is purely an availability feature and introduces no new security surface of its own — the same NSG, private endpoint, and Key Vault practices from a single-zone design still apply unchanged. Cross-zone traffic within a region travels over Microsoft's private backbone rather than the public internet, so there's no additional encryption-in-transit burden beyond the TLS you'd already be terminating at the Application Gateway.",
    monitoringNotes:
      "Monitor per-zone backend health explicitly — Application Gateway metrics expose backend pool health broken out in a way that can reveal 'zone 2's backends are all failing probes' well before overall error rate visibly rises, since the other two zones may be absorbing the load. Track Azure SQL Database failover events specifically (via Azure SQL Insights or the relevant diagnostic logs) — a zone-redundant configuration failover is often invisible to end users, which is exactly why it needs its own alert; nobody should discover a production database failover happened by noticing the postmortem was never written.",
    costConsiderations:
      "Zone-redundant SKUs cost measurably more than their non-redundant equivalents: Azure SQL Database's Business Critical zone-redundant tier costs more than the same tier without zone redundancy, Application Gateway v2 zone-redundant deployment has no extra fee itself but requires the v2 SKU, and Zone-Redundant Storage runs roughly 1.25x the price of Locally Redundant Storage for the same capacity. That premium buys automatic recovery from an entire Availability Zone failure without any manual failover step — a materially different (and usually far more common) failure mode than a full regional outage, which is why this tier of investment is often justified even for workloads that don't need full multi-region DR.",
    recoveryStrategy:
      "Recovery from an Availability Zone failure is automatic and fast, typically completing within the health probe interval (commonly under a minute) for compute, and near-instant for Azure SQL Database's zone-redundant configuration since its standby replicas are already synchronously up to date (near-zero RPO because replication within a region is synchronous, not asynchronous). No human action or runbook execution is required for an AZ-scoped event. This pattern explicitly does not by itself provide a recovery strategy for anything larger in scope than a single zone — a full region-wide event requires the separate multi-region or active-passive DR patterns, and teams should be precise in their documentation about exactly which failure scope this architecture actually covers.",
    relatedConcepts: [
      { label: "Azure Fundamentals", href: "/azure/fundamentals" },
      { label: "Networking Fundamentals", href: "/networking/fundamentals" },
      { label: "SRE Fundamentals", href: "/sre/fundamentals" },
    ],
    interviewQuestions: [
      {
        id: "q-beginner",
        level: "beginner",
        question: "What specific failure does a zone-redundant Azure architecture protect against, and what does it explicitly not protect against?",
        answer:
          "It protects against the loss of a single Availability Zone — a physically isolated grouping of datacenters within a region with independent power, cooling, and networking — by keeping compute, the load balancer/Application Gateway, storage, and the database all spread or replicated across at least three zones, so losing one still leaves the application running from the other two. It does not protect against a full region-wide outage, where all zones in that region (or a shared regional control-plane service) are affected simultaneously — that requires a genuinely separate region, which is the multi-region pattern.",
      },
      {
        id: "q-architecture",
        level: "architecture",
        question: "A team says their application is 'highly available' because it runs on a VM Scale Set with instances in every Availability Zone, but their database is a single-instance, non-zone-redundant Azure SQL Database. Is this actually highly available?",
        answer:
          "No — the compute layer being zone-redundant doesn't make the whole system zone-redundant if the database, which every compute instance ultimately depends on, is still a single-zone resource. If that database's zone fails, every compute instance across all three zones loses its data tier and the application goes down regardless of how well-distributed the compute is. High availability has to be evaluated end-to-end across every tier the request path touches — the weakest (least redundant) link determines the system's actual availability, not the strongest.",
      },
    ],
  },

  // ---------------------------------------------------------------------
  // 6. Multi-Region Architecture
  // ---------------------------------------------------------------------
  {
    id: "multi-region-architecture",
    slug: "multi-region-architecture",
    title: "Multi-Region Architecture",
    group: "infrastructure",
    summary:
      "Two or more complete regional deployments with Azure Front Door (or Traffic Manager) routing traffic between them. The hard part isn't standing up a second region's compute — it's the data replication and consistency strategy that decides what happens to writes made in one region relative to the other.",
    diagram: {
      type: "flow",
      direction: "vertical",
      caption: "Global routing across two full regional stacks with a cross-region data replication link",
      nodes: [
        {
          id: "client",
          label: "Client",
          description: "Makes a request to the application's global hostname, unaware of which region will actually serve it.",
        },
        {
          id: "front-door",
          label: "Azure Front Door / Traffic Manager",
          description:
            "The global routing layer — Front Door uses anycast and active health probes to route to the best-performing healthy region at the HTTP layer; Traffic Manager is DNS-based and resolves to a region's endpoint based on routing method and health.",
        },
        {
          id: "region-a-app",
          label: "Region A — Application Gateway + App Tier",
          description: "A complete regional deployment — its own Application Gateway/ingress, its own compute tier, fully capable of serving all traffic on its own.",
        },
        {
          id: "region-a-db",
          label: "Region A — Primary Database",
          description: "Accepts writes (in an active-passive design) or accepts writes alongside Region B (in an active-active design).",
        },
        {
          id: "replication",
          label: "Cross-Region Data Replication",
          description:
            "The mechanism — e.g. Azure SQL auto-failover groups, Cosmos DB multi-region writes, or application-level event replication — that keeps Region B's data in sync with Region A's, and the component with the hardest correctness guarantees to get right.",
        },
        {
          id: "region-b-app",
          label: "Region B — Application Gateway + App Tier",
          description: "A second, independently complete regional deployment, built from the same IaC as Region A to avoid configuration drift.",
        },
        {
          id: "region-b-db",
          label: "Region B — Secondary / Replica Database",
          description: "Either a read-only replica awaiting promotion (active-passive) or an independent writable peer requiring conflict resolution (active-active).",
        },
      ],
    },
    components:
      "Azure Front Door (a global, anycast Layer 7 service with active health probing and fast failover) or Azure Traffic Manager (DNS-based routing, subject to client-side DNS TTL caching) sitting in front of two or more complete regional stacks. Each region runs its own full copy of the application — its own Application Gateway/ingress, its own compute tier (AKS, App Service, or VMSS), and its own database instance — built from the same Infrastructure as Code (the same Terraform module applied with a different region parameter) to avoid the two regions drifting apart in configuration over time. The genuinely hard component is the data replication/consistency layer between regions: either an active-active design where both regions accept writes and a conflict-resolution strategy (e.g. Cosmos DB's built-in conflict resolution policies, or a custom last-writer-wins/merge rule) reconciles concurrent writes to the same record, or an active-passive design where only the primary region accepts writes and changes are asynchronously replicated to the secondary (e.g. Azure SQL Database auto-failover groups, or application-level event streaming replication).",
    dataFlow:
      "In an active-active design, a client's request is routed by Front Door/Traffic Manager to whichever region is closest/healthiest, and that region's app tier reads and writes to its local database, with changes replicated (synchronously or asynchronously, and reconciled on conflict) to the other region. In an active-passive design, all writes are routed to the primary region regardless of client location, while the secondary region's database continuously receives asynchronous replicated changes and serves only as a read replica or fully idle standby, not accepting live writes, until an explicit failover promotes it.",
    networkFlow:
      "Front Door terminates client connections at the edge nearest the user and then routes over Microsoft's private backbone to the selected region's Application Gateway, rather than routing raw client traffic across the public internet between regions. Traffic Manager, being DNS-based, simply returns a regional endpoint's IP for the client to connect to directly — meaning failover speed is bounded by DNS record TTL and how aggressively clients/resolvers actually respect it, not just how fast Traffic Manager itself updates. Data replication traffic between regions flows over its own path (e.g. Azure SQL auto-failover groups' managed replication link) and should be encrypted in transit regardless of the mechanism.",
    failurePoints: [
      "Front Door's health probes have a detection interval and failure threshold, so there is always a window — commonly tens of seconds — between a region actually failing and traffic being rerouted away from it, during which requests to the failed region error out.",
      "With asynchronous geo-replication (the common active-passive setup), any writes committed to the primary in the seconds or minutes before a regional outage may never have replicated to the secondary — this replication lag is the direct, unavoidable source of the pattern's RPO, and it needs to be measured continuously, not assumed to be near-zero.",
      "In an active-active design where both regions independently accept writes to the same logical record, a network partition between regions during which both sides keep accepting conflicting writes requires an explicit, tested conflict-resolution rule (last-writer-wins, custom merge logic) — without one, the system silently loses or corrupts data rather than failing loudly.",
      "Traffic Manager's DNS-based failover is bounded by client-side and resolver-side DNS caching — a client (or a corporate DNS resolver) that cached the old region's IP with a long TTL keeps sending traffic to the dead region regardless of how quickly Traffic Manager's own records update.",
      "If Region B's infrastructure and security configuration (NSGs, WAF rules, Key Vault contents) drifts from Region A's over time — because changes were applied manually to A and never replayed to B, rather than both being driven from the same IaC — a failover to B can surface as a fresh, unexpected outage of its own, on top of whatever triggered the failover in the first place.",
    ],
    scalingStrategy:
      "Each region's stack is scaled independently to match its own share of traffic (which may not be an even split, e.g. weighted 70/30 by user geography). Front Door and Traffic Manager both support weighted routing, which lets a team shift traffic distribution between regions gradually — useful both for capacity balancing and for a controlled, incremental migration when bringing a new region online rather than an instant cutover.",
    securityNotes:
      "Both regions must maintain an identical security posture at all times — the same NSGs, WAF rule sets, and Key Vault contents — and the only reliable way to guarantee that is applying the same IaC module/pipeline to both regions rather than maintaining them by hand; a passive region's security configuration silently drifting from the active one is a common real-world gap that only surfaces during an actual failover. Cross-region replication traffic should be encrypted in transit; most managed replication features (Azure SQL auto-failover groups, Cosmos DB) do this by default, but any custom application-level replication mechanism must implement it explicitly rather than assuming it's covered.",
    monitoringNotes:
      "Replication lag should be tracked as a primary, alertable metric in its own right, not just an implementation detail — it directly represents the current RPO exposure at any given moment, and a team should know that number before an incident forces them to find out the hard way. Monitor Front Door/Traffic Manager failover events and per-region probe health explicitly. Run synthetic transactions from outside both regions (a real client-side probe, not just infrastructure health checks) to validate that end users actually experience the expected failover behavior — infrastructure-level health can look perfectly fine while real user traffic is still failing for a reason the health probes don't check.",
    costConsiderations:
      "Running two full regional stacks roughly doubles compute, networking, and often licensing costs compared to a single-region deployment — even a nominally 'passive' region generally needs some baseline running capacity (a warm standby) to avoid a slow cold-start penalty during a real failover, so the savings from being 'passive' are smaller than they might first appear. Cross-region replication itself incurs data egress bandwidth costs that scale with write volume. Because of this real, ongoing cost, adopting a multi-region architecture should be justified by an explicit, documented RTO/RPO business requirement — not treated as a default best practice applied everywhere regardless of whether the business actually needs to survive a regional outage.",
    recoveryStrategy:
      "In an active-active design, there's no explicit 'recovery' step for a single region's failure — Front Door simply stops routing to the unhealthy region once its probes detect the failure, and the remaining healthy region(s) continue serving all traffic, though at higher load than before. In an active-passive design, recovery is an explicit action: promote the secondary region's database replica to primary (which itself has a defined promotion time contributing to overall RTO), then repoint Front Door/Traffic Manager to the now-active region. Either way, the failover procedure must be documented and regularly rehearsed via game days — a failover plan that has only ever been validated on paper commonly fails, or takes far longer than expected, the first time it's actually needed for real.",
    relatedConcepts: [
      { label: "Azure Fundamentals", href: "/azure/fundamentals" },
      { label: "SRE Fundamentals", href: "/sre/fundamentals" },
      { label: "Networking Fundamentals", href: "/networking/fundamentals" },
    ],
    interviewQuestions: [
      {
        id: "q-architecture",
        level: "architecture",
        question: "What's the actual hard problem in a multi-region architecture — is it standing up compute in a second region?",
        answer:
          "No — replicating stateless compute (app servers, containers) into a second region is comparatively easy, especially if it's already driven by IaC. The hard problem is the data layer: deciding whether both regions can accept writes (active-active, which requires a real conflict-resolution strategy for concurrent writes to the same record) or only one can (active-passive, which requires accepting some replication lag and therefore some RPO risk on failover). Almost every real multi-region incident traces back to an assumption about data consistency that turned out not to hold — not a compute capacity problem.",
      },
      {
        id: "q-senior",
        level: "senior",
        question: "A regional outage occurs and Azure Front Door fails over to the secondary region within 45 seconds as designed. Two hours later, the team discovers a batch of customer orders placed in the last 20 seconds before the outage are simply missing. Was this a bug, and how do you explain it to stakeholders?",
        answer:
          "This is very likely not a bug but the expected, if painful, consequence of asynchronous geo-replication in an active-passive design: writes are committed to the primary region's database and then replicated to the secondary with some lag (commonly single-digit seconds to low minutes depending on load and distance). Any writes committed to the primary in the window between the last successful replication and the actual regional failure never made it to the secondary, and are therefore genuinely unrecoverable from that replica. The way to explain and prevent this is to be explicit about the architecture's actual RPO (a number, not an assumption of zero) before an incident, ideally in the same document that states the RTO — and if a 20-second data loss window is unacceptable for the business, the fix is a stronger (synchronous, or near-synchronous) replication strategy, accepted with its own latency tradeoff, not a claim that the existing design should have prevented this.",
      },
    ],
  },

  // ---------------------------------------------------------------------
  // 7. Disaster Recovery (Active-Passive)
  // ---------------------------------------------------------------------
  {
    id: "disaster-recovery-active-passive",
    slug: "disaster-recovery-active-passive",
    title: "Disaster Recovery (Active-Passive)",
    group: "resilience",
    summary:
      "A primary region serves 100% of production traffic while a standby region — warm (running, scaled down) or cold (defined in Terraform/ARM but not provisioned) — takes over only when a disaster is declared. The entire pattern is a deliberate tradeoff between RTO (how long failover takes), RPO (how much data can be lost), and standby cost.",
    diagram: {
      type: "flow",
      direction: "vertical",
      caption: "Normal operation (all traffic on primary) versus a declared-disaster failover to standby",
      nodes: [
        {
          id: "client",
          label: "Client",
          description: "Sends requests to the application's global hostname, routed by Front Door/Traffic Manager.",
        },
        {
          id: "router",
          label: "Azure Front Door / Traffic Manager",
          description: "Routes 100% of traffic to the primary region during normal operation; repointed to the standby region only once a failover is triggered.",
        },
        {
          id: "primary-app",
          label: "Primary Region — Application Tier",
          description: "Runs at full production capacity, serving every live request.",
        },
        {
          id: "primary-db",
          label: "Primary Database",
          description: "Accepts all writes during normal operation.",
        },
        {
          id: "async-replication",
          label: "Asynchronous Geo-Replication",
          description:
            "Continuously ships committed changes from the primary database to the standby region's replica, with some inherent lag — this lag is the direct source of the pattern's RPO.",
        },
        {
          id: "standby-app",
          label: "Standby Region — Application Tier (warm or cold)",
          description:
            "Warm: already deployed and running at minimal scale, ready to be scaled up quickly. Cold: fully defined in Terraform/ARM/Bicep but not provisioned at all until a disaster is declared and the runbook deploys it from scratch.",
        },
        {
          id: "standby-db",
          label: "Standby Database Replica",
          description: "Receives replicated changes continuously (warm or cold compute doesn't change this) and is promoted to primary only during an actual failover.",
        },
        {
          id: "runbook",
          label: "Failover Runbook / Automation",
          description: "The documented (and drilled) sequence of steps — promote the database, scale up or provision the standby app tier, repoint the router — executed when a disaster is declared.",
        },
      ],
    },
    components:
      "A primary region running the full application stack at production scale, serving 100% of live traffic. A standby region containing either a warm standby (the application tier already deployed and running, but scaled down to minimal instance counts, ready to be scaled up quickly during a failover) or a cold standby (the application tier defined entirely as Infrastructure as Code — Terraform, ARM, or Bicep templates — but not provisioned at all until a disaster is actually declared, at which point it's deployed from scratch). Asynchronous database geo-replication from the primary to the standby region (e.g. Azure SQL Database auto-failover groups, or logical replication to a standby PostgreSQL instance), which continuously ships committed changes with some inherent lag. A documented and rehearsed failover runbook — ideally partially or fully automated — that promotes the standby database to primary, brings the standby application tier to production capacity, and repoints Azure Front Door/Traffic Manager to the newly active region.",
    dataFlow:
      "During normal operation, all reads and writes go to the primary region; the standby database continuously receives asynchronously replicated changes from the primary, running some amount of lag behind (from seconds to low minutes depending on write volume and network distance). When a disaster is declared, the failover runbook promotes the standby database to primary status, the standby application tier is scaled up (warm standby) or provisioned from IaC (cold standby), and Azure Front Door/Traffic Manager is repointed so that all subsequent traffic flows to the formerly-standby region, which is now serving as the new primary.",
    networkFlow:
      "Replication traffic between regions travels over the managed service's own dedicated replication path (e.g. Azure SQL auto-failover groups' internal link), separate from user-facing traffic. Once failover is triggered, the router (Front Door or Traffic Manager) needs to be repointed — Front Door's change propagates near-instantly at the anycast edge, while Traffic Manager's DNS-based approach means the effective failover speed for clients is additionally bounded by DNS TTL and resolver caching behavior, on top of the infrastructure-level RTO.",
    failurePoints: [
      "RPO is bounded directly by replication lag at the moment of failure — if lag was 45 seconds when the primary region went down, up to 45 seconds of the most recently committed writes may not exist anywhere in the standby and are permanently lost, not merely delayed.",
      "RTO for a warm standby is typically minutes — scale up already-running infrastructure, promote the database, repoint the router — while RTO for a cold standby is substantially longer, commonly 30 minutes to several hours, since infrastructure has to be provisioned from Terraform/ARM from a cold start before the application can even begin serving traffic.",
      "A failover runbook that hasn't been drilled recently commonly has stale assumptions baked in — e.g. a new microservice or a new database added to the primary in the last quarter was never added to the standby region's IaC templates — and either fails outright or takes far longer than documented when it's actually executed for real.",
      "DNS TTL (for Traffic Manager) or health-probe detection interval (for Front Door) adds real delay on top of the infrastructure-level RTO before clients actually start reaching the newly promoted primary — the 'infrastructure is ready' moment and the 'clients are actually being served' moment are not the same instant.",
      "A cold standby's IaC templates can silently rot — a Terraform module that hasn't been applied in months can fail to apply cleanly against current provider versions or changed resource quotas, and the worst possible time to discover that is during a live disaster, not during a drill.",
    ],
    scalingStrategy:
      "The primary region scales normally to meet live production demand. The standby region's 'scaling' is really about how quickly it can reach full production capacity during a failover: a warm standby only needs to scale up from its minimal running baseline (fast), while a cold standby needs full infrastructure provisioning before it can scale to serve any traffic at all (slow). The choice between warm and cold standby is fundamentally an RTO-versus-cost tradeoff decided up front, not a performance-scaling decision made at failover time.",
    securityNotes:
      "The standby region must maintain identical security configuration to the primary at all times — NSGs, RBAC assignments, Key Vault secrets, WAF policies — kept in sync exclusively via the same IaC/pipeline applied to both, since manual parity between an actively-used primary and a rarely-touched standby is guaranteed to drift over time. The standby database replica, even though it isn't currently serving live traffic, is still a full live copy of production data and needs to be access-restricted as strictly as the primary — a passive replica is a viable target for exfiltration exactly because it's often assumed to need less attention than the 'real' database.",
    monitoringNotes:
      "Replication lag should be continuously monitored as the leading indicator of current RPO exposure, with alerting if it exceeds an agreed threshold — this number should be known before a disaster, not calculated for the first time during the postmortem. Separately monitor that the standby environment itself is actually healthy: for a warm standby, that its minimal running instances are passing health checks; for a cold standby, that its IaC still applies cleanly in a routine (non-emergency) test — a standby that has silently bit-rotted is discovered only during the exact outage it was meant to protect against, which is the worst possible time to find out. Track and report actual RTO achieved during periodic DR drills against the documented target, since the only real proof a failover plan works is having executed it.",
    costConsiderations:
      "A cold standby costs very little on an ongoing basis (storage for replicated data plus IaC state, essentially no running compute) but carries the longest RTO. A warm standby costs continuously for its baseline running capacity — a genuine, ongoing bill for infrastructure that's normally idle — in exchange for a much faster RTO. The right choice is driven by the business's actual tolerance for downtime (its real RTO requirement) weighed explicitly against the ongoing cost of keeping a standby warm — this is a deliberate business tradeoff decision, not a default setting.",
    recoveryStrategy:
      "On declaring a disaster: execute the failover runbook — promote the standby database to primary, scale up (warm) or provision (cold) the standby application tier, then repoint Azure Front Door/Traffic Manager to the newly active region. Validate application health thoroughly in the new primary region before considering the incident resolved. Once the original primary region recovers, plan a controlled failback — re-establish replication in the reverse direction and cut back over during a deliberately chosen low-traffic window — rather than an ad hoc emergency failback executed under the same time pressure as the original disaster.",
    relatedConcepts: [
      { label: "SRE Fundamentals", href: "/sre/fundamentals" },
      { label: "Azure Fundamentals", href: "/azure/fundamentals" },
      { label: "Terraform Fundamentals", href: "/terraform/fundamentals" },
    ],
    interviewQuestions: [
      {
        id: "q-beginner",
        level: "beginner",
        question: "Define RTO and RPO precisely, and explain how each relates to this active-passive DR pattern.",
        answer:
          "RTO (Recovery Time Objective) is how long the system can be down before it must be back up — in this pattern, it's determined mainly by how long it takes to promote the standby database, bring the standby application tier to production capacity (fast for warm standby, slow for cold standby), and repoint traffic. RPO (Recovery Point Objective) is how much data loss, measured in time, is acceptable — in this pattern, it's determined by the replication lag between the primary and standby databases at the moment of failure, since anything committed to the primary after the last successful replication is lost.",
      },
      {
        id: "q-scenario",
        level: "scenario",
        question: "Your company mandates an RTO of 15 minutes for a critical service. The team currently has a cold standby that takes 90 minutes to provision from Terraform. What's the fix, and what does it cost?",
        answer:
          "A cold standby fundamentally cannot meet a 15-minute RTO, since infrastructure provisioning time alone exceeds the target — the fix has to be moving to a warm standby, where the application tier is already deployed and running at minimal scale so failover only requires scaling up already-existing infrastructure, promoting the database, and repointing traffic. The cost is a real, ongoing bill for running (even minimally-scaled) standby compute continuously, whether or not a disaster ever happens — this is the direct, unavoidable tradeoff for buying down RTO from 90 minutes to something that can plausibly fit inside a 15-minute target.",
      },
    ],
  },

  // ---------------------------------------------------------------------
  // 8. Blue-Green Deployment
  // ---------------------------------------------------------------------
  {
    id: "blue-green-deployment",
    slug: "blue-green-deployment",
    title: "Blue-Green Deployment",
    group: "deployment-strategy",
    summary:
      "Two complete, identical production environments — Blue (current live version) and Green (the new version) — with a router that instantly switches 100% of traffic from one to the other. This gives instant rollback (switch back to Blue) at the cost of running double the infrastructure during the switch window.",
    diagram: {
      type: "flow",
      direction: "vertical",
      caption: "Green is validated with zero live traffic, then the router switches all traffic to it atomically",
      nodes: [
        {
          id: "client",
          label: "Client",
          description: "Sends requests to the application's stable public hostname, unaware that two full environments exist behind it.",
        },
        {
          id: "router",
          label: "Router / Load Balancer",
          description:
            "The single component whose backend pool determines which environment is live — this could be an Azure Front Door origin group, an Application Gateway backend pool, or a Kubernetes Service selector.",
        },
        {
          id: "blue",
          label: "Blue Environment (live, version N)",
          description: "The currently serving production environment. Untouched during the entire deployment of Green — this is what makes rollback instant and safe.",
        },
        {
          id: "green",
          label: "Green Environment (staged, version N+1)",
          description: "A full, production-capacity copy of the application running the new version, deployed and warmed up while receiving zero live traffic.",
        },
        {
          id: "smoke-tests",
          label: "Smoke Tests / Health Validation",
          description: "Automated checks run directly against Green — real health checks and synthetic transactions, not just 'the process started' — before it's allowed to take live traffic.",
        },
        {
          id: "switch",
          label: "Traffic Switch",
          description: "The single, deliberate action that repoints the router's backend pool from Blue to Green, moving 100% of live traffic in one step rather than gradually.",
        },
        {
          id: "database",
          label: "Shared Database",
          description: "Typically a single database shared by both Blue and Green — its schema must remain compatible with both versions for the entire duration Blue is kept as a rollback target.",
        },
      ],
    },
    components:
      "Two complete, production-capacity environments — Blue and Green — each a full copy of the application's compute tier (two full AKS node pools or deployments, two full VM Scale Sets, or two App Service deployment slots). A router capable of switching 100% of traffic between them atomically: this could be Azure Front Door's origin group configuration, an Application Gateway's backend pool assignment, or, inside a Kubernetes cluster, simply repointing a Service's label selector from the Blue Deployment's pods to Green's. Typically a single shared database rather than two independently replicated databases, since standing up live cross-environment database replication purely for a deploy window is usually impractical — meaning schema compatibility between Blue and Green's code is a hard constraint, not just a nicety. Automated smoke tests and health checks that validate Green directly (real functional checks, not just process-liveness) before the traffic switch is thrown.",
    dataFlow:
      "Blue serves 100% of live traffic throughout the deployment of the new version. Green is deployed alongside it, running the new application version at full production capacity, and receives automated smoke tests and health validation while still receiving zero live traffic. Once Green passes validation, the router switches 100% of traffic to Green in a single atomic action. Blue is deliberately kept running, completely untouched, as the rollback target for a defined confidence window afterward.",
    networkFlow:
      "Only one environment's backend pool is ever considered 'hot' by the router at any given moment. Because the switch is typically a backend-pool reassignment (Application Gateway, Front Door origin group) or a Kubernetes Service selector change, rather than a DNS record change, it can complete in seconds rather than being subject to DNS TTL propagation delay — this is what makes the switch (and the rollback) genuinely close to instant, unlike a Traffic Manager DNS-based cutover.",
    failurePoints: [
      "If Blue and Green share a single database and the new version's migration includes a non-backward-compatible schema change (e.g. dropping a column Blue's code still reads), Blue — still running the old code and still serving 100% of live traffic — starts erroring the moment the migration runs, well before the traffic switch even happens.",
      "If the router's switch mechanism is DNS-based rather than a load-balancer backend-pool reassignment, client-side and resolver-side DNS caching means some users keep hitting Blue and others hit Green for a period after the 'switch,' so both versions must be able to serve users seamlessly during that overlap regardless of the intended instant cutover.",
      "Because Blue and Green typically run on the same underlying platform (the same AKS cluster, the same base VM image), a problem at that shared platform layer — a bad node image, a cluster-wide outage — affects both environments identically, and blue-green provides no protection against failures at that layer.",
      "If Blue isn't kept genuinely untouched during Green's deployment window (e.g. a hotfix or a patch is accidentally applied to it 'just this once'), the assumption that rollback means 'switch back to a known-good, unmodified environment' silently stops being true exactly when it's needed most.",
      "Access to trigger the traffic switch is an instant, all-traffic action — if it's not tightly scoped to a small, audited set of people or pipelines, an accidental or unauthorized switch can move 100% of production traffic to an unvalidated environment in one step.",
    ],
    scalingStrategy:
      "Green is provisioned to match Blue's current production capacity before the switch happens, rather than being scaled up gradually afterward — it has to be ready to absorb 100% of live traffic the instant the switch occurs, unlike canary's gradual ramp. After a successful switch and a defined confidence window with no rollback needed, Blue can be scaled down or torn down entirely to reclaim the doubled infrastructure footprint, at which point the former Green effectively becomes the new Blue for the next release cycle.",
    securityNotes:
      "Green must pass through exactly the same security controls as Blue before receiving any live traffic — the same WAF rules, the same Key Vault-sourced secrets, the same network policies — since it's a full parallel production environment, not a staging environment with intentionally looser rules. Access to actually trigger the router's traffic switch should be tightly restricted and audited, since it's a single action capable of moving all production traffic at once.",
    monitoringNotes:
      "During the post-switch confidence window, Green's error rate and latency need close, active monitoring with a human or automated trigger ready to switch back to Blue within seconds if metrics degrade. Blue's own monitoring and alerting must stay fully active (not torn down) for the entire duration it's kept as the rollback target — a revert that also means losing all visibility into what's happening defeats much of the safety this pattern is meant to provide.",
    costConsiderations:
      "This pattern doubles infrastructure cost for the overlap period, since both Blue and Green are fully provisioned at production capacity simultaneously — but that doubling is typically only for the deployment window plus a defined confidence period afterward, not a permanent steady-state cost. That temporary doubled spend is the direct, deliberate tradeoff being made in exchange for instant, complete rollback capability, rather than a gradual, partial rollback like rolling deployments provide.",
    recoveryStrategy:
      "Rollback is the defining strength of this pattern: switch the router back to Blue, which has been running the entire time, completely unmodified, at full capacity — because Blue was never touched during Green's deployment, this reversal is typically just as fast as the forward switch itself (seconds), which is fundamentally different from a rolling deployment's rollback, which has to re-roll the previous version back out gradually, batch by batch.",
    relatedConcepts: [
      { label: "Kubernetes Fundamentals", href: "/kubernetes/fundamentals" },
      { label: "CI/CD Fundamentals", href: "/cicd/fundamentals" },
      { label: "SRE Fundamentals", href: "/sre/fundamentals" },
    ],
    interviewQuestions: [
      {
        id: "q-beginner",
        level: "beginner",
        question: "What makes rollback in a blue-green deployment 'instant' compared to other deployment strategies?",
        answer:
          "Because Blue is kept running, fully provisioned at production capacity, and completely untouched for the entire time Green is being validated and switched to, rolling back is simply switching the router's backend pool back to Blue — there's no re-provisioning, no gradual re-rollout, and no waiting for old instances to come back up, since they never went away. This is fundamentally different from a rolling deployment, where rollback means re-running the same gradual replacement process in reverse, which takes roughly as long as the original rollout did.",
      },
      {
        id: "q-scenario",
        level: "scenario",
        question: "A team using blue-green deployment with a single shared database gets paged minutes after switching traffic to Green: Blue, which they kept running as the rollback target, is now erroring on every request. What likely happened, and what does this reveal about a real limitation of this pattern with a shared database?",
        answer:
          "The most likely cause is that Green's deployment included a database migration that made a backward-incompatible schema change (e.g. renaming or dropping a column Blue's code still expects), and that migration ran against the single shared database before or during the switch — meaning Blue, still running the old code, immediately starts failing against the new schema. This reveals a genuine limitation of blue-green with a shared database: the 'instant, safe rollback' promise only holds if the database schema stays compatible with both versions for the entire time Blue is kept as a fallback, which requires deliberately staging schema changes as backward-compatible, additive migrations rather than doing everything in one migration alongside the code deploy.",
      },
    ],
  },

  // ---------------------------------------------------------------------
  // 9. Canary Deployment
  // ---------------------------------------------------------------------
  {
    id: "canary-deployment",
    slug: "canary-deployment",
    title: "Canary Deployment",
    group: "deployment-strategy",
    summary:
      "A new version is released to a small percentage of traffic first, monitored closely against the stable version's error rate and latency, and only ramped up to 100% if it stays healthy — or rolled back immediately, automatically, if it doesn't. Unlike blue-green's instant all-or-nothing switch, exposure is gradual and precisely controlled by traffic percentage.",
    diagram: {
      type: "flow",
      direction: "vertical",
      caption: "A small traffic percentage is routed to the canary while metrics decide whether to promote or roll back",
      nodes: [
        {
          id: "client",
          label: "Client",
          description: "Sends requests to the application; individual clients have no visibility into which version (stable or canary) actually served them.",
        },
        {
          id: "splitter",
          label: "Weighted Router / Traffic Splitter",
          description:
            "An ingress controller with canary-weight support, a service mesh's traffic-split rule, or a progressive-delivery controller (Argo Rollouts, Flagger) that routes a precise percentage of traffic to the canary rather than an all-or-nothing switch.",
        },
        {
          id: "stable",
          label: "Stable Version Pods (majority traffic)",
          description: "The currently trusted version, running the majority of the traffic split (e.g. 95%) throughout the rollout.",
        },
        {
          id: "canary",
          label: "Canary Version Pods (small traffic %)",
          description: "The new version, running side by side with stable and receiving only a small, deliberately limited slice of real production traffic.",
        },
        {
          id: "metrics",
          label: "Metrics Comparison (error rate, latency, business KPIs)",
          description: "A monitoring pipeline continuously comparing the canary's metrics against the stable baseline over each observation window — this comparison is what actually makes canary safer than a plain rolling deployment.",
        },
        {
          id: "gate",
          label: "Automated Promotion Gate",
          description: "Decides, based on the metrics comparison, whether to increase the canary's traffic percentage further or trigger an immediate automatic rollback.",
        },
        {
          id: "outcome",
          label: "Full Rollout (100%) or Automatic Rollback",
          description: "The two possible end states: the canary progressively earns 100% of traffic and becomes the new stable version, or it's rolled back to 0% traffic before ever reaching full exposure.",
        },
      ],
    },
    components:
      "A traffic-splitting mechanism capable of routing a precise percentage of live traffic to a new version — a service mesh's traffic-split configuration (Istio, Linkerd), an ingress controller with canary-weight annotations (e.g. NGINX ingress), or, more commonly in mature setups, a progressive-delivery controller like Argo Rollouts or Flagger that automates the entire process end to end. Both the stable and canary versions run simultaneously as separate pod/instance groups, each receiving their currently-assigned share of traffic. A metrics pipeline (Prometheus, Azure Monitor) continuously comparing the canary's error rate, latency, and often business-level KPIs (e.g. checkout conversion rate) against the stable version's baseline over a defined observation window. An automated gate — whether a human approving each step or a controller like Flagger evaluating metric thresholds automatically — that decides whether to progressively increase the canary's traffic share or trigger an immediate rollback.",
    dataFlow:
      "100% of traffic starts on the stable version. The canary is deployed and the traffic splitter begins routing a small percentage (commonly starting around 5%) to it. Metrics for the canary and stable versions are compared continuously over each observation window. If the canary's metrics stay within acceptable bounds relative to stable, its traffic share is progressively increased in steps (e.g. 5% to 25% to 50% to 100%), with a fresh observation window at each step. If the canary's metrics degrade at any step, the gate immediately routes its traffic share back to 0% — an automatic rollback — without the canary ever reaching full production exposure.",
    networkFlow:
      "The traffic splitter operates at Layer 7 (HTTP-aware), inspecting each request and probabilistically (or, for session affinity, consistently per client) routing it to either the stable or canary backend pool based on the currently configured weight. If session stickiness matters for the application, the splitter needs explicit handling (e.g. consistent hashing on a session identifier) so a single user doesn't flip between stable and canary responses mid-session in a way that produces inconsistent behavior.",
    failurePoints: [
      "If the canary's traffic percentage is too small relative to total volume, a genuine regression can hide inside statistical noise for far longer than intended before the metrics comparison has enough signal to flag it — delaying detection past the point where it should have been caught.",
      "If the automated gate's thresholds only check narrow technical metrics (HTTP error rate) and not business-level KPIs (checkout conversion, signup completion), a canary that's technically 'healthy' by every metric it's actually measuring can still be promoted despite a real user-facing regression the gate simply wasn't watching for.",
      "If stable and canary share a downstream dependency with limited capacity — a single database connection pool, a shared rate-limited external API — a bug in the canary (e.g. a connection leak) can degrade the stable version too, defeating the isolation canary deployments are supposed to provide.",
      "Session-affinity requirements that aren't explicitly handled by the traffic splitter mean a single user can be routed to stable on one request and canary on the next within the same session, producing inconsistent behavior that looks like an application bug rather than a deployment-strategy gap.",
      "A canary rollout with no automated metrics comparison at all — just a human eyeballing dashboards occasionally — is really just a manual, slower rolling deployment wearing canary's name; the safety canary provides comes specifically from the automated, continuous comparison against a live baseline, not from merely limiting traffic percentage.",
    ],
    scalingStrategy:
      "The canary is typically deployed at a small, fixed replica count initially, regardless of its traffic percentage floor, then scaled up as its traffic share increases through the rollout steps — this is a deliberate contrast with blue-green, where the new version is provisioned at full production capacity from the very start, before it ever receives live traffic.",
    securityNotes:
      "The canary must pass the exact same security gates as any other production release — image scanning, admission policy checks, secrets access — before it's allowed to receive even a small percentage of real traffic, since it is genuinely serving real users and real production data, not a sandboxed test environment. Requests and responses should be logged with which specific version (stable or canary) actually served them, since incident forensics after the fact sometimes needs to determine whether a reported issue was isolated to the canary population.",
    monitoringNotes:
      "This pattern's safety lives entirely in its monitoring: dashboards must show the canary's metrics side by side with stable's, as a relative comparison, not the canary's numbers viewed in isolation, since an absolute error rate that looks fine might still represent a meaningful regression relative to what stable is currently achieving. Automated metric analysis (Flagger's built-in analysis step, or a custom query comparing error-rate ratios between the two versions) is what actually distinguishes 'canary' from 'a slower, manual rolling deployment' — without that automated comparison, the pattern loses its main advantage.",
    costConsiderations:
      "Cheaper than blue-green during the rollout window itself, since the canary starts at a small fraction of full production capacity rather than a complete duplicate environment provisioned upfront. The real cost is investment in tooling — a service mesh or a progressive-delivery controller (Argo Rollouts, Flagger) plus a solid, pre-existing metrics pipeline capable of the automated comparison — but that cost is largely one-time and platform-level, amortized across every future deployment, rather than a recurring per-deployment expense.",
    recoveryStrategy:
      "Recovery is automatic and fast by design: the gate detects a metrics regression at any rollout step and routes the canary's traffic back to 0%. Because the canary never received 100% of traffic before rollback triggered, the blast radius of a bad release is capped at whatever percentage it had reached — a materially different (and safer) failure mode than a rolling deployment, where a bad version can end up serving 100% of traffic before the problem is even noticed.",
    relatedConcepts: [
      { label: "Kubernetes Fundamentals", href: "/kubernetes/fundamentals" },
      { label: "Monitoring Fundamentals", href: "/monitoring/fundamentals" },
      { label: "CI/CD Fundamentals", href: "/cicd/fundamentals" },
    ],
    interviewQuestions: [
      {
        id: "q-intermediate",
        level: "intermediate",
        question: "How does canary deployment differ from blue-green and from a plain rolling deployment?",
        answer:
          "Blue-green is an instant, all-or-nothing switch between two complete, fully-provisioned environments — either 0% or 100% of traffic is on the new version, with no in-between state and instant rollback. A rolling deployment gradually replaces old instances with new ones without fine-grained control over what percentage of traffic each version receives at any moment — both versions serve traffic during the rollout, but purely as a side effect of the replacement pace, not a deliberate, monitored traffic split. Canary deliberately and precisely controls what percentage of live traffic reaches the new version, holds it there under close automated metrics comparison against the stable baseline, and only proceeds to increase that percentage (or rolls back to zero) based on that comparison — it's the only one of the three where 'how much exposure the new version has' is itself an explicit, monitored, adjustable variable.",
      },
      {
        id: "q-senior",
        level: "senior",
        question: "Your canary deployment passed all its automated checks and was promoted to 100%, but a week later you discover it silently degraded checkout conversion by 3% the entire time it was ramping up. What does this reveal about the canary's design, and how would you fix it?",
        answer:
          "This reveals that the automated gate's metrics were too narrow — it was almost certainly watching technical health signals (HTTP error rate, latency) but not the business KPI that actually mattered, checkout conversion rate. A canary can be perfectly healthy by every metric it's checking and still cause real business harm if the right metric was never part of the promotion criteria. The fix is expanding the automated analysis to include relevant business KPIs alongside technical metrics, with the same side-by-side comparison against the stable baseline and the same automatic-rollback trigger if those KPIs regress — the lesson being that canary is only as safe as the metrics it was actually told to watch, not a general-purpose safety net.",
      },
    ],
  },

  // ---------------------------------------------------------------------
  // 10. Rolling Deployment
  // ---------------------------------------------------------------------
  {
    id: "rolling-deployment",
    slug: "rolling-deployment",
    title: "Rolling Deployment",
    group: "deployment-strategy",
    summary:
      "Instances or pods are replaced gradually, a few at a time, with health checks gating progress to the next batch — this is Kubernetes' default Deployment strategy. Old and new versions serve traffic simultaneously for the entire rollout window, which only works safely if the new version is backward-compatible with both the API contract and the database schema.",
    diagram: {
      type: "flow",
      direction: "vertical",
      caption: "The Deployment controller gradually replacing old-version pods with new-version pods, batch by batch",
      nodes: [
        {
          id: "client",
          label: "Client",
          description: "Sends requests throughout the rollout, potentially being served by either the old or new version on any given request.",
        },
        {
          id: "service",
          label: "Service / Load Balancer",
          description: "Continues routing to whichever pods currently pass their readiness check, regardless of which version they're running.",
        },
        {
          id: "controller",
          label: "Deployment Controller",
          description: "Orchestrates the rollout: creates a batch of new pods (bounded by maxSurge), waits for them to pass readiness, then terminates a corresponding batch of old pods (bounded by maxUnavailable).",
        },
        {
          id: "old-pods",
          label: "Old Pods (version N, shrinking)",
          description: "Still actively serving live traffic as the rollout begins, terminated in batches only as new pods prove themselves ready.",
        },
        {
          id: "new-pods",
          label: "New Pods (version N+1, growing)",
          description: "Created in batches and gated by readiness probes before the controller proceeds to replace more old pods.",
        },
        {
          id: "readiness-gate",
          label: "Readiness Probe Gate",
          description: "The mechanism that decides whether a new pod counts as 'up' for rollout-progression purposes — a shallow probe here undermines the entire safety of the strategy.",
        },
        {
          id: "final-state",
          label: "Fully Updated Deployment (100% version N+1)",
          description: "The end state once every old pod has been replaced — reached only if every batch of new pods passed its readiness gate.",
        },
      ],
    },
    components:
      "A Kubernetes Deployment (or an equivalent mechanism — an Azure VMSS rolling upgrade policy, or App Service deployment slots configured for a gradual swap) acting as the orchestrator of the rollout. Two tunable controls govern its pace and safety margin: maxUnavailable (how many of the desired total pods can be unavailable at once during the rollout) and maxSurge (how many extra pods above the desired replica count can be created temporarily to speed the rollout along). Readiness probes are what actually gate progress — the controller only proceeds to terminate the next batch of old pods once a corresponding batch of new pods has passed its readiness check. The Service or load balancer in front of the pods continues routing to whichever pods currently report Ready, regardless of which version they're running, which is precisely why old and new versions end up serving traffic side by side for the rollout's entire duration.",
    dataFlow:
      "The controller creates a batch of new-version pods, up to maxSurge above the current desired replica count. As each new pod passes its readiness probe, the controller terminates a corresponding number of old-version pods, never letting total unavailable pods exceed maxUnavailable. This batch-create, wait-for-ready, batch-terminate cycle repeats until every pod has been replaced. Throughout this entire process, the Service sends live traffic to whatever pods are currently Ready — meaning a single client's consecutive requests can be served by the old version, then the new version, in no particular guaranteed order.",
    networkFlow:
      "The Service's endpoint list is updated continuously as pods are created and terminated — kube-proxy (or an equivalent) reprograms routing rules to reflect the currently-Ready pod set in near real time, so there's no manual load balancer reconfiguration step involved at any point in the rollout; the mechanism that makes normal Kubernetes Service routing work is exactly what makes this gradual replacement possible with zero manual traffic-management steps.",
    failurePoints: [
      "Because old and new versions serve traffic simultaneously for the entire rollout window, a new version that changed a response field's shape or removed a field a client still depends on breaks that fraction of requests immediately — even while the rollout itself looks completely successful from Kubernetes' point of view (all pods Ready, rollout status showing progress).",
      "If the new version requires a database schema change, that schema must remain fully readable and writable by the still-running old-version pods for the entire time both versions coexist — a migration that isn't backward-compatible causes old pods to start erroring against a data tier that changed out from under them mid-rollout.",
      "If maxUnavailable is set too high (e.g. 50%) for a service with a small replica count, a rollout can accidentally take down a large fraction of real serving capacity even during a completely successful, bug-free release, purely as a mechanical side effect of the rollout's own pacing.",
      "A readiness probe that reports healthy before the application can actually serve real traffic correctly (e.g. a shallow probe that only checks 'the process is up,' not 'its dependencies are reachable and it's actually ready for load') lets the controller proceed to kill old pods before new ones can truly absorb traffic, creating a capacity or error-rate dip that Kubernetes itself never detects as a rollout problem.",
      "A bad new version that passes its readiness probe (because the probe doesn't check the thing that's actually broken) can end up serving 100% of production traffic by the time anyone notices, since the rollout mechanism has no concept of 'is this actually a good version,' only 'did the pod report Ready.'",
    ],
    scalingStrategy:
      "Rolling deployment itself isn't a scaling mechanism — that's the HorizontalPodAutoscaler's job — but its pacing is directly tunable: a conservative maxUnavailable: 0 with maxSurge: 1 guarantees full existing capacity is preserved throughout the rollout, at the cost of briefly needing one extra pod's worth of resources, while a more aggressive setting like maxUnavailable: 25% rolls out faster but briefly reduces available serving capacity during the transition — the right setting depends on whether the service can tolerate a temporary capacity dip in exchange for a faster rollout.",
    securityNotes:
      "New-version pods go through the exact same image scanning and admission control gates as any other deployment before being scheduled. Because old and new versions run concurrently for the rollout's duration, both must independently hold valid, non-expired credentials (service account tokens, mounted secrets) — it's not safe to assume only the newest version's configuration matters, since the old version is still actively serving live traffic the whole time.",
    monitoringNotes:
      "Error rate and latency should be watched segmented by pod (and therefore by version) specifically during the rollout window, not just as an aggregate cluster-wide number — a real regression introduced by the new version can be diluted and hidden inside an aggregate metric while old pods still make up the majority of traffic. kubectl rollout status is the basic operational signal for 'did every pod reach Ready,' but a genuinely safe production rollout also watches application-level health (downstream dependency errors, key business-metric dips) — Kubernetes has no visibility into whether the new version is actually correct, only whether it's technically Ready.",
    costConsiderations:
      "This is the cheapest of the deployment strategies covered here in raw infrastructure terms — at most maxSurge extra pods are ever running temporarily, compared to a full duplicate environment for the entire deployment window (blue-green) or a slower ramp requiring dedicated progressive-delivery tooling (canary). The real cost of rolling deployment is an ongoing engineering-discipline cost, not an infrastructure one: every release has to be designed so its API and database schema changes are backward-compatible across the rollout window, which is a constraint the team has to actively maintain on every single deploy, not a one-time setup cost.",
    recoveryStrategy:
      "kubectl rollout undo (or the equivalent for whatever platform is in use) triggers the exact same rolling mechanism in reverse: previous-version pods are gradually recreated while current (bad) version pods are gradually terminated, respecting the same maxUnavailable/maxSurge gating as the original rollout. This means rollback is not instant — unlike blue-green's switch back to an already-running Blue environment, undoing a rolling deployment takes roughly as long as the original rollout did, since it's mechanically the same gradual process running in the opposite direction — which matters directly when deciding whether rolling deployment is the right strategy for a service that needs a truly immediate rollback capability.",
    relatedConcepts: [
      { label: "Kubernetes Fundamentals", href: "/kubernetes/fundamentals" },
      { label: "CI/CD Fundamentals", href: "/cicd/fundamentals" },
      { label: "Helm Fundamentals", href: "/helm/fundamentals" },
    ],
    interviewQuestions: [
      {
        id: "q-beginner",
        level: "beginner",
        question: "What do maxUnavailable and maxSurge control in a rolling deployment, and why do both exist?",
        answer:
          "maxUnavailable caps how many of the desired total pods can be down/not-yet-ready at any point during the rollout, protecting a floor of serving capacity. maxSurge caps how many extra pods above the desired replica count can be created temporarily to speed the rollout along, controlling a ceiling of extra resource usage. Together they let a team tune the rollout's pace and safety margin — for example, maxUnavailable: 0 with maxSurge: 1 guarantees no drop in existing capacity at the cost of briefly running one extra pod, while allowing some maxUnavailable speeds up the rollout at the cost of temporarily reduced capacity.",
      },
      {
        id: "q-scenario",
        level: "scenario",
        question: "Halfway through a rolling deployment, half your pods are running the new API version and half are still on the old version, and mobile clients using the old app version start getting errors. What's the likely root cause, and how should the release have been designed to avoid it?",
        answer:
          "The likely root cause is that the new API version made a non-backward-compatible change to the response shape or a field's meaning — since old and new versions are both actively serving traffic during a rolling deployment, any client (like an older mobile app version that can't be instantly upgraded) that gets routed to the new-version pods breaks immediately, well before the rollout even finishes. The fix is designing the release itself to be backward-compatible for the duration old and new versions can coexist — additive-only API changes (new fields instead of renamed/removed ones), versioned endpoints, or feature flags — rather than assuming a rolling deployment's gradual pacing provides any safety net against a breaking change; it doesn't, it only controls how many instances are affected at once, not whether the change itself is safe to serve concurrently with the old version.",
      },
    ],
  },
];
