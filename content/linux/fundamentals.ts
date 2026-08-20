import type { Chapter } from "../schema";
import { linuxCommands } from "./commands";

export const linuxFundamentals: Chapter = {
  id: "linux-fundamentals",
  slug: "fundamentals",
  categoryId: "linux",
  title: "Linux Fundamentals",
  description:
    "Kernel, shell, filesystem, processes, permissions, and the ~50 commands you'll actually use in production, explained with DevOps and SRE context.",
  summary:
    "Linux is the kernel + userland that almost everything DevOps touches runs on. The kernel manages hardware and exposes it through system calls; the shell is just a program that turns your typed commands into those calls. Processes, permissions, and the filesystem are the three things you'll troubleshoot 90% of the time — and systemd is what keeps your services alive across reboots.",

  whyItExists: `Before Unix (which Linux is a reimplementation of the ideas of), operating systems were often single-purpose, single-user, and vendor-locked — every program had to manage hardware directly, and there was no consistent way for multiple programs (or people) to share a single machine safely.

Linux exists because the industry needed:
- A **free, open, portable** kernel that could run on commodity hardware
- **Multi-user, multi-process** isolation so one program can't corrupt another
- A **consistent interface** (files, processes, permissions) so tools compose predictably

That's why "everything is a file" in Linux — devices, sockets, even process information (\`/proc\`) — is exposed through the same filesystem interface, so the same small set of tools (\`cat\`, \`grep\`, \`ls\`) works almost everywhere.`,

  simpleExplanation: `**Simple:** Think of the kernel as a strict building manager. Every program (tenant) that wants electricity (CPU), storage (disk), or to talk to another tenant (networking) has to go through the manager's front desk (system calls) — it never gets direct access to the building's utilities. The shell is just the intercom you use to ask the manager to do things on your behalf.

**Engineer:** The kernel is the privileged (ring 0) layer of software that manages physical resources — CPU scheduling, memory management, device drivers, filesystems, and networking — and exposes controlled access to user-space processes via a stable system call interface. The shell (bash, zsh) is an ordinary user-space program that parses your typed commands and turns them into system calls (fork, exec, open, read, write) via library calls (glibc).`,

  underTheHood: `When you type a command like \`ls -la /var/log\` and hit enter, here's what actually happens:

1. The shell parses the line, expands any variables/globs, and identifies \`ls\` as an external command (not a builtin).
2. The shell calls **fork()** — the kernel creates a near-exact copy of the shell process (child gets a new PID).
3. The child process calls **execve()**, replacing its own memory image with the \`ls\` binary found by searching \`$PATH\`.
4. \`ls\` makes system calls (\`openat\`, \`getdents64\`, \`stat\`) to read directory entries and file metadata from the kernel's in-memory representation of the filesystem (backed by the VFS — Virtual File System layer — which abstracts over ext4, xfs, etc.).
5. \`ls\` writes formatted output to **file descriptor 1** (stdout), which the shell has connected to your terminal.
6. The child process exits; the kernel reports its exit status back to the parent shell via **wait()**, and the shell prints the next prompt.

This fork→exec→wait pattern is the backbone of almost every process launched on Linux, including every container: a container runtime ultimately forks and execs your application's process inside a set of kernel namespaces and cgroups.`,

  architecture: {
    type: "flow",
    direction: "vertical",
    caption: "Linux architecture — from hardware to your command",
    nodes: [
      { id: "hardware", label: "Hardware", description: "CPU, memory, disk, NIC — physical resources." },
      { id: "kernel", label: "Kernel", description: "Manages hardware, exposes system calls, schedules processes." },
      { id: "syscalls", label: "System Call Interface", description: "The stable boundary between user space and the kernel (open, read, write, fork, execve...)." },
      { id: "systemd", label: "systemd (PID 1)", description: "First process started by the kernel; starts and supervises every other service." },
      { id: "shell", label: "Shell (bash/zsh)", description: "Interprets typed commands, turns them into processes via fork+exec." },
      { id: "userspace", label: "User Processes", description: "Your applications, containers, and the commands you run — all ordinary processes." },
    ],
  },

  howItWorks: `Linux organizes almost everything around three ideas that you'll troubleshoot constantly:

**Processes** — every running program is a process with a PID, an owner (user/group), a parent, open file descriptors, and a memory space. Process state transitions (running → sleeping → zombie) explain most "why is this stuck" questions.

**The filesystem** — a single unified tree rooted at \`/\`, where separate physical disks/partitions are *mounted* onto directories rather than given separate drive letters. \`/etc\` (config), \`/var\` (variable data — logs, caches), \`/proc\` and \`/sys\` (kernel-exposed virtual files) are the ones you'll touch daily.

**Permissions** — every file has an owner, a group, and three permission triads (owner/group/other) each with read/write/execute bits, enforced by the kernel on every access — this is why "permission denied" is one of the most common production errors, and why containers running as non-root frequently hit it against mounted volumes.

**systemd** ties it together: it's PID 1, started directly by the kernel, and it starts, supervises, and restarts every other service (unit) on the system — which is why \`systemctl\`/\`journalctl\` are the primary interface for "is my service running, and why did it stop."`,

  realWorldExample: `**Scenario:** Your team's payment-processing service on a VM starts failing intermittently with "no space left on device" errors, and customers are reporting failed checkouts.

Investigation flow:
1. \`df -h\` → \`/var\` is at 100%.
2. \`du -sh /var/log/* | sort -rh | head\` → a single service's log file is 40GB because a recent code change turned on debug-level logging and it was never rotated.
3. \`lsof | grep deleted\` → the disk usage doesn't drop even after deleting the file, because a process still has the (now-unlinked) file open — classic "deleted but not freed" — you need to restart or signal that process to release the file handle.
4. \`systemctl restart payment-service\` releases the handle, disk usage drops immediately.
5. Root cause fix: add logrotate config for that service, and fix the logging level. Prevention: add a disk-usage alert at 80% so this is caught long before 100%.

This single incident touches filesystem mechanics (unlinked-but-open files), process/file-descriptor behavior, systemd service management, and monitoring — which is exactly why Linux fundamentals underpin almost every production incident, not just "pure Linux" ones.`,

  commands: linuxCommands,

  lab: {
    objective:
      "Investigate a simulated 'disk almost full' situation on a Linux system using only the commands from this chapter, without deleting anything until you've confirmed the root cause.",
    architecture:
      "Single Linux host → /var/log filesystem → a runaway log file held open by a running process.",
    prerequisites: [
      "Access to any Linux shell (a VM, WSL, or a container is fine)",
      "sudo/root access is helpful but not required for the read-only investigation steps",
    ],
    steps: [
      "Run `df -h` and identify the filesystem with the highest use%.",
      "Run `du -sh /var/log/* | sort -rh | head -10` to rank the largest items under that path.",
      "Pick the largest file and run `lsof <file>` to see if any running process still has it open.",
      "Run `ls -lh <file>` and `tail -20 <file>` to understand what's actually being logged and why it grew so large.",
      "Only after identifying the cause, decide the correct remediation: truncate (`: > file`), rotate, or restart the owning service — never blind `rm -rf`.",
      "Check whether the service has a logrotate config (`ls /etc/logrotate.d/`) and add one if it's missing.",
    ],
    expectedOutput:
      "You should be able to state, in one sentence, which file was the largest, which process (if any) had it open, and why deleting it directly would not have immediately freed the space if a process still held it open.",
    challenge:
      "Simulate a held-open deleted file yourself: `tail -f /var/log/syslog &`, then in another terminal `rm /var/log/syslog` (on a disposable VM only) — notice `df -h` disk usage doesn't drop. Kill the `tail` process and check again.",
    solution:
      "The kernel only frees a file's disk blocks when its link count AND open file descriptor count both reach zero. `rm` removes the directory entry (link) immediately, but as long as a process still holds the file open, the data blocks remain allocated — `du`/`df` disagree until every holder closes or is killed.",
    interviewTakeaway:
      "This is one of the most common 'gotcha' Linux interview questions: why doesn't `rm` on a huge log file immediately free disk space, and how do you actually reclaim it? Answer: identify and stop/restart the process still holding the file open (via `lsof`), don't just delete the directory entry.",
  },

  troubleshootingScenarios: [
    {
      id: "disk-full",
      title: "Disk is reporting 100% used",
      symptoms: ["Write failures in application logs", "Database refuses new writes", "`df -h` shows 100% on a mounted filesystem"],
      possibleCauses: [
        "A runaway/undtoated log file",
        "Old container images or build artifacts never cleaned up",
        "A deleted file still held open by a process (blocks not freed)",
        "Inode exhaustion (many tiny files) rather than byte usage",
      ],
      commands: ["df -h", "df -i", "du -sh /var/log/* | sort -rh | head", "lsof | grep deleted"],
      rootCause: "Usually a specific directory or held-open file, identifiable within 2-3 commands.",
      fix: "Rotate/compress or remove the specific offending files; restart the process holding a deleted file open to actually free its blocks.",
      prevention: "Log rotation policies, disk usage alerting well before 100%, and separating volatile data (logs, caches) onto its own mount so it can't take down the root filesystem.",
    },
    {
      id: "process-wont-die",
      title: "A process ignores `kill` (SIGTERM)",
      symptoms: ["`kill <pid>` returns immediately but the process is still running seconds later"],
      possibleCauses: [
        "The process has a signal handler that intentionally ignores or delays SIGTERM",
        "The process is in an uninterruptible sleep state (D state), usually waiting on slow/failing I/O",
        "You're not actually the process owner and the kill silently failed (check exit status / permissions)",
      ],
      commands: ["ps -o pid,stat,cmd -p <pid>", "kill -TERM <pid>", "kill -9 <pid>"],
      rootCause: "Check process state with `ps -o stat` — a 'D' state process cannot even be killed with SIGKILL until its I/O completes.",
      fix: "Escalate to SIGKILL (`kill -9`) if the process is merely ignoring SIGTERM; if it's in D state, you must resolve the underlying stuck I/O (e.g. unresponsive NFS mount) instead.",
      prevention: "Ensure application code handles SIGTERM for graceful shutdown, and monitor for D-state processes as an early warning of storage/network I/O problems.",
    },
  ],

  commonMistakes: [
    "Running `chmod 777` or `chown` recursively to make a permission error disappear instead of diagnosing the real owner/group mismatch.",
    "Using `rm -rf` with an unquoted or unvalidated variable path in a script.",
    "Assuming a service will survive a reboot because it's currently running — forgetting `systemctl enable`.",
    "Reading `free -h`'s 'used' column and panicking, without checking 'available' (which accounts for reclaimable cache).",
    "Writing scripts that work interactively but fail under cron, because cron uses a minimal environment (different PATH, no login shell).",
  ],

  bestPractices: [
    "Always quote shell variables (`\"$VAR\"`) to avoid word-splitting and globbing surprises.",
    "Use `mkdir -p` and other idempotent flags so provisioning scripts can be safely re-run.",
    "Set up log rotation for any service that logs to a file, before it becomes an incident.",
    "Use absolute paths and explicit environment setup in any script that will run under cron or systemd.",
    "Prefer `ss`/`ip` over the deprecated `netstat`/`ifconfig` on modern distros.",
  ],

  relatedConcepts: [
    { label: "Networking Fundamentals", href: "/networking" },
    { label: "Docker & Containers", href: "/docker" },
    { label: "Bash Scripting", href: "/bash" },
    { label: "SRE Golden Signals", href: "/sre" },
  ],

  interviewQuestions: [
    {
      id: "q-beginner",
      level: "beginner",
      question: "What is the difference between the kernel and the shell?",
      answer:
        "The kernel is the privileged core of the OS that manages hardware and exposes system calls; the shell is an ordinary user-space program that reads commands and turns them into system calls (via fork/exec) — the shell has no special hardware access of its own.",
    },
    {
      id: "q-intermediate",
      level: "intermediate",
      question: "Why can `df -h` show plenty of free space while a process still gets 'No space left on device'?",
      answer:
        "Because disk space and inodes are tracked separately — a filesystem can exhaust its inode count (too many small files) while still having free bytes. Check `df -i` alongside `df -h`.",
    },
    {
      id: "q-advanced",
      level: "advanced",
      question: "Explain exactly what happens, at the OS level, from typing a command to seeing its output.",
      answer:
        "The shell parses and expands the command line, forks a child process (copy-on-write), the child execve()s the target binary (found via $PATH), the new program makes system calls to do its work and writes to its inherited file descriptors (stdout/stderr), then exits; the parent shell wait()s for the exit status and prints the next prompt.",
    },
    {
      id: "q-scenario",
      level: "scenario",
      question: "A teammate ran `rm` on a huge log file but disk usage didn't change. What's happening and what do you do?",
      answer:
        "A process still has the file open, so the kernel hasn't freed its data blocks even though the directory entry is gone. Find the holder with `lsof | grep deleted`, and either signal it to reopen its log file (many apps support SIGHUP for this) or restart it to release the handle.",
    },
    {
      id: "q-senior",
      level: "senior",
      question: "How would you design log handling for a fleet of services so this kind of disk-full incident can't happen again?",
      answer:
        "Ship logs off-host quickly (to a log aggregator) instead of relying on local retention, cap local log size/age with logrotate as a backstop, separate volatile data (/var/log, container layers) onto its own mount so it can't take down the root filesystem, and alert on disk usage at 70-80% rather than waiting for 100%.",
    },
  ],

  quickRecall: `Linux request path for any command:

Shell parses input
      ↓
fork() — new child process
      ↓
execve() — load the target binary
      ↓
System calls to kernel (open/read/write)
      ↓
Output via file descriptors (stdout/stderr)
      ↓
wait() — parent shell resumes

Disk-full triage order: df -h → df -i → du -sh (biggest offender) → lsof (held-open deleted files) → fix + prevent (logrotate, alerting).`,

  selfCheck: [
    {
      id: "sc-1",
      question: "Why doesn't deleting a huge log file with `rm` always free disk space immediately?",
      options: [
        { text: "`rm` only marks the file for deletion at the next reboot", correct: false, explanation: "Incorrect — `rm` removes the directory entry (link) immediately; it's unrelated to reboot timing." },
        { text: "A process still holding the file open keeps its data blocks allocated until that process closes or is killed", correct: true, explanation: "Correct — the kernel frees blocks only when both link count and open-file-descriptor count reach zero." },
        { text: "Disk space is only freed by running `sync`", correct: false, explanation: "Incorrect — `sync` flushes buffered writes to disk, it doesn't control block deallocation for deleted-but-open files." },
      ],
    },
    {
      id: "sc-2",
      question: "Why might a deploy script work when run manually but fail when run via cron?",
      options: [
        { text: "Cron runs scripts with root privileges only", correct: false, explanation: "Incorrect — cron runs as whichever user's crontab it is, not always root." },
        { text: "Cron provides a minimal environment (different PATH, no login shell setup) that a script's assumptions may not hold in", correct: true, explanation: "Correct — this is the most common cause; use absolute paths and avoid relying on interactive shell configuration." },
        { text: "Cron jobs cannot execute shell scripts at all", correct: false, explanation: "Incorrect — cron commonly runs shell scripts; it just does so in a stripped-down environment." },
      ],
    },
  ],

  flashcards: [
    { id: "fc-1", front: "What does `fork()` + `execve()` together accomplish?", back: "fork() creates a child copy of the calling process; execve() replaces that child's memory image with a new program — together this is how the shell launches every command you type." },
    { id: "fc-2", front: "What's the difference between `df` and `du`?", back: "`df` reports free/used space per mounted filesystem; `du` reports how much space specific files/directories are actually consuming — use df to detect a problem, du to locate its cause." },
    { id: "fc-3", front: "Why does SSH refuse an overly-permissive private key file?", back: "A key readable by other users on the system could be stolen; SSH enforces that private keys must be readable only by their owner (mode 600)." },
    { id: "fc-4", front: "What is a zombie process?", back: "A process that has exited but still has an entry in the process table because its parent hasn't called wait() to read its exit status yet." },
  ],
};
