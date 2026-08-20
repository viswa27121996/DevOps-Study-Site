import type { Chapter } from "../schema";
import { devsecopsCommands } from "./commands";

export const devsecopsFundamentals: Chapter = {
  id: "devsecops-fundamentals",
  slug: "fundamentals",
  categoryId: "devsecops",
  title: "DevSecOps Fundamentals",
  description:
    "Shift-left security, secrets management, secret/dependency/container scanning, SAST vs DAST, SBOMs, and least-privilege pipeline identities — how security becomes a set of automated gates inside CI/CD instead of a manual review at the end.",
  summary:
    "DevSecOps means security checks run continuously and automatically at every stage of the software delivery pipeline — as code is committed, as dependencies are added, as images are built — instead of as a single manual review gate right before release. The core practices are: never store secrets in plaintext (pull them from a vault at runtime), scan for accidentally committed credentials, scan dependencies and container images for known vulnerabilities, analyze code both statically (SAST) and while running (DAST), maintain an SBOM so you can instantly answer 'are we affected by this CVE', and apply least-privilege identities to the pipeline itself. Each of these becomes a gate in CI/CD: some block the pipeline on failure, others only warn, and the difference is a deliberate, triaged decision — not an accident.",

  whyItExists: `For a long time, "security" in most organizations meant a separate team that showed up right before a release with a checklist, a manual code review, and sometimes a penetration test — all happening days or weeks after the code was actually written.

This created two structural problems:

- **It was a bottleneck.** Every release had to wait in a queue for a security team that wasn't part of the day-to-day development flow. The faster engineering wanted to ship, the more painful this manual gate became, and the incentive was often to skip or rush it under deadline pressure.
- **Issues were found far too late to fix cheaply.** A vulnerability found in a design review costs a conversation. The same vulnerability found in code review costs a few changed lines. Found in a pre-release security audit, it costs a scramble to patch and re-test right before a deadline. Found in production after an incident, it costs an emergency rollback, a forensic investigation, customer notification, and possibly regulatory exposure. The cost of fixing the same underlying issue grows by roughly an order of magnitude at each later stage it's caught.

DevSecOps exists to break this pattern by pushing security checks as early as possible in the pipeline — ideally to commit or pull-request time — and by automating them so they run on every single change instead of once before a release. "Shift-left" is the shorthand for this: move security left on the timeline, from "after deployment" toward "at commit." It doesn't eliminate the need for security expertise; it changes security's role from a gatekeeper reviewing finished work to a set of automated, continuously-running gates plus a team that defines, tunes, and triages what those gates catch.`,

  simpleExplanation: `**Simple:** Old-style security is like an inspector who only checks your house for problems right before you sell it — by then, fixing a cracked foundation means tearing open walls that are already finished. DevSecOps is like having a building inspector check the foundation while it's being poured, check the framing before drywall goes up, and check the wiring before it's sealed behind a wall — catching every problem at the cheapest possible point, while it's still easy to fix.

**Engineer:** Traditional security review is a manual, point-in-time gate applied to a mostly-finished artifact, right before release — expensive because remediation at that stage often means reopening already-completed work under time pressure. DevSecOps replaces (or supplements) that single gate with multiple automated, continuously-running checks embedded directly in the CI/CD pipeline — secret scanning on every commit, SAST on every pull request, dependency and image scanning on every build, DAST against every staging deploy — each one running in seconds to minutes instead of days, and each one catching its class of issue at the earliest pipeline stage where it's technically detectable.`,

  underTheHood: `Container image scanning is the practice worth understanding in detail, because it's the step that most directly touches the immutable artifact you actually deploy. Here's what a scanner like Trivy or Docker Scout actually does against an image:

1. **Pull and unpack each layer.** The scanner pulls the image's manifest and layers (the same content-addressed, stacked layers from the Docker build process) and unpacks them one at a time into a temporary filesystem view, reconstructing what the final container's root filesystem actually contains.
2. **Fingerprint installed OS packages.** It reads each layer's package manager metadata — the dpkg/apt database on Debian-based images, the apk database on Alpine, the rpm database on RHEL/CentOS-based images — to build an exact list of installed OS packages and their versions.
3. **Fingerprint application-layer dependencies.** It also looks for language-ecosystem manifests baked into the image at build time: a Node app's \`package-lock.json\` or installed \`node_modules\`, a Python app's installed pip packages, a Java app's bundled JARs and their Maven coordinates, a Go binary's embedded module list. This is why "container scanning" catches more than "OS scanning" alone — a vulnerable npm package copied into the image is just as visible as a vulnerable system library.
4. **Match against vulnerability databases.** Every package name and version is checked against known-vulnerability feeds — the National Vulnerability Database (NVD), plus ecosystem-specific advisories (npm advisories, PyPI advisories, distro security trackers) — to find which installed versions have a published CVE affecting them.
5. **Report by severity.** Matches are reported with a severity (critical/high/medium/low, typically CVSS-based), whether a fixed version is available, and which layer introduced the vulnerable package — so a team can tell not just "you have a critical CVE" but "it came from this base image, not your own code."

Why the same image gets scanned repeatedly at different points, and again later in the registry: **the image's contents are fixed the moment it's built, but the vulnerability databases are not.** New CVEs are disclosed daily against existing, unchanged software. An image that scanned clean at build time on Monday can be sitting in a registry — or worse, running in production — on Friday when a critical CVE is disclosed against a library it contains, and nothing about the image itself has to change for that to become true. This is why a build-time scan and a periodic re-scan of already-deployed images are both necessary and serve different purposes: build-time scanning stops a known-bad image from ever shipping; periodic re-scanning is the only way to find out that a previously-clean, already-running image has quietly become vulnerable as the world's knowledge of vulnerabilities changed around it.`,

  architecture: {
    type: "flow",
    direction: "vertical",
    caption: "Security gates inside a CI/CD pipeline",
    nodes: [
      {
        id: "code-commit",
        label: "Code Commit / Pull Request",
        description:
          "A developer pushes code or opens a PR. This is the earliest possible point to catch an issue — shift-left means starting here, not at release time.",
      },
      {
        id: "secret-scan",
        label: "Secret Scan",
        description:
          "Scans the diff (and ideally full history) for credential-shaped strings — API keys, private keys, connection strings. On a match, the pipeline blocks immediately: a leaked secret is treated as compromised the moment it's committed, so this gate never merely warns.",
      },
      {
        id: "sast",
        label: "SAST (Static Analysis)",
        description:
          "Analyzes source code without executing it, flagging risky patterns (SQL built via string concatenation, hardcoded secrets, unsanitized input reaching a dangerous sink). Typically blocks on high/critical findings, warns on lower-severity ones to avoid false-positive fatigue.",
      },
      {
        id: "dependency-scan",
        label: "Dependency Scan",
        description:
          "Checks the project's declared third-party libraries against known-vulnerability databases. Blocks on critical/high vulnerabilities with an available fix; a vulnerability with no fix yet is usually a triaged warning, tracked rather than blocking every build indefinitely.",
      },
      {
        id: "build",
        label: "Build",
        description:
          "Compiles/packages the application and produces the container image. Nothing security-specific happens here, but it's the point after which the artifact is fixed — everything downstream scans this exact, immutable output.",
      },
      {
        id: "container-scan",
        label: "Container / Image Scan",
        description:
          "Unpacks the built image's layers and matches installed OS packages and bundled application dependencies against vulnerability databases. Blocks the pipeline on unfixed critical CVEs in code paths actually reachable; known-but-unexploitable or fix-pending lower-severity findings are typically logged, not blocking.",
      },
      {
        id: "sbom-generated",
        label: "SBOM Generated",
        description:
          "A full manifest of every OS package and dependency in the built image is generated and archived alongside it. Never blocks the pipeline — its value is entirely downstream, the moment a new CVE needs to be checked against everything already shipped.",
      },
      {
        id: "deploy",
        label: "Deploy (least-privilege identity)",
        description:
          "The pipeline's deployment step authenticates using a scoped service identity (e.g. an Azure managed identity or a narrowly-scoped service principal) with only the specific permissions needed to deploy this one service — not a broad admin credential. A misconfigured or overly broad identity here is itself a security gate failure worth blocking on.",
      },
      {
        id: "runtime-monitoring",
        label: "Runtime Security Monitoring",
        description:
          "After deployment, DAST scans and runtime tools continue watching the live application and its actual behavior — catching issues (misconfigured headers, live injection points, unexpected outbound connections) that only exist once the app is actually running. This stage warns and alerts; it doesn't block a pipeline that already finished, but it can trigger a rollback or an incident.",
      },
    ],
  },

  howItWorks: `A few core practices make up most of what "DevSecOps" means in day-to-day pipeline work:

**Secrets management** — the rule is simple: no plaintext secret (API key, database password, TLS private key) should ever live in source code, a config file committed to git, or even a CI/CD variable stored unencrypted. Instead, secrets live in a dedicated vault (Azure Key Vault, HashiCorp Vault, AWS Secrets Manager) and are pulled at *runtime* by an application or pipeline step that authenticates to the vault using its own identity — not a stored credential. This means a secret can be rotated, access can be revoked, and every access is logged, none of which is possible once a secret has been copy-pasted into a dozen places.

**Secret scanning** — a tool (like Gitleaks or GitHub's built-in secret scanning) checks every commit — and ideally full repository history, not just the latest diff — for patterns matching known credential formats. Because a secret committed to git remains recoverable in history even after a later commit "removes" it, the only real fix once one leaks is to rotate the actual credential, not just delete the line.

**Dependency scanning** — checks the third-party libraries a project explicitly declares (via package.json, requirements.txt, pom.xml, go.mod) against databases of known-vulnerable versions. This catches supply-chain risk in code your team didn't write but ships anyway.

**Container/image scanning** — as detailed above, unpacks a built image and matches everything installed inside it — OS packages and application dependencies alike — against vulnerability databases, catching risk baked into the final deployable artifact, including from the base image you chose.

**SAST vs DAST** — SAST (Static Application Security Testing) analyzes source code without running it, so it can catch a problem the moment code is written, before there's even a running system to attack, but it can't see runtime-only issues like a misconfigured server header or an authentication bypass that only exists in the deployed configuration. DAST (Dynamic Application Security Testing) attacks a running application over the network the way a real attacker would, so it catches exactly those runtime issues, but it needs a live environment and runs much later in the pipeline than SAST can. Mature pipelines run both, because they catch different, mostly non-overlapping classes of problems.

**SBOM (Software Bill of Materials)** — a structured, machine-readable manifest (CycloneDX or SPDX format) listing every OS package and dependency present in a specific build, generated automatically alongside the image and archived. Its entire value is realized later: when a new CVE is announced in some widely-used library, an SBOM lets you query "which of our deployed services contain this exact library version" in minutes, instead of manually inspecting every service's dependency tree by hand.

**IAM / RBAC / least privilege for pipelines** — a CI/CD pipeline itself is a privileged actor: it can build, push images, and deploy to production. Its service identity (an Azure service principal, a managed identity, a CI runner's cloud credentials) should be scoped to exactly the actions it needs for exactly the resources it touches — never a broad admin/owner role "to avoid permission issues." A compromised pipeline with least-privilege access can do limited damage; a compromised pipeline with broad admin rights is a direct path to compromising everything the organization runs.

**Gates: block vs. warn** — not every finding should stop a release. A gate should block the pipeline when a finding is both severe and actionable (a fixable critical CVE, a confirmed leaked secret, a clear SQL injection pattern). A gate should warn-only when a finding is low severity, has no available fix yet, or has a high false-positive rate for that specific rule — otherwise developers quickly learn to route around (or silence) a gate that blocks on noise, which defeats its purpose entirely.`,

  realWorldExample: `**Scenario:** A critical remote-code-execution CVE is publicly disclosed in a widely used logging library (the kind of library that quietly ends up as a transitive dependency in a large fraction of Java or Node services across an organization).

**Without an SBOM:** Security sends an urgent notice to every team: "check if you use this library, and if so, which version." Each team has to manually inspect their dependency tree — often several layers deep, since the vulnerable library is frequently a *transitive* dependency pulled in by something else, not something any team directly added themselves. Some teams check their top-level manifest and incorrectly report "not affected" without realizing the vulnerable version is buried three dependencies deep. This process takes days, involves dozens of engineers doing manual inventory work under pressure, and the organization can't confidently say it's fully remediated until every single team has finished checking.

**With an SBOM archived for every deployed image:** Security runs one query — "which archived SBOMs contain this exact library, in any affected version range, at any dependency depth" — against the central SBOM store. In minutes, they have an exact, complete list of every affected service, the specific image tag each is running, and can immediately prioritize patching by which services are internet-facing versus internal. The difference isn't just speed; it's the difference between a confident, complete answer and a best-effort manual survey that may still be missing something days later.

This is precisely why SBOM generation is worth the (small) build-time cost even though it never blocks a pipeline on its own — its payoff shows up entirely on the day you didn't expect to need it.`,

  commands: devsecopsCommands,

  lab: {
    objective:
      "Scan a sample container image for known vulnerabilities using Trivy, triage the findings by severity and fix availability, and decide which findings should block a release versus which should be tracked and deferred.",
    architecture:
      "Local Docker Engine → pull a sample public image → Trivy (image scanner) → vulnerability report (table/JSON) → manual triage by severity + fixed-version availability.",
    prerequisites: [
      "Docker Engine installed and running locally",
      "Trivy installed locally (or run via its own container: `docker run aquasec/trivy`)",
      "Network access to pull a public image and to Trivy's vulnerability database on first run",
    ],
    steps: [
      "Pull a deliberately older, dependency-heavy public image to scan, e.g. `docker pull node:18` (an older tag is likely to have accumulated known CVEs by now).",
      "Run a full scan and review everything found: `trivy image node:18`.",
      "Re-run scoped to only actionable severities: `trivy image --severity CRITICAL,HIGH node:18`.",
      "For each CRITICAL/HIGH finding, note whether a fixed version is listed — re-run with `--ignore-unfixed` to see how many findings disappear once you exclude vulnerabilities with no available fix yet.",
      "Generate a machine-readable report for a hypothetical pipeline gate: `trivy image --severity CRITICAL,HIGH --exit-code 1 --format json -o report.json node:18` and check the process exit code.",
      "Write a one-paragraph triage decision: which findings (if any) should block a release today, which should be tracked as a follow-up, and why.",
    ],
    expectedOutput:
      "A table (or JSON) of CVEs grouped by severity, each with an affected package, installed version, and (where available) a fixed version. `--ignore-unfixed` should visibly shrink the actionable list, and `--exit-code 1` should cause the command to exit non-zero when CRITICAL/HIGH findings exist — the exact signal a CI pipeline step would use to fail the build.",
    challenge:
      "Generate an SBOM for the same image with Syft (`syft node:18 -o cyclonedx-json > sbom.json`), then, without re-scanning, answer 'does this image contain this specific package?' by grepping the SBOM file directly — simulating the exact workflow a team would use during a CVE fire drill.",
    solution:
      "Vulnerabilities with no fixed version available shouldn't unconditionally block a pipeline forever — since there's nothing actionable to change today — but they should never be silently ignored either; they belong in a tracked backlog re-checked on a schedule (or automatically re-evaluated on the next scheduled re-scan) until a fix ships. Findings with a fixed version and CRITICAL/HIGH severity are the clearest case for blocking. The SBOM-grep exercise demonstrates why archiving an SBOM per build matters: it turns 'is this specific package present, and at what version' into a fast, offline lookup instead of requiring a live re-scan of an image that may no longer even be running anywhere.",
    interviewTakeaway:
      "Being able to explain the difference between 'this scanner found a vulnerability' and 'this vulnerability should block the release' — i.e. actually triaging by severity and fix availability instead of treating every finding identically — is exactly the judgment interviewers are checking for when they ask about vulnerability management maturity.",
  },

  troubleshootingScenarios: [
    {
      id: "scan-blocks-on-unfixed-low-cve",
      title: "Every build is blocked by a low-severity CVE that has no available fix",
      symptoms: [
        "The container scan gate fails on every single build, including ones that changed nothing related to the flagged package",
        "The flagged CVE is low or medium severity, in a package that isn't part of any network-reachable code path",
        "The vendor/maintainer has marked the CVE as 'won't fix' or has not shipped a patched version",
        "Engineers are increasingly frustrated and starting to ask how to disable the scan gate entirely",
      ],
      possibleCauses: [
        "The scan gate is configured to block on any finding at or above a severity threshold, with no separate handling for 'no fix currently exists'",
        "There's no allowlist/exception mechanism for a specific CVE that's been reviewed and accepted as low risk",
        "Nobody has actually confirmed whether the vulnerable code path is reachable at all in this application's usage of the package",
      ],
      commands: [
        "trivy image --ignore-unfixed image:tag",
        "trivy image --severity CRITICAL,HIGH image:tag",
      ],
      rootCause:
        "The gate conflates 'a vulnerability exists' with 'this build should be blocked,' when in reality a finding with no available fix and no reachable exploit path is not something blocking the pipeline can actually resolve — blocking only stops shipping unrelated, legitimate changes.",
      fix:
        "Add a documented, time-bound, CVE-specific exception (an allowlist entry with an owner and a review date) so this specific finding stops blocking builds while remaining visible in reports, and track it separately until a fix ships or the dependency is replaced.",
      prevention:
        "Configure the scan gate from the start to distinguish 'has a fix, is severe, blocks the build' from 'no fix yet, or low severity, gets tracked and reviewed on a schedule' — and require a documented exception (not a silent ignore) for anything excluded from blocking.",
    },
    {
      id: "secret-committed-to-git-history",
      title: "A secret was accidentally committed to git history",
      symptoms: [
        "A secret scanner (or a teammate) flags a real API key/credential inside a commit, possibly several commits back",
        "The offending commit has already been pushed and may have been pulled by other developers or picked up by CI",
        "Simply deleting the line and committing a fix leaves the secret fully recoverable in git history",
      ],
      possibleCauses: [
        "A developer committed a local config or .env file that wasn't excluded via .gitignore",
        "A secret was hardcoded temporarily for local testing and never removed before committing",
        "No pre-commit secret-scanning hook was in place to catch it before the push",
      ],
      commands: [
        "gitleaks detect --source . --report-format json",
        "git log -p -- path/to/file",
      ],
      rootCause:
        "Once a commit containing a secret is pushed, that secret exists permanently in git history (and possibly in every clone, fork, or CI cache) regardless of any later commit that removes it — the file diff at that historical commit is still retrievable by anyone with repo access.",
      fix:
        "Treat the credential itself as compromised: rotate/revoke it immediately at the source system (this is the only step that actually neutralizes the exposure), then separately address the git history (e.g. via history-rewriting tools) as cleanup — but rotation must happen first and is non-negotiable, since a rewritten history doesn't retroactively un-expose a secret that was already pushed and potentially cloned elsewhere.",
      prevention:
        "Enforce secret scanning as a pre-commit hook (catches it before it ever leaves the developer's machine) plus a CI-level full-history scan as a backstop, and eliminate the root cause by never allowing real secrets in local config files that aren't explicitly gitignored — use a vault reference or a local-only, never-committed template instead.",
    },
    {
      id: "sast-false-positive-fatigue",
      title: "SAST produces so many false positives that developers ignore all findings",
      symptoms: [
        "The SAST tool reports dozens of findings per pull request",
        "Developers routinely dismiss or bulk-suppress findings without individually reviewing them",
        "A real, exploitable vulnerability was eventually found in production that the SAST tool had actually flagged weeks earlier, buried in noise",
      ],
      possibleCauses: [
        "The SAST tool is running with an overly broad, un-tuned default ruleset not adapted to this codebase's actual language, frameworks, and known-safe patterns",
        "There's no severity triage — every finding is presented with equal visual weight regardless of real exploitability",
        "No one owns tuning the ruleset over time, so noisy rules never get suppressed or adjusted even after being confirmed as false positives repeatedly",
      ],
      commands: [
        "semgrep scan --config auto --error .",
        "semgrep scan --config p/ci .",
      ],
      rootCause:
        "An un-tuned, maximally broad ruleset generates enough false positives that developers can no longer distinguish real risk from noise, so they rationally (if dangerously) start treating the entire tool's output as unreliable, including the findings that are genuinely correct.",
      fix:
        "Tune the ruleset to the specific codebase — disable or downgrade rules confirmed as consistently false-positive for this project, and adopt a curated, higher-signal ruleset (e.g. an OWASP Top Ten focused set) rather than every available rule at maximum sensitivity.",
      prevention:
        "Assign clear ownership for the SAST tool's ruleset and treat 'reduce false-positive rate' as an ongoing maintenance task, not a one-time setup step, and periodically review dismissed findings to confirm they were actually correctly dismissed.",
    },
  ],

  commonMistakes: [
    "Treating every scan finding as equally urgent instead of triaging by severity and whether an exploit path is actually reachable — this is exactly what produces alert fatigue and eventual blanket-ignoring of all findings.",
    "Storing secrets as plaintext CI/CD pipeline variables instead of pulling them at runtime from a vault-linked secret store — a pipeline variable is still a stored, copyable plaintext credential, just in a different location than source code.",
    "Scanning only at build time and never re-scanning already-deployed images, missing every CVE disclosed after the image shipped, even though the image itself never changed.",
    "Having no clear owner for triaging scan results, so findings accumulate in a dashboard nobody is accountable for acting on until an audit or incident forces attention.",
    "Running SAST or dependency scans with a maximally broad, un-tuned ruleset from day one, generating enough false positives that teams learn to ignore the tool's output entirely.",
    "Granting a CI/CD pipeline's service identity broad admin/owner permissions 'to avoid permission errors,' turning a compromised pipeline into a direct path to compromising everything it has access to.",
  ],

  bestPractices: [
    "Pull secrets at runtime from a dedicated vault (Azure Key Vault, HashiCorp Vault) using the application's or pipeline's own identity — never commit or hardcode a plaintext secret anywhere.",
    "Run secret scanning on full git history (not just the latest diff), as a pre-commit hook plus a CI backstop, so an accidentally staged credential is caught before it's even pushed.",
    "Generate and archive an SBOM for every build so a newly disclosed CVE can be checked against everything already shipped in minutes instead of days.",
    "Scope every pipeline/service identity to least privilege — only the specific actions and resources it actually needs — never a broad admin role for convenience.",
    "Configure scan gates to block on severe, actionable findings (fixable, reachable, high severity) and to warn/track findings that are low severity or have no fix yet, with a documented, time-bound exception process rather than silent ignores.",
    "Re-scan deployed images and dependencies on a recurring schedule, not just once at build time, since vulnerability databases are updated daily against software that itself never changes.",
  ],

  relatedConcepts: [
    { label: "CI/CD Fundamentals", href: "/cicd/fundamentals" },
    { label: "Azure Fundamentals", href: "/azure/fundamentals" },
    { label: "Kubernetes Fundamentals", href: "/kubernetes/fundamentals" },
  ],

  interviewQuestions: [
    {
      id: "q-beginner",
      level: "beginner",
      question: "What does 'shift-left' mean in the context of DevSecOps, and why does it matter?",
      answer:
        "Shift-left means moving security checks as early as possible in the development timeline — ideally to commit or pull-request time — instead of running them as a single manual review right before release. It matters because the cost of fixing a given security issue grows the later it's caught: cheap at code review, expensive as an emergency patch after a production incident. Automating checks early catches the same issues while they're still cheap to fix.",
    },
    {
      id: "q-intermediate",
      level: "intermediate",
      question: "What is the difference between SAST and DAST, and why do mature pipelines typically run both?",
      answer:
        "SAST (Static Application Security Testing) analyzes source code directly without running it, catching issues like SQL built via string concatenation or hardcoded secrets at commit/PR time, before there's even a running system. DAST (Dynamic Application Security Testing) attacks a running, deployed application over the network the way a real attacker would, catching runtime-only issues like a misconfigured security header or an authentication bypass that only exists in the actual deployed configuration. They catch mostly non-overlapping classes of problems, so relying on only one leaves a real gap.",
    },
    {
      id: "q-advanced",
      level: "advanced",
      question: "Walk through exactly what a container image vulnerability scanner does when it scans an image, and why the same image needs to be re-scanned after it's already deployed.",
      answer:
        "The scanner pulls and unpacks each image layer, reads OS package-manager metadata (dpkg/apk/rpm) to fingerprint installed system packages, and separately inspects baked-in language-ecosystem manifests (npm, pip, Maven, Go modules) to fingerprint application dependencies. Every package and version found is matched against vulnerability databases like the NVD and ecosystem-specific advisories, and matches are reported by severity with fix availability. Re-scanning already-deployed images matters because the image's contents are fixed at build time, but vulnerability databases are updated continuously — a library with no known CVE today can have a critical one disclosed against it next week, with nothing about the running image itself having changed.",
    },
    {
      id: "q-scenario",
      level: "scenario",
      question: "A critical CVE is announced in a library used across dozens of services in your organization. Without an SBOM, how would this normally play out, and how does having one change it?",
      answer:
        "Without an SBOM, security has to ask every team to manually check their dependency tree, which is slow, error-prone (the vulnerable library is often several layers deep as a transitive dependency, easy to miss), and can take days before the organization has a confident, complete answer. With an SBOM archived per build, a single query against the SBOM store — 'which archived manifests contain this library, at any affected version, at any depth' — returns the exact list of affected services and their image tags in minutes, letting the team prioritize patching by exposure (internet-facing first) immediately.",
    },
    {
      id: "q-senior",
      level: "senior",
      question: "How would you design the security gates in a CI/CD pipeline so they catch real risk without training developers to ignore the tooling?",
      answer:
        "Separate gates by what they can actually act on: secret scanning always blocks, because a leaked credential is compromised the instant it's committed and there's no acceptable 'warn only' outcome. SAST, dependency, and image scanning should block only on findings that are both severe (critical/high) and actionable (a fix is available, the code path is reachable) — everything else becomes a tracked, owned backlog item with a documented, time-bound exception rather than either a silent ignore or an indefinite pipeline block. Pipeline and service identities should be scoped to least privilege so a compromised pipeline has limited blast radius. Ruleset tuning (for SAST especially) needs an explicit owner so false-positive rates get actively managed over time instead of accumulating until developers stop trusting the tool. The overall design goal is that every block is meaningful and actionable, because a gate that blocks on noise trains people to route around the gate entirely, including on the day it's right.",
    },
  ],

  quickRecall: `Security-gated pipeline (shift-left):

Code Commit/PR
      v
Secret Scan        --- BLOCKS on any match (secret = compromised the instant it's committed)
      v
SAST (static)       --- analyzes source, no execution; blocks on severe+actionable
      v
Dependency Scan     --- known-vulnerable 3rd-party libs; blocks on fixable critical/high
      v
Build                --- artifact is now fixed/immutable
      v
Container/Image Scan --- unpacks layers, matches OS+app deps vs CVE DBs; blocks on fixable critical/high
      v
SBOM Generated       --- never blocks; pays off when a new CVE needs a fast fleet-wide answer
      v
Deploy (least-privilege identity) --- scoped service identity, not broad admin
      v
Runtime Security Monitoring --- DAST + live checks; warns/alerts, can trigger rollback

SAST = analyzes code, doesn't run it. DAST = attacks the running app.
Re-scan deployed images periodically: CVE DBs change daily even when the image doesn't.`,

  selfCheck: [
    {
      id: "sc-1",
      question: "Which statement correctly distinguishes SAST from DAST?",
      options: [
        {
          text: "SAST analyzes source code without executing it; DAST attacks a running application over the network",
          correct: true,
          explanation:
            "Correct — SAST works purely on source code, catching issues before there's even a running system, while DAST needs a live, deployed application to attack and probes for runtime-observable issues.",
        },
        {
          text: "SAST and DAST both require a fully deployed, running application to scan",
          correct: false,
          explanation:
            "Incorrect — this describes DAST only. SAST specifically does not need a running application; it analyzes source code statically, which is exactly why it can run earlier in the pipeline, at commit or PR time.",
        },
        {
          text: "SAST is used for container images, and DAST is used for source code",
          correct: false,
          explanation:
            "Incorrect — this reverses the actual scope of each. Neither is specifically an image scanner; SAST targets source code and DAST targets a running application's live behavior, and container image scanning is a separate, third practice.",
        },
      ],
    },
    {
      id: "sc-2",
      question: "Why does having an SBOM matter most at the moment a new critical CVE is publicly disclosed in a widely used library?",
      options: [
        {
          text: "Because it lets you instantly patch the vulnerable library across every affected service automatically",
          correct: false,
          explanation:
            "Incorrect — an SBOM is a manifest of what's present, not a patching mechanism. It tells you exactly where to look and what's affected; the actual patching still has to happen separately.",
        },
        {
          text: "Because it lets you query which deployed builds contain the affected library and version in minutes, instead of manually auditing every service's dependency tree",
          correct: true,
          explanation:
            "Correct — the SBOM's entire value in this moment is turning 'which of our services are affected' from a slow, error-prone manual survey (especially since the library is often a deeply nested transitive dependency) into a fast, direct query against already-archived data.",
        },
        {
          text: "Because it prevents the vulnerable library from ever being included in a future build",
          correct: false,
          explanation:
            "Incorrect — an SBOM is a record of what a build already contains; it doesn't block or prevent anything on its own. Preventing a known-bad dependency from being included is the job of a dependency scanning gate, not the SBOM itself.",
        },
      ],
    },
  ],

  flashcards: [
    {
      id: "fc-1",
      front: "What is 'shift-left' security, and why does timing matter so much?",
      back: "Moving security checks as early as possible in the development timeline — ideally to commit/PR time — instead of a single manual review right before release. It matters because the cost of fixing the same issue grows sharply the later it's caught: cheap at code review, far more expensive as an emergency production patch after an incident.",
    },
    {
      id: "fc-2",
      front: "What's the core difference between SAST and DAST?",
      back: "SAST analyzes source code without running it, catching issues before there's even a live system. DAST attacks a running, deployed application over the network the way a real attacker would, catching runtime-only issues (like a misconfigured header or a live auth bypass) that SAST can't see.",
    },
    {
      id: "fc-3",
      front: "Why does a container image need to be re-scanned even if its contents never change after it's built?",
      back: "Because vulnerability databases (like the NVD) are updated continuously as new CVEs are disclosed against existing, unchanged software. An image safe at build time can become vulnerable — in the sense that it's now known to be vulnerable — days or weeks later, with nothing about the image itself different.",
    },
    {
      id: "fc-4",
      front: "What is an SBOM, and what specific problem does it solve?",
      back: "A Software Bill of Materials — a structured manifest of every OS package and dependency in a specific build. It solves the 'are we affected by this new CVE' problem: instead of manually auditing every service's dependency tree when a vulnerability is announced, you query archived SBOMs and get a complete, fast answer.",
    },
  ],
};
