��h��.��^��-�M4��x��׬ secondary" href="/player/?game=far-cry-research-demo-2">СТАРАЯ ВЕРСИЯ · ЭМУЛЯТОР</a>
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
