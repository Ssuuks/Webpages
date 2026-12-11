// Repo-relative file access for the content compiler. Only paths named by content/sources.json (or the
// delivery manifest) are read — never a directory walk. '..', absolute paths and backslashes are refused.
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

export class CompileError extends Error {}

export function safeRel(p, what = "path") {
  if (typeof p !== "string" || p.length === 0 || p.startsWith("/") || p.includes("\\") ||
      p.split("/").some(s => s === "" || s === "." || s === ".."))
    throw new CompileError(`${what}: unsafe repo-relative path ${JSON.stringify(p)}`);
  return p;
}
export function readRepo(repoRoot, rel, what) {
  const abs = join(repoRoot, safeRel(rel, what));
  if (!existsSync(abs)) throw new CompileError(`${what}: missing file ${rel}`);
  return readFileSync(abs);
}
export const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
/** git blob id (sha1 of "blob <len>\0" + bytes) — independent of the working tree's git state */
export const gitBlobSha = (buf) => createHash("sha1").update(`blob ${buf.length}\0`).update(buf).digest("hex");
