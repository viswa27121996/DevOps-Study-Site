import type { Chapter } from "../schema";
import { networkingCommands } from "./commands";

export const networkingFundamentals: Chapter = {
  id: "networking-fundamentals",
  slug: "fundamentals",
  categoryId: "networking",
  title: "Networking Fundamentals",
  description:
    "OSI vs TCP/IP, MAC vs IP addressing, subnetting/CIDR, TCP vs UDP, DNS resolution, load balancers vs reverse/forward proxies, TLS/SSL, and the full request journey from browser to database — explained with the DevOps/SRE context you need to actually troubleshoot production traffic.",
  summary:
    "Networking is the set of layered agreements that let a browser on someone's laptop end up talking to a database process it's never heard of, running on a machine it doesn't know the address of. Every layer (Ethernet/MAC, IP, TCP/UDP, TLS, HTTP) solves one problem and hands off to the next — and almost every production incident that 'isn't a code problem' turns out to be a failure at one specific layer: DNS not resolving, a load balancer health check failing, a certificate expiring, or a firewall rule silently dropping packets. Knowing which layer you're looking at is what turns a vague 'the site is down' into a two-minute diagnosis.",

  whyItExists: `Before networks were layered, every application that wanted to talk over a wire had to know about the physical medium, the addressing scheme, the routing, and reliability all at once — a change to the underlying hardware (say, moving from Ethernet to Wi-Fi) meant rewriting every application that used it.

Networking as we know it exists because the industry needed:
- **Interoperability** — hardware from different vendors (NICs, switches, routers) needed a common addressing and framing scheme (MAC addresses, Ethernet frames) so any device could talk to any other.
- **Scale beyond a single wire** — a scheme for routing traffic across many independent networks (IP addressing, routing tables) so "the internet" could be millions of separately-administered networks instead of one giant flat wire.
- **Reliable delivery over unreliable links** — TCP was invented because IP itself makes no promises: packets can arrive out of order, duplicated, or not at all. Applications needed a layer that turned "best effort" into "reliable, ordered, and flow-controlled."
- **Human-usable naming** — nobody wants to remember \`20.50.10.4\`; DNS exists purely to map names people can remember to addresses machines actually route on.
- **Trust over a network you don't own** — the moment traffic crosses the public internet, you need a way to know you're talking to who you think you're talking to, and that nobody in between can read or tamper with the data — that's what TLS/SSL and the certificate authority system solve.
- **Concentrating load and hiding topology** — as a single server became insufficient for real traffic volumes, load balancers and reverse proxies emerged so a client only ever needs one address (or one DNS name) regardless of how many backend servers actually exist, and so backend topology, TLS termination, and scaling decisions can change without the client ever noticing.

That's why network troubleshooting is inherently layered: "can't reach the site" could be broken at the addressing layer (DNS), the transport layer (TCP connect refused/timeout), the security layer (TLS handshake failure), or the application layer (a 500 from the app itself) — and the fix, and the team who owns it, is completely different at each layer.`,

  simpleExplanation: `**Simple:** Think of sending a letter. You write a friend's name on the envelope (DNS name), the post office looks up the actual street address (IP address) and the specific mail carrier's route (MAC address / routing), the postal service guarantees delivery and handles retries if a truck breaks down (TCP), and if it's something sensitive you seal it in a tamper-evident, signature-verified envelope (TLS) so only the intended recipient can open it and you know it wasn't swapped in transit. A load balancer is the mailroom that decides which of several identical desks in a building actually opens your letter, without you ever needing to know which desk it was.

**Engineer:** Networking is a stack of independent protocols, each responsible for one concern and agnostic to the layers above/below it. Ethernet/MAC addressing handles delivery on a single physical/local segment; IP handles addressing and routing across interconnected networks; TCP (or UDP) handles process-to-process delivery with (or without) reliability, ordering, and flow control; TLS adds encryption, integrity, and identity verification on top of a transport connection; and HTTP is just an application-layer protocol that happens to run over TCP+TLS. DNS is a distributed, cached, hierarchical lookup system that exists purely to translate the name layer into the addressing layer. A load balancer/reverse proxy sits at the transport or application layer and multiplexes one public identity (IP/DNS name) across many backend servers, abstracting scale and topology away from the client.`,

  underTheHood: `Loading \`https://app.example.com\` in a browser triggers three distinct handshakes stacked on top of each other, in this order:

**1. DNS resolution chain**
1. Browser checks its own cache, then the OS resolver cache, then queries the configured DNS resolver (often your ISP's or a corporate/Azure-provided resolver).
2. If not cached, that resolver queries a **root server** ("." — tells it who handles \`.com\`).
3. It then queries the **\`.com\` TLD server** — tells it who's authoritative for \`example.com\`.
4. It then queries the **authoritative name server for \`example.com\`** — which returns the actual A/AAAA/CNAME record and a TTL.
5. The resolver caches the answer for that TTL and returns it to the browser. This whole chain is why a DNS change doesn't take effect everywhere instantly — every resolver that cached the old answer keeps serving it until its TTL expires.

**2. TCP three-way handshake** (once the browser has an IP and a port, typically 443)
1. Client sends a **SYN** (synchronize) packet with an initial sequence number.
2. Server responds with **SYN-ACK** (acknowledging the client's sequence number and sending its own).
3. Client responds with **ACK**, completing the handshake — only now does either side send actual application data. This is why a firewall silently dropping SYN packets produces a **hang/timeout** (client waits for a SYN-ACK that never comes), while a host actively refusing the connection (nothing listening on that port) produces an immediate **"connection refused"** (a TCP RST is sent back) — those two failure modes look similar to a user but mean completely different things to an engineer.

**3. TLS handshake** (immediately after the TCP handshake, for HTTPS)
1. Client sends **ClientHello**: supported TLS versions, cipher suites, and — critically — the hostname it's trying to reach via **SNI (Server Name Indication)**, so a server hosting multiple sites on one IP knows which certificate to present.
2. Server responds with **ServerHello**, its **certificate** (or chain), and the chosen cipher suite.
3. Client validates the certificate: is it signed by a CA in its trust store, is the hostname covered by the cert's CN/SAN, has it not expired, has it not been revoked.
4. Client and server derive a shared symmetric session key (via a key exchange like ECDHE) without ever transmitting the key itself in plaintext.
5. Both sides send a **Finished** message encrypted with the new session key — from this point on, all HTTP traffic is encrypted. Any failure in steps 1-4 (expired cert, hostname mismatch, untrusted CA, unsupported TLS version) surfaces as a "TLS handshake failed" / "certificate invalid" error to the client, distinct from both DNS failures and TCP-level failures.

Only after all three of these succeed does the actual HTTP request (GET /, headers, cookies) get sent — which is why "the site is slow" can mean a slow DNS lookup, a slow TCP handshake (network latency/congestion), a slow TLS handshake (weak server, cipher negotiation), or a slow application — and why tools like \`curl -w\` that break timing down by phase are so valuable.`,

  architecture: {
    type: "flow",
    direction: "vertical",
    caption: "The full request journey: Browser → DNS → Public IP → Azure Front Door → Application Gateway → Load Balancer → VM/Kubernetes → Application → Database",
    nodes: [
      {
        id: "browser",
        label: "Browser",
        description:
          "User initiates a request to a URL. Failure here looks like: DNS not yet resolved, cached redirect loop, or a client-side TLS trust-store issue (e.g. missing intermediate CA).",
      },
      {
        id: "dns",
        label: "DNS",
        description:
          "Browser's configured resolver walks the root → TLD → authoritative chain (or hits cache) to turn the hostname into an IP. Failure here looks like: NXDOMAIN, stale cached record after a cutover, or a misconfigured/expired domain registration.",
      },
      {
        id: "public-ip",
        label: "Public IP",
        description:
          "The resolved IP is the internet-facing entry point — often anycast, meaning the 'same' IP is announced from many global locations and routes to the nearest one. Failure here looks like: the IP unreachable from a specific region (BGP/routing issue) while working fine elsewhere.",
      },
      {
        id: "front-door",
        label: "Azure Front Door (Global CDN / WAF / Edge)",
        description:
          "Global entry point providing edge caching, WAF (web application firewall) rules, and routing to the nearest healthy backend region. Failure here looks like: a WAF rule false-positive blocking legitimate traffic (403 at the edge before your app ever sees the request), or a misconfigured origin health probe marking a healthy region as down.",
      },
      {
        id: "app-gateway",
        label: "Application Gateway (Layer 7 reverse proxy)",
        description:
          "Regional reverse proxy that terminates TLS, inspects HTTP-level content (URL path, headers) and routes to the correct backend pool; can also do WAF and TLS termination/re-encryption. Failure here looks like: an expired backend certificate, a path-based routing rule sending traffic to the wrong pool, or backend pool health probes failing.",
      },
      {
        id: "load-balancer",
        label: "Load Balancer (Layer 4)",
        description:
          "Distributes TCP/UDP connections across a pool of healthy backend instances based on a health probe, without inspecting application content. Failure here looks like: all backends failing health probes simultaneously (often a shared dependency, like DNS or a config server, being down), or a probe checking the wrong port/path so a genuinely broken instance still gets traffic.",
      },
      {
        id: "compute",
        label: "VM / Kubernetes Node",
        description:
          "The actual compute the request lands on — a VM's NIC or a Kubernetes Service/kube-proxy routing to a Pod. Failure here looks like: a node-level firewall (NSG, iptables) silently dropping the connection, or a Kubernetes Service selector not matching any ready Pods, so traffic arrives but nothing accepts it.",
      },
      {
        id: "application",
        label: "Application",
        description:
          "Your process finally receives the HTTP request, executes business logic, and calls its own dependencies (cache, downstream APIs, database). Failure here looks like: application-level errors (500s), slow business logic, or connection-pool exhaustion talking to the database.",
      },
      {
        id: "database",
        label: "Database",
        description:
          "Final hop — persists or retrieves data. Failure here looks like: connection limit exhaustion, slow queries/locking, or the database itself being on a different network segment reachable only through a specific firewall rule or private endpoint.",
      },
    ],
  },

  howItWorks: `**OSI model vs TCP/IP model** — the OSI model is a 7-layer conceptual reference (Physical, Data Link, Network, Transport, Session, Presentation, Application) used for teaching and troubleshooting vocabulary ("that's a Layer 3 problem" = routing/IP, "that's a Layer 7 problem" = application/HTTP). The TCP/IP model is what's actually implemented, with 4 (sometimes described as 5) layers: Link, Internet, Transport, Application — it collapses OSI's top three layers into one "Application" layer and its bottom two into "Link." In practice, engineers use OSI's layer numbers as shorthand even when discussing the TCP/IP stack that's actually running.

**MAC vs IP addressing** — a MAC address (e.g. \`00:1A:2B:3C:4D:5E\`) is burned into a network interface and only meaningful on the local physical/logical segment (it doesn't route across the internet). An IP address is a logical, hierarchical address assigned to an interface that routers use to forward traffic across networks. On any given hop, a device uses ARP (Address Resolution Protocol) to map "I need to reach this IP" to "which MAC address on my local segment do I actually send the Ethernet frame to."

**IPv4 subnetting / CIDR** — an IP address is split into a network portion and a host portion; CIDR notation (\`10.0.1.0/24\`) states how many bits are the network portion — \`/24\` means the first 24 bits (three octets) identify the network, leaving 8 bits (256 addresses, 254 usable) for hosts. Subnetting exists so a large address space can be carved into smaller, independently routable/securable segments — e.g. separating an "app subnet" from a "database subnet" so network security rules can differ between them. Understanding CIDR math (a \`/28\` = 16 addresses, 14 usable) is essential for sizing cloud subnets correctly the first time, since resizing later is disruptive.

**TCP vs UDP** — TCP is connection-oriented: it establishes a handshake, guarantees ordered/reliable delivery via acknowledgments and retransmission, and provides flow/congestion control — at the cost of overhead and latency. UDP is connectionless: it fires packets ("datagrams") with no handshake, no guaranteed delivery, and no ordering — lower latency, lower overhead, but the application must handle any reliability it needs itself. This is why DNS uses UDP (a single small, fast query — falling back to TCP only for large responses), video/voice/gaming use UDP (a dropped frame is preferable to a delayed one), and virtually everything else (HTTP, SSH, database connections) uses TCP because correctness matters more than raw speed.

**DNS resolution** — a globally distributed, hierarchical, heavily cached lookup system. Record types you'll actually touch in production: **A** (hostname → IPv4), **AAAA** (→ IPv6), **CNAME** (alias to another hostname), **MX** (mail routing), **TXT** (arbitrary text, commonly used for domain verification and SPF/DKIM). TTL (time-to-live) on each record controls how long resolvers may cache it — lowering TTL *before* a planned migration is a standard practice so the cutover propagates fast.

**Load balancer vs reverse proxy vs forward proxy** — a **load balancer** distributes traffic across multiple backend servers to spread load and provide failover, typically at Layer 4 (TCP/UDP, no content inspection) or Layer 7 (HTTP-aware, can route on path/header). A **reverse proxy** sits in front of one or more backend servers on the server's behalf, and to the client it looks like the only server — commonly used for TLS termination, caching, compression, and request routing (many load balancers are technically also reverse proxies). A **forward proxy** sits in front of clients on the client's behalf — the server sees the proxy's IP, not the client's — commonly used for outbound content filtering, caching, or anonymization. The directionality is the whole distinction: reverse proxies protect/represent servers, forward proxies protect/represent clients.

**TLS/SSL and certificates** — SSL is the deprecated predecessor to TLS (people still say "SSL certificate" out of habit, but everything running today is actually TLS 1.2 or 1.3). A certificate cryptographically binds a public key to an identity (a hostname), signed by a Certificate Authority the client already trusts. The client validates the signature chain up to a trusted root, checks the hostname matches, and checks the validity window — if any of those fail, the connection is rejected before any application data is exchanged. This is a distinct, earlier failure point from an application returning an HTTP error — a cert failure means the client and server never even got to exchange an HTTP request.`,

  realWorldExample: `**Scenario:** Your team gets paged: "Checkout is slow — customers report the page hangs for 10-15 seconds before completing or timing out." Support tickets are inconsistent: some customers say it eventually works, others say it fails outright.

Investigation, hop by hop through the request journey:
1. **Browser/DNS** — first check: is DNS itself slow? \`dig checkout.example.com\` from a few different regions returns quickly with a stable IP — DNS is ruled out.
2. **Public IP / Front Door** — check the CDN/edge dashboard: request volume and edge latency look normal, and WAF logs show no unusual block rate. Edge layer is ruled out.
3. **Application Gateway** — checking backend health probe status reveals something: one of three backend pool members is failing its health probe intermittently, flapping between healthy and unhealthy every couple of minutes.
4. **Load Balancer** — because that one instance flaps in and out of the healthy pool, roughly a third of requests land on it while it's marginally alive but slow, producing the "sometimes it works, sometimes it hangs" pattern users reported — a classic signature of a partially-failing instance rather than a fully-down one.
5. **VM/Kubernetes** — SSH onto the flapping instance; \`top\` shows normal CPU/memory. \`ss -tulnp\` confirms the app is listening on the right port. So it's not fully down — dig into the app itself.
6. **Application** — application logs on that specific instance show connection pool exhaustion errors talking to the database — requests are queuing waiting for a free DB connection, which is exactly the 10-15 second hang pattern (waiting for a connection-pool timeout).
7. **Database** — checking the database's active connection count confirms it's near its max_connections limit, and one specific instance's connection pool was misconfigured with a higher pool size than the other two after a recent config drift, meaning it alone was starving the shared database connection limit.

**Root cause:** a configuration drift gave one instance a larger DB connection pool size than its peers, and under load that single instance monopolized enough of the database's total connection limit that its own requests (and to a lesser extent everyone else's) began queuing for a connection, causing that instance's health probe to time out intermittently, which the load balancer correctly reacted to by reducing (but not eliminating) traffic to it — producing exactly the inconsistent "sometimes slow, sometimes fine" symptom reported.

**Fix:** correct the connection pool size to match the other instances via configuration management (not a manual SSH fix), and add an alert on database connection count as a percentage of max_connections, well before it's saturated. This incident is a perfect illustration of why understanding every hop in the request journey matters — the symptom (slow checkout) could plausibly have been DNS, edge, TLS, load balancing, or app code, and the fix required correctly ruling out five of six candidate layers before finding the real one.`,

  commands: networkingCommands,

  lab: {
    objective:
      "Trace a request's full path — DNS resolution, TCP connectivity, and TLS certificate details — for a real HTTPS endpoint, and learn to distinguish DNS failures, TCP-level failures, and TLS-level failures from each other using only command-line tools.",
    architecture:
      "Your workstation/VM → public DNS resolver → target HTTPS endpoint's IP → TCP port 443 → TLS handshake → HTTP response.",
    prerequisites: [
      "Access to any Linux shell (a VM, WSL, or a container is fine) with `dig`, `openssl`, `curl`, and `nc` available",
      "Outbound internet access to reach a real public HTTPS endpoint (e.g. your own company's site, or any public site you're allowed to test against)",
    ],
    steps: [
      "Run `dig +trace example.com` and observe the full resolution chain: root servers → TLD servers → authoritative servers — note which server ultimately answered and its TTL.",
      "Run `dig +short example.com A` to get just the resolved IP, then run `nc -zv <ip> 443` to confirm TCP-level reachability on port 443 without touching TLS at all.",
      "Run `openssl s_client -connect example.com:443 -servername example.com </dev/null 2>/dev/null | openssl x509 -noout -dates -subject -issuer` to inspect the certificate's validity window, subject, and issuing CA directly.",
      "Run `curl -w 'dns:%{time_namelookup} connect:%{time_connect} tls:%{time_appconnect} total:%{time_total}\\n' -o /dev/null -s https://example.com` to see the time spent in each phase (DNS, TCP connect, TLS handshake, total) for a single request.",
      "Deliberately break one layer to see the distinct failure signature: try `curl https://expired.badssl.com` (a public test site with a deliberately expired cert) and compare the error to what you'd get from a DNS failure (`curl https://nonexistent-subdomain-xyz123.example.com`) or a connection refusal (`nc -zv example.com 9999` on a closed port).",
    ],
    expectedOutput:
      "You should be able to state, for a given failing request, which of the three layers (DNS, TCP, TLS) it failed at, based purely on the error signature — NXDOMAIN/resolution failure vs connection refused/timeout vs certificate validation error — without needing to look at application logs.",
    challenge:
      "Find a certificate that is valid but was issued for the wrong hostname (or use `https://wrong.host.badssl.com`), and explain — using the actual openssl/curl output — exactly which validation check fails, distinct from an expired certificate or an untrusted CA.",
    solution:
      "A hostname-mismatch failure means the certificate chain validates fine (correct CA, not expired) but the hostname you connected to isn't present in the certificate's Subject Alternative Names (SAN) — curl/openssl will explicitly report this as a hostname verification failure, distinct from `certificate has expired` (a date check) or `unable to get local issuer certificate` (a trust-chain problem).",
    interviewTakeaway:
      "Being able to say 'this failed at the TCP layer, not TLS, because I got connection refused instead of a handshake error' (or vice versa) is exactly what separates someone who can actually triage a production outage from someone who can only say 'the site is down.'",
  },

  troubleshootingScenarios: [
    {
      id: "dns-resolution-failure",
      title: "DNS resolution failure (NXDOMAIN / can't resolve host)",
      symptoms: [
        "Browser shows 'DNS_PROBE_FINISHED_NXDOMAIN' or similar",
        "curl reports 'Could not resolve host'",
        "Some users/regions are affected while others aren't",
      ],
      possibleCauses: [
        "The DNS record was deleted or the domain registration expired",
        "A recent DNS change hasn't propagated to all resolvers yet (TTL still caching the old/no answer)",
        "The authoritative name server itself is unreachable or misconfigured",
        "A local/corporate DNS resolver has a stale or incorrect cached entry",
      ],
      commands: ["dig +trace hostname", "dig hostname @8.8.8.8", "nslookup hostname", "host hostname"],
      rootCause:
        "Querying multiple resolvers directly (not just your local cache) with `dig hostname @<specific-resolver>` quickly reveals whether the record is genuinely missing at the authoritative source or just stale in one resolver's cache.",
      fix:
        "If the record is genuinely missing or wrong at the authoritative server, correct it there. If it's a propagation/caching issue, wait out the TTL (or flush the specific resolver's cache if you control it) — there's no way to force other people's resolvers to drop their cache early.",
      prevention:
        "Lower the TTL on a DNS record well in advance of any planned change (hours before, not minutes), and monitor domain registration expiry dates the same way you'd monitor a certificate expiry.",
    },
    {
      id: "ssl-handshake-failure",
      title: "SSL/TLS handshake failure or certificate expired",
      symptoms: [
        "Browser shows 'Your connection is not private' / NET::ERR_CERT_DATE_INVALID",
        "curl reports 'SSL certificate problem: certificate has expired'",
        "Some clients fail while others succeed, depending on their trust store or TLS version support",
      ],
      possibleCauses: [
        "The server's certificate has genuinely expired and wasn't renewed/rotated in time",
        "The certificate is valid but doesn't cover the hostname being requested (missing SAN entry, especially after adding a new subdomain)",
        "An intermediate certificate is missing from the chain the server presents, so some clients (which don't already have it cached) can't build a full trust path",
        "SNI misconfiguration: the server has multiple certificates for multiple hostnames on one IP, and the wrong one is returned for a given SNI value",
      ],
      commands: ["openssl s_client -connect host:443 -servername host", "curl -vI https://host", "openssl x509 -noout -dates -subject -issuer"],
      rootCause:
        "`openssl s_client` shows the exact certificate presented, its validity dates, and the full chain — comparing 'Not After' against the current date, and the Subject/SAN against the hostname you're calling, isolates expiry vs hostname-mismatch vs missing-chain issues immediately.",
      fix:
        "Renew and redeploy the certificate (or fix automated renewal if it silently failed), ensure the full chain (leaf + intermediates) is served, and confirm SNI routing points each hostname at its correct certificate.",
      prevention:
        "Automate certificate renewal (e.g. ACME/Let's Encrypt auto-renewal, or a managed certificate service) rather than relying on manual renewal, and alert on certificate expiry at 30/14/3 days out — never let expiry be the first thing that tells you.",
    },
    {
      id: "timeout-vs-refused",
      title: "Connection timeout vs connection refused",
      symptoms: [
        "Some connection attempts hang for a long time before failing ('timeout')",
        "Other connection attempts fail almost instantly ('connection refused')",
        "Team members disagree about whether this is a 'network' or 'application' problem",
      ],
      possibleCauses: [
        "Timeout: a firewall/security group is silently dropping the SYN packet (no response sent at all), so the client just waits until its own timeout expires",
        "Timeout: the destination is entirely unreachable (wrong IP, no route) — packets go nowhere and nothing comes back",
        "Refused: nothing is listening on the destination port at all — the OS itself sends back a TCP RST immediately",
        "Refused: an intermediate device (a load balancer with no healthy backends) is actively rejecting connections rather than silently dropping them",
      ],
      commands: ["nc -zv host port", "telnet host port", "tcpdump -i eth0 port N", "ss -tulnp"],
      rootCause:
        "A **hang** almost always means something between you and the destination is silently dropping packets (usually a firewall rule with no explicit reject), because the client never receives any response to react to. An **immediate refusal** means a real host on the path is responding, and actively saying no — either nothing is bound to that port, or something in the middle (a load balancer, a proxy) is intentionally rejecting the connection.",
      fix:
        "For a hang: check firewall/NSG/security-group rules along the path for a rule that drops (vs rejects) traffic on that port, and correct or add the allow rule. For an immediate refusal: confirm the intended process is actually running and bound to that port (`ss -tulnp` on the target) — if it's not the application, check whether a load balancer or reverse proxy in front of it has zero healthy backends.",
      prevention:
        "Standardize on explicit reject-with-response rules over silent drops where feasible for internal debugging clarity, and always test new firewall rules from the actual source (not just 'it works from my laptop') before considering a change complete.",
    },
  ],

  commonMistakes: [
    "Diagnosing 'the site is down' by only checking the application logs, without first ruling out DNS, TCP reachability, and TLS as separate, earlier failure points.",
    "Confusing a load balancer (Layer 4, no content awareness) with a reverse proxy/Application Gateway (Layer 7, HTTP-aware) and expecting path-based routing from a component that can't inspect HTTP at all.",
    "Assuming a DNS change is 'live everywhere' the moment it's saved, ignoring that every resolver that cached the old record keeps serving it until its TTL expires.",
    "Treating 'ping fails' as proof a service is down, when many production hosts and load balancers intentionally block ICMP while the actual TCP/HTTPS service works fine.",
    "Sizing a cloud subnet too small (e.g. a /28 for a subnet expected to grow) because the CIDR math wasn't done up front, forcing a disruptive re-IP later.",
    "Letting a certificate's renewal be a manual, calendar-reminder process instead of automated and alerted on well before expiry.",
  ],

  bestPractices: [
    "Always identify which layer (DNS, TCP, TLS, or application) a failure occurred at before proposing a fix — the error signature (NXDOMAIN vs refused vs timeout vs certificate error vs HTTP 5xx) tells you exactly which team/component owns the problem.",
    "Lower DNS TTLs in advance of any planned cutover or migration, and raise them back afterward once the change has stabilized.",
    "Automate TLS certificate renewal and alert on expiry well ahead of time (30/14/3 days), rather than relying on anyone remembering a manual renewal date.",
    "Design health probes (for load balancers and Application Gateways) to check real application health (a meaningful endpoint), not just 'the port is open' — a process can be listening while completely unable to serve real requests.",
    "Plan CIDR ranges for cloud subnets with real growth headroom, since resizing a subnet after it's in use is disruptive and sometimes impossible without a migration.",
    "Use `curl -w` (or equivalent phase-timing tools) to break down 'the request is slow' into DNS time, connect time, TLS time, and total time before guessing at a root cause.",
  ],

  relatedConcepts: [
    { label: "Linux Fundamentals", href: "/linux" },
    { label: "Kubernetes", href: "/kubernetes" },
    { label: "Azure", href: "/azure" },
  ],

  interviewQuestions: [
    {
      id: "q-beginner",
      level: "beginner",
      question: "What is the difference between TCP and UDP, and why would you choose one over the other?",
      answer:
        "TCP is connection-oriented and guarantees ordered, reliable delivery via a handshake, acknowledgments, and retransmission — at the cost of extra overhead and latency. UDP is connectionless with no delivery guarantees or ordering, but has lower overhead and latency. You choose TCP when correctness matters more than speed (HTTP, SSH, database connections) and UDP when speed/low latency matters more than occasional loss (DNS queries, video/voice streaming, gaming).",
    },
    {
      id: "q-intermediate",
      level: "intermediate",
      question: "Explain the difference between a load balancer, a reverse proxy, and a forward proxy.",
      answer:
        "A load balancer distributes traffic across multiple backend servers to spread load and provide failover, at Layer 4 (TCP/UDP, no content awareness) or Layer 7 (HTTP-aware routing). A reverse proxy sits in front of servers on their behalf — to the client, it looks like the only server — commonly used for TLS termination, caching, and request routing; a load balancer is often also a reverse proxy. A forward proxy sits in front of clients on their behalf, so the destination server sees the proxy's IP instead of the client's — used for outbound filtering, caching, or anonymization. The key distinction is direction: reverse proxies represent servers, forward proxies represent clients.",
    },
    {
      id: "q-advanced",
      level: "advanced",
      question: "Walk through exactly what happens, step by step, when a browser loads an HTTPS URL for the first time.",
      answer:
        "First, DNS resolution: the browser/OS resolver walks (or hits cache for) the chain from root servers to TLD servers to the authoritative name server, returning an IP and a TTL. Second, a TCP three-way handshake (SYN, SYN-ACK, ACK) establishes a reliable connection to that IP on port 443. Third, a TLS handshake: ClientHello (including SNI with the target hostname), ServerHello with the certificate, client validation of the certificate chain/hostname/expiry, and a key exchange deriving a shared session key — after which a Finished message confirms encrypted communication is live. Only after all three complete does the browser send the actual HTTP GET request and receive a response.",
    },
    {
      id: "q-scenario",
      level: "scenario",
      question: "A user reports 'connection refused' while another user on a different network reports the connection just hangs and times out for the same URL. What does that difference tell you?",
      answer:
        "These are two distinct failure signatures at the transport layer. 'Connection refused' means a real host along the path actively responded with a TCP RST — either nothing is listening on that port at the destination, or an intermediate device (like a load balancer with no healthy backends) is actively rejecting the connection. A 'hang/timeout' means no response is coming back at all — most likely a firewall or security group somewhere on that specific user's network path is silently dropping the SYN packet rather than rejecting it, which is why only one user is affected. This points investigation toward a network path/firewall difference between the two users rather than the destination server itself, since the destination clearly does respond to at least one of them.",
    },
    {
      id: "q-senior",
      level: "senior",
      question: "How would you design the DNS, load balancing, and certificate strategy for a service that needs to fail over between two regions with minimal downtime?",
      answer:
        "Use a global entry point (like Azure Front Door or a DNS-based global load balancer) with health probes against each region's real application health endpoint, not just port reachability, so failover is automatic rather than manual. Keep DNS TTLs on the global entry point's records low enough that any necessary DNS-level failover propagates quickly, while keeping application-level failover (which doesn't depend on DNS caching) as the primary fast path. Provision certificates that cover both regions' endpoints (via SAN entries or a wildcard) and automate renewal identically in both regions so a renewal failure in one region can't create an asymmetric TLS failure during a failover. Regularly test the actual failover (not just review the config) since untested failover paths are one of the most common causes of a regional outage becoming a full outage.",
    },
  ],

  quickRecall: `The full request journey (memorize hop-by-hop for interviews):

Browser
   ↓  DNS lookup (root → TLD → authoritative, cached by TTL)
DNS → resolved IP
   ↓
Public IP (often anycast)
   ↓
Azure Front Door (global edge / CDN / WAF)
   ↓
Application Gateway (Layer 7 — TLS termination, path routing)
   ↓
Load Balancer (Layer 4 — health-probe-based distribution)
   ↓
VM / Kubernetes Node (NIC / kube-proxy / Service → Pod)
   ↓
Application (business logic)
   ↓
Database

Failure signature cheat sheet:
  NXDOMAIN               → DNS layer
  Connection refused     → something responded, nothing listening / actively rejected
  Connection timeout     → nothing responded at all, likely a silent firewall drop
  Certificate error      → TLS layer (expired / hostname mismatch / untrusted chain)
  HTTP 5xx                → the application itself, everything below already succeeded`,

  selfCheck: [
    {
      id: "sc-1",
      question: "A client gets 'connection refused' immediately when trying to reach a service on port 8080. What does this tell you, as opposed to a hang/timeout?",
      options: [
        {
          text: "It means DNS resolved to the wrong IP address",
          correct: false,
          explanation: "Incorrect — a DNS problem would typically surface as a resolution failure (NXDOMAIN) or connecting to the wrong host, not an immediate refusal from a reachable host.",
        },
        {
          text: "A real host along the path actively responded (with a TCP RST), meaning either nothing is listening on that port or something is actively rejecting the connection — unlike a timeout, where nothing responds at all",
          correct: true,
          explanation: "Correct — 'refused' requires an active response; 'timeout' means the client got no response and is waiting out its own timeout, usually due to a silent firewall drop or an unreachable destination.",
        },
        {
          text: "It means the TLS certificate on the server has expired",
          correct: false,
          explanation: "Incorrect — a certificate problem occurs after a TCP connection is already established, during the TLS handshake; a 'connection refused' happens before TLS is ever attempted.",
        },
      ],
    },
    {
      id: "sc-2",
      question: "What is the key difference between a Layer 4 load balancer and a Layer 7 reverse proxy like an Application Gateway?",
      options: [
        {
          text: "A Layer 4 load balancer distributes TCP/UDP connections without inspecting HTTP content, while a Layer 7 reverse proxy is HTTP-aware and can route based on path, headers, or hostname",
          correct: true,
          explanation: "Correct — Layer 4 operates purely on IP/port/protocol; Layer 7 understands the application protocol itself (e.g. HTTP), enabling content-based routing and TLS termination decisions.",
        },
        {
          text: "A Layer 4 load balancer only works with UDP traffic, while Layer 7 only works with TCP traffic",
          correct: false,
          explanation: "Incorrect — Layer 4 load balancers commonly handle both TCP and UDP; the distinction isn't which transport protocol is supported, it's whether application-layer content is inspected.",
        },
        {
          text: "There is no real difference — the terms are interchangeable marketing names for the same functionality",
          correct: false,
          explanation: "Incorrect — the OSI layer number specifically indicates what information the device uses to make routing decisions, which has real practical consequences (e.g. Layer 4 can't do path-based routing).",
        },
      ],
    },
  ],

  flashcards: [
    {
      id: "fc-1",
      front: "What are the three distinct handshakes that happen (in order) when a browser loads an HTTPS URL?",
      back: "DNS resolution (name → IP), then a TCP three-way handshake (SYN, SYN-ACK, ACK), then a TLS handshake (ClientHello with SNI, ServerHello with certificate, validation, key exchange) — only after all three succeed does the actual HTTP request get sent.",
    },
    {
      id: "fc-2",
      front: "What does CIDR notation like /24 actually mean?",
      back: "It states how many bits of the IP address are the network portion. /24 means the first 24 bits (3 octets) identify the network, leaving 8 bits (256 addresses, 254 usable for hosts) — /28 would leave only 4 bits (16 addresses, 14 usable).",
    },
    {
      id: "fc-3",
      front: "What's the directional difference between a forward proxy and a reverse proxy?",
      back: "A forward proxy represents the client — the destination server sees the proxy's identity, not the client's (used for outbound filtering/anonymization). A reverse proxy represents the server — the client only ever sees the proxy, not the real backend servers behind it.",
    },
    {
      id: "fc-4",
      front: "Why does a DNS record change not take effect for all users instantly?",
      back: "Every resolver that already cached the old record continues serving it until that record's TTL (time-to-live) expires — there's no way to force other resolvers to drop a cached answer early, which is why lowering TTL in advance of a planned change is standard practice.",
    },
  ],
};
