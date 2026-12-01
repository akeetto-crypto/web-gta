# Far Cry — Web Edition

Browser build of the original Far Cry (2004), based on BottleShip 0.8.0.

## Runtime

The production build downloads and builds the pinned upstream BottleShip release at build time:

- Upstream: https://github.com/jenissimo/bottleship
- Pinned version: `v0.8.0`
- Upstream license: Apache-2.0
- Runtime: x86 emulation in WebAssembly, Win32/Direct3D 9 HLE, WebGPU, WebAudio, OPFS
- Mobile: BottleShip 0.8 documents iOS/iPadOS 27 JIT and touch-control support

BottleShip's compatibility list marks the full Far Cry as `playable`. The original Far Cry Research Demo 2 is also listed separately; its Research level has been checked with terrain, water and distance fog. The compatibility label means the game reaches gameplay, not that every mission and every device has been independently tested.

Upstream compatibility notes:
- https://github.com/jenissimo/bottleship/blob/v0.8.0/docs/compatibility.md
- https://github.com/jenissimo/bottleship/blob/v0.8.0/docs/releases/0.8.md

## Build

Vercel uses `npm run build`, which runs `scripts/build-bottleship.sh`.

The script:
1. Installs Bun if it is not already available.
2. Clones BottleShip `v0.8.0` including its v86 submodule.
3. Builds the player under `/player/`.
4. Removes the upstream public-game catalog because the WGB demo bundles are hosted separately and are not included in this repository.
5. Copies the required public runtime assets to the site root (BottleShip uses root-relative URLs for BIOS and WASM resources).
6. Creates a Far Cry landing page at `/`.

To override the upstream version for a controlled test, set `BOTTLESHIP_REF` before running the build.

## Deploy requirements

The site must send:

- `Cross-Origin-Opener-Policy: same-origin`
- `Cross-Origin-Embedder-Policy: require-corp`

These headers are configured in `vercel.json` and are required for SharedArrayBuffer. The static host must serve WASM assets with appropriate MIME types. The original game files are not included in the repository or deployment.

## Import the full game

Open the player at `/player/` and choose **Add game**. The GOG product ID `1207658750` has an initial override profile: Windows XP, 1024 × 768 × 32-bit and 512 MB guest RAM. This is a starting configuration and still needs testing against the exact installer and iPhone hardware.

Supported inputs:

- A supported GOG offline installer (select the setup EXE and every matching BIN part together, preserving their filenames).
- A BottleShip `.wgb` bundle created from an installed copy of the game.

For an iPhone, a single WGB file is the most practical way to transfer an installed Windows game. Create the bundle on the Windows PC with BottleShip's `tools/make-wgb.ts`, then move the WGB to the iPhone's Files app and import it in Safari.

BottleShip stores the imported game and writable save overlay locally in OPFS. Browser storage quota applies; leave substantial free storage before importing a multi-gigabyte game.

## Known caveat

BottleShip's source documents a Far Cry shader-compilation limitation: the game invokes its bundled x86 `fxc.exe` to compile shader permutations, while the browser runtime does not run that helper process. Without a suitable precompiled shader cache, the world can render without its normal shading even though the menus and gameplay run. The public Research Demo 2 bundle is documented as including a shader cache and AMD adapter profile. Full-game graphics therefore need a real-device test with the exact game build and its shader cache.

## Security and assets

- No commercial game files, installers, WGB bundles, or original Far Cry assets are committed here.
- User-selected files are processed locally by BottleShip.
- Do not upload game data to GitHub or Vercel.
