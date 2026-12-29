// Regression checks for .github/workflows/deploy-production.yml.
// Run with `node --test scripts/deploy-workflow.test.mjs`. Needs bash and git; no network.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const workflow = readFileSync(path.join(root, ".github/workflows/deploy-production.yml"), "utf8");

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

function step(name) {
  const start = workflow.indexOf(`      - name: ${name}\n`);
  assert.notEqual(start, -1, `missing step ${name}`);
  const end = workflow.indexOf("\n      - name: ", start + 1);
  const body = workflow.slice(start, end === -1 ? undefined : end);
  const envNames = [...body.matchAll(/^ {10}([A-Z_]+): /gm)].map((match) => match[1]);
  return { envNames, script: block(body, "        run: |", 10) };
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
});

after(() => rmSync(dir, { recursive: true, force: true }));

function runStep(name, env) {
  const { envNames, script } = step(name);
  const log = path.join(dir, "curl.log");
  const output = path.join(dir, "output");
  writeFileSync(log, "");
  writeFileSync(output, "");
  const result = spawnSync("bash", ["-e", "-c", script], {
    cwd: root,
    encoding: "utf8",
    env: {
      PATH: `${dir}:${process.env.PATH}`,
      GITHUB_OUTPUT: output,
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
