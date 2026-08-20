import type { Chapter } from "../schema";
import { bashCommands } from "./commands";

export const bashFundamentals: Chapter = {
  id: "bash-scripting-fundamentals",
  slug: "fundamentals",
  categoryId: "bash",
  title: "Bash Scripting Fundamentals",
  description:
    "The scripting constructs that turn a list of Linux commands into a reliable, unattended program: variables and quoting, conditionals, loops, functions, argument parsing, error handling, and debugging.",
  summary:
    "Bash scripting is a thin programming layer — variables, conditionals, loops, functions, argument parsing, and error handling — built on top of the same shell you already use interactively. This chapter assumes you know individual Linux commands (grep, awk, sed, find — see the Linux chapter) and focuses purely on bash's own constructs for gluing those commands into something safe to run unattended: quoting rules, `set -euo pipefail`, exit codes, `trap`, and `getopts`.",

  whyItExists: `Bash scripts exist because so much of Linux and DevOps work is "run this sequence of commands, and react to what happens" — provisioning a server, deploying a release, rotating a backup, gluing the output of one tool into the input of the next. You could type each step by hand, but interactive typing has a human in the loop who notices when something looks wrong and stops before the next command runs. A script has no such human: it runs unattended, at 3am, in CI, in cron, on a hundred servers at once — so all the judgment you would normally apply by eye has to be encoded explicitly, in advance.

That is the whole reason bash's scripting constructs exist beyond just "a list of commands": quoting a variable as \`"$var"\` stops word-splitting from turning one argument into many, \`set -e\` stops execution the moment a command fails instead of barreling on with stale state, \`$?\` and explicit exit-code checks replace the human who would have noticed an error message scroll by, and \`trap\` guarantees cleanup code runs even when the script dies unexpectedly. None of this happens automatically — bash's defaults are lenient because it was designed first as an interactive shell, and a script that does not deliberately fight those defaults will eventually run a destructive command on data it should not have, in production, with nobody watching.`,

  simpleExplanation: `**Simple:** A bash script is a to-do list for your terminal — a sequence of commands written down once so a computer can run them instead of you typing them by hand every time. The scripting features (loops, conditionals, functions) just let that to-do list react to what it finds along the way, instead of blindly running the exact same steps regardless of what happened.

**Engineer:** Bash scripting adds a thin programming layer — variables, control flow (\`if\`/\`for\`/\`while\`), functions, positional-argument parsing, and error-handling primitives (\`set -euo pipefail\`, \`trap\`, \`$?\`) — on top of the same command interpreter you already use interactively. The gap between a fragile script and a production-grade one is almost entirely in how rigorously that layer is used: correct quoting, exit-code checking, and explicit failure handling turn "a list of commands that usually works" into something safe to run unattended, on a schedule, against production.`,

  underTheHood: `Bash's default behavior is far more forgiving than most programming languages, and each of the three flags in \`set -euo pipefail\` turns off one specific piece of that leniency.

**\`set -e\` (errexit)** — without it, bash's default is to keep executing the next line even after a command exits non-zero. Only the exit status of the *last* command the script runs determines the script's own final exit code; every failure in the middle is simply noted, if you happen to be watching the output, and then ignored.

**\`set -u\` (nounset)** — without it, referencing an undefined variable silently expands to an empty string instead of erroring. A typo like \`$BUILD_DR\` instead of \`$BUILD_DIR\` does not fail loudly — it quietly becomes an empty string, and whatever command uses it next (a path, a hostname, an \`rm\` target) now operates on something you never intended.

**\`set -o pipefail\`** — without it, a pipeline's exit status (\`$?\`) is only the exit status of the *last* command in the pipe. \`cmd1 | cmd2\` "succeeds" as far as \`$?\` is concerned even if \`cmd1\` failed catastrophically, as long as \`cmd2\` (often something harmless like \`tee\` or \`grep\`) itself exited 0.

Here is one buggy deploy script with all three problems, and what changes once it is fixed.

Before (buggy):
1. \`#!/bin/bash\` — no \`set\` line at all.
2. \`BUILD_DR=/opt/builds/current\` — note the typo; it should be \`BUILD_DIR\`.
3. \`docker build -t myapp:latest . | tee build.log\` — if the build fails partway through, \`docker build\`'s non-zero exit is masked by \`tee\`'s own success, and without \`-e\` the script does not stop anyway.
4. \`cp "$BUILD_DIR/config.yaml" /etc/myapp/config.yaml\` — since \`BUILD_DIR\` was never actually assigned (the typo above set \`BUILD_DR\` instead), this silently expands to \`cp "/config.yaml" /etc/myapp/config.yaml\`, operating on the wrong path entirely, without \`-u\` ever complaining that \`BUILD_DIR\` was unbound.
5. \`docker push myapp:latest\` and a rollout restart then run anyway, deploying a broken or stale image built from a failed build.

After (fixed):
1. \`#!/bin/bash\` followed immediately by \`set -euo pipefail\`.
2. \`BUILD_DIR=/opt/builds/current\` (typo fixed) — but even if it had not been, \`-u\` would abort the script the first time \`$BUILD_DIR\` was referenced, with an "unbound variable" error, instead of silently continuing with an empty string.
3. \`docker build -t myapp:latest . | tee build.log\` — with \`pipefail\` set, a failing \`docker build\` now makes the whole pipeline's exit status non-zero, and \`-e\` stops the script immediately instead of moving on to \`cp\`, \`push\`, and deploy.
4. Every later step now only runs if every prior one actually succeeded — which is the entire point of a deploy script.

The pattern to internalize: bash's silence is not the same thing as success. \`-e\`, \`-u\`, and \`pipefail\` each convert one specific kind of silent failure into a loud, immediate one — exactly the trade you want in a script nobody is watching in real time.`,

  architecture: {
    type: "flow",
    direction: "vertical",
    caption: "How a well-structured production bash script executes, start to finish",
    nodes: [
      {
        id: "shebang-set",
        label: "Shebang + set -euo pipefail",
        description: "#!/bin/bash declares the interpreter; set -euo pipefail immediately after it turns on fail-fast, unset-variable, and pipeline-failure detection before anything else runs.",
      },
      {
        id: "parse-args",
        label: "Parse arguments (getopts)",
        description: "getopts reads flags like -e prod -n into named variables, with a usage message and non-zero exit on anything unrecognized.",
      },
      {
        id: "validate",
        label: "Validate inputs and preconditions",
        description: "Check required variables are non-empty, files/directories exist, and dependent tools/services are reachable — fail with a clear message before doing anything destructive.",
      },
      {
        id: "do-work",
        label: "Do the work",
        description: "Call the real commands (build, copy, deploy), checking each one's exit status explicitly or relying on set -e to stop on the first failure.",
      },
      {
        id: "trap-cleanup",
        label: "trap cleanup on exit",
        description: "A trap registered near the top of the script (trap cleanup EXIT) runs automatically whether the script finished, failed, or was interrupted — releasing locks, removing temp files.",
      },
      {
        id: "exit-status",
        label: "Exit with correct status code",
        description: "The script's final exit code reflects whether the work actually succeeded (0) or failed (non-zero), so callers — cron, CI, another script — can react correctly.",
      },
    ],
  },

  howItWorks: `**Conditionals** — \`if\`/\`elif\`/\`else\` combined with either the POSIX \`test\`/\`[ ]\` command or bash's own extended \`[[ ]]\`:

    if [[ -f "$config_file" && -r "$config_file" ]]; then
      echo "config is readable"
    elif [[ ! -f "$config_file" ]]; then
      echo "config is missing" >&2
      exit 1
    fi

Prefer \`[[ ]]\` over \`[ ]\` in bash scripts (as opposed to strictly POSIX \`sh\` scripts) — \`[[ ]]\` does not word-split or glob-expand its operands, supports \`&&\`/\`||\`/regex matching (\`=~\`) directly inside the brackets, and will not blow up with a "unary operator expected" error just because a variable is unset or contains spaces, the way \`[ ]\` can.

**Loops** — \`for\` iterates over a list, \`while\` runs until a condition is false, \`until\` runs until a condition becomes true:

    for file in /etc/nginx/sites-available/*; do
      echo "checking $file"
    done

    while read -r line; do
      echo "processing: $line"
    done < input.txt

    until curl -sf http://localhost:8080/health; do
      echo "waiting for service..."
      sleep 2
    done

**Functions** — group related logic and give it a name, using \`local\` so variables do not leak into the rest of the script:

    deploy_service() {
      local service_name="$1"
      local version="$2"
      echo "deploying $service_name version $version"
    }
    deploy_service "api" "1.4.0"

**Positional arguments and getopts** — \`$1\`, \`$2\`, ... are the raw positional arguments, \`$#\` is how many were passed, \`$0\` is the script's own name. For real flag parsing (\`-e prod -v\`), use \`getopts\`:

    while getopts "e:v" opt; do
      case "$opt" in
        e) environment="$OPTARG" ;;
        v) verbose=true ;;
        *) echo "usage: $0 -e <env> [-v]" >&2; exit 1 ;;
      esac
    done

**Here-docs** — feed multi-line text to a command's stdin without a separate file, useful for generating config or SQL inline:

    cat <<EOF > /etc/app/config.yaml
    environment: production
    replicas: 3
    EOF

**Quoting — the part that actually causes production incidents:**

- \`$var\` (unquoted) undergoes *word-splitting* (the shell re-splits the value on whitespace into separate arguments) and *globbing* (a value containing \`*\` gets expanded against filenames) before the command ever sees it.
- \`"$var"\` (quoted) prevents both — the shell passes the variable's value through as a single, literal argument, exactly as stored. This is why the near-universal rule is: quote every variable expansion unless you have a specific, deliberate reason not to.
- \`$@\`, \`"$@"\`, and \`"$*"\` differ specifically when a function or script's arguments are iterated and any argument contains spaces: unquoted \`$@\` and \`$*\` both word-split every argument apart; \`"$@"\` expands to each argument as its own separate, still-intact string (\`"$1" "$2" "$3"\`) — the only form that safely round-trips arguments containing spaces; \`"$*"\` instead joins all arguments into a single string, separated by the first character of \`$IFS\` (a space, by default). When forwarding "all the arguments I was given" to another command, \`"$@"\` is almost always the one you want.`,

  realWorldExample: `**Incident:** A platform team's deploy script had run the same way for over a year: build a Docker image, push it to the registry, then trigger a rolling deploy. One afternoon, a developer introduced a syntax error in a Dockerfile \`RUN\` step. The pipeline ran roughly:

    #!/bin/bash
    docker build -t registry.internal/api:$BUILD_NUMBER .
    docker push registry.internal/api:$BUILD_NUMBER
    kubectl set image deployment/api api=registry.internal/api:$BUILD_NUMBER

\`docker build\` failed immediately with a clear error in the CI logs — but the script had no \`set -e\`, so bash moved straight on to the next line anyway. \`docker push\` happily pushed *the previous, already-existing local image* still tagged from a prior successful build (Docker does not error just because you push an image that already exists locally under that tag), and \`kubectl set image\` rolled every pod over to it. The result: production was quietly running a build from hours earlier, silently missing an unrelated hotfix that had gone into that same commit — and because the deploy step itself reported success, nobody was paged. It surfaced an hour later as "wait, why is the bug we already fixed still happening in prod?"

**The fix** was three lines, not a rewrite:

    #!/bin/bash
    set -euo pipefail

    docker build -t registry.internal/api:"$BUILD_NUMBER" .
    docker push registry.internal/api:"$BUILD_NUMBER"
    kubectl set image deployment/api api=registry.internal/api:"$BUILD_NUMBER"

With \`set -e\` in place, the exact same Dockerfile syntax error now stops the script the instant \`docker build\` exits non-zero — \`docker push\` and \`kubectl set image\` never run, the pipeline fails loudly and immediately, and the on-call engineer sees a red CI job instead of a confused bug report an hour later. The lesson generalizes: a script's job is not just to run commands, it is to *stop* the moment one of them fails — and bash will not do that for you unless you ask it to.`,

  commands: bashCommands,

  lab: {
    objective:
      "Write a small, production-style backup script (backup.sh) that parses flags with getopts, validates its inputs, uses `set -euo pipefail` plus a `trap` for guaranteed cleanup, and supports a --dry-run mode that shows what it would do without actually doing it.",
    architecture:
      "backup.sh (bash) -> validates a source directory and destination path -> tars and timestamps the source -> writes the archive to the destination -> trap removes any partial/temp archive on failure or interruption.",
    prerequisites: [
      "A Linux shell (a VM, WSL, or a container is fine) with bash available",
      "A disposable directory you can safely tar up as the 'source' for the backup",
      "Basic familiarity with the Linux chapter's `tar`, `mkdir`, and `date` commands",
    ],
    steps: [
      "Create backup.sh starting with `#!/bin/bash` then `set -euo pipefail` on the next line.",
      "Add a usage() function that prints how to call the script, and a trap so any temp file is removed on EXIT no matter how the script ends: `trap 'rm -f \"$tmp_archive\"' EXIT`.",
      "Use getopts to parse three flags: `-s <source_dir>` (required), `-d <dest_dir>` (required), and `-n` (dry-run, a boolean flag with no argument).",
      "After the getopts loop, validate that both -s and -d were actually provided (checked against an empty string, since `set -u` will otherwise error on an unset variable) and that the source directory exists with `[[ -d \"$source_dir\" ]]`.",
      "Build the archive name with command substitution: `archive_name=\"backup-$(date +%Y%m%d-%H%M%S).tar.gz\"`.",
      "If dry-run mode is set, just echo what would happen (`echo \"[dry-run] would create $dest_dir/$archive_name from $source_dir\"`) and exit 0 without touching anything.",
      "Otherwise, tar the source directory into a temp file first (`tar -czf \"$tmp_archive\" -C \"$source_dir\" .`), then move the finished temp file into place at the destination only after tar succeeds.",
      "Run the script three ways: with -n (dry-run), for real, and with a source directory that does not exist — confirm the third case fails with a clear message and a non-zero exit code, and that `echo $?` after each run shows the exit status you expect.",
    ],
    expectedOutput:
      "Dry-run mode prints what it would do and exits 0 without creating any file. A real run produces a timestamped tar.gz in the destination directory. Passing a nonexistent source directory prints a clear validation error and exits non-zero, and no partial archive is left behind in the destination.",
    challenge:
      "Add a `-v` (verbose) flag that turns on `set -x` for just the archiving step (and `set +x` immediately after), and add a check that fails the script if the destination directory is not writable before any tar work begins, rather than discovering that after building the archive.",
    solution:
      "Verbose mode: wrap only the tar command with `set -x` / `set +x` so the trace output is scoped to the one step you are debugging, not the whole script. Writability check: `[[ -w \"$dest_dir\" ]] || { echo \"destination not writable: $dest_dir\" >&2; exit 1; }` placed in the validation section, before any archive is built — validating preconditions before doing expensive or destructive work is the same principle as checking the source directory exists.",
    interviewTakeaway:
      "This lab is a compact example of the whole chapter: `set -euo pipefail` for fail-fast behavior, `getopts` for a real CLI interface, explicit precondition validation before any destructive work, a `trap` that guarantees cleanup regardless of how the script exits, and a dry-run mode — which is itself a best practice for any script that touches production data, letting you verify intent before committing to an action.",
  },

  troubleshootingScenarios: [
    {
      id: "script-continues-after-failure",
      title: "Script keeps running after a command clearly failed",
      symptoms: [
        "A step's error message is visible in the log, but later steps run anyway",
        "The script's own final exit code is 0 even though something inside it failed",
        "Downstream systems (a deploy, a data pipeline) end up in an inconsistent state",
      ],
      possibleCauses: [
        "The script has no `set -e`, so bash's default is to continue past a non-zero exit status",
        "The failing command is inside an `if`, `&&`/`||` chain, or a loop, where `set -e` alone does not stop execution the way expected (a known bash quirk)",
        "The failing command's exit status was masked by a pipeline (see the pipefail scenario below)",
      ],
      commands: ["bash -x script.sh", "echo $?", "grep -n 'set -e' script.sh"],
      rootCause: "Missing `set -e` (or a command running in a context where errexit does not apply, such as the condition of an if statement).",
      fix: "Add `set -euo pipefail` near the top of the script, and if a specific command is genuinely allowed to fail, handle that explicitly with `command || true` or an explicit `if ! command; then ...; fi` rather than relying on the whole script continuing silently.",
      prevention: "Treat `set -euo pipefail` as close to a default for every new bash script, and add it during any refactor of an older script that lacks it — testing carefully, since previously-ignored failures may now surface.",
    },
    {
      id: "empty-unset-variable-danger",
      title: "A variable is empty or unset, and the script does something dangerous instead of erroring",
      symptoms: [
        "A destructive command (rm, a path operation) runs against an unexpected or root-level path",
        "A typo'd variable name never throws an error, it just silently behaves as if the value were blank",
        "The bug only appears intermittently, tied to whichever code path leaves a specific variable unset",
      ],
      possibleCauses: [
        "The script has no `set -u`, so referencing an unset or misspelled variable silently expands to an empty string",
        "A variable that is supposed to be set by a getopts flag was never actually required or validated after parsing",
        "An environment variable the script depends on (e.g. from cron's minimal environment) is not set the way it is when run interactively",
      ],
      commands: ["bash -x script.sh", "set -u; echo $UNDEFINED_VAR", "grep -n 'rm -rf' script.sh"],
      rootCause: "Missing `set -u` combined with an unquoted or unvalidated variable being used in a destructive command.",
      fix: "Add `set -u` (part of `set -euo pipefail`) so an unset variable immediately aborts the script with an 'unbound variable' error, and explicitly validate any variable that feeds a destructive command before it is used, regardless of `set -u`.",
      prevention: "Never let a required variable's value come only from an environment that might differ between interactive and unattended runs (cron, CI) without validating it first; default genuinely-optional variables explicitly with `${VAR:-default}` instead of leaving them to fail unbound.",
    },
    {
      id: "pipefail-masks-failure",
      title: "A failing command in the middle of a pipe is silently ignored",
      symptoms: [
        "A pipeline like `cmd1 | cmd2` reports success (`$?` is 0) even though `cmd1` clearly failed",
        "Output looks empty or truncated, but the script does not stop or alert",
        "The problem only shows up when someone happens to read the output, not from the script's own exit status",
      ],
      possibleCauses: [
        "The script has no `set -o pipefail`, so a pipeline's exit status defaults to that of only its last command",
        "The last command in the pipe (tee, grep, wc, sort) is something that almost always exits 0 regardless of what came before it",
      ],
      commands: ["cmd1 | cmd2; echo $?", "set -o pipefail; cmd1 | cmd2; echo $?"],
      rootCause: "Missing `set -o pipefail`, so only the last command in a pipeline determines the pipeline's exit status.",
      fix: "Add `set -o pipefail` (again, part of `set -euo pipefail`) so the pipeline's exit status becomes non-zero if any stage fails, and combine it with `set -e` so that failure actually stops the script.",
      prevention: "Treat any pipeline whose intermediate stages can fail meaningfully (a build, a network fetch, a database query) as needing `pipefail`, especially when the final stage in the pipe is a generic tool like `tee` or `grep` that will happily exit 0 on empty or partial input.",
    },
  ],

  commonMistakes: [
    "Not quoting variable expansions (`rm -rf $dir` instead of `rm -rf \"$dir\"`), so word-splitting or globbing can turn one intended argument into several, unexpected ones.",
    "Skipping `set -euo pipefail`, so a failed command is silently ignored, an unset variable silently becomes empty, and a failing pipeline stage is silently masked.",
    "Comparing strings with a single `=` inside `[ ]` without understanding spacing/quoting requirements, or using `==` inside `[ ]` where it is not portable — use `[[ \"$a\" == \"$b\" ]]` in bash scripts instead.",
    "Never checking `$?` or a command's exit status at all, treating 'the script produced some output' as equivalent to 'the step succeeded'.",
    "Writing one enormous, single-file script with no functions, so a small bug in one part of the logic is entangled with everything else and impossible to test or reason about in isolation.",
    "Reaching for the legacy backtick syntax for command substitution instead of `$(...)`, which reads worse and does not nest cleanly when a command inside needs its own substitution.",
  ],

  bestPractices: [
    "Start every non-trivial script with `#!/bin/bash` followed immediately by `set -euo pipefail`.",
    "Quote every variable expansion (`\"$var\"`, `\"${arr[@]}\"`, `\"$@\"`) unless you have a specific, deliberate reason to allow word-splitting or globbing.",
    "Register a `trap ... EXIT` for cleanup (temp files, locks) as early as possible in the script, right after `set -euo pipefail`.",
    "Give scripts a real CLI interface with `getopts` instead of relying on positional argument order, and support a `--dry-run`/`-n` mode for anything destructive.",
    "Break scripts over roughly 50-100 lines into functions with clear, single responsibilities, using `local` for every function-scoped variable.",
    "Validate required inputs and preconditions explicitly and fail fast with a clear message, rather than letting a later command fail confusingly deep into the script.",
  ],

  relatedConcepts: [
    { label: "Linux Fundamentals", href: "/linux/fundamentals" },
    { label: "Python for DevOps", href: "/python" },
    { label: "CI/CD Fundamentals", href: "/cicd/fundamentals" },
  ],

  interviewQuestions: [
    {
      id: "q-beginner",
      level: "beginner",
      question: "What does `set -euo pipefail` do, and why is it common to put it at the top of every production bash script?",
      answer:
        "`-e` (errexit) stops the script the instant any command fails instead of continuing on with stale state; `-u` (nounset) makes referencing an undefined variable an immediate error instead of silently treating it as an empty string; `-o pipefail` makes a pipeline's exit status reflect the first failing stage instead of only the last one. Together they turn several common kinds of silent failure into loud, immediate ones — which is what you want in a script running unattended.",
    },
    {
      id: "q-intermediate",
      level: "intermediate",
      question: "What is the practical difference between `\"$@\"` and `\"$*\"` when a function needs to forward its arguments to another command?",
      answer:
        "\"$@\" expands to each argument as its own separate, still-quoted string, so an argument containing spaces survives intact — this is what you almost always want when forwarding 'all the arguments I was given.' \"$*\" instead joins every argument into a single string separated by the first character of $IFS (a space by default), collapsing what were multiple arguments into one, which is rarely the intended behavior.",
    },
    {
      id: "q-advanced",
      level: "advanced",
      question: "Why might `set -e` fail to stop a script even when a command inside it clearly returns a non-zero exit status?",
      answer:
        "errexit has documented exceptions: a failing command's exit status is not fatal when it is the condition of an if/while/until statement, part of a && or || list (other than the last element), negated with !, or (in many bash versions) the non-last command of a pipeline without pipefail also set. This is exactly why pipefail is paired with -e, and why any command whose failure is meant to be tolerated should be handled explicitly (e.g. `command || true`) rather than assumed to be caught implicitly.",
    },
    {
      id: "q-scenario",
      level: "scenario",
      question: "A teammate's cron-run backup script works perfectly when they run it manually but silently fails to produce a backup when cron runs it overnight. How do you approach this?",
      answer:
        "First suspect environment differences: cron runs with a minimal environment (a different PATH, no login shell setup, possibly different working directory) compared to an interactive shell. Add `set -euo pipefail` if it is missing so a real failure would actually surface instead of being silently swallowed, redirect the script's stdout/stderr to a log file so cron's own failure output is captured, and use absolute paths throughout rather than assuming any tool is on cron's PATH or that the working directory matches expectations.",
    },
    {
      id: "q-senior",
      level: "senior",
      question: "You are reviewing a large legacy deploy script with no `set -e`, no quoting discipline, and one 300-line function. How would you prioritize bringing it up to a production-grade standard without a risky big-bang rewrite?",
      answer:
        "Add `set -euo pipefail` first, but treat it as a change that needs real testing — some existing behavior may have quietly depended on failures being ignored, and that needs to surface deliberately rather than break in production. Next, audit and quote every variable expansion, since unquoted variables are the most common source of subtle, hard-to-reproduce bugs. Then extract the 300-line function into smaller, named functions with `local` variables and single responsibilities, one function at a time, testing after each extraction rather than restructuring everything at once. Add a `trap ... EXIT` for cleanup and a `--dry-run` mode last, once the underlying logic is trustworthy enough to safely observe without running for real.",
    },
  ],

  quickRecall: `Well-structured production bash script:

Shebang (#!/bin/bash) + set -euo pipefail
      |
Parse arguments (getopts) -> named variables
      |
Validate inputs/preconditions -> fail fast with a clear message
      |
Do the work -> call commands, check exit codes ($?)
      |
trap ... EXIT -> cleanup runs no matter how the script ends
      |
Exit with the correct status code (0 success, non-zero failure)

set -euo pipefail cheat sheet:
  -e (errexit)     stop on first failing command, do not keep going
  -u (nounset)     error on any undefined/misspelled variable, no silent empty string
  -o pipefail      a pipeline fails if ANY stage fails, not just the last one

Quoting: unquoted $var word-splits and globs; "$var" does neither.
"$@" forwards each argument intact; "$*" joins them all into one string; plain $@/$* both word-split.

Debugging: bash -x script.sh, or set -x ... set +x around just the suspicious section.`,

  selfCheck: [
    {
      id: "sc-1",
      question: "A script has no `set -e`. A command in the middle fails with a clear error message printed to the terminal. What happens next?",
      options: [
        {
          text: "The script stops immediately because bash always halts on any error message",
          correct: false,
          explanation: "Incorrect — bash does not inspect error output at all; without `set -e`, it only looks at the exit status, and it keeps running the next line regardless.",
        },
        {
          text: "Bash continues executing the following commands, and the script's own final exit status reflects only its last command, not the earlier failure",
          correct: true,
          explanation: "Correct — this is exactly bash's default (lenient) behavior, which is why `set -e` is added deliberately in production scripts.",
        },
        {
          text: "The script pauses and waits for manual confirmation before continuing",
          correct: false,
          explanation: "Incorrect — bash scripts never pause for confirmation on their own; that would require an explicit `read` prompt written into the script.",
        },
      ],
    },
    {
      id: "sc-2",
      question: "Inside a function that iterates over its own arguments to forward each one, still intact, to another command (including any argument that contains spaces), which form should be used?",
      options: [
        {
          text: "$@ (unquoted)",
          correct: false,
          explanation: "Incorrect — unquoted $@ word-splits every argument on whitespace, breaking apart any argument that contains spaces.",
        },
        {
          text: "\"$@\" (quoted)",
          correct: true,
          explanation: "Correct — \"$@\" expands to each argument as its own separate, still-quoted string, the only form that safely preserves arguments containing spaces.",
        },
        {
          text: "\"$*\" (quoted)",
          correct: false,
          explanation: "Incorrect — \"$*\" joins all arguments into a single string separated by the first character of $IFS, collapsing what were separate arguments into one.",
        },
      ],
    },
  ],

  flashcards: [
    { id: "fc-1", front: "What do -e, -u, and -o pipefail each catch in `set -euo pipefail`?", back: "-e stops the script on the first failing command; -u errors on any undefined/misspelled variable instead of silently using an empty string; -o pipefail makes a pipeline fail if any stage fails, not just the last one." },
    { id: "fc-2", front: "Why does \"$@\" behave differently from $@ or \"$*\" when forwarding a function's arguments?", back: "\"$@\" expands to each argument as its own separate, intact string (safe with spaces); unquoted $@ and $* both word-split every argument apart; \"$*\" joins everything into one single string separated by $IFS." },
    { id: "fc-3", front: "What is the difference between `trap cleanup EXIT` and just putting cleanup commands at the end of a script?", back: "trap ... EXIT runs no matter how the script terminates — normal completion, a mid-script failure under set -e, or an interrupting signal — while cleanup code placed only at the end never runs if the script exits early." },
    { id: "fc-4", front: "What happens to a variable declared inside a bash function without `local`?", back: "It becomes global by default, potentially colliding with and silently overwriting a variable of the same name used elsewhere in the script — bash functions do not scope variables automatically." },
  ],
};
