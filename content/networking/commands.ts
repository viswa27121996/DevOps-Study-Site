import type { CommandEntry } from "../schema";

export const networkingCommands: CommandEntry[] = [
  {
    id: "telnet",
    command: "telnet",
    syntax: "telnet host port",
    description:
      "Opens a raw TCP connection to a host/port and drops you into an interactive session — no TLS, no protocol awareness. If the connection opens, TCP connectivity to that port exists; that's all it proves.",
    example: "$ telnet db.internal 5432\nTrying 10.0.2.15...\nConnected to db.internal.",
    devOpsUseCase: "Quickly confirming whether a specific TCP port is reachable from one host to another before blaming the application.",
    productionUseCase: "Verifying a newly opened firewall/NSG rule actually takes effect end-to-end: `telnet <target-ip> 443` from the exact source VM that will make the real call.",
    commonMistake: "Concluding an app is broken because `telnet host 443` hangs, without realizing telnet can't speak TLS — a hang here only tells you about TCP-level reachability, not whether the TLS handshake or the app itself works.",
    interviewQuestion: "You can `telnet` to a service's port successfully, but the application still times out. What layer have you just ruled out, and what haven't you tested yet?",
  },
  {
    id: "openssl-s_client",
    command: "openssl s_client",
    syntax: "openssl s_client -connect host:port [-servername name]",
    description:
      "Opens a raw TLS connection to a server and prints the full certificate chain, negotiated protocol/cipher, and handshake details — the standard way to inspect a certificate from the command line without a browser.",
    example: "$ echo | openssl s_client -connect app.example.com:443 -servername app.example.com 2>/dev/null | openssl x509 -noout -dates -subject -issuer",
    devOpsUseCase: "Checking a certificate's expiry date, subject/SAN, and issuing CA directly from a server or CI runner, without opening a browser.",
    productionUseCase: "Diagnosing an intermittent 'certificate expired' alert by scripting `openssl s_client ... | openssl x509 -noout -enddate` into a monitoring check that runs daily against every public endpoint.",
    commonMistake: "Forgetting `-servername` when the target uses SNI (Server Name Indication) — the server may return its default/wrong certificate for the IP instead of the one for the hostname you actually care about.",
    interviewQuestion: "How would you check, from a Linux shell with no browser, exactly when a production certificate expires and who issued it?",
  },
  {
    id: "mtr",
    command: "mtr",
    syntax: "mtr [-r] [-c count] host",
    description:
      "Combines ping and traceroute into a single continuously-updating view, showing packet loss and latency at every hop along the path — much better than a one-shot traceroute for spotting an intermittently flaky hop.",
    example: "$ mtr -r -c 100 app.internal\nHOST: gateway.internal    Loss%  Snt  Last  Avg  Best  Wrst\n  1. 10.0.0.1               0.0%  100   0.4  0.5   0.3   1.2\n  2. 10.0.1.1               2.0%  100  12.1 14.3  10.2  40.1",
    devOpsUseCase: "Identifying exactly which hop in a multi-hop network path is dropping packets or adding latency, over a sustained sample instead of a single traceroute snapshot.",
    productionUseCase: "Diagnosing intermittent cross-region latency spikes between an app tier and a database by running `mtr -r -c 200` for several minutes and looking for a hop with rising loss%/latency under load.",
    commonMistake: "Judging a hop as 'the problem' from a single low-count run — transient blips are normal; use a higher `-c` count and look for a hop with sustained, not momentary, loss.",
    interviewQuestion: "Why would you reach for `mtr` instead of `traceroute` when investigating an intermittent (not constant) latency issue?",
  },
  {
    id: "host",
    command: "host",
    syntax: "host hostname [dns-server]",
    description:
      "A simple, quick DNS lookup utility — less verbose than `dig`, more scriptable than `nslookup`'s interactive quirks — for a fast forward or reverse lookup.",
    example: "$ host app.example.com\napp.example.com has address 20.50.10.4\n$ host 20.50.10.4\n4.10.50.20.in-addr.arpa domain name pointer app.example.com.",
    devOpsUseCase: "A one-line sanity check of what a name currently resolves to, or what hostname a given IP reverse-resolves to, inside a script.",
    productionUseCase: "Quick reverse-DNS check on an unfamiliar IP appearing in access logs, to identify which service or provider it belongs to.",
    commonMistake: "Relying on the locally cached resolver's answer when investigating a just-changed record — like `nslookup`, `host` by default queries your configured resolver, not the authoritative server, so a stale cache can mislead you.",
    interviewQuestion: "What's the quickest command-line way to check what hostname a given IP address reverse-resolves to?",
  },
  {
    id: "nc",
    command: "nc",
    syntax: "nc -zv host port-range  |  nc -l -p port",
    description:
      "Netcat — a general-purpose TCP/UDP tool that can act as a client (connect and send/receive raw data), a port scanner (-z, zero-I/O scan mode), or a listener (-l), making it useful for both connectivity testing and quick ad-hoc data transfer.",
    example: "$ nc -zv 10.0.1.5 20-25\nConnection to 10.0.1.5 22 port [tcp/ssh] succeeded!",
    devOpsUseCase: "Scanning a range of ports on a host to see which ones are actually open/listening, faster than testing them one at a time with telnet.",
    productionUseCase: "Standing up a throwaway listener (`nc -l -p 9999`) on one VM and connecting from another to prove whether a security group/NSG rule is actually blocking traffic, independent of any application.",
    commonMistake: "Forgetting that a successful `nc -zv` TCP connect only proves the port is open and something is listening — it says nothing about whether the application behind it is healthy or speaking the expected protocol.",
    interviewQuestion: "How would you check which ports are open on a remote host without knowing in advance which service should be running there?",
  },
  {
    id: "tcpdump",
    command: "tcpdump",
    syntax: "tcpdump -i interface [-n] [-w file] port N",
    description:
      "Captures and displays raw network packets on an interface — the lowest-level tool for confirming exactly what traffic is (or isn't) hitting the wire, including retransmissions, resets, and handshake details invisible to higher-level tools.",
    example: "$ sudo tcpdump -i eth0 -n port 443\n14:32:01.123 IP 10.0.1.5.51234 > 20.50.10.4.443: Flags [S], seq 123456",
    devOpsUseCase: "Confirming whether SYN packets for a given connection attempt are even leaving the host/arriving at it, to distinguish an application problem from a network/firewall problem.",
    productionUseCase: "Capturing traffic on a suspect node during an intermittent connection-reset incident (`tcpdump -i eth0 -w capture.pcap host 10.0.2.15`), then analyzing the .pcap in Wireshark to find repeated TCP RST packets pointing at a misbehaving load balancer or firewall.",
    commonMistake: "Running an unfiltered capture on a busy production interface (`tcpdump -i eth0` with no filter) — generates enormous volume and can itself add load; always scope with `host`/`port` filters and consider `-w` plus a packet/time limit.",
    interviewQuestion: "A load balancer health check keeps failing intermittently but the app logs show nothing wrong. How would you use `tcpdump` to determine whether the requests are even reaching the application?",
  },
];
