#!/bin/sh
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)
cd "$ROOT/tools/advent"
cargo run --release --bin search_index
# WASM is optional; ordinary public-site builds use the dependency-free JS fallback.
if command -v wasm-pack >/dev/null 2>&1 && rustup target list --installed 2>/dev/null | grep -qx wasm32-unknown-unknown; then
  wasm-pack build search-wasm --target web --release --out-dir ../../public/mp-directory/search-wasm
else
  echo 'WASM toolchain unavailable; using search-filter.js fallback' >&2
fi
