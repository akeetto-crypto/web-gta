import msklCatalogJson from '../assets/mskl_all_tables_translations.json';

export type GameLanguage = 'en' | 'ru';

const STORAGE_KEY = 'web-gta.language.v1';
const TRANSLATIONS_KEY = 'web-gta.translations.ru.v1';
let language: GameLanguage = 'en';
const msklCatalog = msklCatalogJson as { entries: Record<string, string> };
const BUILTIN_TRANSLATIONS: Record<string, string> = Object.fromEntries(
  Object.entries(msklCatalog.entries).map(([key, value]) => [normalizeTranslationKey(key), value]),
);
let userTranslations: Record<string, string> = { ...BUILTIN_TRANSLATIONS };
const collected = new Map<string, string>();
const originalText = new WeakMap<Text, string>();

const UI_RU: Readonly<Record<string, string>> = {
  'Player status': 'Состояние игрока', Breath: 'Кислород', Armour: 'Броня', Health: 'Здоровье',
  Unarmed: 'Без оружия', Menu: 'Меню', 'Game menu': 'Игровое меню',
  'Loading the native world…': 'Загрузка игрового мира…', Map: 'Карта', 'New Game': 'Новая игра',
  Brief: 'Задания', Controls: 'Управление', Display: 'Экран', Audio: 'Звук', Lighting: 'Освещение',
  'Add to Home screen': 'На экран «Домой»',
  'On foot': 'Пешком', Vehicles: 'Транспорт', Boats: 'Лодки', Jetpack: 'Реактивный ранец',
  Aircraft: 'Самолёты', Camera: 'Камера',
  'W A S D · Move': 'W A S D · движение', 'Shift · Sprint': 'Shift · бег', 'Space · Jump': 'Space · прыжок',
  'C · Crouch / Stand': 'C · присесть / встать', 'R · Reload': 'R · перезарядка', 'Ctrl · Fire / Use': 'Ctrl · огонь / действие',
  'Right mouse · Aim': 'Правая кнопка мыши · прицел', 'Left mouse while aiming · Fire': 'Левая кнопка при прицеливании · огонь',
  'Wheel · Switch weapon': 'Колесо · смена оружия', '\` · Arsenal': '\` · арсенал',
  'W/S · Accelerate / Brake / Reverse': 'W/S · газ / тормоз / задний ход', 'A/D · Steer': 'A/D · поворот',
  'Space · Handbrake': 'Space · ручной тормоз', 'W/S · Throttle / Reverse': 'W/S · газ / назад',
  'Space · Brake': 'Space · тормоз', 'Ctrl · Drive-by': 'Ctrl · стрельба из лодки',
  'W/S · Tilt forward / back': 'W/S · наклон вперёд / назад', 'A/D · Strafe': 'A/D · движение вбок',
  'Space · Ascend': 'Space · подняться', 'Shift · Descend': 'Shift · опуститься',
  'W/S · Throttle': 'W/S · газ', 'A/D · Bank': 'A/D · крен', 'Q/E · Rudder': 'Q/E · руль направления',
  'G · Retractable gear': 'G · шасси', 'Ctrl · Mounted guns': 'Ctrl · бортовое оружие', 'B · Rockets': 'B · ракеты',
  'Home · Find CJ': 'Home · найти Си-Джея', 'Drag mouse · Look': 'Перетаскивание мышью · обзор',
  'Escape · Pause': 'Escape · пауза',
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
  'Mission translation tools': 'Инструменты перевода миссий',
  'Export collected phrases': 'Экспортировать собранные фразы',
  'Import Russian translations (JSON)': 'Импортировать русский перевод (JSON)',
  'No phrases collected yet. Play through dialogue or mission scenes, then export again.': 'Фразы пока не собраны. Проиграйте диалоги или сцены заданий, затем экспортируйте каталог.',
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

/** GXT catalog keys may be symbolic names or numeric hashes. Normalize hex/decimal hashes to unsigned decimal. */
function normalizeTranslationKey(key: string): string {
  const trimmed = key.trim();
  if (/^0x[0-9a-f]{1,8}$/i.test(trimmed)) return String(parseInt(trimmed.slice(2), 16) >>> 0);
  if (/^[0-9a-f]{8}$/i.test(trimmed)) return String(parseInt(trimmed, 16) >>> 0);
  if (/^\d{1,10}$/.test(trimmed)) return String(Number(trimmed) >>> 0);
  return trimmed.toUpperCase();
}

function loadUserTranslations() {
  try {
    const raw = localStorage.getItem(TRANSLATIONS_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const entries = Object.entries(parsed as Record<string, unknown>)
        .filter((entry): entry is [string, string] => typeof entry[1] === 'string');
      userTranslations = { ...userTranslations, ...Object.fromEntries(entries.map(([key, value]) => [normalizeTranslationKey(key), value])) };
    }
  } catch { userTranslations = {}; }
}
loadUserTranslations();

export function getGameLanguage(): GameLanguage { return language; }

export function getPreferredGameLanguage(): GameLanguage {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'en' ? 'en' : 'ru';
  } catch { return 'ru'; }
}

export function setGameLanguage(next: GameLanguage, persist = true): GameLanguage {
  language = next;
  if (persist) {
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* Storage can be disabled. */ }
  }
  return language;
}

/** Record the real strings the game requests, so mission dialogue can be translated without guessing GXT keys. */
export function translateGxt(key: string, value: string, hash?: number): string {
  const normalized = key.toUpperCase();
  const hashKey = hash === undefined ? undefined : String(hash >>> 0);
  const catalogKey = hashKey ?? normalized;
  if (value && value !== key && !collected.has(catalogKey)) collected.set(catalogKey, value);
  if (language !== 'ru') return value;
  return (hashKey ? userTranslations[hashKey] : undefined) ?? userTranslations[normalized] ?? GXT_RU[normalized] ?? value;
}

export function collectedTranslationCatalog(): string {
  const translations = Object.fromEntries([...collected.entries()].sort(([a], [b]) => a.localeCompare(b)));
  return JSON.stringify({ format: 'web-gta-translation-catalog-v1', language: 'ru', sourceStrings: translations }, null, 2);
}

export function importRussianTranslations(json: string): number {
  const parsed = JSON.parse(json) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Файл должен содержать JSON-объект.');
  const record = parsed as Record<string, unknown>;
  const candidate = record.translations ?? record.sourceStrings ?? record.entries;
  const source = candidate && typeof candidate === 'object' && !Array.isArray(candidate)
    ? candidate as Record<string, unknown>
    : record;
  const entries = Object.entries(source).filter((entry): entry is [string, string] =>
    typeof entry[1] === 'string' &&
    /^(?:[A-Z0-9_]+|0x[0-9a-f]{1,8}|[0-9a-f]{8}|\d{1,10})$/i.test(entry[0]) &&
    entry[1].length <= 4000);
  if (!entries.length) throw new Error('В файле не найдено переводов с ключами GXT.');
  if (entries.length > 20000) throw new Error('Слишком много строк перевода.');
  userTranslations = { ...BUILTIN_TRANSLATIONS, ...Object.fromEntries(entries.map(([key, value]) => [normalizeTranslationKey(key), value])) };
  try { localStorage.setItem(TRANSLATIONS_KEY, JSON.stringify(userTranslations)); } catch { /* Imported translations remain active for this session. */ }
  return entries.length;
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
      const leading = original.match(/^\s*/)?.[0] ?? '';
      const trailing = original.match(/\s*$/)?.[0] ?? '';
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
