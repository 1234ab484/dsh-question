#!/usr/bin/env node
// Verify that the installed DeepSeek Harness still exposes the DOM hooks this plugin relies on.
// Usage: node scripts/check-dsh-compat.cjs [path-to-app.asar]
//   DSH_ASAR env var is used when no argument is given.
// Exit code: 0 ok (or asar missing -> skipped), 1 incompatible.

const fs = require("node:fs");
const path = require("node:path");

const REQUIRED = [
  "data-question-key",
  "optionLabel",
  "description",
  "customRow",
  "number",
  "checkbox",
  "footerActions",
  "pager",
  "progress",
  "optionRow",
  "descriptionToggle"
];

function parseAsar(file) {
  const buf = fs.readFileSync(file);
  const headerSize = buf.readUInt32LE(4);
  const headerBuf = buf.slice(8, 8 + headerSize);
  const stringLength = headerBuf.readUInt32LE(4);
  const header = JSON.parse(headerBuf.slice(8, 8 + stringLength).toString("utf8"));
  return { buf, header, base: 8 + headerSize };
}

function readEntry(archive, entryPath) {
  const parts = entryPath.split("/");
  let node = archive.header;
  for (const part of parts) {
    if (!node.files || !node.files[part]) return null;
    node = node.files[part];
  }
  if (node.files) return null;
  const start = archive.base + Number(node.offset);
  return archive.buf.slice(start, start + Number(node.size));
}

function main() {
  const target = process.argv[2] || process.env.DSH_ASAR || "D:/DeepSeek Harness/resources/app.asar";
  if (!fs.existsSync(target)) {
    console.log("[check-dsh-compat] skipped: " + target + " not found");
    return 0;
  }
  const archive = parseAsar(target);
  const pkgRoot = "dsh/node_modules/@deepseek-ai/dsh-client-ui-user-questions";
  const pkgBuf = readEntry(archive, pkgRoot + "/package.json");
  if (pkgBuf === null) {
    console.error("[check-dsh-compat] FAIL: " + pkgRoot + " is not packaged in " + target);
    return 1;
  }
  const pkg = JSON.parse(pkgBuf.toString("utf8"));
  const clientBuf = readEntry(archive, pkgRoot + "/lib/client.js");
  if (clientBuf === null) {
    console.error("[check-dsh-compat] FAIL: client bundle missing for " + pkgRoot);
    return 1;
  }
  const source = clientBuf.toString("utf8");
  const missing = REQUIRED.filter((token) => {
    if (token === "data-question-key") return !source.includes(token);
    return !new RegExp("_" + token + "(?![A-Za-z0-9])").test(source);
  });
  if (missing.length > 0) {
    console.error("[check-dsh-compat] FAIL against @deepseek-ai/dsh-client-ui-user-questions@" + pkg.version);
    console.error("  missing hooks: " + missing.join(", "));
    console.error("  the question card DOM changed; update lib/dsh-question.css and src/ before releasing.");
    return 1;
  }
  console.log("[check-dsh-compat] OK: " + pkg.version + " still exposes " + REQUIRED.length + " hooks");
  return 0;
}

process.exitCode = main();
