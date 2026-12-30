#!/bin/zsh -l
# Double-click in Finder: installs what is missing, starts the server and opens the page.
cd "$(dirname "$0")" || exit 1
url="http://localhost:${PORT:-4300}"
if curl -s -m 2 "$url/api/info" | grep -q '"samples"'; then
  open "$url"
  exit 0
fi
if [[ ! -d src/review-service/node_modules || ! -d src/gateway/node_modules || ! -d src/web/node_modules ]]; then
  npm run setup || { echo "Installation failed."; exit 1; }
fi
( for _ in {1..60}; do curl -s -m 1 "$url/api/info" >/dev/null && { open "$url"; break; }; sleep 1; done ) &
npm run demo
