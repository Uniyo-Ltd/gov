'use client';

import { MotionValue, useScroll, useSpring } from 'framer-motion';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

// Create a context to share scroll values across components
interface ScrollContextType {
  scrollYProgress: MotionValue<number>;
  scrollYProgressSpring: MotionValue<number>;
  currentSection: number;
  setTotalSections: (sections: number) => void;
}

const ScrollContext = createContext<ScrollContextType | null>(null);

export function useScrollController() {
  const context = useContext(ScrollContext);
  if (!context) {
    throw new Error('useScrollController must be used within a ScrollController');
  }
  return context;
}

interface ScrollControllerProps {
  children: ReactNode;
  totalSections?: number;
}

export function ScrollController({ children, totalSections = 1 }: ScrollControllerProps) {
  const [currentSection, setCurrentSection] = useState(1);
  const [sections, setSections] = useState(totalSections);
  const { scrollYProgress } = useScroll();
  const scrollYProgressSpring = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  useEffect(() => {
    const unsubscribe = scrollYProgress.on('change', (latest) => {
      const section = Math.ceil(latest * sections);
      if (section !== currentSection) {
        setCurrentSection(section);
      }
    });

    return () => unsubscribe();
  }, [scrollYProgress, sections, currentSection]);

  const value = {
    scrollYProgress,
    scrollYProgressSpring,
    currentSection,
    setTotalSections: setSections
  };

  return (
    <ScrollContext.Provider value={value}>
      {children}
    </ScrollContext.Provider>
  );
} 