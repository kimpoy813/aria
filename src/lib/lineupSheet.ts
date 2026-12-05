import { applyReaderOffset, displayKey } from './chordView';
import { layoutLyrics, NO_LYRICS, type LyricLine } from './lyricLayout';
import type { GroupedSongBlock, GroupedSongSection } from './lru';

export const builtKeyOf = (block: GroupedSongBlock) => block.playKey || block.writtenKey || '';

/** A lone default “Part” label doesn't add anything to the sheet. */
export function sectionLabelOf(block: GroupedSongBlock, section: GroupedSongSection) {
  if (block.sections.length === 1 && section.partLabel.toLowerCase() === 'part') return '';
  return section.partLabel;
}

function textLine(line: LyricLine): string {
  if (line.kind !== 'inline') return line.text;

  let chords = '';
  let words = '';
  let column = 0;
  for (const { chord, text } of line.segments) {
    if (chord !== null) {
      // Like print's minimum chord width, leave room for chords that are
      // longer than their lyric run or have no words between them.
      const start = Math.max(column, chords.length ? chords.length + 1 : 0);
      words = words.padEnd(words.length + start - column);
      chords = chords.padEnd(start) + chord;
      column = start;
    }
    for (const char of text) {
      // Expand tabs so the chord row and lyric row agree in a monospace editor.
      const width = char === '\t' ? 4 - (column % 4) : 1;
      words += char === '\t' ? ' '.repeat(width) : char;
      column += width;
    }
  }
  return [chords, words.trimEnd()].filter(Boolean).join('\n');
}

interface LineupTextOptions {
  subtitle: string;
  showChords: boolean;
  offset: number;
  sectionOffsets: ReadonlyMap<string, number>;
}

/** A plain-text version of the print sheet, in the reader's current keys. */
export function formatLineupText(
  name: string,
  blocks: readonly GroupedSongBlock[],
  { subtitle, showChords, offset, sectionOffsets }: LineupTextOptions,
): string {
  const header = [name, subtitle].filter(Boolean).join('\n');
  const songs = blocks.map((block, index) => {
    const builtKey = builtKeyOf(block);
    const key = displayKey(builtKey, offset);
    const heading = `${index + 1}. ${block.songTitle}${key ? ` — key of ${key}` : ''}`;
    const sections = block.sections.map((section) => {
      const partOffset = sectionOffsets.get(section.key) ?? offset;
      const partKey = displayKey(builtKey, partOffset);
      const label = sectionLabelOf(block, section).toUpperCase();
      const partHeading = [label, partKey && partKey !== key ? `key of ${partKey}` : '']
        .filter(Boolean)
        .join(' — ');
      const lyrics = applyReaderOffset(section.lyrics, builtKey, partOffset);
      const body = layoutLyrics(lyrics, showChords)
        .map((stanza) => stanza.map(textLine).join('\n'))
        .join('\n\n') || NO_LYRICS;
      return partHeading ? `${partHeading}\n${body}` : body;
    });
    return [heading, ...sections].join('\n\n');
  });
  return [header, ...songs].join('\n\n') + '\n';
}

export function downloadLineupText(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name.replace(/[^a-z0-9]/gi, '_') || 'lineup'}.txt`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Let the browser start the download before releasing the Blob.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
