// boostx-1217-entry — make.fun "Boost make.fun's newest posts on X"
// (boost-x-daily-20261217-2000).
//
// The entry is the set of X quote posts named in POSTS.json at the repo
// root. This program validates that list and writes a canonical copy to
// the output directory, byte for byte the same on every run. Node
// standard library only, no network, nothing read outside the repo.
//
// Rules mirrored from the bounty: at most four posts, every address an
// x.com (or twitter.com) status URL, all from one X account, no post
// named twice. Phase 1 ships an empty list while the quote posts are
// being made, so zero posts is valid here; the submitted entry names
// between one and four.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

// https://x.com/<handle>/status/<id> — optional www./mobile. prefix and
// a query string or fragment, neither of which means anything here.
const STATUS_URL =
  /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)(?:[?#].*)?$/;

const botDir = resolve(process.env.MAKEFUN_BOT_DIR ?? process.cwd());
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");

function fail(message: string): never {
  console.error(`boostx-1217-entry: ${message}`);
  process.exit(1);
}

let parsed: unknown;
try {
  parsed = JSON.parse(readFileSync(join(botDir, "POSTS.json"), "utf8"));
} catch {
  fail("POSTS.json is missing or not valid JSON");
}
if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
  fail('POSTS.json must be an object like {"posts": [...]}');
}

const raw = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(raw)) fail('POSTS.json must hold a "posts" array');
if (raw.length > 4) fail(`at most 4 posts allowed, got ${raw.length}`);

const posts: string[] = [];
const seenIds = new Set<string>();
let handle: string | null = null;
for (const item of raw) {
  if (typeof item !== "string") fail("every post must be a string URL");
  const match = STATUS_URL.exec(item.trim());
  if (!match) fail(`not an X status URL: ${item}`);
  const [, account, id] = match;
  if (seenIds.has(id)) fail(`post ${id} is named twice`);
  seenIds.add(id);
  if (handle === null) handle = account.toLowerCase();
  else if (account.toLowerCase() !== handle) {
    fail(`posts must all come from one X account (@${handle})`);
  }
  posts.push(`https://x.com/${account}/status/${id}`);
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "POSTS.json"), JSON.stringify({ posts }) + "\n");
console.log(
  `boostx-1217-entry: ${posts.length} post(s) validated` +
    (handle ? ` from @${handle}` : " (phase 1, awaiting quote links)"),
);
