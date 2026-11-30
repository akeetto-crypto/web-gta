import { requireAsset } from '../assets/binary';
import type { NATIVE_FONT_METRICS } from './nativeFontMetrics';

export type ScriptFontMetrics = typeof NATIVE_FONT_METRICS;

/** Parse the two width tables from MSKL's local fonts.dat; no source font data is bundled with the app. */
export function parseMsklFontMetrics(bytes: Uint8Array): ScriptFontMetrics {
  const text = new TextDecoder('windows-1252').decode(bytes);
  const starts = [...text.matchAll(/\[FONT_ID\]\s*(\d+)/g)];
  requireAsset(starts.length === 2, 'MSKL fonts.dat must contain exactly two fonts.');
  const result: { id: number; metrics: ScriptFontMetrics[number] }[] = [];
  for (let i = 0; i < starts.length; i++) {
    const start = starts[i].index!;
    const end = starts[i + 1]?.index ?? text.length;
    const block = text.slice(start, end);
    const id = Number(starts[i][1]);
    const propAt = block.indexOf('[PROP]');
    const unpropAt = block.indexOf('[UNPROP]', propAt);
    const replacementAt = block.indexOf('[REPLACEMENT_SPACE_CHAR]', unpropAt);
    requireAsset(propAt >= 0 && unpropAt > propAt && replacementAt > unpropAt, `MSKL font ${id} is missing metric sections.`);
    const widths = block.slice(propAt + 6, unpropAt).split(/\r?\n/)
      .map(line => line.split('#', 1)[0]).join(' ').match(/\d+/g)?.map(Number) ?? [];
    const unproportional = Number(block.slice(unpropAt + 9).match(/^\s*(\d+)/)?.[1]);
    const space = Number(block.slice(replacementAt + 24).match(/^\s*(\d+)/)?.[1]);
    requireAsset(widths.length === 208, `MSKL font ${id} has ${widths.length} proportional widths; expected 208.`);
    requireAsset(Number.isInteger(unproportional) && unproportional > 0, `MSKL font ${id} has an invalid fixed width.`);
    requireAsset(Number.isInteger(space) && space >= 0, `MSKL font ${id} has an invalid replacement-space width.`);
    result.push({ id, metrics: { widths, space, unproportional } });
  }
  result.sort((a, b) => a.id - b.id);
  requireAsset(result[0].id === 0 && result[1].id === 1, 'MSKL fonts.dat font IDs must be 0 and 1.');
  return result.map(item => item.metrics);
}
