import { createRegistry, ViewerSession } from '@gmvjs/core';
import farcry from '@gmvjs/cryengine1/farcry';
import { ModelViewer } from '@gmvjs/renderer';
import type { Archive, ArchiveEntry, BlobFile, Model } from '@gmvjs/core/types';
import './style.css';

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <main class="shell">
    <header class="topbar"><div class="brand"><span class="mark">FC</span><div><strong>FAR CRY</strong><small>WEB EDITION · 2004</small></div></div><span class="status" id="status">ENGINE READY</span></header>
    <section class="viewport" id="viewport">
      <canvas id="scene" aria-label="Far Cry level viewport"></canvas>
      <div class="hud"><div class="crosshair"></div><div class="hint" id="hint">СНАЧАЛА ЗАГРУЗИТЕ ПАПКУ ИГРЫ</div><div class="level-info" id="levelInfo"></div></div>
      <div class="loading hidden" id="loading"><span class="spinner"></span><span id="loadingText">Подготовка ресурсов…</span></div>
      <div class="touch-pad hidden" id="touchPad"><div class="dpad"><button data-move="forward">▲</button><div><button data-move="left">◀</button><button data-move="back">▼</button><button data-move="right">▶</button></div></div><button class="run" data-move="run">БЕГ</button></div>
    </section>
    <section class="panel">
      <div class="panel-head"><div><small class="eyebrow">ИГРОВОЙ МИР · ЭТАП 1</small><h1>Загрузка оригинального уровня</h1></div><span class="chip">CRYENGINE 1</span></div>
      <p>Первый тест — оригинальная демоверсия Far Cry, миссия Fort. <a href="https://www.moddb.com/games/far-cry/downloads/far-cry-demo-1" target="_blank" rel="noreferrer">Скачать демо (около 497 МБ)</a>. Сначала установите её на Windows, затем выберите папку установленной демоверсии: загрузчик найдёт .cry-уровень, PAK-архивы и соберёт сцену.</p>
      <div class="actions"><label class="file-button primary" for="folder">ВЫБРАТЬ ПАПКУ FAR CRY</label><label class="file-button secondary" for="files">ВЫБРАТЬ ФАЙЛЫ ВРУЧНУЮ</label></div>
      <input id="folder" type="file" webkitdirectory directory multiple /><input id="files" type="file" multiple accept=".zip,.cry,.pak,.cgf,.cga,.caf,.cal,.dds,.xml,.lyr" />
      <div class="selection hidden" id="levelChooser"><label for="levelSelect">НАЙДЕННЫЕ УРОВНИ</label><select id="levelSelect"></select><button class="load-button" id="loadLevel">ЗАГРУЗИТЬ УРОВЕНЬ</button></div>
      <div class="progress-wrap hidden" id="progressWrap"><div class="progress-track"><div id="progressBar"></div></div><span id="progressText"></span></div>
      <div class="file-list" id="fileList">Игровые файлы не выбраны</div>
      <div class="footnote">Ресурсы остаются в браузере и не отправляются на сервер. Используйте файлы собственной легальной копии игры. На iPhone можно загрузить ZIP-пакет с ресурсами или выбрать файлы вручную; для полной сцены нужны .cry, level.pak и архивы Objects/Textures.</div>
      <div class="engine-info">Используется специализированный WebGL2-рендерер GMV с поддержкой форматов CryEngine 1.</div>
      <p class="engine-info"><a href="/farcry-capability-check.html">Проверить поддержку WebGPU на iPhone</a> — тест для следующего этапа браузерного порта.</p>
    </section>
  </main>`;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const statusEl = $('status'), hintEl = $('hint'), loadingEl = $('loading'), loadingText = $('loadingText');
const fileList = $('fileList'), canvas = $('scene') as HTMLCanvasElement;
const progressWrap = $('progressWrap'), progressBar = $('progressBar') as HTMLDivElement, progressText = $('progressText');
const levelChooser = $('levelChooser'), levelSelect = $('levelSelect') as HTMLSelectElement, touchPad = $('touchPad');
const registry = createRegistry([farcry.engine]);
const session = new ViewerSession(registry, 'farcry');
const viewer = new ModelViewer(canvas);
viewer.options.grid = false;
viewer.start();

let levelSources: Array<{ archive: Archive; entry: ArchiveEntry }> = [];
let currentModel: Model | null = null;
let lastFrame = performance.now();
const held = new Set<string>();

function setStatus(text: string, error = false) { statusEl.textContent = text; statusEl.classList.toggle('error', error); }
function busy(text: string) { loadingText.textContent = text; loadingEl.classList.remove('hidden'); }
function done() { loadingEl.classList.add('hidden'); }
function setProgress(text: string, n?: number, total?: number) {
  progressWrap.classList.remove('hidden');
  progressText.textContent = total ? `${text} · ${n ?? 0}/${total}` : text;
  progressBar.style.width = total ? `${Math.min(100, (n ?? 0) / total * 100)}%` : '100%';
}
session.on('progress', (p) => { if (!p) { progressWrap.classList.add('hidden'); return; } setProgress(p.text, p.done, p.total); });
session.on('status', (s) => setStatus(s.text, s.error));

function showLevels(archives: Archive[]) {
  levelSources = archives.flatMap((archive) => archive.entries.filter((entry) => /\.cry$/i.test(entry.path)).map((entry) => ({ archive, entry })));
  levelSources.sort((x,y) => x.entry.path.localeCompare(y.entry.path));
  levelSelect.innerHTML = '';
  levelSources.forEach(({archive, entry}, index) => {
    const option = document.createElement('option');
    option.value = String(index);
    option.textContent = `${entry.path} · ${archive.name}`;
    levelSelect.append(option);
  });
  levelChooser.classList.toggle('hidden', levelSources.length === 0);
  if (!levelSources.length) { hintEl.textContent = 'ФАЙЛЫ ЗАГРУЖЕНЫ, НО .CRY УРОВЕНЬ НЕ НАЙДЕН'; setStatus('LEVEL NOT FOUND', true); }
  else { hintEl.textContent = `НАЙДЕНО УРОВНЕЙ: ${levelSources.length}`; setStatus(`FOUND ${levelSources.length} LEVEL(S)`); }
}
async function ingestFiles(input: FileList | File[]) {
  const files = Array.from(input) as BlobFile[];
  if (!files.length) return;
  fileList.textContent = `${files.length.toLocaleString('ru')} файлов · ${(files.reduce((n,f)=>n+f.size,0)/1024/1024).toFixed(1)} МБ`;
  busy('Индексация игровых файлов…');
  try {
    const zipFiles = files.filter((f) => /\.zip$/i.test(f.name));
    const looseFiles = files.filter((f) => !zipFiles.includes(f));
    if (looseFiles.length) await session.addFolderAsync(looseFiles);
    if (zipFiles.length) {
      busy(`Открытие ZIP-пакетов: ${zipFiles.length}…`);
      await session.addArchives(zipFiles);
      // A single ZIP bundle can carry the level files and the original PAK archives for iPhone upload.
      const nestedPaks: BlobFile[] = [];
      for (const zip of zipFiles) {
        const archive = session.archives.find((a) => a.name === zip.name);
        if (!archive) continue;
        for (const entry of archive.entries.filter((e) => /\.pak$/i.test(e.path))) {
          const bytes = await archive.read(entry);
          const basename = entry.path.split('/').pop() || 'game.pak';
          // Copy into a plain ArrayBuffer so the BlobPart type is stable even when
          // the parser returns a Uint8Array backed by SharedArrayBuffer.
          const blobBuffer = new ArrayBuffer(bytes.byteLength);
          new Uint8Array(blobBuffer).set(bytes);
          nestedPaks.push(new File([blobBuffer], basename, { type: 'application/octet-stream' }) as BlobFile);
        }
      }
      const loosePaks = looseFiles.filter((f) => /\.pak$/i.test(f.name));
      const allPaks = [...loosePaks, ...nestedPaks];
      if (allPaks.length) { busy(`Открытие PAK-архивов: ${allPaks.length}…`); await session.addArchives(allPaks); }
    } else {
      const paks = looseFiles.filter((f) => /\.pak$/i.test(f.name));
      if (paks.length) { busy(`Открытие PAK-архивов: ${paks.length}…`); await session.addArchives(paks); }
    }
    showLevels(session.archives);
    if (!levelSources.length) {
      const models = looseFiles.filter((f) => /\.(cgf|cga)$/i.test(f.name));
      if (models.length) { const model = await session.loadModel(models); if (model) await displayModel(model, 'MODEL PREVIEW'); }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    hintEl.textContent = message.slice(0, 130); setStatus('RESOURCE ERROR', true);
  } finally { done(); }
}
async function displayModel(model: Model, label: string) {
  currentModel = model; viewer.setModel(model); viewer.options.grid = false;
  const count = model.meshes.length; setProgress('Загрузка текстур', 0, count);
  const batchSize = 5; let completed = 0;
  for (let start = 0; start < count; start += batchSize) {
    const ids = Array.from({length: Math.min(batchSize, count - start)}, (_,k) => start + k);
    const results = await Promise.all(ids.map((i) => session.resolveTexture(i)));
    for (const result of results) if (result.image) viewer.setTexture(result.meshIndex, result.image);
    completed += ids.length; setProgress('Загрузка текстур', completed, count);
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  }
  $('levelInfo').textContent = (model.info ?? []).slice(0, 5).join(' · ');
  hintEl.textContent = label; setStatus('WORLD READY'); touchPad.classList.remove('hidden');
  viewer.setCameraMode('fly');
  const b = model.bounds;
  const center = viewer.renderer.toView((b.min[0]!+b.max[0]!)/2,(b.min[1]!+b.max[1]!)/2,(b.min[2]!+b.max[2]!)/2);
  viewer.camera.yaw = Math.PI; viewer.camera.pitch = 0.08; viewer.camera.dist = 0.5;
  viewer.camera.target = [center[0]!, center[1]! + 8, center[2]!];
  viewer.camera.speed = 4.2;
  setProgress(`Сцена готова · ${count} частей`);
  window.setTimeout(() => progressWrap.classList.add('hidden'), 2500);
}

async function loadSelectedLevel() {
  const source = levelSources[Number(levelSelect.value)];
  if (!source) return;
  const { archive, entry } = source;
  busy(`Загрузка уровня ${entry.path}…`); setStatus('BUILDING LEVEL'); hintEl.textContent = 'СБОРКА ЛАНДШАФТА И ОБЪЕКТОВ';
  try {
    const model = await session.loadModel([archive.fileOf(entry)]);
    if (!model) throw new Error(session.lastFailure?.error ?? 'Не удалось прочитать уровень');
    await displayModel(model, entry.path);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    hintEl.textContent = message.slice(0, 130); setStatus('LEVEL ERROR', true);
  } finally { done(); }
}
$('folder').addEventListener('change', async (e) => { const f = (e.currentTarget as HTMLInputElement).files; if (f) await ingestFiles(f); });
$('files').addEventListener('change', async (e) => { const f = (e.currentTarget as HTMLInputElement).files; if (f) await ingestFiles(f); });
$('loadLevel').addEventListener('click', loadSelectedLevel);

document.querySelectorAll<HTMLButtonElement>('[data-move]').forEach((button) => {
  const key = button.dataset.move!;
  const down = (e: Event) => { e.preventDefault(); held.add(key); button.classList.add('active'); };
  const up = (e: Event) => { e.preventDefault(); held.delete(key); button.classList.remove('active'); };
  button.addEventListener('pointerdown', down); button.addEventListener('pointerup', up);
  button.addEventListener('pointercancel', up); button.addEventListener('pointerleave', up);
});
function moveLoop(now: number) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  if (currentModel && viewer.cameraMode === 'fly' && held.size) {
    const fwd = (held.has('forward') ? 1 : 0) - (held.has('back') ? 1 : 0);
    const right = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
    viewer.camera.move(fwd, right, 0, dt * (held.has('run') ? 3 : 1));
  }
  requestAnimationFrame(moveLoop);
}
requestAnimationFrame(moveLoop);
document.addEventListener('visibilitychange', () => { lastFrame = performance.now(); });
