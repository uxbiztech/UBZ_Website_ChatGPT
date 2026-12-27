'use client';

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { Magnetic } from './Magnetic';

interface HeaderProps {
  soundOn: boolean;
  onToggleSound: () => void;
  menuOpen: boolean;
  onToggleMenu: (open: boolean) => void;
  activeStage: number;
  inIntroSection: boolean;
  inDarkTheater: boolean;
  onNavigateStage: (stage: number) => void;
}

const MENU_ITEMS = [
  { stage: 0, num: '01', title: 'Ocean', sub: 'Beyond the Ordinary' },
  { stage: 1, num: '02', title: 'Data in Motion', sub: 'AI & Visual Fluidity' },
  { stage: 2, num: '03', title: 'Identity', sub: 'UXBIZTECH Signature' },
  { stage: 3, num: '04', title: 'Intro & Manifesto', sub: 'Artist AI × Digital Nomad' },
  { stage: 5, num: '05', title: 'Agency Pillars', sub: 'Artist · AI · Nomad' },
  { stage: 6, num: '06', title: 'Interactive & 3D Web', sub: '3D Car · 실시간 웹 구현' },
];

export const Header: React.FC<HeaderProps> = ({
  soundOn,
  onToggleSound,
  menuOpen,
  onToggleMenu,
  activeStage,
  inIntroSection,
  inDarkTheater,
  onNavigateStage,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && menuOpen) onToggleMenu(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, onToggleMenu]);

  return (
    <>
      {/* Light-section warm gallery top scrim (automatically hides inside Dark Theater so difference-blend shines pure white) */}
      <AnimatePresence>
        {inIntroSection && !inDarkTheater && !menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 top-0 z-40 h-[86px] bg-gradient-to-b from-[#f4f4f0] via-[#f4f4f0]/88 to-transparent"
          />
        )}
      </AnimatePresence>

      {/* Global Difference-Blend Header */}
      <header
        className="pointer-events-none fixed left-0 right-0 top-0 z-50 flex items-center justify-between text-white mix-blend-difference"
        style={{
          paddingLeft: 'var(--side)',
          paddingRight: 'var(--side)',
          paddingTop: 'max(calc(var(--edge) - 10px), env(safe-area-inset-top))',
          height: 'calc(44px + max(calc(var(--edge) - 10px), env(safe-area-inset-top)))',
        }}
      >
        <div className="pointer-events-auto">
          <Magnetic strength={0.28} cursorVariant="pointer">
            <button
              type="button"
              onClick={() => {
                onToggleMenu(false);
                onNavigateStage(0);
              }}
              aria-label="UXBIZTECH 처음으로"
              className="block w-[clamp(134px,11.4vw,206px)] py-2.5 transition-opacity hover:opacity-80"
            >
              <img
                src="/assets/uxbiztech-wordmark.svg"
                alt="UXBIZTECH"
                className="block w-full"
              />
            </button>
          </Magnetic>
        </div>

        <div className="pointer-events-auto flex items-center gap-[clamp(18px,3vw,52px)]">
          <div className="hidden items-center gap-2.5 font-grotesk text-[11px] font-bold tracking-[0.18em] uppercase opacity-85 lg:flex">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-white" />
            <span>
              {activeStage === 0 && '01 · OCEAN'}
              {activeStage === 1 && '02 · DATA'}
              {activeStage === 2 && '03 · IDENTITY'}
              {(activeStage === 3 || activeStage === 4) && '04 · INTRO / ARTIST AI'}
              {activeStage === 5 && '05 · AGENCY PILLARS'}
              {activeStage >= 6 && '06 · INTERACTIVE & 3D WEB'}
            </span>
          </div>

          <Magnetic strength={0.34} cursorVariant="pointer">
            <button
              type="button"
              onClick={onToggleSound}
              aria-label="파도 소리"
              aria-pressed={soundOn}
              className={`flex min-h-[44px] items-center justify-center gap-3 font-grotesk text-[clamp(0.88rem,0.96vw,1.02rem)] font-semibold tracking-[-0.01em] ${
                soundOn ? 'sound-active' : ''
              }`}
            >
              <i aria-hidden="true" className="flex h-[22px] items-center gap-[2.6px]">
                {[
                  { n: '6px', s: '-0.2s' },
                  { n: '12px', s: '-0.45s' },
                  { n: '19px', s: '-0.1s' },
                  { n: '10px', s: '-0.5s' },
                  { n: '15px', s: '-0.32s' },
                  { n: '7px', s: '-0.04s' },
                ].map((bar, idx) => (
                  <b
                    key={idx}
                    className="w-[1.8px] origin-center rounded-[5px] bg-current"
                    style={
                      {
                        height: bar.n,
                        '--s': bar.s,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </i>
              <span className="hidden sm:inline">{soundOn ? 'Sound On' : 'Sound Off'}</span>
            </button>
          </Magnetic>

          <Magnetic strength={0.34} cursorVariant="pointer">
            <button
              type="button"
              onClick={() => onToggleMenu(!menuOpen)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? '메뉴 닫기' : '메뉴 열기'}
              className="group flex min-h-[44px] items-center justify-center gap-3.5 font-grotesk text-[clamp(0.88rem,0.96vw,1.02rem)] font-semibold tracking-[-0.01em]"
            >
              <span className="hidden sm:inline">{menuOpen ? 'Close' : 'Menu'}</span>
              <span className="grid w-[30px] gap-[7px]">
                <span
                  className="block h-[2px] w-full bg-current transition-transform duration-500"
                  style={{
                    transform: menuOpen
                      ? 'translateY(4.5px) rotate(45deg)'
                      : 'translateY(0) rotate(0deg)',
                  }}
                />
                <span
                  className="block h-[2px] w-full bg-current transition-transform duration-500"
                  style={{
                    transform: menuOpen
                      ? 'translateY(-4.5px) rotate(-45deg)'
                      : 'translateY(0) rotate(0deg)',
                  }}
                />
              </span>
            </button>
          </Magnetic>
        </div>
      </header>

      {/* Fullscreen Editorial Menu Overlay */}
      <AnimatePresence>
        {menuOpen && (
          <motion.section
            initial={{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }}
            animate={{ opacity: 1, clipPath: 'inset(0 0 0% 0)' }}
            exit={{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            aria-label="전체 메뉴"
            className="fixed inset-0 z-40 flex flex-col justify-center gap-12 overflow-y-auto px-[7%] py-[12vh] text-white backdrop-blur-2xl lg:flex-row lg:items-center lg:justify-between"
            style={{
              background: 'linear-gradient(118deg, rgba(6,12,18,0.98), rgba(9,20,28,0.94))',
            }}
          >
            <nav className="flex w-full flex-col lg:w-[56%]" aria-label="챕터 이동">
              {MENU_ITEMS.map((item, index) => (
                <motion.div
                  key={item.num}
                  initial={{ opacity: 0, y: 28 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.14 + index * 0.07,
                    duration: 0.55,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onToggleMenu(false);
                      onNavigateStage(item.stage);
                    }}
                    className="group flex w-full items-baseline justify-between border-b border-white/15 py-4 text-left transition-all duration-300 hover:border-[#3ce6d8]/75 hover:pl-3"
                  >
                    <div className="flex items-baseline gap-[clamp(14px,2.2vw,42px)]">
                      <small className="font-mono text-xs font-bold tracking-[0.14em] text-white/50 transition-colors group-hover:text-[#3ce6d8]">
                        {item.num}
                      </small>
                      <span className="font-grotesk text-[clamp(2rem,5vw,4.5rem)] leading-[1.06] font-bold tracking-[-0.045em] transition-colors group-hover:text-[#3ce6d8]">
                        {item.title}
                      </span>
                    </div>
                    <span className="hidden text-xs font-semibold tracking-[0.1em] text-white/45 uppercase sm:inline">
                      {item.sub}
                    </span>
                  </button>
                </motion.div>
              ))}
            </nav>

            <motion.aside
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.32, duration: 0.6 }}
              className="w-full space-y-5 text-[clamp(0.96rem,1.18vw,1.24rem)] leading-[1.8] tracking-[-0.025em] text-[#d3e2ec] lg:w-[34%]"
              style={{ wordBreak: 'keep-all' }}
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#3ce6d8]/30 bg-[#3ce6d8]/10 px-3.5 py-1 font-mono text-[11px] font-bold tracking-[0.16em] text-[#3ce6d8] uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-[#3ce6d8]" />
                Digital Nomad · Artist AI
              </div>
              <b className="block font-grotesk text-[1.45em] font-extrabold tracking-[-0.04em] text-white">
                UX · Business · Technology
              </b>
              <p className="m-0 font-medium text-white/78">
                UXBIZTECH은 AI를 활용해 브랜드의 디지털 경험을 만드는 크리에이티브 웹 에이전시입니다.
                디지털 노마드 워크스타일로 경계 없는 감각을 연결하고, 아티스트의 직관에 AI의 압도적인 힘을 싣습니다.
              </p>
            </motion.aside>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Bottom-Center Floating Magnetic CTA Pill (Ocean Obsidian + Teal Palette) */}
      <AnimatePresence>
        {inIntroSection && !menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: 36, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 36, scale: 0.92 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none fixed bottom-6 left-1/2 z-40 -translate-x-1/2"
          >
            <div className="pointer-events-auto">
              <Magnetic strength={0.42} cursorVariant="pointer">
                <button
                  type="button"
                  onClick={() => onNavigateStage(4)}
                  className={`group flex items-center gap-1.5 rounded-full border p-1.5 backdrop-blur-xl transition-all duration-300 ${
                    inDarkTheater
                      ? 'border-white/20 bg-[#090e14]/85 text-white shadow-[0_14px_38px_rgba(0,0,0,0.45)] hover:border-[#3ce6d8]/60'
                      : 'border-black/12 bg-white/90 text-[#090e14] shadow-[0_14px_38px_rgba(9,14,20,0.14)] hover:border-[#0b7a80]/50'
                  }`}
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#090e14] font-grotesk text-[10px] font-extrabold tracking-wider text-[#3ce6d8] transition-colors duration-300 group-hover:bg-[#0b7a80] group-hover:text-white">
                    AI
                  </span>
                  <span className="px-3 font-grotesk text-[12px] font-bold tracking-[-0.01em]">
                    ARTIST AI ·{' '}
                    <span className={inDarkTheater ? 'text-[#3ce6d8]' : 'text-[#0b7a80]'}>
                      Start Project
                    </span>
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#3ce6d8] text-[#090e14] transition-all duration-300 group-hover:rotate-45 group-hover:bg-[#090e14] group-hover:text-[#3ce6d8]">
                    <ArrowUpRight className="h-4 w-4 stroke-[2.4]" />
                  </span>
                </button>
              </Magnetic>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
