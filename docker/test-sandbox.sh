#!/bin/sh
# Runs the sandbox tests in the runner image, with the same restrictions as docker-compose.yml.
# Give the path of a Windows engine to also check that it plays:
#   npm run test:sandbox -- path/to/stockfish.exe
set -e
if [ -n "$1" ]; then
  engine=$(cd "$(dirname "$1")" && (pwd -W 2>/dev/null || pwd))/$(basename "$1")
  set -- -v "$engine://engine.exe:ro"
fi
docker build -q -f runner/Dockerfile --target test -t botgambit-runner-test .
docker run --rm --network none --read-only "$@" \
  --tmpfs //root --tmpfs //app/node_modules/.vitest --tmpfs //app/node_modules/.vite \
  --tmpfs //work:exec,mode=755,size=768m --tmpfs //tmp:exec,mode=1777,size=768m \
  --cap-drop ALL --cap-add SETUID --cap-add SETGID --cap-add CHOWN --cap-add DAC_OVERRIDE --cap-add KILL \
  --security-opt no-new-privileges --pids-limit 512 --memory 3g \
  -e RUNNER_TOKEN=secret-for-the-sandbox-test botgambit-runner-test
