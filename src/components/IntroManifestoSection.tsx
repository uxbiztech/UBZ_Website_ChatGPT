'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowDown, ArrowUpRight, Compass, Globe } from 'lucide-react';
import { useCursor } from '../context/CursorContext';
import { Magnetic } from './Magnetic';
import { ScrambleText, SplitChars } from './KineticText';
import { InceptionTopCanvas } from './InceptionTopCanvas';
import { TypewriterSequence, type TypeLine } from './TypewriterText';

gsap.registerPlugin(ScrollTrigger);

interface IntroManifestoSectionProps {
  onDarkTheaterChange: (inDark: boolean) => void;
}

interface NomadClock {
  city: string;
  time: string;
}

const NOMAD_ZONES = [
  { city: 'SEL', tz: 'Asia/Seoul' },
  { city: 'DPS', tz: 'Asia/Makassar' },
  { city: 'LIS', tz: 'Europe/Lisbon' },
  { city: 'TYO', tz: 'Asia/Tokyo' },
];

const ACT1A_EYEBROW_LINES: TypeLine[] = [
  {
    segments: [
      { text: '감각을 코드로,', pauseAfter: 340, speed: 0.72 },
      { text: ' 상상을 웹으로', speed: 0.72 },
    ],
  },
];

// Explicit 3-line character-by-character typing: drops to each new line, blinks for ~1 second, then resumes typing!
const ACT1A_INTRO_LINES: TypeLine[] = [
  {
    segments: [{ text: '우리는 AI로 웹사이트를 제작하는 웹 에이전시입니다.', speed: 0.9 }],
  },
  {
    segments: [{ text: '전 세계를 무대로 일하는 디지털 노마드로서,', speed: 0.9 }],
  },
  {
    segments: [{ text: '아티스트의 직관에 AI의 압도적인 힘을 싣습니다.', speed: 0.92 }],
  },
];

const ACT1A_RIGHT_EN_LINES: TypeLine[] = [
  {
    segments: [
      { text: 'Where human artistry meets artificial intelligence,', pauseAfter: 460, speed: 0.48 },
      { text: ' engineered by borderless digital nomads.', speed: 0.48 },
    ],
  },
];

const CALLOUT_01_LINES: TypeLine[] = [
  { segments: [{ text: '아티스트의 직관에 AI 엔진 직결 중', speed: 0.68 }] },
];

const CALLOUT_02_LINES: TypeLine[] = [
  { segments: [{ text: '여권과 노트북 하나면 여기가 바로 스튜디오', speed: 0.66 }] },
];

const CALLOUT_03_LINES: TypeLine[] = [
  {
    segments: [
      { text: '(급 진지) ', pauseAfter: 420, speed: 0.72 },
      { text: '평범한 웹사이트는 안 만듭니다.', speed: 0.66 },
    ],
  },
];

// Act 1B Dark Theater — Realistic 3-line Korean manifesto with ~1s blinking pause at each new line
const MANIFESTO_KR_LINES: TypeLine[] = [
  {
    className:
      'text-[clamp(1.02rem,1.45vw,1.42rem)] leading-[1.68] font-bold tracking-[-0.025em] text-white/95',
    segments: [
      { text: '우리는 AI를 이용해 브랜드의 웹사이트를 제작하는 크리에이티브 웹 에이전시입니다.', speed: 0.92 },
    ],
  },
  {
    className:
      'text-[clamp(1.02rem,1.45vw,1.42rem)] leading-[1.68] font-bold tracking-[-0.025em] text-white/95',
    segments: [
      { text: '물리적 사무실의 경계를 허문 디지털 노마드들이 전 세계에서 연결되어,', speed: 0.92 },
    ],
  },
  {
    className:
      'text-[clamp(1.08rem,1.58vw,1.54rem)] leading-[1.68] font-extrabold tracking-[-0.025em] text-[#3ce6d8]',
    segments: [
      { text: '기계가 대체할 수 없는 아티스트의 감성에 AI의 압도적인 힘을 싣습니다.', speed: 0.95 },
    ],
  },
];

const IDENTITY_ROWS = [
  {
    num: '01',
    tag: 'AI-NATIVE WEB AGENCY',
    title: 'AI로 웹의 기준을 새로 씁니다',
    desc: '기획·UX 아키텍처·카피·비주얼·인터랙션 개발 전 공정에 자체 AI 워크플로우를 통합해, 기존 에이전시로는 불가능했던 밀도와 완성도를 구현합니다.',
    details: [
      'AI 리서치·IA 설계 및 실시간 프로토타이핑 파이프라인',
      'GSAP · WebGL · Framer Motion 기반 하이엔드 인터랙션 엔지니어링',
      '브랜드 전환율과 심미성을 동시에 끌어올리는 퍼포먼스 최적화',
    ],
    cursor: 'AI WEB',
  },
  {
    num: '02',
    tag: 'ARTIST AI DIRECTION',
    title: '아티스트의 직관에 AI의 힘을 싣습니다',
    desc: '기계적인 템플릿이 아니라, 아티스트의 미학적 시선과 디렉팅 위에 AI 생성 엔진을 결합해 브랜드 고유의 예술적 디지털 경험을 빚어냅니다.',
    details: [
      '아티스트 디렉터가 주도하는 비주얼 컨셉 & 에디토리얼 아트 디렉션',
      '브랜드 맞춤형 커스텀 AI 비주얼·3D 셰이더·인터랙티브 오브제 제작',
      '어디서도 본 적 없는 브랜드 고유의 타이포그래피와 모션 언어 구축',
    ],
    cursor: 'ARTIST AI',
  },
  {
    num: '03',
    tag: 'DIGITAL NOMAD COLLECTIVE',
    title: '경계 없는 디지털 노마드로 연결됩니다',
    desc: '서울·발리·리스본·도쿄 어디서나 노트북 하나로 연결되는 노마드 크리에이터들이 동시대의 생생한 영감과 글로벌 감각을 웹사이트에 담아냅니다.',
    details: [
      '글로벌 타임존을 넘나드는 비동기(Async) 고밀도 크리에이티브 스프린트',
      '불필요한 형식은 덜고 결과물의 완성도에 100% 집중하는 스튜디오 문화',
      '세계 각지의 디자인·아트 신(Scene)에서 흡수한 동시대적 감도',
    ],
    cursor: 'NOMAD',
  },
];

