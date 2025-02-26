'use client';

import { useScrollController } from '@/components/ScrollController';
import { Environment, PerspectiveCamera } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { motion, useTransform } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

// Money particle data type
interface MoneyParticle {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  size: number;
  color: string;
  rotation: THREE.Euler;
  rotationSpeed: THREE.Vector3;
}

// Money vortex component that creates a swirling effect of money particles
function MoneyVortex({ scrollProgress }: { scrollProgress: number }) {
  const particlesRef = useRef<THREE.Group>(null);
  const particlesData = useRef<MoneyParticle[]>([]);
  const initialized = useRef(false);
  const moneyTexture = useRef<THREE.Texture | null>(null);
  
  // Create a texture loader to load the money texture
  useEffect(() => {
    if (!initialized.current) {
      // Load texture
      const textureLoader = new THREE.TextureLoader();
      textureLoader.load('/textures/euro.png', (texture) => {
        moneyTexture.current = texture;
        initialized.current = true;
      });
      
      // Initialize particles
      particlesData.current = Array.from({ length: 200 }, () => {
        const theta = Math.random() * Math.PI * 2;
        const radius = 2 + Math.random() * 10;
        const heightVar = (Math.random() - 0.5) * 10;
        
        return {
          position: new THREE.Vector3(
            Math.cos(theta) * radius,
            heightVar,
            Math.sin(theta) * radius
          ),
          velocity: new THREE.Vector3(
            (Math.random() - 0.5) * 0.02,
            (Math.random() - 0.5) * 0.02,
            (Math.random() - 0.5) * 0.02
          ),
          size: 0.5 + Math.random() * 1.5,
          color: Math.random() > 0.3 ? '#FFD700' : '#FFFFFF',
          rotation: new THREE.Euler(
            Math.random() * Math.PI * 2,
            Math.random() * Math.PI * 2,
            Math.random() * Math.PI * 2
          ),
          rotationSpeed: new THREE.Vector3(
            (Math.random() - 0.5) * 0.02,
            (Math.random() - 0.5) * 0.02,
            (Math.random() - 0.5) * 0.02
          )
        };
      });
    }
  }, []);
  
  // Animation loop for the vortex
  useFrame((_, delta) => {
    if (!particlesRef.current) return;
    
    // Calculate the vortex strength based on scroll progress
    const vortexStrength = Math.min(1, scrollProgress * 2);
    const centerPull = 0.005 * vortexStrength;
    const swirl = 0.01 * vortexStrength;
    
    // Update each particle's position and rotation
    particlesData.current.forEach((particle, i) => {
      const child = particlesRef.current?.children[i] as THREE.Mesh;
      if (!child) return;
      
      // Apply vortex forces
      const distanceToCenter = particle.position.length();
      const direction = particle.position.clone().normalize();
      
      // Swirling force (perpendicular to radial direction)
      const perpDirection = new THREE.Vector3(-direction.z, 0, direction.x);
      
      // Update velocity with forces
      particle.velocity.add(direction.multiplyScalar(-centerPull)); // Pull towards center
      particle.velocity.add(perpDirection.multiplyScalar(swirl)); // Swirl around
      
      // Apply velocity to position
      particle.position.add(particle.velocity);
      
      // Update rotation
      particle.rotation.x += particle.rotationSpeed.x;
      particle.rotation.y += particle.rotationSpeed.y;
      particle.rotation.z += particle.rotationSpeed.z;
      
      // Apply position and rotation to mesh
      child.position.copy(particle.position);
      child.rotation.set(particle.rotation.x, particle.rotation.y, particle.rotation.z);
      
      // Scale based on scroll
      child.scale.setScalar(particle.size * Math.min(1, scrollProgress * 3));
      
      // Adjust opacity based on scroll progress
      const material = child.material as THREE.MeshStandardMaterial;
      if (material.opacity !== undefined) {
        material.opacity = Math.min(1, scrollProgress * 3);
      }
    });
  });
  
  // Only render once texture is loaded
  if (!initialized.current || !moneyTexture.current) {
    return null;
  }
  
  return (
    <group ref={particlesRef}>
      {particlesData.current.map((particle, index) => (
        <mesh key={index} position={particle.position.toArray()}>
          <planeGeometry args={[1, 0.5]} />
          <meshStandardMaterial 
            color={particle.color}
            transparent={true}
            map={moneyTexture.current}
            side={THREE.DoubleSide}
            emissive={particle.color}
            emissiveIntensity={0.3}
          />
        </mesh>
      ))}
    </group>
  );
}

