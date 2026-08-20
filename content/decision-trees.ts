import type { DecisionTreeEntry } from "./schema";

export const decisionTrees: DecisionTreeEntry[] = [
  {
    id: "website-api-down",
    slug: "website-api-down",
    title: "Website / API is Down",
    description: "The first branching questions when a service is reported unreachable.",
    root: {
      id: "start",
      question: "Is the hostname resolving in DNS (dig/nslookup)?",
      branches: [
        {
          label: "No",
          next: {
            id: "dns-broken",
            question: "DNS is not resolving.",
            conclusion:
              "Check the DNS zone/record directly at the authoritative provider, not just your local resolver cache. If the record is correct there, suspect TTL/propagation delay on a recent change, or a broken DNS delegation (NS records pointing at the wrong nameservers).",
          },
        },
        {
          label: "Yes",
          next: {
            id: "reachable",
            question: "Can you reach the endpoint at the network level (curl -v, telnet to the port)?",
            branches: [
              {
                label: "No — connection refused/times out",
                next: {
                  id: "network-blocked",
                  question: "The network path is blocked or nothing is listening.",
                  conclusion:
                    "Check NSG/firewall rules along the path, whether the target process is actually running and bound to the expected port, and whether a load balancer/health probe has marked all backends unhealthy and stopped routing traffic entirely.",
                },
              },
              {
                label: "Yes — I get an HTTP response",
                next: {
                  id: "status-code",
                  question: "What HTTP status code comes back?",
                  branches: [
                    {
                      label: "4xx",
                      next: {
                        id: "4xx",
                        question: "Client-error range.",
                        conclusion:
                          "This usually isn't an outage of the service itself — check auth/token expiry, a changed API contract, a routing rule sending requests to the wrong backend, or a WAF/Application Gateway rule blocking the request pattern.",
                      },
                    },
                    {
                      label: "5xx",
                      next: {
                        id: "5xx",
                        question: "Server-error range.",
                        conclusion:
                          "Check application logs and recent deploys first — a bad release is the most common cause. Then check the app's own dependencies (database, downstream APIs) for their own failures cascading upward.",
                      },
                    },
                    {
                      label: "Response hangs / times out",
                      next: {
                        id: "hang",
                        question: "The app accepts the connection but never responds.",
                        conclusion:
                          "Look for resource exhaustion (CPU pegged, thread pool/connection pool exhausted), a slow/hung downstream dependency with no timeout configured, or a deadlock — check golden signals (saturation especially) and recent traffic changes.",
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
      ],
    },
  },
  {
    id: "high-cpu",
    slug: "high-cpu",
    title: "High CPU",
    description: "Diagnosing whether high CPU is a real problem and where it's coming from.",
    root: {
      id: "start",
      question: "Is the high CPU on one specific process, or system-wide across many processes?",
      branches: [
        {
          label: "One specific process",
          next: {
            id: "single-process",
            question: "Is that process's CPU usage climbing steadily, or was it always high?",
            branches: [
              {
                label: "Climbing steadily (leak-like)",
                next: {
                  id: "climbing",
                  question: "Likely a runaway loop, retry storm, or an accumulating workload.",
                  conclusion:
                    "Check for a retry loop against a failing dependency with no backoff, a stuck background job reprocessing the same work repeatedly, or a recent deploy that introduced an inefficient code path. Profile the process if possible rather than guessing.",
                },
              },
              {
                label: "Consistently high since it started",
                next: {
                  id: "consistent",
                  question: "This may just be under-provisioned for its actual load.",
                  conclusion:
                    "Compare current traffic/request volume to when this was last sized. If load genuinely grew, scale (more replicas or a bigger instance) rather than treating it as a bug. If load is flat, look for an inefficient algorithm or a missing cache.",
                },
              },
            ],
          },
        },
        {
          label: "System-wide, many processes",
          next: {
            id: "system-wide",
            question: "Did this start right after a deploy, config change, or traffic change?",
            branches: [
              {
                label: "Yes, correlates with a recent change",
                next: {
                  id: "correlates",
                  question: "A specific change is the most likely cause.",
                  conclusion:
                    "Roll back the most recent change first and confirm CPU normalizes before investigating further — don't debug forward while users are impacted if a fast rollback is available.",
                },
              },
              {
                label: "No clear correlation",
                next: {
                  id: "no-correlation",
                  question: "Check for noisy-neighbor or external load.",
                  conclusion:
                    "On shared infrastructure, check whether another workload on the same node/VM is consuming shared CPU. Also check for an external event (a scraper, a traffic spike, a scheduled batch job) landing at an unexpected time.",
                },
              },
            ],
          },
        },
      ],
    },
  },
  {
    id: "disk-full",
    slug: "disk-full",
    title: "Disk Full",
    description: "Finding and safely reclaiming space when a filesystem hits 100%.",
    root: {
      id: "start",
      question: "Does df -h show the filesystem at or near 100% used?",
      branches: [
        {
          label: "Yes, bytes are exhausted",
          next: {
            id: "bytes-full",
            question: "Run du -sh on likely directories (/var/log, /var/lib/docker) to find the largest consumer.",
            branches: [
              {
                label: "Found a large file/directory",
                next: {
                  id: "found-large",
                  question: "Before deleting, check if a process still has it open (lsof).",
                  conclusion:
                    "If a process holds the file open, deleting it won't free space until that process closes or is restarted. Rotate/truncate logs properly, then add a logrotate policy or disk-usage alert so this doesn't recur silently.",
                },
              },
              {
                label: "Nothing obviously large — space seems accounted for",
                next: {
                  id: "hidden-space",
                  question: "Check for deleted-but-open files and reserved blocks.",
                  conclusion:
                    "Run lsof | grep deleted to find processes still holding unlinked files. Also check the filesystem's reserved-blocks percentage (ext4 reserves ~5% for root by default) which can make du/df numbers look confusing.",
                },
              },
            ],
          },
        },
        {
          label: "df -h shows free bytes, but writes still fail",
          next: {
            id: "not-bytes",
            question: "Check df -i for inode exhaustion.",
            conclusion:
              "A filesystem can run out of inodes (too many small files) while still having free bytes, producing the same 'No space left on device' error. Find the directory with an enormous file count and clean it up or move it to its own filesystem.",
          },
        },
      ],
    },
  },
  {
    id: "dns-failure",
    slug: "dns-failure",
    title: "DNS Failure",
    description: "Narrowing down where a DNS resolution problem actually is.",
    root: {
      id: "start",
      question: "Does the record resolve correctly when queried directly against the authoritative DNS server (dig @nameserver)?",
      branches: [
        {
          label: "No — wrong or missing at the source",
          next: {
            id: "authoritative-wrong",
            question: "The record itself is wrong at the source of truth.",
            conclusion:
              "Fix the record at the authoritative DNS zone. If it was recently changed and should be correct, check for a typo, wrong record type (A vs CNAME), or the change simply not having been saved/published yet.",
          },
        },
        {
          label: "Yes — correct at the authoritative server",
          next: {
            id: "authoritative-correct",
            question: "Does it resolve correctly from the affected client/server, using its actual configured resolver?",
            branches: [
              {
                label: "No — stale or wrong answer locally",
                next: {
                  id: "cache-stale",
                  question: "Local/intermediate caching is serving a stale answer.",
                  conclusion:
                    "This is almost always TTL-related — the record's TTL hasn't expired yet on a resolver between the client and the authoritative server. Either wait it out, or flush the specific resolver's cache if you control it. This is also why lowering a record's TTL BEFORE a planned change matters.",
                },
              },
              {
                label: "Yes — resolves correctly here too",
                next: {
                  id: "not-dns",
                  question: "DNS itself isn't the problem.",
                  conclusion:
                    "The failure is downstream of DNS — check network reachability to the resolved IP, and application-layer behavior (TLS, HTTP status) instead of continuing to suspect DNS.",
                },
              },
            ],
          },
        },
      ],
    },
  },
  {
    id: "ssl-tls-failure",
    slug: "ssl-tls-failure",
    title: "SSL/TLS Handshake Failure",
    description: "Isolating a certificate or handshake problem.",
    root: {
      id: "start",
      question: "Is the certificate itself still valid (openssl s_client -connect host:443, check notAfter)?",
      branches: [
        {
          label: "No — expired or not yet valid",
          next: {
            id: "cert-expired",
            question: "The certificate has expired (or the server clock is wrong).",
            conclusion:
              "Renew/reissue the certificate. If it's genuinely not expired but the client reports it as invalid, check the client machine's own clock — a sufficiently wrong client clock will reject valid certificates as expired.",
          },
        },
        {
          label: "Yes — certificate dates are valid",
          next: {
            id: "cert-valid",
            question: "Does the certificate's hostname (or SAN list) actually match the hostname being requested?",
            branches: [
              {
                label: "No — hostname mismatch",
                next: {
                  id: "hostname-mismatch",
                  question: "Wrong certificate is being served for this hostname.",
                  conclusion:
                    "Check the load balancer/reverse proxy's TLS/SNI configuration — a multi-tenant setup can serve the wrong certificate if SNI routing is misconfigured, or a new hostname was added without updating the certificate's SAN list.",
                },
              },
              {
                label: "Yes — hostname matches",
                next: {
                  id: "chain-or-protocol",
                  question: "Check the certificate chain and supported TLS versions/ciphers.",
                  conclusion:
                    "An incomplete certificate chain (missing intermediate certificate) fails silently in some clients but not others. Also check for a TLS version or cipher-suite mismatch — an old client or a hardened server config can simply refuse to negotiate a shared protocol version.",
                },
              },
            ],
          },
        },
      ],
    },
  },
  {
    id: "database-unavailable",
    slug: "database-unavailable",
    title: "Database Unavailable",
    description: "Narrowing down why an application can't reach its database.",
    root: {
      id: "start",
      question: "Can you connect to the database directly with a client tool from a similar network location as the app?",
      branches: [
        {
          label: "No — connection itself fails",
          next: {
            id: "cannot-connect",
            question: "Is this a network/firewall issue or is the database process actually down?",
            branches: [
              {
                label: "Database process/service is down",
                next: {
                  id: "db-down",
                  question: "The database itself has stopped or crashed.",
                  conclusion:
                    "Check the database's own logs for the crash reason (OOM, disk full, corruption) before just restarting it — restarting without understanding why it went down risks repeating the failure immediately.",
                },
              },
              {
                label: "Database is up, but unreachable from the app",
                next: {
                  id: "network-issue",
                  question: "A network/firewall/NSG rule is blocking the path.",
                  conclusion:
                    "Check for a recent NSG/firewall change, a private endpoint DNS resolution problem, or the app's outbound network path (e.g. via a NAT gateway) being unexpectedly changed.",
                },
              },
            ],
          },
        },
        {
          label: "Yes — you can connect directly, but the app still can't",
          next: {
            id: "app-cannot-connect",
            question: "Is the app hitting connection pool exhaustion or credential/auth failure?",
            branches: [
              {
                label: "Connection pool exhausted / too many connections",
                next: {
                  id: "pool-exhausted",
                  question: "The app (or its neighbors) has used up all available database connections.",
                  conclusion:
                    "Check for connection leaks (connections opened but never released, often from unclosed error paths), a connection pool sized too small for current concurrency, or another service sharing the same database consuming the connection budget.",
                },
              },
              {
                label: "Authentication/authorization failure",
                next: {
                  id: "auth-failure",
                  question: "Credentials or permissions have changed.",
                  conclusion:
                    "Check for a recently rotated password/secret that the app's config wasn't updated with, or a managed identity/service principal whose role assignment was removed during an unrelated cleanup.",
                },
              },
            ],
          },
        },
      ],
    },
  },
];
