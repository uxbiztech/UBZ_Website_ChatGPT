'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp, ArrowUpRight, Layers, Plus, RotateCw, Sparkles, X } from 'lucide-react';
import { useCursor } from '../context/CursorContext';
import { Magnetic } from './Magnetic';

export interface Showcase3DCategory {
  id: string;
  num: string;
  name: string;
  badge: string;
  iframeSrc: string;
  iframeTitle: string;
}

/**
 * Extensible 3D WEB showcase registry.
 * Add new 3D WEB categories here as additional demos are built.
 */
const CATEGORIES_3D: Showcase3DCategory[] = [
  {
    id: '3d-car',
    num: '01',
    name: '3D Car',
    badge: 'HALCYON · NEON GARAGE',
    iframeSrc: '/car-viewer/index.html?single=1&v=8',
    iframeTitle: 'UXBIZTECH 3D Car Viewer — Halcyon · Neon Garage',
  },
];

interface KineticBeat {
  num: string;
  tag: string;
  line1: string;
  line2: string;
  sub: string;
}

/**
 * Distilled, universal 3D Web kinetic typography sequence.
 * Plays automatically on entry, then collapses into a single replay icon on the left.
 */
const KINETIC_BEATS: KineticBeat[] = [
  {
    num: '01',
    tag: 'WEBGL2 · GLSL PIPELINE',
    line1: '실사 반사,',
    line2: '64프레임의 깊이.',
    sub: '4x MSAA · HDR · ACES 톤매핑을 브라우저 GPU에서 실시간 처리합니다.',
  },
  {
    num: '02',
    tag: 'PBR · CLEARCOAT · IBL',
    line1: '카본의 결과',
    line2: '공간의 빛을 빚다.',
    sub: '실시간 셰이더 질감과 환경맵·광선 추적 그림자로 실물 광택을 완성합니다.',
  },
  {
    num: '03',
    tag: '48kHz AUDIO · PHYSICS',
    line1: '소리와 물리가',
    line2: '하나로 깨어나다.',
    sub: 'AudioWorklet 실시간 사운드 합성과 볼륨 입자·물리 반응을 연동합니다.',
  },
  {
    num: '04',
    tag: 'UXBIZTECH 3D WEB',
    line1: '앱 없이 웹에서,',
    line2: '진짜 3D를 경험하다.',
    sub: '지금 화면을 직접 돌리고, 시동을 걸어보세요.',
  },
];

const BEAT_DURATION_MS = 2300;

interface Interactive3DShowcaseProps {
  onInquiryClick: () => void;
  onBackToOcean: () => void;
}

