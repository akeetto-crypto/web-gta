import { addResearchVegetation } from './vegetation';
import * as THREE from 'three';
import { decodeDDS, openZip } from '@gmvjs/core';
import type { Archive, BlobFile } from '@gmvjs/core/types';
import './native.css';

const WGB_URL = 'https://9coyrts3rj9epo5c.public.blob.vercel-storage.com/farcry/far-cry-research-demo.wgb';
const WGB_SIZE = 602839999;
const CACHE_NAME = 'farcry-wgb-ranges-v1';
const BLOCK_SIZE = 256 * 1024;
const canvas = document.getElementById('scene') as HTMLCanvasElement;
const statusEl = document.getElementById('status')!;
const loading = document.getElementById('loading')!;
const loadingTitle = document.getElementById('loading-title')!;
const loadingDetail = document.getElementById('loading-detail')!;
const progress = document.getElementById('progress') as HTMLElement;
const cacheLabel = document.getElementById('cache')!;
const errorEl = document.getElementById('error')!;
let bytesFetched = 0;
let bytesFromCache = 0;
const memoryBlocks = new Map<number, Promise<Uint8Array>>();
let cachePromise: Promise<Cache | null> | null = null;

function cacheStore() {
  if (!cachePromise) cachePromise = (async () => {
    try { return 'caches' in window ? await caches.open(CACHE_NAME) : null; }
    catch { return null; }
  })();
  return cachePromise;
}
async function getBlock(index: number): Promise<Uint8Array> {
  const existing = memoryBlocks.get(index);
  if (existing) return existing;
  const pending = (async () => {
    const start = index * BLOCK_SIZE;
    const end = Math.min(WGB_SIZE, start + BLOCK_SIZE);
    const key = location.origin + '/__farcry_asset_cache__/wgb-v1/' + index;
    const cache = await cacheStore();
    if (cache) {
      try {
        const saved = await cache.match(key);
        if (saved) {
          const data = new Uint8Array(await saved.arrayBuffer());
          bytesFromCache += data.byteLength;
          cacheLabel.textContent = 'КЭШ: ' + (bytesFromCache / 1048576).toFixed(1) + ' МБ';
          return data;
        }
      } catch { /* browser storage may be unavailable */ }
    }
    const response = await fetch(WGB_URL, { headers: { Range: 'bytes=' + start + '-' + (end - 1) } });
    if (response.status !== 206) throw new Error('Сервер не поддержал потоковую загрузку (HTTP ' + response.status + ')');
    const data = new Uint8Array(await response.arrayBuffer());
    if (data.byteLength !== end - start) throw new Error('Сервер вернул неполный фрагмент игрового архива');
    bytesFetched += data.byteLength;
    cacheLabel.textContent = 'СЕТЬ: ' + (bytesFetched / 1048576).toFixed(1) + ' МБ';
    if (cache) {
      try { await cache.put(key, new Response(data, { headers: { 'Content-Type': 'application/octet-stream' } })); }
      catch { /* persistent cache is an optimization */ }
    }
    return data;
  })();
  memoryBlocks.set(index, pending);
  try { return await pending; }
  catch (error) { memoryBlocks.delete(index); throw error; }
}
async function readRange(start: number, end: number): Promise<ArrayBuffer> {
  const from = Math.max(0, start), to = Math.min(WGB_SIZE, end);
  if (to <= from) return new ArrayBuffer(0);
  const first = Math.floor(from / BLOCK_SIZE), last = Math.floor((to - 1) / BLOCK_SIZE);
  const blocks = await Promise.all(Array.from({ length: last - first + 1 }, (_, i) => getBlock(first + i)));
  const output = new Uint8Array(to - from);
  for (let i = first; i <= last; i++) {
    const block = blocks[i - first], blockStart = i * BLOCK_SIZE;
    const copyStart = Math.max(from, blockStart), copyEnd = Math.min(to, blockStart + block.byteLength);
    output.set(block.subarray(copyStart - blockStart, copyEnd - blockStart), copyStart - from);
  }
  return output.buffer;
}
class RangeBlob {
  readonly name: string;
  readonly size: number;
  private readonly base: number;
  constructor(name: string, base: number, size: number) { this.name = name; this.base = base; this.size = size; }
  slice(start = 0, end = this.size) {
    const a = Math.max(0, Math.min(this.size, start < 0 ? this.size + start : start));
    const b = Math.max(a, Math.min(this.size, end < 0 ? this.size + end : end));
    return { size: b - a, arrayBuffer: () => readRange(this.base + a, this.base + b) };
  }
  arrayBuffer() { return this.slice(0, this.size).arrayBuffer(); }
}
function setLoading(title: string, detail: string, percent: number) {
  loadingTitle.textContent = title;
  loadingDetail.textContent = detail;
  progress.style.width = Math.max(0, Math.min(100, percent)) + '%';
  statusEl.textContent = title;
}
async function openNestedPak(root: Archive, path: string): Promise<Archive> {
  const entry = root.lookup(path);
  if (!entry) throw new Error('В игровом архиве не найден ' + path);
  const meta = entry as typeof entry & { off: number; method: number; comp: number; size: number };
  if (meta.method !== 0 || meta.comp !== meta.size) throw new Error(path + ': WGB entry должен быть несжатым');
  const header = new DataView(await readRange(meta.off, meta.off + 30));
  const dataOffset = meta.off + 30 + header.getUint16(26, true) + header.getUint16(28, true);
  return openZip(new RangeBlob(path, dataOffset, meta.size) as unknown as BlobFile);
}
function makeTerrain(heightBytes: Uint8Array, textureBytes: Uint8Array, size: number, unit: number, waterLevel: number) {
  const heights = new Uint16Array(size * size);
  const view = new DataView(heightBytes.buffer, heightBytes.byteOffset, heightBytes.byteLength);
  let min = Infinity, max = -Infinity;
  for (let i = 0; i < heights.length; i++) {
    const h = view.getUint16(i * 2, true);
    heights[i] = h;
    const metres = h / 256;
    min = Math.min(min, metres); max = Math.max(max, metres);
  }
  const step = 2;
  const side = Math.floor((size - 1) / step) + 1;
  const positions = new Float32Array(side * side * 3);
  const uvs = new Float32Array(side * side * 2);
  const indices = new Uint32Array((side - 1) * (side - 1) * 6);
  const heightAt = (x: number, z: number) => heights[Math.min(size - 1, Math.max(0, z)) * size + Math.min(size - 1, Math.max(0, x))] / 256;
  for (let z = 0; z < side; z++) for (let x = 0; x < side; x++) {
    const sx = Math.min(size - 1, x * step), sz = Math.min(size - 1, z * step), i = z * side + x;
    positions[i * 3] = sx * unit;
    positions[i * 3 + 1] = heightAt(sx, sz);
    positions[i * 3 + 2] = sz * unit;
    uvs[i * 2] = sx / (size - 1);
    uvs[i * 2 + 1] = 1 - sz / (size - 1);
  }
  let p = 0;
  for (let z = 0; z < side - 1; z++) for (let x = 0; x < side - 1; x++) {
    const i = z * side + x;
    indices[p++] = i; indices[p++] = i + side; indices[p++] = i + side + 1;
    indices[p++] = i; indices[p++] = i + side + 1; indices[p++] = i + 1;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.computeVertexNormals();
  const image = decodeDDS(textureBytes.buffer.slice(textureBytes.byteOffset, textureBytes.byteOffset + textureBytes.byteLength) as ArrayBuffer);
  if (!image.rgba) throw new Error('Не удалось декодировать текстуру Research');
  const texture = new THREE.DataTexture(image.rgba, image.width, image.height, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  texture.needsUpdate = true;
  const detailData = new Uint8Array(128 * 128 * 4);
  let seed = 0x41c64e6d;
  for (let i = 0; i < 128 * 128; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const n = 104 + ((seed >>> 24) & 0x7f);
    detailData[i * 4] = detailData[i * 4 + 1] = detailData[i * 4 + 2] = n;
    detailData[i * 4 + 3] = 255;
  }
  const detail = new THREE.DataTexture(detailData, 128, 128, THREE.RGBAFormat);
  detail.wrapS = detail.wrapT = THREE.RepeatWrapping;
  detail.magFilter = THREE.LinearFilter; detail.minFilter = THREE.LinearMipmapLinearFilter;
  detail.generateMipmaps = true; detail.needsUpdate = true;
  const terrainMaterial = new THREE.MeshStandardMaterial({ map: texture, roughness: 1, metalness: 0 });
  terrainMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.uGroundDetail = { value: detail };
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uGroundDetail;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat groundGrain = texture2D(uGroundDetail, vUv * 170.0).r;\ndiffuseColor.rgb *= 0.78 + groundGrain * 0.42;');
  };
  const terrain = new THREE.Mesh(geometry, terrainMaterial);
  terrain.receiveShadow = true;
  const waterMaterial = new THREE.MeshPhysicalMaterial({ color: 0x287f91, roughness: 0.16, metalness: 0.03, transparent: true, opacity: 0.88, clearcoat: 0.8, clearcoatRoughness: 0.12, side: THREE.DoubleSide, depthWrite: false });
  waterMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.uWaterTime = { value: 0 }; waterMaterial.userData.shader = shader;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWaterTime;');
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += sin(position.x * 0.035 + uWaterTime * 0.7) * 0.12 + cos(position.y * 0.045 + uWaterTime * 0.48) * 0.07;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat waterGlint = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.38, 0.78, 0.82), waterGlint * 0.42);');
  };
  const water = new THREE.Mesh(new THREE.PlaneGeometry(size * unit * 1.6, size * unit * 1.6, 96, 96), waterMaterial);
  water.rotation.x = -Math.PI / 2;
  water.position.set(size * unit / 2, waterLevel, size * unit / 2);
  water.renderOrder = 2;
  return { terrain, water, heights, heightAt, min, max, step };
}
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fcbd6);
scene.fog = new THREE.Fog(0x9fcbd6, 620, 1900);
const camera = new THREE.PerspectiveCamera(74, 1, 0.1, 2600);
const sky = new THREE.Mesh(new THREE.SphereGeometry(2200, 32, 20), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { uSun: { value: new THREE.Vector3(-0.45, 0.42, -0.78).normalize() } },
  vertexShader: 'varying vec3 vDirection; void main(){ vec4 p=modelViewMatrix*vec4(position,1.0); vDirection=normalize(position); gl_Position=projectionMatrix*p; }',
  fragmentShader: 'varying vec3 vDirection; uniform vec3 uSun; void main(){ float h=clamp(vDirection.y*0.5+0.5,0.0,1.0); vec3 horizon=vec3(0.72,0.84,0.82); vec3 zenith=vec3(0.12,0.43,0.61); vec3 col=mix(horizon,zenith,smoothstep(0.02,0.92,h)); float sun=pow(max(dot(normalize(vDirection),normalize(uSun)),0.0),180.0); float halo=pow(max(dot(normalize(vDirection),normalize(uSun)),0.0),8.0); col+=vec3(1.0,0.72,0.43)*(sun*0.8+halo*0.16); gl_FragColor=vec4(col,1.0); }'
}));
scene.add(sky);
scene.add(new THREE.HemisphereLight(0xd8f1f5, 0x39452d, 1.85));
const sun = new THREE.DirectionalLight(0xffe2b3, 2.65);
sun.position.set(-450, 700, 250); scene.add(sun);
let heightMap: Uint16Array | null = null;
let heightSampler: ((x: number, z: number) => number) | null = null;
let mapSize = 1024, mapUnit = 2;
let yaw = 0, pitch = -0.08;
const held = new Set<string>();
const keyMap: Record<string, string> = { KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'sprint', ShiftRight: 'sprint' };
let last = performance.now();
let lastPointer: { x: number; y: number } | null = null;
function resize() {
  const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();
function bindButton(button: HTMLButtonElement) {
  const key = button.dataset.key!;
  const down = (e: PointerEvent) => { e.preventDefault(); held.add(key); button.classList.add('active'); button.setPointerCapture(e.pointerId); };
  const up = (e: PointerEvent) => { e.preventDefault(); held.delete(key); button.classList.remove('active'); };
  button.addEventListener('pointerdown', down);
  button.addEventListener('pointerup', up);
  button.addEventListener('pointercancel', up);
  button.addEventListener('lostpointercapture', up);
}
document.querySelectorAll<HTMLButtonElement>('[data-key]').forEach(bindButton);
window.addEventListener('keydown', (e) => { const k = keyMap[e.code]; if (k) { held.add(k); e.preventDefault(); } });
window.addEventListener('keyup', (e) => { const k = keyMap[e.code]; if (k) { held.delete(k); e.preventDefault(); } });
window.addEventListener('blur', () => held.clear());
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && canvas.requestPointerLock) { canvas.requestPointerLock(); return; }
  lastPointer = { x: e.clientX, y: e.clientY };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (document.pointerLockElement === canvas) { yaw -= e.movementX * 0.0025; pitch -= e.movementY * 0.0022; }
  else if (lastPointer && e.pointerType !== 'mouse') {
    yaw -= (e.clientX - lastPointer.x) * 0.004;
    pitch -= (e.clientY - lastPointer.y) * 0.003;
    lastPointer = { x: e.clientX, y: e.clientY };
  }
  pitch = Math.max(-1.35, Math.min(1.35, pitch));
});
canvas.addEventListener('pointerup', () => { lastPointer = null; });
canvas.addEventListener('pointercancel', () => { lastPointer = null; });
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  sky.position.copy(camera.position);
  const waterObject = scene.children.find((o) => o instanceof THREE.Mesh && o.renderOrder === 2) as THREE.Mesh | undefined;
  const waterShader = waterObject?.material instanceof THREE.Material ? waterObject.material.userData.shader : null;
  if (waterShader?.uniforms?.uWaterTime) waterShader.uniforms.uWaterTime.value = now * 0.001;
  if (heightSampler && heightMap) {
    const speed = held.has('sprint') ? 12 : 6;
    const f = (held.has('forward') ? 1 : 0) - (held.has('back') ? 1 : 0);
    const r = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
    if (f || r) {
      const len = Math.hypot(f, r) || 1;
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
      camera.position.x += (fx * f + rx * r) / len * speed * dt;
      camera.position.z += (fz * f + rz * r) / len * speed * dt;
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, 1, (mapSize - 2) * mapUnit);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, 1, (mapSize - 2) * mapUnit);
    }
    const ground = heightSampler(Math.floor(camera.position.x / mapUnit), Math.floor(camera.position.z / mapUnit));
    camera.position.y = ground + 1.72;
    camera.rotation.order = 'YXZ';
    camera.rotation.set(pitch, yaw, 0);
    const px = Math.round(camera.position.x), pz = Math.round(camera.position.z);
    document.getElementById('position')!.textContent = 'RESEARCH · ' + px + ' / ' + pz + ' M';
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function findLandSpawn(world: { heightAt(x: number, z: number): number }, size: number, unit: number, waterLevel: number) {
  // The geometric centre of Research can fall in the sea. Search the heightmap
  // for the nearest dry, walkable point so the first frame starts on land.
  let best: { x: number; z: number; y: number; score: number } | null = null;
  let highest: { x: number; z: number; y: number } | null = null;
  const step = 8;
  for (let z = 2; z < size - 2; z += step) {
    for (let x = 2; x < size - 2; x += step) {
      const y = world.heightAt(x, z);
      if (!highest || y > highest.y) highest = { x, z, y };
      if (y < waterLevel + 1.8) continue;
      const dx = (world.heightAt(x + 1, z) - world.heightAt(x - 1, z)) / (2 * unit);
      const dz = (world.heightAt(x, z + 1) - world.heightAt(x, z - 1)) / (2 * unit);
      const slope = Math.hypot(dx, dz);
      if (slope > 0.72) continue;
      const distance = Math.hypot(x - size / 2, z - size / 2);
      const score = distance + slope * 36;
      if (!best || score < best.score) best = { x, z, y, score };
    }
  }
  const point = best ?? highest ?? { x: size / 2, z: size / 2, y: world.heightAt(size >> 1, size >> 1) };
  return { x: point.x * unit, y: point.y, z: point.z * unit };
}

