#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="/tmp/far-cry-wasm-build"
if [ -n "${RUNNER_TEMP:-}" ]; then WORK="$RUNNER_TEMP/far-cry-wasm-build"; fi
SRC="$WORK/nearchuckle"
GL4ES="$WORK/gl4es"
OUT="$ROOT/wasm-port/out"
JOBS="${JOBS:-2}"
if [ -z "${EMSDK:-}" ]; then echo "Activate Emscripten SDK first"; exit 1; fi
source "$EMSDK/emsdk_env.sh"
rm -rf "$WORK" "$OUT"
mkdir -p "$WORK" "$OUT"

git clone --filter=blob:none https://github.com/tib-kpl/nearchuckle-android-edition.git "$SRC"
git -C "$SRC" checkout --detach 711186096a35ed9a1c6c2fa61c7642b927bfafd9
git clone --filter=blob:none https://github.com/ptitSeb/gl4es.git "$GL4ES"
git -C "$GL4ES" checkout --detach 8b1a3da5d2331d0f88b70be25963182d46eed857
curl -fsSL "https://raw.githubusercontent.com/harzzn/et-web/f20d4f326082206468e13f470a2aecea720e55ed/patches/gl4es-emscripten.patch" -o "$WORK/gl4es-emscripten.patch"
git -C "$GL4ES" apply "$WORK/gl4es-emscripten.patch"

emcmake cmake -S "$GL4ES" -B "$WORK/build-gl4es" \
  -DCMAKE_BUILD_TYPE=Release -DSTATICLIB=ON -DNOX11=ON -DNOEGL=ON \
  -DNO_GBM=ON -DDEFAULT_ES=2 -DCMAKE_POSITION_INDEPENDENT_CODE=ON \
  -DCMAKE_C_FLAGS="-O3 -fPIC"
cmake --build "$WORK/build-gl4es" --parallel "$JOBS"
GL4ES_LIB="$GL4ES/lib/libGL.a"
test -f "$GL4ES_LIB"

# CrySoundSystem uses Ogg/Vorbis; OpenAL is supplied by Emscripten.
git clone --depth 1 https://github.com/xiph/ogg.git "$WORK/ogg"
emcmake cmake -S "$WORK/ogg" -B "$WORK/build-ogg" \
  -DCMAKE_BUILD_TYPE=Release -DCMAKE_INSTALL_PREFIX="$WORK/deps" \
  -DBUILD_SHARED_LIBS=OFF -DINSTALL_DOCS=OFF -DBUILD_TESTING=OFF
cmake --build "$WORK/build-ogg" --target install --parallel "$JOBS"

git clone --depth 1 https://github.com/xiph/vorbis.git "$WORK/vorbis"
emcmake cmake -S "$WORK/vorbis" -B "$WORK/build-vorbis" \
  -DCMAKE_BUILD_TYPE=Release -DCMAKE_INSTALL_PREFIX="$WORK/deps" \
  -DBUILD_SHARED_LIBS=OFF -DBUILD_TESTING=OFF \
  -DOGG_INCLUDE_DIR="$WORK/deps/include" -DOGG_LIBRARY="$WORK/deps/lib/libogg.a"
cmake --build "$WORK/build-vorbis" --target install --parallel "$JOBS"

python3 - "$SRC" <<'PY'
from pathlib import Path
import sys
root = Path(sys.argv[1])
def patch(path, old, new, label):
    p = root / path
    s = p.read_text()
    if old not in s:
        raise SystemExit(f"Patch anchor not found ({label}): {p}")
    p.write_text(s.replace(old, new, 1))

patch("CMakeLists.txt",
    "elseif (CMAKE_SIZEOF_VOID_P EQUAL 8)",
    'elseif (EMSCRIPTEN)\n    set(ARCH_TYPE "x64")\nelseif (CMAKE_SIZEOF_VOID_P EQUAL 8)',
    "wasm source selection")
patch("CMakeLists.txt",
    "elseif (NOT ANDROID)\n    add_definitions(-DLINUX -fpermissive)",
    """elseif (EMSCRIPTEN)
    add_definitions(-DLINUX -D__linux__ -D__EMSCRIPTEN__ -fpermissive)
    set(CMAKE_C_FLAGS "\${CMAKE_C_FLAGS} -pthread")
    set(CMAKE_CXX_FLAGS "\${CMAKE_CXX_FLAGS} -pthread")
    set(CMAKE_CXX_FLAGS_RELEASE "\${CMAKE_CXX_FLAGS} -O3")
    set(CMAKE_CXX_FLAGS_DEBUG "\${CMAKE_CXX_FLAGS} -D_DEBUG -g")
    set(CMAKE_SHARED_LINKER_FLAGS "\${CMAKE_SHARED_LINKER_FLAGS} -sSIDE_MODULE=2 -sASYNCIFY=1 -sPTHREADS=1 -sALLOW_MEMORY_GROWTH=1 -sMAXIMUM_MEMORY=1GB -sALLOW_TABLE_GROWTH=1")
    set(CMAKE_EXE_LINKER_FLAGS "\${CMAKE_EXE_LINKER_FLAGS} -sMAIN_MODULE=2 -sUSE_SDL=3 -sASYNCIFY=1 -sMAX_WEBGL_VERSION=2 -sMIN_WEBGL_VERSION=2 -sFULL_ES2=1 -sPTHREADS=1 -sPTHREAD_POOL_SIZE=4 -sALLOW_MEMORY_GROWTH=1 -sMAXIMUM_MEMORY=1GB -sFORCE_FILESYSTEM=1 -sALLOW_TABLE_GROWTH=1")
elseif (NOT ANDROID)
    add_definitions(-DLINUX -fpermissive)""",
    "Emscripten flags")
