# Agent Config Builders — Titanium **v2.0.2**

Interactive config builders for **Grok Build**, **Codex Titanium**, and **OpenCode Titanium**.

> **Pinned release:** [v2.0.0](https://github.com/VeigaPunk/grok-build-config-builder/releases/tag/v2.0.0) · catalog **2.0.2** (Grok Build 1.0.67 · workflows killed)

Titanium profiles are the sensible defaults. **Grok** ships `Titanium · xbgst + livepatch ban` (always-approve, **grok-4.5**, xbgst-stack, GP/explore toggles off, **workflows killed**).

Grok 4.6 is in the catalog as an **unverified** opt-in (`Titanium · grok-4.6 (unverified)`). Titanium stays on 4.5 until the host is tested against 4.6. Workflows are not supported — generated patches always emit `[workflows] enabled = false`.


## Live

| Product | GitHub Pages | Vercel |
| --- | --- | --- |
| **Hub** | https://veigapunk.github.io/grok-build-config-builder/ | this repo |
| Grok Build | https://veigapunk.github.io/grok-build-config-builder/grok/ | https://grok-build-config-builder.vercel.app |
| Codex Titanium | https://veigapunk.github.io/grok-build-config-builder/codex/ | https://codex-titanium-config.vercel.app |
| OpenCode Titanium | https://veigapunk.github.io/grok-build-config-builder/opencode/ | https://opencode-titanium-config.vercel.app |

## Stack

- **App (Vercel):** TanStack Start + React 19 + Tailwind v4 · Nitro `vercel` preset
- **GitHub Pages:** static multi-product hub in `pages-multi/`
- **Schemas:** pure field catalogs for Grok / Codex / OpenCode under `pages-multi/static/schemas/`, read by both sites
- **Generator:** `pages-multi/static/generate.js` builds every config, env, launch and Markdown output for both sites

## Run

```bash
npm ci
sh startup.sh         # background dev server on :8080 (PORT=… to change), log in .cache/startup.log
# or
npm run dev           # foreground, 0.0.0.0:8080
```

```bash
npm run build      # Vercel output in .vercel/output
npm test           # every preset and output of the generator
npm run check      # typecheck, lint, test and build, as in CI
```

`lru-cache` is in `devDependencies` only so that `npm ci` accepts the lockfile on both
npm 10 (Node 22) and npm 11 (Node 24).

## Layout

```
src/                  # React hub + product builders
pages-multi/          # Static multi-product site (GitHub Pages)
  static/schemas/     # Grok / Codex / OpenCode schemas
  static/generate.js  # Patch generator shared by both sites
scripts/              # Generator checks, migrations, browser smoke
vercel-*/, rust-server/  # Seven frozen files that the deployed Codex and OpenCode Vercel
                      # pages load through jsDelivr; delete once those are redeployed
CHANGELOG.md          # Version history
```

## License

MIT
