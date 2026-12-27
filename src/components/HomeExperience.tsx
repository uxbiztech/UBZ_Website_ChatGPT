'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { OceanSound } from '../engine/oceanSound';
import { CursorProvider } from '../context/CursorContext';
import { CustomCursor } from './CustomCursor';
import { Header } from './Header';
import { OpeningOcean } from './OpeningOcean';
import { IntroManifestoSection } from './IntroManifestoSection';
import { AgencyPillarsSection } from './AgencyPillarsSection';
import { Interactive3DShowcase } from './Interactive3DShowcase';

gsap.registerPlugin(ScrollTrigger);

interface PageStop {
  id: string;
  y: number;
  duration: number;
}

/**
 * Dynamically calculates every curated full-monitor stop along the scroll track
 * so a single mouse-wheel notch or arrow key smoothly auto-advances one clean screen at a time.
 */
function computePageStops(): PageStop[] {
  const vh = window.innerHeight;
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
  const stops: PageStop[] = [];

  const pushStop = (id: string, rawY: number, duration = 1.15) => {
    const y = Math.round(Math.max(0, Math.min(maxScroll, rawY)));
    if (stops.length === 0 || y > stops[stops.length - 1].y + 40) {
      stops.push({ id, y, duration });
    }
  };

  // 0, 1, 2: Opening Ocean Journey (Beyond the Ordinary -> Data in Motion -> UXBIZTECH)
  const openingEl = document.getElementById('opening-journey');
  if (openingEl) {
    const totalSticky = Math.max(1, openingEl.offsetHeight - vh);
    const activeRange = totalSticky * 0.84;
    pushStop('ocean-0', 0, 1.3);
    pushStop('ocean-1', activeRange * 0.523, 1.4);
    pushStop('ocean-2', activeRange * 0.995, 1.4);
  } else {
    pushStop('ocean-0', 0, 1.2);
  }

  // 3: Section 1 — Act 1A (3D Inception Spinning Top & Architectural Blueprint)
  const introEl = document.getElementById('section-intro');
  if (introEl) {
    pushStop('intro-act1a', introEl.getBoundingClientRect().top + window.scrollY, 1.3);
  }

  // 4: Section 1 — Act 1B (Pinned Dark Kinetic Theater: Neon Ignition + Manifesto Typing)
  const theaterST = ScrollTrigger.getById('act1b-theater');
  if (theaterST) {
    const target = theaterST.start + (theaterST.end - theaterST.start) * 0.84;
    pushStop('intro-act1b', target, 1.5);
  }

  // 5: Section 1 — Act 1C (Agency Identity Snapshot — Full 100svh Page)
  const snapshotEl = document.getElementById('agency-snapshot');
  if (snapshotEl) {
    pushStop('intro-act1c', snapshotEl.getBoundingClientRect().top + window.scrollY, 1.2);
  }

  // 6: Project Inquiry Banner + Section 2 Lead-In (Full 100svh Page — Zero Card Cut-Off)
  const inquiryLeadEl = document.getElementById('inquiry-pillars-intro');
  if (inquiryLeadEl) {
    pushStop('inquiry-lead', inquiryLeadEl.getBoundingClientRect().top + window.scrollY, 1.15);
  }

  // 7: Section 2 — Exact 100svh 3D Stacking Card Stage (Fits Flush on Monitor)
  const deckEl = document.getElementById('section-pillars-deck');
  if (deckEl) {
    pushStop('pillars-deck', deckEl.getBoundingClientRect().top + window.scrollY, 1.15);
  }

  // 8: Section 3 — Interactive & 3D Web Live Showcase (3D Car: Halcyon · Neon Garage)
  const capEl = document.getElementById('section-capabilities');
  if (capEl) {
    pushStop('capabilities', capEl.getBoundingClientRect().top + window.scrollY, 1.15);
  }

  // 9: Chapter 03 Closing Strip
  if (maxScroll > 0) {
    pushStop('chapter-closing', maxScroll, 0.95);
  }

  return stops;
}

