// Regression checks for .github/workflows/deploy-production.yml.
// Run with `node --test scripts/deploy-workflow.test.mjs`. Needs bash and git; no network.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const workflow = readFileSync(path.join(root, ".github/workflows/deploy-production.yml"), "utf8");
const rollback = readFileSync(path.join(root, ".github/workflows/rollback-production.yml"), "utf8");

function block(text, header, indent) {
  const start = text.indexOf(header);
  assert.notEqual(start, -1, `missing ${header}`);
  const lines = [];
  for (const line of text
    .slice(start + header.length)
    .split("\n")
    .slice(1)) {
    if (line.trim() !== "" && !line.startsWith(" ".repeat(indent))) break;
    lines.push(line.slice(indent));
  }
  return lines.join("\n");
}

function step(name, source = workflow) {
  const start = source.indexOf(`      - name: ${name}\n`);
  assert.notEqual(start, -1, `missing step ${name}`);
  const end = source.indexOf("\n      - name: ", start + 1);
  const body = source.slice(start, end === -1 ? undefined : end);
  const envNames = [...body.matchAll(/^ {10}([A-Z_]+): /gm)].map((match) => match[1]);
  return { body, envNames, script: block(body, "        run: |", 10) };
}

function stepNames(source) {
  return [...source.matchAll(/^ {6}- name: (.+)$/gm)].map((match) => match[1]);
}

// Evaluates the subset of GitHub expressions used by the deploy job condition.
function evaluate(expression, context) {
  const tokens = expression.match(/'[^']*'|==|!=|&&|\|\||[()]|[A-Za-z_][\w.]*/g);
  assert.equal(tokens.join(""), expression.replace(/\s+/g, ""), "unsupported expression");
  let index = 0;
  const peek = () => tokens[index];
  const take = () => tokens[index++];
  const value = () => {
    const token = take();
    if (token === "(") {
      const inner = or();
      assert.equal(take(), ")");
      return inner;
    }
    if (token.startsWith("'")) return token.slice(1, -1);
    return token.split(".").reduce((node, key) => node?.[key] ?? null, context);
  };
  const normalize = (item) => (typeof item === "string" ? item.toLowerCase() : item);
  const compare = () => {
    const left = value();
    if (peek() !== "==" && peek() !== "!=") return left;
    const operator = take();
    const equal = normalize(left) === normalize(value());
    return operator === "==" ? equal : !equal;
  };
  const and = () => {
    let result = compare();
    while (peek() === "&&") {
      take();
      const right = compare();
      result = result && right;
    }
    return result;
  };
  const or = () => {
    let result = and();
    while (peek() === "||") {
      take();
      const right = and();
      result = result || right;
    }
    return result;
  };
  const result = or();
  assert.equal(index, tokens.length);
  return Boolean(result);
}

const condition = block(workflow, "    if: >-", 6)
  .trim()
  .replace(/^\$\{\{|\}\}$/g, "");
const repo = "arbijuie/frontend";

function deploys(overrides = {}) {
  const run = {
    conclusion: "success",
    event: "push",
    head_branch: "main",
    head_sha: "a".repeat(40),
    repository: { full_name: repo },
    head_repository: { full_name: repo },
    ...overrides,
  };
  return evaluate(condition, {
    github: { event_name: "workflow_run", repository: repo, event: { workflow_run: run } },
  });
}

test("deploys after a successful push CI run on this repository's main", () => {
  assert.equal(deploys(), true);
});

test("never deploys from a pull request or a fork", () => {
  const fork = { full_name: "someone/frontend" };
  assert.equal(deploys({ event: "pull_request" }), false);
  assert.equal(deploys({ event: "pull_request", head_repository: fork }), false);
  assert.equal(deploys({ event: "pull_request_target" }), false);
  assert.equal(deploys({ head_repository: fork }), false);
  assert.equal(deploys({ head_repository: null }), false);
  assert.equal(deploys({ repository: fork, head_repository: fork }), false);
  assert.equal(deploys({ head_branch: "feature" }), false);
  assert.equal(deploys({ conclusion: "failure" }), false);
});

test("nightly and manual CI runs do not redeploy", () => {
  assert.equal(deploys({ event: "schedule" }), false);
  assert.equal(deploys({ event: "workflow_dispatch" }), false);
});

test("manual deploy dispatch still runs and holds the lock on the job", () => {
  const github = { event_name: "workflow_dispatch", repository: repo, event: {} };
  assert.equal(evaluate(condition, { github }), true);
  assert.doesNotMatch(workflow, /^concurrency:/m);
  assert.match(workflow, /^ {4}concurrency:\n {6}group: deploy-production-frontend$/m);
});

let dir;
let head;

