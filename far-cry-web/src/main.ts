import { createRegistry } from '@gmvjs/core';
import farcry from '@gmvjs/cryengine1/farcry';
import { ModelViewer } from '@gmvjs/renderer';
import './style.css';

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <main class="shell">
    <header class="topbar">
      <div class="brand"><span class="mark">FC</span><div><strong>FAR CRY</strong><small>WEB EDITION · 2004</small></div></div>
      <span class="status" id="status">ENGINE READY</span>
    </header>
    <section class="viewport">
      <canvas id="scene" aria-label="3D game viewport"></canvas>
      <div class="hud">
        <div class="crosshair"><i></i><b></b></div>
        <div class="hint" id="hint">ЗАГРУЗИТЕ РЕСУРСЫ ИГРЫ</div>
      </div>
      <div class="loading" id="loading"><span class="spinner"></span><span id="loadingText">Инициализация CryEngine 1 reader…</span></div>
    </section>
    <section class="panel">
      <div class="panel-head"><div><small class="eyebrow">ПЕРВЫЙ ЭТАП</small><h1>Загрузка ресурсов Far Cry</h1></div><span class="chip">CRYENGINE 1</span></div>
      <p>Выберите оригинальные файлы игры. Сейчас поддерживается просмотр моделей .CGF и .CGA. Архивы и уровни подключим следующим этапом.</p>
      <label class="file-button" for="files">ВЫБРАТЬ ФАЙЛЫ ИГРЫ</label>
      <input id="files" type="file" multiple accept=".cgf,.cga,.caf,.cal,.cry,.pak,.mtl,.dds" />
      <div class="file-list" id="fileList">Файлы не выбраны</div>
      <div class="footnote">Нужна легальная копия Far Cry для доступа к оригинальным ресурсам. Файлы обрабатываются локально в браузере и не отправляются на сервер.</div>
    </section>
  </main>`;

const statusEl = document.querySelector<HTMLElement>('#status')!;
const hintEl = document.querySelector<HTMLElement>('#hint')!;
const loadingEl = document.querySelector<HTMLElement>('#loading')!;
const loadingText = document.querySelector<HTMLElement>('#loadingText')!;
const fileList = document.querySelector<HTMLElement>('#fileList')!;
const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
const registry = createRegistry([farcry.engine]);
const viewer = new ModelViewer(canvas);
viewer.start();
loadingEl.classList.add('hidden');

function setStatus(text: string, error = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle('error', error);
}

document.querySelector<HTMLInputElement>('#files')!.addEventListener('change', async (event) => {
  const input = event.currentTarget as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  if (!files.length) return;
  fileList.textContent = files.map(f => f.name).join(' · ');
  const modelFile = files.find(f => /\.(cgf|cga)$/i.test(f.name));
  if (!modelFile) {
    setStatus('НЕТ МОДЕЛЕЙ', true);
    hintEl.textContent = 'НУЖЕН ФАЙЛ .CGF ИЛИ .CGA';
    return;
  }
  loadingEl.classList.remove('hidden');
  loadingText.textContent = `Чтение ${modelFile.name}…`;
  setStatus('LOADING');
  try {
    const detection = await registry.detect(modelFile);
    if (!detection) throw new Error('Формат файла не распознан. Проверьте, что это ресурс оригинальной Far Cry.');
    const siblings = new Map(files.map(f => [f.name.toLowerCase(), f]));
    const model = await detection.format.load(modelFile, {
      files,
      archives: [],
      sibling: async (name: string) => siblings.get(name.split('/').pop()!.toLowerCase()) ?? null,
      readPath: async (path: string) => {
        const base = path.replaceAll('\\\\', '/').split('/').pop()!.toLowerCase();
        return siblings.get(base) ?? null;
      },
    });
    viewer.setModel(model);
    hintEl.textContent = model.name || modelFile.name;
    setStatus('MODEL LOADED');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    hintEl.textContent = message.slice(0, 100);
    setStatus('LOAD ERROR', true);
  } finally {
    loadingEl.classList.add('hidden');
  }
});

window.addEventListener('resize', () => viewer.resize());
