#!/usr/bin/env bash
# Builds and deploys Tablazo to Netlify from Linux (WSL).
#
# Netlify's Next.js adapter cannot bundle the app on Windows, and sharp must
# ship its Linux binary, so `npm run deploy` (scripts/netlify.mjs) runs this
# script inside WSL Ubuntu. It copies the repository's tracked and
# non-ignored files to a Linux folder, installs dependencies there, and runs
# netlify-cli. The Netlify login and the site link are kept in WSL and
# mirrored back to `.netlify/state.json` in the Windows checkout.
#
# Usage: scripts/netlify-wsl.sh <repo-path-in-wsl> <login|logout|switch|status|create|link|env|build|deploy|preview> [args...]
set -euo pipefail

# Use the Linux node/npm, never the Windows ones exposed through /mnt/c.
PATH="$(printf '%s' "$PATH" | tr ':' '\n' | grep -v '^/mnt/' | paste -sd: -)"
export PATH
export NVM_DIR="$HOME/.nvm"
if [ -s "$NVM_DIR/nvm.sh" ]; then
  # shellcheck disable=SC1091
  . "$NVM_DIR/nvm.sh" >/dev/null
  nvm use 22 >/dev/null
fi
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
  echo "Node.js 22 is missing in WSL. See docs/CLOUD_SETUP.md, Part 0." >&2
  exit 1
fi

SRC="$1"
CMD="$2"
shift 2
BUILD_DIR="$HOME/.tablazo-build"
NETLIFY="npx --yes netlify-cli@27"
# The checkout lives on the Windows drive and belongs to another owner.
GIT="git -c safe.directory=*"

mkdir -p "$BUILD_DIR"

sync_sources() {
  echo "→ Copying sources to $BUILD_DIR"
  (cd "$SRC" && $GIT ls-files -co --exclude-standard -z) |
    rsync -a --delete --from0 --files-from=- \
      --exclude node_modules --exclude .next --exclude .netlify \
      "$SRC/" "$BUILD_DIR/"
  # rsync --files-from does not delete files removed from git; prune them.
  (cd "$SRC" && $GIT ls-files -co --exclude-standard) | sort > "$BUILD_DIR/.tablazo-files"
  (cd "$BUILD_DIR" && find . -path ./node_modules -prune -o -path ./.next -prune \
      -o -path ./.netlify -prune -o -type f -print | sed 's|^\./||' | sort) |
    comm -23 - "$BUILD_DIR/.tablazo-files" |
    { grep -v '^\.tablazo-files$' || true; } | (cd "$BUILD_DIR" && xargs -r rm -f)
  rm -f "$BUILD_DIR/.tablazo-files"
}

link_state() {
  mkdir -p "$BUILD_DIR/.netlify" "$SRC/.netlify"
  if [ -f "$SRC/.netlify/state.json" ] && [ ! -f "$BUILD_DIR/.netlify/state.json" ]; then
    cp "$SRC/.netlify/state.json" "$BUILD_DIR/.netlify/state.json"
  fi
}

save_state() {
  if [ -f "$BUILD_DIR/.netlify/state.json" ]; then
    cp "$BUILD_DIR/.netlify/state.json" "$SRC/.netlify/state.json"
  fi
}

cd "$BUILD_DIR"
case "$CMD" in
  login|logout|switch|status)
    # Account management. `switch` picks (or logs in to) another Netlify account.
    link_state
    $NETLIFY "$CMD" "$@"
    ;;
  create)
    # Creates the Netlify site (default name "tablazo" -> tablazo.netlify.app) and
    # links this checkout to it.
    link_state
    $NETLIFY sites:create --name "${1:-tablazo}"
    save_state
    ;;
  link)
    # Links this checkout to an existing Netlify site.
    link_state
    $NETLIFY link "$@"
    save_state
    ;;
  env)
    link_state
    $NETLIFY env:"$@"
    ;;
  build)
    # Local Linux build only, for checking that Netlify can bundle the app.
    sync_sources
    npm ci --no-audit --no-fund
    $NETLIFY build --offline "$@"
    ;;
  deploy|preview)
    sync_sources
    link_state
    echo "→ Installing dependencies (Linux)"
    npm ci --no-audit --no-fund
    if [ "$CMD" = deploy ]; then
      $NETLIFY deploy --build --prod "$@"
    else
      $NETLIFY deploy --build "$@"
    fi
    save_state
    ;;
  *)
    echo "Unknown command: $CMD" >&2
    exit 2
    ;;
esac
