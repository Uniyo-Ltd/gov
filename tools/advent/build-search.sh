#!/bin/sh
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)
cd "$ROOT"
cargo run --release --manifest-path tools/advent/Cargo.toml --bin search_index
if [ -x node_modules/.bin/esbuild ]; then
  node_modules/.bin/esbuild public/mp-directory/search-filter.ts --format=esm --target=es2020 --outfile=public/mp-directory/search-filter.js
fi
WASM_PACK=${WASM_PACK:-$(command -v wasm-pack || true)}
if [ -n "$WASM_PACK" ]; then
  "$WASM_PACK" build tools/advent/search-wasm --target web --release --out-dir "$ROOT/public/mp-directory/search-wasm"
  rm -f "$ROOT/public/mp-directory/search-wasm/.gitignore"
else
  echo 'wasm-pack unavailable; keeping the checked-in WASM package and JS fallback' >&2
fi
