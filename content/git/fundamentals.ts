import type { Chapter } from "../schema";
import { gitCommands } from "./commands";

export const gitFundamentals: Chapter = {
  id: "git-fundamentals",
  slug: "fundamentals",
  categoryId: "git",
  title: "Git Fundamentals",
  description:
    "Git's object model, the three-tree architecture, branching/merging/rebasing internals, and the commands you'll actually use to ship and recover code in production.",
  summary:
    "Git is a content-addressed object database with a working directory, staging area, and repository layered on top of it. A commit is not a diff — it's a full snapshot (via a tree of blobs) plus a pointer to its parent commit(s), all identified by SHA hashes. Branches are just movable pointers to a commit, which is why branching is instant and merging/rebasing are really just different ways of manipulating that commit graph.",

  whyItExists: `Before distributed version control, teams mostly used **centralized VCS** tools (CVS, Subversion/SVN, Perforce) where a single central server held the one true history, and every commit required a live network round-trip to that server.

This created real production pain:
- **Single point of failure** — if the central server went down, nobody could commit, branch, or view history, only work on their already-checked-out copy.
- **No offline work** — commits, diffs against history, and branching all required talking to the server; you couldn't commit on a plane or during a network outage.
- **Slow, expensive branching** — in SVN, a branch was a full server-side copy of the directory tree; teams avoided branching because it was slow and merging back was painful, so long-lived feature branches were rare and merge conflicts were often massive.
- **No cryptographic integrity guarantee** — history could be silently altered without every collaborator's copy detecting it.

Linus Torvalds built Git in 2005 (for Linux kernel development, after the community lost free access to the proprietary BitKeeper tool) specifically to solve these problems: every clone is a **full copy of the entire history** (fully distributed, no single point of failure), every object is addressed by a SHA-1 hash of its content (so corruption or tampering is detectable), and branches are cheap pointers rather than full copies (so branching and merging could become the *normal* way of working, not a rare, feared operation).`,

  simpleExplanation: `**Simple:** Git is like a series of numbered save-points in a video game. Each save-point (commit) captures the entire state of your project at that moment, and remembers which save-point came right before it. You can jump back to any save-point, compare two of them, or start a new branch of save-points from an old one without disturbing the others — and because your laptop has the *entire* save history, you don't need to be connected to anything to do any of this.

**Engineer:** Git is a content-addressed, immutable directed acyclic graph (DAG) of objects. Every piece of content (file contents, directory structure, commit metadata) is hashed with SHA-1/SHA-256 and stored once in an object database; a commit is an object that points to a tree (a snapshot of the directory structure) and to its parent commit(s). Branches and tags are just 41-byte text files holding a commit hash — "moving a branch" is just overwriting that file. Because objects are immutable and content-addressed, identical content is automatically deduplicated, and any corruption changes the hash, making tampering or bit-rot detectable.`,

  underTheHood: `Git's object database has exactly four object types, and understanding them explains almost every Git behavior that otherwise looks like magic:

1. **Blob** — the raw contents of a single file (no filename, no permissions — just bytes). Two files with identical content, anywhere in the repo or its history, are stored as the *same* blob.
2. **Tree** — represents one directory: a list of entries, each pointing to a blob (a file) or another tree (a subdirectory), with filenames and modes attached.
3. **Commit** — points to exactly one tree (the full snapshot of the entire project at that moment), one or more parent commits (zero for the very first commit, two+ for a merge commit), plus author, committer, timestamp, and message.
4. **Tag** (annotated) — points to a commit (usually) with an attached message, tagger, and date, as its own signed/dated object.

**What \`git commit\` actually does:**
1. It looks at the staging area (the index — a binary file listing exactly what's staged), and writes a new tree object representing that state (reusing any unchanged blobs/subtrees from the previous commit's tree — this is why commits are cheap even in huge repos).
2. It creates a new commit object containing: a pointer to that tree, a pointer to the current commit (which becomes this commit's parent), author/committer info, timestamp, and your message.
3. It computes the SHA hash of that commit object's content and writes it to the object database.
4. It moves the current branch ref (e.g. \`refs/heads/main\`) to point at this new commit's hash. HEAD (which points at the branch, not directly at a commit, in normal use) now resolves to the new commit.

**What \`git merge\` does to the commit graph:**
If your branch's tip is a direct ancestor of the branch you're merging in, Git just **fast-forwards** — it moves your branch pointer forward to match, creating no new commit at all. Otherwise, Git performs a real three-way merge: it finds the nearest common ancestor commit of both branches, diffs each branch against that ancestor, combines the changes, and creates a brand-new **merge commit** with *two* parents (the tip of each branch). Both branches' original commits are preserved unchanged — merge is purely additive.

**What \`git rebase\` does to the commit graph:**
Rebase does *not* create a merge commit. Instead, for each commit unique to your branch (since it diverged from the base), Git computes that commit's diff, then **re-applies it on top of the new base**, one at a time, creating a brand-new commit object for each — same diff content, same message, but a **new parent, new timestamp, and therefore a new SHA hash**. The original commits still exist in the object database (reachable via reflog) until garbage collected, but your branch pointer now points at the new chain. This is exactly why rebase is dangerous on shared branches: anyone who already has the old commits checked out now has a diverged, incompatible history from the rewritten ones — same-looking content, different hashes.`,

  architecture: {
    type: "flow",
    direction: "vertical",
    caption: "Git's three-tree architecture — from an edited file to a shared remote",
    nodes: [
      { id: "workdir", label: "Working Directory", description: "The actual files on disk you edit — Git compares these against the index to show 'modified' vs 'unmodified'." },
      { id: "add", label: "git add", description: "Copies a snapshot of the changed file(s) into the staging area (the index) — does not touch the repository yet." },
      { id: "staging", label: "Staging Area (Index)", description: "A binary file listing exactly what the *next* commit will contain — lets you build a commit from only some of your changes." },
      { id: "commit", label: "git commit", description: "Writes a new tree object from the index and a new commit object pointing at that tree and the previous commit, then moves the branch pointer." },
      { id: "localrepo", label: "Local Repository (.git)", description: "The full object database and history on your machine — every past commit, tree, and blob, fully usable offline." },
      { id: "push", label: "git push", description: "Uploads commits reachable from your branch that the remote doesn't yet have, then updates the remote's branch ref to match." },
      { id: "remoterepo", label: "Remote Repository (origin)", description: "The shared copy (GitHub/Azure Repos/GitLab) that other collaborators fetch/pull from and that CI/CD pipelines trigger against." },
    ],
  },

  howItWorks: `Git organizes daily work around a few core mechanics you'll use constantly:

**The three trees** — the working directory (your editable files), the staging area/index (what will go into the next commit), and the repository (the immutable history of everything committed so far). \`git add\` moves changes from tree 1 to tree 2; \`git commit\` moves them from tree 2 to tree 3. \`git status\` and \`git diff\` exist specifically to show you the differences between these three states.

**Branches as pointers** — a branch is not a copy of the code, it's a single file containing a commit hash. \`HEAD\` normally points at a branch (not directly at a commit), so committing on a branch just moves that branch's pointer forward. This is why creating a branch is instantaneous regardless of repo size, and why you can have dozens of branches without duplicating any storage.

**Merge vs. rebase** — both integrate one branch's changes into another, but they do it differently: merge preserves both histories exactly as they happened and adds a new commit tying them together (safe, but the history graph gets non-linear with many branches); rebase rewrites your branch's commits to sit on top of the new base, producing a clean linear history but changing every rewritten commit's hash (safe only for branches nobody else has already based work on).

**Reset vs. revert** — both "undo" something, but reset moves your branch pointer (potentially discarding commits and/or working-directory changes, and it rewrites what your branch points at) while revert adds a brand-new commit that inverts a previous one, leaving all original history untouched. Reset is for local/unshared cleanup; revert is the safe choice once anything has been pushed and shared.

**The reflog is your safety net** — every time HEAD or a branch pointer moves (checkout, commit, reset, rebase, merge), Git records it in the reflog, which is why "lost" commits from a bad reset or rebase are almost always recoverable with \`git reflog\` + \`git reset --hard <sha>\`, as long as garbage collection hasn't run.`,

  realWorldExample: `**Scenario:** Your team's shared \`release/2.6\` branch history suddenly looks wrong — several teammates' commits from yesterday have vanished from \`git log\`, and everyone's next \`git push\` is being rejected with "non-fast-forward" errors. Slack confirms it: a teammate ran an interactive rebase locally to "clean up" their commits and then force-pushed to the shared branch, silently rewriting history that four other people had already pulled and built work on top of.

Investigation and recovery flow:
1. \`git fetch origin\` and \`git log origin/release/2.6 --oneline -20\` confirms the remote's history was indeed rewritten — commit hashes that used to exist are gone from the branch tip's ancestry.
2. Nobody has force-pushed *again* yet, and each affected teammate still has the old commits reachable locally (Git never deletes objects just because a remote branch moved) — confirmed via \`git reflog show release/2.6\` on one teammate's machine, which lists the pre-rebase tip hash.
3. Decision: rather than everyone individually reconciling their diverged local branches, the team recovers the pre-rewrite state and re-establishes it as the source of truth. On the machine with the reflog entry: \`git checkout -b release/2.6-recovered <old-tip-sha>\`.
4. The team confirms the recovered branch contains everyone's original commits (\`git log --oneline\`), then force-pushes *that* recovered history back: \`git push --force-with-lease origin release/2.6-recovered:release/2.6\`. Using \`--force-with-lease\` (not plain \`--force\`) ensures this push fails safely if anyone else had *also* pushed something new in the meantime, rather than blindly clobbering it again.
5. Every other teammate then has to reconcile their now-diverged local \`release/2.6\` against the restored remote — typically via \`git fetch origin\` followed by \`git reset --hard origin/release/2.6\` on their local branch, after confirming (or stashing) any uncommitted work first.
6. Prevention follow-up: the team enables branch protection on \`release/2.6\` (and \`main\`) requiring pull requests and disallowing force-pushes entirely, so this class of incident becomes structurally impossible rather than relying on everyone remembering the rule.

This incident touches the object model (why commits aren't actually gone), the reflog (the real safety net for "lost" history), the exact mechanics of force-pushing and \`--force-with-lease\`, and the organizational fix (branch protection) — which is why understanding Git's internals, not just its commands, is what turns a "we lost a day of work" panic into a 10-minute recovery.`,

  commands: gitCommands,

  lab: {
    objective:
      "Simulate a merge conflict between two branches modifying the same lines, resolve it correctly, and separately practice recovering a commit that appears 'lost' after a hard reset — using only the reflog, without any prior backup.",
    architecture:
      "Single local repository → two diverging branches (main, feature/x) editing the same file → intentional merge conflict → resolution → separate reflog recovery drill.",
    prerequisites: [
      "Git installed locally (any recent version)",
      "A disposable directory to initialize a throwaway repo in — do not practice on a real project repo",
    ],
    steps: [
      "Run `git init lab-repo && cd lab-repo`, create a file `config.yaml` with a line `replicas: 2`, then `git add config.yaml && git commit -m \"initial config\"`.",
      "Create and switch to a branch: `git checkout -b feature/scale-up`. Change the line to `replicas: 4`, commit it.",
      "Switch back to main: `git checkout main`. Change the same line to `replicas: 3`, commit it — now both branches have diverged on the same line.",
      "Run `git merge feature/scale-up` and observe the conflict: Git marks the file with `<<<<<<<`, `=======`, `>>>>>>>` conflict markers and pauses the merge.",
      "Run `git status` to see the file listed as 'both modified', open `config.yaml`, manually choose the correct value (or combine intent), remove the conflict markers, then `git add config.yaml && git commit` to complete the merge commit.",
      "Now the recovery drill: make a new commit on main (e.g. add a line), then run `git reset --hard HEAD~1` to simulate 'accidentally' discarding it.",
      "Recover it: run `git reflog`, identify the commit hash from before the reset, and run `git reset --hard <that-sha>` to restore your branch pointer to it.",
    ],
    expectedOutput:
      "After step 5, `config.yaml` contains a single resolved value with no conflict markers, and `git log --oneline --graph` shows a merge commit with two parents. After the final step, `git log` shows the 'lost' commit is back at the tip of main, and `git reflog` shows the full sequence of moves (commit → reset → reset).",
    challenge:
      "Repeat the same two-branch scenario but resolve it with `git rebase` instead of `git merge` (rebase `feature/scale-up` onto `main`), and explain in one sentence why the resulting `git log --oneline` looks linear with no merge commit, versus the merge version which shows a fork-and-join graph.",
    solution:
      "Rebase replays feature/scale-up's commit on top of main's current tip, hitting the same content conflict (resolved with `git add` + `git rebase --continue` instead of `git commit`), but produces a new commit with a new SHA sitting directly after main's tip — no merge commit, no graph divergence, because rebase rewrites the commit rather than joining two histories.",
    interviewTakeaway:
      "The reflog records every movement of HEAD and branch pointers (commit, checkout, reset, rebase) for a retention window (default 90 days for reachable, 30 for unreachable) even after the underlying commits become unreachable from any branch — which is why almost nothing in Git is ever truly and immediately lost, only unreachable, until garbage collection actually runs.",
  },

  troubleshootingScenarios: [
    {
      id: "committed-wrong-branch",
      title: "Committed work to the wrong branch (e.g. straight onto `main`)",
      symptoms: [
        "A commit meant for a feature branch shows up in `git log` on `main`",
        "You realize this before pushing, or right after pushing to a shared branch",
      ],
      possibleCauses: [
        "Forgot to `git checkout -b feature/x` before starting work and committed directly on `main`",
        "Switched branches mid-work without stashing first, carrying uncommitted changes onto the wrong branch and then committing them there",
      ],
      commands: ["git log --oneline -3", "git branch new-feature-branch", "git reset --hard HEAD~1", "git push --force-with-lease"],
      rootCause: "The commit exists on the wrong branch pointer; the actual commit object itself is fine and portable to any branch.",
      fix: "If not yet pushed: create a new branch pointing at the current commit (`git branch feature/x`), then move `main` back with `git reset --hard HEAD~1` (or `HEAD~N` for multiple commits) — the new branch still points at the commit, main no longer does. If already pushed to a shared `main`, prefer `git revert` on main (safe, non-destructive) and then `git cherry-pick` the same commit onto the correct feature branch instead of rewriting shared history.",
      prevention: "Get in the habit of `git status` (checking the current branch name) before the first commit of any new task, and enable branch protection on `main` so direct commits are rejected entirely.",
    },
    {
      id: "detached-head",
      title: "\"You are in 'detached HEAD' state\" after checking out a commit or tag",
      symptoms: [
        "Git prints a warning about detached HEAD after `git checkout <sha>` or `git checkout <tag>`",
        "New commits made afterward don't appear on any branch in `git log --all --graph`, and seem to vanish after switching branches",
      ],
      possibleCauses: [
        "Checked out a specific commit hash or tag (not a branch name) to inspect old code, then kept working and committing there",
        "A CI job or script checked out a specific SHA for a reproducible build, which is normal and expected in that context",
      ],
      commands: ["git status", "git branch --contains HEAD", "git branch temp-branch", "git checkout temp-branch"],
      rootCause: "HEAD is pointing directly at a commit instead of at a branch ref, so there's no branch pointer being advanced as you commit — those new commits are only reachable via HEAD itself, and become unreachable (though not immediately deleted) the moment you check out something else.",
      fix: "Before switching away, run `git branch temp-branch` (or `git checkout -b temp-branch`) while still in detached HEAD to attach a real branch pointer to the current commit, preserving any new commits made there. If you already switched away, `git reflog` still shows the detached commits by their SHA for recovery.",
      prevention: "When intentionally inspecting old history, treat it as read-only; if you need to make changes, create a branch (`git checkout -b branch-name <tag-or-sha>`) immediately rather than committing in detached HEAD.",
    },
    {
      id: "unresolvable-conflict",
      title: "A merge conflict that looks unresolvable (huge, overlapping changes)",
      symptoms: [
        "`git merge` or `git rebase` reports conflicts in many files at once",
        "Conflict markers appear nested or the same file has multiple separate conflict blocks",
        "The team is tempted to just pick one side entirely and hope for the best",
      ],
      possibleCauses: [
        "A long-lived feature branch diverged from main for weeks without ever being rebased/merged incrementally, so an enormous amount of drift accumulated",
        "Both branches independently refactored overlapping code (e.g. renamed the same functions or reformatted the same file)",
      ],
      commands: ["git status", "git diff", "git log --merge", "git checkout --ours <file>", "git checkout --theirs <file>", "git merge --abort"],
      rootCause: "The conflict itself is rarely 'unresolvable' — it's usually just large in volume because the branches drifted too long before integrating, making the diff hard to reason about all at once.",
      fix: "Abort (`git merge --abort`) and reduce scope first: merge/rebase `main` into the feature branch in smaller, more frequent increments going forward isn't possible retroactively, but you can resolve file-by-file, using `git checkout --ours`/`--theirs` for files where one side is clearly authoritative, and reserving manual line-by-line resolution only for files both branches meaningfully changed. A three-way visual diff tool (or `git diff --merge`) showing base/ours/theirs side by side makes large conflicts far more tractable than reading raw markers.",
      prevention: "Rebase or merge long-lived feature branches against main frequently (at least daily) so conflicts stay small and are resolved incrementally instead of accumulating into one overwhelming merge at the end.",
    },
  ],

  commonMistakes: [
    "Force-pushing (`git push --force`) to a shared branch like `main` or `release/*` after a local rebase, silently overwriting commits teammates already pushed — use `--force-with-lease` at minimum, and ideally never force-push protected branches at all.",
    "Committing secrets (API keys, passwords, `.env` files) directly into the repo — even deleting them in a later commit doesn't remove them from history, since the blob is still reachable from earlier commits; the secret must be purged from history (or rotated) entirely.",
    "Writing giant, unreviewable commits or pull requests that bundle an unrelated refactor together with a bug fix, making `git blame`/`git log -p` nearly useless for understanding *why* a specific line changed later.",
    "Writing vague commit messages (\"fix\", \"updates\", \"wip\") instead of explaining *why* a change was made — future debugging via `git log`/`git blame` depends entirely on message quality.",
    "Rebasing a branch that other people have already pulled and built work on top of, rewriting shared history and forcing everyone else to reconcile diverged commit hashes.",
    "Running `git add .` reflexively without `git status`/`git diff --staged` first, accidentally staging and committing generated files, debug output, or secrets.",
  ],

  bestPractices: [
    "Prefer small, atomic commits — each one a single logical change that could be reverted independently without breaking unrelated functionality.",
    "Adopt a commit message convention (e.g. Conventional Commits: `feat:`, `fix:`, `chore:`) so history is both human-readable and machine-parseable for changelog/version automation.",
    "Enable branch protection on `main`/`release/*`: require pull request review, passing CI checks, and disallow direct force-pushes.",
    "Choose a branching strategy deliberately and consistently: trunk-based development (short-lived branches, frequent merges to `main`, feature flags for incomplete work) scales better for continuous deployment and large teams; GitFlow (long-lived `develop`/`release`/`hotfix` branches) can suit teams shipping versioned, non-continuous releases, but at the cost of more complex merges and slower integration feedback.",
    "Rebase (or merge) your feature branch against the latest `main` frequently while it's in progress, rather than letting it drift for weeks and facing one enormous conflict at the end.",
    "Never rewrite history (`rebase`, `reset --hard` + force-push, `commit --amend`) on a branch that has already been pushed and pulled by anyone else — only rewrite history that's still entirely local, or use `revert` instead.",
  ],

  relatedConcepts: [
    { label: "CI/CD Pipelines", href: "/cicd" },
    { label: "GitOps", href: "/gitops" },
    { label: "Azure DevOps", href: "/azure-devops" },
  ],

  interviewQuestions: [
    {
      id: "q-beginner",
      level: "beginner",
      question: "What is the difference between the working directory, the staging area, and the repository in Git?",
      answer:
        "The working directory is the actual files on disk that you edit; the staging area (index) is where you stage exactly the changes you want in your next commit via `git add`; the repository is the immutable history of everything already committed. `git status`/`git diff` compare these three states to show what's changed and what's staged.",
    },
    {
      id: "q-intermediate",
      level: "intermediate",
      question: "What's the difference between `git merge` and `git rebase`, and when would you choose each?",
      answer:
        "Merge creates a new commit with two parents, combining both branches' histories without altering any existing commit — safe on shared branches, but the history graph becomes non-linear. Rebase replays your branch's commits on top of a new base, creating brand-new commits (new SHAs) for each — producing a clean linear history, but it must never be used on a branch others have already pulled and built work on, since it rewrites history they depend on.",
    },
    {
      id: "q-advanced",
      level: "advanced",
      question: "Explain exactly what happens at the object level when you run `git commit`.",
      answer:
        "Git reads the staging area (index) and writes a new tree object representing the full snapshot of the project (reusing unchanged blobs/subtrees from the previous commit's tree). It then creates a new commit object pointing at that tree and at the current commit (which becomes its parent), along with author/committer/timestamp/message, computes its SHA hash, and moves the current branch ref to point at the new commit. HEAD, which points at the branch, now resolves to the new commit.",
    },
    {
      id: "q-scenario",
      level: "scenario",
      question: "You discover a secret (API key) was committed two commits ago and has since been pushed to a shared remote. What do you do?",
      answer:
        "Immediately rotate/revoke the leaked credential first — assume it's compromised regardless of what you do to history, since it may already be cached or scraped. Then purge it from history (e.g. with `git filter-repo` or BFG Repo-Cleaner) rather than just deleting it in a new commit, since the blob remains reachable from the earlier commit otherwise. Force-push the rewritten history with team coordination (everyone must re-clone or hard-reset to the new history), and add a pre-commit secret-scanning hook to prevent recurrence.",
    },
    {
      id: "q-senior",
      level: "senior",
      question: "How would you design a branching and release strategy for a team of 30 engineers shipping to production multiple times a day?",
      answer:
        "Favor trunk-based development: short-lived feature branches (hours to a couple of days, not weeks), merged into `main` frequently behind feature flags so incomplete work never blocks a release. Require pull requests with mandatory CI checks and at least one review before merge, protect `main` against direct pushes and force-pushes, and use squash-merges to keep `main`'s history clean and revertible one logical change at a time. Tag every commit that's actually deployed to production with an immutable release tag, so any incident can be traced to an exact, reproducible commit.",
    },
  ],

  quickRecall: `Three-tree flow:

Working Directory --git add--> Staging Area (Index) --git commit--> Local Repo --git push--> Remote Repo
                                                                        ^  |
                                                              git fetch|  |git pull = fetch + merge/rebase
                                                                        |  v
                                                                     Remote Repo

Merge vs rebase:
  merge   = new 2-parent commit, both histories preserved, safe on shared branches
  rebase  = replays commits onto new base, new SHAs, NEVER on shared/pulled branches

Undo cheat-sheet:
  Not staged yet         -> git checkout -- file / git restore file
  Staged, not committed  -> git reset HEAD file
  Committed, not pushed  -> git reset --soft/--hard HEAD~1
  Committed AND pushed   -> git revert <sha>   (never reset --hard + force-push shared history)
  "Lost" a commit        -> git reflog  -->  git reset --hard <sha-from-reflog>`,

  selfCheck: [
    {
      id: "sc-1",
      question: "Why does `git rebase` change a commit's SHA hash even though the diff/content stays the same?",
      options: [
        { text: "Because rebase always edits the commit message", correct: false, explanation: "Incorrect — rebase doesn't require message changes; the SHA changes regardless." },
        { text: "Because the commit's parent changes, and a commit's hash is computed from its full content including its parent pointer", correct: true, explanation: "Correct — a commit object includes a pointer to its parent; replaying it onto a new base gives it a new parent, timestamp, and therefore a new hash, even with an identical diff." },
        { text: "Because Git randomly reassigns hashes during any history rewrite for security", correct: false, explanation: "Incorrect — Git hashes are deterministic content hashes (SHA-1/SHA-256), never random." },
      ],
    },
    {
      id: "sc-2",
      question: "A teammate says a commit is 'lost' after a `git reset --hard` to an earlier commit. What's the safest first step?",
      options: [
        { text: "Tell them it's unrecoverable and to redo the work", correct: false, explanation: "Incorrect — reset only moves the branch pointer; the original commit object is very likely still in the object database and recoverable." },
        { text: "Run `git reflog` to find the commit's SHA from before the reset, then `git reset --hard <sha>` (or create a branch there)", correct: true, explanation: "Correct — the reflog records every position HEAD/branches have pointed to, making this kind of 'loss' almost always recoverable until garbage collection runs." },
        { text: "Re-clone the repository from the remote to get the commit back", correct: false, explanation: "Incorrect — this only helps if the commit was already pushed; if it was purely local, re-cloning won't bring it back, but the reflog will." },
      ],
    },
  ],

  flashcards: [
    { id: "fc-1", front: "What are the four object types in Git's object database?", back: "Blob (file contents), tree (directory listing), commit (snapshot + parent pointer + metadata), and tag (annotated pointer to a commit with a message)." },
    { id: "fc-2", front: "Why is creating a Git branch nearly instantaneous, regardless of repository size?", back: "A branch is just a small file containing a single commit hash (a pointer) — creating one only writes that pointer, it never copies any file content." },
    { id: "fc-3", front: "What's the key difference between `git reset` and `git revert` for undoing a change?", back: "Reset moves the branch pointer (potentially discarding commits/changes and rewriting what the branch points at) — safe only locally. Revert adds a new commit that inverts a previous one, leaving all history intact — safe on shared/pushed branches." },
    { id: "fc-4", front: "Why can't you just delete a committed secret with a new commit and consider it removed?", back: "The blob containing the secret is still reachable from the earlier commit in history — anyone can check out that older commit or search history to find it; it must be purged from history entirely (e.g. filter-repo/BFG) and the credential rotated." },
  ],
};
