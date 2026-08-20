import type { Chapter } from "../schema";
import { dockerCommands } from "./commands";

export const dockerFundamentals: Chapter = {
  id: "docker-fundamentals",
  slug: "fundamentals",
  categoryId: "docker",
  title: "Docker Fundamentals",
  description:
    "Images, layers, the Dockerfile build cache, containers, registries, volumes, and networking — how Docker actually isolates and ships a process, explained with DevOps and SRE context.",
  summary:
    "Docker packages an application and everything it needs to run into an image, then starts it as an isolated process — a container — using Linux namespaces and cgroups instead of a full virtual machine. Images are built in layers and cached; containers are ephemeral, disposable instances of an image plus a thin writable layer. Almost every Docker production incident (crash loops, OOM kills, disk full, network isolation) traces back to one of those core ideas.",

  whyItExists: `Before containers, the standard way to get consistent deployments was either "install everything by hand and hope the servers stay identical" or "give every service its own virtual machine." Both were painful:

- **"Works on my machine"** — an app that ran fine on a developer's laptop would break in staging or production because the actual OS packages, library versions, or config files differed subtly between environments. Nobody could reliably answer "what exactly does this app depend on?"
- **VM-per-app was heavy** — running one service per VM meant every single app paid the cost of a full guest OS: its own kernel, its own init system, minutes to boot, and gigabytes of disk/RAM overhead — even for a tiny 20MB service.
- **Dependency conflicts** — two apps on the same host needing different versions of the same library (Python 2 vs 3, different OpenSSL versions) forced awkward workarounds or, again, a full VM per app just for isolation.

Docker (built on ideas that already existed in the Linux kernel — namespaces, cgroups, chroot, and earlier tools like LXC) solves this by packaging an application **with its exact filesystem** (an image) and running it as an isolated **process** rather than an isolated **machine**. There's no second kernel to boot — the container shares the host's kernel — so startup is milliseconds instead of minutes, and overhead is megabytes instead of gigabytes. The image becomes the single, portable, versioned answer to "what does this app need to run," eliminating "works on my machine" by shipping the machine's relevant parts along with the code.`,

  simpleExplanation: `**Simple:** A virtual machine is like building an entire separate house — its own foundation, plumbing, and electrical system — just to give one tenant privacy. A container is like a private apartment: it shares the building's foundation and utilities (the host's kernel) but each tenant still has their own locked door, their own address, and can't see into anyone else's apartment. It's isolation without duplicating the whole building.

**Engineer:** A virtual machine virtualizes hardware — a hypervisor presents virtual CPU/disk/NIC to a full guest OS with its own kernel, which then boots and runs your process on top of that. A container virtualizes the *view* a single process has of an already-running kernel: Linux namespaces (pid, net, mnt, uts, ipc, user) give it its own process tree, network stack, filesystem mounts, and hostname, while cgroups cap how much CPU/memory/IO it's allowed to consume. No second kernel boots, no hypervisor is involved — it's the same kernel, just with the container's process unable to see or touch anything outside the boundaries the kernel enforces for it.`,

  underTheHood: `Here's exactly what happens when you run \`docker run -d -p 8080:8080 myapp:1.0\`:

1. **CLI → daemon.** The \`docker\` CLI is just a thin client — it sends the request over a Unix socket (or TCP) to the **Docker daemon** (\`dockerd\`), the long-running background service that does the actual work.
2. **Image resolution.** The daemon checks whether \`myapp:1.0\` exists locally; if not, it pulls the image manifest and layers from a registry (Docker Hub, ACR, ECR, etc.), verifying each layer by content digest.
3. **Handoff to containerd.** The daemon doesn't create containers itself anymore — it delegates to **containerd**, a separate daemon responsible for image storage, and to **runc** (an OCI-compliant low-level runtime) for actually creating the container process.
4. **Namespaces + cgroup.** runc asks the kernel to create a new set of **namespaces** for the container: pid (its own process tree, so its app is PID 1 inside), net (its own network stack/interfaces), mnt (its own filesystem view), uts (its own hostname), and ipc (isolated shared memory/semaphores). It also creates a **cgroup** to cap CPU shares, memory, and I/O for everything running inside those namespaces.
5. **Union filesystem.** runc assembles the container's root filesystem from the image's read-only layers stacked bottom-to-top (via a union filesystem like overlay2) plus a new, empty **writable layer** on top — any file the container creates or modifies at runtime goes into that writable layer only, never mutating the shared underlying image layers.
6. **exec the entrypoint.** Inside that new namespace/cgroup/filesystem, runc **forks and execs** the image's \`ENTRYPOINT\`/\`CMD\` — this is exactly the fork→exec pattern from ordinary Linux process creation, just happening inside a freshly walled-off namespace instead of the host's default one. That process becomes PID 1 of the container.
7. **Networking wiring.** Docker connects the container's new network namespace to a virtual bridge (\`docker0\` by default, or a user-defined bridge network) via a veth pair, assigns it a private IP, and — because you passed \`-p 8080:8080\` — installs an iptables/NAT rule forwarding host port 8080 to the container's port 8080.
8. **Handle back to the CLI.** containerd/runc report the running container's ID back up through the daemon to your \`docker\` CLI, which prints it and returns.

Nothing here required a new kernel or a hypervisor — every isolation mechanism (namespaces, cgroups, union filesystem) is a feature of the single Linux kernel the host is already running. This is precisely why containers start in milliseconds and VMs take minutes: a container is just a normal process, forked and exec'd like any other, wearing a kernel-enforced disguise that hides everything outside its namespace.`,

  architecture: {
    type: "flow",
    direction: "vertical",
    caption: "From source to a running container",
    nodes: [
      {
        id: "dockerfile",
        label: "Dockerfile",
        description: "A text file of instructions (FROM, COPY, RUN, ENTRYPOINT) describing how to assemble an image, layer by layer.",
      },
      {
        id: "docker-build",
        label: "docker build",
        description: "The daemon reads the Dockerfile, executes each instruction in its own intermediate container, and commits the result as a new cached layer.",
      },
      {
        id: "image",
        label: "Image",
        description: "The final artifact: an immutable, ordered stack of read-only layers plus metadata (entrypoint, exposed ports, env) — identified by a content digest and tagged with a human-readable name:version.",
      },
      {
        id: "registry",
        label: "Registry (docker push)",
        description: "A versioned storage service (Docker Hub, ACR, ECR, GHCR) that stores image manifests and layers so any host can pull the exact same bytes later.",
      },
      {
        id: "docker-pull",
        label: "docker pull",
        description: "A target host (a dev machine, CI runner, or Kubernetes node) downloads the image's manifest and any layers it doesn't already have cached locally.",
      },
      {
        id: "container",
        label: "Container",
        description: "A running instance of the image: its read-only layers plus one new writable layer, executing inside its own namespaces and cgroup as an isolated process on the host's kernel.",
      },
    ],
  },

  howItWorks: `Docker's whole model rests on a small number of ideas that show up in almost every question you'll troubleshoot:

**Images vs containers** — an image is a read-only, versioned template (like a class); a container is a running instance of it (like an object) plus one thin writable layer for anything it changes at runtime. You can start many containers from the same image; deleting a container never touches the image it came from.

**Layers and the build cache** — every Dockerfile instruction (\`FROM\`, \`RUN\`, \`COPY\`, ...) produces a new, independently cached, content-addressed layer stacked on the ones before it. \`docker build\` reuses a cached layer if that instruction and everything before it are unchanged; the moment one instruction's input changes, that layer *and every layer after it* must rebuild. This is why Dockerfiles put rarely-changing instructions (installing OS packages, dependency installs) before frequently-changing ones (\`COPY . .\` of your source code) — so an app-code change doesn't force a slow dependency reinstall.

**Dockerfile instructions** — \`FROM\` picks the base image; \`RUN\` executes a command and commits its filesystem result as a layer; \`COPY\`/\`ADD\` bring files from the build context into the image; \`WORKDIR\` sets the working directory for subsequent instructions; \`ENV\` sets environment variables baked into the image; \`EXPOSE\` documents (but does not publish) a port; \`ENTRYPOINT\`/\`CMD\` define the process that runs when a container starts; \`USER\` switches the effective user for subsequent instructions and the runtime process.

**Registries** — a registry is just versioned storage for images, addressed by \`repository:tag\` (a mutable, human-friendly pointer) or \`repository@sha256:digest\` (an immutable, content-addressed pointer). Pushing/pulling only transfers layers the destination doesn't already have.

**Volumes vs bind mounts** — a **volume** is storage fully managed by Docker, living under the daemon's data directory, independent of any host directory structure — the right choice for data a container should own (a database's data directory). A **bind mount** maps an arbitrary existing host path directly into the container — the right choice when you want the host and container to share the *same* files in real time (mounting source code into a dev container, or mounting \`/etc/localtime\`).

**Networking** — by default, Docker creates containers on a bridge network with a private IP; a user-defined bridge additionally gives you automatic DNS resolution between containers by name. \`-p hostPort:containerPort\` installs an iptables/NAT rule so traffic hitting the host's port gets forwarded into the container's private network namespace — without it, a container's exposed port is reachable from other containers on the same network, but not from outside the host.

**Multi-stage builds** — a single Dockerfile can have multiple \`FROM\` stages; an early stage can compile/build your app with a full toolchain (compilers, dev dependencies), and a later stage can \`COPY --from=<earlier-stage>\` only the compiled output into a minimal runtime base image. The build tools never end up in the final image, which is both smaller and has a meaningfully reduced attack surface.`,

  realWorldExample: `**Scenario:** A worker service that processes uploaded video files keeps mysteriously restarting in production every few hours, and every time it happens, \`docker logs\` shows the process just stops mid-log-line with nothing useful — no stack trace, no error message.

Investigation flow:
1. \`docker ps -a\` → the container shows \`Exited (137)\` — exit code 137 is a strong signal (128 + signal number; 137 = 128 + 9 = SIGKILL), meaning something forcibly killed the process, not the app exiting on its own.
2. \`docker inspect --format '{{json .State}}' <container>\` → \`"OOMKilled": true\`. Confirmed: the kernel's out-of-memory killer terminated the container's process, not the application logic.
3. \`docker inspect --format '{{.HostConfig.Memory}}' <container>\` → \`0\`, meaning **no memory limit was ever set**. Without a limit, cgroup accounting still tracks usage, but the container is effectively allowed to consume host memory until the kernel-wide OOM killer intervenes — usually taking down whatever process looks "worst" at that moment, which was this one.
4. \`docker stats\` while reproducing the workload → memory usage climbs steadily while processing large video files, consistent with the app loading whole files into memory rather than streaming them — a real memory leak/inefficiency in the app, not just a config gap.
5. Fix applied in two layers: set an explicit \`--memory 1g\` (or the Kubernetes equivalent \`resources.limits.memory\`) so a runaway container fails fast and predictably instead of destabilizing the whole host, **and** file a bug against the app to stream/chunk large file processing instead of loading entire files into memory.

This single incident touches image/container fundamentals (the process is just PID 1 inside a cgroup), the exact meaning of exit code 137, and why "no resource limit" isn't a neutral default — it just moves the failure from "predictable container restart" to "unpredictable host-wide instability."`,

  commands: dockerCommands,

  lab: {
    objective:
      "Build a small multi-stage Dockerfile for a simple app, compare the resulting image size and layer count against a naive single-stage build, and inspect exactly what's in each layer.",
    architecture:
      "Local Docker Engine → Dockerfile (build stage + runtime stage) → docker build → two images (naive vs multi-stage) → docker history / docker inspect for comparison.",
    prerequisites: [
      "Docker Engine installed and running locally (Docker Desktop or a Linux Docker install)",
      "A trivial app to containerize is enough — e.g. a single-file Node.js, Python, or Go 'hello world' HTTP server",
    ],
    steps: [
      "Write a naive single-stage Dockerfile: `FROM node:20` (or your language's full base image), `COPY . .`, `RUN npm install`, `CMD [\"node\", \"server.js\"]`.",
      "Build it and tag it: `docker build -t app:naive .` then check its size with `docker images app:naive`.",
      "Write a multi-stage version: an earlier stage `FROM node:20 AS build` that installs dependencies and builds/compiles, and a final stage `FROM node:20-slim` (or `-alpine`) that only does `COPY --from=build /app/dist ./dist` and `COPY --from=build /app/node_modules ./node_modules` for just the runtime files it needs.",
      "Build it: `docker build -t app:multistage .` and compare sizes: `docker images | grep app`.",
      "Run `docker history app:naive` and `docker history app:multistage` side by side to see exactly which instructions contributed how much size to each layer.",
      "Run both containers and confirm they both still serve the same response, proving the multi-stage image is functionally equivalent but smaller.",
    ],
    expectedOutput:
      "The multi-stage image should be noticeably smaller than the naive one (often by hundreds of MB, depending on base image and dependencies), and `docker history` on the multi-stage image should show no trace of build-time-only tools/dependencies in the final layers.",
    challenge:
      "Add a `.dockerignore` file excluding `node_modules`, `.git`, and any local `.env` file, then rebuild and confirm (via `docker build`'s reported 'Sending build context' size, or by checking `docker history`) that the build context sent to the daemon shrank and nothing sensitive was baked into a layer.",
    solution:
      "Multi-stage builds work because each `FROM` starts a fresh, independent layer stack — only files explicitly copied forward with `COPY --from=<stage>` survive into the next stage. Build-only tools (compilers, dev dependencies, source before transpilation) that exist in an earlier stage are never present in the final image at all, not merely hidden. A `.dockerignore` matters because everything in the build context is sent to the daemon and is a candidate for accidentally landing in a layer via a broad `COPY . .`.",
    interviewTakeaway:
      "Being able to explain *why* a multi-stage build reduces both image size and attack surface — not just that it does — is a common interview differentiator: it's because unreferenced earlier stages are discarded entirely, not compressed or hidden, so build tools and intermediate artifacts genuinely never exist in the shipped image.",
  },

  troubleshootingScenarios: [
    {
      id: "container-exits-immediately",
      title: "Container exits immediately after starting",
      symptoms: [
        "`docker run` returns instantly and `docker ps` shows nothing",
        "`docker ps -a` shows the container with status `Exited (0)` or `Exited (1)` within a second of starting",
        "No obvious crash — the container just isn't running",
      ],
      possibleCauses: [
        "The image's ENTRYPOINT/CMD process finished its work and exited normally (e.g. it wasn't meant to be a long-running daemon) — this is expected behavior for many CLI-style images, not a bug",
        "The main process crashed immediately due to a missing environment variable, config file, or a bad CMD override",
        "The process failed to bind its expected port (e.g. already in use, or trying to bind a privileged port as a non-root user)",
        "The container's process forked into the background and its parent (PID 1) exited, taking the whole container down with it — since a container's lifecycle is tied to PID 1, not to 'is any process still running'",
      ],
      commands: ["docker ps -a", "docker logs <container>", "docker inspect --format '{{.State.ExitCode}}' <container>", "docker run -it <image> sh"],
      rootCause: "`docker logs` on the exited container almost always shows the actual error (stack trace, 'address already in use', missing env var) within the last few lines of output.",
      fix: "Address the actual cause shown in the logs — set the missing env var/config, fix the port conflict, or if the image was only ever meant to run a one-shot command, run it interactively with `-it` and an explicit long-running foreground process instead.",
      prevention: "Make the main process run in the foreground (never daemonize/fork itself inside the container), fail loudly and log clearly on missing configuration, and add a `HEALTHCHECK` so silent failures are caught quickly.",
    },
    {
      id: "container-network-dns-fails",
      title: "Container can't reach the network, or DNS resolution fails inside it",
      symptoms: [
        "`curl` to an external URL times out from inside the container, but works fine from the host",
        "`ping`/`curl` to another container by name fails with 'could not resolve host'",
        "The app logs connection or DNS errors that never happen when run directly on the host",
      ],
      possibleCauses: [
        "The container is on the default `bridge` network, which does not provide automatic DNS resolution between containers by name (only user-defined networks do)",
        "The container's `/etc/resolv.conf` points to a DNS server the container's network namespace can't actually reach (common on restrictive corporate VPNs)",
        "A required outbound port/protocol is blocked by a host or cloud-level firewall rule that doesn't apply to the host itself",
        "The container isn't attached to the network it needs to be on at all",
      ],
      commands: ["docker network ls", "docker network inspect <network>", "docker exec <container> cat /etc/resolv.conf", "docker exec <container> nslookup <target>", "docker inspect --format '{{.NetworkSettings.Networks}}' <container>"],
      rootCause: "Most commonly: two containers were expected to reach each other by name but are either on the default bridge network (no DNS) or on two different networks entirely.",
      fix: "Create (or identify) a user-defined bridge network, attach both containers to it with `docker network connect`, and reference the other container by its container/service name instead of an IP.",
      prevention: "Always create an explicit user-defined network for related containers (or let `docker compose` do it automatically) instead of relying on the default bridge network's behavior.",
    },
    {
      id: "disk-fills-from-images",
      title: "Host disk fills up from unpruned images, containers, and layers",
      symptoms: [
        "`df -h` shows the filesystem backing Docker's data root (commonly `/var/lib/docker`) climbing toward 100%",
        "`docker build`/`docker pull` start failing with 'no space left on device'",
        "The host has been running CI builds or frequent deploys for weeks without any cleanup",
      ],
      possibleCauses: [
        "Every CI build produces new image layers and dangling (untagged) images that are never removed",
        "Stopped containers accumulate because `--rm` wasn't used and nothing ever cleans them up",
        "Build cache and unused volumes silently grow over time",
        "Log files inside long-running containers grow unbounded if the daemon's logging driver has no size/rotation limit configured",
      ],
      commands: ["df -h", "docker system df", "docker system df -v", "docker image prune -a", "docker container prune", "docker volume prune", "docker system prune -a --volumes"],
      rootCause: "`docker system df -v` breaks down exactly how much space images, containers, and volumes are each consuming, quickly identifying the biggest contributor.",
      fix: "Prune the specific category that's actually the problem rather than blindly running `docker system prune -a --volumes` (which also deletes volumes — potentially real data) — remove dangling images, stopped containers, and unused build cache first.",
      prevention: "Schedule regular pruning on CI/build hosts, tag images so only intentionally-kept versions survive prune filters, and configure the logging driver with `max-size`/`max-file` so container logs can't grow unbounded either.",
    },
  ],

  commonMistakes: [
    "Running the container process as root (the implicit default) instead of adding a `USER` instruction — if the app is compromised, the attacker has root inside the container and a much easier path to escalate further.",
    "Using the `latest` tag in production deployments — it's a mutable pointer, so the same deployment manifest can silently pull a completely different image tomorrow than it did today, breaking reproducibility and rollback.",
    "Building large, bloated images from a full OS base image (or skipping multi-stage builds) — slower pulls, slower deploys, larger attack surface, and more CVEs to patch for tools the running app never actually needs.",
    "Passing secrets (API keys, passwords) as build-time `ARG`s or `COPY`ing a secrets file into an image layer — even if a later layer deletes the file, the secret remains recoverable in the earlier layer's history.",
    "Running containers with no `--memory`/`--cpus` limits in production, so a single leaking or runaway container can destabilize an entire shared host via the kernel OOM killer.",
    "Writing `COPY . .` before installing dependencies in the Dockerfile, so every source code change invalidates the dependency-install layer's cache and forces a slow reinstall on every single build.",
  ],

  bestPractices: [
    "Add an explicit non-root `USER` in the Dockerfile and run the application as that user, only using root transiently (if at all) for setup steps.",
    "Pin base images and dependency versions explicitly, and deploy by immutable tag or digest (e.g. the git SHA) rather than `latest`.",
    "Use multi-stage builds and a minimal runtime base (`-slim`, `-alpine`, or distroless) so the shipped image contains only what the running app actually needs.",
    "Order Dockerfile instructions from least-to-most frequently changing (OS packages → dependency manifests/install → application source) to maximize build cache reuse.",
    "Pass secrets at runtime (mounted files, environment variables from a secret manager, or Docker/Kubernetes secrets) — never bake them into an image layer via `ARG`, `ENV`, or `COPY`.",
    "Set explicit memory and CPU limits on every container so a single misbehaving process fails predictably instead of destabilizing the whole host.",
  ],

  relatedConcepts: [
    { label: "Kubernetes", href: "/kubernetes" },
    { label: "Helm", href: "/helm" },
    { label: "Linux Fundamentals", href: "/linux/fundamentals" },
  ],

  interviewQuestions: [
    {
      id: "q-beginner",
      level: "beginner",
      question: "What is the difference between a Docker image and a Docker container?",
      answer:
        "An image is a read-only, versioned template made of stacked layers — it never changes once built. A container is a running instance of that image plus one new writable layer for anything it creates or modifies at runtime; you can start many independent containers from the same image, and removing a container never affects the image it came from.",
    },
    {
      id: "q-intermediate",
      level: "intermediate",
      question: "Why does Docker's build cache sometimes rebuild a layer you didn't expect to change, and how do you avoid it?",
      answer:
        "Each Dockerfile instruction's cache is invalidated if that instruction's own input changes (e.g. the file list/content for a COPY) or if any earlier layer in the stack was invalidated — a cache miss cascades to every instruction after it. You avoid unnecessary rebuilds by ordering instructions from least to most frequently changing: install OS packages and dependencies (which change rarely) before copying application source code (which changes on every commit).",
    },
    {
      id: "q-advanced",
      level: "advanced",
      question: "Walk through exactly what happens at the OS level between `docker run` and your application code executing.",
      answer:
        "The Docker CLI sends the request to the dockerd daemon, which resolves the image (pulling it if needed) and hands off to containerd, which uses runc to create new Linux namespaces (pid, net, mnt, uts, ipc) and a cgroup for the container. runc assembles the container's root filesystem by union-mounting the image's read-only layers plus a new writable layer, then forks and execs the image's entrypoint inside that namespace — that process becomes PID 1 of the container. Networking is wired up via a veth pair to a bridge, with iptables/NAT rules installed for any published ports.",
    },
    {
      id: "q-scenario",
      level: "scenario",
      question: "A container keeps restarting with exit code 137 and no useful error in `docker logs`. How do you find the root cause?",
      answer:
        "Exit code 137 is 128 + signal 9 (SIGKILL), so something forcibly killed the process rather than it exiting on its own — logs are silent because the kill is external, not application-driven. Run `docker inspect --format '{{json .State}}' <container>` and check the `OOMKilled` field; if true, the kernel OOM killer terminated it because it exceeded its memory limit (or had none at all). Confirm with `docker stats` while reproducing the load to see memory climbing, then either set/raise an explicit `--memory` limit or fix the underlying memory growth in the application.",
    },
    {
      id: "q-senior",
      level: "senior",
      question: "How would you design a container build and deployment pipeline to minimize both image size and the risk of leaked secrets, at scale across many teams?",
      answer:
        "Standardize on multi-stage builds with a minimal, centrally maintained base image (slim/alpine/distroless) so build tools never reach the final layer, and enforce this via a shared Dockerfile template or linter rather than trusting every team individually. Ban secrets from build ARGs/ENV/COPY entirely — require them to be injected at runtime from a secrets manager or orchestrator-native secret objects, and add a pipeline scan (e.g. layer/history inspection or a dedicated secret-scanning tool) that fails the build if a credential pattern is detected in any layer. Require immutable tagging (git SHA or content digest) for every deployed image, prohibit `latest` in production manifests, and run scheduled image pruning plus vulnerability scanning against the registry so bloated or CVE-laden images don't silently accumulate across teams.",
    },
  ],

  quickRecall: `Docker request path for "docker run":

docker CLI
      ↓ (Unix socket / TCP)
dockerd (daemon) — resolves/pulls image
      ↓
containerd — manages image storage, hands off to runc
      ↓
runc — creates namespaces (pid/net/mnt/uts/ipc) + cgroup
      ↓
Union filesystem: image RO layers + new writable layer
      ↓
fork + exec entrypoint → becomes PID 1 of the container

Image → container: same idea as class → object.
Exit code 137 = 128 + SIGKILL(9) → check docker inspect .State.OOMKilled.
Build cache rule: order Dockerfile least-changing → most-changing (deps before source).
Volume = Docker-managed storage. Bind mount = arbitrary host path shared in.
Default bridge = no container-name DNS. User-defined bridge = DNS between containers.`,

  selfCheck: [
    {
      id: "sc-1",
      question: "A container exits with code 137 shortly after starting. What does this most strongly suggest?",
      options: [
        { text: "The application logged an unhandled exception and exited cleanly on its own", correct: false, explanation: "Incorrect — a normal unhandled application exit typically produces a different, application-specific exit code, and usually leaves an error visible in the logs right before exit." },
        { text: "Something sent the container's PID 1 process SIGKILL — commonly the kernel OOM killer if no/too-low a memory limit was set", correct: true, explanation: "Correct — 137 = 128 + 9 (SIGKILL). Check `docker inspect`'s `.State.OOMKilled` field to confirm, and check for a missing or too-low `--memory` limit." },
        { text: "The image failed to pull correctly from the registry", correct: false, explanation: "Incorrect — a failed pull would produce a pull error before the container ever starts, not an exit code from a running container." },
      ],
    },
    {
      id: "sc-2",
      question: "Why does putting `COPY package.json .` and `RUN npm install` before `COPY . .` in a Dockerfile speed up repeated builds?",
      options: [
        { text: "It reduces the final image size", correct: false, explanation: "Incorrect — instruction order affects build cache reuse, not the final image's size; the same files end up in the image either way." },
        { text: "Docker's layer cache can reuse the dependency-install layer as long as package.json hasn't changed, even if application source code changed", correct: true, explanation: "Correct — each instruction is cached based on its own inputs; if `package.json` is unchanged, the (often slow) `npm install` layer is reused, and only the later `COPY . .` layer (and after) needs to rebuild." },
        { text: "It's required syntax — Docker will error if COPY . . comes before installing dependencies", correct: false, explanation: "Incorrect — there's no syntax requirement; the ordering is a performance best practice for cache reuse, not a Dockerfile requirement." },
      ],
    },
  ],

  flashcards: [
    { id: "fc-1", front: "What isolation mechanisms does a Linux container actually use (no VM involved)?", back: "Namespaces (pid, net, mnt, uts, ipc, user) for isolated views of the system, and cgroups for capping/limiting resource usage (CPU, memory, I/O) — both are kernel features; no hypervisor or second kernel is involved." },
    { id: "fc-2", front: "What's the practical difference between a Docker volume and a bind mount?", back: "A volume is storage fully managed by Docker under its own data directory, independent of host path structure — best for data a container should own (e.g. a database). A bind mount maps an existing, arbitrary host path directly into the container — best when host and container need to share the same live files (e.g. mounting source code in development)." },
    { id: "fc-3", front: "Why are multi-stage builds smaller and more secure than single-stage builds?", back: "Each `FROM` starts an independent layer stack; only files explicitly copied forward with `COPY --from=<stage>` survive into later stages. Build-only tools, compilers, and intermediate artifacts in earlier stages never exist in the final image at all — not hidden, genuinely absent." },
    { id: "fc-4", front: "Why does the default Docker bridge network not let containers resolve each other by name, but a user-defined bridge does?", back: "Docker only runs its embedded DNS resolver for containers on user-defined networks; the legacy default `bridge` network predates that feature and only supports linking by IP or legacy `--link`, not automatic name-based DNS." },
  ],

  comparisons: [
    {
      id: "vm-vs-container",
      title: "VM vs Container",
      columns: ["Virtual Machine", "Container"],
      rows: [
        { aspect: "Isolation mechanism", values: ["Hypervisor virtualizes hardware; each VM runs its own full guest OS and kernel", "Linux namespaces + cgroups isolate a process's view of the same host kernel — no second kernel involved"] },
        { aspect: "Boot time", values: ["Minutes — a full OS kernel and init system must boot", "Milliseconds to low seconds — it's just a process starting (fork + exec) inside existing namespaces"] },
        { aspect: "Resource overhead", values: ["Gigabytes of disk/RAM per instance (full OS, own kernel memory footprint)", "Megabytes typically — only the app and its dependencies; kernel is shared across all containers on the host"] },
        { aspect: "Typical use case", values: ["Strong security/kernel-level isolation between untrusted tenants; running different OS types side by side", "Packaging and running one application/service consistently and cheaply across dev, CI, and production"] },
      ],
    },
  ],
};
