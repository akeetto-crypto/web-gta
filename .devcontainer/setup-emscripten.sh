#!/usr/bin/env bash
set -euo pipefail

sudo apt-get update
sudo apt-get install -y --no-install-recommends \
  cmake ninja-build python3 python3-pip pkg-config git curl ca-certificates \
  build-essential

EMSDK_DIR="${HOME}/emsdk"
if [ ! -d "${EMSDK_DIR}/.git" ]; then
  git clone https://github.com/emscripten-core/emsdk.git "${EMSDK_DIR}"
fi

cd "${EMSDK_DIR}"
git pull --ff-only
./emsdk install latest
./emsdk activate latest

cat >> "${HOME}/.bashrc" <<'EOF'

# Emscripten SDK for Far Cry WebAssembly work
if [ -f "$HOME/emsdk/emsdk_env.sh" ]; then
  source "$HOME/emsdk/emsdk_env.sh" >/dev/null 2>&1
fi
EOF

source "${EMSDK_DIR}/emsdk_env.sh"
echo
echo "Environment ready:"
emcc --version
cmake --version | head -n 1
ninja --version
