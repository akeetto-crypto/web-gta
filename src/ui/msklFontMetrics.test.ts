import { describe, expect, it } from 'vitest';
import { parseMsklFontMetrics } from './msklFontMetrics';
import { scriptFontGlyph, setNativeScriptFontMetrics } from './nativeScriptTextWidth';

function fontBlock(id: number, unproportional: number) {
  const widths = Array.from({ length: 208 }, (_, i) => i % 31);
  const rows = Array.from({ length: 26 }, (_, row) => widths.slice(row * 8, row * 8 + 8).join(' ')).join('\n');
  return `[FONT_ID]\n${id}\n[PROP]\n${rows}\n[UNPROP]\n${unproportional}\n[REPLACEMENT_SPACE_CHAR]\n10\n`;
}

describe('MSKL font metrics', () => {
  it('reads both 208-glyph width tables in font ID order', () => {
    const source = fontBlock(1, 20) + fontBlock(0, 27);
    const result = parseMsklFontMetrics(new TextEncoder().encode(source));
    expect(result).toHaveLength(2);
    expect(result[0].widths).toHaveLength(208);
    expect(result[0].widths[0]).toBe(0);
    expect(result[0].unproportional).toBe(27);
    expect(result[1].unproportional).toBe(20);
    expect(result[1].space).toBe(10);
  });

  it('rejects a fonts.dat that does not contain two complete fonts', () => {
    expect(() => parseMsklFontMetrics(new TextEncoder().encode(fontBlock(0, 27))))
      .toThrow('exactly two fonts');
  });

  it('uses the MSKL atlas slots and metrics for Cyrillic script glyphs', () => {
    const metrics = parseMsklFontMetrics(new TextEncoder().encode(fontBlock(0, 27) + fontBlock(1, 20)));
    setNativeScriptFontMetrics(metrics);
    try {
      expect(scriptFontGlyph('Б', 0)).toMatchObject({ index: 96, width: metrics[0].widths[96] });
      expect(scriptFontGlyph('м', 2)).toMatchObject({ index: 143, width: metrics[0].widths[143] });
      expect(scriptFontGlyph('Ё', 1)).toMatchObject({ index: 32, width: metrics[1].widths[32] });
      expect(scriptFontGlyph('ё', 0).index).toBe(scriptFontGlyph('e', 0).index);
      expect(scriptFontGlyph('Ё', 0).index).toBe(scriptFontGlyph('E', 0).index);
      expect(scriptFontGlyph('ё', 2).index).toBe(scriptFontGlyph('e', 2).index);
      expect(scriptFontGlyph('Ё', 2).index).toBe(scriptFontGlyph('E', 2).index);
      expect(scriptFontGlyph('ё', 1).index).toBe(10);
      expect(scriptFontGlyph('Ё', 1).index).toBe(32);
    } finally {
      setNativeScriptFontMetrics();
    }
  });
});
