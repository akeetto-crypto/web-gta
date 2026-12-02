# Far Cry WebAssembly experiment

Isolated experiment. It does not change the production BottleShip player or Vercel deployment.

## Candidate runtime

Use the NearChuckle Android/Linux port of CryEngine 1 with SDL3, Emscripten, gl4es and WebGL2. Pinned inputs:
- NearChuckle Android port: `711186096a35ed9a1c6c2fa61c7642b927bfafd9`
- gl4es: `8b1a3da5d2331d0f88b70be25963182d46eed857`
- WebGL compatibility patch from ET: Legacy Web: `f20d4f326082206468e13f470a2aecea720e55ed`

Emscripten provides OpenAL backed by Web Audio. The original blocking game loop is adapted to yield to the browser. This is a feasibility build, not a working browser game yet.

## Build

Run the GitHub Actions workflow `Far Cry WebAssembly experiment`, or locally after activating Emscripten:

```bash
bash far-cry-web/scripts/build-nearchuckle-wasm.sh
```

Artifacts are written to `far-cry-web/wasm-port/out/engine`.

## Remaining work

1. Resolve remaining platform-specific code and validate WebGL2 rendering.
2. Load Research Demo assets automatically. The hosted WGB is ZIP-compatible and supports HTTP Range, but CryPak expects synchronous reads; a sparse/range-backed browser VFS still needs to be implemented.
3. Persist fetched chunks in OPFS/IndexedDB so subsequent visits reuse them.
4. Add iPhone touch controls, browser audio-unlock handling, saves and suspend/resume support.
5. Test on iPhone 14 Safari. Desktop CI cannot validate iOS performance or memory limits.

The production `/player/` remains unchanged until the experimental runtime boots the actual Research level reliably.