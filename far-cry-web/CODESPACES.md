# Бесплатная среда разработки Far Cry

## Что уже настроено

Ветка `far-cry-codespaces` содержит конфигурацию GitHub Codespaces:
- Ubuntu 24.04;
- CMake и Ninja;
- Python и системные инструменты сборки;
- Emscripten SDK (устанавливается при первом создании Codespace);
- расширения VS Code для C/C++ и CMake.

## Как открыть

1. Откройте [ветку far-cry-codespaces](https://github.com/akeetto-crypto/web-gta/tree/far-cry-codespaces).
2. Нажмите **Code → Codespaces → Create codespace on far-cry-codespaces**.
3. Дождитесь окончания первоначальной установки Emscripten.
4. В терминале проверьте:
   ```bash
   emcc --version
   emcmake --version
   cmake --version
   ninja --version
   ```

## Важное ограничение на текущем этапе

Эта конфигурация подготавливает бесплатную среду, но сама по себе не собирает оригинальный CryEngine. В опубликованной ветке репозитория пока нет исходного дерева движка из предыдущей экспериментальной среды (в частности, каталога `engine-audit/nearchuckle-android`) и её незакоммиченных изменений.

Не запускайте случайный CMake-проект вместо него: это не будет сборкой Far Cry. После переноса полного исходного дерева и последних WASM-изменений можно будет добавить точную команду сборки и CI job.

## Текущая GitHub Actions сборка

Существующий workflow `Build Far Cry Web` собирает веб-оболочку/BottleShip и публикует artifact. Он не компилирует оригинальный CryEngine. Конфигурация Codespaces добавлена отдельно, чтобы не менять рабочую ветку и production deployment.

## Бесплатные лимиты

Codespaces включён в квоту GitHub Free, но объём доступных часов зависит от размера машины. Для экономии остановите Codespace, когда не работаете: закрытие вкладки браузера не гарантирует остановку среды.
