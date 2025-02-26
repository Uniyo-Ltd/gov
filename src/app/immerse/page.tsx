'use client';

import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { AnimatePresence, motion } from 'framer-motion';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';

// Dynamically import sections to reduce initial load time
const IntroSection = dynamic(() => import('@/components/sections/IntroSection'), { ssr: false });
const MoneyVortexSection = dynamic(() => import('@/components/sections/MoneyVortexSection'), { ssr: false });
const PoliticianSection = dynamic(() => import('@/components/sections/PoliticianSection'), { ssr: false });
const CorruptionSection = dynamic(() => import('@/components/sections/CorruptionSection'), { ssr: false });

// Create a dynamic version of the Header and Footer
const DynamicHeader = dynamic(() => Promise.resolve(Header), { ssr: false });
const DynamicFooter = dynamic(() => Promise.resolve(Footer), { ssr: false });

// DeepSee-inspired Preloader component
const Preloader = () => {
  const [progress, setProgress] = useState(0);
  
  useEffect(() => {
    const timer = setTimeout(() => {
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            return 100;
          }
          return prev + 1;
        });
      }, 20);
      
      return () => clearInterval(interval);
    }, []);
    
    return () => clearTimeout(timer);
  }, []);
  
  return (
    <motion.div 
      className="fixed inset-0 flex flex-col items-center justify-center bg-black z-50"
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8 }}
    >
      <div className="w-24 h-24 relative mb-8">
        <motion.div 
          className="absolute inset-0 border-t-2 border-lt-yellow rounded-full"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
        />
        <motion.div 
          className="absolute inset-0 border-r-2 border-lt-green rounded-full"
          animate={{ rotate: -360 }}
          transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
        />
        <motion.div 
          className="absolute inset-0 border-b-2 border-lt-red rounded-full"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 2.5, ease: "linear" }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div
            className="text-white text-2xl font-bold"
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ repeat: Infinity, duration: 2 }}
          >
            LT
          </motion.div>
        </div>
      </div>
      
      <div className="w-64 bg-white/10 h-[2px] mb-2 relative">
        <motion.div 
          className="absolute top-0 left-0 h-full bg-gradient-to-r from-lt-yellow via-lt-green to-lt-red"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
        />
      </div>
      
      <p className="text-white text-sm font-mono tracking-wider">
        {progress}%
      </p>
      
      <div className="mt-16 text-center max-w-xs">
        <p className="text-gray-400 text-sm tracking-wider font-light">
          VIZUALIZUOJAME VALSTYBĖS FINANSUS
        </p>
      </div>
    </motion.div>
  );
};

