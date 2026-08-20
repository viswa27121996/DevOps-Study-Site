import type { Chapter } from "../schema";

export const kubernetesNetworkingStorage: Chapter = {
  id: "kubernetes-networking-storage",
  slug: "networking-storage",
  categoryId: "kubernetes",
  title: "Kubernetes Networking & Storage",
  description:
    "Deep mechanics of how Pod-to-Pod traffic, Service discovery, Ingress routing, and NetworkPolicy actually work at the packet and DNS level — plus the full storage provisioning chain from PVC to a real cloud disk, access mode gotchas, and the incidents that show up when either layer is misunderstood.",

  summary:
    "Networking and storage are the two abstractions that let ephemeral, constantly-rescheduled Pods behave like a stable, reachable, stateful system. On the networking side: every Pod gets its own real IP via the CNI plugin, Services give that churning set of Pod IPs one stable virtual address that kube-proxy transparently load-balances traffic across, CoreDNS is what turns a Service name into that virtual address, Ingress adds a single Layer-7 entry point for host/path-based HTTP routing, and NetworkPolicy is the (opt-in, enforcement-dependent) firewall between Pods. On the storage side: a StorageClass is a provisioning template, a PersistentVolumeClaim is a request against that template, a PersistentVolume is the resulting bound storage object, and a CSI driver is what actually creates, attaches, and mounts a real cloud disk (or file share) underneath all of that — with access mode (ReadWriteOnce vs ReadWriteMany) being the single most common source of confused, hard-to-diagnose Pod scheduling failures once an app tries to scale.",

  whyItExists: `Kubernetes could have taken the naive route on both fronts, and it would have fallen over almost immediately at any real scale.

Naive networking: hardcode the IP address of "the backend" into every client's config. This is exactly how pre-container-orchestration systems worked, and it breaks the instant a Pod is anything other than permanent — and Pods are never permanent. A Pod is rescheduled onto a different node after a crash, a node drain, a rolling deploy, or a scale-up/scale-down event, and every single time that happens it gets a brand-new IP address. If every caller had to track individual Pod IPs directly, literally every deploy, every crash, and every autoscale event would require updating configuration everywhere that Pod was referenced — completely unworkable at more than a handful of Pods. Kubernetes' answer is the Service: a stable virtual IP and DNS name that sits in front of a constantly-changing set of real Pod IPs, so nothing else in the cluster ever has to know or care which specific Pods currently exist.

Naive storage: attach a disk to a specific Pod or a specific Node and hope that Pod always lands back on that Node. This also breaks immediately, because a Pod's Node assignment is exactly as unstable as its IP address — the scheduler can and will place a rescheduled Pod on any Node that satisfies its constraints, and a disk that is physically attached to Node A is simply unavailable to a Pod that gets rescheduled onto Node B. Kubernetes' answer is the PersistentVolumeClaim/PersistentVolume layer: storage is requested and bound as its own cluster object, independent of any specific Pod or Node, and the underlying CSI driver handles actually detaching the real disk from wherever it currently is and reattaching it to wherever the Pod (and its Node) ends up next.

Both abstractions exist for the same underlying reason: Kubernetes assumes failure and rescheduling are constant, background facts of life, not rare exceptions — so identity (network address, storage) has to be modeled as a separate, durable object layered on top of the ephemeral Pods, rather than being a property of the Pods themselves.`,

  simpleExplanation: `**Simple (networking):** A Service is like a company's single, permanently-published support phone number. Callers never learn or dial the personal cell number of whichever employee happens to be on shift — they call the one number, and whoever's actually on duty right now picks up. Employees can go on break, get replaced, or change shifts constantly; the phone number never changes, and callers never notice the difference.

**Engineer (networking):** A Service is a stable ClusterIP and DNS name backed by a live, continuously-updated list of the currently-Ready Pod IPs that match its label selector (tracked as Endpoints/EndpointSlices). kube-proxy programs every node's packet-routing rules so that traffic sent to the Service's virtual IP is transparently rewritten to one of those real Pod IPs — the ClusterIP itself is never an address any process actually listens on.

**Simple (storage):** A PersistentVolumeClaim is like reserving a specific type and size of storage locker from a rental company's catalog ("a 50GB fireproof locker") without caring which physical warehouse aisle it actually sits in. The rental company (the StorageClass's provisioner) finds or builds you a locker matching the spec, hands you a claim ticket, and if you ever move buildings, the company handles relocating your locker's contents to wherever you go — you never had to hardwire yourself to one physical spot.

**Engineer (storage):** A StorageClass defines how to dynamically provision storage (which CSI driver, which disk tier/type, which parameters); a PersistentVolumeClaim is a namespaced request for storage matching a StorageClass's spec plus a size and access mode; a PersistentVolume is the actual bound, cluster-scoped storage resource that results, with the CSI driver responsible for the real cloud-API-level provisioning, attachment, and mounting underneath it.`,

  underTheHood: `**How a Pod actually gets an IP address (the CNI).** When the kubelet is told to start a Pod, it doesn't set up networking itself — it calls out to whatever Container Network Interface (CNI) plugin is configured on that node (e.g. Azure CNI, Calico, Cilium, kubenet). The CNI plugin creates a new network namespace for the Pod, creates a virtual network interface (typically a veth pair) connecting that namespace to the node's networking stack, assigns the Pod an IP address from the cluster's configured Pod CIDR range (or, with Azure CNI, directly from the VNet's address space), and installs the routing rules needed so traffic can reach that IP from elsewhere in the cluster. This is why every Pod gets its own real, routable IP and its own full port space — and why a CNI plugin that's crashing or misconfigured on a node causes every new Pod scheduled there to get stuck in ContainerCreating: the kubelet is waiting on a CNI call that never successfully completes.

**How a Service's ClusterIP actually works (kube-proxy).** A Service's ClusterIP is not a real address anything listens on — it exists purely as a routing rule. kube-proxy runs as an agent on every node, continuously watching the API server for Service and Endpoints/EndpointSlice changes, and translates each Service into local packet-handling rules (either iptables DNAT rules, or IPVS virtual server entries, depending on kube-proxy's configured mode). When a packet destined for a Service's ClusterIP hits a node, those rules rewrite its destination to one of the Service's currently-healthy backing Pod IPs before the kernel routes it onward — the load-balancing decision happens at this rewrite step, invisibly to both the client and the Pod. This is also exactly why an empty Endpoints list means total silence rather than an error: there's no rule to rewrite the packet to anything, so it simply has nowhere to go.

**How "my-service.my-namespace.svc.cluster.local" resolves (CoreDNS).** CoreDNS itself runs as ordinary Pods inside the cluster (in kube-system), fronted by its own Service (conventionally named kube-dns). It watches the API server for Service objects and dynamically serves DNS A/AAAA and SRV records for each one, matching Kubernetes' cluster-internal naming convention (service.namespace.svc.cluster.local). Every other Pod's /etc/resolv.conf is configured (via dnsPolicy: ClusterFirst, the default) to send its DNS queries to that same kube-dns Service. This means CoreDNS is a single shared dependency sitting in front of essentially all in-cluster service discovery — if CoreDNS is under-resourced, crash-looping, or reduced below the query volume it can handle, the symptom is every unrelated-looking application intermittently failing to resolve service names, even though every one of those Services is itself perfectly healthy.

**The storage provisioning chain, end to end.**

     Pod (references a PVC by name)
        |
        v
     PersistentVolumeClaim  (namespaced request: size, access mode, StorageClass name)
        |
        v
     StorageClass  (the provisioning template: which CSI driver, disk type/tier, parameters)
        |
        v
     CSI Controller plugin  (calls the cloud provider's disk API to actually create a real disk)
        |
        v
     PersistentVolume  (cluster object representing that real disk, now bound to the PVC)
        |
        v
     CSI Node plugin (on the Pod's node)  (attaches the disk to the node, formats/mounts it)
        |
        v
     Container filesystem  (the volume appears as a mounted path inside the container)

When a Pod referencing a PVC is scheduled, the relevant CSI (Container Storage Interface) driver's controller component — watching for unbound PVCs whose StorageClass has a provisioner configured — calls the underlying cloud provider's own disk-provisioning API (e.g. Azure's Disk API for Azure Disk, or the Azure Files API for an Azure Files share) to actually create storage matching the PVC's requested size, access mode, and the StorageClass's disk type/tier parameters. Once that real disk exists, a PersistentVolume object is created and bound one-to-one with the PVC. Separately, the CSI driver's node plugin — running on whichever node the Pod actually lands on — is responsible for attaching that disk to the node at the OS level and mounting it into the exact path the container expects. This is a genuinely two-stage process (control-plane provisioning/binding, then node-level attach/mount), and a stall or failure can happen at either stage independently — a PVC can be successfully Bound while the Pod is still stuck waiting for the node-level attach to finish, which is a distinct and common Pending/ContainerCreating cause from a PVC that never even gets a PersistentVolume in the first place.`,

  architecture: {
    type: "flow",
    direction: "vertical",
    caption: "The networking request path: Internet → Ingress → Service → Endpoints → Pod → Container",
    nodes: [
      {
        id: "internet",
        label: "Internet / External client",
        description:
          "A request originates from outside the cluster and resolves the application's public hostname (via a DNS record pointing at a cloud load balancer or the Ingress controller's own external IP), then opens a connection to it. If this DNS record itself is wrong or stale, everything downstream is irrelevant — always confirm the external DNS name actually resolves to the expected IP before troubleshooting anything inside the cluster.",
      },
      {
        id: "ingress",
        label: "Ingress + Ingress Controller",
        description:
          "The Ingress object is only a set of routing rules (which host/path maps to which Service) — it does nothing by itself. An actual Ingress Controller (e.g. ingress-nginx, AGIC on AKS) must be running as real Pods in the cluster, watching Ingress objects and configuring itself (an nginx config reload, an Application Gateway rule update, etc.) to match. The most common failure here is an Ingress object that looks perfectly correct in YAML but has no controller watching its ingressClassName at all, so it silently never gets programmed anywhere.",
      },
      {
        id: "service",
        label: "Service (ClusterIP)",
        description:
          "The Ingress Controller forwards the request to the target Service's ClusterIP, which is a virtual address, not a real listening socket. Nothing about this hop involves the controller talking to a Pod directly — it's talking to a routing rule that kube-proxy (or the controller's own internal load-balancing, which some controllers do by watching Endpoints directly and bypassing kube-proxy for efficiency) resolves to a live Pod IP.",
      },
      {
        id: "endpoints",
        label: "Endpoints / EndpointSlice",
        description:
          "This is the live, continuously-updated list of which Pod IPs currently match the Service's label selector AND are passing their readiness probe. This is the single most important object to check when a Service 'looks fine' but traffic isn't landing anywhere — an empty or shrunken Endpoints list, not a misconfigured Service spec, is the actual cause in the large majority of 'Service unreachable' incidents.",
      },
      {
        id: "pod",
        label: "Pod",
        description:
          "The request is routed to whichever Pod's IP the Endpoints list currently contains and the load-balancing rule selected. The Pod's own network namespace and IP were set up by the CNI plugin at Pod creation time — this is the boundary where cluster-internal routing hands off to the Pod's own local network stack.",
      },
      {
        id: "container",
        label: "Container (application process)",
        description:
          "The request finally reaches the application process listening inside the container, on whichever port the Service's targetPort was configured to forward to. A frequent, purely-configuration-level failure at this last hop is a Service's targetPort not actually matching the port the application is listening on inside the container — traffic reaches the Pod's IP correctly but gets refused at this final step.",
      },
    ],
  },

  howItWorks: `**Service types, precisely.** ClusterIP (the default) allocates a virtual IP reachable only from inside the cluster — used for internal Pod-to-Pod and Pod-to-Service traffic, which is the large majority of Service traffic in any real system. NodePort does everything ClusterIP does, plus opens the same fixed port (from a reserved range, typically 30000-32767) on every single node's IP, so the Service becomes reachable as NodeIP:NodePort from outside the cluster — mostly used for quick dev/test access, or as the underlying building block that a LoadBalancer Service is built on top of, rather than something applications are exposed through directly in production. LoadBalancer does everything NodePort does, plus asks the cloud provider (via the Cloud Controller Manager) to actually provision a real external load balancer resource with a public IP that forwards to the NodePort on every node — this is the mechanism that gives a Service a genuine internet-facing IP, and it costs real cloud money per LoadBalancer, which is exactly why most HTTP-based systems put one Ingress in front of many Services instead of one LoadBalancer Service per app.

**Ingress.** An Ingress is a single entry point that does host-based and path-based HTTP(S) routing to multiple backend Services from one address, and can also terminate TLS centrally. The critical gotcha: an Ingress object with zero Ingress Controllers running in the cluster does absolutely nothing — it just sits there as an inert API object. The Ingress Controller is the actual piece of software (itself running as Pods, fronted by its own Service, usually type LoadBalancer) that watches Ingress objects and does the real work of proxying traffic according to their rules. Different controllers (ingress-nginx, Traefik, AGIC, Contour) support different annotation-driven behavior on top of the same base Ingress spec, which is why Ingress YAML is rarely fully portable between clusters without adjustment.

**NetworkPolicy.** Kubernetes' networking default is permissive: absent any NetworkPolicy, any Pod can send traffic to any other Pod on any port, cluster-wide. A NetworkPolicy is how you actually restrict that, by selecting a set of Pods and then declaring explicit allow-rules for ingress and/or egress traffic to/from them — once any NetworkPolicy selects a Pod, that Pod's unspecified traffic direction(s) become deny-by-default, and only what's explicitly allowed gets through. The single most important operational fact about NetworkPolicy: it is only enforced if the cluster's CNI plugin actually implements NetworkPolicy enforcement. Some CNI plugins (older kubenet setups, certain basic overlay configurations) will happily accept a NetworkPolicy object into the API server, report it as created successfully, and then enforce absolutely nothing — silently leaving the cluster exactly as open as before. Confirming the installed CNI plugin actually supports NetworkPolicy enforcement (Calico, Cilium, and Azure CNI in its NetworkPolicy-enabled mode all do; plain kubenet does not) is a prerequisite step, not an afterthought.

Storage provisioning chain, visually:

     Pod                (mounts a volume, referencing a PVC by name)
      |
      v
     PersistentVolumeClaim   (a namespaced *request*: "give me 20Gi, ReadWriteOnce, StorageClass=managed-premium")
      |
      v
     StorageClass             (the *template*: provisioner=disk.csi.azure.com, skuName=Premium_LRS, ...)
      |
      v
     CSI driver (controller)  (calls the Azure Disk API, actually creates a real managed disk)
      |
      v
     PersistentVolume         (the *actual bound resource* representing that real Azure Disk)
      |
      v
     CSI driver (node plugin) (attaches the disk to the Pod's node, mounts it into the container)

**PersistentVolume vs PersistentVolumeClaim vs StorageClass.** A StorageClass is a provisioning template/blueprint — it doesn't represent any actual storage by itself, only the recipe for creating some (which CSI driver/provisioner to call, what disk type or performance tier, what default reclaim policy). A PersistentVolumeClaim is an application's or user's request for storage matching a StorageClass, expressed as size + access mode, without needing to know or care about the underlying cloud disk API at all. A PersistentVolume is the actual bound storage resource — the cluster-level object that represents the real disk once it's been provisioned and matched one-to-one with a PVC. This three-layer indirection exists precisely so application manifests can portably say "give me 10Gi of fast storage" without hardcoding a specific cloud disk type, region, or provisioning API.

**Access modes, and the mistake that catches almost everyone at least once.** ReadWriteOnce (RWO) means the volume can be mounted read-write by a single node at a time (not, despite the common misreading, a single Pod — multiple Pods on the *same* node can actually share an RWO mount, but Pods on different nodes cannot). ReadOnlyMany (ROX) allows many nodes to mount it simultaneously, but only read-only. ReadWriteMany (RWX) allows many nodes to mount it simultaneously, read-write. The gotcha: the overwhelming majority of cloud block storage — Azure Disk, AWS EBS, GCP Persistent Disk — only supports ReadWriteOnce, because it's physically a single block device attached to one VM at a time. Genuinely shared, concurrently-writable storage across multiple nodes requires a network filesystem instead — Azure Files (NFS or SMB), AWS EFS, or an equivalent — which is exactly why someone scaling a Deployment that mounts a single Azure-Disk-backed PVC from replicas=1 to replicas=5 hits an immediate wall: the second, third, fourth, and fifth Pods (if scheduled to different nodes) simply cannot attach the same RWO disk that's already attached elsewhere.`,

  realWorldExample: `**Incident:** A team runs a small internal reporting app as a Deployment with a single replica, mounting one PersistentVolumeClaim for its working data directory (report cache files written at runtime). The PVC is backed by Azure Disk via the default managed-premium StorageClass. Ahead of month-end reporting load, someone scales the Deployment from 1 replica to 5, expecting straightforward horizontal scale-out.

**Symptom:** kubectl get pods shows 1 Pod Running normally and the other 4 either stuck in Pending or cycling through ContainerCreating/CrashLoopBackOff, depending on exactly where each landed.

**Diagnosis, step by step:**
1. kubectl describe pod on one of the stuck Pods shows an event referencing a volume attach/mount failure — something to the effect of the disk already being attached to a different node, or a multi-attach error.
2. kubectl get pvc shows there is exactly one PersistentVolumeClaim, and all 5 Pods (from the same Deployment, same volume reference) are all trying to mount that identical PVC.
3. kubectl get pv on the bound PersistentVolume, combined with checking the PVC's access mode, confirms it's ReadWriteOnce — meaning it can only be attached to one node at a time.
4. Cross-checking which node the 1 healthy replica landed on versus which nodes the stuck replicas were scheduled to explains the pattern precisely: any replica scheduled to the *same* node as the already-attached disk can actually start (RWO permits multiple Pods on the same node), while replicas scheduled to *different* nodes cannot attach the disk at all and sit stuck waiting on the CSI node plugin to do something that's fundamentally impossible for this access mode.

**Root cause:** Azure Disk (like effectively all cloud block storage) is ReadWriteOnce — it can only be attached to a single node at a time, full stop. Scaling a Deployment that mounts one such PVC does not give each replica its own storage; it gives 5 replicas competing to attach the exact same single-node-only disk, and only the lucky ones co-located on the disk's current node can even start.

**Fix, two valid options depending on the actual requirement:**
- If the goal is genuinely *shared* storage all 5 replicas read/write concurrently (e.g. a shared cache or shared upload directory), switch the StorageClass/PVC to Azure Files (NFS or SMB), which supports ReadWriteMany — now every replica, on any node, can mount the same share concurrently.
- If the goal is actually *per-replica independent* storage (each replica should have its own working directory, not a shared one), the Deployment was the wrong primitive from the start — convert it to a StatefulSet with a volumeClaimTemplate, which provisions a distinct PVC (and therefore a distinct PV/disk) per replica ordinal automatically, so there's no contention at all because no two replicas are ever fighting over the same disk.

**Lesson:** "scale the replicas" and "scale the storage" are two separate decisions, and the failure mode when they're mismatched (Pending/CrashLoop on the *new* replicas specifically, while the original replica keeps working fine) is a strong tell that points straight at an access-mode mismatch, not a generic scheduling or application problem.`,

  commands: [
    {
      id: "kubectl-get-svc",
      command: "kubectl get svc",
      syntax: "kubectl get svc [name] [-n namespace] [-o wide] [--all-namespaces]",
      description:
        "Lists Service objects and their type, ClusterIP, external IP (if any), and exposed ports — the starting point for confirming a Service exists and is the type/address you expect before checking whether it actually routes anywhere.",
      example: "$ kubectl get svc -n payments\nNAME       TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)   AGE\ncheckout   ClusterIP   10.0.145.201   <none>        80/TCP    12d",
      devOpsUseCase: "Confirming a Service's type and ClusterIP match what the calling application or Ingress is actually configured to talk to.",
      productionUseCase: "Verifying, after a cloud provider maintenance event, that a LoadBalancer-type Service still has its EXTERNAL-IP populated and hasn't reverted to <pending>.",
      commonMistake: "Confirming the Service 'looks right' from get svc alone and stopping there — get svc never tells you whether the Service has any healthy backing Pods; that's only visible via get endpoints.",
      interviewQuestion: "If kubectl get svc shows a Service with a valid ClusterIP, what does that confirm, and what does it NOT confirm about whether traffic will actually reach a Pod?",
    },
    {
      id: "kubectl-get-endpoints",
      command: "kubectl get endpoints",
      syntax: "kubectl get endpoints [name] [-n namespace]",
      description:
        "Lists the live set of Pod IPs currently backing each Service — populated only from Pods that both match the Service's label selector AND are currently passing their readiness probe. This is the single most diagnostic object for 'Service exists but nothing is reachable.'",
      example: "$ kubectl get endpoints checkout -n payments\nNAME       ENDPOINTS                         AGE\ncheckout   10.244.1.12:8080,10.244.2.9:8080  12d",
      devOpsUseCase: "The very first check when a Service 'looks fine' in YAML but traffic isn't landing — an empty ENDPOINTS column means zero currently-Ready matching Pods, full stop.",
      productionUseCase: "During a rollout, watching kubectl get endpoints -w to confirm new Pods are actually joining the Endpoints list as they pass readiness, not just reaching Running status.",
      commonMistake: "Assuming a non-empty Service selector guarantees a non-empty Endpoints list — a label typo or a failing readiness probe on every matching Pod both produce the exact same empty result here.",
      interviewQuestion: "What two independent conditions does a Pod have to satisfy before it appears in a Service's Endpoints list?",
    },
    {
      id: "kubectl-get-ingress",
      command: "kubectl get ingress",
      syntax: "kubectl get ingress [name] [-n namespace] [-o wide]",
      description:
        "Lists Ingress objects, their configured hosts, and the ADDRESS the Ingress Controller has assigned once it has actually picked up and programmed that Ingress's rules.",
      example: "$ kubectl get ingress -n storefront\nNAME      CLASS   HOSTS            ADDRESS         PORTS   AGE\nwebapp    nginx   shop.example.com 20.62.100.55    80,443  9d",
      devOpsUseCase: "Confirming an Ingress Controller has actually noticed and assigned an address to a newly-created Ingress object, rather than it sitting unprocessed.",
      productionUseCase: "Verifying the ADDRESS column is populated and matches the DNS record the external hostname resolves to, as a first check when a new host isn't reachable.",
      commonMistake: "Creating an Ingress with no ADDRESS ever appearing and not checking whether an Ingress Controller matching its ingressClassName is even installed in the cluster.",
      interviewQuestion: "An Ingress object is created and valid, but kubectl get ingress never shows an ADDRESS. What's the most likely explanation?",
    },
    {
      id: "kubectl-describe-ingress",
      command: "kubectl describe ingress",
      syntax: "kubectl describe ingress <name> [-n namespace]",
      description:
        "Shows an Ingress's full routing table (host/path rules mapped to backend Service/port) plus its recent Events — the fastest way to see exactly which rule a request should be matching and whether the controller reported any error processing it.",
      example: "$ kubectl describe ingress webapp -n storefront\nRules:\n  Host              Path  Backends\n  shop.example.com  /api  api-svc:80 (10.244.1.5:8080)\n  shop.example.com  /     web-svc:80 (<none>!)",
      devOpsUseCase: "Diagnosing 'this path routes correctly but that path doesn't' by comparing the Backends column across rules — a backend showing (<none>!) has no healthy Endpoints.",
      productionUseCase: "Confirming the exact pathType (Exact vs Prefix) and path string being matched when a seemingly-correct URL isn't hitting the rule an engineer expects.",
      commonMistake: "Assuming all paths under one Ingress share the same health — each rule maps to a potentially different backend Service, so one path can be fully healthy while a sibling path's backend has zero Endpoints.",
      interviewQuestion: "Two paths are defined on the same Ingress host; one returns 200 and the other returns 502. What's the first thing to compare between the two rules?",
    },
    {
      id: "kubectl-get-networkpolicy",
      command: "kubectl get networkpolicy",
      syntax: "kubectl get networkpolicy [name] [-n namespace] [--all-namespaces]",
      description:
        "Lists NetworkPolicy objects and which Pods they select (via podSelector) — but importantly, the API server accepting and listing a NetworkPolicy is no proof it's actually being enforced anywhere.",
      example: "$ kubectl get networkpolicy -n payments\nNAME              POD-SELECTOR       AGE\ndeny-non-checkout app=payments-db     4d",
      devOpsUseCase: "Auditing which Pods currently have any NetworkPolicy applied to them at all, since Pods matched by zero NetworkPolicies remain fully open in every direction.",
      productionUseCase: "Confirming, before troubleshooting 'unexpected' blocked traffic, exactly which NetworkPolicy objects select the affected Pod and what their allow-rules actually say.",
      commonMistake: "Treating kubectl get networkpolicy returning a policy as proof traffic is actually being restricted — if the cluster's CNI plugin doesn't implement NetworkPolicy enforcement, this object is accepted and stored but silently has zero real effect.",
      interviewQuestion: "kubectl get networkpolicy shows a deny-by-default policy applied to a Pod, but traffic that should be blocked is still getting through. What do you check next?",
    },
    {
      id: "kubectl-get-pv",
      command: "kubectl get pv",
      syntax: "kubectl get pv [name] [-o wide]",
      description:
        "Lists PersistentVolume objects cluster-wide (PVs are not namespaced) along with their capacity, access mode, reclaim policy, and which PVC (if any) they're currently bound to.",
      example: "$ kubectl get pv\nNAME       CAPACITY   ACCESS MODES   RECLAIM POLICY   STATUS   CLAIM              STORAGECLASS\npvc-8f2a1  20Gi       RWO            Delete           Bound    payments/data-pvc  managed-premium",
      devOpsUseCase: "Confirming a PersistentVolume actually exists and is Bound (not Released or Failed) as the second half of diagnosing a stuck PVC/Pod pair.",
      productionUseCase: "Checking the RECLAIM POLICY before deleting a PVC in a non-critical environment, since Delete permanently destroys the underlying cloud disk while Retain leaves it (orphaned) for manual recovery.",
      commonMistake: "Deleting a PVC without first checking its bound PV's reclaim policy, assuming the underlying disk and its data are safely recoverable when the policy is actually Delete.",
      interviewQuestion: "What's the practical difference between a PersistentVolume's Delete and Retain reclaim policies, and why does it matter before deleting a PVC?",
    },
    {
      id: "kubectl-get-pvc",
      command: "kubectl get pvc",
      syntax: "kubectl get pvc [name] [-n namespace]",
      description:
        "Lists PersistentVolumeClaim objects (namespaced) and their STATUS (Pending vs Bound), requested size, access mode, and which StorageClass they reference — the first command to run when a Pod referencing storage is stuck.",
      example: "$ kubectl get pvc -n payments\nNAME       STATUS   VOLUME      CAPACITY   ACCESS MODES   STORAGECLASS      AGE\ndata-pvc   Bound    pvc-8f2a1   20Gi       RWO            managed-premium   4d",
      devOpsUseCase: "Immediately distinguishing a storage-layer problem (PVC stuck Pending) from a scheduling or image problem when a Pod won't start.",
      productionUseCase: "Confirming a new environment's PVCs all reach Bound after an initial deploy, before assuming the application itself is misbehaving.",
      commonMistake: "Debugging a Pending Pod purely at the Pod/scheduler level (resource requests, affinity) without first checking whether it's actually blocked on a Pending PVC it references.",
      interviewQuestion: "A Pod is stuck Pending and kubectl describe pod mentions unbound PersistentVolumeClaims. What do you check next, and why?",
    },
    {
      id: "kubectl-get-storageclass",
      command: "kubectl get storageclass",
      syntax: "kubectl get storageclass [name]",
      description:
        "Lists StorageClass objects (cluster-scoped provisioning templates), their provisioner (which CSI driver handles them), and which one (if any) is marked as the cluster's default.",
      example: "$ kubectl get storageclass\nNAME                        PROVISIONER          RECLAIMPOLICY   DEFAULT\nmanaged-premium (default)   disk.csi.azure.com   Delete          true\nazurefile-csi               file.csi.azure.com   Delete          false",
      devOpsUseCase: "Confirming a PVC's referenced StorageClass name actually exists and spells its provisioner correctly, before assuming a provisioning failure is a quota or cloud-side issue.",
      productionUseCase: "Checking which StorageClass is marked DEFAULT before creating a PVC with no storageClassName set, since it will silently provision against whichever one is default rather than erroring.",
      commonMistake: "Assuming a PVC with no storageClassName specified will fail loudly if there's no obviously 'right' StorageClass — it silently uses whichever one is marked default, which may not be what was intended.",
      interviewQuestion: "What happens if a PVC manifest omits storageClassName entirely, and how do you find out which StorageClass it will actually use?",
    },
    {
      id: "kubectl-exec-nslookup",
      command: "kubectl exec -- nslookup",
      syntax: "kubectl exec -it <pod> [-n namespace] -- nslookup <service>.<namespace>.svc.cluster.local",
      description:
        "Runs DNS resolution from inside a live Pod against CoreDNS, confirming both that the Service's DNS name resolves and to what ClusterIP — the standard way to isolate a DNS problem from a routing/Endpoints problem.",
      example: "$ kubectl exec -it debug-pod -n payments -- nslookup checkout.payments.svc.cluster.local\nServer:    10.0.0.10\nAddress:   10.0.0.10:53\nName: checkout.payments.svc.cluster.local\nAddress: 10.0.145.201",
      devOpsUseCase: "Splitting 'is this a DNS problem or a connectivity/Endpoints problem' by checking whether the name resolves at all before testing an actual connection.",
      productionUseCase: "Confirming during an incident whether CoreDNS itself is the failure point (name doesn't resolve at all, or resolves slowly/intermittently) versus the Service/Endpoints layer being the actual problem.",
      commonMistake: "Running nslookup against just the short Service name from a Pod in a different namespace and getting an unexpected failure, forgetting that a bare name only resolves within the calling Pod's own namespace by default.",
      interviewQuestion: "From inside a Pod, nslookup on a Service's short name fails but the fully-qualified name (service.namespace.svc.cluster.local) succeeds. Why?",
    },
    {
      id: "kubectl-get-pods-wide",
      command: "kubectl get pods -o wide",
      syntax: "kubectl get pods -o wide [-n namespace]",
      description:
        "Lists Pods with additional columns including each Pod's actual IP address and the Node it's scheduled on — the direct way to see the real, CNI-assigned addresses involved in a networking investigation.",
      example: "$ kubectl get pods -n payments -o wide\nNAME                    READY   STATUS    IP            NODE\ncheckout-7f8b9c-abcde   1/1     Running   10.244.1.12   aks-nodepool1-2",
      devOpsUseCase: "Confirming exactly which Pod IP and Node are involved before cross-referencing against Endpoints, NetworkPolicy selectors, or a suspected zone/node-locked storage issue.",
      productionUseCase: "Correlating which node a healthy replica landed on against which node a PVC's disk is currently attached to when diagnosing an access-mode-related scheduling failure.",
      commonMistake: "Not checking the NODE column when several replicas of the same Deployment behave differently — inconsistent behavior across replicas is often node-specific (a bad node, a zone mismatch, an attached disk).",
      interviewQuestion: "Why would you check kubectl get pods -o wide specifically when investigating why some replicas of a Deployment work and others don't?",
    },
    {
      id: "kubectl-logs-coredns",
      command: "kubectl logs -n kube-system (coredns)",
      syntax: "kubectl logs -n kube-system -l k8s-app=kube-dns [--tail=100] [-f]",
      description:
        "Streams CoreDNS's own logs, which can reveal query errors, upstream forwarding failures, or the effects of CoreDNS being overloaded — necessary when DNS resolution itself, not any individual Service, is the suspected root cause.",
      example: "$ kubectl logs -n kube-system -l k8s-app=kube-dns --tail=50\n[ERROR] plugin/errors: 2 shop.example.com. A: read udp: i/o timeout",
      devOpsUseCase: "Distinguishing cluster-wide DNS problems (CoreDNS itself struggling) from a single calling Pod's misconfigured dnsPolicy, when multiple unrelated services report resolution failures simultaneously.",
      productionUseCase: "Checking CoreDNS logs for repeated upstream timeout errors when external (non-cluster) domain resolution is failing, which usually points at CoreDNS's own forward configuration or an unreachable upstream resolver, not application code.",
      commonMistake: "Investigating a DNS complaint entirely at the application/Pod level and never checking whether CoreDNS itself is healthy, resourced adequately, or logging errors.",
      interviewQuestion: "Multiple unrelated applications suddenly start reporting intermittent DNS resolution failures at the same time. What single shared component do you check first, and why?",
    },
  ],

  lab: {
    objective:
      "Stand up a Deployment behind a Service and Ingress and verify DNS-based service discovery from another Pod, then dynamically provision storage via a StorageClass/PVC and observe the full provisioning chain resolve to a Bound PersistentVolume.",
    architecture:
      "Deployment (nginx) -> Service (ClusterIP) -> Ingress, verified via a separate debug Pod doing DNS lookups and curl; separately, PVC -> StorageClass -> dynamically-provisioned PV, mounted into a test Pod.",
    prerequisites: [
      "A running Kubernetes cluster (kind, minikube, or a real AKS/EKS/GKE cluster) with kubectl configured against it",
      "An Ingress controller installed (e.g. ingress-nginx) for the Ingress portion of the lab",
      "At least one default (or explicitly named) StorageClass available with a working dynamic provisioner, for the storage portion",
    ],
    steps: [
      "Create a Deployment and Service: kubectl create deployment webapp --image=nginx:1.25 --replicas=2, then kubectl expose deployment webapp --port=80 --target-port=80 --type=ClusterIP.",
      "Confirm Service discovery works: run kubectl run debug --image=busybox:1.36 --restart=Never -it -- sh, then from inside it run nslookup webapp.default.svc.cluster.local and wget -qO- webapp to confirm both DNS resolution and an actual HTTP response.",
      "Create an Ingress object routing a host/path to the webapp Service, apply it, and confirm kubectl get ingress webapp eventually shows an ADDRESS once the Ingress controller picks it up.",
      "Deliberately break Service discovery: kubectl label pod <one-of-the-webapp-pods> app-, removing its label, and observe kubectl get endpoints webapp shrink from 2 to 1 entries — confirming exactly how the Endpoints list reacts to label changes.",
      "Create a PersistentVolumeClaim requesting, e.g., 1Gi with ReadWriteOnce against your cluster's default StorageClass, apply it, and watch kubectl get pvc -w until STATUS moves from Pending to Bound.",
      "Run kubectl get pv and confirm a new PersistentVolume was dynamically created and is Bound to your PVC, matching the size and StorageClass you requested.",
      "Mount the PVC into a test Pod, write a file to the mounted path, delete the Pod, recreate it referencing the same PVC, and confirm the file is still there — proving the storage genuinely outlived the Pod.",
    ],
    expectedOutput:
      "nslookup and wget from the debug Pod both succeed against the Service's DNS name; kubectl get ingress shows a populated ADDRESS; kubectl get endpoints webapp shows 1 entry after the label removal (not 0, since one Pod still matches); kubectl get pvc shows STATUS Bound with a VOLUME name matching a PV shown by kubectl get pv; the test file written before Pod deletion is still present after the Pod is recreated against the same PVC.",
    challenge:
      "Repeat the storage steps, but this time scale a Deployment that mounts the same PVC from 1 replica to 3, all without switching to a StatefulSet or an RWX-capable StorageClass, and observe exactly which replicas succeed versus which get stuck — then fix it by switching only the access mode/StorageClass, without changing replica count or workload type.",
    solution:
      "If the underlying storage is ReadWriteOnce (the default for most block-storage-backed StorageClasses), only replicas scheduled onto the same node as the one holding the current attachment can start; others sit stuck waiting on a node-level attach that can never succeed while another node holds the disk. Switching the PVC's StorageClass to one backed by a ReadWriteMany-capable provisioner (e.g. an Azure Files-backed StorageClass) resolves it without touching the Deployment's replica count or type at all, because the constraint was purely at the storage layer.",
    interviewTakeaway:
      "The habit this lab is really building: when a Pod that depends on storage misbehaves only for *some* replicas while others are fine, check the PVC's access mode and which node each replica landed on before assuming it's an application bug — this is one of the most common Kubernetes storage incidents in practice and it's almost always diagnosable from kubectl get pvc, kubectl get pv, and kubectl get pods -o wide alone.",
  },

  troubleshootingScenarios: [
    {
      id: "networkpolicy-not-enforced",
      title: "NetworkPolicy exists but nothing is actually being blocked",
      symptoms: [
        "A deny-by-default NetworkPolicy is applied to a Pod, but traffic that should be rejected is still getting through unimpeded",
        "kubectl get networkpolicy shows the policy exists and correctly selects the target Pods",
      ],
      possibleCauses: [
        "The cluster's installed CNI plugin does not implement NetworkPolicy enforcement at all (e.g. a basic kubenet setup)",
        "The CNI plugin supports NetworkPolicy but its enforcement component isn't actually running/healthy on the relevant nodes",
        "The policy's podSelector doesn't actually match the Pods you expect (label mismatch, same root cause class as a Service selector mismatch)",
        "The policy only restricts one traffic direction (e.g. Ingress) while the unexpected traffic is flowing in the other direction (Egress) it doesn't cover",
      ],
      commands: [
        "kubectl get networkpolicy -n <ns> -o yaml",
        "kubectl get pods -n <ns> --show-labels",
        "kubectl get nodes -o wide",
        "kubectl exec -it <source-pod> -- curl -v --max-time 3 <target-pod-ip>:<port>",
      ],
      rootCause:
        "Confirm the CNI plugin installed on the cluster actually claims NetworkPolicy support (check its own documentation/version, or look for its enforcement component, e.g. Calico's calico-node DaemonSet, actually running) before assuming the policy YAML itself is wrong — a NetworkPolicy object is always accepted by the API server regardless of whether anything downstream enforces it.",
      fix:
        "If the CNI plugin genuinely doesn't enforce NetworkPolicy, either migrate to one that does (Calico, Cilium, or Azure CNI with NetworkPolicy enabled) or accept that network segmentation must be handled elsewhere (e.g. a service mesh's mTLS/authorization policies); if enforcement is supported but broken, restart/investigate the enforcement component's health on the affected nodes; if it's a selector or direction gap, correct the podSelector or add the missing ingress/egress rule.",
      prevention:
        "Treat 'does our CNI plugin actually enforce NetworkPolicy' as a question to answer and document once per cluster, not assume — and add an automated smoke test (a NetworkPolicy that should block a specific test connection, checked periodically) so silent non-enforcement is caught proactively rather than during a security incident.",
    },
    {
      id: "ingress-partial-routing",
      title: "Ingress routes correctly for one host/path but not another",
      symptoms: [
        "One path or host under the same Ingress object returns a healthy response; a sibling path/host on the same Ingress returns a 404 or 502",
        "The Ingress object's YAML appears to define both rules correctly",
      ],
      possibleCauses: [
        "The failing rule's pathType (Exact vs Prefix vs ImplementationSpecific) doesn't actually match the incoming request path the way it was assumed to",
        "The failing rule points to a backend Service that itself has no healthy Endpoints, while the working rule's backend does",
        "A typo in the backend Service name or port on just the one rule",
        "The Ingress controller's own rule-processing order/priority causes a more general rule to unexpectedly shadow a more specific one",
      ],
      commands: [
        "kubectl describe ingress <name> -n <ns>",
        "kubectl get endpoints <backend-svc> -n <ns>",
        "kubectl logs -n ingress-nginx <ingress-controller-pod> --tail=100",
        "kubectl get ingress <name> -n <ns> -o yaml",
      ],
      rootCause:
        "kubectl describe ingress lists every rule's resolved Backends inline — a rule showing a healthy Pod IP next to its backend versus a sibling rule showing no endpoints (or a Service name typo) isolates the problem immediately without needing to touch the controller's own logs first.",
      fix:
        "Correct the pathType or path string if the request simply isn't matching the intended rule, fix the underlying Service/Pod health if the backend itself has no Endpoints, or correct a typo'd Service name/port referenced only in the failing rule.",
      prevention:
        "Keep Ingress rules for a single host consistent in pathType (don't mix Exact and Prefix across sibling paths without a clear reason), and add a post-deploy smoke test that curls every distinct host/path combination defined in the Ingress, not just one representative path.",
    },
    {
      id: "pvc-permission-denied",
      title: "PVC is Bound and mounted, but the Pod gets Permission Denied writing to it",
      symptoms: [
        "kubectl get pvc shows Bound and the volume is successfully mounted into the container (visible in the mount path)",
        "The application logs a permission denied / EACCES error trying to write to the mounted directory",
      ],
      possibleCauses: [
        "The mounted volume's ownership (root:root, restrictive permissions) doesn't match the non-root user the container actually runs as",
        "The Pod spec doesn't set a securityContext.fsGroup, so the CSI driver mounts the volume with its provisioner's default ownership rather than one the container's user can write to",
        "The application's Dockerfile/image runs as a specific non-root UID that was never accounted for when the storage was provisioned",
        "A ReadOnlyMany access mode was used unintentionally where ReadWriteOnce/ReadWriteMany was actually needed, making the mount read-only by design",
      ],
      commands: [
        "kubectl exec -it <pod> -- ls -la <mount-path>",
        "kubectl exec -it <pod> -- id",
        "kubectl get pod <pod> -n <ns> -o yaml",
        "kubectl get pvc <name> -n <ns> -o jsonpath='{.spec.accessModes}'",
      ],
      rootCause:
        "Comparing the output of id (the UID/GID the process is actually running as) against ls -la on the mount path (the UID/GID that owns the mounted directory) directly shows the mismatch — this is a permissions problem at the filesystem level, not a Kubernetes storage-provisioning problem, so kubectl describe pvc will show nothing wrong at all.",
      fix:
        "Add securityContext.fsGroup to the Pod spec so the volume is mounted with group ownership matching the container's user (the standard fix for most CSI-backed volumes), or explicitly run an initContainer that chowns the mount path before the main container starts, or align the container's runAsUser with whatever ownership the storage is provisioned with.",
      prevention:
        "Standardize on setting fsGroup (and runAsNonRoot/runAsUser) explicitly in every Pod spec that mounts a volume, rather than relying on either the image's default user or the CSI driver's default mount ownership lining up by coincidence.",
    },
    {
      id: "statefulset-pvc-zone-locked",
      title: "StatefulSet Pod can't reschedule — its PVC is zone-locked to an unavailable zone",
      symptoms: [
        "A node hosting a StatefulSet Pod is drained or fails, and the Pod is rescheduled, but the new Pod sits stuck in Pending indefinitely",
        "kubectl describe pod shows a scheduling failure referencing node affinity/zone/topology constraints that no available node satisfies",
      ],
      possibleCauses: [
        "The Pod's PersistentVolume was provisioned in a specific Availability Zone (many cloud block-storage disks are zone-locked and cannot attach to a node in a different zone)",
        "The cluster's remaining schedulable nodes are all in a different zone than the one the PV is pinned to",
        "The StorageClass used volumeBindingMode: Immediate rather than WaitForFirstConsumer, so the PV's zone was chosen before the scheduler had a chance to consider where the Pod could actually run",
        "No nodes currently exist in the PV's zone because that zone's node pool was scaled down or lost entirely",
      ],
      commands: [
        "kubectl describe pod <pod> -n <ns>",
        "kubectl get pv <pv-name> -o jsonpath='{.spec.nodeAffinity}'",
        "kubectl get nodes -L topology.kubernetes.io/zone",
        "kubectl get storageclass <name> -o jsonpath='{.volumeBindingMode}'",
      ],
      rootCause:
        "The bound PersistentVolume's nodeAffinity field (visible via kubectl get pv -o yaml) pins it to a specific zone label, and cross-referencing that against kubectl get nodes -L topology.kubernetes.io/zone shows there is currently no schedulable node in that same zone — the Pod isn't failing to schedule due to CPU/memory, it's failing because the one place its storage can physically attach no longer has a node.",
      fix:
        "Restore capacity in the PV's specific zone (add a node there, or wait for cluster/node-pool autoscaling to do so) if the data must be preserved; if the data can be recreated, delete the zone-locked PVC/PV and let the StatefulSet's volumeClaimTemplate provision a fresh one wherever a node is actually available.",
      prevention:
        "Use a StorageClass with volumeBindingMode: WaitForFirstConsumer (rather than Immediate) so the PV is only provisioned in a zone after the scheduler has actually chosen a node, and ensure each Availability Zone used by a StatefulSet's node pool maintains enough baseline node capacity that a single zone's node loss doesn't strand a Pod's storage indefinitely.",
    },
    {
      id: "rwo-pvc-multi-replica-conflict",
      title: "Multiple replicas trying to mount the same ReadWriteOnce PVC",
      symptoms: [
        "A Deployment scaled beyond 1 replica has some Pods Running normally and others stuck in Pending or ContainerCreating",
        "kubectl describe pod on a stuck replica references a volume attach conflict or a multi-attach error",
      ],
      possibleCauses: [
        "All replicas of the Deployment reference the exact same single PersistentVolumeClaim, which is backed by ReadWriteOnce storage",
        "Replicas that land on a different node than the one the disk is currently attached to cannot attach it at all",
        "The application was designed assuming Kubernetes would 'figure out' shared storage automatically once replicas increased, without an explicit RWX-capable StorageClass",
        "The workload should have been modeled as a StatefulSet with per-replica storage rather than a Deployment sharing one PVC",
      ],
      commands: [
        "kubectl get pvc -n <ns>",
        "kubectl get pv -o jsonpath='{.items[*].spec.accessModes}'",
        "kubectl get pods -n <ns> -o wide",
        "kubectl describe pod <stuck-pod> -n <ns>",
      ],
      rootCause:
        "kubectl get pv shows the bound volume's access mode is ReadWriteOnce, and cross-referencing kubectl get pods -o wide shows the healthy replica(s) are on one specific node while the stuck replicas are scheduled elsewhere — RWO storage can only be attached to one node at a time, so only replicas co-located with the current attachment can ever start.",
      fix:
        "If the replicas genuinely need shared, concurrently-writable storage, switch to an RWX-capable StorageClass (e.g. Azure Files); if each replica actually needs its own independent storage, convert the workload to a StatefulSet with a volumeClaimTemplate so each replica gets its own distinct PVC/PV instead of contending over one.",
      prevention:
        "Treat 'does this workload need shared storage across replicas, or per-replica storage' as a design question answered before choosing Deployment vs StatefulSet and before choosing a StorageClass — not something discovered for the first time during a scale-up under load.",
    },
  ],

  commonMistakes: [
    "Assuming a Service with a valid ClusterIP is automatically reachable — never checking kubectl get endpoints, which is what actually reveals whether any Pod is currently backing it.",
    "Creating an Ingress object and expecting it to route traffic without first confirming an Ingress Controller matching its ingressClassName is actually installed and running.",
    "Writing a NetworkPolicy and trusting that it's enforced simply because the API server accepted it, without confirming the cluster's CNI plugin actually implements NetworkPolicy enforcement.",
    "Requesting ReadWriteMany on a StorageClass backed by block storage (Azure Disk, AWS EBS) without checking whether the underlying provisioner actually supports it — most don't, and the PVC will sit Pending.",
    "Scaling a Deployment that mounts a single ReadWriteOnce PVC and being surprised when only some replicas start — the access mode, not the Deployment's replica count logic, is the limiting factor.",
    "Debugging DNS resolution failures purely at the application layer without checking whether CoreDNS itself is healthy — a shared, cluster-wide dependency that can make many unrelated services fail simultaneously.",
  ],

  bestPractices: [
    "Always check kubectl get endpoints immediately after creating or changing a Service, as a routine habit, not only when something is already broken.",
    "Explicitly set securityContext.fsGroup (and runAsUser where relevant) on every Pod that mounts a volume, rather than relying on default ownership to coincidentally match the container's user.",
    "Use volumeBindingMode: WaitForFirstConsumer on StorageClasses used by workloads that may span multiple Availability Zones, so storage is provisioned in a zone the scheduler has actually chosen, not before.",
    "Confirm and document, once per cluster, which CNI plugin is installed and whether it enforces NetworkPolicy, rather than assuming every cluster behaves the same way.",
    "Choose Deployment vs StatefulSet based on whether replicas need independent per-replica storage (StatefulSet + volumeClaimTemplates) or genuinely shared storage (Deployment + an RWX-capable StorageClass) — never default to a Deployment sharing one RWO PVC and hope it scales.",
    "Run CoreDNS with at least two replicas and monitor its own resource usage and error rate directly, since its health silently underlies nearly every other service's discoverability.",
  ],

  comparisons: [
    {
      id: "service-vs-ingress",
      title: "Service vs Ingress",
      columns: ["Service", "Ingress"],
      rows: [
        {
          aspect: "OSI layer",
          values: [
            "Layer 4 (TCP/UDP) — routes based on IP and port, with no awareness of HTTP hosts or paths",
            "Layer 7 (HTTP/HTTPS) — routes based on request host and path, and can terminate TLS centrally",
          ],
        },
        {
          aspect: "What it's for",
          values: [
            "Giving a dynamic, ever-changing set of Pod IPs one stable virtual address for internal (ClusterIP) or external (NodePort/LoadBalancer) access",
            "Providing one shared external entry point that fans out HTTP(S) traffic to many different Services based on hostname/path",
          ],
        },
        {
          aspect: "Requires extra components?",
          values: [
            "No — kube-proxy (present by default on every node) is enough to make a Service work",
            "Yes — an Ingress Controller must be separately installed and running; the Ingress object alone does nothing",
          ],
        },
        {
          aspect: "Typical cloud cost pattern",
          values: [
            "A LoadBalancer-type Service provisions its own dedicated cloud load balancer and public IP, per Service",
            "One Ingress Controller (usually backed by a single LoadBalancer Service) can front many Services, sharing one external IP and one load balancer cost",
          ],
        },
        {
          aspect: "When you need one vs both",
          values: [
            "Every workload needs at least a ClusterIP Service for internal addressing, even if it's never exposed externally",
            "Add an Ingress on top of existing Services specifically when you need host/path-based HTTP routing, centralized TLS, or to avoid one LoadBalancer Service per app",
          ],
        },
      ],
    },
  ],

  relatedConcepts: [
    { label: "Kubernetes Fundamentals", href: "/kubernetes/fundamentals" },
    { label: "Networking Fundamentals", href: "/networking/fundamentals" },
    { label: "Azure Fundamentals", href: "/azure/fundamentals" },
    { label: "Helm Fundamentals", href: "/helm/fundamentals" },
  ],

  interviewQuestions: [
    {
      id: "q-beginner",
      level: "beginner",
      question: "What problem does a Kubernetes Service actually solve?",
      answer:
        "Pods are ephemeral and get a new IP address every time they're rescheduled (after a crash, a node drain, or a scale event). A Service gives a dynamic, ever-changing set of Pod IPs one stable virtual IP address and DNS name, so nothing else in the cluster ever needs to track individual Pod addresses directly — it just talks to the Service, and kube-proxy transparently routes to whichever Pods are currently healthy.",
    },
    {
      id: "q-intermediate",
      level: "intermediate",
      question: "What's the practical difference between a PersistentVolume, a PersistentVolumeClaim, and a StorageClass?",
      answer:
        "A StorageClass is a provisioning template — it defines how to create storage (which CSI driver/provisioner, disk type/tier) but doesn't represent any actual storage itself. A PersistentVolumeClaim is a namespaced request for storage matching a StorageClass, specified as size and access mode. A PersistentVolume is the actual bound storage resource that results once the CSI driver provisions real storage and binds it one-to-one with the PVC. This layering lets application manifests request storage portably ('20Gi, fast SSD') without hardcoding a specific cloud disk type or provisioning API.",
    },
    {
      id: "q-advanced",
      level: "advanced",
      question: "Walk through exactly what happens, mechanically, when a Service's ClusterIP receives a packet.",
      answer:
        "The ClusterIP is not a real address anything is listening on — it's a routing rule. kube-proxy runs on every node, watching the API server for Service and Endpoints/EndpointSlice changes, and programs each node's iptables (or IPVS) rules so that any packet destined for that ClusterIP gets its destination address rewritten (DNAT'd) to one of the Service's currently-healthy backing Pod IPs before the kernel routes it onward. The load-balancing decision happens entirely at that rewrite step — the client only ever addressed the virtual IP, and the chosen Pod only ever sees a packet addressed directly to itself.",
    },
    {
      id: "q-scenario",
      level: "scenario",
      question: "A team scales a Deployment from 1 replica to 4. Three of the four Pods are stuck Pending, and the one that's Running is fine. What do you check, in order?",
      answer:
        "First, kubectl describe pod on a stuck replica — if it references a volume attach/multi-attach failure, move to kubectl get pvc and kubectl get pv to check the access mode of whatever storage the Deployment mounts. If it's ReadWriteOnce, cross-check kubectl get pods -o wide to confirm the healthy replica is on the same node the disk is currently attached to, while the stuck ones are on different nodes. The fix is either switching to an RWX-capable StorageClass (Azure Files) for genuinely shared storage, or converting the workload to a StatefulSet with a volumeClaimTemplate so each replica gets its own PVC instead of contending over one.",
    },
    {
      id: "q-senior",
      level: "senior",
      question: "You're reviewing a cluster's networking and storage posture before it goes into production. What do you specifically verify, beyond 'Services and PVCs exist and work in a demo'?",
      answer:
        "On networking: confirm the installed CNI plugin actually enforces NetworkPolicy (not just accepts the objects), that a deny-by-default baseline policy exists for sensitive namespaces, that CoreDNS runs with more than one replica and has resource requests/limits sized to real query volume with a PodDisruptionBudget, and that Ingress Controllers are themselves highly available and monitored for 5xx rate directly. On storage: confirm StorageClasses use volumeBindingMode: WaitForFirstConsumer where multi-zone scheduling is possible, that reclaim policies (Delete vs Retain) are deliberately chosen per StorageClass rather than left at a default, and that every workload's Deployment-vs-StatefulSet choice was made based on whether it needs shared or per-replica storage rather than defaulting to a Deployment and discovering the mismatch during a scale-up.",
    },
  ],

  quickRecall: `Networking request path:

Internet -> DNS -> Ingress Controller (real Pods, watches Ingress objects)
      |
      v
Service (ClusterIP - a routing rule, not a real listening address)
      |
      v
Endpoints/EndpointSlice (live list of Ready Pod IPs matching the selector)
      |
      v
Pod (IP assigned by the CNI plugin at creation time)
      |
      v
Container (must actually listen on the Service's targetPort)

kube-proxy: watches Services/Endpoints, programs iptables/IPVS DNAT rules on every node.
CoreDNS: runs as Pods, watches Services, serves *.svc.cluster.local records for all of them.
NetworkPolicy default: everything can talk to everything, UNLESS a CNI plugin that enforces it is installed.
Ingress: does nothing without an Ingress Controller actually running in the cluster.

Storage provisioning chain:

Pod (references a PVC)
      |
      v
PersistentVolumeClaim (request: size + access mode + StorageClass name)
      |
      v
StorageClass (template: which CSI driver/provisioner, disk type/tier)
      |
      v
CSI controller plugin -> calls the real cloud disk API -> creates real storage
      |
      v
PersistentVolume (bound, cluster-scoped object representing that real disk)
      |
      v
CSI node plugin (on the Pod's node) -> attaches + mounts into the container

Access modes:
- ReadWriteOnce (RWO)  -> one NODE at a time (most cloud block storage: Azure Disk, EBS)
- ReadOnlyMany (ROX)   -> many nodes, read-only
- ReadWriteMany (RWX)  -> many nodes, read-write (needs a network filesystem: Azure Files, EFS)

Troubleshooting cheat sheet (this chapter):
- Service unreachable, everything "looks right" -> get endpoints (empty = selector mismatch or failing readiness)
- NetworkPolicy "not working"       -> confirm CNI plugin actually enforces NetworkPolicy at all
- Ingress: one path works, one doesn't -> describe ingress, compare Backends per rule
- PVC Bound, Pod still can't write   -> exec in, check id vs ls -la on mount path (fsGroup mismatch)
- StatefulSet Pod stuck Pending after reschedule -> get pv nodeAffinity vs get nodes -L topology.kubernetes.io/zone (zone-locked disk)
- Scaling a Deployment breaks some replicas -> get pvc/pv access mode (RWO can't multi-attach across nodes)`,

  selfCheck: [
    {
      id: "sc-1",
      question: "A Service's ClusterIP is valid and kubectl get svc shows it correctly, but requests to it never reach any Pod. What is the most likely first thing to check, and why?",
      options: [
        {
          text: "kubectl get endpoints for that Service — an empty list means the selector matches zero currently-Ready Pods, which is the single most common cause of this symptom",
          correct: true,
          explanation: "Correct — a Service's ClusterIP being valid only confirms the Service object exists; it says nothing about whether any Pod is actually backing it. Endpoints/EndpointSlices are the live list that kube-proxy actually routes traffic against.",
        },
        {
          text: "Whether CoreDNS is running, since DNS is what resolves the Service to its ClusterIP",
          correct: false,
          explanation: "Incorrect in this scenario — the question states the ClusterIP itself is already known and valid, so DNS resolution isn't the blocking factor; the problem is what happens after the packet reaches that address.",
        },
        {
          text: "Whether the Service's type is set to LoadBalancer instead of ClusterIP",
          correct: false,
          explanation: "Incorrect — Service type controls external exposure mechanism, not whether the Service has healthy backing Pods; a ClusterIP Service with correct Endpoints works fine for internal traffic.",
        },
      ],
    },
    {
      id: "sc-2",
      question: "An application's Deployment is scaled from 1 to 5 replicas. The original Pod keeps running fine, but the 4 new Pods are stuck Pending or failing to mount their volume. What's the most likely explanation?",
      options: [
        {
          text: "All 5 replicas reference the same PersistentVolumeClaim, and it's backed by ReadWriteOnce storage that can only attach to one node at a time",
          correct: true,
          explanation: "Correct — this is the classic access-mode mismatch: RWO storage (the default for most cloud block storage like Azure Disk) can only be attached to a single node, so replicas scheduled to other nodes can never successfully mount it.",
        },
        {
          text: "The HorizontalPodAutoscaler is fighting the manual scale command and resetting replicas back down",
          correct: false,
          explanation: "Incorrect — this describes an HPA conflict, which produces a fluctuating replica count over time, not new replicas specifically stuck on a volume mount/attach failure.",
        },
        {
          text: "The new replicas are missing a required NetworkPolicy allow-rule",
          correct: false,
          explanation: "Incorrect — a missing NetworkPolicy rule would block network traffic to/from a Pod once it's Running, not cause it to get stuck Pending or fail specifically at the volume-mount stage.",
        },
      ],
    },
  ],

  flashcards: [
    {
      id: "fc-1",
      front: "Is a Service's ClusterIP a real address that something listens on?",
      back: "No. It's purely a routing rule programmed into every node's iptables/IPVS rules by kube-proxy. Traffic sent to it gets rewritten (DNAT'd) to one of the Service's currently-healthy backing Pod IPs — nothing actually listens on the ClusterIP itself.",
    },
    {
      id: "fc-2",
      front: "Does creating an Ingress object route any traffic by itself?",
      back: "No. An Ingress object is only a set of routing rules. Traffic is only actually routed once an Ingress Controller (real Pods running in the cluster, matching the Ingress's ingressClassName) is installed and watching it.",
    },
    {
      id: "fc-3",
      front: "Why does a NetworkPolicy sometimes have zero real effect even though kubectl get networkpolicy shows it exists?",
      back: "The API server accepts and stores any NetworkPolicy object regardless of whether anything enforces it. If the cluster's CNI plugin doesn't implement NetworkPolicy enforcement, the policy is stored but silently never actually restricts any traffic.",
    },
    {
      id: "fc-4",
      front: "Why can't a ReadWriteOnce PersistentVolumeClaim simply be mounted by five Deployment replicas spread across five different nodes?",
      back: "ReadWriteOnce storage (the norm for cloud block storage like Azure Disk) can only be attached to one node at a time. Replicas on that same node can share the mount, but replicas scheduled to any other node cannot attach it at all — genuinely shared multi-node storage requires a ReadWriteMany-capable provisioner like Azure Files instead.",
    },
  ],
};
