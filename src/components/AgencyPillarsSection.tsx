'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp, Compass, Cpu, Sparkles } from 'lucide-react';
import { useCursor } from '../context/CursorContext';
import { Magnetic } from './Magnetic';
import { InquiryBanner } from './InquiryBanner';

gsap.registerPlugin(ScrollTrigger);

const AUTO_ADVANCE_IDLE_MS = 2000;

interface AgencyPillarsSectionProps {
  activeIndex: number;
  onSelectCard: (index: number) => void;
  onEnterDeck: (cardIndex?: number) => void;
  onBackToOcean: () => void;
  paused?: boolean;
}

interface PillarData {
  num: string;
  tag: string;
  titleEn: string;
  titleKr: string;
  desc: string;
  metricValue: string;
  metricLabel: string;
  specs: string[];
  figureLabel: string;
  cursorLabel: string;
  image: string;
  surfaceBg: string;
  borderColor: string;
  edgeFadeFrom: string;
  icon: 'artist' | 'ai' | 'nomad';
}

const PILLARS: PillarData[] = [
  {
    num: '01',
    tag: 'CREATIVE DIRECTION',
    titleEn: 'ARTIST DIRECTION',
    titleKr: '템플릿이 아닌, 브랜드 고유의 예술적 감각',
    desc: '기계적인 양산형 템플릿을 단호히 거부합니다. 아티스트 디렉터의 미학적 시선으로 브랜드만의 조형 언어, 타이포그래피, 인터랙션을 처음부터 조각합니다.',
    metricValue: '0%',
    metricLabel: 'Template Reuse',
    specs: ['EDITORIAL ART', 'BESPOKE MOTION', 'WEBGL CRAFT'],
    figureLabel: 'FIG. 01 — OBSIDIAN MONOLITH',
    cursorLabel: 'CLICK · NEXT',
    image: '/assets/pillar-01-artist.jpg',
    surfaceBg: 'linear-gradient(135deg, #090e14 0%, #0d141c 58%, #070b10 100%)',
    borderColor: 'rgba(60, 230, 216, 0.22)',
    edgeFadeFrom: '#090e14',
    icon: 'artist',
  },
  {
    num: '02',
    tag: 'AI PIPELINE',
    titleEn: 'AI ACCELERATION',
    titleKr: '상상에서 구현까지 압축하는 AI 파이프라인',
    desc: '기획·비주얼 디렉팅·인터랙션 엔지니어링 전 공정에 자체 AI 워크플로우를 직결했습니다. 아이디어가 식기 전에 압도적인 밀도의 프로토타입과 완성본을 도출합니다.',
    metricValue: '3.4×',
    metricLabel: 'Faster Craft Velocity',
    specs: ['AI ARCHITECTURE', 'GENERATIVE VISUAL', 'REALTIME CODE'],
    figureLabel: 'FIG. 02 — OPTICAL PRISM',
    cursorLabel: 'CLICK · NEXT',
    image: '/assets/pillar-02-ai.jpg',
    surfaceBg: 'linear-gradient(135deg, #072329 0%, #0a353d 56%, #06181e 100%)',
    borderColor: 'rgba(60, 230, 216, 0.36)',
    edgeFadeFrom: '#082a31',
    icon: 'ai',
  },
  {
    num: '03',
    tag: 'GLOBAL EXECUTION',
    titleEn: 'NOMAD EXECUTION',
    titleKr: '시차와 국경을 넘는 경계 없는 실행력',
    desc: '서울·발리·리스본·도쿄—물리적 사무실의 한계를 지운 디지털 노마드 크루가 전 세계의 레퍼런스와 에너지를 흡수해 가장 기민하고 밀도 높게 완성합니다.',
    metricValue: '4 ZONES',
    metricLabel: 'Borderless Sync',
    specs: ['ASYNC PRECISION', 'GLOBAL CULTURE', 'HIGH-DENSITY TEAM'],
    figureLabel: 'FIG. 03 — NOMAD COMPASS',
    cursorLabel: 'CLICK · REPLAY',
    image: '/assets/pillar-03-nomad.jpg',
    surfaceBg: 'linear-gradient(135deg, #121820 0%, #1a232e 58%, #0c1117 100%)',
    borderColor: 'rgba(255, 255, 255, 0.18)',
    edgeFadeFrom: '#141b24',
    icon: 'nomad',
  },
];

