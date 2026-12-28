import fs from "node:fs";
import path from "node:path";

const DIR = path.resolve("src/i18n/dictionaries");
const BASE = "en.json";
const TARGETS = ["hi.json", "mr.json"];

function flatten(obj, prefix = "") {
  const out = {};
  for (const [key, val] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === "object" && !Array.isArray(val)) {
      Object.assign(out, flatten(val, next));
    } else {
      out[next] = String(val);
    }
  }
  return out;
}

function placeholders(str) {
  return [...str.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
}

const baseMap = flatten(JSON.parse(fs.readFileSync(path.join(DIR, BASE), "utf8")));
const baseKeys = Object.keys(baseMap);
let hasError = false;

for (const file of TARGETS) {
  const map = flatten(JSON.parse(fs.readFileSync(path.join(DIR, file), "utf8")));
  const missing = baseKeys.filter((k) => !(k in map));
  const extra = Object.keys(map).filter((k) => !(k in baseMap));
  const badVars = baseKeys.filter(
    (k) => k in map && placeholders(baseMap[k]) !== placeholders(map[k])
  );

  if (missing.length || extra.length || badVars.length) {
    hasError = true;
    console.error(`\n[${file}] mismatches found:`);
    if (missing.length) console.error("  Missing keys:", missing);
    if (extra.length) console.error("  Extra keys:", extra);
    if (badVars.length) {
      for (const k of badVars) {
        console.error(
          `  Placeholder mismatch on "${k}": en={${placeholders(baseMap[k])}} vs ${file}={${placeholders(map[k])}}`
        );
      }
    }
  } else {
    console.log(`[${file}] OK (${Object.keys(map).length} keys match ${BASE})`);
  }
}

if (hasError) {
  process.exit(1);
}
console.log("\nAll i18n dictionaries are in sync.");
