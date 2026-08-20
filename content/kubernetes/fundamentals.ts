import type { Chapter } from "../schema";
import { kubernetesCommands } from "./commands";

export const kubernetesFundamentals: Chapter = {
  id: "kubernetes-fundamentals",
  slug: "fundamentals",
  categoryId: "kubernetes",
  title: "Kubernetes Fundamentals",
  description:
    "Control plane and node architecture, the reconciliation loop, core objects (Pod through NetworkPolicy), and the ten production failure modes every SRE gets paged for — explained end to end from `kubectl apply` to a running container.",

  summary:
    "Kubernetes is a control system: you declare desired state (how many replicas, which image, which config) and a set of controllers continuously watch the cluster's actual state and drive it toward that desired state — scheduling pods onto nodes, restarting crashed containers, replacing failed nodes' workloads, and routing traffic to healthy replicas. The API server and etcd are the source of truth; the scheduler and kubelet are what turn 'desired state' into 'actual running containers.' Almost every production incident on Kubernetes is really a question of which layer stopped reconciling — and `kubectl describe` plus `kubectl get events` will tell you which one.",

  whyItExists: `**Before Kubernetes (manual VM/container operations):**
- A human (or a fragile shell script) SSH'd into a VM, pulled the new artifact, and restarted the process — deployments were slow, inconsistent between hosts, and hard to roll back.
- Scaling meant provisioning a new VM by hand, installing dependencies, registering it with a load balancer, and hoping the config matched the existing fleet exactly.
- If a process crashed at 3am, nothing restarted it unless you'd separately configured something like a cron watchdog or systemd unit — and if the whole VM died, nothing brought the workload back at all until a human noticed.
- Service discovery was static: hard-coded IPs or hostnames in config files, updated by hand whenever a host was replaced.
- Load balancing meant manually adding/removing backend IPs from an F5/HAProxy/ELB config every time capacity changed.
- Rolling out a new version safely (canary, blue/green) required bespoke scripting per application, usually different per team.

**After Kubernetes (declarative, reconciled state):**
- You declare desired state in YAML (\`replicas: 4\`, \`image: myapp:2.3.1\`) and submit it once; controllers continuously reconcile the cluster toward it — no per-host manual steps.
- Scaling is a one-line change (\`replicas: 8\`) or fully automatic via a HorizontalPodAutoscaler reacting to CPU/memory/custom metrics.
- Self-healing is built in: the kubelet restarts a crashed container automatically, and if an entire node dies, the node controller notices within its heartbeat timeout and the scheduler reschedules that node's pods elsewhere — with zero human involvement.
- Service discovery is automatic and DNS-based: a Service gets a stable virtual IP and a DNS name the moment it's created, and its endpoint list updates automatically as pods come and go.
- Load balancing across healthy pod replicas is handled by kube-proxy (or a service mesh) reacting to Endpoints/EndpointSlice changes in real time — no manual LB config edits.
- Rolling deployments, readiness gating, and rollback are first-class, uniform primitives (\`Deployment\`, \`rollout status\`, \`rollout undo\`) that work the same way for every application on the cluster, instead of one bespoke script per team.

Kubernetes exists because "keep N healthy copies of this app running, reachable, and easy to update, across a fleet of machines that can fail at any time" turned out to be a hard enough problem, common enough across every company, that it was worth solving once as a general-purpose control system rather than reinventing it per team.`,

  simpleExplanation: `**Simple:** Kubernetes is like a restaurant manager who never sleeps. You tell them "I need 4 cooks on the line at all times." If a cook calls in sick, the manager immediately pulls someone from the back to cover — you never have to notice or act. If you say "I need 6 cooks tonight instead of 4," the manager just makes it so. The manager also keeps a delivery-routing board so orders always go to a cook who's actually at their station right now, never to one who just went home.

**Engineer:** Kubernetes is a distributed control system that continuously reconciles observed cluster state toward declared desired state. Desired state lives in etcd, accessed only through the API server; independent controllers (Deployment controller, ReplicaSet controller, node controller, scheduler) each run a watch-loop — observe current state, compute the diff against desired state, take an action to close the gap, repeat — and none of them talk to each other directly. That decoupled, level-triggered reconciliation model (rather than one-shot imperative scripts) is what makes the system self-healing: any component can crash and restart, and it simply resumes reconciling from wherever cluster state currently is.`,

  underTheHood: `Walking through exactly what happens when you run \`kubectl apply -f deployment.yaml\`:

1. **kubectl** reads and parses the YAML, resolves your kubeconfig's current context (which cluster, which user credentials), and serializes the object into a REST request (a POST or PATCH) against the API server's HTTPS endpoint.
2. **Authentication** — the API server verifies who you are, via a client certificate, bearer token, or OIDC token (e.g. Azure AD for AKS). If this fails, you get a 401 immediately and nothing else in this list happens.
3. **Authorization (RBAC)** — the API server checks whether your authenticated identity is allowed to perform this verb (create/update) on this resource (deployments) in this namespace, by evaluating Roles/ClusterRoles bound to you. A 403 here means auth succeeded but you lack permission.
4. **Admission controllers / webhooks** — a chain of built-in and custom logic runs against the object: mutating webhooks can rewrite the object (e.g. injecting a sidecar, defaulting a resource limit), then validating webhooks and built-in validators (e.g. PodSecurity admission) can reject it outright (e.g. "no privileged containers allowed").
5. **Validation** — the API server validates the object against the OpenAPI schema for that resource kind (structural correctness: right field names/types).
6. **Persisted to etcd** — once accepted, the API server writes the object as the new desired state into etcd, its distributed, strongly-consistent key-value store. This is the single source of truth for the entire cluster; the API server itself holds no state of its own.
7. **Deployment controller** (running in kube-controller-manager) is watching the API server for Deployment changes. It notices the new/updated Deployment and creates (or updates) a ReplicaSet object with the new pod template and desired replica count.
8. **ReplicaSet controller** notices the ReplicaSet needs more Pods than currently exist, and creates the missing Pod objects in the API server — but at this point they exist only as etcd records with no assigned node (\`nodeName\` is empty).
9. **Scheduler (kube-scheduler)** watches specifically for Pods with no \`nodeName\`. For each unscheduled pod, it runs a **filtering** phase (which nodes even satisfy the pod's requests, taints/tolerations, affinity rules, port availability) followed by a **scoring** phase (which of the remaining nodes is the "best" fit — spreading, resource balance), then writes a **binding** back to the API server, setting that pod's \`nodeName\`.
10. **kubelet** on the chosen node is independently watching the API server for pods bound to *its* node. The instant it sees the new binding, it begins reconciling: pulling any needed secrets/configmaps, setting up the pod's network namespace (via the CNI plugin), and preparing to start containers.
11. **Container runtime (via the CRI — Container Runtime Interface)** — the kubelet calls out to containerd (or CRI-O) to pull the container image if not already cached locally, then create and start the container(s) inside the pod's namespaces/cgroups.
12. **Status reporting** — the kubelet continuously reports the pod's actual status (container states, readiness/liveness probe results) back through the API server, which persists it into etcd — closing the loop so that \`kubectl get pods\` reflects reality, and so the Deployment/ReplicaSet controllers can see that the desired replica count has now been satisfied (or not, if something failed) and react again if needed.

Every one of those controllers — Deployment, ReplicaSet, scheduler, kubelet — is running this same watch → diff → act loop independently and concurrently, forever. There is no single "deploy" process; there's a chain of small, decoupled reconciliations that happen to produce the effect of a deploy.`,

  architecture: {
    type: "flow",
    direction: "vertical",
    caption: "From `kubectl apply` to a running container — the full control-plane and node request/reconciliation path",
    nodes: [
      {
        id: "kubectl",
        label: "kubectl",
        description:
          "The CLI client. Reads your kubeconfig, resolves the current context/cluster/credentials, and turns a manifest into an HTTPS REST call against the API server. If this step is misconfigured (wrong context), you can accidentally target the wrong cluster entirely — always check `kubectl config current-context` before anything destructive.",
      },
      {
        id: "api-server",
        label: "kube-apiserver",
        description:
          "The only component that talks to etcd directly, and the single front door for every read/write in the cluster — including kubelet and the CLI. It handles authentication, RBAC authorization, admission control (mutating/validating webhooks), and OpenAPI schema validation before persisting anything. If the API server is down, the cluster's currently-running workloads keep running (kubelet and kube-proxy operate independently), but nothing can be scheduled, updated, scaled, or even queried — the cluster is effectively frozen from an operator's point of view.",
      },
      {
        id: "etcd",
        label: "etcd",
        description:
          "A distributed, strongly-consistent key-value store that holds 100% of cluster state — every object, every status field, everything. It is the actual database Kubernetes is built on top of; the API server has no memory of its own. If etcd loses quorum (e.g. 2 of 3 members down), the API server can no longer accept writes (and often not reads either) — this is why etcd backups and running an odd number of replicas across failure domains is one of the most critical pieces of cluster operations.",
      },
      {
        id: "controller-manager",
        label: "kube-controller-manager",
        description:
          "Runs the built-in controllers as independent watch-loops: the Deployment controller (manages ReplicaSets), ReplicaSet controller (manages Pod count), node controller (marks nodes NotReady and evicts their pods after a heartbeat timeout), and others (Job, endpoint, service-account controllers). Each controller only ever compares desired vs. actual state and issues the next corrective action — it never directly commands a node. If this component is down, existing pods keep running, but nothing self-heals: a crashed pod won't be replaced, a dead node's workloads won't be rescheduled.",
      },
      {
        id: "scheduler",
        label: "kube-scheduler",
        description:
          "Watches for Pods that exist in etcd but have no assigned node. For each one, it filters out nodes that can't fit it (insufficient CPU/memory, taints without matching tolerations, node/pod affinity or anti-affinity rules, port conflicts) and then scores the remaining candidates to pick the best one, finally writing a binding back to the API server. If the scheduler is down, already-scheduled pods are unaffected, but any new or rescheduled pod sits in Pending forever — this is one of the two root causes of a stuck-Pending pod (the other being no node actually satisfying the constraints).",
      },
      {
        id: "cloud-controller-manager",
        label: "Cloud Controller Manager",
        description:
          "The pluggable bridge to the underlying cloud provider (Azure, AWS, GCP) — provisions cloud load balancers when you create a Service of type LoadBalancer, manages node lifecycle when a cloud VM is added/removed from the pool, and attaches cloud-managed storage volumes. On managed platforms like AKS this runs as part of the control plane the provider hosts for you; without it, `type: LoadBalancer` Services would never actually get a real external IP.",
      },
      {
        id: "kubelet",
        label: "kubelet (on each worker node)",
        description:
          "The agent running on every node that watches the API server for pods bound to *its* node specifically. It reconciles the node's actual container state toward each pod's spec: pulling images, mounting volumes/configmaps/secrets, running liveness/readiness/startup probes, and restarting containers that fail. It also reports node and pod status back up through the API server. If kubelet on a node stops sending heartbeats, the node controller marks that node NotReady and, after a grace period, evicts and reschedules its pods elsewhere.",
      },
      {
        id: "kube-proxy",
        label: "kube-proxy (on each worker node)",
        description:
          "Watches Services and EndpointSlices, and programs each node's networking rules (iptables or IPVS) so that traffic sent to a Service's stable virtual IP gets load-balanced to one of the currently-healthy backing pods. This is what makes Service networking actually work at the packet level — without kube-proxy (or an equivalent like a service mesh's sidecar), a Service's ClusterIP would resolve in DNS but nothing would actually route traffic to a pod.",
      },
      {
        id: "container-runtime",
        label: "Container Runtime (containerd/CRI-O)",
        description:
          "Invoked by the kubelet through the CRI (Container Runtime Interface) to actually pull images and create/start/stop containers using Linux kernel primitives (namespaces, cgroups). This is the layer where an ImagePullBackOff (can't pull the image), or an OOMKill (cgroup memory limit exceeded) is actually enforced.",
      },
      {
        id: "pod",
        label: "Running Pod",
        description:
          "The end result: one or more containers sharing a network namespace (one IP) and optionally storage volumes, running on a specific node. This is the smallest deployable unit in Kubernetes — you never schedule a bare container, only a pod.",
      },
    ],
  },

  howItWorks: `**Pod** — the smallest deployable unit: one or more containers that share a network namespace (one IP, one port space) and can share storage volumes. Pods exist because a single container is sometimes not the right unit of co-scheduling — a sidecar (log shipper, proxy) needs to live and die with its main container, sharing localhost and a filesystem.

**ReplicaSet** — ensures a specified number of identical pod replicas are running at all times, replacing any that die. It exists to solve "keep exactly N copies running" as a standalone, reusable primitive — but you almost never create one directly.

**Deployment** — manages ReplicaSets on your behalf to provide rolling updates and rollback. It exists because "keep N replicas running" isn't enough — you also need a safe way to change the pod template (new image version) without downtime, and a way to revert instantly if the new version is bad.

**StatefulSet** — like a Deployment, but for workloads that need stable, unique network identities and stable storage per replica (e.g. \`pod-0\`, \`pod-1\` keep their own PersistentVolume and hostname across restarts/rescheduling). It exists because databases and other stateful systems (Kafka, etcd itself, Postgres replicas) break if their identity or storage gets shuffled between arbitrary pods on every restart.

**DaemonSet** — ensures exactly one copy of a pod runs on every (or a selected subset of) node, automatically adding a pod when a new node joins. It exists for node-level infrastructure — log collectors, monitoring agents, CNI/network plugins — where "one per node" is the actual requirement, not "N total."

**Job / CronJob** — a Job runs a pod to completion (not forever) and tracks success/failure, retrying on failure up to a limit; a CronJob runs Jobs on a schedule. They exist because Deployments assume a long-running process — batch work (a migration, a nightly report) needs "run once, confirm success, don't restart on exit 0" semantics instead.

**Service** — a stable virtual IP and DNS name in front of a dynamic, ever-changing set of pod IPs, so nothing else in the cluster ever needs to track individual pod addresses. **ClusterIP** (the default) is only reachable inside the cluster — for internal service-to-service traffic. **NodePort** opens the same port on every node's IP, mainly used for quick access or as a building block under a cloud LoadBalancer. **LoadBalancer** asks the cloud provider (via the Cloud Controller Manager) to provision an actual external load balancer with a public IP routed to the Service.

**Ingress** — a single entry point and set of HTTP(S) routing rules (host/path-based) in front of many Services, so you don't need a separate cloud load balancer (and public IP) per Service. It exists because LoadBalancer-type Services scale poorly (and cost more) once you have dozens of HTTP services — Ingress lets one controller and IP handle L7 routing, TLS termination, and virtual hosting for all of them.

**ConfigMap** — externalizes non-secret configuration (env vars, config files) from the container image, so the same image can run in dev/staging/prod with different config, and config can change without rebuilding the image.

**Secret** — like a ConfigMap but for sensitive values (credentials, tokens, certs), base64-encoded at rest by default (not encrypted unless envelope encryption is explicitly configured) and handled with tighter RBAC and mount semantics — it exists so credentials aren't hard-coded into images or plain ConfigMaps where anyone with read access to the namespace could casually read them.

**Namespace** — a virtual partition within one cluster for scoping names, RBAC, resource quotas, and NetworkPolicies. It exists so multiple teams/environments can share one physical cluster without their resource names colliding or one team's runaway workload starving another's.

**PVC / PV / StorageClass** — a **PersistentVolume (PV)** is a piece of real storage (a cloud disk, NFS share); a **PersistentVolumeClaim (PVC)** is a pod's request for storage matching certain criteria (size, access mode); a **StorageClass** tells the cluster how to dynamically provision a PV on demand when a PVC is created, instead of requiring an admin to pre-create matching volumes by hand. This layered indirection exists so application manifests can request "10Gi of fast SSD storage" portably, without hardcoding a specific cloud disk.

**HorizontalPodAutoscaler (HPA)** — automatically adjusts a Deployment/StatefulSet's replica count based on observed metrics (CPU, memory, or custom/external metrics), closing the loop that would otherwise require a human watching a dashboard and running \`kubectl scale\` by hand.

**PodDisruptionBudget (PDB)** — declares the minimum number/percentage of pods of an app that must remain available during *voluntary* disruptions (node drains, cluster upgrades) — it exists so a node drain or upgrade can't accidentally take an entire application down by evicting all its replicas at once.

**NetworkPolicy** — a firewall for pod-to-pod traffic, expressed as allow-rules based on pod/namespace labels (deny-by-default once any policy selects a pod). It exists because, without it, every pod in a cluster can talk to every other pod on any port by default — NetworkPolicy is how you enforce least-privilege network segmentation (e.g. only the checkout service may talk to the payments database).`,

  realWorldExample: `**Scenario:** An e-commerce platform running on AKS starts seeing a spike in slow and failing checkout requests. Customers report the "Place Order" button spinning for 10+ seconds before timing out. The on-call SRE has to isolate where in the request path the slowdown actually is.

**Request path:** Azure Front Door → Application Gateway → AKS Ingress Controller → Service (checkout) → Pod (checkout) → Database (Postgres, via a separate Service/StatefulSet).

**Isolating the bottleneck, hop by hop:**

1. **Front Door / Application Gateway metrics** — check Azure Monitor for backend response time and 5xx rate at the Application Gateway. If Application Gateway's own latency to its backend (the Ingress controller's Service) is already high, the problem is downstream, not at the edge.
2. **Ingress controller** — \`kubectl logs -n ingress-nginx <ingress-controller-pod> --tail=200\` and check for elevated upstream response times or 502/504 status codes being logged for the checkout host/path. A wave of 504s here points to the backend Service/Pods not responding in time, not the Ingress layer itself.
3. **Service and Endpoints** — \`kubectl get endpoints checkout -n storefront\` to confirm the Service actually has healthy pod IPs registered. An empty or shrunken endpoint list (fewer entries than expected replicas) means pods are failing readiness probes and being pulled out of rotation — check with \`kubectl get pods -n storefront -l app=checkout\` for readiness status.
4. **Pod-level health** — \`kubectl top pods -n storefront -l app=checkout\` to check CPU/memory against configured requests/limits. If pods are pegged at their CPU limit, they're being throttled by the kernel's CFS bandwidth controller — requests queue up inside the pod even though the process "looks" alive, which perfectly matches "slow, not fully down."
5. **Application logs** — \`kubectl logs -n storefront <checkout-pod> --tail=200\` for the actual application's own timing logs — e.g. is the checkout service logging that ITS calls to the database are slow, which would mean the bottleneck is one hop further downstream, not the checkout pod itself.
6. **Database hop** — check the Postgres Service/StatefulSet pods (\`kubectl top pods\`, \`kubectl exec\` in to check active connections and long-running queries) and the managed database's own metrics (Azure Monitor for Azure Database for PostgreSQL) for connection pool exhaustion or lock contention — a very common real root cause: checkout pods scaled up correctly, but they all share a database connection pool that's now maxed out, so most requests queue waiting for a connection rather than the pods themselves being unhealthy.

**Root cause in this incident:** the checkout Deployment had been scaled from 4 to 12 replicas ahead of a flash sale (correctly, via the HPA), but the Postgres connection pool limit had not been raised to match — 12 pods x their per-pod max-connections setting exceeded the database's max_connections, causing new connections (and therefore checkout requests) to queue and eventually time out. The fix was to right-size per-pod connection pool limits (or introduce PgBouncer) relative to replica count, not just add more pods — a textbook example of why "scale the pods" and "the pods can now reach the resource they depend on" are two separate capacity questions.`,

  commands: kubernetesCommands,

  lab: {
    objective:
      "Deploy a small web app behind a Deployment, Service, and Ingress; verify it end to end; then intentionally break it with a bad image tag and practice the exact diagnostic flow used in production.",
    architecture:
      "kubectl → Deployment (2 replicas) → Service (ClusterIP) → Ingress → your browser/curl.",
    prerequisites: [
      "A running Kubernetes cluster (kind, minikube, or a real AKS/EKS/GKE cluster) with kubectl configured against it",
      "An Ingress controller installed (e.g. ingress-nginx) if you want to exercise the Ingress step; the Deployment/Service steps work without one",
    ],
    steps: [
      "Create a Deployment: `kubectl create deployment webapp --image=nginx:1.25 --replicas=2`.",
      "Expose it: `kubectl expose deployment webapp --port=80 --target-port=80 --type=ClusterIP`.",
      "Verify: `kubectl get pods -l app=webapp -o wide` — confirm both pods are Running and Ready, and `kubectl get svc webapp` shows a ClusterIP with endpoints via `kubectl get endpoints webapp`.",
      "Create an Ingress resource routing a host/path to the `webapp` Service, apply it, and confirm `kubectl get ingress webapp` shows an address once the Ingress controller picks it up.",
      "Confirm end-to-end access (via `kubectl port-forward svc/webapp 8080:80` if you don't have external Ingress access) that the app actually responds.",
      "Now break it: `kubectl set image deployment/webapp webapp=nginx:this-tag-does-not-exist` to simulate a bad release.",
      "Diagnose using only the commands from this chapter: `kubectl get pods`, `kubectl describe pod <pod>`, `kubectl get events --sort-by=.lastTimestamp`, `kubectl rollout status deployment/webapp`.",
      "Fix it by rolling back: `kubectl rollout undo deployment/webapp`, then confirm recovery with `kubectl rollout status deployment/webapp` and `kubectl get pods`.",
    ],
    expectedOutput:
      "After the bad image tag, `kubectl get pods` shows the new pods stuck in `ErrImagePull`/`ImagePullBackOff` while old pods (from the previous ReplicaSet) may still be terminating or already gone depending on your rollout strategy's `maxUnavailable`; `kubectl describe pod` and `kubectl get events` both show the exact 'manifest unknown' / 'not found' image pull error. After `rollout undo`, all pods return to Running/Ready on the previous known-good image.",
    challenge:
      "Set the Deployment's rolling update strategy to `maxUnavailable: 0` and `maxSurge: 1` before repeating the bad-image-tag break — observe that this time the bad rollout never takes down any existing capacity at all, because Kubernetes refuses to terminate old pods until enough new ones are confirmed Ready (which never happens here, since the image can't be pulled) — the Deployment simply stalls with old pods still serving traffic.",
    solution:
      "With `maxUnavailable: 0`, the Deployment controller's rolling update logic will not scale down any old ReplicaSet replica until a corresponding new replica is Ready. Since the new pods can never become Ready (bad image), the rollout stalls indefinitely with 100% of old capacity still serving traffic — this is precisely why `maxUnavailable: 0` is recommended for customer-facing services: a broken rollout degrades to 'stuck, but still serving,' not 'partial outage.'",
    interviewTakeaway:
      "The single most valuable habit this lab builds: never jump to `kubectl logs` first when a pod isn't Running. Check `kubectl get pods` (what state is it in), then `kubectl describe pod` and `kubectl get events` (why does the cluster say it's in that state) — `logs` only helps once a container has actually started.",
  },

  troubleshootingScenarios: [
    {
      id: "pod-pending",
      title: "Pod stuck in Pending",
      symptoms: [
        "`kubectl get pods` shows a pod permanently in `Pending` status with 0/1 Ready",
        "No node ever gets assigned (`kubectl get pod -o wide` shows no NODE)",
      ],
      possibleCauses: [
        "No node has enough allocatable CPU/memory to satisfy the pod's resource requests",
        "The pod has a nodeSelector/affinity rule or a toleration requirement that no current node satisfies",
        "A PersistentVolumeClaim the pod depends on is itself unbound (see PVC Pending scenario)",
        "The cluster/namespace ResourceQuota has been exhausted, rejecting the pod's resource requests",
      ],
      commands: [
        "kubectl describe pod <pod> -n <ns>",
        "kubectl get events -n <ns> --sort-by=.lastTimestamp",
        "kubectl describe nodes | grep -A5 Allocated",
        "kubectl get resourcequota -n <ns>",
      ],
      rootCause:
        "The `Events` section of `kubectl describe pod` almost always states the exact reason verbatim, e.g. `0/3 nodes are available: 3 Insufficient memory` or `node(s) didn't match Pod's node affinity/selector`.",
      fix:
        "Either reduce the pod's resource requests to match available capacity, add/resize nodes (or enable cluster autoscaler), relax an overly strict affinity/toleration rule, or raise the namespace's ResourceQuota — whichever the Events message points to.",
      prevention:
        "Set realistic, tested resource requests (not copy-pasted guesses), enable cluster autoscaling so capacity grows with demand, and alert on ResourceQuota utilization before it's fully consumed.",
    },
    {
      id: "crashloopbackoff",
      title: "CrashLoopBackOff",
      symptoms: [
        "`kubectl get pods` shows STATUS `CrashLoopBackOff` with a climbing RESTARTS count",
        "The pod briefly reaches Running before flipping back to a crash state",
      ],
      possibleCauses: [
        "The application itself is crashing on startup (bad config, missing env var, unhandled exception)",
        "A liveness probe is failing and killing an otherwise-healthy-but-slow-starting container",
        "The container's main process exits immediately because it was designed to run in the foreground but the image's entrypoint backgrounds it (so the container thinks it's 'done')",
        "A dependency (database, downstream service) the app hard-fails on startup without isn't reachable yet",
      ],
      commands: [
        "kubectl logs <pod> -n <ns> --previous",
        "kubectl describe pod <pod> -n <ns>",
        "kubectl get pod <pod> -n <ns> -o jsonpath='{.status.containerStatuses[0].lastState.terminated.reason}'",
        "kubectl get events -n <ns> --field-selector involvedObject.name=<pod>",
      ],
      rootCause:
        "`kubectl logs --previous` shows the actual application error from the last crashed instance (current logs are often empty right after a fresh restart); `describe pod`'s `Last State: Terminated, Reason/Exit Code` narrows it to an app crash (non-zero exit) versus a probe kill (Reason: Error with a probe-failure event, or explicitly reason `Killing` in events).",
      fix:
        "Fix the underlying application error shown in `--previous` logs (bad config/env var/dependency), or adjust probe `initialDelaySeconds`/`failureThreshold` if a legitimately slow-starting app is being killed before it's ready, and add an `initContainer` to block on a hard dependency instead of crash-looping against it.",
      prevention:
        "Set liveness probe `initialDelaySeconds` generously above your app's real worst-case startup time, use a startupProbe for slow-starting apps, and fail fast with clear, structured error messages on startup so `--previous` logs are actually useful.",
    },
    {
      id: "imagepullbackoff",
      title: "ImagePullBackOff",
      symptoms: [
        "`kubectl get pods` shows STATUS `ImagePullBackOff` or `ErrImagePull`",
        "Pod never reaches Running; 0/1 Ready indefinitely",
      ],
      possibleCauses: [
        "The image tag or repository name in the manifest is misspelled or doesn't exist",
        "The image is in a private registry and the pod/node has no (or expired) imagePullSecrets credentials",
        "The node can't reach the registry over the network (firewall, DNS, private endpoint misconfiguration)",
        "Registry rate limiting (e.g. Docker Hub anonymous pull limits) is throttling pulls",
      ],
      commands: [
        "kubectl describe pod <pod> -n <ns>",
        "kubectl get events -n <ns> --sort-by=.lastTimestamp",
        "kubectl get pod <pod> -o jsonpath='{.spec.containers[*].image}'",
        "kubectl get secret <imagePullSecret> -n <ns> -o yaml",
      ],
      rootCause:
        "`describe pod` Events show the exact failure string, e.g. `manifest unknown` (bad tag/repo), `unauthorized`/`401` (missing or expired pull secret), or a network timeout (connectivity to the registry).",
      fix:
        "Correct the image reference, create or refresh the `imagePullSecret` (and reference it in the pod spec or the namespace's default service account), or fix network/DNS/firewall rules to the registry — matching whichever specific error Events reported.",
      prevention:
        "Pin image tags precisely (never rely on a tag you haven't verified exists), automate imagePullSecret rotation before expiry, and add a CI pre-deploy check that the image actually exists in the target registry before applying the manifest.",
    },
    {
      id: "service-not-reachable",
      title: "Service not reachable",
      symptoms: [
        "Other pods (or external clients through Ingress) get connection refused/timeout hitting a Service",
        "The Service object exists and looks correctly configured in YAML",
      ],
      possibleCauses: [
        "The Service's selector doesn't actually match any pod's labels (typo, or labels changed after the Service was created)",
        "Matching pods exist but are failing readiness probes, so they're excluded from Endpoints",
        "Wrong `targetPort` (Service forwards to a port the container isn't actually listening on)",
        "A NetworkPolicy is blocking traffic between the caller and this Service's pods",
      ],
      commands: [
        "kubectl get endpoints <svc> -n <ns>",
        "kubectl describe svc <svc> -n <ns>",
        "kubectl get pods -n <ns> --show-labels",
        "kubectl exec -it <caller-pod> -- curl -v <svc>.<ns>.svc.cluster.local:<port>",
      ],
      rootCause:
        "An empty `kubectl get endpoints <svc>` output is the single most diagnostic signal — it means the Service's selector matches zero Ready pods, whether due to a label mismatch or failing readiness probes; compare the Service's `selector` against `kubectl get pods --show-labels` directly.",
      fix:
        "Correct the label mismatch (fix either the Service selector or the pod template's labels), fix whatever is failing the readiness probe, correct `targetPort` to match the container's actual listening port, or add a NetworkPolicy allow-rule for the caller.",
      prevention:
        "Use the same label-generation convention (e.g. Helm's standard `app.kubernetes.io/name` labels) everywhere so selectors can't silently drift from pod templates, and always test a new Service with `kubectl get endpoints` immediately after creating it.",
    },
    {
      id: "ingress-502",
      title: "Ingress returning 502",
      symptoms: [
        "External requests through the Ingress return `502 Bad Gateway`",
        "The Ingress resource shows an assigned address and looks correctly routed",
      ],
      possibleCauses: [
        "The backing Service has no healthy Endpoints (same root causes as the Service-not-reachable scenario)",
        "The Ingress controller's upstream timeout is shorter than the backend's actual response time",
        "TLS/SSL misconfiguration between the Ingress controller and the backend (e.g. backend expects HTTPS but Ingress is sending plain HTTP, or vice versa)",
        "The Ingress controller pod itself is unhealthy or under resource pressure",
      ],
      commands: [
        "kubectl get endpoints <backend-svc> -n <ns>",
        "kubectl logs -n ingress-nginx <ingress-controller-pod> --tail=200",
        "kubectl describe ingress <ingress-name> -n <ns>",
        "kubectl top pods -n ingress-nginx",
      ],
      rootCause:
        "The Ingress controller's own access/error logs almost always show which upstream it tried to reach and why the connection/response failed (connection refused = no healthy endpoints; upstream timed out = backend too slow; SSL handshake failure = protocol mismatch).",
      fix:
        "If Endpoints are empty, fix the underlying Service/pod issue; if it's a timeout, raise the Ingress controller's proxy-read-timeout annotation (and separately investigate why the backend is slow); if it's a TLS mismatch, align the Ingress backend-protocol annotation with what the Service/pod actually serves.",
      prevention:
        "Set Ingress controller timeouts deliberately based on the backend's realistic p99 latency (not the default), and alert on Ingress-controller-reported 5xx rate directly, since it surfaces backend problems faster than most application-level dashboards.",
    },
    {
      id: "pod-oomkilled",
      title: "Pod OOMKilled",
      symptoms: [
        "`kubectl get pods` shows a container restarting with `Reason: OOMKilled`",
        "The app appears to crash under load or after running for a while, with no application-level error logged",
      ],
      possibleCauses: [
        "The container's memory limit is set too low for the application's real working-set size",
        "A memory leak in the application grows usage until it hits the limit",
        "A traffic/data-size spike temporarily pushes memory usage above an otherwise-adequate limit",
        "No memory limit was set at the namespace/LimitRange level and the container's own request/limit was left at a wildly optimistic default",
      ],
      commands: [
        "kubectl describe pod <pod> -n <ns>",
        "kubectl get pod <pod> -o jsonpath='{.status.containerStatuses[0].lastState.terminated}'",
        "kubectl top pod <pod> -n <ns> --containers",
        "kubectl logs <pod> -n <ns> --previous",
      ],
      rootCause:
        "`describe pod` shows `Last State: Terminated, Reason: OOMKilled` — this is the kernel cgroup OOM killer terminating the container the instant it exceeds its memory limit, not a graceful application shutdown, which is why there's usually no corresponding application error log.",
      fix:
        "Raise the memory limit to a value based on actual observed usage (via `kubectl top` and historical metrics) if the limit was simply too tight, or fix an actual memory leak if usage climbs unboundedly over time rather than settling at a stable higher plateau.",
      prevention:
        "Set memory requests/limits from real profiling data (load-test and observe, don't guess), alert on memory usage approaching the limit well before it's hit, and treat a slow, steady climb in memory usage over days as a leak signal worth investigating proactively.",
    },
    {
      id: "node-notready",
      title: "Node NotReady",
      symptoms: [
        "`kubectl get nodes` shows a node's STATUS as `NotReady`",
        "Pods that were running on that node are eventually rescheduled elsewhere (after a delay)",
      ],
      possibleCauses: [
        "The kubelet process on the node crashed or stopped sending heartbeats",
        "Network partition between that node and the control plane (API server unreachable from the node, or vice versa)",
        "The node ran out of disk space, entering a disk-pressure condition that also affects its readiness",
        "The underlying VM/host had a hardware or hypervisor-level failure",
      ],
      commands: [
        "kubectl describe node <node>",
        "kubectl get events --field-selector involvedObject.name=<node>",
        "kubectl get pods -o wide --field-selector spec.nodeName=<node>",
      ],
      rootCause:
        "`kubectl describe node` shows Conditions (Ready, MemoryPressure, DiskPressure, PIDPressure, NetworkUnavailable) with timestamps and reasons — a Ready condition stuck at `Unknown` (rather than `False`) usually means the control plane simply stopped hearing from the kubelet (network/process issue), while an explicit DiskPressure/MemoryPressure condition points to resource exhaustion on the node itself.",
      fix:
        "Restart the kubelet/investigate the node's OS-level health directly (SSH/cloud console) if reachable; if it's an unrecoverable underlying VM issue, cordon and drain it and let the cluster (or cluster autoscaler) replace it with a fresh node.",
      prevention:
        "Enable cluster autoscaler / node auto-repair on managed platforms (AKS/EKS/GKE all offer this) so unhealthy nodes are automatically replaced, and monitor node disk usage (container image/log growth) proactively so DiskPressure never triggers in the first place.",
    },
    {
      id: "pvc-pending",
      title: "PVC Pending",
      symptoms: [
        "`kubectl get pvc` shows a PersistentVolumeClaim stuck in `Pending`",
        "Any pod that mounts it is therefore also stuck in `Pending` or `ContainerCreating`",
      ],
      possibleCauses: [
        "The referenced StorageClass doesn't exist or has a typo",
        "The StorageClass's provisioner can't satisfy the request (e.g. requested size exceeds a quota, or the requested access mode isn't supported by the underlying storage type)",
        "No matching pre-provisioned PersistentVolume exists and dynamic provisioning isn't configured (no default StorageClass)",
        "The cloud provider's disk quota for the subscription/account has been exhausted",
      ],
      commands: [
        "kubectl describe pvc <pvc-name> -n <ns>",
        "kubectl get storageclass",
        "kubectl get events -n <ns> --field-selector involvedObject.name=<pvc-name>",
      ],
      rootCause:
        "`kubectl describe pvc` Events show the provisioner's actual rejection reason, e.g. `storageclass.storage.k8s.io \"fast-ssd\" not found` or a cloud API error like a quota-exceeded response from the disk provisioning API.",
      fix:
        "Correct the StorageClass name referenced in the PVC, create/fix the StorageClass definition, request an access mode the underlying storage type actually supports (e.g. don't request ReadWriteMany on a disk type that only supports ReadWriteOnce), or raise the cloud provider's disk quota.",
      prevention:
        "Standardize on a small, well-tested set of StorageClasses per cluster with clear naming, set a sensible default StorageClass, and monitor cloud disk quota utilization the same way you'd monitor compute quota.",
    },
    {
      id: "coredns-failure",
      title: "DNS resolution failure (CoreDNS)",
      symptoms: [
        "Pods intermittently or consistently fail to resolve internal Service names or external hostnames",
        "Errors like `could not resolve host` or `Temporary failure in name resolution` inside application logs",
      ],
      possibleCauses: [
        "CoreDNS pods are crashing, under-resourced, or reduced to too few replicas for cluster query volume",
        "A pod's `/etc/resolv.conf` or `dnsPolicy` is misconfigured (e.g. `dnsPolicy: Default` inheriting the node's resolver instead of `ClusterFirst`)",
        "Upstream DNS forwarding (for external domain lookups) is misconfigured or the upstream resolver is unreachable",
        "The `kube-dns` Service itself has no healthy CoreDNS endpoints",
      ],
      commands: [
        "kubectl get pods -n kube-system -l k8s-app=kube-dns",
        "kubectl logs -n kube-system -l k8s-app=kube-dns --tail=100",
        "kubectl exec -it <pod> -- nslookup kubernetes.default",
        "kubectl get endpoints kube-dns -n kube-system",
      ],
      rootCause:
        "Confirm first whether CoreDNS itself is healthy (`get pods`/`get endpoints` in kube-system) versus the calling pod's own DNS config (`cat /etc/resolv.conf` inside the pod) — a common false alarm is one misconfigured pod with a bad `dnsPolicy`, not cluster-wide DNS actually being down.",
      fix:
        "Restart/scale up CoreDNS if it's crash-looping or overloaded (check its own CPU/memory via `kubectl top`), fix the affected pod's `dnsPolicy`/`dnsConfig`, or correct CoreDNS's `Corefile` forward configuration for external domain resolution.",
      prevention:
        "Run CoreDNS with at least 2 replicas and a PodDisruptionBudget so it survives node drains, set resource requests based on real query volume (CoreDNS CPU usage scales with query rate), and add cluster-level DNS latency/error-rate alerting since a CoreDNS problem silently degrades nearly everything.",
    },
    {
      id: "high-cpu-throttling",
      title: "High CPU (throttling due to CPU limits or a runaway process)",
      symptoms: [
        "The application feels slow (high latency) even though the pod is Running and Ready",
        "`kubectl top pod` shows CPU usage pinned at (or just under) the container's CPU limit",
      ],
      possibleCauses: [
        "The container's CPU limit is set too low for real load, causing the kernel's CFS bandwidth controller to throttle it even though usage never technically 'exceeds' 100% of the limit over a full period",
        "A genuine runaway process/thread inside the container (infinite loop, retry storm, unbounded batch job) consuming CPU disproportionately",
        "A missing or mis-tuned HPA means replica count isn't reacting to real demand, so each existing pod is overloaded",
        "Noisy-neighbor contention on a node without CPU limits properly enforcing isolation between workloads",
      ],
      commands: [
        "kubectl top pod <pod> -n <ns> --containers",
        "kubectl describe pod <pod> -n <ns> | grep -A3 Limits",
        "kubectl exec -it <pod> -- cat /sys/fs/cgroup/cpu.stat",
        "kubectl get hpa -n <ns>",
      ],
      rootCause:
        "`cat /sys/fs/cgroup/cpu.stat` inside the container shows `nr_throttled` and `throttled_usec` directly — a high and climbing throttled count while `kubectl top` shows usage near the limit is definitive proof of CPU-limit throttling, as distinct from the process simply needing more CPU than any limit could reasonably provide (a real runaway/inefficient workload).",
      fix:
        "Raise the CPU limit (or remove it and rely on requests + node-level capacity, depending on your isolation requirements) if throttling is the cause; if it's a genuine runaway process, fix the application bug (infinite retry loop, inefficient algorithm) directly; if it's demand-driven, tune or add an HPA.",
      prevention:
        "Set CPU limits based on observed p95/p99 usage with headroom (or deliberately omit limits for latency-sensitive workloads and rely on requests + Guaranteed QoS instead), and alert on cgroup throttling metrics directly rather than only on raw CPU percentage, since throttling can occur well below 100% utilization.",
    },
  ],

  commonMistakes: [
    "Deploying containers with no CPU/memory `requests`/`limits` at all — the scheduler can't make sensible placement decisions, and a single runaway pod can starve every other workload on its node.",
    "Skipping readiness and liveness probes — without a readiness probe, a Service sends traffic to a pod before it's actually able to handle it; without a liveness probe, a wedged-but-still-running process never gets restarted.",
    "Using the `latest` tag (or no tag) in production manifests — deployments become non-reproducible, rollbacks can silently re-pull a different image than what was actually running before, and `imagePullPolicy` behavior becomes inconsistent.",
    "Storing credentials in a plain ConfigMap instead of a Secret — ConfigMaps have no expectation of confidentiality and are commonly readable by anyone with basic namespace read access.",
    "Never defining a PodDisruptionBudget for customer-facing services — a routine node drain or cluster upgrade can then evict every replica of an application at once, causing a full outage during what should have been a non-event.",
    "Ignoring `kubectl get events` during an investigation and going straight to application logs — many failures (scheduling, admission, probe kills, evictions) are visible only in Events, never in the application's own log output.",
  ],

  bestPractices: [
    "Always set both requests and limits (or at minimum requests) based on real observed usage, and revisit them after load testing rather than treating initial values as permanent.",
    "Define readiness, liveness, and (for slow-starting apps) startup probes on every workload, and tune their timing to the application's real startup and recovery characteristics.",
    "Pin exact image tags (ideally by digest) in every environment, and let CI/CD, not `latest`, be the only thing that changes what version is running.",
    "Use Secrets (and ideally an external secrets manager integration) for anything sensitive, and restrict who can `kubectl get secret` via RBAC.",
    "Attach a PodDisruptionBudget to every customer-facing Deployment/StatefulSet so voluntary disruptions (drains, upgrades) can't take out all replicas simultaneously.",
    "Make `kubectl get events --sort-by=.lastTimestamp` a reflexive first step in any investigation, before `logs` or `exec` — it's cheap, fast, and often names the exact cause immediately.",
  ],

  comparisons: [
    {
      id: "deployment-vs-statefulset",
      title: "Deployment vs StatefulSet",
      columns: ["Deployment", "StatefulSet"],
      rows: [
        {
          aspect: "Pod identity",
          values: [
            "Interchangeable — pods get random suffixes (e.g. `web-7f8b9c-abcde`) and any replica can be replaced by any other",
            "Stable, ordered identity — pods are named predictably (`web-0`, `web-1`, ...) and keep that same identity across restarts/rescheduling",
          ],
        },
        {
          aspect: "Storage",
          values: [
            "If a PVC is used, it's typically shared or recreated fresh — no guarantee a specific pod always gets the same volume back",
            "Each replica gets its own PersistentVolumeClaim, created from a `volumeClaimTemplate`, that follows that specific ordinal pod wherever it's rescheduled",
          ],
        },
        {
          aspect: "Scaling / startup order",
          values: [
            "All replicas are equivalent and can start/stop in any order, in parallel",
            "Pods are created, scaled, and terminated in strict ordinal sequence (0, then 1, then 2...) by default — important for clustered systems with join/bootstrap ordering requirements",
          ],
        },
        {
          aspect: "Networking",
          values: [
            "A single Service load-balances across all replicas interchangeably",
            "Typically paired with a headless Service so each pod also gets its own stable DNS name (`web-0.web.svc.cluster.local`)",
          ],
        },
        {
          aspect: "Typical use case",
          values: [
            "Stateless web apps, APIs, workers — anything where any replica can serve any request",
            "Databases, message queues, and other clustered stateful systems (Postgres replicas, Kafka brokers, Elasticsearch nodes) that need stable identity and per-replica storage",
          ],
        },
      ],
    },
    {
      id: "docker-vs-kubernetes",
      title: "Docker vs Kubernetes",
      columns: ["Docker", "Kubernetes"],
      rows: [
        {
          aspect: "What it is",
          values: [
            "A container runtime and tooling for building images and running individual containers on one machine",
            "An orchestrator that schedules, runs, heals, scales, and network-connects many containers across a fleet of machines",
          ],
        },
        {
          aspect: "Scope",
          values: [
            "Single-host — Docker on its own has no concept of multiple machines working together",
            "Multi-node by design — the whole point is coordinating containers across a cluster",
          ],
        },
        {
          aspect: "Self-healing",
          values: [
            "None built in — if a container crashes, nothing restarts it unless you script that yourself",
            "Controllers continuously reconcile actual state to desired state — a crashed pod is automatically restarted",
          ],
        },
        {
          aspect: "Relationship",
          values: [
            "Kubernetes doesn't replace Docker — it schedules and manages containers, which still need a container runtime (historically dockerd, now typically containerd) underneath to actually run",
            "Kubernetes is the layer on top that decides where and how many containers run, and keeps them running",
          ],
        },
      ],
    },
    {
      id: "configmap-vs-secret",
      title: "ConfigMap vs Secret",
      columns: ["ConfigMap", "Secret"],
      rows: [
        {
          aspect: "Intended content",
          values: [
            "Non-sensitive configuration — feature flags, URLs, log levels",
            "Sensitive data — passwords, API keys, certificates, tokens",
          ],
        },
        {
          aspect: "Storage in etcd",
          values: [
            "Stored as plain text, same as any other object",
            "Base64-encoded by default (NOT encrypted — base64 is trivially reversible) unless encryption-at-rest is explicitly enabled on the cluster",
          ],
        },
        {
          aspect: "Common mistake",
          values: [
            "Rarely an issue — it's meant to be visible",
            "Assuming base64 encoding means the value is protected — anyone with read access to Secrets in that namespace can trivially decode it",
          ],
        },
        {
          aspect: "Production recommendation",
          values: [
            "Fine to use directly for real config",
            "Best paired with a real secrets manager (Azure Key Vault via the CSI driver) rather than relying on the base64 Secret object as the actual security boundary",
          ],
        },
      ],
    },
  ],

  relatedConcepts: [
    { label: "Helm", href: "/helm" },
    { label: "Terraform", href: "/terraform" },
    { label: "Azure", href: "/azure" },
    { label: "Monitoring", href: "/monitoring" },
    { label: "Docker Fundamentals", href: "/docker/fundamentals" },
  ],

  interviewQuestions: [
    {
      id: "q-beginner",
      level: "beginner",
      question: "What is the difference between a Pod, a ReplicaSet, and a Deployment?",
      answer:
        "A Pod is the smallest deployable unit (one or more co-located containers). A ReplicaSet ensures a specified number of identical Pod replicas are running, replacing any that die. A Deployment manages ReplicaSets on your behalf to provide rolling updates and rollback — in practice you almost always create a Deployment and let it manage the ReplicaSet and Pods underneath it.",
    },
    {
      id: "q-intermediate",
      level: "intermediate",
      question: "What's the difference between a ClusterIP, NodePort, and LoadBalancer Service, and when would you use each?",
      answer:
        "ClusterIP (the default) is only reachable from inside the cluster and is used for internal service-to-service traffic. NodePort opens the same fixed port on every node's IP, mainly used for quick/dev access or as a building block under other mechanisms. LoadBalancer asks the cloud provider (via the Cloud Controller Manager) to provision a real external load balancer with a public IP — used for directly internet-facing Services, though in practice most HTTP traffic goes through a single Ingress instead of one LoadBalancer Service per app.",
    },
    {
      id: "q-advanced",
      level: "advanced",
      question: "Walk through exactly what happens between `kubectl apply -f deployment.yaml` and a container actually running.",
      answer:
        "kubectl sends the manifest to the API server, which authenticates the caller, authorizes the action via RBAC, runs it through mutating/validating admission webhooks, validates it against the OpenAPI schema, and persists it to etcd. The Deployment controller notices the change and creates/updates a ReplicaSet; the ReplicaSet controller creates Pod objects (initially unscheduled). The scheduler filters and scores nodes and binds each Pod to a node. The kubelet on that node sees the binding, pulls the image and sets up the pod's network namespace, and calls the container runtime (via the CRI) to start the container. The kubelet then reports status back through the API server into etcd, closing the loop.",
    },
    {
      id: "q-scenario",
      level: "scenario",
      question: "A pod is stuck in CrashLoopBackOff and `kubectl logs` shows nothing useful. What do you do?",
      answer:
        "Run `kubectl logs <pod> --previous` to read the logs from the last terminated instance, since the current instance may have just restarted and hasn't produced output yet. Cross-check `kubectl describe pod` for the `Last State: Terminated` reason and exit code (application crash vs. `OOMKilled` vs. a probe-triggered kill) and `kubectl get events` for any probe-failure events — the combination of these three almost always identifies whether it's an application bug, a resource limit, or a misconfigured probe.",
    },
    {
      id: "q-architecture",
      level: "architecture",
      question: "Why does Kubernetes split responsibility across so many independent controllers (Deployment controller, ReplicaSet controller, scheduler, kubelet) instead of one component doing it all?",
      answer:
        "Each controller runs an independent watch → diff → act loop against the API server/etcd, with no direct communication between controllers. This decoupling means any single component can crash, restart, or be temporarily unavailable without the others breaking — each simply resumes reconciling from whatever state etcd currently reflects. It also means new controllers (custom controllers/operators) can be added without modifying existing ones, since they all just watch and act on shared state through the same API — this is the extensibility model behind CRDs and the entire operator pattern.",
    },
    {
      id: "q-senior",
      level: "senior",
      question: "You're designing the capacity and reliability posture for a customer-facing service on Kubernetes. What do you put in place beyond just 'set some replicas'?",
      answer:
        "Set resource requests/limits from real observed usage data, define readiness/liveness/startup probes tuned to actual startup and failure behavior, attach a PodDisruptionBudget so voluntary disruptions can't take out all replicas at once, configure an HPA (or equivalent) so replica count tracks real demand rather than a static guess, ensure the service's downstream dependencies (database connection pools, rate limits) are sized to scale with replica count rather than being fixed, and make sure alerting covers cgroup-level signals (CPU throttling, OOMKills) in addition to basic uptime — because most real incidents are capacity mismatches between layers, not a single component being simply 'down.'",
    },
  ],

  quickRecall: `kubectl apply request/reconciliation chain:

kubectl (auth via kubeconfig)
      ↓
API Server — authn → RBAC authz → admission webhooks → schema validation
      ↓
etcd — persisted as new desired state (single source of truth)
      ↓
Deployment controller → creates/updates ReplicaSet
      ↓
ReplicaSet controller → creates Pod objects (unscheduled)
      ↓
Scheduler — filter nodes → score nodes → bind pod to node
      ↓
kubelet (on that node) → pulls image, sets up pod network, starts container via CRI
      ↓
Container Runtime (containerd/CRI-O) — actually runs the container
      ↓
kubelet reports status → API server → etcd (loop closes)

kube-proxy (every node): programs iptables/IPVS so Service ClusterIPs route to healthy pod Endpoints.

Troubleshooting cheat sheet:
- Pending          -> describe pod / describe nodes / get resourcequota  (no node fits: CPU/mem/affinity/PVC)
- CrashLoopBackOff  -> logs --previous / describe pod (app crash vs probe kill vs OOMKilled)
- ImagePullBackOff  -> describe pod / get events (bad tag, missing imagePullSecret, registry unreachable)
- Service unreachable -> get endpoints (empty = selector mismatch or failing readiness)
- Ingress 502       -> get endpoints on backend svc / ingress controller logs (timeout vs no endpoints vs TLS mismatch)
- OOMKilled         -> describe pod (Reason: OOMKilled) / kubectl top --containers
- Node NotReady     -> describe node Conditions (Ready/DiskPressure/MemoryPressure) / get events on node
- PVC Pending       -> describe pvc / get storageclass (missing SC, quota, unsupported access mode)
- DNS failure        -> get pods -n kube-system -l k8s-app=kube-dns / nslookup from a pod / check dnsPolicy
- CPU throttling    -> top pod --containers / cat /sys/fs/cgroup/cpu.stat (nr_throttled) / check HPA`,

  selfCheck: [
    {
      id: "sc-1",
      question: "A Deployment has an HPA attached, and someone also runs `kubectl scale --replicas=10` on it. What happens?",
      options: [
        {
          text: "The replica count stays at 10 permanently, since manual scale commands always override the HPA",
          correct: false,
          explanation: "Incorrect — the HPA is a controller that continuously reconciles the replica count on its own schedule; it doesn't permanently defer to a one-time manual command.",
        },
        {
          text: "The HPA will reset the replica count on its next reconcile loop based on the metrics it's tracking, effectively overriding the manual change",
          correct: true,
          explanation: "Correct — the HPA continuously watches its target metric and writes its own computed replica count to the Deployment, so a manual `kubectl scale` is only in effect until the HPA's next reconciliation.",
        },
        {
          text: "The `kubectl scale` command will be rejected by the API server because an HPA already targets that Deployment",
          correct: false,
          explanation: "Incorrect — the API server has no built-in conflict protection between manual scaling and an HPA; the command succeeds, it's just quickly overwritten by the HPA's next reconcile.",
        },
      ],
    },
    {
      id: "sc-2",
      question: "`kubectl get endpoints my-service` returns an empty list even though the Service and matching Deployment both exist. What does this most directly tell you?",
      options: [
        {
          text: "The Service's selector matches zero currently-Ready pods — either a label mismatch or all matching pods are failing readiness probes",
          correct: true,
          explanation: "Correct — Endpoints/EndpointSlices are populated only from pods that match the Service's selector AND are currently Ready; an empty list points straight at one of those two causes.",
        },
        {
          text: "The cluster's DNS (CoreDNS) is down",
          correct: false,
          explanation: "Incorrect — Endpoints are unrelated to DNS resolution; a DNS problem would prevent the Service *name* from resolving at all, not show up as an empty endpoints list for a resolvable Service.",
        },
        {
          text: "The Service's `type` field is set incorrectly (e.g. ClusterIP instead of LoadBalancer)",
          correct: false,
          explanation: "Incorrect — Service type controls how the Service is exposed externally, not whether it has any healthy backing pods; endpoints are populated the same way regardless of type.",
        },
      ],
    },
    {
      id: "sc-3",
      question: "Inside a container, `cat /sys/fs/cgroup/cpu.stat` shows a high and climbing `nr_throttled` value while `kubectl top pod` shows usage sitting just under the container's CPU limit. What does this indicate?",
      options: [
        {
          text: "The container is being throttled by the kernel's CFS bandwidth controller because its CPU limit is too tight for its real workload, even though it never technically exceeds 100% over a full period",
          correct: true,
          explanation: "Correct — this is exactly the signature of CPU-limit throttling: usage looks bounded from the outside, but the cgroup is repeatedly hitting its allotted CPU quota within each scheduling period and getting paused, adding latency.",
        },
        {
          text: "The node itself is out of memory and is about to OOMKill the pod",
          correct: false,
          explanation: "Incorrect — `nr_throttled` in `cpu.stat` is a CPU-bandwidth-controller counter, unrelated to memory pressure; an OOMKill would show up in the pod's terminated-reason status, not this file.",
        },
        {
          text: "The pod's liveness probe is misconfigured and repeatedly restarting the container",
          correct: false,
          explanation: "Incorrect — a probe-triggered restart would show up as an increasing RESTARTS count and a Terminated/Killing event, not as a climbing CPU throttle counter inside a still-running container.",
        },
      ],
    },
  ],

  flashcards: [
    {
      id: "fc-1",
      front: "What are the three phases the scheduler runs to place a pod on a node?",
      back: "Filtering (eliminate nodes that can't fit the pod at all — insufficient resources, taints without tolerations, affinity rules, port conflicts), scoring (rank the remaining nodes by fit), and binding (write the chosen node's name back to the pod object via the API server).",
    },
    {
      id: "fc-2",
      front: "Why does `kubectl logs` sometimes show nothing useful for a CrashLoopBackOff pod?",
      back: "Because the current container instance may have just restarted and hasn't logged anything yet — the crash you care about happened in the previous instance. Use `kubectl logs --previous` to read that instance's output.",
    },
    {
      id: "fc-3",
      front: "What is the practical difference between a Deployment and a StatefulSet?",
      back: "A Deployment treats all pod replicas as interchangeable (random names, no guaranteed storage continuity). A StatefulSet gives each replica a stable, ordered identity (pod-0, pod-1...) and its own persistent volume that follows it across rescheduling — needed for databases and other clustered stateful systems.",
    },
    {
      id: "fc-4",
      front: "What does an empty `kubectl get endpoints <service>` output mean?",
      back: "The Service's label selector currently matches zero Ready pods — either no pod has matching labels, or matching pods exist but are failing their readiness probe and have been excluded from the Endpoints/EndpointSlice.",
    },
    {
      id: "fc-5",
      front: "What is the difference between a liveness probe and a readiness probe?",
      back: "A liveness probe determines whether the container should be restarted (it's wedged/unhealthy); a readiness probe determines whether the pod should currently receive traffic from a Service, without necessarily restarting the container — a pod can be alive but not ready (e.g. still warming up a cache).",
    },
    {
      id: "fc-6",
      front: "Why can a container be OOMKilled even though `kubectl top` shows memory usage 'only' close to, not clearly over, its limit?",
      back: "The kernel's cgroup OOM killer can trigger on any instant where allocation would exceed the limit, even briefly — `kubectl top` samples periodically and can miss a short spike that was enough to trigger the kill at the moment it happened.",
    },
  ],
};
