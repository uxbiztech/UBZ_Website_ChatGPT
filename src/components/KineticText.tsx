'use client';

import React, { useEffect, useRef, useState } from 'react';

interface SplitCharsProps {
  text: string;
  className?: string;
  charClassName?: string;
  dataAttr?: string;
}

/**
 * Splits a display word into 3D-perspective masked character wrappers for weighty GSAP kinetic choreography.
 */
export const SplitChars: React.FC<SplitCharsProps> = ({
  text,
  className = '',
  charClassName = '',
  dataAttr = 'kinetic-char',
}) => {
  return (
    <span
      className={`inline-flex flex-nowrap whitespace-nowrap ${className}`}
      style={{ perspective: '900px' }}
      aria-label={text}
    >
      {Array.from(text).map((ch, idx) => (
        <span
          key={`${ch}-${idx}`}
          aria-hidden="true"
          className="inline-block overflow-hidden align-bottom pb-[0.06em]"
        >
          <span
            data-char={dataAttr}
            className={`inline-block origin-bottom will-change-transform ${charClassName}`}
          >
            {ch === ' ' ? '\u00A0' : ch}
          </span>
        </span>
      ))}
    </span>
  );
};

interface ScrambleTextProps {
  text: string;
  active: boolean;
  className?: string;
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ01/+*#';

/**
 * Character-scramble kinetic decoder for editorial telemetry badges.
 */
export const ScrambleText: React.FC<ScrambleTextProps> = ({ text, active, className = '' }) => {
  const [output, setOutput] = useState(text);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    if (!active) {
      setOutput(text);
      return;
    }

    let step = 0;
    const totalSteps = Math.max(18, text.length * 2.1);

    const tick = () => {
      step += 1;
      const progress = step / totalSteps;
      const revealed = Math.floor(progress * text.length);

      const next = Array.from(text)
        .map((char, idx) => {
          if (char === ' ' || char === '.' || char === '·' || char === '×') return char;
          if (idx < revealed) return char;
          return GLYPHS[Math.floor((idx * 7 + step * 3) % GLYPHS.length)];
        })
        .join('');

      setOutput(next);
      if (step < totalSteps) {
        frameRef.current = requestAnimationFrame(tick);
      } else {
        setOutput(text);
      }
    };

    frameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameRef.current);
  }, [active, text]);

  return <span className={className}>{output}</span>;
};
