# CryEngine WebAssembly CI experiment

This branch exists only to run the isolated Emscripten build job against the pinned NearChuckle CryEngine 1 source revision.

The workflow checks whether the upstream Android/Linux CMake project can be configured and compiled for WebAssembly. It is intentionally not connected to the Vercel production branch and does not publish engine binaries.

The CI runner uses its preinstalled CMake/Ninja toolchain and installs only the pinned Emscripten SDK. The engine source is checked out directly; the unrelated, large Vercel application repository is not cloned into the runner.

A successful native-source compile is only an intermediate milestone. The WebAssembly renderer, SDL3 integration, browser file system/PAK streaming, and scene boot still need separate implementation and runtime verification.