const snapEase = (t: number) => 1 - Math.pow(1 - t, 3.6);

export const HomeExperience: React.FC = () => {
  const lenisRef = useRef<Lenis | null>(null);
  const soundRef = useRef<OceanSound | null>(null);
  const menuOpenRef = useRef(false);
  const snapLockUntilRef = useRef(0);
  const pillarIndexRef = useRef(0);

  const [soundOn, setSoundOn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [oceanStage, setOceanStage] = useState(0);
  const [inIntroSection, setInIntroSection] = useState(false);
  const [inPillarsSection, setInPillarsSection] = useState(false);
  const [inCapabilitiesSection, setInCapabilitiesSection] = useState(false);
  const [inDarkTheater, setInDarkTheater] = useState(false);
  const [pillarIndex, setPillarIndex] = useState(0);

  useEffect(() => {
    menuOpenRef.current = menuOpen;
  }, [menuOpen]);

  useEffect(() => {
    pillarIndexRef.current = pillarIndex;
  }, [pillarIndex]);

  useEffect(() => {
    const sound = new OceanSound();
    soundRef.current = sound;
    return () => {
      sound.destroy();
      soundRef.current = null;
    };
  }, []);

  const glideToY = useCallback((targetY: number, duration = 1.2) => {
    const lenis = lenisRef.current;
    // Always unlock overflow & restart Lenis immediately before programmatic navigation
    // (fixes navigating straight out of the fullscreen Menu while menuOpen is still closing).
    document.documentElement.style.overflow = '';
    lenis?.start();

    const clampedY = Math.max(
      0,
      Math.min(Math.max(0, document.documentElement.scrollHeight - window.innerHeight), targetY)
    );
    if (Math.abs(clampedY - window.scrollY) < 4) return;
    snapLockUntilRef.current = performance.now() + duration * 1000 + 180;

    if (lenis) {
      lenis.scrollTo(clampedY, {
        duration,
        easing: snapEase,
        force: true,
        lock: true,
      });
    } else {
      window.scrollTo({ top: clampedY, behavior: 'smooth' });
    }
  }, []);

  const handleSelectPillarCard = useCallback((nextIdx: number) => {
    const safeIdx = Math.max(0, Math.min(2, nextIdx));
    pillarIndexRef.current = safeIdx;
    setPillarIndex(safeIdx);
  }, []);

  const handleEnterDeck = useCallback(
    (cardIndex = 0) => {
      handleSelectPillarCard(cardIndex);
      const deckEl = document.getElementById('section-pillars-deck');
      if (deckEl) {
        glideToY(deckEl.getBoundingClientRect().top + window.scrollY, 1.15);
      }
    },
    [glideToY, handleSelectPillarCard]
  );

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const lenis = new Lenis({
      lerp: 0.085,
      duration: 1.2,
      smoothWheel: false,
      touchMultiplier: 1.2,
    });
    lenisRef.current = lenis;

    const updateSectionFlags = () => {
      ScrollTrigger.update();
      const introEl = document.getElementById('section-intro');
      if (introEl) {
        const rect = introEl.getBoundingClientRect();
        setInIntroSection(rect.top < window.innerHeight * 0.55);
      }
      const pillarsEl = document.getElementById('section-pillars');
      if (pillarsEl) {
        const rect = pillarsEl.getBoundingClientRect();
        setInPillarsSection(rect.top < window.innerHeight * 0.45);
      }
      const capEl = document.getElementById('section-capabilities');
      if (capEl) {
        const rect = capEl.getBoundingClientRect();
        setInCapabilitiesSection(rect.top < window.innerHeight * 0.45);
      }
    };

    lenis.on('scroll', updateSectionFlags);
    window.addEventListener('scroll', updateSectionFlags, { passive: true });
    updateSectionFlags();

    const capObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setInCapabilitiesSection(entry.isIntersecting && entry.intersectionRatio >= 0.35);
        }
      },
      { threshold: [0.1, 0.35, 0.65] }
    );
    const capTarget = document.getElementById('section-capabilities');
    if (capTarget) capObserver.observe(capTarget);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // =========================================================================
    // SINGLE-WHEEL / KEYBOARD AUTO PAGE-BY-PAGE + 3D CARD DECK SNAP ENGINE
    // =========================================================================
    let wheelAccum = 0;
    let wheelResetTimer: number | undefined;

    const stepScene = (direction: 1 | -1) => {
      const currentY = window.scrollY;

      const deckEl = document.getElementById('section-pillars-deck');
      if (deckEl) {
        const deckTop = Math.round(deckEl.getBoundingClientRect().top + currentY);
        const onDeck = Math.abs(currentY - deckTop) <= 72;

        if (onDeck) {
          const curCard = pillarIndexRef.current;
          if (direction > 0 && curCard < 2) {
            snapLockUntilRef.current = performance.now() + 760;
            handleSelectPillarCard(curCard + 1);
            return;
          }
          if (direction < 0 && curCard > 0) {
            snapLockUntilRef.current = performance.now() + 760;
            handleSelectPillarCard(curCard - 1);
            return;
          }
        }
      }

      const stops = computePageStops();
      if (stops.length === 0) return;

      const tolerance = 56;
      let target: PageStop | undefined;

      if (direction > 0) {
        target = stops.find((s) => s.y > currentY + tolerance);
      } else {
        for (let i = stops.length - 1; i >= 0; i--) {
          if (stops[i].y < currentY - tolerance) {
            target = stops[i];
            break;
          }
        }
      }

      if (!target) return;

      if (target.id === 'pillars-deck') {
        handleSelectPillarCard(direction > 0 ? 0 : 2);
      }

      glideToY(target.y, target.duration);
    };

    const onWheel = (e: WheelEvent) => {
      if (menuOpenRef.current) return;
      if (e.ctrlKey || e.metaKey) return;

      e.preventDefault();

      const now = performance.now();
      if (now < snapLockUntilRef.current) {
        wheelAccum = 0;
        return;
      }

      wheelAccum += e.deltaY;
      window.clearTimeout(wheelResetTimer);
      wheelResetTimer = window.setTimeout(() => {
        wheelAccum = 0;
      }, 140);

      if (Math.abs(wheelAccum) < 18) return;

      const direction: 1 | -1 = wheelAccum > 0 ? 1 : -1;
      wheelAccum = 0;
      stepScene(direction);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (menuOpenRef.current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const downKeys = ['ArrowDown', 'PageDown', ' '];
      const upKeys = ['ArrowUp', 'PageUp'];

      if (downKeys.includes(e.key)) {
        if (e.key === ' ' && (tag === 'BUTTON' || tag === 'A')) return;
        e.preventDefault();
        if (performance.now() < snapLockUntilRef.current) return;
        stepScene(1);
      } else if (upKeys.includes(e.key)) {
        e.preventDefault();
        if (performance.now() < snapLockUntilRef.current) return;
        stepScene(-1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        glideToY(0, 1.4);
      } else if (e.key === 'End') {
        e.preventDefault();
        glideToY(document.documentElement.scrollHeight - window.innerHeight, 1.4);
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);

    const handleAnchorClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!target) return;
      const hash = target.getAttribute('href');
      if (!hash || hash === '#') return;
      const dest = document.querySelector(hash) as HTMLElement | null;
      if (!dest) return;
      e.preventDefault();
      glideToY(dest.getBoundingClientRect().top + window.scrollY, 1.3);
    };
    document.addEventListener('click', handleAnchorClick);

    const onResize = () => ScrollTrigger.refresh();
    window.addEventListener('resize', onResize);

    return () => {
      capObserver.disconnect();
      window.clearTimeout(wheelResetTimer);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', updateSectionFlags);
      document.removeEventListener('click', handleAnchorClick);
      window.removeEventListener('resize', onResize);
      gsap.ticker.remove(tick);
      lenis.off('scroll', updateSectionFlags);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [glideToY, handleSelectPillarCard]);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (menuOpen) {
      lenis?.stop();
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.documentElement.style.overflow = '';
      lenis?.start();
    }
  }, [menuOpen]);

  const handleToggleSound = useCallback(async () => {
    const sound = soundRef.current;
    if (!sound) return;
    const next = !soundOn;
    setSoundOn(next);
    try {
      if (next) await sound.enable();
      else sound.disable();
    } catch {
      setSoundOn(false);
    }
  }, [soundOn]);

  const handleSoundProgress = useCallback((journey: number, playTime: number) => {
    soundRef.current?.update(journey, playTime);
  }, []);

  const handleNavigateStage = useCallback(
    (stage: number) => {
      const openingEl = document.getElementById('opening-journey');
      const introEl = document.getElementById('section-intro');
      const inquiryLeadEl = document.getElementById('inquiry-pillars-intro');
      const deckEl = document.getElementById('section-pillars-deck');
      const capEl = document.getElementById('section-capabilities');

      let targetY = 0;

      if (stage <= 2 && openingEl) {
        const totalSticky = Math.max(1, openingEl.offsetHeight - window.innerHeight);
        const activeRange = totalSticky * 0.84;
        const breakpoints = [0, 0.523, 0.995];
        targetY = activeRange * (breakpoints[stage] ?? 0);
      } else if (stage === 3 && introEl) {
        targetY = introEl.getBoundingClientRect().top + window.scrollY;
      } else if (stage === 4 && inquiryLeadEl) {
        targetY = inquiryLeadEl.getBoundingClientRect().top + window.scrollY;
      } else if (stage === 5 && deckEl) {
        handleSelectPillarCard(0);
        targetY = deckEl.getBoundingClientRect().top + window.scrollY;
      } else if (stage === 6 && capEl) {
        targetY = capEl.getBoundingClientRect().top + window.scrollY;
      }

      glideToY(targetY, 1.35);
    },
    [glideToY, handleSelectPillarCard]
  );

  const activeStage = inCapabilitiesSection
    ? 6
    : inPillarsSection
      ? 5
      : inIntroSection
        ? 3
        : oceanStage;

  const isDarkSurface = inDarkTheater || inCapabilitiesSection;

  return (
    <CursorProvider>
      <div className="relative min-h-screen w-full bg-[#030b14] selection:bg-[#0b7a80] selection:text-white">
        <CustomCursor />

        <Header
          soundOn={soundOn}
          onToggleSound={handleToggleSound}
          menuOpen={menuOpen}
          onToggleMenu={setMenuOpen}
          activeStage={activeStage}
          inIntroSection={inIntroSection}
          inDarkTheater={isDarkSurface}
          onNavigateStage={handleNavigateStage}
        />

        <main>
          <OpeningOcean
            onSoundProgress={handleSoundProgress}
            onStageChange={setOceanStage}
            onNavigateStage={handleNavigateStage}
          />

          <IntroManifestoSection onDarkTheaterChange={setInDarkTheater} />

          {/* Pre-Section 2 Inquiry Banner + Full-Monitor Section 2 Agency Pillars */}
          <AgencyPillarsSection
            activeIndex={pillarIndex}
            onSelectCard={handleSelectPillarCard}
            onEnterDeck={handleEnterDeck}
            paused={menuOpen}
          />

          {/* Section 3 — Interactive & 3D Web (3D Car: Halcyon · Neon Garage + Tech Specs) */}
          <Interactive3DShowcase
            onInquiryClick={() => handleNavigateStage(4)}
            onBackToOcean={() => handleNavigateStage(0)}
          />
        </main>
      </div>
    </CursorProvider>
  );
};

export default HomeExperience;