before(() => {
  dir = mkdtempSync(path.join(tmpdir(), "deploy-workflow-"));
  head = spawnSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).stdout.trim();
  const stub = path.join(dir, "curl");
  writeFileSync(
    stub,
    `#!/usr/bin/env bash
printf '%s\\n' "$*" >> "$STUB_LOG"
url="\${!#}"
case "$url" in
  */status|*/opportunities) response="$STUB_API" ;;
  *) response="$STUB_ROOT" ;;
esac
[[ "$response" == fail ]] && exit 60
printf '%s' "$response"
`
  );
  chmodSync(stub, 0o755);
  // Runs the remote command locally, so the host-side scripts act on a temporary directory.
  writeFileSync(path.join(dir, "ssh"), '#!/usr/bin/env bash\nexec bash -c "${!#}"\n', {
    mode: 0o755,
  });
  writeFileSync(path.join(dir, "sleep"), "#!/usr/bin/env bash\nexit 0\n", { mode: 0o755 });
});

after(() => rmSync(dir, { recursive: true, force: true }));

function runStep(name, env, source = workflow) {
  const { envNames, script } = step(name, source);
  const log = path.join(dir, "curl.log");
  const output = path.join(dir, "output");
  writeFileSync(log, "");
  writeFileSync(output, "");
  const result = spawnSync("bash", ["-e", "-c", script], {
    cwd: root,
    encoding: "utf8",
    env: {
      PATH: `${dir}:${process.env.PATH}`,
      HOME: process.env.HOME,
      GITHUB_OUTPUT: output,
      GITHUB_STEP_SUMMARY: path.join(dir, "summary"),
      GITHUB_RUN_ID: "100",
      GITHUB_RUN_ATTEMPT: "1",
      STUB_LOG: log,
      ...Object.fromEntries(envNames.map((key) => [key, ""])),
      ...env,
    },
  });
  const calls = readFileSync(log, "utf8").split("\n").filter(Boolean);
  return { ...result, calls, output: readFileSync(output, "utf8") };
}

function configure(env = {}) {
  return runStep("Resolve deployment settings", {
    EVENT_NAME: "workflow_run",
    WORKFLOW_RUN_SHA: head,
    VAR_HOST: "host.example",
    VAR_USER: "deploy",
    VAR_EDGE_HOST: "edge.example",
    ...env,
  });
}

test("settings accept the CI commit and default the API to HTTPS on the edge", () => {
  const result = configure();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.output, /^frontend_api_url=https:\/\/edge\.example$/m);
  assert.equal(configure({ VAR_FRONTEND_API_URL: "https://api.example:8443/base" }).status, 0);
  assert.match(
    configure({ VAR_FRONTEND_API_URL: "https://api.example/base//" }).output,
    /^frontend_api_url=https:\/\/api\.example\/base$/m
  );
});

test("settings refuse plain HTTP, malformed hosts and a mismatched commit", () => {
  assert.notEqual(configure({ VAR_FRONTEND_API_URL: "http://edge.example" }).status, 0);
  assert.notEqual(configure({ VAR_EDGE_HOST: "http://edge.example" }).status, 0);
  assert.notEqual(configure({ VAR_EDGE_HOST: "edge.example/path" }).status, 0);
  assert.notEqual(configure({ VAR_EDGE_HOST: "edge.example:65536" }).status, 0);
  assert.notEqual(configure({ VAR_FRONTEND_API_URL: "https://api.example:0/base" }).status, 0);
  assert.notEqual(configure({ VAR_FRONTEND_API_URL: "https://api.example:99999" }).status, 0);
  assert.notEqual(configure({ WORKFLOW_RUN_SHA: "0".repeat(40) }).status, 0);
  assert.notEqual(configure({ EVENT_NAME: "schedule" }).status, 0);
});

function probe(env = {}) {
  return runStep("Post-deploy SPA and API auth probe", {
    EDGE_HOST: "edge.example",
    FRONTEND_API_URL: "https://edge.example",
    STUB_ROOT: "200 text/html",
    STUB_API: "401 application/json",
    ...env,
  });
}

test("probe passes on a served SPA and an anonymous JSON 401", () => {
  const result = probe();
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    result.calls.map((call) => call.split(" ").at(-1)),
    ["https://edge.example/", "https://edge.example/status", "https://edge.example/opportunities"]
  );
  for (const call of result.calls) {
    const args = call.split(" ");
    assert.equal(args[0], "-q");
    assert.ok(call.includes("--proto =https"));
    for (const unsafe of ["-k", "--insecure", "-L", "--location"]) {
      assert.ok(!args.includes(unsafe), `unexpected ${unsafe}`);
    }
  }
});

