'use client';

import React, { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { useCursor } from '../context/CursorContext';
import { Magnetic } from './Magnetic';

gsap.registerPlugin(ScrollTrigger);

export const InquiryBanner: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const bannerRef = useRef<HTMLAnchorElement>(null);
  const { setCursor, resetCursor } = useCursor();

  const [hovered, setHovered] = useState(false);
  const [spot, setSpot] = useState({ x: 50, y: 50 });
  const [toastOpen, setToastOpen] = useState(false);
  const toastTimerRef = useRef<number | undefined>(undefined);

  useLayoutEffect(() => {
    const root = sectionRef.current;
    if (!root) return;

    const ctx = gsap.context(() => {
      gsap.from('.inquiry-rule', {
        scaleX: 0,
        transformOrigin: 'left center',
        duration: 0.9,
        stagger: 0.12,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: root,
          start: 'top 86%',
          toggleActions: 'play none none reverse',
        },
      });

      gsap.from('.inquiry-reveal', {
        y: 30,
        opacity: 0,
        stagger: 0.08,
        duration: 0.8,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: root,
          start: 'top 84%',
          toggleActions: 'play none none reverse',
        },
      });
    }, root);

    return () => ctx.revert();
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!bannerRef.current) return;
    const rect = bannerRef.current.getBoundingClientRect();
    setSpot({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Contact page will be built later; prevent 404 navigation for now and show sleek confirmation toast
    e.preventDefault();
    setToastOpen(true);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastOpen(false), 3200);
  };

  return (
    <section
      id="inquiry-banner"
      ref={sectionRef}
      aria-label="프로젝트 제작문의 띠배너"
      className="relative z-10 w-full bg-[#f4f4f0] text-[#090e14]"
    >
      {/* Top Drawn Architectural Rule */}
      <div className="inquiry-rule h-[1.5px] w-full bg-[#090e14]/20" />

      {/* Full-Bleed Clickable Project Inquiry Strip Banner */}
      <a
        ref={bannerRef}
        href="/contact"
        onClick={handleClick}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => {
          setHovered(true);
          setCursor('accent', 'INQUIRY ↗');
        }}
        onMouseLeave={() => {
          setHovered(false);
          resetCursor();
        }}
        className="group relative block w-full overflow-hidden bg-[#090e14] text-white no-underline transition-colors duration-500"
      >
        {/* Subtle Architectural Blueprint Micro-Grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.038) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.038) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        {/* Full-Bleed Bottom-to-Top Ocean-Teal Sweep Curtain on Hover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 origin-bottom transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)]"
          style={{
            background: 'linear-gradient(102deg, #074c52 0%, #0b7a80 54%, #09353c 100%)',
            transform: hovered ? 'scaleY(1)' : 'scaleY(0)',
          }}
        />

        {/* Interactive Cursor-Following Spotlight Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: hovered ? 1 : 0.35,
            background: `radial-gradient(520px circle at ${spot.x}% ${spot.y}%, rgba(60, 230, 216, 0.24), transparent 64%)`,
          }}
        />

        {/* Subtle Corner Drafting Crosshairs */}
        {[
          'left-4 top-4',
          'right-4 top-4',
          'left-4 bottom-4',
          'right-4 bottom-4',
        ].map((pos, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            className={`pointer-events-none absolute ${pos} hidden h-3.5 w-3.5 items-center justify-center text-[#3ce6d8]/45 transition-transform duration-500 group-hover:rotate-90 group-hover:text-[#3ce6d8] sm:flex`}
          >
            <span className="absolute h-[1px] w-full bg-current" />
            <span className="absolute h-full w-[1px] bg-current" />
          </span>
        ))}

        {/* 3-Column Balanced Editorial Strip Content */}
        <div className="relative z-10 mx-auto flex min-h-[178px] max-w-[1620px] flex-col justify-between gap-7 px-[var(--side)] py-10 lg:min-h-[196px] lg:flex-row lg:items-center lg:gap-10 lg:py-11">
          {/* Left: Live Project Availability Badge & CAD Tag */}
          <div className="inquiry-reveal flex flex-col gap-2.5 lg:w-[240px] lg:shrink-0">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#3ce6d8]/35 bg-white/[0.05] px-3 py-1 font-mono text-[10px] font-bold tracking-[0.15em] text-[#3ce6d8] uppercase backdrop-blur-sm">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#3ce6d8] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#3ce6d8]" />
              </span>
              <span>ACCEPTING PROJECTS</span>
            </div>
            <span className="font-mono text-[11px] font-bold tracking-[0.18em] text-white/50 uppercase transition-colors duration-300 group-hover:text-white/80">
              PROJECT INQUIRY · /CONTACT
            </span>
          </div>

          {/* Center: Bold Pretendard Headline & Service Line */}
          <div className="inquiry-reveal flex-1 lg:px-4">
            <h3
              className="font-kr text-[clamp(1.55rem,2.75vw,2.65rem)] leading-[1.22] font-extrabold tracking-[-0.04em] text-white transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:translate-x-2"
              style={{ wordBreak: 'keep-all' }}
            >
              새로운 웹사이트,{' '}
              <span className="text-[#3ce6d8] transition-colors duration-300 group-hover:text-white">
                UXBIZTECH
              </span>
              과 시작할까요?
            </h3>
            <p
              className="font-kr mt-2 text-[clamp(0.9rem,1.05vw,1.04rem)] leading-[1.6] font-medium tracking-[-0.02em] text-white/65 transition-colors duration-300 group-hover:text-white/90"
              style={{ wordBreak: 'keep-all' }}
            >
              브랜드 웹사이트 · 인터랙티브 랜딩 · AI 웹 플랫폼 — 아티스트 감성과 AI 파이프라인으로 설계합니다.
            </p>
          </div>

          {/* Right: Magnetic CTA Button with Dual-Arrow Shoot Animation */}
          <div className="inquiry-reveal flex shrink-0 items-center lg:justify-end">
            <Magnetic strength={0.34} cursorVariant="accent" cursorLabel="INQUIRY ↗">
              <div className="inline-flex items-center gap-3.5 rounded-full border border-white/20 bg-white/10 py-2 pl-6 pr-2.5 backdrop-blur-md transition-all duration-300 group-hover:border-white/50 group-hover:bg-[#090e14]/90">
                <span className="font-kr text-sm font-extrabold tracking-[-0.02em] text-white">
                  제작문의 바로가기
                </span>
                <span className="relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-[#3ce6d8] text-[#090e14] transition-colors duration-300 group-hover:bg-white">
                  <ArrowUpRight className="h-5 w-5 stroke-[2.5] transition-transform duration-400 ease-[cubic-bezier(.22,1,.36,1)] group-hover:-translate-y-7 group-hover:translate-x-7" />
                  <ArrowUpRight
                    aria-hidden="true"
                    className="absolute h-5 w-5 -translate-x-7 translate-y-7 stroke-[2.5] transition-transform duration-400 ease-[cubic-bezier(.22,1,.36,1)] group-hover:translate-x-0 group-hover:translate-y-0"
                  />
                </span>
              </div>
            </Magnetic>
          </div>
        </div>
      </a>

      {/* Bottom Drawn Architectural Rule */}
      <div className="inquiry-rule h-[1.5px] w-full bg-[#090e14]/20" />

      {/* Sleek Toast Notification until /contact page is implemented */}
      <AnimatePresence>
        {toastOpen && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full border border-[#3ce6d8]/40 bg-[#090e14]/95 px-5 py-3 text-white shadow-[0_18px_48px_rgba(0,0,0,0.45)] backdrop-blur-xl"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#3ce6d8]" />
            <span className="font-kr whitespace-nowrap text-xs font-semibold tracking-[-0.01em] sm:text-sm">
              제작문의 페이지(<code className="font-mono text-[#3ce6d8]">/contact</code>) 연결 준비 완료 — 페이지 제작 시 바로 이동됩니다.
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
