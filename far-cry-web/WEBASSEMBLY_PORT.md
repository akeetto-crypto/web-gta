# Far Cry WebAssembly port plan

## Decision

**New priority: evaluate BottleShip first.** Its upstream compatibility matrix already lists Far Cry as playable in the browser, so it may save us from porting CryEngine ourselves. Use NearChuckle's GLES renderer as the fallback if BottleShip cannot be adapted to iPhone Safari. Keep the existing GMV/WebGL2 viewer as a separate asset-inspection tool; do not extend it into a replacement FPS engine.

Primary target: iPhone 14 Safari, with desktop browsers as the development/debug target.

## What already exists upstream

### BottleShip — new primary candidate

BottleShip is an Apache-2.0 browser runtime that executes original x86 Windows games and reimplements Win32, Direct3D 3–9 and DirectSound using WebAssembly, WebGPU and WebAudio. Its upstream compatibility matrix explicitly lists **Far Cry — playable**; its release notes also list Far Cry among titles brought into gameplay. This is the closest match to our goal because it already runs the original Windows game rather than just parsing CryEngine assets.

- https://github.com/jenissimo/bottleship
- https://github.com/jenissimo/bottleship/blob/main/docs/compatibility.md
- https://github.com/jenissimo/bottleship/releases

A third-party Far Cry page says its build uses BottleShip but labels it desktop-only. We should not assume that hosted page is the official BottleShip site or that its Far Cry build works on iPhone.

### NearChuckle — fallback candidate

The NearChuckle Android Edition repository contains a working SDL3 + OpenGL ES 3.0 renderer port:

- The GLES renderer is a separate `XRenderGLES` target.
- The GLES translation layer handles the legacy CryEngine OpenGL calls and translates ARB vertex/fragment programs to GLSL ES 3.00.
- Its upstream port plan reports Phase 0–5 complete: menus/videos, the Pier level, shader translation, framebuffer/readback, and comparison sweeps across Training, Fort, Carrier, Research, Boat, Dam and multiplayer maps.
- The Android fork adds an ARM64 build, launcher, game-folder selection and configurable touch controls.

This is substantially further along than the current GMV viewer. It is not yet a browser build.

Upstream references:
- https://github.com/Player124413/NearChuckle-android-edition
- https://github.com/Player124413/NearChuckle-android-edition/blob/main/GLES-PORT-PLAN.md
- https://github.com/emscripten-core/emscripten
- https://wiki.libsdl.org/SDL3/README-emscripten

## Browser port strategy

First test BottleShip's existing Far Cry runtime and its WebGPU requirements on iPhone 14 Safari. If mobile support is blocked by its browser/runtime assumptions, continue with the NearChuckle GLES 3.0 renderer through Emscripten, not the Android APK and not the desktop OpenGL renderer.

Expected stack:
- Emscripten / WebAssembly
- SDL3 Emscripten port
- WebGL 2 (GLES 3.0-compatible subset)
- Existing NearChuckle `XRenderGLES` renderer
- Browser-managed local game files; no original game assets committed to this repository

SDL3 has an Emscripten build path and can create an OpenGL ES 3.0 context when WebGL 2 is available. Emscripten's OpenGL documentation recommends the WebGL-compatible GLES subset.

## Main engineering blockers to test

1. **Dynamic engine modules.** CryEngine loads renderer, AI, physics, sound and other modules by shared-library name. First test Emscripten dynamic linking (`MAIN_MODULE` / `SIDE_MODULE` and `dlopen`). If module loading is too fragile, create a browser-specific static module registry and link engine modules into one WASM executable.
2. **Platform assumptions.** Audit Linux/POSIX calls, signals, threads, filesystem paths, timers and process APIs. Replace unsupported calls behind a WEB/Emscripten platform layer rather than changing gameplay code.
3. **Graphics.** Select `XRenderGLES`, request a WebGL 2 context, and verify that SDL_GL_GetProcAddress resolves the GLES functions in the browser. Remove native-driver and ANGLE-only setup paths.
4. **Audio.** OpenAL Soft and the original sound system need a browser-compatible backend. First boot with audio disabled; then port audio to SDL3/WebAudio or a compatible OpenAL Soft Emscripten build.
5. **Video playback.** Bink/FFmpeg support is not a first-boot requirement. Disable intro videos initially and restore them only after the core game loop works.
6. **Game data.** The engine expects `FCData`, `Levels`, `Profiles` and PAK archives. Add a browser import flow that stages a user-selected legal game folder/archive into a virtual filesystem. Avoid shipping game data in the app.
7. **Memory and iOS lifecycle.** Start with a low render resolution and bounded memory. Handle tab suspension, context loss, orientation changes and Safari reloads. Avoid pthreads in the first prototype.

## Milestones

### W0 — iPhone browser capability probe
- Check WebGPU adapter/device creation, WebGPU canvas presentation, `SharedArrayBuffer` and `crossOriginIsolated` in iPhone Safari.
- Test a minimal BottleShip build on iPhone 14 and desktop Chromium.
- If BottleShip's WebGPU/pthread requirements fail on iPhone, run the SDL3 + WebGL2 Emscripten probe in `wasm-probe/` as the fallback.

### W1 — Engine compile
- Build NearChuckle's `XRenderGLES` and engine modules with `emcmake`.
- Disable Android-only code and optional FFmpeg/Bink dependencies.
- Resolve compile failures in a dedicated Emscripten platform layer.

### W2 — Engine boot
- Start the engine to a blank frame or main menu.
- Resolve dynamic module loading and filesystem initialization.
- Log every missing native API and renderer entry point.

### W3 — Original level
- Load a user-provided game folder.
- Reach a playable test level with terrain, objects, vegetation, water and HUD.
- Add a browser touch overlay for movement, camera, fire, jump, crouch and interaction.

### W4 — Campaign systems
- Verify player movement/collision, weapons, AI, mission scripts, vehicles, save/load, sound and cutscenes one by one.
- Profile on iPhone 14 and tune render resolution, texture upload and memory.

## Acceptance gates

Do not call this a playable browser port until all of these are true:
- The engine boots in iPhone Safari without a native wrapper.
- A real original level renders from locally selected game files.
- Player movement, collision and camera work.
- At least one weapon can fire and damage an enemy.
- A mission can be completed and its progress saved/reloaded.

## Current status

Research and architecture decision complete. BottleShip is the first engine candidate because upstream marks Far Cry playable; iPhone compatibility is not yet verified. NearChuckle remains the WebGL2 fallback. No full game runtime has been integrated into this project yet.
