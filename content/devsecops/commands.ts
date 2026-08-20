import type { CommandEntry } from "../schema";

export const devsecopsCommands: CommandEntry[] = [
  {
    id: "trivy-image",
    command: "trivy image",
    syntax: "trivy image [--severity LEVELS] [--exit-code N] [--format table|json|sarif] [--ignore-unfixed] image:tag",
    description:
      "Scans a container image's unpacked layers for known vulnerabilities in OS packages (apt/apk/yum) and language-ecosystem dependencies (npm, pip, Maven, Go modules) baked into the image, matching against vulnerability databases and reporting CVEs by severity.",
    example: "$ trivy image --severity CRITICAL,HIGH --exit-code 1 registry.internal/api:1.4.0",
    devOpsUseCase: "Adding an image-scan gate immediately after `docker build` in the pipeline, before the image is ever pushed to a registry other services might pull from.",
    productionUseCase: "A scheduled job re-scans every image currently deployed to production nightly, catching newly disclosed CVEs (published after the image was built) that a build-time-only scan would never see.",
    commonMistake: "Failing the entire pipeline on any finding regardless of severity or whether a fix is even available, which trains teams to add blanket ignore rules instead of triaging real risk.",
    interviewQuestion: "How does a container image scanner like Trivy actually find vulnerabilities inside an image, and why does the same image need to be re-scanned after it's already been deployed?",
  },
  {
    id: "gitleaks-detect",
    command: "gitleaks detect",
    syntax: "gitleaks detect [--source path] [--log-opts opts] [--report-format json] [--redact] [--exit-code N]",
    description:
      "Scans a git repository's full commit history (not just the current working tree) for patterns matching known credential formats — API keys, private keys, connection strings, cloud provider secrets — flagging the commit and file where each match was introduced.",
    example: "$ gitleaks detect --source . --report-format json --report-path gitleaks-report.json --redact",
    devOpsUseCase: "Running as a pre-commit hook and again as a CI gate, so an accidentally staged credential is caught locally before push, with CI as the backstop if the hook is skipped.",
    productionUseCase: "Security teams run a full-history gitleaks scan on repositories being onboarded to a new org's source control to find long-buried secrets committed years earlier that never rotated.",
    commonMistake: "Scanning only the latest commit/diff in CI and assuming the repo is clean, while a secret committed and later 'removed' in a follow-up commit is still permanently readable in git history.",
    interviewQuestion: "A secret scanner only checks the current commit's diff, not full history. Why is that insufficient, and what does actually remediating a leaked git-history secret require beyond deleting the line?",
  },
  {
    id: "syft-sbom",
    command: "syft",
    syntax: "syft [scan] image:tag|dir:path -o cyclonedx-json|spdx-json|table > sbom.json",
    description:
      "Generates a Software Bill of Materials (SBOM) by inspecting an image or filesystem and cataloging every OS package and application dependency it finds, output in a standard machine-readable format (CycloneDX or SPDX) that can be queried later.",
    example: "$ syft registry.internal/api:1.4.0 -o cyclonedx-json > sbom-api-1.4.0.json",
    devOpsUseCase: "Generating and archiving an SBOM as a build artifact alongside every image, so the exact dependency manifest for that specific build is preserved even after the image is later updated or removed.",
    productionUseCase: "When a critical CVE is announced in a widely used library, teams grep/query archived SBOMs across every service to find which deployed images are affected in minutes instead of manually auditing each repo.",
    commonMistake: "Generating an SBOM once at release time and never updating it, so it silently drifts out of sync with the image after a hotfix or a base-image patch that wasn't accompanied by a regenerated SBOM.",
    interviewQuestion: "Why does having an SBOM matter more the moment a new zero-day CVE is announced than at any other point in a component's lifecycle?",
  },
  {
    id: "npm-audit",
    command: "npm audit",
    syntax: "npm audit [--audit-level LEVEL] [--production] [--json] [fix]",
    description:
      "Checks a project's installed dependency tree against a database of known vulnerabilities in published npm packages, reporting affected packages, severity, and (with `audit fix`) whether a non-breaking upgrade resolves it.",
    example: "$ npm audit --audit-level=high --production",
    devOpsUseCase: "Running as a required CI step on every pull request so a newly introduced or newly-vulnerable dependency is caught before merge, not after deployment.",
    productionUseCase: "A dependency-update bot (Dependabot/Renovate) runs the equivalent check on a schedule and opens automated PRs when a currently-used dependency version is later found vulnerable, even with no code change on the team's part.",
    commonMistake: "Running `npm audit fix --force`, which can silently bump major versions and introduce breaking changes in the name of clearing a vulnerability, without anyone reviewing the actual diff.",
    interviewQuestion: "Your dependency audit tool reports a vulnerability with no available fixed version yet. What are your options, and how do you decide whether to block or allow the build?",
  },
  {
    id: "docker-scout-cves",
    command: "docker scout cves",
    syntax: "docker scout cves [--only-severity LEVELS] [--exit-code] [--format sarif] image:tag",
    description:
      "Docker's built-in image analysis: compares an image's package manifest against a vulnerability database and reports CVEs by severity, similarly to a dedicated scanner like Trivy but integrated directly into the Docker CLI/Desktop workflow.",
    example: "$ docker scout cves --only-severity critical,high registry.internal/api:1.4.0",
    devOpsUseCase: "Getting a quick, no-extra-tooling vulnerability check on an image right after a local `docker build`, before ever pushing it.",
    productionUseCase: "Teams already standardized on Docker Desktop/Hub tooling use `docker scout` as their single scanning tool instead of adding a separate scanner, keeping the toolchain smaller.",
    commonMistake: "Treating a built-in scanner's clean result as a full security guarantee and skipping SAST/secret scanning entirely, when image scanning only covers packaged dependencies, not custom application logic or committed credentials.",
    interviewQuestion: "What does an image vulnerability scanner like `docker scout` or Trivy actually check, and what security problems (e.g. SAST/secrets) does it not cover at all?",
  },
  {
    id: "az-keyvault-secret-set",
    command: "az keyvault secret set",
    syntax: "az keyvault secret set --vault-name NAME --name SECRET-NAME --value VALUE",
    description:
      "Writes a secret into an Azure Key Vault, where it's stored encrypted at rest and released only to callers whose Azure AD identity has been explicitly granted access — the runtime alternative to storing a secret in plaintext config or source.",
    example: "$ az keyvault secret set --vault-name prod-kv --name db-connection-string --value \"$DB_CONN\"",
    devOpsUseCase: "Storing a database connection string or API key once in Key Vault, then having an app's managed identity pull it at startup instead of the value ever existing in a config file or pipeline variable.",
    productionUseCase: "A CI/CD pipeline's release stage fetches the production connection string from Key Vault at deploy time using the pipeline's service connection identity, so the secret's plaintext value never appears in pipeline logs, YAML, or variable groups.",
    commonMistake: "Copying a secret's value out of Key Vault into a CI/CD 'secret variable' for convenience — it still ends up stored (and often loggable) outside the vault's access-controlled, audited boundary.",
    interviewQuestion: "Why is pulling a secret from Azure Key Vault at runtime via a managed identity considered meaningfully more secure than storing the same secret as a CI/CD pipeline variable?",
  },
  {
    id: "semgrep-scan",
    command: "semgrep scan",
    syntax: "semgrep scan [--config auto|p/owasp-top-ten|p/ci] [--error] [--sarif -o out.sarif] path",
    description:
      "A SAST (Static Application Security Testing) tool: analyzes source code directly, without running it, using pattern-based rules to flag risky constructs like SQL string concatenation, hardcoded credentials, or unsanitized input reaching a dangerous sink.",
    example: "$ semgrep scan --config p/owasp-top-ten --error --sarif -o semgrep.sarif .",
    devOpsUseCase: "Running on every pull request to catch insecure coding patterns (e.g. building a SQL query via string concatenation) at review time, before the code is ever merged or deployed.",
    productionUseCase: "Organizations write custom Semgrep rules encoding their own past incidents (e.g. 'never log this specific field') so a previously-learned mistake is mechanically caught in every future PR.",
    commonMistake: "Enabling every available ruleset at once without tuning, producing so many false positives that developers start blanket-ignoring SAST findings entirely, including the real ones.",
    interviewQuestion: "How does a SAST tool like Semgrep differ from a DAST tool in what it can and can't catch, and why do most mature pipelines run both?",
  },
  {
    id: "zap-cli-quick-scan",
    command: "zap-cli quick-scan",
    syntax: "zap-cli quick-scan [--self-contained] [--spider] [--ajax-spider] [-r report.html] target-url",
    description:
      "A DAST (Dynamic Application Security Testing) tool: attacks a running application over HTTP the way a real attacker would — crawling it, then probing for injection, XSS, misconfigured headers, and other runtime-observable vulnerabilities — without needing source code access.",
    example: "$ zap-cli quick-scan --self-contained --spider -r zap-report.html https://staging.internal.example.com",
    devOpsUseCase: "Running against a freshly deployed staging environment as a pipeline stage, catching vulnerabilities that only manifest once the app is actually running (auth bypass, misconfigured headers, injection in a live request path).",
    productionUseCase: "Security teams schedule periodic DAST scans against production-like staging endpoints to catch configuration drift (e.g. a security header quietly removed by an infra change) that static analysis of source code would never surface.",
    commonMistake: "Running a DAST scan directly against production without coordination, potentially triggering account lockouts, rate limits, or even real side effects (like triggering an actual purchase or email) from the tool's automated attack traffic.",
    interviewQuestion: "Why would a vulnerability like a misconfigured security header or a runtime authentication bypass be caught by DAST but missed entirely by SAST?",
  },
];
