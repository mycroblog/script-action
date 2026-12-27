// SPDX-License-Identifier: MIT

// Runs the script of the step as the body of an async function, with a client of the server's API.

import * as mykit from "@mycroblog/mykit";
import { randomUUID } from "node:crypto";
import { appendFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

/** `text` as the message of a workflow command, which ends at a line break. */
const escaped = (text) => text.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");
const command = (name, text) => process.stdout.write(`::${name}::${escaped(text)}\n`);

/** An error whose message tells the reader what to check. */
class ActionError extends Error {}

function input(name) {
  const value = (process.env[`INPUT_${name.toUpperCase()}`] ?? "").trim();
  if (value === "") throw new ActionError(`Set "${name}".`);
  return value;
}

/** The origin of the server, which the access token is sent to. */
function originOf(server) {
  if (!URL.canParse(server)) throw new ActionError(`"server" is not a URL: ${server}. Write it as https://my.example.`);
  const url = new URL(server);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:"))
    throw new ActionError(`"server" must start with https://: ${server}`);
  return url.origin;
}

/** What to tell of `error`: the server's words for a refusal, else where the script failed. */
function wordsOf(error) {
  if (error instanceof ActionError) return error.message;
  if (error instanceof mykit.ProblemError)
    return [`The server refused a request (${error.status}, ${error.type}): ${error.title}`, error.detail]
      .filter((part) => part)
      .join("\n");
  if (error instanceof mykit.NetworkError) return `The server did not answer: ${error.cause?.cause?.message ?? error.message}`;
  return String(error?.stack ?? error);
}

try {
  const token = input("access-token");
  command("add-mask", token);
  const my = mykit.createClient({ server: originOf(input("server")), tokenSource: mykit.staticToken(token) });
  const AsyncFunction = (async () => {}).constructor;
  const script = new AsyncFunction("my", "mykit", "require", input("script"));
  // Packages and files are the workspace's.
  const result = await script(my, mykit, createRequire(join(process.cwd(), "script.js")));
  if (result !== undefined) {
    const end = `end_${randomUUID()}`;
    appendFileSync(process.env.GITHUB_OUTPUT, `result<<${end}\n${JSON.stringify(result)}\n${end}\n`);
  }
} catch (error) {
  command("error", wordsOf(error));
  process.exitCode = 1;
}
