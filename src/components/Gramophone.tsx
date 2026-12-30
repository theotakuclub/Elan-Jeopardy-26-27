/**
 * The audio clue, played on a gramophone.
 *
 * The browser's own <audio controls> is a grey slab from another website, so
 * the transport is drawn by the theme instead: one round play/pause, a
 * progress bar, the two times and Replay. The element itself is still a real
 * <audio>; this only puts a face on it.
 *
 * It renders THREE siblings, not one box, because the design lays the horn
 * out in the left column and the words and the transport in the right one.
 * The theme places them; this component only says which is which.
 *
 * No timer anywhere: the clock comes from the element's own `timeupdate`, so
 * nothing ticks when nothing is playing. There is no countdown and no buzzer.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { useEffect, useRef, useState } from 'react';
import { mediaUrl } from './paths';

interface GramophoneProps {
  src: string;
  /** Start the clip as soon as the clue is shown, if the data asks for it. */
  autoplay?: boolean | undefined;
  /** The small line above the clue — "Now playing". */
  label?: string;
}

/** 24 bars, the heights the design draws. The theme turns them into a wave. */
const BARS = 24;

/** m:ss, the way a record sleeve writes it. NaN before the clip has loaded. */
function clock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  return `${mins}:${String(whole % 60).padStart(2, '0')}`;
}

export function Gramophone({ src, autoplay, label = 'Now playing' }: GramophoneProps) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const [length, setLength] = useState(0);
  /**
   * The file is not there. It happens on purpose in the practice round,
   * whose two clips are somebody's music and are left for the club to add,
   * and by accident when a path is mistyped. Either way the host is told
   * which file is missing and the screen carries on working.
   */
  const [missing, setMissing] = useState(false);

  // A new clip is a new record: forget where the last one had got to.
  useEffect(() => {
    setPlaying(false);
    setAt(0);
    setLength(0);
    setMissing(false);
  }, [src]);

  const toggle = () => {
    const el = audio.current;
    if (!el) return;
    if (el.paused) void el.play();
    else el.pause();
  };

  const replay = () => {
    const el = audio.current;
    if (!el) return;
    el.currentTime = 0;
    void el.play();
  };

  const played = length > 0 ? Math.min(1, at / length) : 0;

  return (
    <>
      <div className="gramophone" data-playing={playing ? 'true' : 'false'} aria-hidden="true" />

      <span className="gramophone__label">{label}</span>

      <div
        className="gramophone__transport"
        data-playing={playing ? 'true' : 'false'}
        data-missing={missing ? 'true' : undefined}
      >
        {missing ? (
          <p className="gramophone__missing" role="status">
            Clip not added yet: public/{src}
          </p>
        ) : null}
        <div className="gramophone__wave" aria-hidden="true">
          {Array.from({ length: BARS }, (_, i) => (
            <span className="gramophone__bar" key={i} />
          ))}
        </div>

        <div className="gramophone__controls">
          <button
            type="button"
            className="gramophone__play"
            data-playing={playing ? 'true' : 'false'}
            aria-label={playing ? 'Pause the clip' : 'Play the clip'}
            onClick={toggle}
          />

          <div className="gramophone__track">
            {/* A meter, not a slider: scrubbing a clue is not something a host
                does, and a stray drag would give the ending away. <progress>
                carries the number itself, so the theme draws the fill with
                ::-webkit-progress-value and the component sets no style. */}
            <progress
              className="gramophone__progress"
              aria-label="How much of the clip has played"
              value={played}
              max={1}
            />
            <div className="gramophone__times">
              <span className="gramophone__time">{clock(at)}</span>
              <span className="gramophone__time">{clock(length)}</span>
            </div>
          </div>

          <button type="button" className="gramophone__replay" onClick={replay}>
            Replay
          </button>
        </div>

        <audio
          // key: a new clip remounts the element, so it can never keep the old one
          key={src}
          ref={audio}
          className="gramophone__audio"
          preload="metadata"
          autoPlay={autoplay ?? false}
          src={mediaUrl(src)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setLength(e.currentTarget.duration)}
          onDurationChange={(e) => setLength(e.currentTarget.duration)}
          onError={() => setMissing(true)}
        />
      </div>
    </>
  );
}
