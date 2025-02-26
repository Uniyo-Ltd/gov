'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface MoneyParticlesProps {
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  amount: number;
  onComplete?: () => void;
}

export default function MoneyParticles({
  sourceX,
  sourceY,
  targetX,
  targetY,
  amount,
  onComplete
}: MoneyParticlesProps) {
  const [particles, setParticles] = useState<Array<{ id: number; delay: number; size: number }>>([]);
  
  useEffect(() => {
    // Create particles based on the amount (1 particle per 1000 EUR)
    const particleCount = Math.min(Math.ceil(amount / 1000), 20);
    const newParticles = Array.from({ length: particleCount }, (_, i) => ({
      id: i,
      delay: i * 0.1, // Stagger the particles
      size: Math.random() * 0.5 + 0.8 // Random size between 0.8 and 1.3
    }));
    setParticles(newParticles);
  }, [amount]);

  // Calculate the path
  const dx = targetX - sourceX;
  const dy = targetY - sourceY;
  const distance = Math.sqrt(dx * dx + dy * dy);
  
  // Control point for the quadratic curve (perpendicular to the line)
  const midX = (sourceX + targetX) / 2;
  const midY = (sourceY + targetY) / 2;
  const perpX = -dy / distance * 100; // Perpendicular offset
  const perpY = dx / distance * 100;
  const controlX = midX + perpX;
  const controlY = midY + perpY;

  return (
    <>
      {particles.map(particle => (
        <motion.div
          key={particle.id}
          className="absolute w-4 h-4 pointer-events-none"
          style={{ 
            x: sourceX, 
            y: sourceY, 
            scale: particle.size 
          }}
          initial={{ opacity: 0, scale: 0 }}
          animate={{
            opacity: [0, 1, 1, 0],
            scale: [0, particle.size, particle.size, 0],
            x: [sourceX, controlX, targetX],
            y: [sourceY, controlY, targetY]
          }}
          transition={{
            duration: 1.5,
            delay: particle.delay,
            ease: "easeInOut",
            times: [0, 0.2, 0.8, 1]
          }}
          onAnimationComplete={() => {
            if (particle.id === particles.length - 1 && onComplete) {
              onComplete();
            }
          }}
        >
          <div className="w-full h-full relative">
            {/* Euro symbol with glow effect */}
            <div className="absolute inset-0 text-neon-blue text-sm font-bold flex items-center justify-center animate-pulse">
              €
            </div>
            <div className="absolute inset-0 text-neon-blue text-sm font-bold flex items-center justify-center blur-sm animate-pulse">
              €
            </div>
            {/* Trailing particles */}
            <motion.div
              className="absolute w-2 h-2 bg-neon-blue rounded-full blur-sm"
              initial={{ opacity: 0.5, scale: 1 }}
              animate={{ opacity: 0, scale: 2 }}
              transition={{
                duration: 0.5,
                repeat: Infinity,
                repeatType: "reverse"
              }}
            />
          </div>
        </motion.div>
      ))}
    </>
  );
} 