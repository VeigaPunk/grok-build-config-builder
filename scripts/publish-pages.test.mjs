import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("publish-pages.sh", import.meta.url));

test("publishes the exact files, and pushes nothing when they are unchanged", (t) => {
  const work = mkdtempSync(join(tmpdir(), "publish-pages-"));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const remote = join(work, "remote.git");
  const site = join(work, "site");
  const git = (...args) =>
    execFileSync("git", ["--git-dir", remote, ...args], { encoding: "utf8" }).trim();
  const publish = () => spawnSync("sh", [script, site, remote], { encoding: "utf8" });
  execFileSync("git", ["init", "-q", "--bare", remote]);
  mkdirSync(join(site, "media"), { recursive: true });

  assert.equal(publish().status, 1, "refuses a site without index.html");
  assert.equal(git("branch", "--list"), "");

  writeFileSync(join(site, "index.html"), "one");
  writeFileSync(join(site, ".nojekyll"), "");
  writeFileSync(join(site, "media/a.txt"), "a");
  assert.equal(publish().status, 0);
  const first = git("rev-parse", "gh-pages");
  assert.equal(
    git("ls-tree", "-r", "--name-only", "gh-pages"),
    ".nojekyll\nindex.html\nmedia/a.txt",
  );

  assert.match(publish().stdout, /already up to date/);
  assert.equal(git("rev-parse", "gh-pages"), first);

  writeFileSync(join(site, "index.html"), "two");
  rmSync(join(site, "media"), { recursive: true });
  assert.equal(publish().status, 0);
  assert.equal(git("show", "gh-pages:index.html"), "two");
  assert.equal(git("ls-tree", "-r", "--name-only", "gh-pages"), ".nojekyll\nindex.html");
  assert.equal(git("rev-list", "--count", "gh-pages"), "1");
});
