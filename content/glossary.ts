import type { GlossaryTerm } from "./schema";

export const glossaryTerms: GlossaryTerm[] = [
  {
    id: "kernel",
    term: "Kernel",
    definition:
      "The core of the operating system. Manages hardware resources (CPU, memory, devices) and exposes them to user-space programs through system calls.",
    relatedIds: ["shell", "systemd"],
  },
  {
    id: "shell",
    term: "Shell",
    definition:
      "A command interpreter (bash, zsh, sh) that reads commands you type and asks the kernel to execute them.",
    relatedIds: ["kernel"],
  },
  {
    id: "systemd",
    term: "systemd",
    definition:
      "The init system and service manager used by most modern Linux distributions. PID 1 — the first process the kernel starts, responsible for starting every other service.",
    relatedIds: ["kernel"],
  },
  {
    id: "inode",
    term: "Inode",
    definition:
      "A filesystem data structure storing metadata about a file (permissions, owner, size, pointers to data blocks) — everything except its name. A filesystem can run out of inodes even with free disk space.",
  },
  {
    id: "file-descriptor",
    term: "File Descriptor",
    definition:
      "A small integer the kernel uses to reference an open file, socket, or pipe within a process. 0/1/2 are stdin/stdout/stderr by convention.",
  },
  {
    id: "zombie-process",
    term: "Zombie Process",
    definition:
      "A process that has finished executing but still has an entry in the process table because its parent hasn't read its exit status yet.",
  },
  {
    id: "load-average",
    term: "Load Average",
    definition:
      "A rolling average of the number of processes wanting CPU time (running or waiting for a resource) over 1, 5, and 15 minutes.",
  },
  {
    id: "oom-killer",
    term: "OOM Killer",
    definition:
      "The Linux kernel's Out-Of-Memory killer — when the system runs critically low on memory, it selects and kills a process (scored by /proc/*/oom_score) to free memory rather than let the whole system deadlock.",
  },
  {
    id: "cidr",
    term: "CIDR",
    definition:
      "Classless Inter-Domain Routing — a compact notation (e.g. 10.0.0.0/24) for an IP address range, where the number after the slash is the count of fixed prefix bits.",
  },
  {
    id: "mtbf",
    term: "MTBF",
    definition: "Mean Time Between Failures — the average time a system operates before it fails.",
  },
  {
    id: "mttr",
    term: "MTTR",
    definition: "Mean Time To Recovery/Repair — the average time it takes to restore service after a failure.",
  },
  {
    id: "sla",
    term: "SLA",
    definition:
      "Service Level Agreement — a contractual promise about a service's reliability, often with financial or legal consequences if breached.",
    relatedIds: ["slo", "sli"],
  },
  {
    id: "slo",
    term: "SLO",
    definition:
      "Service Level Objective — an internal reliability target (e.g. 99.9% of requests succeed) that's stricter than the SLA, giving buffer before breaching it.",
    relatedIds: ["sla", "sli"],
  },
  {
    id: "sli",
    term: "SLI",
    definition:
      "Service Level Indicator — the actual measured metric (e.g. success rate, latency) used to judge whether an SLO is being met.",
    relatedIds: ["slo", "sla"],
  },
  {
    id: "error-budget",
    term: "Error Budget",
    definition:
      "The amount of unreliability an SLO allows over a time window (100% minus the SLO). Once it's consumed, teams are expected to prioritize reliability work over shipping new features.",
    relatedIds: ["slo", "burn-rate"],
  },
  {
    id: "burn-rate",
    term: "Burn Rate",
    definition:
      "How fast an error budget is being consumed relative to a sustainable pace. A high burn rate (e.g. consuming a month's budget in one hour) demands immediate paging; a slow burn is a ticket, not an incident.",
    relatedIds: ["error-budget"],
  },
  {
    id: "golden-signals",
    term: "Golden Signals",
    definition:
      "The four metrics Google's SRE book says matter most for understanding a service's health: Latency, Traffic, Errors, and Saturation.",
  },
  {
    id: "toil",
    term: "Toil",
    definition:
      "Manual, repetitive, automatable operational work that scales linearly with service growth and carries no lasting value — SRE teams deliberately cap how much of their time goes to it.",
  },
  {
    id: "observability",
    term: "Observability",
    definition:
      "The ability to ask new questions about a system's internal state that weren't anticipated in advance, by combining metrics, logs, and traces — distinct from monitoring, which watches predefined known failure modes.",
  },
  {
    id: "cardinality",
    term: "Cardinality",
    definition:
      "The number of unique label-value combinations a metric can have. Using a high-cardinality value (like a raw user ID) as a metric label can explode a monitoring system's memory usage.",
  },
  {
    id: "promql",
    term: "PromQL",
    definition: "Prometheus's query language for selecting and aggregating time series data.",
  },
  {
    id: "trace",
    term: "Trace",
    definition:
      "The end-to-end record of a single request's journey through a distributed system, made up of multiple spans.",
    relatedIds: ["span"],
  },
  {
    id: "span",
    term: "Span",
    definition:
      "One unit of work within a trace (e.g. one service's handling of a request), with a start time, duration, and parent/child relationship to other spans.",
    relatedIds: ["trace"],
  },
  {
    id: "rpo",
    term: "RPO",
    definition:
      "Recovery Point Objective — the maximum acceptable amount of data loss, measured in time, if a failure happens (e.g. an RPO of 15 minutes means you can lose at most 15 minutes of data).",
    relatedIds: ["rto"],
  },
  {
    id: "rto",
    term: "RTO",
    definition:
      "Recovery Time Objective — the maximum acceptable time to restore service after a failure.",
    relatedIds: ["rpo"],
  },
  {
    id: "iac",
    term: "IaC (Infrastructure as Code)",
    definition:
      "Managing infrastructure through versioned, declarative configuration files (e.g. Terraform, Bicep) instead of manual changes through a console or CLI.",
  },
  {
    id: "idempotent",
    term: "Idempotent",
    definition:
      "An operation that produces the same result no matter how many times it's applied. A key property of good provisioning scripts and API design — re-running it shouldn't cause errors or duplicate side effects.",
  },
  {
    id: "immutable-infrastructure",
    term: "Immutable Infrastructure",
    definition:
      "The practice of never modifying running infrastructure in place — instead, you replace it with a new version built from scratch (a new image, a new VM, a new container), eliminating configuration drift.",
    relatedIds: ["drift"],
  },
  {
    id: "drift",
    term: "Drift (Configuration Drift)",
    definition:
      "When a system's real-world state diverges from what's declared in code (Terraform, GitOps), usually from an untracked manual change.",
  },
  {
    id: "reconciliation-loop",
    term: "Reconciliation Loop",
    definition:
      "A control pattern where a controller continuously compares actual state to desired state and takes action to correct any difference — the core mechanism behind both Kubernetes controllers and GitOps tools like Argo CD.",
  },
  {
    id: "blue-green-deployment",
    term: "Blue-Green Deployment",
    definition:
      "A release strategy running two complete environments (old and new) side by side, switching all traffic instantly from one to the other — giving fast rollback at the cost of double infrastructure during the switch.",
    relatedIds: ["canary-release"],
  },
  {
    id: "canary-release",
    term: "Canary Release",
    definition:
      "A release strategy that ships a new version to a small slice of traffic first, monitors it closely, and only ramps up if it's healthy.",
    relatedIds: ["blue-green-deployment"],
  },
  {
    id: "feature-flag",
    term: "Feature Flag",
    definition:
      "A runtime toggle that turns a piece of functionality on or off without a redeploy — decouples code deployment from feature release.",
  },
  {
    id: "blast-radius",
    term: "Blast Radius",
    definition: "The scope of impact if a given change or failure goes wrong — a core consideration when deciding how risky an action is.",
  },
  {
    id: "postmortem",
    term: "Postmortem",
    definition:
      "A written analysis of an incident — timeline, root cause, impact, and follow-up actions — conducted blamelessly (focused on systems and processes, not individual fault) so people report honestly.",
  },
  {
    id: "circuit-breaker",
    term: "Circuit Breaker",
    definition:
      "A resilience pattern that stops calling a failing downstream dependency after enough errors, failing fast instead of piling up retries against something that's already down.",
  },
  {
    id: "webhook",
    term: "Webhook",
    definition:
      "An HTTP callback — one system automatically sends an HTTP request to another when an event happens (e.g. Git pushes triggering a CI pipeline).",
  },
  {
    id: "reverse-proxy",
    term: "Reverse Proxy",
    definition:
      "A server that sits in front of one or more backend servers and forwards client requests to them, hiding the backends and often handling TLS termination, caching, and load balancing.",
    relatedIds: ["forward-proxy"],
  },
  {
    id: "forward-proxy",
    term: "Forward Proxy",
    definition:
      "A server that sits in front of clients, forwarding their requests outward — the client knows about the proxy but the destination server doesn't know about the original client.",
    relatedIds: ["reverse-proxy"],
  },
  {
    id: "artifact",
    term: "Artifact",
    definition:
      "A built, versioned output of a CI pipeline (a compiled binary, a container image, a zip package) — the same artifact should be promoted unchanged through every environment rather than rebuilt per environment.",
  },
  {
    id: "container-registry",
    term: "Container Registry",
    definition:
      "A storage and distribution service for container images (e.g. Azure Container Registry, Docker Hub) that a container runtime pulls images from.",
  },
  {
    id: "namespace-k8s",
    term: "Namespace (Kubernetes)",
    definition:
      "A way to partition a single Kubernetes cluster into multiple virtual clusters — scoping names, RBAC, and resource quotas — commonly used to separate teams or environments.",
  },
  {
    id: "service-mesh",
    term: "Service Mesh",
    definition:
      "A dedicated infrastructure layer (e.g. Istio, Linkerd) that handles service-to-service traffic concerns — mTLS, retries, traffic splitting, observability — via sidecar proxies, without changing application code.",
  },
  {
    id: "rbac",
    term: "RBAC",
    definition:
      "Role-Based Access Control — granting permissions based on roles (sets of permissions) assigned to users or identities, rather than granting permissions individually.",
  },
  {
    id: "managed-identity",
    term: "Managed Identity",
    definition:
      "An Azure AD identity automatically managed for an Azure resource (like a VM or Function App), letting it authenticate to other Azure services without any credentials stored in code or config.",
  },
  {
    id: "availability-zone",
    term: "Availability Zone",
    definition:
      "A physically separate datacenter (with independent power/cooling/networking) within a cloud region — spreading resources across zones protects against a single datacenter failure.",
  },
  {
    id: "hpa",
    term: "HPA (Horizontal Pod Autoscaler)",
    definition:
      "A Kubernetes controller that automatically adjusts the number of Pod replicas in a Deployment based on observed CPU/memory or custom metrics.",
  },
  {
    id: "pdb",
    term: "PDB (PodDisruptionBudget)",
    definition:
      "A Kubernetes object that limits how many Pods of a set can be voluntarily disrupted at once (e.g. during a node drain), protecting availability during planned maintenance.",
  },
  {
    id: "cni",
    term: "CNI (Container Network Interface)",
    definition:
      "The plugin specification Kubernetes uses to set up Pod networking — assigning IPs and wiring routing — when a Pod is created.",
  },
  {
    id: "tls",
    term: "TLS",
    definition:
      "Transport Layer Security — the protocol that encrypts and authenticates data sent over a network connection (what the 'S' in HTTPS stands for).",
  },
  {
    id: "waf",
    term: "WAF (Web Application Firewall)",
    definition:
      "A layer that inspects HTTP traffic to a web application and blocks common attack patterns (SQL injection, XSS) before they reach the application.",
  },
  {
    id: "vnet",
    term: "VNet (Virtual Network)",
    definition:
      "Azure's software-defined private network — the foundational construct for isolating and controlling traffic between Azure resources.",
  },
  {
    id: "arm",
    term: "ARM (Azure Resource Manager)",
    definition:
      "The control-plane API that every way of managing Azure resources (Portal, CLI, Terraform, Bicep) ultimately calls through — it authenticates, authorizes, and routes requests to the right resource provider.",
  },
  {
    id: "acr",
    term: "ACR (Azure Container Registry)",
    definition: "Azure's managed container registry service for storing and distributing container images.",
    relatedIds: ["container-registry"],
  },
  {
    id: "aks",
    term: "AKS (Azure Kubernetes Service)",
    definition: "Azure's managed Kubernetes offering — Azure runs and maintains the control plane; you manage the worker nodes and workloads.",
  },
  {
    id: "yaml",
    term: "YAML",
    definition:
      "A human-readable data serialization format (\"YAML Ain't Markup Language\") used pervasively for configuration — Kubernetes manifests, CI pipelines, Docker Compose files.",
  },
  {
    id: "api",
    term: "API",
    definition:
      "Application Programming Interface — a defined contract that lets one piece of software request functionality or data from another.",
  },
];
