export type GameLanguage = 'en' | 'ru';

const STORAGE_KEY = 'web-gta.language.v1';
let language: GameLanguage = 'en';
const originalText = new WeakMap<Text, string>();

const UI_RU: Readonly<Record<string, string>> = {
  'Player status': 'Состояние игрока', Breath: 'Кислород', Armour: 'Броня', Health: 'Здоровье',
  Unarmed: 'Без оружия', Menu: 'Меню', 'Game menu': 'Игровое меню',
  'Loading the native world…': 'Загрузка игрового мира…', Map: 'Карта', 'New Game': 'Новая игра',
  Brief: 'Задания', Controls: 'Управление', Display: 'Экран', Audio: 'Звук', Lighting: 'Освещение',
  'Add to Home screen': 'На экран «Домой»',
  'On foot': 'Пешком', 'Vehicles': 'Транспорт', Boats: 'Лодки', Jetpack: 'Реактивный ранец',
  Aircraft: 'Самолёты', Camera: 'Камера',
  'W A S D · Move': 'W A S D · движение', 'Shift · Sprint': 'Shift · бег', 'Space · Jump': 'Space · прыжок',
  'C · Crouch / Stand': 'C · присесть / встать', 'R · Reload': 'R · перезарядка', 'Ctrl · Fire / Use': 'Ctrl · огонь / действие',
  'Right mouse · Aim': 'Правая кнопка мыши · прицел', 'Left mouse while aiming · Fire': 'Левая кнопка при прицеливании · огонь',
  'Wheel · Switch weapon': 'Колесо · смена оружия', '` · Arsenal': '` · арсенал',
  'W/S · Accelerate / Brake / Reverse': 'W/S · газ / тормоз / задний ход', 'A/D · Steer': 'A/D · поворот',
  'Space · Handbrake': 'Space · ручной тормоз', 'W/S · Throttle / Reverse': 'W/S · газ / назад',
  'Space · Brake': 'Space · тормоз', 'Ctrl · Drive-by': 'Ctrl · стрельба из лодки',
  'W/S · Tilt forward / back': 'W/S · наклон вперёд / назад', 'A/D · Strafe': 'A/D · движение вбок',
  'Space · Ascend': 'Space · подняться', 'Shift · Descend': 'Shift · опуститься',
  'W/S · Throttle': 'W/S · газ', 'A/D · Bank': 'A/D · крен', 'Q/E · Rudder': 'Q/E · руль направления',
  'G · Retractable gear': 'G · шасси', 'Ctrl · Mounted guns': 'Ctrl · бортовое оружие', 'B · Rockets': 'B · ракеты',
  'Home · Find CJ': 'Home · найти Си-Джея', 'Drag mouse · Look': 'Перетаскивание мышью · обзор',
  'Escape · Pause': 'Escape · пауза'
  'W A S D · Move  Shift · Sprint  Space · Jump  C · Crouch / Stand  R · Reload  Ctrl · Fire / Use  Right mouse · Aim  Left mouse while aiming · Fire  Wheel · Switch weapon  ` · Arsenal':
    'W A S D · движение  Shift · бег  Space · прыжок  C · присесть / встать  R · перезарядка  Ctrl · огонь / действие  Правая кнопка мыши · прицел  Левая кнопка при прицеливании · огонь  Колесо · смена оружия  ` · арсенал',
  'F · Enter / Exit nearest car  W/S · Accelerate / Brake / Reverse  A/D · Steer  Space · Handbrake':
    'F · сесть в ближайшую машину / выйти  W/S · газ / тормоз / задний ход  A/D · поворот  Space · ручной тормоз',
  'F · Board / Leave nearest runabout (leaving needs shallow water)  W/S · Throttle / Reverse  A/D · Steer  Space · Brake  Ctrl · Drive-by':
    'F · сесть в ближайшую лодку / выйти (выход возможен на мелководье)  W/S · газ / назад  A/D · поворот  Space · тормоз  Ctrl · стрельба из лодки',
  'W/S · Tilt forward / back  A/D · Strafe  Space · Ascend  Shift · Descend  F · Drop while standing still':
    'W/S · наклон вперёд / назад  A/D · движение вбок  Space · подняться  Shift · опуститься  F · отпустить ранец на месте',
  'W/S · Throttle  ↓/↑ · Nose up/down  A/D · Bank  Q/E · Rudder  G · Retractable gear  T · Hydra hover/forward mode  Ctrl · Mounted guns  B · Rockets  Space · Helicopter hover  Space · Ground brake  F · Exit after landing and stopping. Choose an aircraft from the full map to fly from Verdant Meadows.':
    'W/S · газ  ↓/↑ · поднять / опустить нос  A/D · крен  Q/E · руль направления  G · шасси  T · режим вертикального взлёта «Гидры»  Ctrl · бортовое оружие  B · ракеты  Space · зависание вертолёта / тормоз на земле  F · выйти после посадки и остановки. Выберите самолёт на карте, чтобы вылететь с аэродрома Verdant Meadows.',
  'M · Full map  Click map · Waypoint  Wheel / PgUp / PgDn · Zoom  Arrows · Pan  Home · Find CJ':
    'M · карта  Нажатие на карту · метка маршрута  Колесо / PgUp / PgDn · масштаб  Стрелки · перемещение  Home · найти Си-Джея',
  'V / Home · Camera distance  Drag mouse · Look  Middle mouse / Numpad 1 · Look behind  L · Lock pointer  Escape · Pause':
    'V / Home · расстояние камеры  Перетаскивание мышью · обзор  Средняя кнопка / Numpad 1 · посмотреть назад  L · захват курсора  Escape · пауза',
  'Mouse sensitivity': 'Чувствительность мыши', 'Invert mouse vertically': 'Инвертировать мышь по вертикали',
  'Frame limiter (30 frames a second, as the PC original)': 'Ограничение частоты кадров (30 кадров/с, как в версии для ПК)',
  Subtitles: 'Субтитры', Radar: 'Радар', 'Map & blips': 'Карта и значки', 'Blips only': 'Только значки', Off: 'Выкл.',
  'Master volume': 'Общая громкость', 'Sound effects': 'Звуковые эффекты', 'Mute all sound': 'Отключить весь звук',
  'Native San Andreas footsteps, weapons and explosions.': 'Оригинальные звуки шагов, оружия и взрывов San Andreas.',
  'Local timecycle file': 'Локальный файл timecycle', Weather: 'Погода', 'Restore scene lighting': 'Восстановить освещение сцены',
  'Use a local timecycle file for sky, fog and building lighting.': 'Загрузите локальный timecycle-файл для настройки неба, тумана и освещения зданий.',
  'Water surfaces': 'Вода', 'Local water.dat': 'Локальный water.dat', 'Clear water surfaces': 'Сбросить поверхности воды',
  'Sun texture': 'Текстура солнца', 'Local particle TXD': 'Локальный particle TXD', 'Clear sun texture': 'Сбросить текстуру солнца',
  'Imported object definitions': 'Импортированные объекты', 'Local OBJECT.DAT': 'Локальный OBJECT.DAT',
  'Clear object definitions': 'Сбросить определения объектов',
  'Open character workshop for this session': 'Открыть редактор персонажа для этой сессии',
  'Native world development': 'Разработка игрового мира',
};

