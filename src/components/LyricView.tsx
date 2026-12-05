import { layoutLyrics, NO_LYRICS } from '../lib/lyricLayout';

interface LyricViewProps {
  lyrics: string;
  large?: boolean;
  /**
   * Show the chords. Off means the words alone — what a singer who is not
   * playing anything wants, and what a projector slide usually wants.
   * Default: on.
   */
  showChords?: boolean;
}

/**
 * Renders lyrics, with chords sitting above the word each one falls on.
 *
 * The text handed in is already in whatever key is being displayed — moving keys
 * is the caller's job, because only the caller knows whether it is looking at a
 * song's own key or a lineup slot's. This component only has to lay out what it
 * is given, which keeps a transposed sheet and an original one pixel-identical
 * apart from the chord names.
 */
export function LyricView({ lyrics, large = false, showChords = true }: LyricViewProps) {
  const stanzas = layoutLyrics(lyrics, showChords);
  if (stanzas.length === 0) {
    return <div className="tiny">{NO_LYRICS}</div>;
  }

  return (
    <div className={`lyric-body ${showChords ? 'lyric-body-chorded' : ''} ${large ? 'lyric-body-lg' : ''}`}>
      {stanzas.map((lines, si) => (
        <div key={si} className="lyric-stanza">
          {lines.map((line, li) => {
            if (line.kind !== 'inline') {
              return (
                <div key={li} className={`lyric-line${line.kind === 'chords' ? ' lyric-chord' : ''}`}>
                  {line.text}
                </div>
              );
            }

            return (
              <div key={li} className="lyric-line lyric-line-chorded">
                {line.segments.map((segment, gi) =>
                  segment.chord === null ? (
                    <span key={gi}>{segment.text}</span>
                  ) : (
                    <span
                      key={gi}
                      className={
                        segment.text.trim() === '' ? 'chord-run chord-run-bare' : 'chord-run'
                      }
                    >
                      <span className="chord-note">{segment.chord}</span>
                      {segment.text}
                    </span>
                  ),
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
