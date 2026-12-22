// Asset audit (DIP-01 §4-4d, ART-HANDOFF-CONTRACT §7-1). Tool-only file checks: existence, bytes, sha256,
// git blob sha and the real image dimensions read from the file HEADER (PNG/WebP/JPEG). No image content
// is decoded or shown; results are text. CLI:
//   node tools/content/asset-audit.mjs --sync   copy the files listed in content/catalog.lock.json to
//                                                public/<uri> after re-verifying their sha256 (run by `npm run build`)
import { readFileSync, existsSync, mkdirSync, copyFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CompileError, readRepo, sha256, gitBlobSha } from "./lib/files.mjs";

const EXT = { "image/webp": "webp", "image/png": "png", "image/jpeg": "jpg", "audio/ogg": "ogg", "audio/mpeg": "mp3",
  "audio/wav": "wav", "font/woff2": "woff2", "application/json": "json" };
export const extOf = (mime) => { const e = EXT[mime]; if (!e) throw new CompileError(`unsupported mime ${mime}`); return e; };

/** {mime, width, height} from the header, or null when the format is not an image this tool reads */
export function imageHeader(buf) {
  if (buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47 && buf.toString("ascii", 12, 16) === "IHDR")
    return { mime: "image/png", width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  if (buf.length >= 30 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    const chunk = buf.toString("ascii", 12, 16);
    if (chunk === "VP8X") return { mime: "image/webp", width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
    if (chunk === "VP8L") { const b = buf.readUInt32LE(21); return { mime: "image/webp", width: 1 + (b & 0x3fff), height: 1 + ((b >>> 14) & 0x3fff) }; }
    if (chunk === "VP8 ") return { mime: "image/webp", width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    return null;
  }
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const m = buf[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc)
        return { mime: "image/jpeg", width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
      i += 2 + buf.readUInt16BE(i + 2);
    }
  }
  return null;
}

/** Checks one delivery file record against the bytes on disk. Returns {bytes, sha256, width, height} or throws. */
export function auditFile(repoRoot, file, where) {
  const buf = readRepo(repoRoot, file.path, where);
  const problems = [];
  if (buf.length !== file.bytes) problems.push(`bytes ${buf.length} ≠ ${file.bytes}`);
  const sha = sha256(buf);
  if (sha !== file.sha256) problems.push(`sha256 ${sha} ≠ ${file.sha256}`);
  if (file.gitBlobSha !== undefined && gitBlobSha(buf) !== file.gitBlobSha) problems.push(`gitBlobSha ≠ ${file.gitBlobSha}`);
  let width = null, height = null;
  if (file.mime.startsWith("image/")) {
    const h = imageHeader(buf);
    if (!h) problems.push("unreadable image header");
    else {
      if (h.mime !== file.mime) problems.push(`header ${h.mime} ≠ declared ${file.mime}`);
      if (file.width !== undefined && (h.width !== file.width || h.height !== file.height))
        problems.push(`dimensions ${h.width}x${h.height} ≠ ${file.width}x${file.height}`);
      width = h.width; height = h.height;
    }
  }
  if (problems.length) throw new CompileError(`${where}: ${file.path}: ${problems.join("; ")}`);
  return { bytes: buf.length, sha256: sha, width, height };
}

/** rect [x,y,w,h] inside width×height */
export const rectInside = (r, w, h) => r[0] + r[2] <= w && r[1] + r[3] <= h;

export function syncAssets(appRoot, repoRoot) {
  const lockPath = join(appRoot, "content", "catalog.lock.json");
  if (!existsSync(lockPath)) { console.log("asset-audit --sync: no content/catalog.lock.json (nothing to copy)"); return 0; }
  const lock = JSON.parse(readFileSync(lockPath, "utf8"));
  for (const a of lock.assets ?? []) {
    const buf = readRepo(repoRoot, a.path, a.assetKey);
    if (sha256(buf) !== a.sha256) throw new CompileError(`${a.assetKey}: ${a.path} changed since compile (sha256) — recompile`);
    const out = join(appRoot, "public", a.uri);
    mkdirSync(dirname(out), { recursive: true });
    copyFileSync(join(repoRoot, a.path), out);
  }
  console.log(`asset-audit --sync: ${lock.assets?.length ?? 0} files copied to public/`);
  return lock.assets?.length ?? 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
  try {
    if (process.argv.includes("--sync")) syncAssets(appRoot, resolve(appRoot, "../../.."));
    else { console.error("usage: asset-audit.mjs --sync"); process.exit(2); }
  } catch (e) { console.error(String(e.message ?? e)); process.exit(1); }
}