function formatCityTimes(): NomadClock[] {
  const now = new Date();
  return NOMAD_ZONES.map(({ city, tz }) => {
    try {
      const time = new Intl.DateTimeFormat('en-GB', {
        timeZone: tz,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(now);
      return { city, time };
    } catch {
      return { city, time: '--:--' };
    }
  });
}

export const IntroManifestoSection: React.FC<IntroManifestoSectionProps> = ({
  onDarkTheaterChange,
}) => {
  const rootRef = useRef<HTMLElement>(null);
  const apertureRef = useRef<HTMLDivElement>(null);
  const act1ARef = useRef<HTMLDivElement>(null);
  const act1BRef = useRef<HTMLDivElement>(null);
  const act1CRef = useRef<HTMLDivElement>(null);

  const { setCursor, resetCursor } = useCursor();
  const [clocks, setClocks] = useState<NomadClock[]>(() =>
    NOMAD_ZONES.map(({ city }) => ({ city, time: '--:--' }))
  );
  const [act1ATyping, setAct1ATyping] = useState(false);
  const [scrambleActive, setScrambleActive] = useState(false);
  const [neonPowered, setNeonPowered] = useState(false);
  const [theaterTyping, setTheaterTyping] = useState(false);
  const [theaterPct, setTheaterPct] = useState('00');
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [expandedRow, setExpandedRow] = useState<number | null>(0);

  useEffect(() => {
    setClocks(formatCityTimes());
    const id = window.setInterval(() => setClocks(formatCityTimes()), 15000);
    return () => window.clearInterval(id);
  }, []);

  // Keep downstream ScrollTrigger coordinates synced when an identity accordion opens/closes
  useEffect(() => {
    const t = window.setTimeout(() => ScrollTrigger.refresh(), 460);
    return () => window.clearTimeout(t);
  }, [expandedRow]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const ctx = gsap.context(() => {
      // ============================================================
      // STEP 0 -> 1: APERTURE UNFOLD TRANSITION
      // ============================================================
      if (apertureRef.current) {
        gsap.fromTo(
          apertureRef.current,
          { clipPath: 'inset(0% 4% 0% 4% round 40px)' },
          {
            clipPath: 'inset(0% 0% 0% 0% round 0px)',
            ease: 'none',
            scrollTrigger: {
              trigger: root,
              start: 'top 95%',
              end: 'top 15%',
              scrub: 0.85,
            },
          }
        );
      }

      // ============================================================
      // ACT 1A — UNIFIED 3D INCEPTION SPINNING TOP + KINETIC TYPE + CALLOUTS
      // ============================================================
      ScrollTrigger.create({
        trigger: act1ARef.current,
        start: 'top 74%',
        onEnter: () => setAct1ATyping(true),
        onEnterBack: () => setAct1ATyping(true),
        onLeaveBack: () => setAct1ATyping(false),
      });

      gsap.from('[data-char="hero-left"]', {
        yPercent: 120,
        rotateX: -78,
        opacity: 0,
        duration: 1.0,
        stagger: 0.045,
        ease: 'power4.out',
        scrollTrigger: {
          trigger: act1ARef.current,
          start: 'top 72%',
          toggleActions: 'play none none reverse',
        },
      });

      gsap.from('[data-char="hero-right"]', {
        yPercent: 120,
        rotateX: 78,
        opacity: 0,
        duration: 1.0,
        stagger: 0.045,
        ease: 'power4.out',
        scrollTrigger: {
          trigger: act1ARef.current,
          start: 'top 64%',
          toggleActions: 'play none none reverse',
        },
      });

      gsap.to('.kinetic-drift-left', {
        xPercent: -7,
        scale: 1.04,
        ease: 'none',
        scrollTrigger: {
          trigger: act1ARef.current,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1.05,
        },
      });

      gsap.to('.kinetic-drift-right', {
        xPercent: 7,
        scale: 0.96,
        ease: 'none',
        scrollTrigger: {
          trigger: act1ARef.current,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1.05,
        },
      });

      // Multi-speed parallax on the 3 topmost-layer callouts floating over the 3D scene
      gsap.fromTo(
        '.callout-tier-1',
        { y: 30 },
        {
          y: -44,
          ease: 'none',
          scrollTrigger: {
            trigger: act1ARef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.95,
          },
        }
      );
      gsap.fromTo(
        '.callout-tier-2',
        { y: 46 },
        {
          y: -26,
          ease: 'none',
          scrollTrigger: {
            trigger: act1ARef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 1.12,
          },
        }
      );
      gsap.fromTo(
        '.callout-tier-3',
        { y: 24 },
        {
          y: -52,
          ease: 'none',
          scrollTrigger: {
            trigger: act1ARef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.88,
          },
        }
      );

      // ============================================================
      // ACT 1B — PINNED DARK KINETIC THEATER:
      // [ ARTIST AI ] starts COMPLETELY OFF -> Ignites ONLY AFTER all text placement completes!
      // ============================================================
      let lastPctStr = '00';
      let lastDarkState = false;
      let lastNeonState = false;
      let typingTriggered = false;

      const theaterTl = gsap.timeline({
        scrollTrigger: {
          id: 'act1b-theater',
          trigger: act1BRef.current,
          start: 'top top',
          end: '+=240%',
          pin: true,
          scrub: 1.05,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const pct = String(Math.min(100, Math.round(self.progress * 100))).padStart(2, '0');
            if (pct !== lastPctStr) {
              lastPctStr = pct;
              setTheaterPct(pct);
            }
            const shouldBeDark = self.progress > 0.12 && self.progress < 0.99;
            if (shouldBeDark !== lastDarkState) {
              lastDarkState = shouldBeDark;
              onDarkTheaterChange(shouldBeDark);
            }
            // Neon stays COMPLETELY OFF until all 3 headline rows finish locking into place (~progress 0.60)!
            const shouldIgniteNeon = self.progress >= 0.60;
            if (shouldIgniteNeon !== lastNeonState) {
              lastNeonState = shouldIgniteNeon;
              setNeonPowered(shouldIgniteNeon);
            }
            if (!typingTriggered && self.progress >= 0.62) {
              typingTriggered = true;
              setTheaterTyping(true);
            }
          },
          onEnter: () => setScrambleActive(true),
          onEnterBack: () => {
            setScrambleActive(true);
            onDarkTheaterChange(true);
          },
          onLeave: () => {
            lastDarkState = false;
            onDarkTheaterChange(false);
          },
          onLeaveBack: () => {
            lastDarkState = false;
            lastNeonState = false;
            typingTriggered = false;
            setNeonPowered(false);
            setTheaterTyping(false);
            onDarkTheaterChange(false);
          },
        },
      });

      // Phase 1 (0 -> 0.50): Full-bleed Obsidian Dark Aperture Expansion
      theaterTl.fromTo(
        '.dark-theater-shell',
        { clipPath: 'inset(10% 6% 10% 6% round 28px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 0.5, ease: 'power2.inOut' },
        0
      );

      theaterTl.fromTo(
        '.theater-aura',
        { scale: 0.65, opacity: 0.16 },
        { scale: 1.22, opacity: 0.9, duration: 2.6, ease: 'none' },
        0.1
      );

      theaterTl.to(
        '.theater-crosshair',
        { rotation: 270, ease: 'none', duration: 2.8 },
        0
      );

      theaterTl.fromTo(
        '.theater-progress-fill',
        { scaleY: 0 },
        { scaleY: 1, ease: 'none', duration: 2.8 },
        0
      );

      // Phase 2 (0.35 -> 1.65): Heavy Kinetic Typography locks cleanly into place while Neon is still OFF!
      theaterTl.fromTo(
        '.kinetic-row-1-a',
        { x: -85, opacity: 0.15 },
        { x: 0, opacity: 1, duration: 0.62, ease: 'power3.out' },
        0.35
      );
      theaterTl.fromTo(
        '.kinetic-row-1-b',
        { x: 105, scale: 1.15, opacity: 0.15 },
        { x: 0, scale: 1, opacity: 1, duration: 0.7, ease: 'power3.out' },
        0.38
      );

      theaterTl.fromTo(
        '.kinetic-row-2-a',
        { x: -95, opacity: 0.1 },
        { x: 0, opacity: 1, duration: 0.68, ease: 'power3.out' },
        0.72
      );
      theaterTl.fromTo(
        '.kinetic-bracket-l',
        { x: 24, opacity: 0.15 },
        { x: -4, opacity: 1, duration: 0.72, ease: 'power3.out' },
        0.78
      );
      theaterTl.fromTo(
        '.kinetic-bracket-r',
        { x: -24, opacity: 0.15 },
        { x: 4, opacity: 1, duration: 0.72, ease: 'power3.out' },
        0.78
      );
      theaterTl.fromTo(
        '.kinetic-artist-block',
        { scale: 0.76, y: 20, opacity: 0.25 },
        { scale: 1.0, y: 0, opacity: 1, duration: 0.75, ease: 'power3.out' },
        0.82
      );

      theaterTl.fromTo(
        '.kinetic-row-3-a',
        { x: -70, opacity: 0.1 },
        { x: 0, opacity: 1, duration: 0.62, ease: 'power3.out' },
        1.12
      );
      theaterTl.fromTo(
        '.kinetic-row-3-b',
        { x: 90, scale: 0.92, opacity: 0.1 },
        { x: 0, scale: 1, opacity: 1, duration: 0.65, ease: 'power3.out' },
        1.16
      );
      theaterTl.fromTo(
        '.kinetic-beam',
        { scaleX: 0 },
        { scaleX: 1, duration: 0.5, ease: 'power2.out' },
        1.32
      );

      // Phase 3 (1.68 -> 2.80): All text is now placed -> Neon ignites at progress ~0.60 & Manifesto Panel rises for Typing!
      theaterTl.fromTo(
        '.manifesto-type-panel',
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out' },
        1.68
      );
      // Hold dwell at end of timeline so viewer enjoys the neon flicker + full Korean typing!
      theaterTl.to({}, { duration: 0.65 }, 2.25);

      // ============================================================
      // ACT 1C — AGENCY IDENTITY SNAPSHOT
      // ============================================================
      gsap.from('.identity-rule', {
        scaleX: 0,
        transformOrigin: 'left center',
        duration: 0.9,
        stagger: 0.1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: act1CRef.current,
          start: 'top 78%',
          toggleActions: 'play none none reverse',
        },
      });

      gsap.from('.identity-row-anim', {
        y: 46,
        opacity: 0,
        stagger: 0.13,
        duration: 0.85,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: act1CRef.current,
          start: 'top 72%',
          toggleActions: 'play none none reverse',
        },
      });
    }, root);

    return () => {
      onDarkTheaterChange(false);
      ctx.revert();
    };
  }, [onDarkTheaterChange]);

  return (
    <section
      id="section-intro"
      ref={rootRef}
      aria-label="UXBIZTECH 회사 소개 — Artist AI × Digital Nomad"
      className="relative z-10 -mt-10 bg-[#030b14]"
    >
      {/* Aperture Unfold Shell */}
      <div
        ref={apertureRef}
        className="relative w-full bg-[#f2f3ef] text-[#090e14] will-change-[clip-path]"
      >
        {/* =====================================================================
            ACT 1A: REAL-TIME 3D INCEPTION SPINNING TOP ON 3D BLUEPRINT PAPER CAMERA
            ===================================================================== */}
        <div
          ref={act1ARef}
          className="relative min-h-[112svh] w-full overflow-hidden border-b border-black/12 px-[var(--side)] pb-28 pt-[clamp(104px,13vh,144px)]"
        >
          {/* LAYER 0 (z-0): FULL-BLEED UNIFIED 3D WEBGL2 SCENE
              (2048px Architectural Blueprint Paper + Equations + Endlessly Spinning Inception Top + Realistic Soft Shadows & Reflections) */}
          <div className="absolute inset-0 z-0">
            <InceptionTopCanvas />
          </div>

          {/* Whisper-subtle side readability wash so foreground typography stays crisp across all camera angles */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[5]"
            style={{
              background:
                'linear-gradient(90deg, rgba(242,243,239,0.52) 0%, rgba(242,243,239,0.0) 32%, rgba(242,243,239,0.0) 68%, rgba(242,243,239,0.52) 100%)',
            }}
          />

          {/* LAYER 1 (z-10): TOP EDITORIAL TELEMETRY BAR */}
          <div className="relative z-20 flex flex-wrap items-center justify-between gap-4 border-b border-black/12 pb-5 text-[11px] font-bold tracking-[0.14em] uppercase">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-[#090e14] px-3.5 py-1 font-mono text-[10px] font-bold text-[#3ce6d8]">
                01 / WHO WE ARE
              </span>
              <span className="font-grotesk text-[#090e14]/80">
                AI-POWERED CREATIVE WEB AGENCY
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] font-semibold tracking-[0.08em] text-[#090e14]/80">
              <span className="inline-flex items-center gap-2 text-[#090e14]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0b7a80] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0b7a80]" />
                </span>
                NOMAD LIVE
              </span>
              <div className="hidden items-center gap-3.5 tabular-nums sm:flex">
                {clocks.map((c) => (
                  <span key={c.city} className="inline-flex items-center gap-1">
                    <strong className="font-bold text-[#090e14]">{c.city}</strong>
                    <span className="text-[#090e14]/60">{c.time}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Main 12-Column Editorial Stage */}
          <div className="relative mx-auto mt-8 grid max-w-[1620px] grid-cols-1 items-center gap-8 lg:mt-4 lg:min-h-[78svh] lg:grid-cols-12">
            {/* LEFT COLUMN: Heavy ARTIST. + Fast Comma-Pause Typewriter Intro */}
            <div className="relative z-30 lg:col-span-4 lg:self-start lg:pt-6">
              <div className="mb-3 flex items-center gap-2.5 text-xs font-extrabold tracking-[-0.01em] text-[#0b7a80]">
                <span>[ARTIST AI]</span>
                <span className="h-[1.5px] w-7 bg-[#0b7a80]" />
                <TypewriterSequence
                  lines={ACT1A_EYEBROW_LINES}
                  active={act1ATyping}
                  initialDelay={160}
                  baseSpeed={32}
                  cursorClassName="bg-[#0b7a80]"
                  containerClassName="font-kr font-bold text-[#090e14]/80"
                  keepCursor={false}
                />
              </div>

              <h2 className="kinetic-drift-left whitespace-nowrap font-grotesk text-[clamp(3.6rem,6.9vw,8.2rem)] leading-[0.88] font-extrabold tracking-[-0.06em] text-[#090e14] uppercase">
                <SplitChars text="ARTIST" dataAttr="hero-left" />
                <span className="inline-block text-[#0b7a80]" data-char="hero-left">
                  .
                </span>
              </h2>

              {/* Character-by-character 3-line typing with ~1s blinking cursor pause at each new line */}
              <div
                className="font-kr mt-5 max-w-[430px] text-[clamp(0.92rem,1.02vw,1.06rem)] leading-[1.78] font-semibold tracking-[-0.028em] text-[#090e14]/88"
                style={{ wordBreak: 'keep-all' }}
              >
                <TypewriterSequence
                  lines={ACT1A_INTRO_LINES}
                  active={act1ATyping}
                  initialDelay={450}
                  lineBreakPause={1000}
                  baseSpeed={38}
                  cursorClassName="bg-[#0b7a80]"
                  containerClassName="space-y-0.5"
                  keepCursor={true}
                />
              </div>
            </div>

            {/* CENTER STAGE: Transparent interaction zone over the 3D Inception Spinning Top + TOPMOST LAYER (z-40) Callouts */}
            <div
              onMouseEnter={() => setCursor('accent', 'ORBIT CAM')}
              onMouseLeave={resetCursor}
              className="relative z-40 flex min-h-[360px] items-center justify-center lg:col-span-4 lg:min-h-[540px]"
            >
              {/* Callout 01 — Top-Right pointing toward refined smaller spinning top stem (z-40) */}
              <div className="callout-tier-1 pointer-events-none absolute right-2 top-[32%] hidden items-start gap-2 md:flex lg:-right-6">
                <div className="mt-2.5 flex shrink-0 items-center">
                  <span className="h-2.5 w-2.5 rounded-full border-2 border-[#0b7a80] bg-white shadow-[0_0_0_4px_rgba(11,122,128,0.16)]" />
                  <span className="h-[1.5px] w-7 bg-[#090e14]/50" />
                </div>
                <div
                  className="rounded-xl border border-black/12 bg-white/94 px-3.5 py-2.5 shadow-[0_12px_28px_rgba(9,14,20,0.09)] backdrop-blur-md"
                  style={{ wordBreak: 'keep-all' }}
                >
                  <span className="block font-mono text-[9.5px] font-bold tracking-[0.14em] text-[#0b7a80]">
                    01 / ARTIST AI
                  </span>
                  <div className="font-kr mt-0.5 whitespace-nowrap text-[12px] leading-[1.45] font-bold text-[#090e14]">
                    <TypewriterSequence
                      lines={CALLOUT_01_LINES}
                      active={act1ATyping}
                      initialDelay={780}
                      baseSpeed={26}
                      cursorClassName="bg-[#0b7a80]"
                      keepCursor={false}
                    />
                  </div>
                </div>
              </div>

              {/* Callout 02 — Left-Mid pointing toward the spinning steel rim (z-40) */}
              <div className="callout-tier-2 pointer-events-none absolute -left-16 bottom-[40%] hidden items-center gap-2 md:flex lg:-left-20">
                <div
                  className="w-[224px] rounded-xl border border-black/12 bg-white/94 px-3.5 py-2.5 shadow-[0_12px_28px_rgba(9,14,20,0.10)] backdrop-blur-md"
                  style={{ wordBreak: 'keep-all' }}
                >
                  <span className="block font-mono text-[9.5px] font-bold tracking-[0.14em] text-[#0b7a80]">
                    02 / DIGITAL NOMAD
                  </span>
                  <div className="font-kr mt-0.5 text-[12px] leading-[1.45] font-bold text-[#090e14]">
                    <TypewriterSequence
                      lines={CALLOUT_02_LINES}
                      active={act1ATyping}
                      initialDelay={1250}
                      baseSpeed={26}
                      cursorClassName="bg-[#0b7a80]"
                      keepCursor={false}
                    />
                  </div>
                </div>
                <div className="flex shrink-0 items-center">
                  <span className="h-[1.5px] w-7 bg-[#090e14]/50" />
                  <span className="h-2.5 w-2.5 rounded-full border-2 border-[#090e14] bg-[#3ce6d8]" />
                </div>
              </div>

              {/* Callout 03 — Lower-Left pointing toward pinpoint tip & blurred shadow (z-40) */}
              <div className="callout-tier-3 pointer-events-none absolute -left-4 bottom-[23%] hidden flex-row-reverse items-start gap-2 md:flex lg:-left-4">
                <div className="mt-2.5 flex shrink-0 items-center">
                  <span className="h-[1.5px] w-6 bg-[#090e14]/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#3ce6d8] ring-2 ring-[#090e14]" />
                </div>
                <div
                  className="w-[224px] rounded-xl border border-white/12 bg-[#090e14]/96 px-3.5 py-2.5 text-right text-white shadow-[0_16px_36px_rgba(9,14,20,0.3)] backdrop-blur-md"
                  style={{ wordBreak: 'keep-all' }}
                >
                  <span className="block font-mono text-[9.5px] font-bold tracking-[0.14em] text-[#3ce6d8]">
                    03 / BEYOND ORDINARY
                  </span>
                  <div className="font-kr mt-0.5 text-[12px] leading-[1.45] font-bold text-white">
                    <TypewriterSequence
                      lines={CALLOUT_03_LINES}
                      active={act1ATyping}
                      initialDelay={1850}
                      baseSpeed={26}
                      cursorClassName="bg-[#3ce6d8]"
                      keepCursor={false}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Heavy AI WEB. + Typewriter Tagline + Manifesto CTA */}
            <div className="relative z-30 flex flex-col items-start justify-end lg:col-span-4 lg:items-end lg:self-end lg:pb-6 lg:text-right">
              <div className="mb-4 hidden items-center gap-2 rounded-full border border-black/15 bg-white/85 px-3.5 py-1.5 font-mono text-[10.5px] font-bold tracking-[0.08em] text-[#090e14]/85 backdrop-blur-sm lg:inline-flex">
                <Compass className="h-3.5 w-3.5 text-[#0b7a80]" />
                <span>SEOUL · BALI · LISBON · REMOTE</span>
              </div>

              <h2 className="kinetic-drift-right whitespace-nowrap font-grotesk text-[clamp(3.6rem,6.9vw,8.2rem)] leading-[0.88] font-extrabold tracking-[-0.06em] text-[#090e14] uppercase">
                <span className="text-[#0b7a80]">
                  <SplitChars text="AI " dataAttr="hero-right" />
                </span>
                <span>
                  <SplitChars text="WEB." dataAttr="hero-right" />
                </span>
              </h2>

              <div className="mt-5 max-w-[330px] font-grotesk text-[13px] leading-[1.68] font-semibold tracking-[-0.01em] text-[#090e14]/78">
                <TypewriterSequence
                  lines={ACT1A_RIGHT_EN_LINES}
                  active={act1ATyping}
                  initialDelay={950}
                  baseSpeed={22}
                  cursorClassName="bg-[#0b7a80]"
                  keepCursor={true}
                />
              </div>

              <div className="mt-6">
                <Magnetic strength={0.35} cursorVariant="pointer">
                  <a
                    href="#manifesto-stage"
                    className="group inline-flex items-center gap-2.5 rounded-full bg-[#090e14] px-6 py-3 font-grotesk text-xs font-bold tracking-[0.12em] text-white uppercase shadow-[0_12px_28px_rgba(9,14,20,0.18)] transition-all duration-300 hover:bg-[#0b7a80]"
                  >
                    <span>Enter Manifesto</span>
                    <ArrowDown className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-y-0.5" />
                  </a>
                </Magnetic>
              </div>
            </div>
          </div>

          {/* Mobile Callouts Strip */}
          <div className="relative z-40 mt-8 grid grid-cols-1 gap-3 md:hidden">
            {[
              { code: '01 / ARTIST AI', text: '아티스트의 직관에 AI 엔진 직결 중' },
              { code: '02 / DIGITAL NOMAD', text: '여권과 노트북 하나면 여기가 바로 스튜디오' },
              { code: '03 / BEYOND ORDINARY', text: '(급 진지) 평범한 웹사이트는 안 만듭니다.' },
            ].map((item) => (
              <div
                key={item.code}
                className="flex items-center justify-between rounded-xl border border-black/12 bg-white/95 px-4 py-3 backdrop-blur-md"
              >
                <span className="font-mono text-[10px] font-bold tracking-[0.12em] text-[#0b7a80]">
                  {item.code}
                </span>
                <span className="font-kr text-xs font-bold text-[#090e14]">{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* =====================================================================
            ACT 1B: PINNED DARK KINETIC THEATER
            [ ARTIST AI ] starts OFF -> Ignites with unstable neon flicker AFTER text locks in!
            ===================================================================== */}
        <div
          id="manifesto-stage"
          ref={act1BRef}
          className="relative h-[100svh] w-full overflow-hidden bg-[#f2f3ef]"
        >
          <div className="dark-theater-shell relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#090e14] px-[var(--side)] py-[clamp(80px,10.5vh,114px)] text-white will-change-[clip-path]">
            {/* Dark Blueprint Grid */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)',
                backgroundSize: '72px 72px',
              }}
            />
            <div
              aria-hidden="true"
              className="theater-aura pointer-events-none absolute left-1/2 top-1/2 h-[72vw] w-[72vw] -translate-x-1/2 -translate-y-1/2 rounded-full will-change-transform"
              style={{
                background:
                  'radial-gradient(circle, rgba(60,230,216,0.13) 0%, rgba(11,122,128,0.06) 38%, transparent 70%)',
              }}
            />

            {/* 4 Corner Rotating Teal Crosshairs */}
            {[
              'left-[var(--side)] top-24',
              'right-[var(--side)] top-24',
              'left-[var(--side)] bottom-12',
              'right-[var(--side)] bottom-12',
            ].map((pos, idx) => (
              <div
                key={idx}
                aria-hidden="true"
                className={`theater-crosshair pointer-events-none absolute ${pos} flex h-6 w-6 items-center justify-center text-[#3ce6d8]`}
              >
                <span className="absolute h-[2px] w-full bg-current" />
                <span className="absolute h-full w-[2px] bg-current" />
              </div>
            ))}

            {/* Right Edge Scrub Progress Rail */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-5 top-1/2 hidden -translate-y-1/2 flex-col items-center gap-3 md:flex"
            >
              <span className="font-mono text-[10px] font-bold tracking-[0.14em] text-[#3ce6d8] tabular-nums">
                {theaterPct}%
              </span>
              <div className="h-36 w-[2px] overflow-hidden rounded-full bg-white/15">
                <div className="theater-progress-fill h-full w-full origin-top bg-[#3ce6d8]" />
              </div>
            </div>

            {/* Top Telemetry Badge */}
            <div className="relative z-10 flex items-center justify-center">
              <div className="inline-flex items-center gap-3 rounded-full border border-[#3ce6d8]/30 bg-white/[0.04] px-4 py-1.5 font-mono text-[11px] font-bold tracking-[0.18em] text-[#3ce6d8] uppercase backdrop-blur-md">
                <span
                  className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${
                    neonPowered
                      ? 'bg-[#3ce6d8] shadow-[0_0_10px_#3ce6d8]'
                      : 'bg-white/30'
                  }`}
                />
                <ScrambleText text="MANIFESTO · ARTIST AI × DIGITAL NOMAD" active={scrambleActive} />
              </div>
            </div>

            {/* Center Heavy Grotesque Kinetic Stage: [ ARTIST AI ] OFF -> IGNITES AFTER PLACEMENT */}
            <div className="relative z-10 mx-auto my-auto w-full max-w-[1440px] text-center">
              <div className="space-y-2.5 sm:space-y-3.5">
                {/* Row 1 */}
                <div className="flex flex-wrap items-baseline justify-center gap-x-4 font-grotesk text-[clamp(2.1rem,6vw,6.2rem)] leading-[0.98] font-black tracking-[-0.045em] uppercase sm:gap-x-6">
                  <span className="kinetic-row-1-a inline-block font-bold text-white/45 will-change-transform">
                    WE ARE
                  </span>
                  <span
                    onMouseEnter={() => setCursor('accent', 'NOMAD')}
                    onMouseLeave={resetCursor}
                    className="kinetic-row-1-b inline-block text-white transition-colors duration-300 hover:text-[#3ce6d8] will-change-transform"
                  >
                    DIGITAL NOMADS
                  </span>
                </div>

                {/* Row 2 — Powered-OFF Glass Tube -> Sparks & Flickers ON once text placement finishes! */}
                <div className="flex flex-wrap items-center justify-center gap-x-4 font-grotesk text-[clamp(2.1rem,6vw,6.2rem)] leading-[1.04] font-black tracking-[-0.045em] uppercase sm:gap-x-6">
                  <span className="kinetic-row-2-a inline-block font-bold text-white/45 will-change-transform">
                    EMPOWERING
                  </span>
                  <span className="relative inline-flex items-center gap-2 sm:gap-3">
                    {/* Ambient Wall Glow (Dark while off, blooms & flickers once neonPowered = true!) */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[180%] w-[135%] rounded-full blur-3xl ${
                        neonPowered ? 'neon-wall-spill' : 'neon-wall-off'
                      }`}
                      style={{
                        background:
                          'radial-gradient(ellipse at center, rgba(60,230,216,0.44) 0%, rgba(11,122,128,0.18) 45%, transparent 72%)',
                      }}
                    />

                    <span
                      className="kinetic-bracket-l inline-block font-mono text-[0.92em] font-bold transition-all duration-300 will-change-transform"
                      style={{
                        color: neonPowered ? '#3ce6d8' : 'rgba(130, 155, 162, 0.25)',
                        textShadow: neonPowered ? '0 0 18px rgba(60,230,216,0.75)' : 'none',
                      }}
                    >
                      [
                    </span>

                    <span
                      onMouseEnter={() => setCursor('accent', 'ARTIST AI')}
                      onMouseLeave={resetCursor}
                      className={`kinetic-artist-block inline-flex items-center rounded-xl px-4 py-1 tracking-[-0.03em] sm:px-6 will-change-transform ${
                        neonPowered ? 'neon-sign-box' : 'neon-sign-off'
                      }`}
                    >
                      <span>ARTIST</span>
                      <span className="mx-[0.22em] inline-block" />
                      <span className={neonPowered ? 'neon-tube-sub inline-block' : 'inline-block'}>
                        AI
                      </span>
                    </span>

                    <span
                      className="kinetic-bracket-r inline-block font-mono text-[0.92em] font-bold transition-all duration-300 will-change-transform"
                      style={{
                        color: neonPowered ? '#3ce6d8' : 'rgba(130, 155, 162, 0.25)',
                        textShadow: neonPowered ? '0 0 18px rgba(60,230,216,0.75)' : 'none',
                      }}
                    >
                      ]
                    </span>
                  </span>
                </div>

                {/* Row 3 */}
                <div className="flex flex-wrap items-baseline justify-center gap-x-4 font-grotesk text-[clamp(2.1rem,6vw,6.2rem)] leading-[0.98] font-black tracking-[-0.045em] uppercase sm:gap-x-6">
                  <span className="kinetic-row-3-a inline-block font-bold text-white/45 will-change-transform">
                    CRAFTING
                  </span>
                  <span
                    onMouseEnter={() => setCursor('accent', 'AI WEB')}
                    onMouseLeave={resetCursor}
                    className="kinetic-row-3-b relative inline-block text-white will-change-transform"
                  >
                    AI WEBSITES.
                    <span
                      aria-hidden="true"
                      className="kinetic-beam absolute -bottom-1.5 left-0 block h-[4px] w-full origin-left rounded-full bg-[#3ce6d8]"
                    />
                  </span>
                </div>
              </div>

              {/* Realistic Pause-and-Blink Typewriter Korean Manifesto Panel */}
              <div
                className="manifesto-type-panel font-kr mx-auto mt-9 max-w-[840px] rounded-2xl border border-[#3ce6d8]/20 bg-[#050a0f]/75 px-6 py-6 shadow-[0_24px_64px_rgba(0,0,0,0.55)] backdrop-blur-xl md:mt-11 md:px-10 md:py-7"
                style={{ wordBreak: 'keep-all' }}
              >
                <TypewriterSequence
                  lines={MANIFESTO_KR_LINES}
                  active={theaterTyping}
                  initialDelay={500}
                  lineBreakPause={1000}
                  baseSpeed={40}
                  cursorClassName="bg-[#3ce6d8] shadow-[0_0_12px_rgba(60,230,216,0.9)]"
                  containerClassName="space-y-2.5 text-center"
                  keepCursor={true}
                />
              </div>
            </div>

            {/* Bottom Micro Caption */}
            <div className="relative z-10 flex items-center justify-center gap-3 font-mono text-[11px] font-bold tracking-[0.14em] text-white/45 uppercase">
              <span>{neonPowered ? 'NEON POWER ONLINE' : 'SCROLL TO IGNITE'}</span>
              <span className="h-[1px] w-10 bg-white/25" />
              <span className="text-[#3ce6d8]">UXBIZTECH · ARTIST AI ERA</span>
            </div>
          </div>
        </div>

        {/* =====================================================================
            ACT 1C: AGENCY IDENTITY SHOWCASE (CLEAN FINISH — NO BOTTOM MARQUEE)
            ===================================================================== */}
        <div
          id="agency-snapshot"
          ref={act1CRef}
          className="relative flex min-h-[100svh] flex-col justify-center bg-[#f4f4f0] pb-24 pt-24 text-[#090e14]"
        >
          <div className="mx-auto max-w-[1620px] px-[var(--side)]">
            <div className="identity-rule h-[1.5px] w-full bg-[#090e14]/15" />

            <div className="grid grid-cols-1 gap-12 pt-14 lg:grid-cols-12 lg:gap-10">
              {/* Left Positioning Column */}
              <div className="flex flex-col justify-between gap-10 lg:col-span-4">
                <div>
                  <div className="mb-6 flex items-center gap-3">
                    <svg
                      viewBox="0 0 36 36"
                      className="spin-slow h-8 w-8 text-[#0b7a80]"
                      aria-hidden="true"
                    >
                      <g stroke="currentColor" strokeWidth="2">
                        <line x1="18" y1="2" x2="18" y2="34" />
                        <line x1="2" y1="18" x2="34" y2="18" />
                        <line x1="6.7" y1="6.7" x2="29.3" y2="29.3" />
                        <line x1="29.3" y1="6.7" x2="6.7" y2="29.3" />
                      </g>
                    </svg>
                    <span className="font-mono text-xs font-bold tracking-[0.16em] text-[#090e14]/65 uppercase">
                      ABOUT UXBIZTECH
                    </span>
                  </div>

                  <h3
                    className="font-kr text-[clamp(2rem,3.1vw,3.3rem)] leading-[1.18] font-extrabold tracking-[-0.04em] text-[#090e14]"
                    style={{ wordBreak: 'keep-all' }}
                  >
                    AI는 도구일 뿐,
                    <br />
                    <span className="mt-1 mr-2 inline-block rounded-lg bg-[#090e14] px-3 py-0.5 font-grotesk text-[0.86em] font-black tracking-[-0.03em] text-[#3ce6d8] align-middle">
                      ARTIST
                    </span>
                    <span>감성으로</span>
                    <br />
                    차이를 만듭니다.
                  </h3>

                  <p
                    className="font-kr mt-6 text-[15px] leading-[1.8] font-medium tracking-[-0.02em] text-[#090e14]/72"
                    style={{ wordBreak: 'keep-all' }}
                  >
                    UXBIZTECH은 <strong className="font-bold text-[#090e14]">UX · Business · Technology</strong>의 교차점에서
                    브랜드가 시장에서 기억되는 가장 날카로운 방식을 설계합니다.
                    노마드 방식의 민첩한 실행과 아티스트 디렉팅으로 AI 시대의 웹 표준을 만듭니다.
                  </p>
                </div>

                {/* Obsidian Dark Borderless Studio Metrics Card */}
                <div className="rounded-2xl bg-[#090e14] p-6 text-white shadow-[0_18px_45px_rgba(9,14,20,0.14)]">
                  <div className="flex items-center justify-between font-grotesk text-xs font-bold tracking-[0.12em] uppercase">
                    <span className="inline-flex items-center gap-2">
                      <Globe className="h-4 w-4 text-[#3ce6d8]" />
                      Borderless Studio
                    </span>
                    <span className="rounded-full bg-[#3ce6d8]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#3ce6d8]">
                      100% NOMAD
                    </span>
                  </div>
                  <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/12 pt-5">
                    <div>
                      <div className="font-grotesk text-2xl font-black tracking-[-0.04em] text-white">
                        AI+
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-white/60">Full Pipeline</div>
                    </div>
                    <div>
                      <div className="font-grotesk text-2xl font-black tracking-[-0.04em] text-[#3ce6d8]">
                        24/7
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-white/60">Global Sync</div>
                    </div>
                    <div>
                      <div className="font-grotesk text-2xl font-black tracking-[-0.04em] text-white">
                        1:1
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-white/60">Artist Lead</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Interactive Obsidian-Inversion Identity Rows */}
              <div className="lg:col-span-8">
                <div className="divide-y divide-black/15 border-b border-black/15">
                  {IDENTITY_ROWS.map((row, idx) => {
                    const isHovered = hoveredRow === idx;
                    const isExpanded = expandedRow === idx;
                    const darkActive = isHovered || isExpanded;
                    return (
                      <div
                        key={row.num}
                        onMouseEnter={() => {
                          setHoveredRow(idx);
                          setCursor('accent', isExpanded ? 'CLOSE' : row.cursor);
                        }}
                        onMouseLeave={() => {
                          setHoveredRow(null);
                          resetCursor();
                        }}
                        className="identity-row-anim group relative overflow-hidden rounded-xl transition-colors duration-300"
                      >
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 -z-10 origin-left bg-[#090e14] transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)]"
                          style={{ transform: darkActive ? 'scaleX(1)' : 'scaleX(0)' }}
                        />

                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() => setExpandedRow(isExpanded ? null : idx)}
                          className="w-full px-5 py-8 text-left md:px-7 md:py-10"
                        >
                          <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
                            <div className="flex items-start gap-5 md:gap-8">
                              <span
                                className={`mt-1 font-mono text-sm font-extrabold tracking-[0.1em] transition-colors duration-300 ${
                                  darkActive ? 'text-[#3ce6d8]' : 'text-[#0b7a80]'
                                }`}
                              >
                                {row.num}
                              </span>
                              <div className="max-w-[590px]">
                                <span
                                  className={`block font-mono text-[11px] font-bold tracking-[0.16em] uppercase transition-colors duration-300 ${
                                    darkActive ? 'text-[#3ce6d8]/90' : 'text-[#090e14]/50'
                                  }`}
                                >
                                  {row.tag}
                                </span>
                                <h4
                                  className={`font-kr mt-2 text-[clamp(1.38rem,2.15vw,2.05rem)] font-extrabold tracking-[-0.035em] transition-all duration-300 ${
                                    darkActive ? 'translate-x-2 text-white' : 'text-[#090e14]'
                                  }`}
                                  style={{ wordBreak: 'keep-all' }}
                                >
                                  {row.title}
                                </h4>
                                <p
                                  className={`font-kr mt-3 text-[14.5px] leading-[1.72] font-medium tracking-[-0.018em] transition-colors duration-300 ${
                                    darkActive ? 'text-white/75' : 'text-[#090e14]/70'
                                  }`}
                                  style={{ wordBreak: 'keep-all' }}
                                >
                                  {row.desc}
                                </p>

                                <AnimatePresence initial={false}>
                                  {isExpanded && (
                                    <motion.ul
                                      initial={{ opacity: 0, height: 0 }}
                                      animate={{ opacity: 1, height: 'auto' }}
                                      exit={{ opacity: 0, height: 0 }}
                                      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                                      className="overflow-hidden"
                                    >
                                      <div className="mt-5 space-y-2.5 border-t border-white/15 pt-4">
                                        {row.details.map((detail) => (
                                          <li
                                            key={detail}
                                            className="font-kr flex items-start gap-2.5 text-[13.5px] leading-[1.6] font-semibold text-white/90"
                                            style={{ wordBreak: 'keep-all' }}
                                          >
                                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#3ce6d8]" />
                                            <span>{detail}</span>
                                          </li>
                                        ))}
                                      </div>
                                    </motion.ul>
                                  )}
                                </AnimatePresence>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center self-end md:self-center">
                              <span
                                className={`flex h-12 w-12 items-center justify-center rounded-full border transition-all duration-500 ${
                                  isExpanded
                                    ? 'rotate-90 border-[#3ce6d8] bg-[#3ce6d8] text-[#090e14]'
                                    : darkActive
                                      ? 'rotate-[360deg] border-[#3ce6d8]/70 bg-[#3ce6d8] text-[#090e14]'
                                      : 'border-black/20 bg-white text-[#090e14]'
                                }`}
                              >
                                <ArrowUpRight className="h-4.5 w-4.5 stroke-[2.4]" />
                              </span>
                            </div>
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
