#!/usr/bin/env bash
# Builds the one-file demo preview (dist-web/preview.html).
# Route code splitting is turned off only for this build, by editing app.json and
# putting it back, so the app's runtime fingerprint (and over-the-air updates) stay the same.
set -euo pipefail
cd "$(dirname "$0")/.."
cp app.json app.json.bak
trap 'mv app.json.bak app.json' EXIT
node -e '
const fs=require("fs");const a=JSON.parse(fs.readFileSync("app.json","utf8"));
a.expo.plugins=a.expo.plugins.map(p=>p==="expo-router"?["expo-router",{asyncRoutes:false}]:p);
fs.writeFileSync("app.json",JSON.stringify(a,null,2));'
rm -rf dist-web
EXPO_PUBLIC_SUPABASE_URL= EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY= npx expo export --platform web --output-dir dist-web
python3 scripts/web-preview.py dist-web dist-web/preview.html
