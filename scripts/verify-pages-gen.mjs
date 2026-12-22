#!/usr/bin/env node
/**
 * Run the shared generator over every schema, preset and output, plus "Include all"
 * and "Clear", and check what a user would download. Also checks that the files kept in two
 * places are identical. Exit 0 clean, 1 with failures.
 * Usage: node scripts/verify-pages-gen.mjs
 */
import { readFileSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { parse } from "smol-toml";
import { applyPreset, defaultValues, generatePatch } from "../pages-multi/static/generate.js";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const NOW = new Date(0);

let checks = 0;
let failures = 0;
function check(where, what, ok, detail = "") {
  checks++;
  if (ok) return;
  failures++;
  console.error(`FAIL ${where}: ${what}${detail && ` (${detail})`}`);
}
function attempt(fn) {
  try {
    return { value: fn() };
  } catch (err) {
    return { error: String(err.message).split("\n")[0] };
  }
}

/** Evaluate the exports in a real shell; returns the variables it set. */
function sourceEnv(script) {
  const r = spawnSync("sh", ["-eu", "-c", `${script}\nenv`], { encoding: "utf8", env: {} });
  if (r.status !== 0) throw new Error(r.stderr);
  return Object.fromEntries(r.stdout.split("\n").map((l) => l.split(/=(.*)/s).slice(0, 2)));
}

function checkPatch(where, schema, enabled, values) {
  const out = generatePatch(schema, enabled, values, NOW);
  const isJson = schema.format === "json";
  const config = attempt(() => (isJson ? JSON.parse(out.config) : parse(out.config)));
  check(where, "config parses", !config.error, config.error);
  check(where, "filename", out.filename === (isJson ? "opencode.json" : "config.toml"));

  const env = attempt(() => sourceEnv(out.env));
  check(where, "env.sh runs", !env.error, env.error);
  const cli = spawnSync("sh", ["-n"], { input: out.cli, encoding: "utf8" });
  check(where, "launch.sh is valid shell", cli.status === 0, cli.stderr);
  const bin = { grok: "grok", codex: "codex", opencode: "opencode" }[schema.product];
  const launch = out.cli.split("\n").find((l) => l && !l.startsWith("#")) ?? "";
  check(where, `launch line starts with ${bin}`, launch.split(" ")[0] === bin, launch);

  for (const part of ["config", "env", "cli"])
    check(where, `markdown embeds ${part}`, out.markdown.includes(out[part].trimEnd()));
  for (const flag of schema.cliFlags)
    check(where, "markdown lists flag", out.markdown.includes(flag.flag.replaceAll("|", "\\|")));
  for (const row of out.markdown.split("\n").filter((l) => /^\| `/.test(l)))
    check(where, "table row has 3 cells", row.split(/(?<!\\)\|/).length === 5, row);

  if (schema.product === "grok") {
    check(where, "[workflows] enabled = false", config.value?.workflows?.enabled === false);
    check(where, "GROK_WORKFLOWS=0", env.value?.GROK_WORKFLOWS === "0");
  }
  return { ...out, parsed: config.value, vars: env.value ?? {} };
}

const schemaDir = "pages-multi/static/schemas/";
for (const file of readdirSync(new URL(schemaDir, root)).sort()) {
  const schema = JSON.parse(read(schemaDir + file));
  const name = schema.product;
  const ids = schema.fields.map((f) => f.id);
  const defaults = defaultValues(schema);
  check(name, "field ids are unique", new Set(ids).size === ids.length);

  const seen = new Map();
  for (const preset of schema.presets) {
    const where = `${name}/${preset.id}`;
    const unknown = preset.enabled.filter((id) => !ids.includes(id));
    check(where, "preset fields exist", unknown.length === 0, unknown.join(", "));
    const { enabled, values } = applyPreset(schema, preset.id, defaults);
    const { config } = checkPatch(where, schema, enabled, values);
    check(where, "differs from the other presets", !seen.has(config), `same as ${seen.get(config)}`);
    seen.set(config, preset.id);
  }
  checkPatch(`${name}/include-all`, schema, new Set(ids), defaults);
  checkPatch(`${name}/clear`, schema, new Set(), defaults);

  // Every string field must survive hostile text in the config, the env script and the launch line.
  const text = `a "b" 'c' $HOME \`id\` \\ é`;
  const hostile = { ...defaults };
  for (const f of schema.fields) if (f.type === "string") hostile[f.id] = text;
  const all = checkPatch(`${name}/hostile-text`, schema, new Set(ids), hostile);
  for (const f of schema.fields)
    if (f.type === "string" && f.env)
      check(`${name}/hostile-text`, `${f.env} is quoted`, all.vars[f.env] === text, all.vars[f.env]);
}

// Variables that switch a feature off are the inverse of their field.
{
  const schema = JSON.parse(read(`${schemaDir}opencode.json`));
  const vars = (id, value) =>
    sourceEnv(generatePatch(schema, new Set([id]), { [id]: value }, NOW).env);
  for (const [id, name, off, on] of [
    ["autoupdate", "OPENCODE_DISABLE_AUTOUPDATE", "false", "notify"],
    ["compaction.auto", "OPENCODE_DISABLE_AUTOCOMPACT", false, true],
    ["lsp", "OPENCODE_DISABLE_LSP_DOWNLOAD", false, true],
  ]) {
    check(name, `set when ${id} is off`, vars(id, off)[name] === "1");
    check(name, `unset when ${id} is on`, !(name in vars(id, on)));
  }
  check("OPENCODE_AUTO_SHARE", "set for auto", vars("share", "auto").OPENCODE_AUTO_SHARE === "1");
  check("OPENCODE_AUTO_SHARE", "unset for manual", !("OPENCODE_AUTO_SHARE" in vars("share", "manual")));
  const permission = attempt(() => JSON.parse(vars("bash", "ask").OPENCODE_PERMISSION));
  check("OPENCODE_PERMISSION", "is inline JSON", permission.value?.bash === "ask", permission.error);
}

const recommended = attempt(() => parse(read("pages-multi/static/recommended-grok-config.toml")));
check("recommended-grok-config.toml", "parses", !recommended.error, recommended.error);
check(
  "recommended-grok-config.toml",
  "kills workflows",
  recommended.value?.workflows?.enabled === false,
);
for (const [a, b] of [
  ["public/recommended-grok-config.toml", "pages-multi/static/recommended-grok-config.toml"],
  ["public/docs/grok-build-cli-config-reference.md", "grok-build-cli-config-reference.md"],
])
  check(a, `identical to ${b}`, read(a) === read(b));

// The Codex and OpenCode pages on Vercel were deployed as shells that load these from this
// repository's main branch through jsDelivr. Deleting one breaks a live page.
for (const path of [
  "rust-server/static/styles.css",
  "vercel-codex/index.html",
  "vercel-opencode/index.html",
  "vercel-static/codex-schema.json",
  "vercel-static/opencode-schema.json",
  "vercel-static/static/codex-app.js",
  "vercel-static/static/opencode-app.js",
])
  check(path, "is kept for the deployed Vercel pages", !attempt(() => read(path)).error);

console.log(`${checks} checks, ${failures} failures`);
process.exit(failures ? 1 : 0);
