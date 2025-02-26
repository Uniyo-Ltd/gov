'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import GlowingSphere from '../3d/GlowingSphere';

// Animated letter component
const AnimatedLetter = ({ letter, index }: { letter: string; index: number }) => (
  <motion.span
    className="inline-block"
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{
      delay: 0.7 + index * 0.05,
      duration: 0.6,
      ease: [0.22, 1, 0.36, 1]
    }}
  >
    {letter === ' ' ? '\u00A0' : letter}
  </motion.span>
);

export default function Hero() {
  const [isPulsing, setIsPulsing] = useState(false);
  const titleLetters = "Elevate Your Digital Presence".split('');
  const subtitleLetters = "Create powerful, immersive experiences that captivate your audience".split('');
  
  // Start pulsing animation after 3 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsPulsing(true);
    }, 3000);
    
    return () => clearTimeout(timer);
  }, []);
  
  return (
    <section className="min-h-screen relative flex flex-col justify-center items-center overflow-hidden">
      {/* 3D Background Element */}
      <div className="absolute inset-0 z-0">
        <GlowingSphere />
      </div>
      
      {/* Background gradient overlay */}
      <div className="absolute inset-0 bg-deep-blue bg-opacity-80 z-[1]" />
      
      {/* Background effects */}
      <div className="absolute inset-0 z-[2]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,196,180,0.1),transparent_70%)]" />
        
        {/* Animated stars */}
        <motion.div
          className="absolute w-1 h-1 rounded-full bg-white top-1/4 left-1/4"
          animate={{ 
            opacity: [0.2, 0.8, 0.2],
            scale: [1, 1.5, 1] 
          }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute w-1.5 h-1.5 rounded-full bg-teal top-1/3 right-1/3"
          animate={{ 
            opacity: [0.3, 0.7, 0.3],
            scale: [1, 1.3, 1] 
          }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        />
        <motion.div
          className="absolute w-2 h-2 rounded-full bg-gold/50 bottom-1/3 right-1/4"
          animate={{ 
            opacity: [0.2, 0.6, 0.2],
            scale: [1, 1.4, 1] 
          }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
        />
        
        {/* Gradient orbs */}
        <motion.div
          className="absolute top-[20%] left-[15%] w-[300px] h-[300px] rounded-full bg-gradient-to-br from-teal/10 to-transparent blur-[60px]"
          animate={{ 
            x: [0, 20, 0],
            y: [0, -20, 0] 
          }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute bottom-[10%] right-[10%] w-[250px] h-[250px] rounded-full bg-gradient-to-tr from-gold/10 to-transparent blur-[50px]"
          animate={{ 
            x: [0, -30, 0],
            y: [0, 20, 0] 
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        />
      </div>
      
      <div className="container mx-auto px-6 relative z-10 py-20">
        <div className="max-w-4xl mx-auto text-center">
          {/* Animated heading */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="mb-6"
          >
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-light tracking-wider text-white mb-6">
              {titleLetters.map((letter, index) => (
                <AnimatedLetter key={index} letter={letter} index={index} />
              ))}
            </h1>
            
            <p className="text-lg md:text-xl text-white/80 font-light tracking-wide max-w-3xl mx-auto">
              {subtitleLetters.map((letter, index) => (
                <AnimatedLetter key={index} letter={letter} index={index} />
              ))}
            </p>
          </motion.div>
          
          {/* CTA Button */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2, duration: 0.7 }}
            className="mt-12 relative"
          >
            <motion.div
              className="absolute -inset-4 bg-teal/20 rounded-full blur-xl"
              animate={{ 
                scale: isPulsing ? [1, 1.05, 1] : 1,
                opacity: isPulsing ? [0.4, 0.7, 0.4] : 0.4 
              }}
              transition={{ 
                duration: 2, 
                repeat: Infinity, 
                ease: "easeInOut" 
              }}
            />
            
            <motion.button
              className="bg-gradient-to-r from-teal to-teal/80 text-white py-4 px-10 rounded-full overflow-hidden relative"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
            >
              <span className="relative z-10 text-white tracking-widest font-light">
                DISCOVER OUR WORK
              </span>
            </motion.button>
          </motion.div>
        </div>
        
        {/* Scroll indicator */}
        <motion.div
          className="absolute bottom-10 left-1/2 transform -translate-x-1/2"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 2.5, duration: 1 }}
        >
          <motion.div
            className="w-8 h-12 rounded-full border-2 border-white/30 flex justify-center"
            whileHover={{ borderColor: "rgba(0, 196, 180, 0.6)" }}
          >
            <motion.div
              className="w-1 h-2 bg-white/50 rounded-full mt-2"
              animate={{ y: [0, 15, 0] }}
              transition={{ 
                duration: 2, 
                repeat: Infinity, 
                ease: "easeInOut",
                repeatType: "loop" 
              }}
            />
          </motion.div>
          <motion.p 
            className="text-white/50 text-xs mt-2 font-light tracking-wider text-center"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          >
            SCROLL
          </motion.p>
        </motion.div>
      </div>
    </section>
  );
} 