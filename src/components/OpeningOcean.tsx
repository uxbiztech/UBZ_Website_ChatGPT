'use client';

import React, { useEffect, useRef, useState } from 'react';
import { startOceanEngine } from '../engine/oceanRenderer';
import { Magnetic } from './Magnetic';

interface OpeningOceanProps {
  onSoundProgress: (journey: number, playTime: number) => void;
  onStageChange: (stage: number) => void;
  onNavigateStage: (stage: number) => void;
  onReady?: () => void;
}

const clamp = (a: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, a));
const easeRange = (a: number, b: number, p: number) => {
  const v = clamp((p - a) / (b - a), 0, 1);
  return v * v * (3 - 2 * v);
};

export const OpeningOcean: React.FC<OpeningOceanProps> = ({
  onSoundProgress,
  onStageChange,
  onNavigateStage,
  onReady,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const oceanCanvasRef = useRef<HTMLCanvasElement>(null);
  const coverCanvasRef = useRef<HTMLCanvasElement>(null);
  const finalWordRef = useRef<HTMLImageElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const dataRef = useRef<HTMLElement>(null);
  const signatureRef = useRef<HTMLDivElement>(null);
  const lineEndRef = useRef<HTMLParagraphElement>(null);
  const introCueRef = useRef<HTMLDivElement>(null);

  const [ready, setReady] = useState(false);
  const [chapter, setChapter] = useState(0);
  const [hintLabel, setHintLabel] = useState('Scroll to explore');
  const chapterRef = useRef(-1);
  const hintRef = useRef('Scroll to explore');

  useEffect(() => {
    const oceanCanvas = oceanCanvasRef.current;
    const coverCanvas = coverCanvasRef.current;
    const finalWordImg = finalWordRef.current;
    if (!oceanCanvas || !coverCanvas || !finalWordImg) return;

    const getTargetProgress = () => {
      const el = sectionRef.current;
      if (!el) return 0;
      const rect = el.getBoundingClientRect();
      // Complete ocean journey (0 -> 1) over the first ~84% of sticky travel so UXBIZTECH logo holds cleanly before Section 1 rises
      const totalSticky = Math.max(1, el.offsetHeight - window.innerHeight);
      const activeRange = totalSticky * 0.84;
      return clamp(-rect.top / activeRange, 0, 1);
    };

    const isActive = () => {
      const el = sectionRef.current;
      if (!el) return true;
      const rect = el.getBoundingClientRect();
      return rect.bottom > -120 && rect.top < window.innerHeight + 120;
    };

    const cleanup = startOceanEngine(
      { oceanCanvas, coverCanvas, finalWordImg },
      {
        getTargetProgress,
        isActive,
        onReady: () => {
          setReady(true);
          onReady?.();
        },
        onFrame: (p, playTime) => {
          onSoundProgress(p, playTime);

          const nextChapter = p < 0.308 ? 0 : p < 0.736 ? 1 : 2;
          if (nextChapter !== chapterRef.current) {
            chapterRef.current = nextChapter;
            setChapter(nextChapter);
            onStageChange(nextChapter);
          }

          const nextHint =
            p > 0.9
              ? 'Continue to Company Intro'
              : p > 0.4
                ? 'Discover UXBIZTECH'
                : 'Scroll to explore';
          if (nextHint !== hintRef.current) {
            hintRef.current = nextHint;
            setHintLabel(nextHint);
          }

          const a = easeRange(0.003, 0.156, p);
          const c = easeRange(0.345, 0.456, p);
          const d = easeRange(0.562, 0.682, p);
          const e = easeRange(0.887, 0.985, p);

          if (heroRef.current) {
            heroRef.current.style.opacity = String(1 - a);
            heroRef.current.style.transform = `translate3d(0,${-49 - a * 24}%,0) scale(${1 + 0.048 * a})`;
          }
          if (lightRef.current) {
            lightRef.current.style.opacity = String(1 - easeRange(0.045, 0.315, p));
          }
          if (dataRef.current) {
            dataRef.current.style.opacity = String(c * (1 - d));
            dataRef.current.style.transform = `translate3d(-50%,${-14 - 36 * c - 48 * d}%,0)`;
          }
          if (signatureRef.current) {
            signatureRef.current.style.opacity = String(e);
          }
          if (lineEndRef.current) {
            lineEndRef.current.style.opacity = String(easeRange(0.909, 1, p));
            lineEndRef.current.style.transform = `translate3d(-50%,${(1 - e) * 22}px,0)`;
          }
          if (introCueRef.current) {
            const cueAlpha = easeRange(0.93, 1, p);
            introCueRef.current.style.opacity = String(cueAlpha);
            introCueRef.current.style.transform = `translate3d(-50%,${(1 - cueAlpha) * 14}px,0)`;
          }
        },
      }
    );

    return cleanup;
  }, [onReady, onSoundProgress, onStageChange]);

  const handleHintClick = () => {
    if (chapter === 0) onNavigateStage(1);
    else if (chapter === 1) onNavigateStage(2);
    else onNavigateStage(3); // Scroll directly into Section 1 Intro!
  };

  return (
    <section
      id="opening-journey"
      ref={sectionRef}
      className="relative w-full bg-[#030b14]"
      style={{ height: '560svh' }}
      aria-label="UXBIZTECH 오프닝 시퀀스"
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden isolate bg-[#030b14]">
        <canvas
          ref={oceanCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 block h-full w-full"
        />
        <canvas
          ref={coverCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden h-full w-full object-cover"
        />

        {/* Atmospheric Light & Veil Layers */}
        <div
          ref={lightRef}
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 90% 104% at 3% 48%,rgba(1,11,23,.46),rgba(3,14,28,.23) 52%,transparent 82%),linear-gradient(180deg,rgba(0,12,28,.29),transparent 32%,transparent 69%,rgba(0,10,20,.39))',
          }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg,rgba(0,12,25,.24),transparent 20%,transparent 83%,rgba(0,9,19,.26))',
          }}
        />

        {/* Stage 01: Ocean Hero */}
        <article
          ref={heroRef}
          aria-hidden={chapter !== 0}
          className="pointer-events-none absolute top-1/2 z-[2] origin-left will-change-[opacity,transform]"
          style={{
            left: 'calc(var(--side) + 2.4vw)',
            transform: 'translate3d(0,-49%,0)',
          }}
        >
          <div className="ocean-eyebrow text-[#f9faf9]">AI-POWERED DIGITAL AGENCY</div>
          <h1 className="ocean-h1 text-[#f9faf9]">
            <span>Beyond the</span> <em>Ordinary.</em>
          </h1>
          <p className="ocean-subtitle text-[#f9faf9]">상상을 디지털 경험으로 만듭니다.</p>
        </article>

        {/* Stage 02: Data in Motion */}
        <article
          ref={dataRef}
          aria-hidden={chapter !== 1}
          className="pointer-events-none absolute left-1/2 top-[25%] w-[90%] text-center text-[#f8ffff] opacity-0 will-change-[opacity,transform]"
          style={{ transform: 'translate(-50%,-50%)' }}
        >
          <strong className="ocean-data-title">
            Data in <em>Motion.</em>
          </strong>
          <p
            className="mt-5 text-[clamp(1rem,1.14vw,1.33rem)] leading-[1.65] tracking-[-0.032em] text-[#eef6ff]"
            style={{ textShadow: '0 1px 5px #010b13, 0 1px 18px #010b13' }}
          >
            AI와 디자인으로 브랜드의 이야기에 움직임을 더합니다.
          </p>
        </article>

        {/* Stage 03: UXBIZTECH Particle Wordmark Completion */}
        <div
          ref={signatureRef}
          aria-hidden={chapter !== 2}
          className="pointer-events-none absolute left-1/2 top-1/2 w-[85%] md:w-[71%] -translate-x-1/2 -translate-y-1/2 opacity-0 will-change-[opacity,transform]"
        >
          <img
            ref={finalWordRef}
            src="/assets/uxbiztech-wordmark.svg"
            alt="UXBIZTECH"
            className="block w-full"
          />
        </div>
        <p
          ref={lineEndRef}
          aria-hidden={chapter !== 2}
          className="ocean-line-end pointer-events-none absolute left-1/2 m-0 whitespace-nowrap text-[#f8ffff] opacity-0"
          style={{ top: 'calc(50% + 6.5vw)', transform: 'translate3d(-50%, 22px, 0)' }}
        >
          Imagine it. <em>Experience it.</em>
        </p>

        {/* Transition Cue from Stage 03 -> Section 1 Intro */}
        <div
          ref={introCueRef}
          className="pointer-events-auto absolute bottom-[clamp(86px,11vh,124px)] left-1/2 z-[4] opacity-0"
          style={{ transform: 'translate3d(-50%, 14px, 0)' }}
        >
          <Magnetic strength={0.35} cursorVariant="pill" cursorLabel="ENTER">
            <button
              type="button"
              onClick={() => onNavigateStage(3)}
              className="group flex items-center gap-3 rounded-full border border-white/25 bg-white/[0.06] px-5 py-2.5 text-xs font-medium tracking-[0.18em] text-white/90 uppercase backdrop-blur-md transition-colors hover:border-white/60 hover:bg-white/[0.14]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#3ce6d8] shadow-[0_0_10px_#3ce6d8]" />
              <span>01 · Company Intro</span>
              <span className="transition-transform duration-300 group-hover:translate-y-0.5">↓</span>
            </button>
          </Magnetic>
        </div>

        {/* Opening Footer HUD */}
        <div
          className="pointer-events-none absolute z-[5] flex items-center justify-between text-[#f9faf9]"
          style={{
            left: 'var(--side)',
            right: 'var(--side)',
            bottom: 'max(calc(var(--edge) - 7px), env(safe-area-inset-bottom))',
          }}
        >
          <div className="pointer-events-auto">
            <Magnetic strength={0.3} cursorVariant="pointer">
              <button
                type="button"
                onClick={handleHintClick}
                className="flex min-h-[44px] items-center gap-3.5 text-[0.89rem] font-medium tracking-[0.01em] text-white/95 transition-opacity hover:opacity-80"
              >
                <i className="mouse-dot grid h-[30px] w-[19px] justify-items-center rounded-[20px] border-[1.45px] border-white" />
                <span>{hintLabel}</span>
              </button>
            </Magnetic>
          </div>

          <nav
            aria-label="오프닝 장면 선택"
            className="pointer-events-auto flex items-center gap-[clamp(12px,1.55vw,28px)] font-medium"
          >
            {[
              { id: 0, code: '01', label: '01 바다' },
              { id: 1, code: '02', label: '02 데이터' },
              { id: 2, code: '03', label: '03 UXBIZTECH' },
              { id: 3, code: '04', label: '04 회사소개' },
            ].map((item) => {
              const active = chapter === item.id;
              return (
                <Magnetic key={item.id} strength={0.35} cursorVariant="pointer">
                  <button
                    type="button"
                    aria-label={item.label}
                    aria-current={active ? 'true' : undefined}
                    onClick={() => onNavigateStage(item.id)}
                    className={`relative flex min-h-[44px] min-w-[25px] items-center justify-center text-[0.9rem] tracking-[0.015em] tabular-nums transition-colors duration-300 ${
                      active ? 'text-white' : 'text-white/60 hover:text-white'
                    }`}
                  >
                    <span>{item.code}</span>
                    <span
                      className="block h-[1px] bg-current transition-all duration-700 ease-[cubic-bezier(.2,.6,.3,1)]"
                      style={{
                        width: active ? 'clamp(36px, 5vw, 96px)' : '0px',
                        marginLeft: active ? '14px' : '0px',
                      }}
                    />
                  </button>
                </Magnetic>
              );
            })}
          </nav>
        </div>

        {/* Initial Loader Curtain */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[9] flex items-center justify-center bg-[#06111c] transition-opacity duration-700"
          style={{ opacity: ready ? 0 : 1 }}
        >
          <img
            src="/assets/uxbiztech-wordmark.svg"
            alt=""
            className="loader-pulse w-[clamp(172px,16vw,255px)]"
          />
        </div>
      </div>
    </section>
  );
};
