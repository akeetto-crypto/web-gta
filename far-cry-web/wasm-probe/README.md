# SDL3 + WebGL 2 probe

This is milestone W0 for the Far Cry browser port. It does not contain CryEngine or game assets. It verifies the SDL3/Emscripten/WebGL 2 path independently before attempting to compile the full engine.

## Requirements

- Emscripten SDK (emsdk), activated in the shell
- CMake 3.20+

## Build

From this directory:

```sh
emcmake cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build
```

The build produces `webgl2-probe.html`, `webgl2-probe.js` and `webgl2-probe.wasm`.

## Run locally

Serve the build directory over HTTP (not `file://`). For example:

```sh
python3 -m http.server 8080 --directory build
```

Open `http://localhost:8080/webgl2-probe.html`. The browser console should report a WebGL 2 / OpenGL ES 3 context and show a continuously rendered frame.

## iPhone test

Deploy the generated files to a static HTTPS host and open the HTML page in Safari on iPhone. The test passes only if the page creates a WebGL 2 context and continues rendering after the screen is rotated and Safari returns from the background.

This probe is intentionally single-threaded. Pthreads and SharedArrayBuffer are deferred until the engine's first browser boot is established.
