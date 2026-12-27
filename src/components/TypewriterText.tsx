'use client';

import React, { useEffect, useRef, useState } from 'react';

export interface TypeSegment {
  text: string;
  /** Optional pause in ms AFTER this segment finishes typing (cursor blinks during pause) */
  pauseAfter?: number;
  /** Typing speed multiplier (default 1; lower = faster, higher = slower) */
  speed?: number;
}

export interface TypeLine {
  segments: TypeSegment[];
  className?: string;
}

interface TypewriterSequenceProps {
  lines: TypeLine[];
  active: boolean;
  /** Initial delay before first character appears (cursor blinks during delay) */
  initialDelay?: number;
  /** Pause in ms after breaking to a new line before typing its first character (cursor blinks) */
  lineBreakPause?: number;
  /** Base ms per character */
  baseSpeed?: number;
  cursorClassName?: string;
  containerClassName?: string;
  /** Keep cursor blinking on final line after finishing */
  keepCursor?: boolean;
}

/**
 * Realistic multi-line typewriter with organic human cadence, 1-second new-line blinking cursor pauses,
 * and an invisible layout ghost to guarantee zero layout shift.
 */
export const TypewriterSequence: React.FC<TypewriterSequenceProps> = ({
  lines,
  active,
  initialDelay = 380,
  lineBreakPause = 1000,
  baseSpeed = 42,
  cursorClassName = 'bg-[#0b7a80]',
  containerClassName = '',
  keepCursor = true,
}) => {
  const [typedLines, setTypedLines] = useState<string[]>(() => lines.map(() => ''));
  const [activeLineIdx, setActiveLineIdx] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(true);
  const [done, setDone] = useState<boolean>(false);

  const linesRef = useRef(lines);
  linesRef.current = lines;

  useEffect(() => {
    const currentLines = linesRef.current;
    if (!active) {
      setTypedLines(currentLines.map(() => ''));
      setActiveLineIdx(0);
      setIsPaused(true);
      setDone(false);
      return;
    }

    let cancelled = false;
    let timerId = 0;

    const progress = currentLines.map(() => '');
    setTypedLines([...progress]);
    setActiveLineIdx(0);
    setIsPaused(true);
    setDone(false);

    let lineIdx = 0;
    let segIdx = 0;
    let charIdx = 0;

    const schedule = (fn: () => void, ms: number) => {
      timerId = window.setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
    };

    const step = () => {
      if (cancelled) return;
      if (lineIdx >= currentLines.length) {
        setIsPaused(true);
        setDone(true);
        return;
      }

      const line = currentLines[lineIdx];
      if (segIdx >= line.segments.length) {
        lineIdx += 1;
        segIdx = 0;
        charIdx = 0;
        if (lineIdx < currentLines.length) {
          // Drop cursor onto the start of the new line and pause (~1s) while blinking before typing!
          setActiveLineIdx(lineIdx);
          setIsPaused(true);
          schedule(step, lineBreakPause);
        } else {
          setIsPaused(true);
          setDone(true);
        }
        return;
      }

      const seg = line.segments[segIdx];
      const chars = Array.from(seg.text);

      if (charIdx < chars.length) {
        setIsPaused(false);
        const ch = chars[charIdx];
        progress[lineIdx] += ch;
        charIdx += 1;
        setTypedLines([...progress]);

        const mult = seg.speed ?? 1;
        const jitter = ((charIdx * 37 + lineIdx * 19) % 20) - 7;
        const punctuationBeat =
          ch === '.' || ch === ',' || ch === '·' ? 110 : ch === ' ' ? 22 : 0;
        const nextDelay = Math.max(18, Math.round(baseSpeed * mult + jitter + punctuationBeat));
        schedule(step, nextDelay);
      } else {
        const pauseMs = seg.pauseAfter ?? 0;
        segIdx += 1;
        charIdx = 0;
        if (pauseMs > 0) {
          setIsPaused(true);
          schedule(step, pauseMs);
        } else {
          step();
        }
      }
    };

    schedule(step, initialDelay);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [active, initialDelay, lineBreakPause, baseSpeed]);

  return (
    <div className={containerClassName}>
      {lines.map((line, idx) => {
        const fullText = line.segments.map((s) => s.text).join('');
        const typed = typedLines[idx] ?? '';
        const showCursorHere =
          active &&
          ((!done && activeLineIdx === idx) || (done && keepCursor && idx === lines.length - 1));

        return (
          <div key={idx} className={`relative ${line.className ?? ''}`}>
            {/* Invisible ghost reserves exact line height so typing causes zero layout shift */}
            <span aria-hidden="true" className="invisible select-none">
              {fullText}
            </span>

            {/* Visible typed layer */}
            <span className="absolute inset-0">
              {typed}
              {showCursorHere && (
                <span
                  aria-hidden="true"
                  className={`ml-[2px] inline-block h-[1em] w-[0.12em] min-w-[2.5px] translate-y-[0.12em] align-baseline ${cursorClassName} ${
                    isPaused ? 'type-cursor-blink' : ''
                  }`}
                />
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
};