// DeepSee-inspired Welcome screen component
const WelcomeScreen = ({ onStart }: { onStart: () => void }) => {
  return (
    <motion.div
      className="fixed inset-0 flex flex-col items-center justify-center bg-black z-40"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1 }}
    >
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-32 h-32 rounded-full bg-lt-blue/5 filter blur-xl" />
        <div className="absolute bottom-1/4 right-1/3 w-40 h-40 rounded-full bg-lt-yellow/5 filter blur-xl" />
        <div className="absolute top-1/3 right-1/4 w-24 h-24 rounded-full bg-lt-green/5 filter blur-xl" />
      </div>
      
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 1 }}
        className="text-center max-w-4xl px-6 relative z-10"
      >
        <div className="flex justify-center mb-8">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-lt-yellow via-lt-green to-lt-red p-1">
            <div className="w-full h-full rounded-full bg-black flex items-center justify-center">
              <span className="text-white font-bold text-2xl">LT</span>
            </div>
          </div>
        </div>
        
        <h1 className="text-4xl md:text-6xl lg:text-8xl font-black mb-6 tracking-widest">
          <span className="inline-block m-1">S</span>
          <span className="inline-block m-1">V</span>
          <span className="inline-block m-1">E</span>
          <span className="inline-block m-1">I</span>
          <span className="inline-block m-1">K</span>
          <span className="inline-block m-1">I</span>
          <span className="inline-block m-1">&nbsp;</span>
          <span className="inline-block m-1">A</span>
          <span className="inline-block m-1">T</span>
          <span className="inline-block m-1">V</span>
          <span className="inline-block m-1">Y</span>
          <span className="inline-block m-1">K</span>
          <span className="inline-block m-1">Ę</span>
        </h1>
        
        <h2 className="text-2xl md:text-3xl mb-12 bg-gradient-to-r from-lt-yellow via-lt-green to-lt-red bg-clip-text text-transparent tracking-widest font-light">
          LIETUVOS VALSTYBĖS FINANSAI
        </h2>
        
        <p className="text-xl text-gray-400 mb-16 max-w-3xl mx-auto tracking-wide leading-relaxed">
          Tyrinėkite interaktyvias vizualizacijas, atskleidžiančias 
          valdžios išlaidų srautus ir galimus korupcijos atvejus
        </p>
        
        <motion.button
          onClick={onStart}
          className="relative px-10 py-4 text-white text-lg lg:text-xl tracking-widest font-light group overflow-hidden"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-lt-yellow via-lt-green to-lt-red opacity-10 group-hover:opacity-20 transition-opacity duration-300" />
          <div className="absolute inset-0 border border-white/10 group-hover:border-white/20 transition-colors duration-300" />
          
          <span className="relative z-10 flex items-center gap-3">
            PRADĖTI TYRINĖJIMĄ
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="group-hover:translate-x-1 transition-transform duration-300">
              <path d="M5 12h14"></path>
              <path d="m12 5 7 7-7 7"></path>
            </svg>
          </span>
          
          <motion.span 
            className="absolute inset-0 bg-white opacity-0"
            initial={{ x: "-100%" }}
            whileHover={{ x: "100%" }}
            transition={{ duration: 0.5 }}
          />
        </motion.button>
      </motion.div>
      
      {/* Animated background elements */}
      <div className="absolute bottom-8 w-full grid grid-cols-3 gap-4 px-8">
        <motion.div 
          className="h-16 bg-gradient-to-t from-lt-blue/10 to-transparent rounded-t"
          animate={{ height: ["60px", "140px", "60px"] }}
          transition={{ repeat: Infinity, duration: 4, ease: "easeInOut", delay: 0 }}
        />
        <motion.div 
          className="h-16 bg-gradient-to-t from-lt-green/10 to-transparent rounded-t"
          animate={{ height: ["80px", "120px", "80px"] }}
          transition={{ repeat: Infinity, duration: 5, ease: "easeInOut", delay: 0.5 }}
        />
        <motion.div 
          className="h-16 bg-gradient-to-t from-lt-yellow/10 to-transparent rounded-t"
          animate={{ height: ["100px", "160px", "100px"] }}
          transition={{ repeat: Infinity, duration: 4.5, ease: "easeInOut", delay: 1 }}
        />
      </div>
    </motion.div>
  );
};

// Main component
export default function ImmerseHome() {
  const [loading, setLoading] = useState(true);
  const [showWelcome, setShowWelcome] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [totalSections] = useState(4);
  const mainRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    
    // Simulate asset loading
    const timer = setTimeout(() => {
      setLoading(false);
    }, 3000);
    
    return () => clearTimeout(timer);
  }, []);

  const startExperience = () => {
    setShowWelcome(false);
    if (mainRef.current) {
      mainRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (!mounted) {
    return null;
  }

  return (
    <>
      <AnimatePresence mode="wait">
        {loading && <Preloader />}
      </AnimatePresence>
      
      <AnimatePresence mode="wait">
        {!loading && showWelcome && <WelcomeScreen onStart={startExperience} />}
      </AnimatePresence>
      
      <div ref={mainRef} className="relative min-h-screen bg-black">
        {!showWelcome && (
          <>
            <DynamicHeader variant="immersive" />
            
            <main className="relative">
              <section id="intro" className="min-h-screen">
                <IntroSection />
              </section>
              
              <section id="money-vortex" className="min-h-screen">
                <MoneyVortexSection />
              </section>
              
              <section id="politicians" className="min-h-screen">
                <PoliticianSection />
              </section>
              
              <section id="corruption" className="min-h-screen">
                <CorruptionSection />
              </section>
            </main>
            
            <DynamicFooter />
          </>
        )}
      </div>
    </>
  );
} 