patch("SourceCode/CrySystem/CMakeLists.txt",
    "target_link_libraries(\${PROJECT_NAME} PRIVATE\n    \${SYSTEM_DEPS} SDL3\n)",
    """if (EMSCRIPTEN)
    target_link_libraries(\${PROJECT_NAME} PRIVATE \${SYSTEM_DEPS})
else()
    target_link_libraries(\${PROJECT_NAME} PRIVATE
        \${SYSTEM_DEPS} SDL3
    )
endif()""",
    "single SDL3 instance")
patch("SourceCode/RenderDll/XRenderOGL/CMakeLists.txt",
    "elseif (ANDROID)\n    set(SYSTEM_DEPS\n        SDL3\n        log\n        dl\n        m\n        android\n    )\nelse()",
    """elseif (ANDROID)
    set(SYSTEM_DEPS
        SDL3
        log
        dl
        m
        android
    )
elseif (EMSCRIPTEN)
    set(SYSTEM_DEPS "\${GL4ES_LIB}")
else()""",
    "GL4ES link")
patch("SourceCode/CrySoundSystem/CMakeLists.txt",
    "elseif (ANDROID)\ntarget_link_libraries(\${PROJECT_NAME} PUBLIC openal ogg vorbis vorbisfile log)\nelse()\ntarget_link_libraries(\${PROJECT_NAME} PUBLIC vorbisfile openal)\nendif()",
    """elseif (ANDROID)
target_link_libraries(\${PROJECT_NAME} PUBLIC openal ogg vorbis vorbisfile log)
elseif (EMSCRIPTEN)
target_link_libraries(\${PROJECT_NAME} PUBLIC vorbisfile vorbis ogg openal)
else()
target_link_libraries(\${PROJECT_NAME} PUBLIC vorbisfile openal)
endif()""",
    "browser audio libraries")
patch("SourceCode/FARCRY/CMakeLists.txt",
    "if (ANDROID)\n    target_link_libraries(\${PROJECT_NAME} SDL3 dl log)\nelse()\n    target_link_libraries(\${PROJECT_NAME} SDL3 dl)\nendif()",
    """if (ANDROID)
    target_link_libraries(\${PROJECT_NAME} SDL3 dl log)
elseif (EMSCRIPTEN)
    target_link_libraries(\${PROJECT_NAME} dl)
    set_target_properties(\${PROJECT_NAME} PROPERTIES SUFFIX ".html")
else()
    target_link_libraries(\${PROJECT_NAME} SDL3 dl)
endif()""",
    "browser executable")
patch("SourceCode/CryGame/Game.cpp",
    '#include "StdAfx.h"',
    '#include "StdAfx.h"\n#ifdef __EMSCRIPTEN__\n#include <emscripten.h>\n#endif',
    "Asyncify include")
patch("SourceCode/CryGame/Game.cpp",
    "\t\t\tbool bUpdate = Update();",
    "\t\t\tbool bUpdate = Update();\n#ifdef __EMSCRIPTEN__\n\t\t\temscripten_sleep(0);\n#endif",
    "browser main-loop yield")
patch("SourceCode/RenderDll/XRenderOGL/GLSystem.cpp",
    "#ifdef USE_SDL\n#ifdef _WIN32",
    '#ifdef __EMSCRIPTEN__\nextern "C" void* gl4es_GetProcAddress(const char* name);\n#endif\n\n#ifdef USE_SDL\n#ifdef _WIN32',
    "gl4es resolver declaration")
patch("SourceCode/RenderDll/XRenderOGL/GLSystem.cpp",
    """#define GET_GL_PROC(functype,funcname) \\
  static functype funcname = (functype)SDL_GL_GetProcAddress(#funcname);\\
  assert(funcname);""",
    """#ifdef __EMSCRIPTEN__
#define GET_GL_PROC(functype,funcname) \\
  static functype funcname = (functype)gl4es_GetProcAddress(#funcname);\\
  if (!funcname) funcname = (functype)SDL_GL_GetProcAddress(#funcname);\\
  assert(funcname);
#else
#define GET_GL_PROC(functype,funcname) \\
  static functype funcname = (functype)SDL_GL_GetProcAddress(#funcname);\\
  assert(funcname);
#endif""",
    "gl4es extension lookup")
PY

emcmake cmake -S "$SRC" -B "$WORK/build-farcry" \
  -DCMAKE_BUILD_TYPE=Release -DGL4ES_LIB="$GL4ES_LIB" \
  -DCMAKE_PREFIX_PATH="$WORK/deps" -DCMAKE_LIBRARY_PATH="$WORK/deps/lib" -DCMAKE_INCLUDE_PATH="$WORK/deps/include" \
  -DDISABLE_CG=ON -DDISABLE_FFMPEG=ON \
  -DCMAKE_EXPORT_COMPILE_COMMANDS=ON
cmake --build "$WORK/build-farcry" --parallel "$JOBS"

BIN="$SRC/bin/x64-Release"
mkdir -p "$OUT/engine"
find "$BIN" -maxdepth 1 -type f \( -name '*.html' -o -name '*.js' -o -name '*.wasm' -o -name '*.so' \) -exec cp -f {} "$OUT/engine/" \;
find "$OUT/engine" -maxdepth 1 -type f -printf '%f %s bytes\n' | sort
