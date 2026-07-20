#!/bin/bash
# Bring up the ported Mandelbrot under EWC (EWC-served browser mode on :22322),
# run the Playwright specs against it, tear down.
#
#   EWC_SRC   path to the ewc APL source (default: the mandelbrot worktree).
#
# Extra args pass through to `playwright test` (e.g. a spec path, --headed).
set -uo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"      # e2e/
APP="$(cd "$HERE/.." && pwd)/source"                      # ../source (ported app)
EWC_SRC="${EWC_SRC:-/Users/nk/dev/ewc-mand/EWC}"
BL="$HERE/backend.log"

# Kill a process AND all descendants. gritt spawns sh -> dyalog; killing only
# gritt or the port-listener leaks the dyalog once its WSS thread has died (then
# lsof :22322 can't see it and it lingers as a zombie that fights for the port).
kill_tree() { local p=$1 c; for c in $(pgrep -P "$p" 2>/dev/null); do kill_tree "$c"; done; kill -9 "$p" 2>/dev/null; }
kill_all() { [ -n "${GRITT_PID:-}" ] && kill_tree "$GRITT_PID"; lsof -ti:22322 2>/dev/null | sort -u | xargs kill -9 2>/dev/null; pkill -9 -f "gritt.*ewc-mand" 2>/dev/null; }

kill_all
# SO_REUSEADDR lets a dying backend linger on :22322 and steal the next client's
# connection — wait until the port is genuinely free before starting a fresh one.
for i in $(seq 1 20); do [ -z "$(lsof -ti:22322 2>/dev/null)" ] && break; sleep 0.5; done
: > "$BL"
echo "[mandel] starting EWC backend (ewc=$EWC_SRC, app=$APP)"
gritt -l -link "$EWC_SRC" -link "mb:$APP" -e "mb.boot" > "$BL" 2>&1 &
GRITT_PID=$!
for i in $(seq 1 80); do curl -sf -o /dev/null http://localhost:22322/ 2>/dev/null && { echo "[mandel] :22322 up after $((i))x0.5s"; break; }; sleep 0.5; done

( cd "$HERE" && BROWSER_URL=http://localhost:22322 npx playwright test "$@" )
RC=$?

kill_all
echo "[mandel] torn down (exit $RC); backend log: $BL"
exit $RC
