import { animated, useSpring } from '@react-spring/three';
import { useFrame } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface LithuaniaMapProps {
  transform2Dto3D?: boolean;
  moneyFlow?: boolean;
}

export default function LithuaniaMap({ 
  transform2Dto3D = false,
  moneyFlow = false
}: LithuaniaMapProps) {
  // Placeholder for actual map model
  // In a real implementation, we would:
  // 1. Create a detailed Lithuania map model
  // 2. Import it using useGLTF
  // For now, let's create a simplified map shape
  
  const groupRef = useRef<THREE.Group>(null);
  const regionsRef = useRef<THREE.Group>(null);
  const flowParticlesRef = useRef<THREE.Points>(null);
  
  // Animation values for transforming from 2D to 3D
  const { rotationX, elevation, spread } = useSpring({
    rotationX: transform2Dto3D ? -Math.PI / 3 : 0,
    elevation: transform2Dto3D ? 2 : 0,
    spread: transform2Dto3D ? 1 : 0,
    config: { mass: 1, tension: 170, friction: 26 }
  });
  
  // Create simplified regions of Lithuania
  // These would normally be imported from a proper geoJSON or 3D model
  const regions = [
    { name: 'Vilnius', position: [0, 0, 0], size: [2.2, 0.2, 1.8], color: '#FFC72C' },
    { name: 'Kaunas', position: [-1.8, 0, 0.5], size: [1.5, 0.2, 1.3], color: '#006A44' },
    { name: 'Klaipėda', position: [-3.5, 0, -1], size: [1.2, 0.2, 2], color: '#C1272D' },
    { name: 'Šiauliai', position: [-1.5, 0, -2], size: [2, 0.2, 1.4], color: '#3DBBFF' },
    { name: 'Panevėžys', position: [0.5, 0, -2], size: [1.8, 0.2, 1.5], color: '#8F44AD' },
    { name: 'Alytus', position: [1.5, 0, 1.5], size: [1.3, 0.2, 1.2], color: '#27AE60' },
    { name: 'Marijampolė', position: [-1, 0, 2], size: [1.6, 0.2, 1], color: '#E67E22' },
    { name: 'Utena', position: [2.5, 0, -1], size: [1.7, 0.2, 1.6], color: '#D35400' },
    { name: 'Tauragė', position: [-3, 0, 1], size: [1, 0.2, 1], color: '#16A085' },
    { name: 'Telšiai', position: [-3, 0, -0.3], size: [1.2, 0.2, 1.2], color: '#8E44AD' },
  ];
  
  // Create money flow particles
  useEffect(() => {
    if (!flowParticlesRef.current || !moneyFlow) return;
    
    const geometry = flowParticlesRef.current.geometry as THREE.BufferGeometry;
    const positions = new Float32Array(1000 * 3);
    const colors = new Float32Array(1000 * 3);
    
    // Position particles randomly across the map
    for (let i = 0; i < 1000; i++) {
      const i3 = i * 3;
      
      // Random position within map bounds
      positions[i3] = (Math.random() - 0.5) * 10;
      positions[i3 + 1] = Math.random() * 0.5;
      positions[i3 + 2] = (Math.random() - 0.5) * 6;
      
      // Assign colors based on position (simulate different regions)
      const x = positions[i3];
      const z = positions[i3 + 2];
      
      if (x > 0 && z > 0) {
        // Yellow for Vilnius region
        colors[i3] = 1.0;
        colors[i3 + 1] = 0.8;
        colors[i3 + 2] = 0.2;
      } else if (x < 0 && z > 0) {
        // Green for western regions
        colors[i3] = 0.0;
        colors[i3 + 1] = 0.6;
        colors[i3 + 2] = 0.3;
      } else if (x < 0 && z < 0) {
        // Blue for northern regions
        colors[i3] = 0.2;
        colors[i3 + 1] = 0.4;
        colors[i3 + 2] = 0.8;
      } else {
        // Red for eastern regions
        colors[i3] = 0.8;
        colors[i3 + 1] = 0.2;
        colors[i3 + 2] = 0.2;
      }
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }, [moneyFlow]);
  
  // Animate particles flowing toward the center
  useFrame(({ clock }) => {
    if (!flowParticlesRef.current || !moneyFlow) return;
    
    const time = clock.getElapsedTime();
    const positions = flowParticlesRef.current.geometry.attributes.position.array as Float32Array;
    
    // Animate each particle flowing toward the capital (center)
    for (let i = 0; i < 1000; i++) {
      const i3 = i * 3;
      
      // Current positions
      let x = positions[i3];
      let y = positions[i3 + 1];
      let z = positions[i3 + 2];
      
      // Calculate direction to center
      const dx = 0 - x;
      const dz = 0 - z;
      const distance = Math.sqrt(dx * dx + dz * dz);
      
      // Move particles toward center
      if (distance > 0.5) {
        // Move toward center
        positions[i3] += (dx / distance) * 0.01;
        positions[i3 + 2] += (dz / distance) * 0.01;
        
        // Add some randomness to the movement
        positions[i3] += (Math.random() - 0.5) * 0.01;
        positions[i3 + 2] += (Math.random() - 0.5) * 0.01;
        
        // Make particles rise a bit
        positions[i3 + 1] += 0.003;
      } else {
        // Reset position when close to center
        positions[i3] = (Math.random() - 0.5) * 10;
        positions[i3 + 1] = Math.random() * 0.5;
        positions[i3 + 2] = (Math.random() - 0.5) * 6;
      }
    }
    
    flowParticlesRef.current.geometry.attributes.position.needsUpdate = true;
  });
  
  return (
    <animated.group 
      ref={groupRef}
      rotation-x={rotationX}
      position-y={elevation}
    >
      {/* Base outline of Lithuania */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.1, 0]}>
        <planeGeometry args={[10, 6]} />
        <meshBasicMaterial 
          color="#1e2f4d" 
          opacity={0.5} 
          transparent
          wireframe
        />
      </mesh>
      
      {/* Regions */}
      <animated.group ref={regionsRef}>
        {regions.map((region, i) => (
          <animated.mesh 
            key={region.name}
            position={[
              region.position[0],
              region.position[1] + spread.to(s => s * (Math.random() * 0.5)), 
              region.position[2]
            ]}
          >
            <boxGeometry args={region.size} />
            <meshStandardMaterial 
              color={region.color} 
              roughness={0.7}
              metalness={0.3}
              opacity={0.9}
              transparent
            />
          </animated.mesh>
        ))}
      </animated.group>
      
      {/* Capital city - Vilnius */}
      <animated.mesh 
        position={[0, spread.to(s => s * 0.8 + 0.1), 0]}
      >
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshStandardMaterial 
          color="#FFC72C" 
          emissive="#FFA000"
          emissiveIntensity={2}
        />
      </animated.mesh>
      
      {/* Money flow particles */}
      {moneyFlow && (
        <points ref={flowParticlesRef}>
          <bufferGeometry />
          <pointsMaterial 
            size={0.1} 
            vertexColors
            transparent
            opacity={0.8}
            blending={THREE.AdditiveBlending}
          />
        </points>
      )}
    </animated.group>
  );
} 