test("probe rejects an unauthenticated or non-API response", () => {
  for (const response of [
    "200 application/json",
    "200 text/html",
    "401 text/html",
    "403 application/json",
    "302 ",
    "fail",
  ]) {
    assert.notEqual(probe({ STUB_API: response }).status, 0, response);
  }
});

test("probe never falls back to plain HTTP", () => {
  for (const response of ["500 text/html", "301 text/html", "fail"]) {
    const result = probe({ STUB_ROOT: response });
    assert.notEqual(result.status, 0, response);
    assert.equal(result.calls.length, 1);
    assert.ok(result.calls[0].endsWith(" https://edge.example/"));
  }
  const insecure = probe({ FRONTEND_API_URL: "http://edge.example" });
  assert.notEqual(insecure.status, 0);
  assert.equal(insecure.calls.length, 0);
});

function hostDir() {
  return path.join(mkdtempSync(path.join(dir, "host-")), "frontend");
}

function onHost(name, repoDir, env = {}, source = workflow) {
  return runStep(
    name,
    { PROD_HOST: "host", PROD_USER: "deploy", PROD_REPO_DIR: repoDir, ...env },
    source
  );
}

test("deploy and rollback share one host lock", () => {
  const repoDir = hostDir();
  const lock = path.join(repoDir, ".deploy.lock");
  const other = { GITHUB_RUN_ID: "200" };
  assert.equal(onHost("Acquire host deploy lock", repoDir, {}, rollback).status, 0);
  assert.match(readFileSync(lock, "utf8"), /source=rollback/);
  assert.notEqual(onHost("Acquire host deploy lock", repoDir, other).status, 0);
  onHost("Release host deploy lock", repoDir, other);
  assert.ok(existsSync(lock), "another run must not release the lock");
  assert.equal(onHost("Release host deploy lock", repoDir, {}, rollback).status, 0);
  assert.ok(!existsSync(lock));
  assert.equal(onHost("Acquire host deploy lock", repoDir, other).status, 0);
  assert.equal(onHost("Release host deploy lock", repoDir, other).status, 0);
  assert.ok(!existsSync(lock));
});

test("a rollback hold blocks deploys until a releasing deploy clears it", () => {
  const repoDir = hostDir();
  const hold = path.join(repoDir, ".rollback.hold");
  const check = (release) =>
    onHost("Refuse deploy while a rollback hold is active", repoDir, {
      RELEASE_ROLLBACK_HOLD: release,
    });
  assert.equal(onHost("Acquire host deploy lock", repoDir, {}, rollback).status, 0);
  assert.equal(check("false").status, 0);
  assert.equal(onHost("Set rollback hold", repoDir, {}, rollback).status, 0);
  assert.match(readFileSync(hold, "utf8"), new RegExp(`target_sha=${head}`));
  const refused = check("false");
  assert.notEqual(refused.status, 0);
  assert.match(refused.stderr, /release_rollback_hold=true/);
  assert.equal(check("true").status, 0);
  assert.ok(existsSync(hold), "the check must keep the hold");
  assert.equal(onHost("Release rollback hold", repoDir).status, 0);
  assert.ok(!existsSync(hold));
});

test("only a manual, non-dry-run deploy can release the hold", () => {
  const manual = {
    EVENT_NAME: "workflow_dispatch",
    INPUT_HOST: "host.example",
    INPUT_USER: "deploy",
    INPUT_EDGE_HOST: "edge.example",
    INPUT_RELEASE_ROLLBACK_HOLD: "true",
  };
  assert.notEqual(configure({ ...manual, INPUT_DRY_RUN: "true" }).status, 0);
  assert.match(
    configure({ ...manual, INPUT_DRY_RUN: "false" }).output,
    /^release_rollback_hold=true$/m
  );
  assert.match(
    configure({ INPUT_RELEASE_ROLLBACK_HOLD: "true" }).output,
    /^release_rollback_hold=false$/m
  );
});

test("lock and hold steps wrap the host changes and survive the sync", () => {
  const deploySteps = stepNames(workflow);
  const rollbackSteps = stepNames(rollback);
  const sync = "Sync repository to target ref";
  const before = (steps, first, second) => assert.ok(steps.indexOf(first) < steps.indexOf(second));
  before(deploySteps, "Acquire host deploy lock", "Refuse deploy while a rollback hold is active");
  before(deploySteps, "Expand repository directory", "Acquire host deploy lock");
  before(deploySteps, "Refuse deploy while a rollback hold is active", sync);
  before(deploySteps, "Post-deploy SPA and API auth probe", "Release rollback hold");
  before(rollbackSteps, "Expand repository directory", "Acquire host deploy lock");
  before(rollbackSteps, "Acquire host deploy lock", "Set rollback hold");
  before(rollbackSteps, "Set rollback hold", sync);
  assert.match(
    step("Release rollback hold").body,
    /if: \$\{\{ steps\.cfg\.outputs\.dry_run == 'false' && steps\.cfg\.outputs\.release_rollback_hold == 'true' \}\}/
  );
  for (const source of [workflow, rollback]) {
    assert.equal(stepNames(source).at(-1), "Release host deploy lock");
    assert.match(
      step("Release host deploy lock", source).body,
      /always\(\) && steps\.lock\.outcome == 'success'/
    );
    assert.doesNotMatch(step("Acquire host deploy lock", source).body, /^ {8}if:/m);
    const script = step(sync, source).script;
    assert.ok(script.includes("--exclude '/.rollback.hold'"));
    assert.ok(script.includes("--exclude '/.deploy.lock'"));
  }
});

