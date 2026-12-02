��h��.��^��-�M4����M�׬}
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
  const spawnX = mapSize * mapUnit * 0.5;
  const spawnZ = mapSize * mapUnit * 0.5;
  camera.position.set(spawnX, world.heightAt(mapSize >> 1, mapSize >> 1) + 1.72, spawnZ);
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
