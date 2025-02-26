'use client';

import { useScrollController } from '@/components/ScrollController';
import { Environment, PerspectiveCamera } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { motion, useTransform } from 'framer-motion';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';

// Dynamically import the CorruptionTerrain component
const CorruptionTerrain = dynamic(() => import('@/components/3d/CorruptionTerrain'), {
  ssr: false,
  loading: () => <div className="absolute inset-0 flex items-center justify-center">Loading Terrain...</div>
});

export default function CorruptionSection() {
  const { scrollYProgress, scrollYProgressSpring } = useScrollController();
  const sectionRef = useRef<HTMLDivElement>(null);
  const [sectionScrollProgress, setSectionScrollProgress] = useState(0);
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);
  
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
  
  // Handle region hover events from the 3D component
  useEffect(() => {
    const handleRegionHover = (e: Event) => {
      const customEvent = e as CustomEvent;
      setHoveredRegion(customEvent.detail.region);
    };
    
    window.addEventListener('region-hover', handleRegionHover);
    return () => {
      window.removeEventListener('region-hover', handleRegionHover);
    };
  }, []);
  
  // Transform values based on scroll
  const cameraHeight = useTransform(
    scrollYProgressSpring,
    [0.7, 0.9],
    [10, 50]
  );
  
  const titleOpacity = useTransform(
    scrollYProgressSpring,
    [0.7, 0.75, 0.85, 0.9],
    [0, 1, 1, 0]
  );
  
  const titleY = useTransform(
    scrollYProgressSpring,
    [0.7, 0.8, 0.9],
    [50, 0, -50]
  );
  
  // Sample corruption data for different regions
  const corruptionData = {
    'vilnius': {
      name: 'Vilniaus regionas',
      stats: {
        corruptionIndex: 42,
        suspiciousContracts: 138,
        moneyLaundered: '€24.6M',
        topPoliticians: ['Marius K.', 'Lina P.', 'Jonas R.']
      },
      description: 'Vilniaus regione matomi reikšmingi korupcijos požymiai, ypač statybų ir viešųjų pirkimų sektoriuose. Didžiausia korupcijos rizika kyla savivaldybių lygmeniu ir infrastruktūros projektuose.'
    },
    'kaunas': {
      name: 'Kauno regionas',
      stats: {
        corruptionIndex: 38,
        suspiciousContracts: 94,
        moneyLaundered: '€18.2M',
        topPoliticians: ['Tomas J.', 'Rūta M.', 'Petras B.']
      },
      description: 'Kauno regione korupcijos mastas mažesnis nei sostinėje, tačiau vis dar pastebimi korupciniai ryšiai tarp verslo ir politikų. Stebimi neaiškūs finansiniai srautai infrastruktūros projektuose.'
    },
    'klaipeda': {
      name: 'Klaipėdos regionas',
      stats: {
        corruptionIndex: 56,
        suspiciousContracts: 187,
        moneyLaundered: '€32.8M',
        topPoliticians: ['Asta V.', 'Rolandas P.', 'Gabija K.']
      },
      description: 'Klaipėdos regione matomas didelis korupcijos lygis, ypač susijęs su uosto veikla ir tarptautiniais pervežimais. Pastebimi ryšiai tarp politikų ir užsienio verslo struktūrų.'
    },
    'panevezys': {
      name: 'Panevėžio regionas',
      stats: {
        corruptionIndex: 31,
        suspiciousContracts: 62,
        moneyLaundered: '€9.4M',
        topPoliticians: ['Vytautas K.', 'Irena S.', 'Dainius L.']
      },
      description: 'Panevėžio regione korupcijos mastas mažesnis, tačiau pastebima tendencija, kad korupciniai ryšiai yra giliau įsišakniję ir sunkiau aptinkami. Daugiausia įtartinų sandorių energetikos sektoriuje.'
    },
    'siauliai': {
      name: 'Šiaulių regionas',
      stats: {
        corruptionIndex: 35,
        suspiciousContracts: 78,
        moneyLaundered: '€12.3M',
        topPoliticians: ['Laura P.', 'Tadas M.', 'Eglė R.']
      },
      description: 'Šiaulių regione korupcijos požymiai vidutinio lygio, daugiausia susiję su viešaisiais pirkimais ir ES fondų panaudojimu. Aptikti keli stambūs įtartini sandoriai infrastruktūros projektuose.'
    }
  };
  
  // Get data for the hovered region or default to 'vilnius'
  const activeRegion = hoveredRegion && corruptionData[hoveredRegion as keyof typeof corruptionData] 
    ? corruptionData[hoveredRegion as keyof typeof corruptionData] 
    : corruptionData['vilnius'];
  
  return (
    <section
      ref={sectionRef}
      className="relative min-h-[250vh] w-full bg-black"
    >
      {/* Fixed position wrapper that stays in view while scrolling through this section */}
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* 3D Corruption Terrain */}
        <div className="absolute inset-0">
          <Canvas>
            <PerspectiveCamera 
              makeDefault 
              position={[0, cameraHeight.get(), 0]} 
              fov={50}
              rotation={[-Math.PI / 2, 0, 0]}
            />
            <ambientLight intensity={0.2} />
            <directionalLight 
              position={[10, 20, 10]} 
              intensity={0.8} 
              color="#FF5555" 
            />
            <directionalLight 
              position={[-10, 20, -10]} 
              intensity={0.4} 
              color="#5555FF" 
            />
            
            <CorruptionTerrain 
              revealProgress={sectionScrollProgress} 
              setHoveredRegion={setHoveredRegion}
            />
            
            <Environment preset="night" />
          </Canvas>
        </div>
        
        {/* Gradient overlays */}
        <div className="absolute inset-0 bg-gradient-to-b from-black to-transparent opacity-50 pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-black to-transparent opacity-70 pointer-events-none" />
        
        {/* Title overlay */}
        <motion.div 
          className="absolute inset-0 z-10 flex flex-col items-center justify-center pointer-events-none"
          style={{ opacity: titleOpacity, y: titleY }}
        >
          <div className="max-w-4xl text-center px-6">
            <h2 className="text-5xl font-black mb-8 tracking-[0.2em]">
              <span className="text-lt-red">K O R U P C I J O S</span>{" "}
              <span className="text-white">Ž E M Ė L A P I S</span>
            </h2>
            <p className="text-xl text-gray-300 mb-10 tracking-wide leading-relaxed">
              Interaktyvus 3D korupcijos žemėlapis rodo įtartinus finansų srautus ir korupcijos rizikos zonas Lietuvos regionuose.
              Užveskite pelę ant regionų, kad pamatytumėte išsamius duomenis.
            </p>
          </div>
        </motion.div>
        
        {/* Region details panel */}
        {hoveredRegion && (
          <motion.div 
            className="absolute bottom-8 left-8 right-8 max-w-4xl mx-auto z-20"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="bg-black/80 backdrop-blur-xl p-6 rounded-lg border border-lt-red/30">
              <div className="flex flex-col md:flex-row gap-8">
                <div className="flex-1">
                  <div className="flex items-center mb-4">
                    <div className="w-3 h-3 rounded-full bg-lt-red animate-pulse mr-3"></div>
                    <h3 className="text-2xl font-bold text-white tracking-wide">
                      {activeRegion.name}
                    </h3>
                  </div>
                  
                  <p className="text-gray-300 mb-6 leading-relaxed">
                    {activeRegion.description}
                  </p>
                  
                  <div className="flex flex-wrap gap-3">
                    {activeRegion.stats.topPoliticians.map((politician, index) => (
                      <span 
                        key={index} 
                        className="px-3 py-1 bg-lt-red/20 text-lt-red rounded-full text-sm border border-lt-red/30"
                      >
                        {politician}
                      </span>
                    ))}
                  </div>
                </div>
                
                <div className="flex-1">
                  <div className="bg-black/50 p-4 rounded-lg border border-gray-800">
                    <p className="text-gray-400 text-sm uppercase tracking-wider mb-4">Korupcijos statistika</p>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-gray-400 text-sm">Korupcijos indeksas</p>
                        <p className="text-3xl font-bold text-lt-red">
                          {activeRegion.stats.corruptionIndex}/100
                        </p>
                      </div>
                      
                      <div>
                        <p className="text-gray-400 text-sm">Įtartinų sandorių</p>
                        <p className="text-3xl font-bold text-lt-yellow">
                          {activeRegion.stats.suspiciousContracts}
                        </p>
                      </div>
                      
                      <div className="col-span-2">
                        <p className="text-gray-400 text-sm">Nepagrįstų lėšų apyvarta</p>
                        <p className="text-4xl font-bold text-white">
                          {activeRegion.stats.moneyLaundered}
                        </p>
                      </div>
                    </div>
                    
                    <div className="mt-4">
                      <p className="text-gray-400 text-sm mb-2">Korupcijos rizikos lygis</p>
                      <div className="w-full bg-gray-800 h-2 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${
                            activeRegion.stats.corruptionIndex > 50 
                              ? 'bg-lt-red' 
                              : activeRegion.stats.corruptionIndex > 35 
                                ? 'bg-lt-yellow' 
                                : 'bg-lt-green'
                          }`} 
                          style={{ width: `${activeRegion.stats.corruptionIndex}%` }} 
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
        
        {/* Legend */}
        <div className="absolute top-8 right-8 z-20 bg-black/60 backdrop-blur-sm p-4 rounded-lg border border-white/10">
          <p className="text-sm text-gray-400 mb-3 uppercase tracking-wider">Korupcijos legenda</p>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-lt-red" />
              <p className="text-sm text-white">Aukšta rizika</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-lt-yellow" />
              <p className="text-sm text-white">Vidutinė rizika</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-lt-green" />
              <p className="text-sm text-white">Žema rizika</p>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-white/10">
            <p className="text-xs text-gray-500">Užveskite pelę ant regionų, kad pamatytumėte daugiau duomenų</p>
          </div>
        </div>
      </div>
    </section>
  );
} 