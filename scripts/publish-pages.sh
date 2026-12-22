#!/bin/sh
# Publish a directory as the only commit of the gh-pages branch.
# Pushes nothing when gh-pages already holds exactly these files.
# Usage: sh scripts/publish-pages.sh <dir> <remote-url>
set -eu
dir=$1
remote=$2
if [ ! -s "$dir/index.html" ]; then
  echo "publish-pages: $dir/index.html is missing or empty; nothing was published" >&2
  exit 1
fi

# A throwaway repository outside the checkout, so no .git ends up in the site.
GIT_DIR=$(mktemp -d)
export GIT_DIR
trap 'rm -rf "$GIT_DIR"' EXIT
git init -q -b gh-pages
git --work-tree="$dir" add -A --force
tree=$(git write-tree)

if git fetch -q --depth 1 "$remote" gh-pages 2>/dev/null &&
  [ "$(git rev-parse 'FETCH_HEAD^{tree}')" = "$tree" ]; then
  echo "publish-pages: gh-pages already up to date ($tree)"
  exit 0
fi
commit=$(git -c user.name="github-actions[bot]" \
  -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
  commit-tree "$tree" -m "deploy: ${GITHUB_SHA:-local}")
git push -q --force "$remote" "$commit:refs/heads/gh-pages"
echo "publish-pages: published $commit ($tree)"
