# Far Cry browser runtime

## Current decision

Use **BottleShip 0.8.0** as the actual browser runtime. Do not rewrite CryEngine in Three.js and do not build a second engine unless BottleShip proves incompatible with the target device.

BottleShip runs x86 Windows executables in WebAssembly and reimplements Win32, Direct3D 3–9 and DirectSound on WebGPU, WebAudio and OPFS.

Upstream:
- https://github.com/jenissimo/bottleship
- https://github.com/jenissimo/bottleship/blob/v0.8.0/docs/compatibility.md
- https://github.com/jenissimo/bottleship/blob/v0.8.0/docs/releases/0.8.md

Upstream status:
- Full Far Cry (GOG edition): `playable`.
- Far Cry Demo 2 (Research): Research level playable; terrain, water and distance fog verified with an AMD adapter profile and a prebuilt shader cache.
- BottleShip 0.8 documents iOS/iPadOS 27 JIT and touch-control adaptations.

"Playable" is BottleShip's compatibility label, not a claim that the entire campaign has been completed on every device.

## Integration in this repository

The production build is implemented by `scripts/build-bottleship.sh`:

1. Install Bun if needed.
2. Clone BottleShip `v0.8.0` including the v86 submodule.
3. Patch the player base path to `/player/`.
4. Brand the empty-library screen as Far Cry Web Edition.
5. Remove the upstream catalog entries whose WGB bundles are hosted separately and are not part of this deployment.
6. Build BottleShip and copy its output to `dist/player/`.
7. Copy its root-relative public BIOS/WASM/font resources to the deployment root.
8. Generate a Far Cry-focused landing page at `/`.

The production package script is `npm run build`. Vercel is configured to build the `far-cry-web` root and publish `dist`.

A GitHub Actions workflow `.github/workflows/build-far-cry-web.yml` runs the same build and uploads the generated static site as an artifact.

## Browser requirements

BottleShip requires:
- WebGPU
- SharedArrayBuffer
- Cross-origin isolation

`vercel.json` sets:
- `Cross-Origin-Opener-Policy: same-origin`
- `Cross-Origin-Embedder-Policy: require-corp`

BottleShip uses root-relative URLs for files such as `/v86.wasm`, `/unpack-streaming.wasm`, `/dxt-kernel.wasm` and BIOS files. The build therefore copies the required `public/` assets to the site root even though the app itself is under `/player/`.

The target device is iPhone 14 running iOS 27 Safari. Actual iPhone rendering, touch controls, storage limits and suspend/resume behaviour still require a device test.

## Importing Far Cry

The deployment contains the runtime, not the commercial game.

Use `/player/` → **Add game** and import:
- A supported GOG offline installer (the setup EXE plus every matching BIN part, keeping original filenames). Product ID `1207658750` has an initial override for Windows XP, 1024 × 768 × 32-bit and 512 MB guest RAM; this profile still needs testing against the exact installer and target hardware, or
- A local BottleShip `.wgb` bundle created from an installed copy.

On iPhone, a single WGB file is the most practical transfer format. The WGB can be created on Windows with BottleShip's `tools/make-wgb.ts`, then transferred to the iPhone Files app.

Imported files and the writable game overlay are stored locally in OPFS. Browser storage quota applies; multi-gigabyte imports need substantial free storage.

## Known Far Cry rendering caveat

BottleShip's source documents that Far Cry invokes its bundled x86 `fxc.exe` to compile shader permutations. The browser runtime does not run this helper process; without a suitable precompiled shader cache, the world may render without normal shading even though menus and gameplay run.

The Research Demo 2 WGB is documented as including the engine shader cache and AMD adapter profile. Full-game graphics must be checked with the exact GOG build and its shader cache.

## Milestones

- [x] Select the existing browser runtime with full Far Cry compatibility.
- [x] Pin BottleShip 0.8.0.
- [x] Add production build script and Vercel configuration.
- [x] Add Far Cry-specific landing page and import instructions.
- [x] Add GitHub Actions build workflow.
- [x] Obtain a successful CI build artifact (GitHub Actions run 46657590979, commit `8a04f7f`).
- [ ] Deploy the integrated app to Vercel (Vercel's Hobby API deployment quota currently blocks new deployments; retry after the 24-hour limit resets).
- [ ] Verify WebGPU and SharedArrayBuffer on iPhone 14 Safari.
- [ ] Import a full Far Cry copy and test menu, levels, input, audio, saves and reload.
- [ ] Test shader cache and tune graphics/performance on iPhone.

## Legal and repository hygiene

BottleShip is Apache-2.0. This repository does not include commercial Far Cry executables, installers, WGB bundles or original game assets. Use a copy and source files you are authorized to use; do not upload them to GitHub or Vercel.
