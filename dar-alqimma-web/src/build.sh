#!/bin/sh
# يجمع src/model.js مع three في model.js: npm i three esbuild ثم sh src/build.sh
cd "$(dirname "$0")/.." && NODE_PATH="${NODE_PATH:-node_modules}" npx esbuild src/model.js --bundle --minify --format=esm --target=es2020 --outfile=model.js