export const Interactive3DShowcase: React.FC<Interactive3DShowcaseProps> = ({
  onInquiryClick,
  onBackToOcean,
}) => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const hasAutoPlayedRef = useRef(false);

  const [activeId, setActiveId] = useState<string>(CATEGORIES_3D[0].id);
  const [reloadKey, setReloadKey] = useState(0);
  const [isInsideFrame, setIsInsideFrame] = useState(false);
  const [isCloseZoom, setIsCloseZoom] = useState(false);
  const { setCursor, resetCursor } = useCursor();

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.data && e.data.type === 'uxb-car-zoom' && typeof e.data.dist === 'number') {
        setIsCloseZoom(e.data.dist < 5.6);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // Kinetic typography overlay state: 'playing' -> auto-collapses into 'icon'
  const [overlayState, setOverlayState] = useState<'idle' | 'playing' | 'icon'>('idle');
  const [beatIndex, setBeatIndex] = useState(0);
  const [playNonce, setPlayNonce] = useState(0);

  const active = CATEGORIES_3D.find((c) => c.id === activeId) ?? CATEGORIES_3D[0];

  // Auto-start kinetic typography once when Section 3 enters viewport
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry && entry.isIntersecting && entry.intersectionRatio >= 0.45) {
          if (!hasAutoPlayedRef.current) {
            hasAutoPlayedRef.current = true;
            setBeatIndex(0);
            setOverlayState('playing');
            setPlayNonce((n) => n + 1);
          }
        }
      },
      { threshold: [0.2, 0.45, 0.7] }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Advance through the 4 kinetic typography beats, then collapse into a single icon
  useEffect(() => {
    if (overlayState !== 'playing') return;

    const timer = window.setTimeout(() => {
      if (beatIndex < KINETIC_BEATS.length - 1) {
        setBeatIndex((prev) => prev + 1);
      } else {
        setOverlayState('icon');
      }
    }, BEAT_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [overlayState, beatIndex, playNonce]);

  const handleReplayMotion = () => {
    setBeatIndex(0);
    setOverlayState('playing');
    setPlayNonce((n) => n + 1);
  };

  const handleDismissToIcon = () => {
    setOverlayState('icon');
  };

  const currentBeat = KINETIC_BEATS[beatIndex] ?? KINETIC_BEATS[0];

  return (
    <section
      id="section-capabilities"
      aria-label="Section 3 — Interactive & 3D Web"
      className="relative z-10 w-full bg-[#070b10] text-white"
    >
      <div
        ref={sectionRef}
        id="section-3d-web"
        aria-label="Section 3 — Interactive & 3D Web Live Showcase"
        onMouseLeave={() => {
          setIsInsideFrame(false);
          resetCursor();
        }}
        className="relative h-[100svh] min-h-[700px] w-full overflow-hidden border-t border-white/10 bg-[#070b10] text-white"
      >
        {/* FULL-SCREEN 100vw x 100svh 3D CAR STAGE (Zero outer black box! Only the 3D Car can break past the single fixed cyan frame!) */}
        <div
          onMouseEnter={() => {
            setIsInsideFrame(true);
            setCursor('hidden');
          }}
          className="absolute inset-0 z-10 h-full w-full bg-[#070b10]"
        >
          <iframe
            key={`${active.id}-${reloadKey}`}
            src={`${active.iframeSrc}&r=${reloadKey}`}
            title={active.iframeTitle}
            allow="autoplay; fullscreen"
            className="block h-full w-full border-0 bg-[#070b10]"
          />
        </div>

        {/* TRANSPARENT OUTER SCROLL MARGINS (Outside the single fixed cyan frame: left 6%, right 6%, top 14%, bottom 11%)
            The popped-out 3D car remains 100% visible through these transparent strips while wheel scrolls the page! */}
        <div
          aria-hidden="true"
          onMouseEnter={() => {
            setIsInsideFrame(false);
            setCursor('pill', 'SCROLL PAGE');
          }}
          className="absolute inset-x-0 top-0 z-20 h-[14%]"
        />
        <div
          aria-hidden="true"
          onMouseEnter={() => {
            setIsInsideFrame(false);
            setCursor('pill', 'SCROLL PAGE');
          }}
          className="absolute inset-x-0 bottom-0 z-20 h-[11%]"
        />
        <div
          aria-hidden="true"
          onMouseEnter={() => {
            setIsInsideFrame(false);
            setCursor('pill', 'SCROLL PAGE');
          }}
          className="absolute bottom-[11%] left-0 top-[14%] z-20 w-[6%]"
        />
        <div
          aria-hidden="true"
          onMouseEnter={() => {
            setIsInsideFrame(false);
            setCursor('pill', 'SCROLL PAGE');
          }}
          className="absolute bottom-[11%] right-0 top-[14%] z-20 w-[6%]"
        />

        {/* Top Compact Category Bar (Anchored 12px directly above the 14% top edge of the cyan frame on 1080p, 1440p, and all heights!) */}
        <div
          onMouseEnter={() => {
            setIsInsideFrame(false);
            setCursor('pill', 'SCROLL PAGE');
          }}
          style={{ bottom: 'calc(86% + 12px)' }}
          className="pointer-events-auto absolute inset-x-0 z-30 mx-auto flex w-full items-center justify-between gap-3 px-[6%]"
        >
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.18em] text-[#3ce6d8] uppercase">
              <Layers className="h-3.5 w-3.5" />
              <span>03 · INTERACTIVE &amp; 3D WEB</span>
            </div>

            <div className="h-3.5 w-[1px] bg-white/15" />

            {/* Extensible 3D Web Category Tabs */}
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="tablist"
              aria-label="3D Web 카테고리"
            >
              {CATEGORIES_3D.map((cat) => {
                const isSelected = cat.id === active.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveId(cat.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 font-grotesk text-xs font-extrabold tracking-[-0.01em] transition-all ${
                      isSelected
                        ? 'border-[#3ce6d8] bg-[#3ce6d8] text-[#090e14] shadow-[0_0_20px_rgba(60,230,216,0.32)]'
                        : 'border-white/15 bg-white/[0.04] text-white/75 hover:border-white/35 hover:text-white'
                    }`}
                  >
                    <span className="font-mono text-[10px] opacity-75">{cat.num}</span>
                    <span>{cat.name}</span>
                  </button>
                );
              })}

              <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-white/16 bg-white/[0.02] px-3 py-1 font-kr text-[11px] font-semibold text-white/40">
                <Plus className="h-3 w-3" />
                <span>3D 카테고리 확장 예정</span>
              </span>
            </div>
          </div>

          {/* Right Quick Actions & Scroll Mode Indicator */}
          <div className="flex items-center gap-2">
            <span
              className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 font-kr text-[11px] font-bold transition-all md:inline-flex ${
                isInsideFrame
                  ? 'border-[#3ce6d8]/55 bg-[#3ce6d8]/15 text-[#3ce6d8]'
                  : 'border-white/12 bg-white/[0.03] text-white/55'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isInsideFrame ? 'bg-[#3ce6d8] shadow-[0_0_8px_#3ce6d8]' : 'bg-white/40'
                }`}
              />
              <span>
                {isInsideFrame
                  ? '프레임 안 · 휠 3D 줌인 / 드래그 회전'
                  : '프레임 밖 · 휠 페이지 스크롤'}
              </span>
            </span>

            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              title="3D 뷰어 새로고침"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/14 bg-white/[0.04] px-3 py-1 font-kr text-[11px] font-semibold text-white/70 transition-colors hover:border-[#3ce6d8]/60 hover:text-[#3ce6d8]"
            >
              <RotateCw className="h-3 w-3" />
              <span className="hidden sm:inline">뷰어 새로고침</span>
            </button>

            <Magnetic strength={0.22} cursorVariant="accent" cursorLabel="INQUIRY ↗">
              <button
                type="button"
                onClick={onInquiryClick}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#3ce6d8]/45 bg-[#3ce6d8]/12 px-3.5 py-1 font-kr text-[11px] font-extrabold text-[#3ce6d8] transition-all hover:border-[#3ce6d8] hover:bg-[#3ce6d8] hover:text-[#090e14]"
              >
                <span>3D 웹 문의</span>
                <ArrowUpRight className="h-3.5 w-3.5 stroke-[2.5]" />
              </button>
            </Magnetic>
          </div>
        </div>

        {/* INNER FRAME OVERLAY CONTAINER (Matches exact single cyan frame: left 6%, right 6%, top 14%, bottom 11%!)
            Slogan title + collapsed replay icon stay strictly INSIDE the cyan frame! */}
        <div className="pointer-events-none absolute bottom-[11%] left-[6%] right-[6%] top-[14%] z-20 overflow-hidden rounded-[18px]">
          {/* Soft Left Gradient Scrim (ONLY visible while kinetic typography is playing, clipped strictly inside cyan frame!) */}
          <AnimatePresence>
            {overlayState === 'playing' && (
              <motion.div
                key="typo-scrim"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-[min(680px,78%)] bg-gradient-to-r from-[#05080d]/90 via-[#05080d]/55 to-transparent"
              />
            )}
          </AnimatePresence>

          {/* LEFT OVERLAY: Giant Kinetic Typography INSIDE Cyan Frame -> Collapses into Single Replay Icon INSIDE Cyan Frame */}
          <AnimatePresence mode="wait">
            {overlayState === 'playing' && (
              <motion.div
                key="kinetic-panel"
                initial={{ opacity: 0, x: -24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{
                  opacity: 0,
                  scale: 0.65,
                  x: -32,
                  y: -20,
                  transition: { duration: 0.42, ease: [0.32, 0, 0.2, 1] },
                }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute left-6 top-[44%] w-[min(560px,80%)] -translate-y-1/2 sm:left-9 lg:left-12"
              >
                {/* Top Beat Indicator + Skip Button */}
                <div className="mb-3.5 flex items-center gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#3ce6d8]/40 bg-[#090e14]/75 px-3 py-1 font-mono text-[10.5px] font-bold tracking-[0.18em] text-[#3ce6d8] uppercase backdrop-blur-md">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#3ce6d8] shadow-[0_0_8px_#3ce6d8]" />
                    <span>
                      {currentBeat.num} / 0{KINETIC_BEATS.length} · {currentBeat.tag}
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={handleDismissToIcon}
                    aria-label="타이포 설명 닫기"
                    className="pointer-events-auto inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/18 bg-[#090e14]/70 text-white/65 backdrop-blur-md transition-colors hover:border-[#3ce6d8] hover:text-[#3ce6d8]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Masked Kinetic Headline & Concise 1-Line Subtitle */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${beatIndex}-${playNonce}`}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                  >
                    <div className="overflow-hidden">
                      <motion.h3
                        variants={{
                          hidden: { y: '108%', opacity: 0 },
                          visible: {
                            y: '0%',
                            opacity: 1,
                            transition: { duration: 0.56, ease: [0.16, 1, 0.3, 1] },
                          },
                          exit: {
                            y: '-105%',
                            opacity: 0,
                            transition: { duration: 0.32, ease: [0.4, 0, 1, 1] },
                          },
                        }}
                        className="font-kr text-[clamp(2rem,4.1vw,3.9rem)] leading-[1.08] font-black tracking-[-0.045em] text-white drop-shadow-[0_8px_28px_rgba(0,0,0,0.75)]"
                        style={{ wordBreak: 'keep-all' }}
                      >
                        {currentBeat.line1}
                      </motion.h3>
                    </div>

                    <div className="overflow-hidden">
                      <motion.h3
                        variants={{
                          hidden: { y: '108%', opacity: 0 },
                          visible: {
                            y: '0%',
                            opacity: 1,
                            transition: {
                              duration: 0.62,
                              delay: 0.08,
                              ease: [0.16, 1, 0.3, 1],
                            },
                          },
                          exit: {
                            y: '-105%',
                            opacity: 0,
                            transition: { duration: 0.3, ease: [0.4, 0, 1, 1] },
                          },
                        }}
                        className="font-kr text-[clamp(2rem,4.1vw,3.9rem)] leading-[1.12] font-black tracking-[-0.045em] text-[#3ce6d8] drop-shadow-[0_8px_28px_rgba(0,0,0,0.75)]"
                        style={{ wordBreak: 'keep-all' }}
                      >
                        {currentBeat.line2}
                      </motion.h3>
                    </div>

                    <motion.p
                      variants={{
                        hidden: { y: 16, opacity: 0 },
                        visible: {
                          y: 0,
                          opacity: 1,
                          transition: {
                            duration: 0.5,
                            delay: 0.2,
                            ease: [0.16, 1, 0.3, 1],
                          },
                        },
                        exit: {
                          y: -10,
                          opacity: 0,
                          transition: { duration: 0.24 },
                        },
                      }}
                      className="font-kr mt-3.5 max-w-[440px] text-[clamp(0.9rem,1.12vw,1.1rem)] leading-[1.55] font-semibold tracking-[-0.02em] text-white/88 drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)]"
                      style={{ wordBreak: 'keep-all' }}
                    >
                      {currentBeat.sub}
                    </motion.p>
                  </motion.div>
                </AnimatePresence>

                {/* 4-Beat Animated Progress Rail */}
                <div className="mt-5 flex max-w-[240px] items-center gap-2">
                  {KINETIC_BEATS.map((b, i) => {
                    const isDone = i < beatIndex;
                    const isCurrent = i === beatIndex;
                    return (
                      <div
                        key={b.num}
                        className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/18"
                      >
                        {isDone && <div className="h-full w-full bg-[#3ce6d8]" />}
                        {isCurrent && (
                          <motion.div
                            key={`bar-${beatIndex}-${playNonce}`}
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{
                              duration: BEAT_DURATION_MS / 1000,
                              ease: 'linear',
                            }}
                            style={{ transformOrigin: '0% 50%' }}
                            className="h-full w-full bg-[#3ce6d8]"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* COLLAPSED STATE: Single Floating Luminous Icon Button INSIDE Top-Left of Cyan Frame (auto-hides on close 3D zoom) */}
            {overlayState === 'icon' && !isCloseZoom && (
              <motion.div
                key="collapsed-icon"
                initial={{ opacity: 0, scale: 0.45 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                className="pointer-events-auto absolute left-5 top-5"
              >
                <button
                  type="button"
                  onClick={handleReplayMotion}
                  aria-label="3D 웹 기술 타이포 설명 다시 보기"
                  title="3D 웹 기술 설명 다시 보기"
                  className="group relative flex h-11 w-11 items-center justify-center rounded-full border border-[#3ce6d8]/55 bg-[#090e14]/82 text-[#3ce6d8] shadow-[0_0_24px_rgba(60,230,216,0.28)] backdrop-blur-xl transition-all duration-300 hover:scale-105 hover:border-[#3ce6d8] hover:bg-[#3ce6d8] hover:text-[#090e14]"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 animate-ping rounded-full border border-[#3ce6d8]/40 opacity-45"
                    style={{ animationDuration: '2.8s' }}
                  />
                  <Sparkles className="relative h-5 w-5 transition-transform duration-300 group-hover:rotate-12" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Minimal Closing Strip */}
      <div className="border-t border-white/10 bg-[#05080d]">
        <div className="mx-auto flex max-w-[1820px] flex-col items-center justify-between gap-6 px-[var(--side)] pb-28 pt-10 text-xs md:flex-row">
          <div className="flex items-center gap-3 font-mono font-bold tracking-[0.14em] text-white/55 uppercase">
            <span className="h-2 w-2 rounded-full bg-[#3ce6d8]" />
            <span>03 · INTERACTIVE &amp; 3D WEB · {active.name.toUpperCase()}</span>
          </div>

          <Magnetic strength={0.38} cursorVariant="pointer">
            <button
              type="button"
              onClick={onBackToOcean}
              className="group inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/[0.05] px-5 py-2.5 font-mono text-[11px] font-bold tracking-[0.14em] text-white uppercase transition-all duration-300 hover:border-[#3ce6d8] hover:bg-[#3ce6d8] hover:text-[#090e14]"
            >
              <ArrowUp className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5" />
              <span>Back to Ocean</span>
            </button>
          </Magnetic>

          <div className="font-mono font-bold tracking-[0.14em] text-white/40 uppercase">
            NEXT · BRAND WEBSITES 1P →
          </div>
        </div>
      </div>
    </section>
  );
};
