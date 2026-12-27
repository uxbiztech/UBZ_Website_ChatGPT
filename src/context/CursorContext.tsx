'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';

export type CursorVariant = 'default' | 'pointer' | 'pill' | 'accent' | 'hidden';

export interface CursorState {
  variant: CursorVariant;
  label: string;
}

interface CursorContextValue {
  cursor: CursorState;
  setCursor: (variant: CursorVariant, label?: string) => void;
  resetCursor: () => void;
}

const CursorContext = createContext<CursorContextValue>({
  cursor: { variant: 'default', label: '' },
  setCursor: () => {},
  resetCursor: () => {},
});

export const CursorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cursor, setCursorState] = useState<CursorState>({
    variant: 'default',
    label: '',
  });

  const setCursor = useCallback((variant: CursorVariant, label = '') => {
    setCursorState({ variant, label });
  }, []);

  const resetCursor = useCallback(() => {
    setCursorState({ variant: 'default', label: '' });
  }, []);

  return (
    <CursorContext.Provider value={{ cursor, setCursor, resetCursor }}>
      {children}
    </CursorContext.Provider>
  );
};

export const useCursor = () => useContext(CursorContext);
