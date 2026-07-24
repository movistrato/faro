/**
 * i18n Audit Script
 *
 * Compares all language JSON files against en.json (source of truth).
 * Reports missing keys per language and optionally auto-fills them with [EN] fallback.
 *
 * Usage:
 *   node scripts/i18n-audit.js           → just report missing keys
 *   node scripts/i18n-audit.js --fix     → auto-fill missing keys with English value (prefixed [EN])
 *   node scripts/i18n-audit.js --fix-silent → auto-fill without [EN] prefix (silent fallback)
 */

const fs = require("fs");
const path = require("path");

const MESSAGES_DIR = path.join(__dirname, "../messages");
const SOURCE_LANG = "en";
const FIX_MODE = process.argv.includes("--fix");
const FIX_SILENT = process.argv.includes("--fix-silent");

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Flatten a nested object into dot-notation keys.
 * e.g. { a: { b: "val" } } → { "a.b": "val" }
 */
function flattenKeys(obj, prefix = "") {
  const result = {};
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      Object.assign(result, flattenKeys(value, fullKey));
    } else {
      result[fullKey] = value;
    }
  }
  return result;
}

/**
 * Set a value on a nested object using a dot-notation key.
 */
function setNestedValue(obj, dotKey, value) {
  const parts = dotKey.split(".");
  let current = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!current[parts[i]] || typeof current[parts[i]] !== "object") {
      current[parts[i]] = {};
    }
    current = current[parts[i]];
  }
  current[parts[parts.length - 1]] = value;
}

// ─── Load all language files ──────────────────────────────────────────────────

const files = fs
  .readdirSync(MESSAGES_DIR)
  .filter((f) => f.endsWith(".json") && f !== "errors.log");

const langData = {};
for (const file of files) {
  const lang = file.replace(".json", "");
  langData[lang] = JSON.parse(
    fs.readFileSync(path.join(MESSAGES_DIR, file), "utf-8")
  );
}

const sourceData = langData[SOURCE_LANG];
if (!sourceData) {
  console.error(`Source language '${SOURCE_LANG}' not found!`);
  process.exit(1);
}

const sourceFlat = flattenKeys(sourceData);
const sourceTotalKeys = Object.keys(sourceFlat).length;

// ─── Audit ───────────────────────────────────────────────────────────────────

const report = {};
let totalMissingAcrossAll = 0;

for (const lang of Object.keys(langData)) {
  if (lang === SOURCE_LANG) continue;

  const flat = flattenKeys(langData[lang]);
  const missing = [];
  const extra = [];

  for (const key of Object.keys(sourceFlat)) {
    if (!(key in flat)) missing.push(key);
  }
  for (const key of Object.keys(flat)) {
    if (!(key in sourceFlat)) extra.push(key);
  }

  report[lang] = { missing, extra, total: Object.keys(flat).length };
  totalMissingAcrossAll += missing.length;
}

// ─── Print Report ─────────────────────────────────────────────────────────────

console.log("\n╔══════════════════════════════════════════════════════════╗");
console.log("║              i18n Audit Report                          ║");
console.log("╚══════════════════════════════════════════════════════════╝\n");
console.log(`Source: ${SOURCE_LANG}.json (${sourceTotalKeys} keys)\n`);

// Summary table
console.log("┌─────────┬──────────┬─────────┬──────────────────────────┐");
console.log("│ Lang    │ Total    │ Missing │ Coverage                 │");
console.log("├─────────┼──────────┼─────────┼──────────────────────────┤");

for (const [lang, data] of Object.entries(report)) {
  const coverage = (
    ((sourceTotalKeys - data.missing.length) / sourceTotalKeys) *
    100
  ).toFixed(1);
  const bar = "█".repeat(Math.floor(coverage / 5)) + "░".repeat(20 - Math.floor(coverage / 5));
  const status = data.missing.length === 0 ? "✅" : data.missing.length < 10 ? "⚠️ " : "❌";
  console.log(
    `│ ${status} ${lang.padEnd(4)} │ ${String(data.total).padEnd(8)} │ ${String(data.missing.length).padEnd(7)} │ ${bar} ${coverage}% │`
  );
}
console.log("└─────────┴──────────┴─────────┴──────────────────────────┘");
console.log(`\nTotal missing across all languages: ${totalMissingAcrossAll}\n`);

// Detailed missing keys per language
for (const [lang, data] of Object.entries(report)) {
  if (data.missing.length === 0) continue;

  console.log(`\n── Missing in ${lang}.json (${data.missing.length} keys) ──────────────`);

  // Group by namespace
  const byNamespace = {};
  for (const key of data.missing) {
    const ns = key.split(".")[0];
    if (!byNamespace[ns]) byNamespace[ns] = [];
    byNamespace[ns].push(key);
  }

  for (const [ns, keys] of Object.entries(byNamespace)) {
    console.log(`  [${ns}] → ${keys.length} missing`);
    if (keys.length <= 5) {
      for (const k of keys) console.log(`    • ${k}`);
    } else {
      for (const k of keys.slice(0, 3)) console.log(`    • ${k}`);
      console.log(`    • ... and ${keys.length - 3} more`);
    }
  }
}

// ─── Auto-fix ────────────────────────────────────────────────────────────────

if (FIX_MODE || FIX_SILENT) {
  console.log("\n── Auto-fixing missing keys ──────────────────────────────────");

  for (const [lang, data] of Object.entries(report)) {
    if (data.missing.length === 0) continue;

    const langObj = langData[lang];
    let fixed = 0;

    for (const key of data.missing) {
      const enValue = sourceFlat[key];
      const fillValue =
        typeof enValue === "string" && !FIX_SILENT
          ? `[EN] ${enValue}`
          : enValue;
      setNestedValue(langObj, key, fillValue);
      fixed++;
    }

    const filePath = path.join(MESSAGES_DIR, `${lang}.json`);
    fs.writeFileSync(filePath, JSON.stringify(langObj, null, 2), "utf-8");
    console.log(`  ✅ ${lang}.json — filled ${fixed} missing keys`);
  }

  console.log(
    FIX_SILENT
      ? "\nAll missing keys filled silently with English fallback."
      : "\nAll missing keys filled with [EN] prefix. Replace with proper translations."
  );
} else if (totalMissingAcrossAll > 0) {
  console.log(
    "💡 Run with --fix to auto-fill missing keys with English fallback."
  );
  console.log(
    "   Or --fix-silent to fill without the [EN] prefix.\n"
  );
}