test("rollback validates its URLs and keeps the configured session header", () => {
  const settings = (env = {}) =>
    runStep(
      "Resolve rollback settings",
      { VAR_HOST: "host.example", VAR_USER: "deploy", VAR_EDGE_HOST: "edge.example", ...env },
      rollback
    );
  const ok = settings({ VAR_FRONTEND_TELEGRAM_SESSION_HEADER_NAME: "X-Custom-Session" });
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.output, /^frontend_api_url=https:\/\/edge\.example$/m);
  assert.match(ok.output, /^frontend_telegram_session_header_name=X-Custom-Session$/m);
  assert.notEqual(settings({ INPUT_FRONTEND_API_URL: "https://edge.example/'" }).status, 0);
  assert.notEqual(settings({ INPUT_EDGE_HOST: "edge.example'" }).status, 0);
  assert.notEqual(settings({ INPUT_FRONTEND_TELEGRAM_SESSION_HEADER_NAME: "X'" }).status, 0);
  assert.notEqual(settings({ INPUT_FRONTEND_API_URL: "https://api..example" }).status, 0);
  assert.notEqual(settings({ INPUT_FRONTEND_API_URL: "http://edge.example" }).status, 0);
});

test("home-relative repository paths are expanded on the host", () => {
  const home = process.env.HOME;
  assert.ok(home?.startsWith("/"));
  for (const source of [workflow, rollback]) {
    const expand = (repoDir) =>
      runStep(
        "Expand repository directory",
        { PROD_HOST: "host", PROD_USER: "deploy", PROD_REPO_DIR: repoDir },
        source
      );
    const expanded = expand("~/arbitrage/frontend");
    assert.equal(expanded.status, 0, expanded.stderr);
    assert.match(expanded.output, new RegExp(`^repo_dir=${home}/arbitrage/frontend$`, "m"));
    assert.match(
      expand("/home/ubuntu/arbitrage/frontend").output,
      /^repo_dir=\/home\/ubuntu\/arbitrage\/frontend$/m
    );
    assert.notEqual(expand("arbitrage/frontend").status, 0);
    assert.notEqual(expand("~/../etc").status, 0);
  }
});

test("deploy refuses malformed hostnames and header names", () => {
  for (const host of [
    "api..example",
    "api.-example.com",
    "api-.example.com",
    `${"a".repeat(64)}.example`,
  ]) {
    assert.notEqual(configure({ VAR_FRONTEND_API_URL: `https://${host}` }).status, 0, host);
  }
  assert.equal(configure({ VAR_EDGE_HOST: "141-148-244-93.sslip.io" }).status, 0);
  assert.notEqual(configure({ VAR_FRONTEND_TELEGRAM_SESSION_HEADER_NAME: "X'" }).status, 0);
});

test("build commands quote the frontend environment for the remote shell", () => {
  const bin = mkdtempSync(path.join(dir, "bin-"));
  const capture = path.join(bin, "command");
  writeFileSync(
    path.join(bin, "ssh"),
    `#!/usr/bin/env bash\nprintf '%s' "\${!#}" > "${capture}"\n`,
    {
      mode: 0o755,
    }
  );
  for (const source of [workflow, rollback]) {
    const result = runStep(
      "Build and deploy frontend assets",
      {
        PATH: `${bin}:${process.env.PATH}`,
        PROD_HOST: "host",
        PROD_USER: "deploy",
        PROD_REPO_DIR: "/srv/frontend",
        EDGE_HOST: "edge.example",
        FRONTEND_API_URL: "https://edge.example",
        FRONTEND_TELEGRAM_SESSION_HEADER_NAME: "X-Custom-Session",
      },
      source
    );
    assert.equal(result.status, 0, result.stderr);
    assert.match(
      readFileSync(capture, "utf8"),
      /VITE_ARB_API_URL=https:\/\/edge\.example VITE_ARB_TELEGRAM_SESSION_HEADER_NAME=X-Custom-Session pnpm build/
    );
  }
});
