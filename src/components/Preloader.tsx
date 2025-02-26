'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

const Preloader = () => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Simulate asset loading
    const timer = setTimeout(() => {
      const interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            return 100;
          }
          return prev + 1;
        });
      }, 30);

      return () => clearInterval(interval);
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  // Split text for animated letters
  const letters = "LUXURYAPP".split("");

  return (
    <motion.div
      className="fixed inset-0 flex flex-col items-center justify-center bg-deep-blue z-50"
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8 }}
    >
      <div className="relative w-24 h-24 mb-8">
        {/* Animated concentric circles */}
        <motion.div
          className="absolute inset-0 border-t-2 border-teal rounded-full"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
        />
        <motion.div
          className="absolute inset-0 border-r-2 border-gold rounded-full"
          animate={{ rotate: -360 }}
          transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
        />
        <motion.div
          className="absolute inset-0 border-b-2 border-bright-red rounded-full"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 2.5, ease: "linear" }}
        />
        
        {/* Center logo placeholder */}
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div
            className="text-white text-2xl font-bold"
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ repeat: Infinity, duration: 2 }}
          >
            LX
          </motion.div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-64 bg-white/10 h-[2px] mb-4 relative">
        <motion.div
          className="absolute top-0 left-0 h-full bg-gradient-to-r from-teal via-gold to-bright-red"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
        />
      </div>

      {/* Progress percentage */}
      <p className="text-white text-sm font-mono tracking-wider mb-16">
        {progress}%
      </p>

      {/* Animated letters */}
      <div className="flex space-x-2 mb-8">
        {letters.map((letter, index) => (
          <motion.span
            key={index}
            className="text-2xl font-bold text-white"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1, duration: 0.5 }}
          >
            {letter}
          </motion.span>
        ))}
      </div>

      {/* Tagline */}
      <div className="text-center max-w-xs">
        <p className="text-gray-400 text-sm tracking-wider font-light">
          EXPERIENCE LUXURY
        </p>
      </div>
    </motion.div>
  );
};

export default Preloader; 