const GXT_RU: Readonly<Record<string, string>> = {
  GOODBOY: 'Молодец!',
  CHEAT1: 'Чит-код активирован',
  CHEAT8: 'Чит-код отключён',
  NOTEAT: 'Ты голоден. Поешь, чтобы восстановить силы.',
  FEC_TSK: 'Пропустить поездку',
  FEH_BRI: 'Задания',
  FES_NGA: 'Новая игра',
  FESZ_QR: 'Начать новую игру? Весь текущий прогресс будет потерян. Продолжить?',
  USJ: 'Бонус за уникальный прыжок!',
  REWARD: 'Награда: $~1~',
  USJ_ALL: 'Все уникальные прыжки выполнены!',
};

export function getGameLanguage(): GameLanguage { return language; }

export function getPreferredGameLanguage(): GameLanguage {
  try { return localStorage.getItem(STORAGE_KEY) === 'ru' ? 'ru' : 'en'; }
  catch { return 'en'; }
}

export function setGameLanguage(next: GameLanguage, persist = true): GameLanguage {
  language = next;
  if (persist) {
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* Storage can be disabled. */ }
  }
  return language;
}

export function translateGxt(key: string, value: string): string {
  return language === 'ru' ? (GXT_RU[key.toUpperCase()] ?? value) : value;
}

export function applyHudLanguage(root: HTMLElement, next: GameLanguage): void {
  setGameLanguage(next);
  document.documentElement.lang = next;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node: Text | null;
  while ((node = walker.nextNode() as Text | null)) {
    if (!originalText.has(node)) originalText.set(node, node.data);
    const original = originalText.get(node)!;
    const trimmed = original.trim();
    const translated = next === 'ru' ? (UI_RU[trimmed] ?? trimmed) : trimmed;
    if (translated !== trimmed) {
      const leading = original.match(/^\\s*/)?.[0] ?? '';
      const trailing = original.match(/\\s*$/)?.[0] ?? '';
      node.data = leading + translated + trailing;
    } else if (next === 'en') node.data = original;
  }
  root.querySelectorAll<HTMLElement>('[aria-label]').forEach(element => {
    const original = element.dataset.originalAriaLabel ?? element.getAttribute('aria-label') ?? '';
    element.dataset.originalAriaLabel = original;
    if (next === 'ru') element.setAttribute('aria-label', UI_RU[original] ?? original);
    else element.setAttribute('aria-label', original);
  });
}
