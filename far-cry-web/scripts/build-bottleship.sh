#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORK="${TMPDIR:-/tmp}/far-cry-bottleship"
REF="${BOTTLESHIP_REF:-v0.8.0}"

echo "[far-cry-web] Preparing BottleShip ${REF}"

if ! command -v bun >/dev/null 2>&1; then
  echo "[far-cry-web] Installing Bun"
  curl -fsSL https://bun.sh/install | bash
  export BUN_INSTALL="${HOME}/.bun"
  export PATH="${BUN_INSTALL}/bin:${PATH}"
fi

if [ -d "${WORK}/.git" ]; then
  rm -rf "${WORK}"
fi

git clone --depth 1 --branch "${REF}" --recurse-submodules https://github.com/jenissimo/bottleship.git "${WORK}"

cd "${WORK}"

# Build the player under /player/ so the Far Cry landing page can live at the site root.
node --input-type=module <<'NODE'
  import fs from "node:fs";
  const configPath = "vite.config.ts";
  let config = fs.readFileSync(configPath, "utf8");
  const marker = "export default defineConfig({";
  if (!config.includes(marker)) throw new Error("BottleShip Vite config marker not found");
  config = config.replace(marker, marker + "\n  base: \"/player/\",");
  fs.writeFileSync(configPath, config);

  const htmlPath = "index.html";
  let html = fs.readFileSync(htmlPath, "utf8");
  html = html.replace("<title>BottleShip</title>", "<title>Far Cry — Web Edition</title>");
  html = html.replace('content="BottleShip" />', 'content="Far Cry" />');
  const htmlLines = html.split("\n");
  const keptLines = [];
  for (let i = 0; i < htmlLines.length; i++) {
    const line = htmlLines[i];
    if (line.includes("fonts.googleapis.com") || line.includes("fonts.gstatic.com")) {
      if (line.trim().startsWith('href="')) {
        if (keptLines.at(-1)?.trim() === "<link") keptLines.pop();
        while (i < htmlLines.length && htmlLines[i].trim() !== "/>") i++;
      }
      continue;
    }
    keptLines.push(line);
  }
  html = keptLines.join("\n");
  fs.writeFileSync(htmlPath, html);

  const screenPath = "src/library/GameSelectScreen.tsx";
  let screen = fs.readFileSync(screenPath, "utf8");
  const replacements = [
    ["Bottle<b>Ship</b>", "FAR <b>CRY</b>"],
    ["Run classic Windows games in your browser.", "Original Far Cry · powered by BottleShip"],
    ["Turn classic Windows games into browser-playable packages.", "Play the original Far Cry in your browser."],
    ["Drop a GOG installer, a folder, a ZIP, or a .wgb file. BottleShip runs it locally with", "Import your own Far Cry GOG offline installer or a .wgb bundle. The game is processed locally with"],
    ["WebAssembly + WebGPU — nothing is uploaded.", "WebAssembly + WebGPU; nothing is uploaded."],
    ["+ Add your first game", "+ Import Far Cry"]
  ];
  for (const [before, after] of replacements) {
    if (!screen.includes(before)) throw new Error("BottleShip UI patch target not found: " + before.slice(0, 60));
    screen = screen.replace(before, after);
  }
  fs.writeFileSync(screenPath, screen);

  const overridesPath = "public/gog-overrides.json";
  const overrides = JSON.parse(fs.readFileSync(overridesPath, "utf8"));
  overrides["1207658750"] = {
    comment: "Far Cry GOG (product 1207658750): initial web profile; verify on target device",
    manifest: {
      emulator: {
        osVersion: { major: 5, minor: 1, build: 2600, platformId: 2 },
        screenResolution: { width: 1024, height: 768, bpp: 32 },
        memory: { ram: 536870912 }
      }
    }
  };
  fs.writeFileSync(overridesPath, JSON.stringify(overrides, null, 2) + "\n");

  const manifestPath = "public/manifest.webmanifest";
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  manifest.name = "Far Cry Web Edition";
  manifest.short_name = "Far Cry";
  manifest.description = "Play Far Cry in your browser";
  manifest.start_url = "/player/";
  manifest.scope = "/player/";
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
NODE

# The upstream public demo bundles are hosted separately by BottleShip.
# Do not show broken /apps/*.wgb links on this self-hosted static build.
cat > public/games-catalog.json <<'CATALOG'
[
  {
    "id": "far-cry-research-demo-2",
    "name": "Far Cry Research Demo #2",
    "subtitle": "Официальная демоверсия · 2004",
    "wgbUrl": "https://9coyrts3rj9epo5c.public.blob.vercel-storage.com/farcry/far-cry-research-demo.wgb",
    "description": "Исследовательская локация Research. Оригинальная демоверсия Far Cry от Crytek.",
    "year": "2004",
    "genre": "FPS",
    "coverUrl": "",
    "os": "Windows XP",
    "render": "Direct3D 9",
    "status": "ready",
    "enabled": true,
    "io": { "mode": "stream" }
  }
]
CATALOG

bun install --frozen-lockfile
bun run build
cd "${ROOT}"
bun run build:native
cd "${WORK}"

