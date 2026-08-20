import type { Chapter } from "../schema";
import { pythonCommands } from "./commands";

export const pythonFundamentals: Chapter = {
  id: "python-devops-fundamentals",
  slug: "fundamentals",
  categoryId: "python",
  title: "Python for DevOps Fundamentals",
  description:
    "The practical subset of Python a DevOps/SRE engineer actually uses day to day: reading config, calling APIs, running shell commands, handling files, and logging properly — enough to write real automation scripts, not general-purpose Python.",
  summary:
    "Python is the default language for DevOps automation once a task outgrows a simple shell one-liner: it gives you real data structures (lists, dicts), structured error handling, a standard library and package ecosystem covering almost every cloud/API/file format you'll touch, and code that stays readable as a 20-line script grows into a 200-line tool. This chapter covers exactly the building blocks that show up in real automation scripts — argument parsing, config loading, calling HTTP APIs, running shell commands via subprocess, filesystem work with pathlib, and logging instead of print — and how they compose into a script an orchestrator (cron, CI, an Azure Function) can trust based on its exit code.",

  whyItExists: `Bash is great at chaining commands and piping text between them, but it starts to strain the moment a script needs to do more than that:

- **No real data structures.** Bash has arrays and associative arrays, but they're clumsy compared to a Python list or dict — parsing a JSON API response or a YAML config file into something you can actually loop over and query in Bash means shelling out to \`jq\`/\`yq\` and re-parsing their text output at every step.
- **Weak error handling.** Bash's error handling is largely "did the last command's exit code happen to be non-zero" (and even that requires remembering \`set -euo pipefail\`). Python has structured \`try\`/\`except\` with specific exception types, so a script can distinguish "the API returned a 404" from "the network timed out" from "the config file doesn't exist" and react differently to each.
- **A vastly larger ecosystem.** Nearly every cloud provider, API, and infrastructure tool ships an official or well-maintained Python SDK (\`boto3\` for AWS, the Azure SDK for Python, the Kubernetes Python client), plus mature libraries for HTTP (\`requests\`), YAML/JSON, templating, and testing. Bash has no equivalent — you'd be hand-parsing CLI tool output with \`grep\`/\`awk\`/\`sed\` for everything.
- **Readability at scale.** A 15-line Bash script is fine. A 300-line Bash script full of nested \`if\` blocks, quoting edge cases, and \`awk\` one-liners is a maintenance liability. Python's syntax, functions, and modules keep a script that grows over time (as automation scripts always do) understandable to the next engineer — or to you, six months later.

None of this makes Bash wrong — for "run these three commands and check exit codes," Bash is still simpler and has zero dependencies to install. Python earns its place the moment a script needs to parse structured data, call an API, handle errors distinctly, or is going to be maintained and extended by a team over time. That's why almost every non-trivial DevOps automation task — a deployment script, a health-check job, a cleanup tool, a CI helper — ends up written in Python rather than Bash.`,

  simpleExplanation: `**Simple:** Bash is like giving someone a list of terse shorthand instructions in the margins of a recipe — fine for a quick reheat, frustrating for a five-course meal. Python is like writing the recipe out properly, with real steps, ingredient lists you can actually check off, and a clear note on what to do if something goes wrong (the oven's out, an ingredient's missing) instead of just hoping nothing does.

**Engineer:** Bash orchestrates other programs by piping their text output between them and inspecting exit codes — it has no first-class notion of a dictionary, a typed exception, or a request/response object. Python gives you real data structures (lists, dicts, dataclasses), a proper exception hierarchy you can catch selectively, and libraries that hand you already-parsed objects (a \`requests.Response\`, a dict from \`yaml.safe_load\`) instead of raw text you'd otherwise have to parse yourself with \`grep\`/\`awk\`. The tradeoff is a runtime and a dependency set to manage (a virtual environment, a \`requirements.txt\`) in exchange for structure and error handling that scale past a few dozen lines.`,

  underTheHood: `Two mechanics matter more than any syntax detail once you're writing scripts that call out to other programs and need to fail predictably.

**What \`subprocess.run()\` actually does.** When you call \`subprocess.run(["kubectl", "get", "pods", "-n", "prod"], capture_output=True, text=True)\`, Python doesn't do anything exotic — it does exactly what the Linux fundamentals chapter describes for any process creation: the Python process \`fork()\`s a child, and that child immediately \`exec()\`s the \`kubectl\` binary, replacing its own memory image with \`kubectl\`'s code. The parent (your script) sets up pipes connecting the child's stdout/stderr file descriptors back to itself *before* the fork, so once the child starts writing output, the parent can read it into memory — that's what ends up in \`result.stdout\`/\`result.stderr\`. The parent then blocks on \`waitpid()\` until the child exits, and the child's exit code becomes \`result.returncode\`. \`capture_output=True\` is just "wire up pipes for stdout/stderr instead of letting them inherit the parent's terminal"; \`text=True\` decodes those captured bytes as text instead of leaving them as raw \`bytes\`; \`check=True\` tells \`subprocess.run\` to raise \`CalledProcessError\` itself if \`returncode != 0\`, instead of making you check it manually.

**Why exit codes, not just log output, are what an orchestrator reacts to.** Whatever calls your script — cron, a CI pipeline step, an Azure Function trigger, a shell wrapper — almost never reads your log output to decide what happened. It reads the process's **exit code**. Cron will silently swallow a failure if the script exits 0 even though it logged errors; a CI step only turns red because the process running it returned non-zero; an orchestration tool's retry/alerting logic is wired to the exit status, not to string-matching your logs. This is why every well-written automation script follows the same shape: do the work inside a \`try\`, log clearly what happened (success or failure, with enough detail for a human debugging it later), and then explicitly \`sys.exit(0)\` on success or \`sys.exit(1)\` (or a more specific non-zero code) on failure — never let a caught exception just get logged and silently fall through to a default successful exit.`,

  architecture: {
    type: "flow",
    direction: "vertical",
    caption: "The anatomy of a typical DevOps automation script",
    nodes: [
      {
        id: "parse-args",
        label: "Parse Arguments (argparse)",
        description:
          "The script reads its command-line flags (e.g. --config, --environment, --dry-run) via argparse, which validates required arguments and prints a --help message for free, instead of the script guessing at sys.argv positions.",
      },
      {
        id: "load-config",
        label: "Load Config (env vars / YAML)",
        description:
          "The script loads its settings — endpoint lists, thresholds, credentials — from a YAML file (yaml.safe_load) and/or environment variables (os.environ), rather than hardcoding values that differ between dev, staging, and production.",
      },
      {
        id: "do-work",
        label: "Do the Work (API calls / subprocess / file I/O)",
        description:
          "The script's actual logic runs: calling REST APIs with requests, shelling out to CLI tools like kubectl or az with subprocess.run, and reading/writing files via pathlib — the part that produces the real side effects.",
      },
      {
        id: "handle-errors",
        label: "Handle Errors (try/except with clear exit codes)",
        description:
          "Every risky operation (a network call, a subprocess invocation, a file read) is wrapped in try/except that catches specific exceptions, decides whether the failure is fatal, and tracks it toward the script's final exit status.",
      },
      {
        id: "log-results",
        label: "Log Results",
        description:
          "The script reports what happened using the logging module — timestamped, leveled (INFO/WARNING/ERROR) output — so both a human reading the CI log and a log aggregation tool can see exactly what succeeded or failed.",
      },
      {
        id: "exit-status",
        label: "Exit with Correct Status Code",
        description:
          "The script calls sys.exit(0) only if everything genuinely succeeded, and sys.exit(1) (or a more specific non-zero code) if anything failed — this is the single signal cron, CI, and orchestration tools actually key off to decide success or failure.",
      },
    ],
  },

  howItWorks: `Five building blocks cover the overwhelming majority of real DevOps automation scripts.

**Reading a YAML config file.** Instead of hardcoding endpoints, thresholds, or namespaces in the script itself, load them from a small YAML file so the same script works across environments:

    import yaml

    with open("config.yaml") as f:
        config = yaml.safe_load(f)

    endpoints = config["endpoints"]
    timeout_seconds = config.get("timeout_seconds", 5)

Always use \`yaml.safe_load\`, never plain \`yaml.load\` — \`safe_load\` refuses to construct arbitrary Python objects from the YAML, which matters the moment the file's contents aren't fully trusted (e.g. it's user-editable, or pulled from a repo other teams can also edit).

**Calling a REST API with \`requests\`.** Every HTTP call should set an explicit timeout and have its status code checked — \`requests\` does not raise an exception on its own just because a server returned a 404 or 500:

    import requests

    response = requests.get(url, timeout=5)
    if response.status_code != 200:
        logging.error("Endpoint %s returned %s", url, response.status_code)
        healthy = False
    else:
        data = response.json()

**Running a shell command with \`subprocess\`.** Prefer \`subprocess.run\` with a list of arguments (never a single shell string) so there's no shell-quoting/injection risk, and always set \`check=True\` plus a \`timeout\` so a failing or hung command surfaces as a catchable exception instead of a silent wrong result or an indefinite hang:

    import subprocess

    try:
        result = subprocess.run(
            ["kubectl", "get", "pods", "-n", namespace, "-o", "json"],
            capture_output=True, text=True, check=True, timeout=30,
        )
    except subprocess.CalledProcessError as e:
        logging.error("kubectl failed (exit %s): %s", e.returncode, e.stderr)
        raise
    except subprocess.TimeoutExpired:
        logging.error("kubectl get pods timed out after 30s")
        raise

**Using \`pathlib.Path\` instead of raw string paths.** \`pathlib\` composes paths with the \`/\` operator and gives you methods instead of string manipulation, and it's portable across Linux/macOS/Windows:

    from pathlib import Path

    output_dir = Path("/var/log/myapp")
    output_dir.mkdir(parents=True, exist_ok=True)
    report_path = output_dir / "healthcheck-report.json"
    report_path.write_text(json.dumps(results, indent=2))

**Configuring \`logging\` instead of \`print()\`.** Set this up once, near the top of the script, and use \`logging.info\`/\`.warning\`/\`.error\` everywhere after — never \`print\` in a script meant to run unattended:

    import logging

    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(message)s",
    )
    logging.info("Starting health check run against %d endpoints", len(endpoints))

With those five pieces — config loading, API calls, subprocess calls, filesystem handling, and logging — plus \`argparse\` for the entry point, you can write the overwhelming majority of real DevOps automation scripts.`,

  realWorldExample: `**Scenario:** An automated health-check script that reads a list of service endpoints from a YAML config file, curls each one with \`requests\`, logs any failures, and exits non-zero if anything is unhealthy — designed to be wired into a monitoring cron job or a CI pipeline "smoke test" step.

config.yaml:

    endpoints:
      - name: checkout-api
        url: https://checkout.internal/health
      - name: payments-api
        url: https://payments.internal/health
      - name: catalog-api
        url: https://catalog.internal/health
    timeout_seconds: 5

healthcheck.py:

    import argparse
    import logging
    import sys

    import requests
    import yaml

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")


    def load_config(path):
        with open(path) as f:
            return yaml.safe_load(f)


    def check_endpoint(name, url, timeout):
        try:
            response = requests.get(url, timeout=timeout)
        except requests.RequestException as e:
            logging.error("%s (%s) unreachable: %s", name, url, e)
            return False

        if response.status_code != 200:
            logging.error("%s (%s) returned status %s", name, url, response.status_code)
            return False

        logging.info("%s (%s) healthy", name, url)
        return True


    def main():
        parser = argparse.ArgumentParser(description="Run health checks against configured endpoints")
        parser.add_argument("--config", required=True, help="Path to YAML config file")
        args = parser.parse_args()

        config = load_config(args.config)
        timeout = config.get("timeout_seconds", 5)

        results = [
            check_endpoint(ep["name"], ep["url"], timeout)
            for ep in config["endpoints"]
        ]

        failures = results.count(False)
        if failures:
            logging.error("%d of %d endpoints unhealthy", failures, len(results))
            sys.exit(1)

        logging.info("All %d endpoints healthy", len(results))
        sys.exit(0)


    if __name__ == "__main__":
        main()

This script is a template for a large class of real automation: it separates concerns (config loading, the actual check, reporting/exit) so it can be extended (add Slack alerting, add retries) without restructuring it, and — critically — the \`sys.exit(1)\` on any failure is what lets a cron job's alerting or a CI pipeline's pass/fail gate actually detect the problem, rather than relying on someone reading the logs after the fact.`,

  commands: pythonCommands,

  lab: {
    objective:
      "Write a Python script that reads a YAML list of Kubernetes namespaces, runs `kubectl get pods -n <namespace>` for each via subprocess, parses the JSON output, and reports any pods that are not in the Running phase — exiting non-zero if any are found.",
    architecture:
      "namespaces.yaml (list of namespace names) → Python script (argparse entry point) → subprocess.run(['kubectl', 'get', 'pods', '-n', ns, '-o', 'json']) per namespace → json.loads(result.stdout) → filter pods where status.phase != 'Running' → logging output + exit code.",
    prerequisites: [
      "Python 3.9+ installed, with `pyyaml` installed (`pip install pyyaml`)",
      "`kubectl` installed and configured against a cluster you have read access to (a local kind/minikube cluster is enough)",
      "At least one namespace with a mix of Running and non-Running pods to make the report meaningful (or a namespace you can deliberately break, e.g. by scaling a deployment to an image that doesn't exist)",
    ],
    steps: [
      "Create `namespaces.yaml` with a top-level `namespaces:` list of 2-3 namespace names that exist in your cluster (e.g. `default`, `kube-system`).",
      "Write a `check_pods.py` script that uses `argparse` to accept `--config namespaces.yaml`.",
      "In the script, use `yaml.safe_load` to read the namespace list from the config file.",
      "For each namespace, call `subprocess.run(['kubectl', 'get', 'pods', '-n', ns, '-o', 'json'], capture_output=True, text=True, check=True, timeout=30)` inside a try/except that catches `subprocess.CalledProcessError` and `subprocess.TimeoutExpired` and logs a clear error if either occurs.",
      "Parse `result.stdout` with `json.loads` and iterate the `items` list; for each pod, check `pod['status']['phase']` and collect any pod whose phase isn't `Running`.",
      "Use `logging.basicConfig` at the top of the script (not `print`) to report, per namespace, which pods (if any) aren't Running, and log a final summary line.",
      "Exit the script with `sys.exit(1)` if any non-Running pods were found across any namespace, and `sys.exit(0)` otherwise. Run it and confirm `echo $?` (or `$LASTEXITCODE` on PowerShell) matches what you expect.",
    ],
    expectedOutput:
      "Running the script against a healthy cluster logs an INFO line per namespace confirming all pods are Running and exits 0. Scaling a deployment to a bad image (or otherwise breaking a pod) should make the script log an ERROR line naming the specific pod and namespace, and exit 1.",
    challenge:
      "Extend the script to also treat a namespace that `kubectl` can't reach at all (e.g. a typo'd namespace name, or the API server unreachable) as a distinct failure category — logged and counted separately from 'pod not Running' — so the final summary distinguishes 'infrastructure/tooling failure' from 'application health failure'.",
    solution:
      "The key structural decision is catching `subprocess.CalledProcessError`/`TimeoutExpired` separately from the pod-phase check: a `kubectl` invocation that itself fails (bad namespace, unreachable cluster, `kubectl` not authenticated) is a different failure mode than `kubectl` succeeding but reporting an unhealthy pod. Tracking both as separate counters (e.g. `tooling_failures` and `unhealthy_pods`) and logging them distinctly gives whoever reads the output (or the exit code alone) a much faster path to the actual root cause, rather than a single generic 'something failed' signal.",
    interviewTakeaway:
      "This lab is a compact demonstration of the core pattern interviewers probe for: wrapping an external CLI tool's output in structured error handling, parsing its output into real data structures instead of grepping text, and converting the result into a single, orchestrator-readable exit code — the same shape as almost every real Python DevOps automation script.",
  },

  troubleshootingScenarios: [
    {
      id: "works-locally-fails-in-cron-ci",
      title: "Script works fine when run manually but fails when run via cron or a CI pipeline",
      symptoms: [
        "Running `python3 script.py` interactively in a terminal works perfectly",
        "The exact same script fails with `ModuleNotFoundError`, `FileNotFoundError`, or a missing-credential error when triggered by cron or a CI job",
        "The failure is intermittent-looking across environments but 100% reproducible in the non-interactive context",
      ],
      possibleCauses: [
        "The script uses a relative file path (e.g. `open('config.yaml')`) that resolves relative to the *current working directory the process was launched from*, which differs between an interactive shell and cron/CI's working directory",
        "cron and many CI runners provide a minimal environment — a stripped-down `PATH` and none of the environment variables set in your interactive shell's profile — so `os.environ['API_KEY']` or a bare `subprocess.run(['kubectl', ...])` (relying on `kubectl` being found on PATH) fails",
        "The script was written and tested against a different Python version (or virtual environment) than what cron/CI actually invokes, so a language feature or installed package version silently differs",
        "The script assumes it's running as the same OS user as the interactive session, but cron often runs jobs as a different user with different permissions or a different home directory",
      ],
      commands: [
        "python3 -c \"import sys; print(sys.version)\"",
        "python3 -c \"import os; print(os.getcwd())\"",
        "printenv (in the cron/CI context, to compare against your interactive shell's env)",
        "which python3 / which kubectl (in both contexts, to compare PATH resolution)",
      ],
      rootCause: "Almost always an environment assumption baked into the script — a relative path, an env var, or a PATH-dependent binary lookup — that happened to hold true in an interactive shell but doesn't hold in cron/CI's minimal, differently-scoped environment.",
      fix: "Use absolute paths (or resolve paths relative to the script's own location via `Path(__file__).resolve().parent`) instead of relative ones, explicitly load required environment variables (failing fast with a clear error if one is missing) rather than assuming they exist, and pin/verify the exact Python version and virtual environment the automation system actually invokes.",
      prevention: "Test automation scripts the same way they'll actually run in production — via the real cron entry or the real CI job definition, not just interactively — before trusting them; log the resolved working directory, Python version, and any critical environment variables at script startup so a future failure is diagnosable from the logs alone.",
    },
    {
      id: "subprocess-hangs-forever",
      title: "A subprocess call hangs forever with no timeout",
      symptoms: [
        "The script (or the CI job running it) never finishes — it just sits, consuming a runner/agent slot indefinitely",
        "No error is ever logged, because the process hasn't failed — it's simply still waiting",
        "Killing and rerunning sometimes 'fixes' it, only for it to hang again unpredictably later",
      ],
      possibleCauses: [
        "`subprocess.run(...)` was called without a `timeout=` argument, so Python will wait indefinitely for the child process to exit no matter how long that takes",
        "The child command is itself waiting on something that never resolves — a network call to an unreachable host, a lock held by another process, or (worst case) it's silently prompting for interactive input that will never come in a non-interactive context",
        "The child process was started with `capture_output=True` but produces enough output to fill the OS pipe buffer, and something downstream isn't draining it fast enough, causing the child to block on writing",
      ],
      commands: [
        "ps aux | grep <child-process-name> (to confirm the child is actually running, not zombied)",
        "In the script: subprocess.run(args, capture_output=True, text=True, check=True, timeout=30)",
      ],
      rootCause: "No timeout was ever specified — `subprocess.run` has no default timeout, so a hanging child process (for any underlying reason) hangs the parent Python process just as indefinitely.",
      fix: "Add an explicit `timeout=` to every `subprocess.run` call, and catch `subprocess.TimeoutExpired` explicitly so a timeout is logged clearly and treated as a distinct failure mode (not confused with the command failing normally with a non-zero exit code).",
      prevention: "Treat `timeout=` on `subprocess.run` (and on `requests` calls) as mandatory, not optional, for anything running unattended — the same discipline applies to any call that depends on another process or system that could, for any reason, never respond.",
    },
    {
      id: "silent-continue-after-failed-api-call",
      title: "Script silently continues after an API call fails, because the status code was never checked",
      symptoms: [
        "The script completes and exits 0 (or just doesn't crash), but downstream steps behave as if a step that actually failed had succeeded",
        "Data that should have come from an API call is missing, empty, or an error page's HTML, and only surfaces as a confusing failure much later in the script (or in a downstream system) rather than where the real problem occurred",
        "No exception was ever raised — the script's `try`/`except` (if any) never triggered",
      ],
      possibleCauses: [
        "The code calls `requests.get(url)` and immediately proceeds to use `response.json()` or `response.text` without ever checking `response.status_code`, so a 404/500 response is treated exactly the same as a 200",
        "`requests` does not raise an exception on its own for HTTP error status codes — only `response.raise_for_status()` does, and it wasn't called",
        "An error response body was still valid JSON (e.g. `{\"error\": \"not found\"}`) and the response happened to still parse successfully, masking that the request failed",
      ],
      commands: [
        "In the script: response.raise_for_status()  # raises requests.HTTPError on 4xx/5xx",
        "logging.error(\"Request to %s failed with status %s: %s\", url, response.status_code, response.text)",
      ],
      rootCause: "The script conflated 'the HTTP request completed without a network-level exception' with 'the request succeeded' — those are different things, and only checking/raising on the status code distinguishes them.",
      fix: "After every `requests` call, either check `response.status_code` explicitly against the expected value(s) or call `response.raise_for_status()` and catch `requests.HTTPError` — never assume success just because no exception was thrown by the call itself.",
      prevention: "Adopt a project-wide convention (or a small wrapper function) that every API call in automation code checks its response status before using the response body, and add a lint rule or code review checklist item for it since this class of bug is easy to introduce and easy to miss in review.",
    },
  ],

  commonMistakes: [
    "Using `os.system('some command')` instead of `subprocess.run()` — `os.system` gives you no structured way to capture stdout/stderr, no proper exit-code handling, and passes the whole string through a shell, making it vulnerable to injection if any part of the command is built from external input.",
    "Swallowing exceptions with a bare `except:` (or `except Exception: pass`) that silently hides real failures — the script keeps running as if nothing went wrong, and whatever depended on that step having actually succeeded fails confusingly somewhere else, much later.",
    "Using `print()` instead of `logging` in scripts that run unattended (cron, CI, scheduled jobs) — `print` output has no timestamp or severity level and is easy to lose in a CI log or a redirected-to-`/dev/null` cron job, so real failures go unnoticed.",
    "Hardcoding secrets, URLs, or environment-specific values directly in the script instead of reading them from environment variables or a config file — the script then has to be manually edited (and risks committing a secret to source control) every time it needs to run against a different environment.",
    "Not setting a `timeout` on `subprocess.run()` or `requests` calls — a single hung dependency (an unreachable API, a stuck child process) then hangs the entire script forever, with no automatic recovery.",
    "Not checking a subprocess's return code or a `requests` response's status code before treating the operation as successful — both `subprocess` and `requests` will happily let a script proceed on a failure unless you explicitly check (`check=True` / `.returncode`) or (`.status_code` / `.raise_for_status()`).",
  ],

  bestPractices: [
    "Structure every automation script the same way: parse arguments, load config, do the work inside clear error boundaries, log results, and exit with an explicit status code that reflects what actually happened.",
    "Always set an explicit `timeout` on both `subprocess.run()` and `requests` calls, and handle the timeout exception (`subprocess.TimeoutExpired`, `requests.Timeout`) as its own distinct, loggable failure mode.",
    "Use `logging` (configured once at script startup) instead of `print()` for anything that will run unattended, so output is timestamped, leveled, and usable by log aggregation tooling.",
    "Read configuration and secrets from environment variables or a config file (validated at startup, failing fast and clearly if something required is missing) — never hardcode environment-specific values in the script body.",
    "Catch specific exception types (`requests.RequestException`, `subprocess.CalledProcessError`, `FileNotFoundError`) rather than a bare `except:`, so genuinely unexpected errors aren't silently masked alongside expected ones.",
    "Pin dependency versions in `requirements.txt` and run scripts inside a virtual environment, so the exact tested versions are what actually executes in CI and production.",
  ],

  relatedConcepts: [
    { label: "Bash Scripting", href: "/bash" },
    { label: "Linux Fundamentals", href: "/linux/fundamentals" },
    { label: "Azure Fundamentals", href: "/azure/fundamentals" },
  ],

  interviewQuestions: [
    {
      id: "q-beginner",
      level: "beginner",
      question: "Why would you reach for Python instead of a Bash script for a DevOps automation task?",
      answer:
        "Python gives you real data structures (lists, dicts) for working with structured data like JSON/YAML instead of parsing text output by hand, structured exception handling so you can distinguish and react to different failure types, and a huge ecosystem of libraries and SDKs for APIs, cloud providers, and file formats. Bash remains simpler and dependency-free for short, purely command-chaining tasks — Python earns its place once a script needs to parse structured data, call an API, or is going to grow and be maintained over time.",
    },
    {
      id: "q-intermediate",
      level: "intermediate",
      question: "What's the difference between `subprocess.run(cmd, shell=True)` and `subprocess.run([cmd, arg1, arg2])`, and why does it matter?",
      answer:
        "Passing a list of arguments runs the command directly via exec with no shell involved, so arguments are passed exactly as given with no shell interpretation, globbing, or injection risk even if one of them comes from external/untrusted input. `shell=True` with a single string runs the command through an actual shell (like `/bin/sh -c '...'`), which does enable shell features (pipes, wildcards) but also means any unsanitized input concatenated into that string can be interpreted as additional shell syntax — a real command-injection risk. The list form should be the default; `shell=True` should be reserved for cases where you deliberately need shell features and fully control the input.",
    },
    {
      id: "q-advanced",
      level: "advanced",
      question: "Walk through what actually happens at the OS level when a Python script calls `subprocess.run(['kubectl', 'get', 'pods'], capture_output=True)`.",
      answer:
        "Before starting the child, Python sets up pipes so it can capture the child's stdout/stderr. It then forks the current Python process, creating a child that's initially an identical copy; that child immediately execs the `kubectl` binary, replacing its own memory image with `kubectl`'s code while keeping the file descriptors (including the pipe ends) set up before the fork. The parent Python process reads from its end of those pipes as the child writes output, and blocks via `waitpid()` until the child process exits. The child's exit status becomes `result.returncode`, and whatever it wrote to stdout/stderr (decoded as text if `text=True`) becomes `result.stdout`/`result.stderr` — this is the exact fork/exec mechanism any Linux process creation uses, just wrapped in a convenient Python API.",
    },
    {
      id: "q-scenario",
      level: "scenario",
      question: "A health-check script exits 0 every time it runs via cron, but a service it was supposed to catch has clearly been down for hours. What would you check first?",
      answer:
        "First check whether the script actually detects the failure at all when run manually against the same conditions — if it does, the bug is environmental (a relative config path, a missing environment variable, or a different `kubectl`/network context under cron) and you'd compare the cron job's actual environment against an interactive shell's. If it doesn't detect the failure even manually, the bug is in the script's logic itself — most commonly, an API call's response status code was never checked (or a subprocess's return code was ignored), so the failure never propagated into anything that would change the script's exit code from its default success path.",
    },
    {
      id: "q-senior",
      level: "senior",
      question: "How would you design a shared library of Python automation scripts across a team so each individual script doesn't have to reinvent error handling, logging, and exit-code conventions?",
      answer:
        "Establish a small shared internal package with a standard `setup_logging()` helper (consistent format/level, configurable via an env var), a common config-loading function that validates required keys and fails fast with a clear message if one is missing, and a thin wrapper around `subprocess.run`/`requests` calls that enforces a default timeout and standard exception handling/logging so individual scripts don't each get that decision wrong independently. Define and document an exit-code convention (0 = success, 1 = general failure, distinct codes for specific failure categories like 'config error' vs 'dependency unreachable') so every script in the fleet is predictable to whatever orchestrator (cron, CI, a scheduler) calls it, and enforce the convention via code review or a lightweight lint check rather than trusting every new script to independently rediscover the same patterns.",
    },
  ],

  quickRecall: `Automation script structure:

Parse Arguments (argparse)
      |
Load Config (env vars / yaml.safe_load)
      |
Do the Work (requests.get / subprocess.run / pathlib)
      |
Handle Errors (try/except -> specific exceptions)
      |
Log Results (logging, not print)
      |
Exit with correct status code (0 = success, non-zero = failure)
      -> this is what cron/CI/orchestrators actually key off

Cheat sheet:
- yaml.safe_load(f)                         -> parse YAML config safely
- requests.get(url, timeout=5)              -> ALWAYS set timeout; check .status_code
- subprocess.run(args, capture_output=True, text=True, check=True, timeout=30)
    -> args as a LIST (no shell=True unless you need it)
    -> check=True raises CalledProcessError on non-zero exit
    -> catch subprocess.TimeoutExpired separately
- pathlib.Path(...) / "x"                   -> portable path building, .mkdir(parents=True, exist_ok=True)
- logging.basicConfig(level=..., format=...) -> once at startup; then logging.info/warning/error
- sys.exit(0) success / sys.exit(1) failure  -> the ONLY signal most orchestrators read

subprocess.run under the hood: fork() the child -> exec() the target binary ->
parent reads stdout/stderr via pipes set up before the fork -> waitpid() for exit code.`,

  selfCheck: [
    {
      id: "sc-1",
      question: "A script calls `requests.get(url)` and then immediately uses `response.json()` without checking anything else. What's the risk?",
      options: [
        {
          text: "None — `requests.get` automatically raises an exception if the server returns an error status code",
          correct: false,
          explanation: "Incorrect — `requests` does not raise on HTTP error status codes by default; only calling `response.raise_for_status()` (or manually checking `.status_code`) does that.",
        },
        {
          text: "If the server returns a 404/500 (or any non-2xx) response, the script will treat it as success unless it explicitly checks `.status_code` or calls `.raise_for_status()`",
          correct: true,
          explanation: "Correct — a completed HTTP request and a successful one are different things; `requests` only raises on network-level failures unless you explicitly check or raise on the status code.",
        },
        {
          text: "The script will crash immediately because `.json()` can't be called without checking the status code first",
          correct: false,
          explanation: "Incorrect — `.json()` will happily attempt to parse whatever body was returned, error page or not, as long as it's valid JSON; it doesn't inspect the status code on its own.",
        },
      ],
    },
    {
      id: "sc-2",
      question: "Why should `subprocess.run(...)` calls in an unattended automation script always include a `timeout=` argument?",
      options: [
        {
          text: "Because without it, Python raises a `SyntaxError` before the script even runs",
          correct: false,
          explanation: "Incorrect — `timeout` is an optional keyword argument; omitting it is syntactically valid and the script will run, it just won't have a timeout enforced.",
        },
        {
          text: "Because `subprocess.run` has no default timeout, so a hung child process (waiting on a network call, a lock, or unexpected input) will block the parent script indefinitely",
          correct: true,
          explanation: "Correct — without an explicit `timeout`, `subprocess.run` waits as long as the child process takes, however long that is, with no built-in safeguard.",
        },
        {
          text: "Because `timeout` is required to capture the subprocess's stdout and stderr output",
          correct: false,
          explanation: "Incorrect — capturing output is controlled by `capture_output`/`stdout`/`stderr` arguments, entirely independent of whether a `timeout` is set.",
        },
      ],
    },
  ],

  flashcards: [
    { id: "fc-1", front: "What does `subprocess.run(args, capture_output=True, text=True, check=True, timeout=30)` actually do under the hood?", back: "It forks a child process and execs the given command (replacing the child's memory image, same as any Linux process creation), captures the child's stdout/stderr via pipes set up before the fork, waits for it to exit, raises `CalledProcessError` if the exit code is non-zero (because of `check=True`), and raises `TimeoutExpired` if it doesn't finish within 30 seconds." },
    { id: "fc-2", front: "Why is `yaml.safe_load()` preferred over plain `yaml.load()`?", back: "`yaml.load()` can be tricked into constructing arbitrary Python objects from untrusted YAML input, which is a real security risk if the file isn't fully trusted. `yaml.safe_load()` restricts parsing to plain Python data types (dicts, lists, strings, numbers) and refuses anything that would execute code." },
    { id: "fc-3", front: "Why do cron, CI pipelines, and orchestration tools key off a script's exit code rather than its log output?", back: "Log output is unstructured text that nothing downstream is guaranteed to parse; the exit code is the one universal, machine-readable signal every process-launching system checks to decide success or failure — 0 conventionally means success, any non-zero value means failure, which is why a script's final action should always be an explicit `sys.exit()` matching what actually happened." },
    { id: "fc-4", front: "What's the most common reason a Python automation script works when run manually but fails under cron or CI?", back: "An environment assumption baked into the script — most often a relative file path that resolves differently depending on the process's working directory, or a required environment variable/PATH entry that exists in an interactive shell but not in cron/CI's minimal environment." },
  ],
};
