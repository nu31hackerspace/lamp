#!/bin/zsh
set -e
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:$HOME/Library/Android/sdk/platform-tools:$PATH"
if ! command -v node >/dev/null; then
  source "$HOME/.nvm/nvm.sh"
fi
node server.js &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
sleep 1
kill -0 "$server"
curl -fsS http://127.0.0.1:4173/sw.js >/dev/null
echo "Connect one Android phone via USB and approve USB debugging on the phone."
adb -d wait-for-device
adb -d reverse tcp:4173 tcp:4173
trap 'adb -d reverse --remove tcp:4173; kill "$server" 2>/dev/null || true' EXIT
adb -d shell am start -a android.intent.action.VIEW -d http://localhost:4173/update.html -p com.android.chrome
echo "Wait for Update complete in Chrome. Close any old lamp windows and tap Open SVITLONU31. For a first install choose Add to Home screen."
read -r '?Press Return after installation to stop the server. '