rm -rf "${ROOT}/dist"
mkdir -p "${ROOT}/dist/player" "${ROOT}/dist/native"
cp -R dist/. "${ROOT}/dist/player/"
cp "${ROOT}/dist-native/native.html" "${ROOT}/dist/native/index.html"
cp -R "${ROOT}/dist-native/assets" "${ROOT}/dist/native/assets"
# BottleShip deliberately uses origin-root URLs for BIOS, WASM kernels, fonts and
# the deployment/catalog JSON. Copy public assets to the origin root as well as /player.
cp -R public/. "${ROOT}/dist/"
if [ -f public/deployment.json ]; then
  cp public/deployment.json "${ROOT}/dist/deployment.json"
fi

cat > "${ROOT}/dist/index.html" <<'HTML'
<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="theme-color" content="#071019">
  <meta name="description" content="Far Cry 1 в браузере на iPhone и компьютере. Локальный запуск оригинальной игры через BottleShip.">
  <title>Far Cry — Web Edition</title>
  <style>
    :root{color-scheme:dark;font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:#071019;color:#edf4f7}
    *{box-sizing:border-box}
    body{margin:0;min-height:100svh;background:radial-gradient(ellipse at 75% 15%,#174b50 0,transparent 36%),linear-gradient(155deg,#071019 0%,#0b1c22 52%,#081116 100%)}
    main{max-width:920px;margin:auto;padding:clamp(22px,6vw,64px) clamp(18px,5vw,36px) 36px}
    .eyebrow{font-size:11px;letter-spacing:.22em;color:#9eb4b6}
    h1{font-size:clamp(42px,9vw,82px);line-height:.92;letter-spacing:-.055em;margin:18px 0 16px}
    h1 span{display:block;color:#9ac8b5}
    .lead{max-width:600px;color:#b8c8cb;line-height:1.65;font-size:16px}
    .actions{display:flex;flex-wrap:wrap;gap:12px;margin:28px 0}
    a.button{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:0 22px;border-radius:8px;text-decoration:none;font-weight:750;letter-spacing:.04em}
    .primary{background:#b4d7c6;color:#071019}
    .secondary{border:1px solid #496269;color:#e5f0ef}
    .panel{border:1px solid #29444a;background:#0b171dcc;border-radius:14px;padding:20px;margin-top:24px}
    h2{font-size:18px;margin:0 0 12px}
    ol{padding-left:22px;margin:0;color:#bdcccf;line-height:1.7}
    li+li{margin-top:7px}
    .note{font-size:13px;color:#90a6aa;line-height:1.6;margin:14px 0 0}
    .specs{display:flex;gap:8px;flex-wrap:wrap;margin-top:20px}
    .specs span{border:1px solid #2d4a50;border-radius:999px;padding:7px 11px;font-size:11px;color:#b7cbca}
    footer{margin-top:32px;font-size:12px;color:#728b90;line-height:1.6}
    @media(max-width:520px){.actions{display:grid}.actions a{width:100%}}
  </style>
</head>
<body>
  <main>
    <div class="eyebrow">BROWSER NATIVE · WEBGL / THREE.JS</div>
    <h1>FAR CRY <span>WEB EDITION</span></h1>
    <p class="lead">Нативный браузерный прототип Far Cry Research. Мир строится непосредственно в WebGL, а игровые ресурсы читаются частями из Vercel Blob и сохраняются в кэше устройства.</p>
    <div class="actions">
      <a class="button primary" href="/native/">ОТКРЫТЬ НОВЫЙ БРАУЗЕРНЫЙ ДВИЖОК</a>
      <a class="button secondary" href="/player/?game=far-cry-research-demo-2">СТАРАЯ ВЕРСИЯ · ЭМУЛЯТОР</a>
    </div>
    <section class="panel">
      <h2>Текущий этап разработки</h2>
      <ol>
        <li>Добавлены оригинальные модели CryEngine 1: пальмы, банановые деревья, кусты, трава и скалы. Их размещение рассчитывается по высоте и уклону рельефа.</li>
        <li>Данные берутся из оригинального демоархива выборочными HTTP Range-запросами.</li>
        <li>Полученные фрагменты остаются в локальном кэше браузера.</li>
        <li>Следующий этап — точные позиции декора из редакторских данных, коллизии, физика, оружие, противники и миссия.</li>
      </ol>
      <p class="note">Это пока не полная игровая версия: размещение растительности пока процедурное, а не восстановленное из исходной сцены редактора. Также ещё не реализованы коллизии, физика, оружие, противники, миссии и звук. BottleShip оставлен как резервный вариант запуска оригинального Windows-билда.</p>
    </section>
    <section class="panel">
      <h2>Совместимость и ограничения</h2>
      <p class="note">Новый прототип использует WebGL и Three.js, не запускает Windows-эмулятор и не загружает весь архив целиком. На iPhone используется сенсорное управление; на компьютере — WASD и мышь.</p>
      <div class="specs"><span>iPhone Safari · iOS 27</span><span>WebGL</span><span>Three.js</span><span>HTTP Range</span><span>Локальный кэш</span><span>Сенсорное управление</span></div>
    </section>
    <footer>Far Cry и её игровые ресурсы принадлежат правообладателям. Демоверсия используется с разрешения правообладателя. BottleShip доступен как резервный вариант.</footer>
  </main>
</body>
</html>
HTML

# Cloudflare Pages requires this file in the final output directory.
# These headers are essential for SharedArrayBuffer and the BottleShip runtime.
cat > "${ROOT}/dist/_headers" <<'HEADERS'
/*
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Embedder-Policy: require-corp
HEADERS

echo "[far-cry-web] Cloudflare Pages headers written to ${ROOT}/dist/_headers"
echo "[far-cry-web] BottleShip player and Far Cry landing page built into ${ROOT}/dist"