export default function MoneyVortexSection() {
  const { scrollYProgress, scrollYProgressSpring } = useScrollController();
  const sectionRef = useRef<HTMLDivElement>(null);
  const [sectionScrollProgress, setSectionScrollProgress] = useState(0);
  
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
  
  // Animation values based on scroll
  const opacity = useTransform(
    scrollYProgressSpring,
    [0.3, 0.35, 0.45, 0.5],
    [0, 1, 1, 0]
  );
  
  const infoScale = useTransform(
    scrollYProgressSpring,
    [0.3, 0.35, 0.45, 0.5],
    [0.8, 1, 1, 0.8]
  );
  
  // Sample budget data
  const budgetData = [
    { name: 'Švietimas', amount: 1250000000, color: '#4FC3F7' },
    { name: 'Sveikatos apsauga', amount: 980000000, color: '#4DB6AC' },
    { name: 'Krašto apsauga', amount: 720000000, color: '#F06292' },
    { name: 'Infrastruktūra', amount: 850000000, color: '#FFD54F' },
    { name: 'Socialinė apsauga', amount: 1450000000, color: '#7986CB' }
  ];
  
  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('lt-LT', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0
    }).format(amount);
  };
  
  return (
    <section
      ref={sectionRef}
      className="relative min-h-[200vh] w-full"
    >
      {/* Fixed position wrapper for the 3D scene */}
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* 3D scene */}
        <div className="absolute inset-0">
          <Canvas>
            <PerspectiveCamera makeDefault position={[0, 0, 15]} fov={50} />
            <ambientLight intensity={0.3} />
            <directionalLight position={[10, 10, 5]} intensity={0.5} />
            <directionalLight position={[-10, -10, -5]} intensity={0.3} />
            
            {/* Money vortex effect */}
            <MoneyVortex scrollProgress={sectionScrollProgress} />
            
            <Environment preset="night" />
          </Canvas>
        </div>
        
        {/* Gradient overlays */}
        <div className="absolute inset-0 bg-gradient-to-b from-black to-transparent opacity-70 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-black to-transparent opacity-70 pointer-events-none" />
        
        {/* Budget information overlay */}
        <motion.div 
          className="absolute inset-0 z-10 flex flex-col items-center justify-center pointer-events-none p-6"
          style={{ opacity, scale: infoScale }}
        >
          <div className="max-w-5xl w-full">
            <h2 className="text-4xl md:text-6xl font-black mb-10 text-center tracking-[0.3em]">
              <span className="text-white">V</span>
              <span className="text-white">A</span>
              <span className="text-white">L</span>
              <span className="text-white">S</span>
              <span className="text-white">T</span>
              <span className="text-white">Y</span>
              <span className="text-white">B</span>
              <span className="text-white">Ė</span>
              <span className="text-white">S</span>
              <span className="text-white">&nbsp;</span>
              <span className="text-lt-blue">B</span>
              <span className="text-lt-blue">I</span>
              <span className="text-lt-blue">U</span>
              <span className="text-lt-blue">D</span>
              <span className="text-lt-blue">Ž</span>
              <span className="text-lt-blue">E</span>
              <span className="text-lt-blue">T</span>
              <span className="text-lt-blue">A</span>
              <span className="text-lt-blue">S</span>
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {budgetData.map((item, index) => (
                <motion.div 
                  key={index}
                  className="bg-black/40 backdrop-blur-md rounded-lg border border-white/10 p-6 pointer-events-auto"
                  whileHover={{ scale: 1.05, borderColor: item.color }}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ 
                    type: "spring", 
                    stiffness: 400, 
                    damping: 10,
                    delay: 0.1 * index,
                    duration: 0.5
                  }}
                >
                  <h3 className="text-lg font-bold mb-2 tracking-wider">{item.name}</h3>
                  <p className="text-3xl font-black" style={{ color: item.color }}>
                    {formatCurrency(item.amount)}
                  </p>
                  
                  <div className="mt-4 w-full bg-white/10 h-1 rounded-full">
                    <div 
                      className="h-full rounded-full" 
                      style={{ 
                        width: `${(item.amount / 1500000000) * 100}%`,
                        backgroundColor: item.color
                      }} 
                    />
                  </div>
                </motion.div>
              ))}
            </div>
            
            <motion.div 
              className="mt-12 text-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8, duration: 0.5 }}
            >
              <p className="text-lg text-gray-400 tracking-wide max-w-3xl mx-auto leading-relaxed">
                Valstybės biudžetas yra pagrindinis finansinis dokumentas, nustatantis Lietuvos vyriausybės pajamų ir išlaidų planą. 
                Kiekvienas sektorius gauna tam tikrą finansavimą, kuris paskirstomas įvairiems projektams ir institucijoms.
              </p>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
} 