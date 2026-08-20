import type { Chapter } from "../schema";

export const platformEngineeringFundamentals: Chapter = {
  id: "platform-engineering-fundamentals",
  slug: "fundamentals",
  categoryId: "platform-engineering",
  title: "Platform Engineering Fundamentals",
  description:
    "Internal Developer Platforms, golden paths, self-service infrastructure, developer experience, service catalogs, and policy as code — how organizations tame DevOps/cloud complexity so product teams can ship without becoming Kubernetes and Terraform experts.",
  summary:
    "Platform engineering is the discipline of building an internal developer platform (IDP) — a self-service layer over Kubernetes, Terraform, CI/CD, and cloud infrastructure — so product teams can provision environments, deploy services, and get observability/security by default without needing deep infrastructure expertise or filing tickets. It treats the platform itself as a product, with 'golden paths' as the opinionated, well-supported default way to do things, and tools like Backstage (service catalog/portal) and Open Policy Agent (policy as code) as common building blocks.",

  whyItExists: `As DevOps and cloud-native practices matured, the operational surface area every product team was expected to understand exploded: Kubernetes manifests and Helm charts, Terraform modules and state management, CI/CD pipeline YAML, service meshes, cloud IAM, networking, secrets management, observability stacks. The DevOps promise was "you build it, you run it" — but in practice that quietly became "every single product team must independently become expert in an entire cloud-native tool ecosystem just to ship a CRUD service."

That doesn't scale organizationally for two different reasons:

- **Too decentralized, and every team reinvents the wheel badly.** Ten teams solve "how do I get a new service into production" ten different, inconsistent, half-correct ways — some with monitoring, some without; some with resource limits, some without; some with a security review, some skipped entirely because nobody enforced it. Onboarding a new engineer means re-learning a bespoke, undocumented setup for whichever team they joined.
- **Too centralized, and the platform/ops team becomes a ticket queue.** The alternative failure mode is a central infrastructure team that gatekeeps everything — every new environment, every database, every firewall rule requires a ticket and a wait. This "solves" inconsistency by creating a bottleneck: product teams are blocked on people, not technology, and the central team burns out fielding repetitive requests instead of improving the underlying platform.

Platform engineering is the middle path: a dedicated platform team builds a **self-service** layer — golden-path templates, automated provisioning, a service catalog, default observability and security — on top of the underlying complexity, so product teams consume infrastructure capabilities without needing to master the infrastructure itself, and without waiting on a human in the loop for the common case. The platform team still centralizes expertise and consistency; it just delivers that expertise as a product (paved roads, APIs, portals) instead of as a service desk.`,

  simpleExplanation: `**Simple:** An internal developer platform is like a car. You don't need to be a mechanic to drive one — you turn the key, use the steering wheel and pedals, and the engineering complexity (combustion, transmission, braking systems) is already handled for you behind that simple interface. Platform engineering is the work of building that steering wheel and those pedals on top of the raw, complicated engine that is modern cloud infrastructure — so a "driver" (a product team) can go from A to B without first getting an engineering degree in how the engine works.

**Engineer:** An IDP is a self-service abstraction layer — typically a combination of a portal/CLI, golden-path templates, and automated provisioning pipelines — sitting on top of Kubernetes, Terraform, CI/CD, and cloud APIs. It exposes a small number of opinionated, well-tested paved-road workflows ("create a new service," "provision a database," "spin up an environment") that internally trigger the same underlying Terraform modules and Kubernetes manifests an expert would hand-write, but pre-wired with sane defaults for security, observability, and resource governance. The platform team owns and versions those underlying modules/templates as their product; product teams consume them through a much simpler contract and only need to reach for the raw underlying tools when they have a genuine reason to go off the golden path.`,

  underTheHood: `Walk through exactly what happens when a developer clicks "Create New Service" in a platform portal built around a golden-path template (this is the Backstage software-template pattern in concrete terms):

1. **Template selection.** The developer picks a golden-path template from the catalog — e.g. "Node.js REST API" or "Python worker service" — and fills in a small parameter form (service name, owning team, whether it needs a database).
2. **Repository generation.** The portal's scaffolding engine clones the template repository, substitutes the parameters into placeholders, and pushes the result as a brand-new repo. That repo isn't empty scaffolding — it already contains a working \`Dockerfile\`, a CI/CD pipeline definition (build, test, scan, deploy stages already wired to the org's actual CI system), a starter Terraform module reference for its infrastructure, and default resource limit/health-check configuration.
3. **Pipeline trigger.** Creating that repo automatically triggers a first pipeline run. This is the step where the *real* cloud resources come into existence: the pipeline calls Terraform modules that the platform team authors and versions centrally (so every service's "networking," "database," or "compute" resources are provisioned consistently, not hand-rolled per team) to create the namespace, database instance, secrets, and any other infrastructure the template declares.
4. **Catalog registration.** As part of that same automated flow, the new service is registered in the service catalog with its metadata: who owns it, what it depends on, a link to its repo, its on-call rotation, and its documentation. This step is what makes the platform's map of "what services exist and who owns them" stay accurate — assuming it's enforced automatically rather than left to a team to remember to do manually.
5. **Observability and security wired by default.** Because the template already included a default dashboard definition and standard alerting rules, the moment the service deploys it has baseline monitoring and alerting — not "we'll add monitoring later, once it's already in an incident." Security scanning and policy checks (see policy as code below) run in the same pipeline before anything reaches production.
6. **Running service.** Within minutes, the developer has a deployed, observable, catalog-registered, policy-compliant service — and the only work they actually did by hand was fill in a short form and start writing business logic.

Contrast this with the old manual path: a new service used to mean four separate tickets to four separate teams — infrastructure (provision a namespace/VPC/database), CI/CD (set up a pipeline by hand), monitoring (someone builds a dashboard once the service already exists), and a security review (often after the fact, sometimes after an incident) — each with its own queue, its own wait time, and its own chance of being done inconsistently versus every other team's version of the same four steps.`,

  architecture: {
    type: "flow",
    direction: "vertical",
    caption: "Self-service flow from developer request to a running, observable service",
    nodes: [
      {
        id: "developer-request",
        label: "Developer Request (portal or CLI)",
        description:
          "A developer asks for something — a new service, a new environment, a new database — through a self-service portal (e.g. Backstage) or CLI, instead of opening a ticket to the platform team.",
      },
      {
        id: "golden-path-template",
        label: "Golden Path Template",
        description:
          "The request is fulfilled from an opinionated, platform-team-maintained template that already encodes the org's default way of doing this — CI/CD stages, a Dockerfile, base IaC references, default resource limits — so the developer isn't inventing a setup from scratch.",
      },
      {
        id: "automated-provisioning",
        label: "Automated Provisioning",
        description:
          "A pipeline run executes the template's IaC (Terraform modules and Kubernetes manifests the platform team owns and versions), actually creating the cloud resources, namespace, and CI/CD wiring — with no manual ticket or human approval step for the common case.",
      },
      {
        id: "service-catalog-registration",
        label: "Service Catalog Registration",
        description:
          "The new service is automatically registered in the catalog with its owner, dependencies, repo link, and docs, so the organization's map of what exists and who's responsible for it stays accurate without relying on someone remembering to update a wiki.",
      },
      {
        id: "running-service",
        label: "Running Service (monitoring + security baked in)",
        description:
          "The service goes live already wired to default dashboards, alerts, and policy checks from day one — observability and security aren't a follow-up task, they were part of the golden path the service was built from.",
      },
    ],
  },

  howItWorks: `Platform engineering rests on a handful of core ideas that recur across every mature IDP:

**Internal Developer Platform (IDP)** — the sum of the self-service tooling (portal/CLI, templates, automated pipelines, catalog) that a platform team builds so product teams can consume infrastructure capabilities without operating the underlying tools directly. It's not one product you buy; it's a layer you build and continuously maintain, usually combining several tools (a portal like Backstage, IaC like Terraform, a CI/CD system, a policy engine).

**Golden paths** — an opinionated, well-supported, default way of doing something (deploying a new service, standing up a new environment) that is easy to follow correctly and hard to get wrong by accident, because the hard parts (security, observability, resource governance) are already decided and baked in. Critically, a golden path is not a mandate with no exceptions — teams can go off the golden path when they have a genuine, unusual requirement, but doing so is a deliberate, visible choice, not the accidental default.

**Self-service infrastructure** — the ability for a developer to provision what they need (a new environment, a database, a service scaffold) through a portal or CLI, synchronously or near-synchronously, without a ticket and a wait on a human from the platform team. The infrastructure still gets provisioned by the same underlying tools (Terraform, Kubernetes) — self-service just means the request-to-fulfillment path is automated rather than manual.

**Developer experience (DX)** — treated as a first-class, measurable concern: how long and how hard is it for a developer to go from "I have an idea for a service" to "it's running, observable, and secure in production"? Platform teams should be able to answer this with real numbers (time-to-first-deploy, number of manual steps, ticket volume) the same way a product team measures user experience, not just a gut feeling.

**Templates and scaffolding** — a new service starts life from a golden-path template that already has CI/CD, monitoring, and security baked in, instead of every team assembling those pieces inconsistently (or not at all) from scratch. This is the single biggest lever for consistency at scale, because it front-loads the correct defaults instead of relying on every team independently remembering and correctly implementing them.

**Backstage** — the leading open-source example of a developer portal and service catalog (originally built at Spotify, now a CNCF project). It provides a pluggable UI for a service catalog (what exists, who owns it), software templates (the scaffolding mechanism described above), and documentation, and is commonly the "front door" through which developers interact with the rest of the IDP.

**The platform team's role** — a platform team is not "ops that hasn't rebranded." Traditional ops/infra teams are often measured by uptime and ticket resolution; a platform team is measured by whether product teams are actually adopting and succeeding with the platform, with product teams treated explicitly as internal customers. That means the platform has its own roadmap, its own backlog driven by user (developer) feedback, and its own product-management discipline — not just "keep the lights on."

**Policy as code** — organizational rules (every service must have resource limits; no publicly exposed storage buckets; every image must pass a vulnerability scan) are encoded as automatically-enforced, version-controlled code rather than written up in a wiki page nobody reads and nobody enforces. Tools like **Open Policy Agent (OPA)** and its test-oriented wrapper **Conftest** let policies be written once (in Rego) and evaluated automatically against Terraform plans, Kubernetes manifests, or CI/CD pipeline configuration — so a violation is caught in a pull request or pipeline stage, before it ever reaches production, rather than discovered later in an audit or an incident.`,

  realWorldExample: `**Before:** A new product team wants to ship a small internal service. To do that, they first file four separate tickets: one to the infrastructure team asking for a namespace/VPC/database to be provisioned, one to the platform/build team asking for a CI/CD pipeline to be set up, one to the monitoring team asking for a dashboard and alerts once the service exists, and one for a security review before anything can go to production. Each ticket sits in its own queue behind other teams' requests. Two to three weeks pass — with the team unable to write a single line of business logic in the meantime, because there's nowhere running yet to deploy it to — before the service can even receive its first real deployment.

**After:** The same organization adopts a golden-path platform. The team picks a "standard service" template from the internal developer portal, fills in a short form (service name, owning team, database: yes/no), and within under an hour has a real, running service: a repo with CI/CD already wired up, a database provisioned via the platform team's versioned Terraform module, a default dashboard and alert rules already attached, and the service already registered in the catalog with its ownership metadata. Policy-as-code checks running in the pipeline already confirmed it has resource limits and no public storage exposure before it ever deployed. The only time this team now needs to go to the platform team directly is when they hit a genuinely unusual requirement the golden path doesn't cover — e.g. a specialized network topology or a compliance regime the template wasn't built for — and even then, it's a deliberate, visible exception rather than the default experience for every single service.`,

  lab: {
    objective:
      "Design, on paper, a golden-path template for a new microservice: specify exactly what ships in it by default, and what a team must explicitly opt out of if they need something different.",
    architecture:
      "Developer portal request → golden-path template repo (Dockerfile, CI/CD pipeline, IaC references, default policies) → automated provisioning pipeline → service catalog entry → running service with default dashboards/alerts.",
    prerequisites: [
      "Familiarity with a typical CI/CD pipeline's stages (build, test, scan, deploy) — see the CI/CD fundamentals chapter",
      "Basic familiarity with what a Kubernetes deployment or Terraform module provisions (namespace, compute, networking)",
      "No specific tool installation required — this is a design exercise, not a hands-on build",
    ],
    steps: [
      "List the exact files/configuration a 'standard service' template should include out of the box: a Dockerfile, a CI/CD pipeline definition with explicit stages (build → test → security scan → deploy), a reference to a platform-team-owned Terraform module for its infrastructure, and a default Kubernetes resource request/limit block.",
      "Specify a default on-call/escalation policy the template wires in automatically (e.g. alerts route to the owning team's default channel, with a documented fallback if that team hasn't set one up yet).",
      "Specify the default monitoring dashboard the template ships with — what baseline metrics (request rate, error rate, latency, resource usage) every service gets without anyone building a dashboard by hand.",
      "Specify the policy-as-code checks that run automatically in the pipeline before any deploy — e.g. 'no container without a resource limit', 'no publicly exposed storage bucket' — and what happens when a check fails (blocks the deploy vs. warns and requires an approval).",
      "For each default above, write down exactly how a team would explicitly opt out if they have a genuine reason to (e.g. an annotation or config flag that disables a specific policy check, with the exception logged/visible rather than silent), so the golden path stays usable without being a hard wall.",
      "Write one paragraph on how you'd measure whether this template is actually succeeding — e.g. time from 'create service' to first successful deploy, or the percentage of new services created via the template versus built by hand outside it.",
    ],
    expectedOutput:
      "A short written spec (a table or bullet list is fine) enumerating: template contents, default policies enforced, the default monitoring/on-call wiring, the explicit opt-out mechanism for each default, and the DX metric you'd track to know if the golden path is working.",
    challenge:
      "Design the same thing for a second template — e.g. a scheduled batch job instead of a long-running HTTP service — and identify which defaults from the first template do NOT make sense to copy over unchanged (e.g. a batch job doesn't need the same latency/error-rate dashboard a request-serving service does, but does need default alerting on job failure/non-completion).",
    solution:
      "The key design principle is that every default should be something a team benefits from without having to think about it, but every default should also be visibly and deliberately overridable — a golden path that can't be deviated from at all just pushes teams to build their own workaround outside the platform entirely, which is the opposite of the platform's goal. Tracking adoption (percentage of services on the golden path) and time-to-first-deploy are the two most common DX metrics platform teams use to prove the template is actually reducing friction rather than just existing.",
    interviewTakeaway:
      "Being able to name a concrete golden-path opt-out mechanism (not just 'teams can go off the golden path') and a concrete DX metric (not just 'developer experience matters') is what separates a candidate who has actually thought about platform engineering from one repeating the buzzwords.",
  },

  troubleshootingScenarios: [
    {
      id: "teams-route-around-golden-path",
      title: "Teams quietly route around the golden path instead of using it",
      symptoms: [
        "Several teams have hand-rolled their own CI/CD pipelines or Terraform instead of using the platform's templates",
        "The platform team discovers these workarounds only after an incident or a security audit, not proactively",
        "Adoption metrics for the golden-path template are flat or declining even as the org grows",
      ],
      possibleCauses: [
        "The golden path genuinely doesn't support a real use case a team has (e.g. it assumes HTTP services and this team runs a stateful batch job), so opting out isn't a choice, it's a necessity",
        "The template exists but is poorly documented or hard to discover, so teams don't know it's the intended default",
        "A past experience with the golden path was painful (a rigid template that broke their use case) and the team never came back to try again",
        "There's no feedback loop for teams to request golden-path improvements, so working around it feels faster than waiting for the platform team to fix a gap",
      ],
      commands: [],
      rootCause:
        "Almost always traces back to the golden path being treated as a fixed, one-time deliverable rather than an evolving product — the platform team built it, moved on, and never came back to close real gaps that specific teams hit.",
      fix:
        "Talk to the teams that went off-path to find out exactly what requirement broke for them, then either extend the golden path to cover that legitimate case or create an explicitly supported (not silently tolerated) secondary path for it — and backfill the workaround teams onto the improved template where it now fits.",
      prevention:
        "Run the platform like a product: maintain a visible backlog of golden-path gap requests, review adoption metrics regularly, and make it easy for teams to flag 'the golden path doesn't support X' as expected, welcome feedback rather than a complaint to be defensive about.",
    },
    {
      id: "self-service-is-fake",
      title: "\"Self-service\" features are actually still manual behind the scenes",
      symptoms: [
        "A developer clicks 'provision database' in the portal, but it silently creates a ticket to a human on the platform team instead of actually provisioning anything",
        "Response times for supposedly self-service requests are measured in days, not minutes",
        "The platform team is overloaded fulfilling requests that the portal implies should be automatic",
      ],
      possibleCauses: [
        "The self-service UI was built before the automation behind it was finished, and the manual fallback was never removed once the UI shipped",
        "The underlying provisioning step touches a system that genuinely still requires a human approval or a manual configuration step that was never automated",
        "Nobody tracks the actual time-to-fulfillment for 'self-service' requests, so the gap between the promise and the reality goes unnoticed",
      ],
      commands: [],
      rootCause:
        "The portal's UI made a promise ('self-service') that the underlying pipeline never actually delivered on — treating the front end as the finished feature when the automation behind it was left half-built.",
      fix:
        "Audit every 'self-service' action end to end and measure real fulfillment time; for any action that's still secretly manual, either finish automating it or relabel it honestly (e.g. 'request — SLA 2 business days') so expectations match reality while the automation work is completed.",
      prevention:
        "Don't ship a self-service UI ahead of the automation it depends on, and track time-to-fulfillment as a real metric on every self-service action so a regression back into manual work is caught immediately rather than discovered by developer complaints.",
    },
    {
      id: "service-catalog-drifts-stale",
      title: "The service catalog is out of date and nobody trusts it",
      symptoms: [
        "Services exist in production that have no entry in the catalog at all",
        "Catalog entries list an owning team that no longer owns the service, or a repo link that 404s",
        "Engineers stop checking the catalog before making changes because they've been burned by wrong information before",
      ],
      possibleCauses: [
        "Registering a new service in the catalog is a manual, optional step rather than something the golden-path pipeline does automatically",
        "Team reorganizations move service ownership without any process updating the catalog to match",
        "Services created outside the golden path (see the first scenario) were never registered in the first place",
      ],
      commands: [],
      rootCause:
        "Catalog accuracy was never enforced by the system — it depended on humans remembering to update it, which decays predictably over time as teams reorganize and take shortcuts under deadline pressure.",
      fix:
        "Make catalog registration a mandatory, automated step in the golden-path provisioning pipeline (not a manual afterthought), and add a periodic reconciliation check that flags services running in the cluster/cloud account with no matching catalog entry.",
      prevention:
        "Treat the catalog as generated metadata tied to the provisioning pipeline and ownership changes, not as a wiki page to be manually kept in sync — anything that must be manually remembered eventually goes stale.",
    },
  ],

  commonMistakes: [
    "Building a platform speculatively — based on what the platform team assumes teams need — instead of starting from real, observed developer pain points and validating the golden path against actual use cases.",
    "Making the golden path so rigid that legitimate exceptions can't be accommodated, which pushes teams to quietly build workarounds outside the platform entirely, undermining the consistency the platform was meant to provide.",
    "Treating the platform as a one-time project with a launch date, instead of an ongoing product with its own roadmap, backlog, and feedback loop driven by the teams using it.",
    "Not measuring developer experience with any real metric (time-to-first-deploy, golden-path adoption rate, ticket volume), so there's no way to tell whether the platform is actually helping or just adding a new layer of process.",
    "Shipping a self-service portal UI before the automation behind it is actually finished, leaving 'self-service' actions secretly manual and slow, which erodes trust in the platform faster than having no self-service at all.",
    "Skipping automatic service catalog registration as part of provisioning, relying instead on teams remembering to register manually — the catalog then drifts stale and nobody trusts it.",
  ],

  bestPractices: [
    "Treat the platform team's product as the platform itself, and product/application teams as its internal customers — gather their feedback, track their satisfaction, and prioritize a backlog the same way any product team would.",
    "Make the golden path the easiest path, not the only path — provide a clear, visible way to opt out of a specific default for a genuine reason, rather than an all-or-nothing wall that forces teams to abandon the platform entirely.",
    "Bake observability, security scanning, and policy-as-code checks into the golden-path template itself, so every service gets them by default from day one instead of as an afterthought bolted on post-incident.",
    "Automate service catalog registration as part of the provisioning pipeline rather than relying on a manual step, so the catalog stays a trustworthy source of truth about what exists and who owns it.",
    "Track concrete developer experience metrics — time-to-first-deploy, percentage of services created via the golden path, ticket volume for infrastructure requests — and treat regressions in them as seriously as an uptime regression.",
    "Encode organizational rules as policy-as-code (OPA/Conftest) evaluated automatically in the pipeline, rather than documenting them somewhere and hoping teams read and remember the rule.",
  ],

  relatedConcepts: [
    { label: "Terraform Fundamentals", href: "/terraform/fundamentals" },
    { label: "Kubernetes Fundamentals", href: "/kubernetes/fundamentals" },
    { label: "CI/CD Fundamentals", href: "/cicd/fundamentals" },
    { label: "GitOps", href: "/gitops" },
  ],

  interviewQuestions: [
    {
      id: "q-beginner",
      level: "beginner",
      question: "What is an Internal Developer Platform (IDP), and what problem does it solve?",
      answer:
        "An IDP is a self-service layer — usually a portal or CLI, golden-path templates, and automated provisioning — built on top of infrastructure tools like Kubernetes, Terraform, and CI/CD, so product teams can provision environments and deploy services without needing to become experts in all of that underlying tooling themselves. It solves the scaling problem where every product team being forced to independently master the full cloud-native stack just to ship a service doesn't scale organizationally.",
    },
    {
      id: "q-intermediate",
      level: "intermediate",
      question: "What is a 'golden path,' and why shouldn't it be a hard requirement with no exceptions?",
      answer:
        "A golden path is an opinionated, well-supported, default way of doing something (like deploying a new service) that's easy to follow correctly and hard to get wrong by accident, because the hard parts — security, observability, resource limits — are already decided and baked in. It shouldn't be a hard wall because some teams will have genuinely unusual requirements the golden path doesn't cover; if there's no supported way to deviate, those teams build workarounds entirely outside the platform, which is worse for consistency than an explicit, visible exception would have been.",
    },
    {
      id: "q-advanced",
      level: "advanced",
      question: "Walk through what actually happens end to end when a developer creates a new service from a golden-path template in a portal like Backstage.",
      answer:
        "The portal's scaffolding engine generates a new repo from the chosen template, substituting the developer's parameters and including a working Dockerfile, CI/CD pipeline definition, and IaC references. That triggers an automated pipeline run that calls the platform team's versioned Terraform modules to actually provision the cloud resources (namespace, database, secrets). The same pipeline registers the new service in the catalog with ownership and dependency metadata, and wires up default dashboards and alerts. The result is a running, catalog-registered, observable, policy-compliant service, with none of those steps requiring a manual ticket to a separate team.",
    },
    {
      id: "q-scenario",
      level: "scenario",
      question: "You notice several teams have built their own CI/CD pipelines instead of using the platform's golden-path template. How do you investigate and respond?",
      answer:
        "First find out why — talk to those teams directly rather than assuming they're just not following process. Common real causes are that the golden path genuinely doesn't support their use case (e.g. it assumes stateless HTTP services and they run stateful batch jobs), it's poorly documented, or a past painful experience with it drove them away. The response is to either extend the golden path to legitimately cover their case or create an explicitly supported secondary path, then migrate them back — not to mandate compliance with a template that doesn't actually fit their need, which would just push the workaround further underground.",
    },
    {
      id: "q-senior",
      level: "senior",
      question: "What's the difference between a platform team and a traditional ops/infrastructure team?",
      answer:
        "A traditional ops team is typically measured by uptime and ticket resolution time, and its relationship to product teams is often a request queue — a team files a ticket and waits for ops to act on it. A platform team treats the platform itself as a product and product teams as internal customers: it has its own roadmap and backlog driven by developer feedback, it measures success by adoption and developer experience metrics (time-to-first-deploy, golden-path usage rate) rather than just ticket throughput, and it builds self-service capabilities so the common case never needs a human in the loop at all. The underlying technical expertise (Kubernetes, Terraform, cloud infrastructure) is similar; the operating model and the definition of success are fundamentally different.",
    },
  ],

  quickRecall: `Self-service flow (golden path):

Developer Request (portal/CLI)
        |
Golden Path Template  (Dockerfile + CI/CD + IaC refs + defaults already included)
        |
Automated Provisioning  (pipeline runs platform-owned Terraform/K8s modules)
        |
Service Catalog Registration  (owner, deps, docs — automatic, not manual)
        |
Running Service  (monitoring + security baked in from day one)

Old manual path = 4 tickets (infra, CI/CD, monitoring, security) -> 2-3 weeks
Golden path      = 1 form -> running service in under an hour

Platform team = platform is the product, product teams are the customers.
Golden path != hard wall -> must allow visible, deliberate opt-out.
Policy as code (OPA/Conftest) = rules enforced automatically, not a wiki page.
Backstage = leading open-source portal + service catalog + software templates.`,

  selfCheck: [
    {
      id: "sc-1",
      question: "Why is a golden path that has zero supported way to deviate from it considered a platform engineering anti-pattern?",
      options: [
        {
          text: "Because it makes the platform team's job easier, which is bad for morale",
          correct: false,
          explanation: "Incorrect — an easier job for the platform team isn't the concern here; the problem is what a rigid golden path does to adoption and consistency across the org.",
        },
        {
          text: "Because teams with a genuine, unusual requirement will simply build a workaround entirely outside the platform, undermining the very consistency the platform was meant to provide",
          correct: true,
          explanation: "Correct — a golden path with no supported exception mechanism doesn't eliminate edge cases, it just pushes them into invisible, unsupported workarounds that are worse for consistency than an explicit, visible opt-out would be.",
        },
        {
          text: "Because golden paths are only ever meant to be used exactly once per organization",
          correct: false,
          explanation: "Incorrect — a golden path is meant to be the default, repeatedly-used way of doing something for most services, not a one-time-use artifact.",
        },
      ],
    },
    {
      id: "sc-2",
      question: "A portal shows a 'Provision Database' button that developers can click, but every click actually just creates a manual ticket that a platform engineer fulfills by hand two days later. What's the core problem here?",
      options: [
        {
          text: "The database technology chosen is inappropriate for self-service",
          correct: false,
          explanation: "Incorrect — this scenario isn't about which database technology was chosen; it's about the gap between what the UI promises and what actually happens behind it.",
        },
        {
          text: "The button shouldn't exist at all until the platform team has hired more staff",
          correct: false,
          explanation: "Incorrect — the fix isn't necessarily more headcount; it's closing the gap between the self-service promise and the still-manual reality, which is usually an automation problem, not a staffing problem.",
        },
        {
          text: "The self-service UI was shipped ahead of the automation behind it, so the feature is secretly manual — the promise of self-service isn't actually being delivered",
          correct: true,
          explanation: "Correct — a self-service action that's still fulfilled by a human on a multi-day delay isn't self-service at all; the UI made a promise the underlying pipeline never actually automated, which erodes developer trust in the platform.",
        },
      ],
    },
  ],

  flashcards: [
    {
      id: "fc-1",
      front: "What is a golden path in platform engineering?",
      back: "An opinionated, well-supported, default way of doing something (like deploying a new service) that's easy to follow correctly and hard to get wrong by accident — while still allowing a visible, deliberate way to go off it when a team has a genuine reason to.",
    },
    {
      id: "fc-2",
      front: "What's the key difference between a platform team and a traditional ops team?",
      back: "A platform team treats the platform itself as a product and product teams as internal customers, with its own roadmap and DX metrics; a traditional ops team is typically measured by uptime/ticket resolution and operates more like a request queue.",
    },
    {
      id: "fc-3",
      front: "What is policy as code, and what tools implement it?",
      back: "Encoding organizational rules (e.g. 'every service must have resource limits,' 'no public storage buckets') as automatically-enforced, version-controlled code rather than a wiki page — commonly implemented with Open Policy Agent (OPA) and Conftest, evaluated against Terraform plans, Kubernetes manifests, or CI/CD pipeline config.",
    },
    {
      id: "fc-4",
      front: "What is Backstage, and what does it provide?",
      back: "The leading open-source developer portal / service catalog (originally built at Spotify, now a CNCF project). It provides a service catalog (what exists, who owns it), software templates (golden-path scaffolding), and documentation as the common 'front door' into an internal developer platform.",
    },
  ],
};
