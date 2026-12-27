'use client';

import React, { useRef, useState } from 'react';
import { motion, useSpring, useMotionValue } from 'framer-motion';
import { useCursor, type CursorVariant } from '../context/CursorContext';

interface MagneticProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
  cursorVariant?: CursorVariant;
  cursorLabel?: string;
  as?: 'div' | 'span';
}

/**
 * Magnetic wrapper that smoothly attracts toward the user's pointer on hover
 * and snaps back with tactile spring physics on leave.
 */
export const Magnetic: React.FC<MagneticProps> = ({
  children,
  className = '',
  strength = 0.36,
  cursorVariant = 'pointer',
  cursorLabel = '',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const { setCursor, resetCursor } = useCursor();
  const [hovered, setHovered] = useState(false);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const x = useSpring(rawX, { stiffness: 260, damping: 18, mass: 0.45 });
  const y = useSpring(rawY, { stiffness: 260, damping: 18, mass: 0.45 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const dx = (e.clientX - centerX) * strength;
    const dy = (e.clientY - centerY) * strength;
    rawX.set(dx);
    rawY.set(dy);
  };

  const handleMouseEnter = () => {
    setHovered(true);
    setCursor(cursorVariant, cursorLabel);
  };

  const handleMouseLeave = () => {
    setHovered(false);
    rawX.set(0);
    rawY.set(0);
    resetCursor();
  };

  return (
    <motion.div
      ref={ref}
      style={{ x, y }}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      data-magnetic-active={hovered ? 'true' : 'false'}
      className={`inline-flex items-center justify-center will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
};
