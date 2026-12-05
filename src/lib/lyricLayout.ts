import { parseChord, splitChordSegments, stripChords, type ChordSegment } from './chords';
import { isChordLine } from './lyricSplit';

export const NO_LYRICS = 'No lyrics available for this part.';

export type LyricLine =
  | { kind: 'words' | 'chords'; text: string }
  | { kind: 'inline'; segments: ChordSegment[] };

function layoutLine(line: string): LyricLine {
  if (isChordLine(line)) {
    // Standalone chord rows keep their spacing and bar lines, but don't show
    // the storage brackets around chord names.
    let previousChordEnd = -1;
    const text = line.replace(/\[([^\]]{0,12})\]/g, (whole, inner: string, start: number) => {
      if (parseChord(inner) === null) return whole;
      const separator = start === previousChordEnd ? ' ' : '';
      previousChordEnd = start + whole.length;
      return separator + inner;
    });
    return { kind: 'chords', text };
  }

  const segments = splitChordSegments(line);
  return segments.some((segment) => segment.chord !== null)
    ? { kind: 'inline', segments }
    : { kind: 'words', text: line };
}

/** Keep stanza breaks and chord placement consistent in print and text. */
export function layoutLyrics(lyrics: string, showChords: boolean): LyricLine[][] {
  const normalized = (lyrics ?? '').replace(/\r\n?/g, '\n');
  const source = showChords ? normalized : stripChords(normalized);
  return source
    .replace(/^\n+|\n+$/g, '')
    .split(/\n\s*\n+/)
    .filter((stanza) => stanza.trim())
    .map((stanza) => stanza.split('\n').map(layoutLine));
}
