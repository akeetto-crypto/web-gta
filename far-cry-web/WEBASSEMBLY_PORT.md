# Far Cry WebAssembly port plan

## Decision

Use the NearChuckle CryEngine 1 port as the native engine base. Keep the existing GMV/WebGL2 viewer as a separate fallback and asset-inspection tool; do not extend it into a replacement FPS engine.

Primary target: iPhone 14 Safari, with desktop browsers as the development/debug target.

## What already exists upstream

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

Target the existing GLES 3.0 renderer through Emscripten, not the Android APK and not the desktop OpenGL renderer.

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

### W0 — Emscripten viability probe
- Build a tiny SDL3 + WebGL2 test page using the current Emscripten SDK.
- Confirm WebGL2 context creation and frame presentation in desktop Safari/Chrome and iPhone Safari.
- Confirm the deployed Vite app can serve the generated `.wasm`, `.js` and `.data` files with correct MIME types.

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

Research and architecture decision complete. No WebAssembly engine build has been produced yet. The current GMV viewer remains the only browser implementation until W0/W1 are built and tested.
