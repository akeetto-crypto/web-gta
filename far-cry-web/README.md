# Far Cry — Web Edition

Browser-based Far Cry (2004) level reconstruction project for desktop browsers and iPhone Safari.

## Current milestone

- Vite + TypeScript application.
- MIT-licensed GMV CryEngine 1 reader and WebGL2 renderer.
- Select the original game folder (desktop), multiple game files (mobile), or a ZIP bundle containing the game resources.
- Indexes the folder, opens original PAK archives, finds editor .cry levels, parses terrain heightmaps, water, static props, entities and vegetation.
- Resolves original textures from the selected game files.
- Free-fly exploration camera: keyboard/mouse on desktop, touch movement pad and drag-look on mobile.
- No copyrighted game archives, levels, models, textures, audio, or executable are bundled.

## First test: original Fort demo

See [DEMO_SETUP.md](./DEMO_SETUP.md) for verified demo download references, checksums, Windows installation steps, and the folder/ZIP layout expected by the browser viewer. The installer ZIP itself is not a ready-to-load game bundle; install it first and then select the installed demo directory.

## Run

```sh
npm install
npm run dev
npm run build
```

## Load the game

1. Use a legitimate copy of Far Cry (2004).
2. On desktop choose the Far Cry installation folder. On mobile choose the .cry level file, its matching level.pak, and the required Objects.pak / Textures PAK archives where the file picker permits multiple selection.
3. Choose a discovered .cry level and press Load Level.
4. Desktop: WASD + mouse. Mobile: drag the scene to look and use the on-screen pad to move.

The full level loader expects the .cry file and level.pak to retain their relative folder relationship, and object/texture PAK archives to be indexed. Selecting an entire game folder is the most reliable way to preserve paths. ZIP import can use more memory because nested PAK archives are copied into browser memory before parsing.

## Important status

This milestone is an original-level loader and free-fly scene explorer, not yet a complete campaign port. Player collision, weapon handling, enemy AI, mission scripting, vehicles, save/load, original sound and cutscenes are still future work. Level support depends on the selected game's resource layout and on the beta CryEngine 1 parser.

## Technical references

- https://github.com/shibisty/gmv — MIT-licensed model/level parsing and WebGL2 renderer.
- https://github.com/shibisty/ext-mv — browser viewer reference.
- https://www.moddb.com/games/far-cry/downloads/cryengine-mod-sdk-14 — CryEngine MOD SDK mirror.
