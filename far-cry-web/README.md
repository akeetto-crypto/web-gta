# Far Cry — Web Edition

A browser-based reconstruction project for Far Cry (2004), targeting desktop browsers and iPhone 14 Safari.

## Current milestone

- Vite + TypeScript + Three.js runtime scaffold.
- CryEngine 1 resource reader through the MIT-licensed `@gmvjs/cryengine1` package.
- WebGL2 model viewer for user-selected original game resources.
- No copyrighted game archives, levels, models, textures, audio, or executable are bundled.

## Run

```sh
npm install
npm run dev
npm run build
```

## Game files

Use files from a legally obtained copy of Far Cry (2004). The browser cannot read arbitrary files from the device without the user's file-picker permission. The first loader milestone accepts individual CryEngine 1 model files (.cgf/.cga). Full level loading requires the matching level .cry and level.pak resources; the game archives are not included.

## Technical references

- https://github.com/shibisty/gmv — MIT-licensed game resource parsing library.
- https://github.com/shibisty/ext-mv — browser WebGL viewer built on that library.
- https://www.moddb.com/games/far-cry/downloads/cryengine-mod-sdk-14 — CryEngine MOD SDK mirror.

This is not yet a complete playable port. Gameplay systems (player controller, weapons, AI, missions, vehicles, save/load, audio) are subsequent milestones.