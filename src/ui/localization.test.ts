import { describe, expect, it } from 'vitest';
import {
  collectedTranslationCatalog,
  importRussianTranslations,
  setGameLanguage,
  translateGxt,
} from './localization';

describe('GXT hash-keyed translations', () => {
  it('imports decimal hash keys from an exported sourceStrings catalog', () => {
    importRussianTranslations(JSON.stringify({
      format: 'web-gta-translation-catalog-v1',
      language: 'ru',
      sourceStrings: { '305419896': 'Original phrase' },
    }));
    setGameLanguage('ru', false);
    expect(translateGxt('MISSION_LINE', 'Original phrase', 305419896)).toBe('Original phrase');
    // Re-import a translated value under the same numeric key.
    importRussianTranslations(JSON.stringify({ sourceStrings: { '305419896': 'Русская фраза' } }));
    expect(translateGxt('MISSION_LINE', 'Original phrase', 305419896)).toBe('Русская фраза');
  });

  it('normalizes hexadecimal hash keys to the same unsigned decimal key', () => {
    importRussianTranslations(JSON.stringify({ translations: { '0x12345678': 'Перевод' } }));
    setGameLanguage('ru', false);
    expect(translateGxt('ANY_KEY', 'Source', 0x12345678)).toBe('Перевод');
  });

  it('imports MSKL converter catalogs with uppercase hexadecimal hashes in entries', () => {
    importRussianTranslations(JSON.stringify({
      format: 'mskl-main-hash-catalog-v1',
      entries: { '004133C3': 'Белая футболка ProLaps' },
    }));
    setGameLanguage('ru', false);
    expect(translateGxt('ITEM_NAME', 'Original item', 0x004133c3)).toBe('Белая футболка ProLaps');
  });

  it('exports collected strings under numeric GXT hashes', () => {
    translateGxt('MISSION_LINE', 'Source phrase', 0x10203040);
    const catalog = JSON.parse(collectedTranslationCatalog()) as {
      sourceStrings: Record<string, string>;
    };
    expect(catalog.sourceStrings['270544960']).toBe('Source phrase');
  });
});
