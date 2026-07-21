#!/bin/bash
# Bring up the ported Mandelbrot under EWC (browser mode), run the Playwright
# specs against it, tear down. Only ever touches ITS OWN port/process — never a
# broad `pkill dyalog`, so a manual session on another port survives.
#
#   EWC_SRC  path to the ewc APL source (default: the mandelbrot worktree).
#   PORT     port to serve on (default 22322; 2nd of mb.boot's (client port) pair).
#   CLIENT   built ewc-client dist folder (EWC.JSClientFolder; 1st of the pair).
#
# Extra args pass through to `playwright test` (e.g. a spec path, --headed).
set -uo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"      # e2e/
APP="$(cd "$HERE/.." && pwd)/source"                      # ../source (ported app)
EWC_SRC="${EWC_SRC:-/Users/nk/dev/ewc-mand/EWC}"
PORT="${PORT:-22322}"
CLIENT="${CLIENT:-/Users/nk/dev/ewc-client-mand/dist/}"
BL="$HERE/backend.log"

# Kill a process AND all descendants (gritt -> sh -> dyalog -> isolate workers),
# so init_isolates' worker dyalogs don't orphan and exhaust the pool.
kill_tree() { local p=$1 c; for c in $(pgrep -P "$p" 2>/dev/null); do kill_tree "$c"; done; kill -9 "$p" 2>/dev/null; }
# Tear down ONLY our own backend: our gritt process tree + whatever still holds
# our port. Intentionally does NOT pkill dyalog/gritt broadly.
kill_all() { [ -n "${GRITT_PID:-}" ] && kill_tree "$GRITT_PID"; lsof -ti:"$PORT" 2>/dev/null | sort -u | xargs kill -9 2>/dev/null; }

kill_all
# SO_REUSEADDR lets a dying backend linger on the port and steal the next
# client's connection — wait until it is genuinely free before starting fresh.
for i in $(seq 1 20); do [ -z "$(lsof -ti:"$PORT" 2>/dev/null)" ] && break; sleep 0.5; done
: > "$BL"
echo "[mandel] starting EWC backend on :$PORT (ewc=$EWC_SRC, app=$APP, client=$CLIENT)"
gritt -l -link "$EWC_SRC" -link "mb:$APP" -e "mb.boot '$CLIENT' $PORT" > "$BL" 2>&1 &
GRITT_PID=$!
for i in $(seq 1 80); do curl -sf -o /dev/null "http://localhost:$PORT/" 2>/dev/null && { echo "[mandel] :$PORT up after $((i))x0.5s"; break; }; sleep 0.5; done

( cd "$HERE" && BROWSER_URL="http://localhost:$PORT" npx playwright test "$@" )
RC=$?

kill_all
echo "[mandel] torn down (exit $RC); backend log: $BL"
exit $RC
