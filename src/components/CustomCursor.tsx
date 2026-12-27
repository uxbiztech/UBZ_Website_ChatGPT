'use client';

import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring, AnimatePresence } from 'framer-motion';
import { useCursor } from '../context/CursorContext';

export const CustomCursor: React.FC = () => {
  const { cursor } = useCursor();
  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [enabled, setEnabled] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  const dotX = useSpring(mouseX, { stiffness: 900, damping: 42, mass: 0.25 });
  const dotY = useSpring(mouseY, { stiffness: 900, damping: 42, mass: 0.25 });

  const ringX = useSpring(mouseX, { stiffness: 250, damping: 25, mass: 0.55 });
  const ringY = useSpring(mouseY, { stiffness: 250, damping: 25, mass: 0.55 });

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reduced) return;
    setEnabled(true);

    const onMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      setVisible(true);
    };
    const onDown = () => setPressed(true);
    const onUp = () => setPressed(false);
    const onLeave = () => setVisible(false);
    const onEnter = () => setVisible(true);

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);
    document.documentElement.addEventListener('mouseleave', onLeave);
    document.documentElement.addEventListener('mouseenter', onEnter);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      document.documentElement.removeEventListener('mouseenter', onEnter);
    };
  }, [mouseX, mouseY]);

  if (!enabled) return null;

  const isPill = cursor.variant === 'pill' && Boolean(cursor.label);
  const isAccent = cursor.variant === 'accent';
  const isPointer = cursor.variant === 'pointer';

  const ringWidth = isPill ? Math.max(96, cursor.label.length * 10 + 36) : isAccent ? 82 : isPointer ? 56 : 34;
  const ringHeight = isPill ? 38 : isAccent ? 82 : isPointer ? 56 : 34;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
      style={{ opacity: visible && cursor.variant !== 'hidden' ? 1 : 0, transition: 'opacity 0.25s ease' }}
    >
      <motion.div
        style={{
          x: ringX,
          y: ringY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          width: ringWidth,
          height: ringHeight,
          scale: pressed ? 0.86 : 1,
          backgroundColor: isAccent
            ? 'rgba(11, 122, 128, 0.94)'
            : isPill
              ? 'rgba(9, 14, 20, 0.94)'
              : isPointer
                ? 'rgba(255, 255, 255, 0.14)'
                : 'rgba(255, 255, 255, 0)',
          borderColor: isAccent
            ? 'rgba(60, 230, 216, 0.9)'
            : isPill
              ? 'rgba(60, 230, 216, 0.7)'
              : 'rgba(255, 255, 255, 0.85)',
        }}
        transition={{
          type: 'spring',
          stiffness: 360,
          damping: 28,
        }}
        className={`fixed left-0 top-0 flex items-center justify-center rounded-full border-[1.5px] ${
          isPill || isAccent ? 'shadow-[0_14px_34px_rgba(9,14,20,0.28)]' : 'mix-blend-difference'
        }`}
      >
        <AnimatePresence mode="wait">
          {(isPill || isAccent) && cursor.label && (
            <motion.span
              key={cursor.label}
              initial={{ opacity: 0, scale: 0.75 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.75 }}
              transition={{ duration: 0.16 }}
              className="whitespace-nowrap font-grotesk text-[10px] font-bold tracking-[0.16em] text-white uppercase"
            >
              {cursor.label}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>

      <motion.div
        style={{
          x: dotX,
          y: dotY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          scale: isPill || isAccent ? 0 : pressed ? 1.8 : isPointer ? 0.5 : 1,
          opacity: isPill || isAccent ? 0 : 1,
        }}
        transition={{ duration: 0.15 }}
        className="fixed left-0 top-0 h-[6px] w-[6px] rounded-full bg-white mix-blend-difference"
      />
    </div>
  );
};
