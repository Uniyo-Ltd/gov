'use client';

import { useScrollController } from '@/components/ScrollController';
import { Environment, PerspectiveCamera } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { motion, useTransform } from 'framer-motion';
import dynamic from 'next/dynamic';
import { useRef } from 'react';

// Dynamically import the LithuaniaMap component
const LithuaniaMap = dynamic(() => import('@/components/3d/LithuaniaMap'), {
  ssr: false,
  loading: () => <div className="absolute inset-0 flex items-center justify-center">Loading Map...</div>
});

export default function IntroSection() {
  const { scrollYProgress, scrollYProgressSpring } = useScrollController();
  const sectionRef = useRef<HTMLDivElement>(null);
  
  // Transform values based on scroll
  const opacity = useTransform(scrollYProgressSpring, [0, 0.15, 0.3], [1, 1, 0]);
  const scale = useTransform(scrollYProgressSpring, [0, 0.2], [1, 1.5]);
  const y = useTransform(scrollYProgressSpring, [0, 0.3], [0, -100]);
  const titleOpacity = useTransform(scrollYProgressSpring, [0, 0.05, 0.15], [0, 1, 0]);
  const subtitleOpacity = useTransform(scrollYProgressSpring, [0.05, 0.1, 0.2], [0, 1, 0]);
  
  // Get the current scroll progress value for the map transform
  const transform2Dto3D = useTransform(scrollYProgressSpring, (value) => value > 0.1);

  // Letter by letter animation for the heading
  const letters = "LIETUVA SKAIDRIAI".split("");
  
  return (
    <motion.section
      ref={sectionRef}
      className="relative h-screen w-full overflow-hidden bg-black"
      style={{ opacity, y }}
    >
      <div className="absolute inset-0 bg-gradient-radial from-indigo-900/10 via-black to-black z-0" />
      
      {/* Grid background */}
      <div className="absolute inset-0 bg-[url('/grid.svg')] bg-center opacity-10 z-0" />
      
      {/* 3D Lithuania Map */}
      <div className="absolute inset-0 z-10">
        <Canvas>
          <PerspectiveCamera makeDefault position={[0, 20, 30]} fov={50} />
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 10, 5]} intensity={1} />
          <LithuaniaMap transform2Dto3D={transform2Dto3D.get()} />
          <Environment preset="night" />
        </Canvas>
      </div>
      
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black opacity-70 z-20" />
      
      {/* Title and content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center z-30 px-6">
        <motion.div 
          className="text-center max-w-6xl"
          style={{ scale }}
        >
          {/* Main title with tracked letters */}
          <motion.h1 className="flex flex-wrap justify-center mb-10 text-7xl md:text-9xl font-black">
            {letters.map((letter, index) => (
              <motion.span
                key={index}
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ 
                  delay: 0.05 * index,
                  duration: 0.8, 
                  ease: [0.215, 0.61, 0.355, 1.0]
                }}
                className={`inline-block mx-1 ${letter === " " ? "mr-10" : ""}`}
              >
                {letter}
              </motion.span>
            ))}
          </motion.h1>
          
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 1.5, duration: 0.8 }}
            className="mt-4"
          >
            <h2 className="text-2xl md:text-4xl font-bold tracking-[0.3em] text-transparent bg-clip-text bg-gradient-to-r from-lt-yellow via-lt-green to-lt-red">
              TYRINĖKITE GILIAU
            </h2>
          </motion.div>
          
          <motion.p 
            className="mt-6 text-lg md:text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed tracking-wide"
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 1.8, duration: 0.8 }}
          >
            Interaktyvi Lietuvos valstybės biudžeto vizualizacija, atskleidžianti mokesčių srautus
            ir galimus korupcijos atvejus.
          </motion.p>
        </motion.div>
      </div>
      
      {/* Scroll indicator */}
      <motion.div 
        className="absolute bottom-10 left-1/2 transform -translate-x-1/2 flex flex-col items-center z-30"
        initial={{ opacity: 0 }}
        animate={{ 
          y: [0, 10, 0],
          opacity: [0.8, 0.4, 0.8]
        }}
        transition={{ 
          repeat: Infinity, 
          duration: 2,
          delay: 2.2
        }}
      >
        <p className="text-gray-400 mb-2 text-sm tracking-[0.2em] uppercase">Slinkite žemyn</p>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 5V19M12 19L5 12M12 19L19 12" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </motion.div>
      
      {/* Floating elements for depth */}
      <motion.div 
        className="absolute top-1/4 left-1/4 w-32 h-32 rounded-full bg-lt-blue/5 backdrop-blur-sm z-5"
        animate={{ 
          y: [0, -20, 0],
          rotate: [0, 5, 0],
          scale: [1, 1.05, 1]
        }}
        transition={{ 
          repeat: Infinity, 
          duration: 10,
          ease: "easeInOut"
        }}
      />
      
      <motion.div 
        className="absolute bottom-1/4 right-1/4 w-48 h-48 rounded-full bg-lt-yellow/5 backdrop-blur-sm z-5"
        animate={{ 
          y: [0, 20, 0],
          rotate: [0, -5, 0],
          scale: [1, 1.1, 1]
        }}
        transition={{ 
          repeat: Infinity, 
          duration: 15,
          ease: "easeInOut"
        }}
      />
    </motion.section>
  );
} 