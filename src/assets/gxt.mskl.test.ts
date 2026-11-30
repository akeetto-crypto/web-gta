import { describe, expect, it } from 'vitest';
import { gxtCharsToText, gxtFontCode, MSKL_GXT_CHARS } from './gxt';

describe('MSKL GXT Cyrillic codepage', () => {
  it('decodes MSKL Cyrillic bytes only when the MSKL map is selected', () => {
    const bytes = Uint8Array.from([0x80, 0x81, 0x97, 0xad, 0xaf]);
    expect(gxtCharsToText(bytes)).toBe('ÀÁàÑ¿');
    expect(gxtCharsToText(bytes, { ...MSKL_GXT_CHARS })).toBe('БФбНм');
  });

  it('keeps MSKL punctuation distinct from the PC font remapping', () => {
    expect(gxtCharsToText(Uint8Array.from([0x5b, 0x5d]), MSKL_GXT_CHARS)).toBe('[]');
    expect(gxtCharsToText(Uint8Array.from([0x5b, 0x5d]))).toBe('<>');
  });

  it('decodes Ё and ё from the MSKL punctuation slots', () => {
    expect(gxtCharsToText(Uint8Array.from([0x2a, 0x40]), MSKL_GXT_CHARS)).toBe('ёЁ');
    expect(gxtFontCode('ё')).toBe(0x2a);
    expect(gxtCharsToText(Uint8Array.from([0x28, 0x29]), MSKL_GXT_CHARS)).toBe('()');
    expect(gxtFontCode('Ё')).toBe(0x40);
  });

  it('maps decoded Cyrillic characters back to native glyph byte codes', () => {
    expect(gxtFontCode('Б')).toBe(0x80);
    expect(gxtFontCode('б')).toBe(0x97);
    expect(gxtFontCode('м')).toBe(0xaf);
  });

  it('does not replace the default PC decoder with the MSKL codepage', () => {
    expect(gxtCharsToText(Uint8Array.from([0x80]))).toBe('À');
    expect(gxtCharsToText(Uint8Array.from([0x80]), MSKL_GXT_CHARS)).toBe('Б');
  });
});
