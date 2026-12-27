// SPDX-License-Identifier: MIT

// Starts a server of mycroblog/my for the workflows that try the action (test.yml): on a fresh database, with a user
// and an access token of theirs. It leaves the server running and writes `server` and `access-token` as outputs of its
// step. The token is worth nothing outside this machine.
//
// usage: node scripts/start-server.mjs <the my binary> <an empty directory>

import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { appendFileSync, mkdirSync, openSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const [bin, dir] = process.argv.slice(2).map((path) => resolve(path));
const host = "localhost:8787";
const origin = `http://${host}`;
const user = { username: "octo", email: "octo@example.test", password: randomBytes(24).toString("base64url") };

mkdirSync(join(dir, "blobs"), { recursive: true });
writeFileSync(join(dir, "kek"), randomBytes(32).toString("base64"), { mode: 0o600 });
const env = {
  PATH: process.env.PATH,
  HOME: process.env.HOME,
  MY_PROFILE: "development",
  MY_HOST: host,
  MY_LISTEN: "127.0.0.1:8787",
  MY_WEB_ORIGIN: origin,
  MY_DATABASE: "sqlite",
  MY_DATABASE_URL: join(dir, "my.db"),
  MY_BLOB: "fs",
  MY_BLOB_FS_DIR: join(dir, "blobs"),
  MY_KEK_FILE: join(dir, "kek"),
};
const my = (args, input = "") => execFileSync(bin, args, { env, input, stdio: ["pipe", "ignore", "inherit"] });
my(["schema", "apply"]);
my(["db", "upgrade"]);
my(["admin", "create", "-username", user.username, "-email", user.email], `${user.password}\n`);
const log = openSync(join(dir, "server.log"), "a");
spawn(bin, ["serve"], { env, stdio: ["ignore", log, log], detached: true }).unref();
for (let tries = 0; !(await fetch(`${origin}/readyz`).catch(() => undefined))?.ok; tries++) {
  assert.ok(tries < 150, "the server did not start within 30 seconds");
  await sleep(200);
}

// Signs in as the web client does: the token of an app is issued by the server's own client only.
const cookies = new Map();
async function browse(path, form) {
  const res = await fetch(new URL(path, origin), {
    method: form === undefined ? "GET" : "POST",
    redirect: "manual",
    headers: {
      Cookie: [...cookies].map((pair) => pair.join("=")).join("; "),
      ...(form === undefined ? {} : { Origin: origin, "Sec-Fetch-Site": "same-origin" }),
    },
    ...(form === undefined ? {} : { body: new URLSearchParams(form) }),
  });
  for (const cookie of res.headers.getSetCookie()) {
    const [, name, value] = /^([^=]+)=([^;]*)/.exec(cookie);
    cookies.set(name, value);
  }
  return res;
}
const verifier = randomBytes(32).toString("base64url");
const redirect_uri = `${origin}/login/callback`;
const authorize = `/oauth/authorize?${new URLSearchParams({
  response_type: "code",
  client_id: "my-web",
  redirect_uri,
  state: "test",
  code_challenge: createHash("sha256").update(verifier).digest("base64url"),
  code_challenge_method: "S256",
})}`;
const page = await browse((await browse(authorize)).headers.get("Location"));
const [, json] = /<script type="application\/json" id="auth">(.*?)<\/script>/s.exec(await page.text());
const { csrfToken, returnTo } = JSON.parse(json);
const { email, password } = user;
await browse("/auth/sign_in", { csrf_token: csrfToken, return_to: returnTo, email, password });
const code = new URL((await browse(authorize)).headers.get("Location"), origin).searchParams.get("code");
assert.ok(code, "the sign-in gave no code");

async function send(path, body, headers = {}) {
  const res = await fetch(`${origin}${path}`, { method: "POST", body, headers });
  const text = await res.text();
  assert.ok(res.ok, `POST ${path} answered ${res.status}: ${text}`);
  return JSON.parse(text);
}
const grant = { grant_type: "authorization_code", client_id: "my-web", redirect_uri, code, code_verifier: verifier };
const { access_token } = await send("/oauth/token", new URLSearchParams(grant));
const create = (path, body) =>
  send(path, JSON.stringify(body), { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" });

const { app } = await create("/api/v1/oauth_apps", {
  name: "script-action",
  redirect_uris: ["http://127.0.0.1/callback"],
  scope: "read write:statuses",
  client_type: "public",
});

const token = await create(`/api/v1/oauth_apps/${app.id}/tokens`, {});
assert.ok(token.access_token, "the app got no token");
console.log(`${origin} runs`);
if (process.env.GITHUB_OUTPUT)
  appendFileSync(process.env.GITHUB_OUTPUT, `server=${origin}\naccess-token=${token.access_token}\n`);
