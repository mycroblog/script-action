// SPDX-License-Identifier: MIT

// Runs dist/main.mjs, what a workflow runs, against a fake of a server.

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";

let dir, http, origin, requests, answer;

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), "script-action-"));
  requests = [];
  answer = [200, { id: "1" }];
  http = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    requests.push({ line: `${req.method} ${req.url}`, headers: req.headers, body });
    const [status, json] = answer;
    const type = status < 400 ? "application/json" : "application/problem+json";
    res.writeHead(status, { "Content-Type": type }).end(JSON.stringify(json));
  });
  await new Promise((done) => http.listen(0, "127.0.0.1", done));
  origin = `http://127.0.0.1:${http.address().port}`;
});

afterEach(() => {
  http.close();
  rmSync(dir, { recursive: true, force: true });
});

async function run(script, env = {}) {
  const output = join(dir, "output");
  writeFileSync(output, "");
  const child = spawn(process.execPath, [fileURLToPath(new URL("../dist/main.mjs", import.meta.url))], {
    cwd: dir,
    env: {
      PATH: process.env.PATH,
      GITHUB_OUTPUT: output,
      INPUT_SERVER: `${origin}/`,
      "INPUT_ACCESS-TOKEN": "secret-token",
      INPUT_SCRIPT: script,
      ...env,
    },
  });
  let log = "";
  child.stdout.on("data", (chunk) => (log += chunk));
  child.stderr.on("data", (chunk) => (log += chunk));
  const code = await new Promise((done) => child.on("close", done));
  const result = /^result<<(.+)\n([\s\S]*)\n\1\n$/.exec(readFileSync(output, "utf8"))?.[2];
  return { code, log, result: result === undefined ? undefined : JSON.parse(result) };
}

test("calls the API with the token, and gives what the script returns", async () => {
  const got = await run(
    `const { data } = await my.POST("/statuses", { body: { text: process.env.TITLE, visibility: "public" } });
     return { id: data.id, lines: "a\\nb" };`,
    { TITLE: 'v1 "out"\n${x}' },
  );

  assert.equal(got.code, 0, got.log);
  assert.deepEqual(got.result, { id: "1", lines: "a\nb" });
  assert.equal(requests.length, 1);
  assert.equal(requests[0].line, "POST /api/v1/statuses");
  assert.equal(requests[0].headers.authorization, "Bearer secret-token");
  assert.ok(requests[0].headers["idempotency-key"]);
  assert.deepEqual(JSON.parse(requests[0].body), { text: 'v1 "out"\n${x}', visibility: "public" });
  assert.equal(got.log, "::add-mask::secret-token\n");
});

test("has the library, and the packages and files of the workspace", async () => {
  writeFileSync(join(dir, "words.cjs"), "module.exports = 'from a file';");
  const got = await run(`return [typeof mykit.all, require("./words.cjs"), require("node:path").sep];`);

  assert.deepEqual(got.result, ["function", "from a file", "/"], got.log);
});

test("gives no result for a script that returns none", async () => {
  const got = await run("");
  assert.equal(got.code, 1);
  assert.match(got.log, /^::error::Set "script"\.$/m);

  const none = await run("console.log('hello');");
  assert.equal(none.code, 0);
  assert.equal(none.result, undefined);
  assert.match(none.log, /^hello$/m);
});

test("fails with the server's words when it refuses a request", async () => {
  answer = [403, { type: "/api/v1/problems/insufficient-scope", title: "No scope.", status: 403, detail: "50%\n::x::" }];
  const got = await run(`await my.GET("/timelines/home");`);

  assert.equal(got.code, 1);
  assert.match(got.log, /^::error::.*403, \/api\/v1\/problems\/insufficient-scope\): No scope\.%0A50%25%0A::x::$/m);
});

test("lets the script catch a refusal", async () => {
  answer = [404, { type: "about:blank", title: "None.", status: 404 }];
  const got = await run(
    `try { await my.GET("/timelines/home"); } catch (e) { if (e instanceof mykit.ProblemError) return e.status; throw e; }`,
  );

  assert.equal(got.result, 404, got.log);
});

test("fails with the error of the script", async () => {
  for (const [script, words] of [
    ["nothing.here;", /^::error::ReferenceError: nothing is not defined/m],
    ["const = 1;", /^::error::SyntaxError/m],
  ]) {
    const got = await run(script);
    assert.equal(got.code, 1);
    assert.match(got.log, words);
  }
});

for (const [name, env] of [
  ["no server", { INPUT_SERVER: "" }],
  ["no access token", { "INPUT_ACCESS-TOKEN": "" }],
  ["a server that is no URL", { INPUT_SERVER: "my.example" }],
  ["a server without TLS", { INPUT_SERVER: "http://my.example" }],
])
  test(`runs no script with ${name}`, async () => {
    const got = await run("console.log('ran');", env);

    assert.equal(got.code, 1);
    assert.match(got.log, /^::error::.*(server|access-token)/m);
    assert.doesNotMatch(got.log, /^ran$/m);
  });
