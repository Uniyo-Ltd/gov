'use client';

import { useScrollController } from '@/components/ScrollController';
import { Environment, Float, PerspectiveCamera, Text } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { motion, useTransform } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

// Define the politician data type
interface PoliticianData {
  id: number;
  name: string;
  position: [number, number, number];
  budget: number;
  suspicious: boolean;
}

// Sample data - in a real app, this would come from an API
const politiciansData: PoliticianData[] = [
  { id: 1, name: 'Jonas Petraitis', position: [-5, 0, -2], budget: 15000000, suspicious: false },
  { id: 2, name: 'Ona Kazlauskienė', position: [5, 0, 2], budget: 25000000, suspicious: true },
  { id: 3, name: 'Petras Jonaitis', position: [0, 0, -5], budget: 10000000, suspicious: false },
  { id: 4, name: 'Marius Paulauskas', position: [-7, 0, 5], budget: 35000000, suspicious: true },
  { id: 5, name: 'Rasa Kazlauskaitė', position: [7, 0, -5], budget: 20000000, suspicious: false },
  { id: 6, name: 'Tomas Petrauskas', position: [3, 0, 6], budget: 40000000, suspicious: true },
];

// Politician 3D component
function Politician({
  position,
  size,
  color,
  glowColor,
  name,
  budget,
  isSuspicious,
  isVisible,
  index,
  scrollProgress
}: {
  position: [number, number, number];
  size: number;
  color: string;
  glowColor: string;
  name: string;
  budget: number;
  isSuspicious: boolean;
  isVisible: boolean;
  index: number;
  scrollProgress: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const hoverRef = useRef<boolean>(false);
  const [hovered, setHovered] = useState(false);
  const [clicked, setClicked] = useState(false);

  // Animation based on scroll
  useEffect(() => {
    if (meshRef.current && scrollProgress > 0.1) {
      const targetScale = 0.5 + size;
      const animationProgress = Math.min(1, (scrollProgress - 0.1) / 0.2);
      meshRef.current.scale.set(
        targetScale * animationProgress,
        targetScale * animationProgress,
        targetScale * animationProgress
      );
    }
  }, [scrollProgress, size]);

  // Calculate animation delay
  const delay = index * 0.2;
  
  return (
    <Float
      speed={1.5} 
      rotationIntensity={0.2} 
      floatIntensity={0.5}
      position={position}
    >
      <group 
        visible={isVisible}
        scale={[0, 0, 0]} // Start with zero scale for animation
      >
        <mesh
          ref={meshRef}
          position={[0, 0, 0]}
          onPointerOver={() => setHovered(true)}
          onPointerOut={() => setHovered(false)}
          onClick={() => {
            setClicked(!clicked);
            window.dispatchEvent(new CustomEvent('politician-selected', { detail: { id: index + 1 }}));
          }}
        >
          {/* Main sphere */}
          <sphereGeometry args={[1, 32, 32]} />
          <meshStandardMaterial
            color={hovered ? '#ffffff' : color}
            emissive={hovered ? glowColor : 'black'}
            emissiveIntensity={hovered ? 2 : 0.5}
            roughness={0.2}
            metalness={0.8}
          />
          
          {/* Outer glow sphere */}
          <mesh scale={[1.05, 1.05, 1.05]}>
            <sphereGeometry args={[1, 32, 32]} />
            <meshStandardMaterial
              color={glowColor}
              transparent={true}
              opacity={0.15}
              roughness={1}
              emissive={glowColor}
              emissiveIntensity={hovered ? 1 : 0.3}
            />
          </mesh>
        </mesh>
        
        {/* Name floating above */}
        <Text
          position={[0, 2.5, 0]}
          fontSize={0.5}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
          visible={hovered}
        >
          {name}
        </Text>
      </group>
    </Float>
  );
}

export default function PoliticianSection() {
  const { scrollYProgress, scrollYProgressSpring } = useScrollController();
  const sectionRef = useRef<HTMLDivElement>(null);
  const [highlightedPolitician, setHighlightedPolitician] = useState<number | null>(null);
  const [sectionScrollProgress, setSectionScrollProgress] = useState(0);
  
  // Handle politician selection event
  useEffect(() => {
    const handlePoliticianSelected = (e: Event) => {
      const customEvent = e as CustomEvent;
      setHighlightedPolitician(customEvent.detail.id);
    };
    
    window.addEventListener('politician-selected', handlePoliticianSelected);
    return () => {
      window.removeEventListener('politician-selected', handlePoliticianSelected);
    };
  }, []);
  
  // Calculate section-specific scroll progress
  useEffect(() => {
    const handleScroll = () => {
      if (sectionRef.current) {
        const rect = sectionRef.current.getBoundingClientRect();
        const sectionTop = rect.top;
        const sectionHeight = rect.height;
        const viewportHeight = window.innerHeight;
        
        // Calculate progress within the section
        if (sectionTop <= 0 && sectionTop >= -sectionHeight + viewportHeight) {
          const progress = Math.abs(sectionTop) / (sectionHeight - viewportHeight);
          setSectionScrollProgress(progress);
        } else if (sectionTop > 0) {
          setSectionScrollProgress(0);
        } else {
          setSectionScrollProgress(1);
        }
      }
    };
    
    window.addEventListener('scroll', handleScroll);
    handleScroll(); // Initial calculation
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);
  
  // Camera animation based on scroll
  const cameraY = useTransform(
    scrollYProgressSpring,
    [0.5, 0.9],
    [0, 15]
  );
  
  const cameraZ = useTransform(
    scrollYProgressSpring,
    [0.5, 0.9],
    [20, 30]
  );
  
  // Text animation values
  const titleOpacity = useTransform(
    scrollYProgressSpring,
    [0.5, 0.6, 0.8],
    [0, 1, 0]
  );
  
  const titleY = useTransform(
    scrollYProgressSpring,
    [0.5, 0.6, 0.8],
    [50, 0, -50]
  );
  
  // Format budget for display
  const formatBudget = (budget: number) => {
    return new Intl.NumberFormat('lt-LT', { 
      style: 'currency', 
      currency: 'EUR',
      maximumFractionDigits: 0
    }).format(budget);
  };
  
  return (
    <section
      ref={sectionRef}
      className="relative min-h-[300vh] w-full bg-black"
    >
      {/* Fixed position wrapper that stays in view while scrolling through this section */}
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* 3D Scene */}
        <div className="absolute inset-0">
          <Canvas>
            <PerspectiveCamera 
              makeDefault 
              position={[0, cameraY.get(), cameraZ.get()]}
              fov={50}
            />
            <ambientLight intensity={0.3} />
            <directionalLight position={[10, 10, 5]} intensity={0.5} />
            
            {/* Politicians */}
            {politiciansData.map((politician, index) => (
              <Politician
                key={politician.id}
                position={politician.position}
                size={politician.budget / 20000000}
                color={politician.suspicious ? '#cc5555' : '#55aa99'}
                glowColor={politician.suspicious ? '#ff0000' : '#00ff99'}
                name={politician.name}
                budget={politician.budget}
                isSuspicious={politician.suspicious}
                isVisible={true}
                index={index}
                scrollProgress={sectionScrollProgress}
              />
            ))}
            
            <Environment preset="night" />
          </Canvas>
        </div>
        
        {/* HTML Overlay - Title */}
        <motion.div 
          className="absolute inset-0 z-10 flex flex-col items-center justify-center pointer-events-none"
          style={{ opacity: titleOpacity, y: titleY }}
        >
          <div className="max-w-4xl text-center px-6">
            <h2 className="text-5xl font-black mb-6 tracking-[0.2em]">
              <span className="text-white">S E I M O</span>{" "}
              <span className="text-lt-blue">N A R I A I</span>
            </h2>
            <p className="text-xl text-gray-300 mb-8 tracking-wider leading-relaxed">
              Kiekvienas Seimo narys kontroliuoja dalį valstybės biudžeto.
              Tyrinėkite atskirus politikus, jų kontroliuojamus resursus ir korupcijos riziką.
            </p>
          </div>
        </motion.div>
        
        {/* Stats Overlay */}
        {highlightedPolitician && (
          <motion.div 
            className="absolute bottom-10 left-10 right-10 max-w-4xl mx-auto z-10"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="bg-black/80 backdrop-blur-lg p-6 rounded-lg border border-lt-blue/30">
              <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-1">
                  {/* Politician name */}
                  <h3 className="text-2xl font-bold mb-4 text-lt-blue tracking-wide">
                    {politiciansData.find(p => p.id === highlightedPolitician)?.name}
                  </h3>
                  
                  {/* Budget info */}
                  <div className="flex flex-col gap-4">
                    <div>
                      <p className="text-gray-400 text-sm uppercase tracking-wider mb-1">Kontroliuojamas biudžetas</p>
                      <p className="text-3xl font-bold text-white">
                        {formatBudget(politiciansData.find(p => p.id === highlightedPolitician)?.budget || 0)}
                      </p>
                    </div>
                    
                    {/* Status indicator */}
                    <div className="flex items-center gap-2">
                      <div 
                        className={`w-3 h-3 rounded-full ${
                          politiciansData.find(p => p.id === highlightedPolitician)?.suspicious 
                            ? 'bg-lt-red animate-pulse' 
                            : 'bg-lt-green'
                        }`}
                      />
                      <p className={`text-sm ${
                        politiciansData.find(p => p.id === highlightedPolitician)?.suspicious
                          ? 'text-lt-red'
                          : 'text-lt-green'
                      }`}>
                        {politiciansData.find(p => p.id === highlightedPolitician)?.suspicious
                          ? 'Aptikta korupcijos rizika'
                          : 'Neaptikta korupcijos rizikos'
                        }
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="flex-1">
                  <div className="bg-black/50 p-4 rounded-lg border border-gray-800">
                    <p className="text-gray-400 text-sm uppercase tracking-wider mb-3">Finansavimo statistika</p>
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-400">Departamentų projektai</span>
                          <span className="text-white">45%</span>
                        </div>
                        <div className="w-full bg-gray-800 h-1 rounded-full overflow-hidden">
                          <div className="bg-lt-blue h-full rounded-full" style={{ width: '45%' }} />
                        </div>
                      </div>
                      
                      <div className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-400">Infrastruktūra</span>
                          <span className="text-white">30%</span>
                        </div>
                        <div className="w-full bg-gray-800 h-1 rounded-full overflow-hidden">
                          <div className="bg-lt-green h-full rounded-full" style={{ width: '30%' }} />
                        </div>
                      </div>
                      
                      <div className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-400">Privatūs projektai</span>
                          <span className="text-white">25%</span>
                        </div>
                        <div className="w-full bg-gray-800 h-1 rounded-full overflow-hidden">
                          <div className="bg-lt-red h-full rounded-full" style={{ width: '25%' }} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
        
        {/* Legend/Guide */}
        <div className="absolute top-10 right-10 bg-black/60 backdrop-blur-sm p-4 rounded-lg border border-white/10 z-10">
          <p className="text-sm text-gray-400 mb-3 uppercase tracking-wider">Legenda</p>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-[#55aa99]" />
              <p className="text-sm text-white">Normali veikla</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-[#cc5555]" />
              <p className="text-sm text-white">Korupcijos rizika</p>
            </div>
          </div>
          <div className="mt-4">
            <p className="text-xs text-gray-500">Spauskite ant sferos norėdami pamatyti daugiau informacijos</p>
          </div>
        </div>
      </div>
    </section>
  );
} 