# Changelog

## Unreleased

**Fixed**
- Static site: the env, launch and Markdown outputs are complete; `Download .md` used to save a 6-byte placeholder
- Static site: every Grok preset emits `[workflows] enabled = false` and `GROK_WORKFLOWS=0`
- "Include all" on Grok produced invalid TOML (`[model.<id>]`); the table now carries the model id
- OpenCode env: `OPENCODE_DISABLE_*` is exported only when the feature is off, `OPENCODE_AUTO_SHARE` only for `auto`, and `OPENCODE_PERMISSION` is inline JSON
- Env values and launch flags are shell-quoted, so `$` and backticks stay literal
- The page header sticks while scrolling and takes one row on desktop
- `startup.sh` works from any checkout, logs to `.cache/`, and fails when the server does not come up

**Changed**
- One generator and one set of schemas serve both sites
- Codex: removed the `Titanium YOLO` preset, which generated exactly the same config as `Titanium`
- Checks run on pull requests and before every Pages deploy

**Removed**
- The unused Rust server, the old `vercel-*` site copies and committed deploy payloads, except seven files the deployed Vercel pages still load through jsDelivr
- 34 unused runtime dependencies

## 2026-12-21

- Grok launch command, field labels, live search and keyboard focus fixed in the static builders

## 2026-10-25

- Grok catalog updated to Grok Build 1.0.67; switches named for screen readers; page metadata added

## 2.0.2 — 2026-08-14

### Workflows killed (not supported)

Titanium does **not** support Grok Build workflows (`workflow` tool, `.grok/workflows/*.rhai`, `/deep-research`). Official default is ON since 0.2.111; we pin the official kill and livepatch hard-forces it.

**Builder**
- Removed the unofficial `features.workflows` enable toggle
- Kept official `[workflows] enabled` as a **kill** (default `false`, recommended, Titanium presets pin it)
- Generated Grok patches always emit `[workflows] enabled = false` and `GROK_WORKFLOWS=0`
- Recommended `config.toml` pins the kill

**Livepatch** (`VeigaPunk/grok-build-livepatch`)
- New `0002-kill-workflows.patch`: `resolve_workflows()` always returns `false`
- Env (`GROK_WORKFLOWS=1`), config, and remote `workflows_enabled` cannot re-enable
- Spawn already rejects with `workflows_disabled` once the resolver is false

**Not changed**
- Titanium default model stays `grok-4.5`
- GP / explore hard-ban unchanged

## 2.0.1 — 2026-08-14

### Grok Build 1.0.3 catalog sync

Aligned the Grok builder with Grok Build **1.0.3** (Aug 12) without flipping the Titanium default model.

**Stays grok-4.5** — host has not been verified on Grok 4.6 yet. Type `grok-4.6` (or pick the unverified preset) to generate a trial patch.

**Catalog**
- Flags: `--restore-code` (1.0.0 remote resume), `--plugin-dir`, Claude Code aliases
- Subcommands: `plugin`, `export`, `import`, `memory`, `worktree`, `dashboard`, `agent stdio`, `wrap`, `completions`, `du`, `trace`
- Env: `GROK_CHANNEL`, `GROK_WORKFLOWS`, `GROK_EXTRA_CA_BUNDLE`, `GROK_AGENT`, model URL overrides
- Fields: `ui.max_thoughts_width` (was referenced by Titanium, missing from schema), `[workflows] enabled`, `[memory] enabled`, `[subagents] enabled`
- New opt-in preset: **Titanium · grok-4.6 (unverified)**

**Not changed**
- Titanium · xbgst + livepatch ban still pins `grok-4.5`
- Other presets still use `grok-build` (official coding/agent sample)

## 2.0.0 — 2026-08-05

### Titanium Config Builders v2

New major surface for the multi-product agent config hub.

**Highlights**
- Polished multi-product hub (Grok · Codex · OpenCode)
- Grok default preset: **Titanium · xbgst + livepatch ban**
- Full interactive builders: toggles, presets, search, Preview / Reference
- Download / copy for config patches, env exports, CLI launch lines, markdown docs
- React (TanStack Start) app for Vercel + static `pages-multi/` for GitHub Pages
- Schemas wired for all three products + recommended `config.toml`

**Grok xbgst defaults**
- `grok-4.5` + always-approve
- xbgst-stack + marketplace sources (xAI / grok-marketplace / ds4cc)
- Hard-ban general-purpose / explore (livepatch-aligned)
- Flat subagent tree (`max_depth = 1`)

**Deploy**
- GitHub Pages: https://veigapunk.github.io/grok-build-config-builder/
- Vercel-ready Nitro preset (`npm run build` → `.vercel/output`)