async function start() {
  setLoading('ПОДКЛЮЧЕНИЕ', 'Проверка потоковой загрузки и локального кэша…', 4);
  try { await navigator.storage?.persist?.(); } catch { /* browser may decline */ }
  const rootBlob = new RangeBlob('farcry-research-demo.wgb', 0, WGB_SIZE);
  setLoading('ИНДЕКСАЦИЯ', 'Чтение каталога архива без загрузки всего файла…', 12);
  const rootZip = await openZip(rootBlob as unknown as BlobFile);
  setLoading('ЗАГРУЗКА УРОВНЯ', 'Открытие Research level.pak…', 25);
  const levelPak = await openNestedPak(rootZip, 'rom/levels/research/level.pak');
  const heightEntry = levelPak.lookup('terrain/land_map.h16');
  const coverEntry = levelPak.lookup('terrain/cover_low.dds');
  const dataEntry = levelPak.lookup('leveldata.xml');
  if (!heightEntry || !coverEntry || !dataEntry) throw new Error('В Research level.pak отсутствуют данные ландшафта');
  setLoading('ЧТЕНИЕ ЛАНДШАФТА', 'Загрузка карты высот и цветовой карты…', 48);
  const [heightBytes, textureBytes, levelDataBytes] = await Promise.all([
    levelPak.read(heightEntry), levelPak.read(coverEntry), levelPak.read(dataEntry)
  ]);
  const xml = new TextDecoder().decode(levelDataBytes);
  const sizeMatch = /HeightmapSize="(\d+)"/i.exec(xml);
  const unitMatch = /HeightmapUnitSize="([\d.]+)"/i.exec(xml);
  const waterMatch = /WaterLevel="([\d.]+)"/i.exec(xml);
  mapSize = Number(sizeMatch?.[1] ?? 1024);
  mapUnit = Number(unitMatch?.[1] ?? 2);
  const waterHeight = Number(waterMatch?.[1] ?? 16);
  setLoading('ПОСТРОЕНИЕ МИРА', 'Создание ландшафта Research…', 76);
  const world = makeTerrain(heightBytes, textureBytes, mapSize, mapUnit, waterHeight);
  heightMap = world.heights;
  heightSampler = world.heightAt;
  scene.add(world.terrain, world.water);
  const spawn = findLandSpawn(world, mapSize, mapUnit, waterHeight);
  camera.position.set(spawn.x, spawn.y + 1.72, spawn.z);
  setLoading('НАПОЛНЕНИЕ ОСТРОВА', 'Загрузка оригинальных моделей CryEngine 1…', 82);
  const objectsPak = await openNestedPak(rootZip, 'rom/fcdata/objects.pak');
  const vegetation = await addResearchVegetation(objectsPak, scene, world, mapSize, mapUnit, waterHeight, camera.position, (detail, percent) => setLoading('НАПОЛНЕНИЕ ОСТРОВА', detail, percent));
  setLoading('МИР ГОТОВ', 'Ландшафт ' + mapSize + '×' + mapSize + ' · модели: ' + vegetation.loaded + ' · экземпляров: ' + vegetation.total, 100);
  await new Promise(resolve => setTimeout(resolve, 450));
  loading.classList.add('done');
  statusEl.textContent = 'БРАУЗЕРНЫЙ ДВИЖОК';
}
start().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  loading.classList.add('done');
  errorEl.textContent = 'Не удалось запустить Research: ' + message;
  errorEl.classList.remove('hidden');
  statusEl.textContent = 'ОШИБКА ЗАПУСКА';
});