const renderPillarIcon = (type: PillarData['icon']) => {
  if (type === 'artist') return <Sparkles className="h-3.5 w-3.5 text-[#3ce6d8]" />;
  if (type === 'ai') return <Cpu className="h-3.5 w-3.5 text-[#3ce6d8]" />;
  return <Compass className="h-3.5 w-3.5 text-[#3ce6d8]" />;
};

export const AgencyPillarsSection: React.FC<AgencyPillarsSectionProps> = ({
  activeIndex,
  onSelectCard,
  onEnterDeck,
  onBackToOcean,
  paused = false,
}) => {
  const leadBlockRef = useRef<HTMLDivElement>(null);
  const deckStageRef = useRef<HTMLDivElement>(null);
  const activeIndexRef = useRef(activeIndex);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);

  const [isDeckInView, setIsDeckInView] = useState(false);
  // Deterministic initial height for SSR/client hydration parity; synced to window.innerHeight on mount
  const [viewportH, setViewportH] = useState(900);
  const [idleCycleKey, setIdleCycleKey] = useState(0);
  const [hoveredCard, setHoveredCard] = useState<number | null>(null);
  const [cardSpot, setCardSpot] = useState({ x: 50, y: 50 });
  const { setCursor, resetCursor } = useCursor();

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  // Keep viewport height synced so waiting cards stay 100% outside any display height (including QHD/4K)
  useEffect(() => {
    const onResize = () => setViewportH(window.innerHeight);
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Lead-in entrance choreography
  useLayoutEffect(() => {
    const lead = leadBlockRef.current;
    if (!lead) return;

    const ctx = gsap.context(() => {
      gsap.from('.pillars-lead-reveal', {
        y: 32,
        opacity: 0,
        stagger: 0.08,
        duration: 0.85,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: lead,
          start: 'top 84%',
          toggleActions: 'play none none reverse',
        },
      });

      gsap.from('.pillars-lead-rule', {
        scaleX: 0,
        transformOrigin: 'left center',
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: lead,
          start: 'top 86%',
          toggleActions: 'play none none reverse',
        },
      });
    }, lead);

    return () => ctx.revert();
  }, []);

  // Track whether the 100svh 3D Card Deck stage is cleanly locked in view
  useEffect(() => {
    const deck = deckStageRef.current;
    if (!deck) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setIsDeckInView(Boolean(entry && entry.intersectionRatio >= 0.65));
      },
      { threshold: [0.2, 0.65, 0.9] }
    );
    observer.observe(deck);
    return () => observer.disconnect();
  }, []);

  // =========================================================================
  // 2-SECOND MOUSE-IDLE AUTO-ADVANCE ENGINE
  // If there is no mouse movement for >= 2s while viewing the deck, the next
  // card smoothly rises automatically. Moving the mouse resets the 2s timer.
  // =========================================================================
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !isDeckInView || paused) return;

    let timerId = 0;

    const scheduleAutoAdvance = () => {
      window.clearTimeout(timerId);
      setIdleCycleKey((k) => k + 1);
      timerId = window.setTimeout(() => {
        const nextIdx = (activeIndexRef.current + 1) % PILLARS.length;
        onSelectCard(nextIdx);
      }, AUTO_ADVANCE_IDLE_MS);
    };

    const onPointerMove = (e: PointerEvent) => {
      const prev = lastPointerRef.current;
      // Ignore microscopic sensor jitter (< 4px) so stationary mice still trigger 2s auto-advance
      if (prev && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 4) return;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      scheduleAutoAdvance();
    };

    scheduleAutoAdvance();
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [isDeckInView, paused, activeIndex, onSelectCard]);

  const handleCardMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setCardSpot({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  const handleCardClick = (idx: number) => {
    if (idx !== activeIndex) return;
    onSelectCard((activeIndex + 1) % PILLARS.length);
  };

  const activePillar = PILLARS[activeIndex] ?? PILLARS[0];
  const offscreenY = Math.max(viewportH + 180, 1200);

  return (
    <section
      id="section-pillars"
      aria-label="Section 2 — Agency Pillars"
      className="relative z-10 w-full bg-[#f4f4f0] text-[#090e14]"
    >
      {/* ============================================================
          FULL-MONITOR PAGE A: INQUIRY STRIP BANNER + SECTION 2 LEAD-IN
          Occupies a full 100svh so Section 2 Deck never peeks cut-off below
         ============================================================ */}
      <div
        id="inquiry-pillars-intro"
        ref={leadBlockRef}
        className="flex min-h-[100svh] flex-col bg-[#f4f4f0] pt-[80px]"
      >
        {/* Full-Bleed Dark Obsidian Project Inquiry Strip Banner */}
        <InquiryBanner />

        {/* Vertically Balanced Editorial Lead-In Filling Remaining Viewport */}
        <div className="mx-auto flex w-full max-w-[1620px] flex-1 flex-col justify-center px-[var(--side)] pb-24 pt-12 lg:pb-28 lg:pt-14">
          <div className="pillars-lead-reveal mb-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 font-mono text-[11px] font-bold tracking-[0.2em] text-[#0b7a80] uppercase">
              <span className="inline-block h-2 w-2 bg-[#0b7a80]" />
              <span>02 · AGENCY PILLARS — HOW WE CRAFT</span>
            </div>
            <span className="font-mono text-[11px] font-bold tracking-[0.18em] text-[#090e14]/45 uppercase">
              03 CORE ENGINES · INTERACTIVE 3D DECK
            </span>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="pillars-lead-reveal lg:col-span-7">
              <h2
                className="font-kr text-[clamp(2.3rem,4.7vw,4.55rem)] leading-[1.12] font-extrabold tracking-[-0.045em] text-[#090e14]"
                style={{ wordBreak: 'keep-all' }}
              >
                아티스트의 시선,
                <br />
                <span className="text-[#0b7a80]">AI의 속도,</span> 노마드의 실행력.
              </h2>
            </div>

            <div className="pillars-lead-reveal flex flex-col gap-5 lg:col-span-5 lg:pl-6">
              <p
                className="font-kr text-[clamp(0.95rem,1.12vw,1.1rem)] leading-[1.78] font-medium tracking-[-0.02em] text-[#3a434c]"
                style={{ wordBreak: 'keep-all' }}
              >
                전통적인 웹 에이전시의 분업 구조로는 지금의 속도와 예술적 밀도를 동시에 잡을 수
                없습니다. UXBIZTECH은 세 가지 핵심 엔진을 하나의 유기적인 파이프라인으로 결합해
                브랜드 웹사이트의 새로운 기준을 설계합니다.
              </p>

              <div className="flex flex-wrap items-center gap-2.5">
                {PILLARS.map((p, idx) => (
                  <Magnetic key={p.num} strength={0.22} cursorVariant="pointer">
                    <button
                      type="button"
                      onClick={() => onEnterDeck(idx)}
                      className="inline-flex items-center gap-2 rounded-full border border-[#090e14]/15 bg-white/85 px-3.5 py-1.5 font-mono text-[11px] font-bold tracking-[0.12em] text-[#090e14]/80 uppercase transition-all duration-300 hover:border-[#0b7a80] hover:bg-[#090e14] hover:text-[#3ce6d8]"
                    >
                      <span className="text-[#0b7a80]">{p.num}</span>
                      <span>{p.titleEn.split(' ')[0]}</span>
                    </button>
                  </Magnetic>
                ))}
              </div>
            </div>
          </div>

          <div className="pillars-lead-rule mt-12 h-[1px] w-full bg-[#090e14]/14" />

          {/* Clean Cue to Enter the Full-Screen 3D Card Deck */}
          <div className="pillars-lead-reveal mt-8 flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold tracking-[0.16em] text-[#090e14]/45 uppercase">
              WHEEL · CLICK · OR WAIT 2S IN DECK
            </span>
            <Magnetic strength={0.3} cursorVariant="pointer">
              <button
                type="button"
                onClick={() => onEnterDeck(0)}
                className="group inline-flex items-center gap-2.5 rounded-full border border-[#090e14]/20 bg-white px-4 py-2 font-mono text-[11px] font-bold tracking-[0.14em] text-[#090e14] uppercase transition-all duration-300 hover:border-[#090e14] hover:bg-[#090e14] hover:text-[#3ce6d8]"
              >
                <span>ENTER 3D PILLARS</span>
                <ArrowDown className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-y-0.5" />
              </button>
            </Magnetic>
          </div>
        </div>
      </div>

      {/* ============================================================
          FULL-MONITOR PAGE B: EXACT 100SVH 3D STACKING CARD STAGE
          - Flush full-screen fit on every monitor (1280x800 to 2560x1440 / 4K)
          - Smooth ambient continuous background text drift (never scroll-jerky)
          - 2s mouse-idle auto-advance + click + single-wheel card stepping
         ============================================================ */}
      <div
        id="section-pillars-deck"
        ref={deckStageRef}
        className="relative h-[100svh] min-h-[680px] w-full overflow-hidden border-t border-[#090e14]/10 bg-[#f4f4f0]"
      >
        {/* Subtle Architectural Drafting Lines */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="mx-auto flex h-full max-w-[1620px] justify-between px-[var(--side)]">
            <div className="h-full w-[1px] bg-[#090e14]/[0.055]" />
            <div className="hidden h-full w-[1px] bg-[#090e14]/[0.045] md:block" />
            <div className="h-full w-[1px] bg-[#090e14]/[0.055]" />
          </div>
          <div className="absolute inset-x-0 top-1/2 h-[1px] bg-[#090e14]/[0.05]" />
        </div>

        {/* Continuous Ambient Opposing Background Typography (Smooth Infinite Flow) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 flex flex-col justify-between overflow-hidden py-[84px] select-none"
        >
          <div className="overflow-hidden">
            <div className="pillar-marquee-left font-grotesk text-[clamp(5.2rem,14vw,14.5rem)] leading-[0.84] font-extrabold tracking-[-0.06em] text-[#090e14]/[0.075]">
              <span className="shrink-0 whitespace-nowrap pr-14">
                ARTIST&nbsp;·&nbsp;CRAFT&nbsp;·&nbsp;VISION&nbsp;·&nbsp;ARTIST&nbsp;·&nbsp;CRAFT&nbsp;·&nbsp;VISION&nbsp;·
              </span>
              <span className="shrink-0 whitespace-nowrap pr-14">
                ARTIST&nbsp;·&nbsp;CRAFT&nbsp;·&nbsp;VISION&nbsp;·&nbsp;ARTIST&nbsp;·&nbsp;CRAFT&nbsp;·&nbsp;VISION&nbsp;·
              </span>
            </div>
          </div>

          <div className="overflow-hidden">
            <div className="pillar-marquee-right font-grotesk text-[clamp(5.2rem,14vw,14.5rem)] leading-[0.84] font-extrabold tracking-[-0.06em] text-[#0b7a80]/[0.095]">
              <span className="shrink-0 whitespace-nowrap pr-14">
                ENGINE&nbsp;·&nbsp;SPEED&nbsp;·&nbsp;NOMAD&nbsp;·&nbsp;ENGINE&nbsp;·&nbsp;SPEED&nbsp;·&nbsp;NOMAD&nbsp;·
              </span>
              <span className="shrink-0 whitespace-nowrap pr-14">
                ENGINE&nbsp;·&nbsp;SPEED&nbsp;·&nbsp;NOMAD&nbsp;·&nbsp;ENGINE&nbsp;·&nbsp;SPEED&nbsp;·&nbsp;NOMAD&nbsp;·
              </span>
            </div>
          </div>
        </div>

        {/* Top HUD Rail (Cleanly clears fixed Global Header & scrim) */}
        <div className="relative z-20 mx-auto flex max-w-[min(1380px,88vw)] items-center justify-between gap-4 px-[var(--side)] pt-[94px] lg:pt-[100px]">
          <div className="flex items-center gap-2.5 font-mono text-[11px] font-bold tracking-[0.16em] text-[#090e14] uppercase">
            <span className="inline-flex h-5 items-center rounded bg-[#090e14] px-2 text-[10px] text-[#3ce6d8]">
              {activePillar.num} / 03
            </span>
            <span className="hidden text-[#090e14]/75 sm:inline">{activePillar.titleEn}</span>
          </div>

          {/* Segmented 3-Card Progress + Live 2s Idle Auto-Advance Fill */}
          <div className="hidden flex-1 max-w-[360px] items-center gap-2 md:flex">
            {PILLARS.map((pillar, idx) => {
              const isPast = idx < activeIndex;
              const isCurrent = idx === activeIndex;
              return (
                <div
                  key={pillar.num}
                  className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-[#090e14]/12"
                >
                  {isPast && <div className="h-full w-full bg-[#090e14]" />}
                  {isCurrent && isDeckInView && !paused && (
                    <div
                      key={`${activeIndex}-${idleCycleKey}`}
                      className="pillar-idle-progress h-full w-full bg-gradient-to-r from-[#0b7a80] to-[#3ce6d8]"
                    />
                  )}
                  {isCurrent && (!isDeckInView || paused) && (
                    <div className="h-full w-1/3 bg-[#0b7a80]" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Clickable Pillar Step Pills */}
          <div className="flex items-center gap-1.5">
            {PILLARS.map((pillar, idx) => {
              const isActive = idx === activeIndex;
              return (
                <Magnetic key={pillar.num} strength={0.25} cursorVariant="pointer">
                  <button
                    type="button"
                    onClick={() => onSelectCard(idx)}
                    aria-label={`${pillar.num} ${pillar.titleEn} 카드로 이동`}
                    aria-current={isActive ? 'step' : undefined}
                    className={`flex h-7 items-center gap-1.5 rounded-full border px-3 font-mono text-[10px] font-bold tracking-[0.14em] transition-all duration-300 ${
                      isActive
                        ? 'border-[#090e14] bg-[#090e14] text-[#3ce6d8] shadow-[0_6px_16px_rgba(9,14,20,0.18)]'
                        : 'border-[#090e14]/15 bg-white/85 text-[#090e14]/60 hover:border-[#0b7a80] hover:text-[#090e14]'
                    }`}
                  >
                    <span>{pillar.num}</span>
                  </button>
                </Magnetic>
              );
            })}
          </div>
        </div>

        {/* 3D Perspective Card Stack Stage (Centered cleanly between Top HUD & Bottom CTA Pill) */}
        <div
          className="relative z-10 mx-auto flex h-[calc(100svh-134px)] max-w-[min(1380px,88vw)] items-center justify-center px-[var(--side)] pb-[74px] pt-[30px]"
          style={{ perspective: '1400px' }}
        >
          <div className="relative h-[min(680px,calc(100svh-280px))] min-h-[410px] w-full">
            {PILLARS.map((pillar, idx) => {
              const isActive = idx === activeIndex;
              const isBehind = idx < activeIndex;
              const isWaiting = idx > activeIndex;
              const depth = Math.max(0, activeIndex - idx);

              const targetY = isWaiting ? offscreenY : isBehind ? -28 * depth : 0;
              const targetScale = isWaiting ? 0.96 : isBehind ? 1 - 0.065 * depth : 1;
              const targetRotateX = isWaiting ? -6 : isBehind ? 4 + (depth - 1) * 2 : 0;
              const targetOpacity = isWaiting ? 0 : 1;
              const veilOpacity = isBehind ? (depth === 1 ? 0.36 : 0.58) : 0;

              return (
                <motion.article
                  key={pillar.num}
                  initial={false}
                  animate={{
                    y: targetY,
                    scale: targetScale,
                    rotateX: targetRotateX,
                    opacity: targetOpacity,
                  }}
                  transition={{
                    duration: 0.85,
                    ease: [0.22, 1, 0.36, 1],
                    opacity: { duration: isWaiting ? 0.35 : 0.25 },
                  }}
                  onClick={() => handleCardClick(idx)}
                  onMouseMove={handleCardMouseMove}
                  onMouseEnter={() => {
                    if (!isActive) return;
                    setHoveredCard(idx);
                    setCursor('accent', pillar.cursorLabel);
                  }}
                  onMouseLeave={() => {
                    setHoveredCard(null);
                    resetCursor();
                  }}
                  aria-hidden={isWaiting}
                  style={{
                    zIndex: idx + 1,
                    background: pillar.surfaceBg,
                    borderColor: pillar.borderColor,
                    transformOrigin: 'center top',
                    transformStyle: 'preserve-3d',
                    pointerEvents: isActive ? 'auto' : 'none',
                    visibility: isWaiting ? 'hidden' : 'visible',
                  }}
                  className="pillar-stack-card group absolute inset-0 grid grid-cols-1 overflow-hidden rounded-[26px] border text-white shadow-[0_32px_90px_rgba(9,14,20,0.28)] will-change-transform md:grid-cols-12"
                >
                  {/* Top Metallic Specular Hairline */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent"
                  />

                  {/* Subtle Interactive Hover Spotlight Across Card */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
                    style={{
                      opacity: hoveredCard === idx && isActive ? 1 : 0,
                      background: `radial-gradient(460px circle at ${cardSpot.x}% ${cardSpot.y}%, rgba(60, 230, 216, 0.14), transparent 62%)`,
                    }}
                  />

                  {/* Left Editorial Specification Panel */}
                  <div className="relative z-10 flex flex-col justify-between p-6 sm:p-8 lg:p-11 md:col-span-6">
                    {/* Top Badge Row */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="font-grotesk text-2xl font-extrabold tracking-[-0.04em] text-[#3ce6d8] lg:text-[30px]">
                          {pillar.num}
                        </span>
                        <span className="font-mono text-[11px] font-bold tracking-[0.14em] text-white/35">
                          / 03
                        </span>
                      </div>

                      <div className="inline-flex items-center gap-1.5 rounded-full border border-[#3ce6d8]/30 bg-white/[0.04] px-3 py-1 font-mono text-[10px] font-bold tracking-[0.15em] text-[#3ce6d8] uppercase">
                        {renderPillarIcon(pillar.icon)}
                        <span>{pillar.tag}</span>
                      </div>
                    </div>

                    {/* Core Titles & Manifesto Description */}
                    <div className="my-auto py-4 lg:py-6">
                      <h3 className="font-grotesk text-[clamp(1.7rem,2.75vw,2.75rem)] leading-[1.02] font-extrabold tracking-[-0.045em] text-white">
                        {pillar.titleEn}
                      </h3>
                      <p
                        className="font-kr mt-3 text-[clamp(1.02rem,1.3vw,1.3rem)] leading-[1.38] font-bold tracking-[-0.03em] text-[#3ce6d8]"
                        style={{ wordBreak: 'keep-all' }}
                      >
                        {pillar.titleKr}
                      </p>
                      <p
                        className="font-kr mt-3.5 text-[clamp(0.84rem,0.98vw,1rem)] leading-[1.74] font-medium tracking-[-0.015em] text-white/74"
                        style={{ wordBreak: 'keep-all' }}
                      >
                        {pillar.desc}
                      </p>
                    </div>

                    {/* Bottom Metric + Spec Tags Bar */}
                    <div className="border-t border-white/12 pt-4">
                      <div className="flex flex-wrap items-end justify-between gap-4">
                        <div>
                          <div className="font-grotesk text-xl font-extrabold tracking-[-0.04em] text-white lg:text-2xl">
                            {pillar.metricValue}
                          </div>
                          <div className="font-mono text-[10px] font-semibold tracking-[0.14em] text-white/48 uppercase">
                            {pillar.metricLabel}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {pillar.specs.map((spec) => (
                            <span
                              key={spec}
                              className="rounded-md border border-white/12 bg-white/[0.04] px-2.5 py-1 font-mono text-[9.5px] font-bold tracking-[0.12em] text-white/75 uppercase"
                            >
                              {spec}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Museum-Grade Studio Photography Panel */}
                  <div className="relative order-first h-[150px] overflow-hidden bg-[#060a0f] sm:h-[185px] md:order-last md:col-span-6 md:h-full">
                    <motion.img
                      src={pillar.image}
                      alt={`${pillar.titleEn} — ${pillar.titleKr}`}
                      loading="eager"
                      initial={false}
                      animate={{ scale: isActive ? 1 : 1.12 }}
                      transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
                      className="pillar-card-img h-full w-full object-cover will-change-transform"
                    />

                    {/* Subtle Seamless Seam Blend into Left Panel on Desktop */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 hidden w-16 md:block"
                      style={{
                        background: `linear-gradient(to right, ${pillar.edgeFadeFrom}, transparent)`,
                      }}
                    />

                    {/* Subtle Studio Vignette */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060a0f]/65 via-transparent to-[#060a0f]/20"
                    />

                    {/* Architectural Corner Crosshair */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-5 top-5 flex h-4 w-4 items-center justify-center text-[#3ce6d8]/65"
                    >
                      <span className="absolute h-[1px] w-full bg-current" />
                      <span className="absolute h-full w-[1px] bg-current" />
                    </span>

                    {/* Specimen Figure Caption */}
                    <div className="pointer-events-none absolute bottom-4 left-5 right-5 flex items-center justify-between gap-2">
                      <span className="rounded-full border border-white/15 bg-[#090e14]/70 px-3 py-1 font-mono text-[9.5px] font-bold tracking-[0.16em] text-white/80 uppercase backdrop-blur-md">
                        {pillar.figureLabel}
                      </span>
                      <span className="font-mono text-[9.5px] font-bold tracking-[0.16em] text-[#3ce6d8]/85 uppercase">
                        CLICK OR SCROLL →
                      </span>
                    </div>
                  </div>

                  {/* Depth Dimming Veil when Card Recedes into the 3D Stack */}
                  <motion.div
                    aria-hidden="true"
                    initial={false}
                    animate={{ opacity: veilOpacity }}
                    transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                    className="pillar-card-veil pointer-events-none absolute inset-0 z-30 bg-[#04070b]"
                  />
                </motion.article>
              );
            })}
          </div>
        </div>
      </div>

      {/* ============================================================
          CLOSING ARCHITECTURAL STRIP (Room for Floating CTA Pill)
         ============================================================ */}
      <div className="border-t border-[#090e14]/12 bg-[#f4f4f0]">
        <div className="mx-auto flex max-w-[1620px] flex-col items-center justify-between gap-6 px-[var(--side)] pb-28 pt-10 text-xs md:flex-row">
          <div className="flex items-center gap-3 font-mono font-bold tracking-[0.14em] text-[#090e14]/60 uppercase">
            <span className="h-2 w-2 rounded-full bg-[#0b7a80]" />
            <span>CHAPTER 02 COMPLETE · AGENCY PILLARS</span>
          </div>

          <Magnetic strength={0.38} cursorVariant="pointer">
            <button
              type="button"
              onClick={onBackToOcean}
              className="group inline-flex items-center gap-2.5 rounded-full border border-[#090e14]/25 bg-white px-5 py-2.5 font-mono text-[11px] font-bold tracking-[0.14em] text-[#090e14] uppercase transition-all duration-300 hover:border-[#090e14] hover:bg-[#090e14] hover:text-[#3ce6d8]"
            >
              <ArrowUp className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5" />
              <span>Back to Ocean</span>
            </button>
          </Magnetic>

          <div className="font-mono font-bold tracking-[0.14em] text-[#090e14]/45 uppercase">
            NEXT · 03 CAPABILITIES →
          </div>
        </div>
      </div>
    </section>
  );
};
