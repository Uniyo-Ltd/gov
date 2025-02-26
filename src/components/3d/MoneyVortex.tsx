import { Text, useTexture } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

// Interfaces
interface MoneyVortexProps {
  count?: number;
  radius?: number;
  height?: number;
  speed?: number;
  progress?: number;
  highlight?: boolean;
}

interface MoneyParticle {
  position: THREE.Vector3;
  initialPosition: THREE.Vector3;
  scale: THREE.Vector3;
  rotation: THREE.Euler;
  rotationSpeed: THREE.Vector3;
  orbitalSpeed: number;
  orbitalRadius: number;
  orbitalOffset: number;
  orbitalHeight: number;
  type: 'bill' | 'coin';
  value: number;
  highlight: boolean;
}

export default function MoneyVortex({
  count = 300,
  radius = 10,
  height = 25,
  speed = 1,
  progress = 0,
  highlight = false,
}: MoneyVortexProps) {
  const group = useRef<THREE.Group>(null);
  const particles = useRef<MoneyParticle[]>([]);
  const [initialized, setInitialized] = useState(false);
  const { camera } = useThree();
  
  // Load textures
  const [euroBillTexture, euroCoinTexture] = useTexture([
    '/textures/euro-bill.jpg',
    '/textures/euro-coin.jpg',
  ]);
  
  // Generate money particles
  useEffect(() => {
    if (initialized) return;
    
    const newParticles: MoneyParticle[] = [];
    
    // Create particles
    for (let i = 0; i < count; i++) {
      const isBill = Math.random() > 0.3; // 70% bills, 30% coins
      
      // Generate a random angle and radius for initial position
      const angle = Math.random() * Math.PI * 2;
      const particleRadius = Math.random() * radius;
      const particleHeight = Math.random() * height - height / 2;
      
      // Calculate initial position
      const x = Math.cos(angle) * particleRadius;
      const y = particleHeight;
      const z = Math.sin(angle) * particleRadius;
      
      // Money values
      const billValues = [5, 10, 20, 50, 100, 200, 500];
      const coinValues = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2];
      const value = isBill 
        ? billValues[Math.floor(Math.random() * billValues.length)]
        : coinValues[Math.floor(Math.random() * coinValues.length)];
      
      // Is this a highlighted particle? (for potentially corrupt money)
      const isHighlighted = isBill && value >= 100 && Math.random() > 0.7;
      
      // Add particle
      newParticles.push({
        position: new THREE.Vector3(x, y, z),
        initialPosition: new THREE.Vector3(x, y, z),
        scale: new THREE.Vector3(
          isBill ? 0.5 + Math.random() * 0.5 : 0.2 + Math.random() * 0.3,
          isBill ? 0.01 : 0.05,
          isBill ? 0.3 + Math.random() * 0.2 : 0.2 + Math.random() * 0.3,
        ),
        rotation: new THREE.Euler(
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2,
        ),
        rotationSpeed: new THREE.Vector3(
          (Math.random() - 0.5) * 0.01,
          (Math.random() - 0.5) * 0.01,
          (Math.random() - 0.5) * 0.01,
        ),
        orbitalSpeed: (0.2 + Math.random() * 0.8) * (0.01 + 0.05 * (value / 500)),
        orbitalRadius: particleRadius,
        orbitalOffset: angle,
        orbitalHeight: particleHeight,
        type: isBill ? 'bill' : 'coin',
        value,
        highlight: isHighlighted && highlight,
      });
    }
    
    particles.current = newParticles;
    setInitialized(true);
  }, [count, radius, height, initialized, highlight]);
  
  // Animation loop
  useFrame((_, delta) => {
    if (!group.current) return;
    
    // Group rotation
    group.current.rotation.y += delta * 0.05 * speed;
    
    // Update particle positions
    particles.current.forEach((particle, i) => {
      const mesh = group.current?.children[i] as THREE.Mesh;
      if (!mesh) return;
      
      // Update orbital position
      const time = Date.now() * 0.001;
      const adjustedSpeed = particle.orbitalSpeed * speed;
      
      // Calculate the normalized height factor (-1 to 1)
      const heightFactor = (particle.orbitalHeight / (height / 2));
      
      // Adjust the height based on progress (flatten the vortex)
      const progressAdjustedHeight = particle.orbitalHeight * (1 - progress * 0.5);
      
      // Orbit calculations
      let orbitRadius = particle.orbitalRadius * (1 - Math.abs(heightFactor) * 0.8);
      
      // Tighten orbit with progress
      orbitRadius *= (1 - progress * 0.7);
      
      // Increase speed as we get closer to center
      const speedMultiplier = 1 + (1 - orbitRadius / radius) * 2;
      
      // Update position based on orbital parameters
      mesh.position.x = Math.cos(time * adjustedSpeed * speedMultiplier + particle.orbitalOffset) * orbitRadius;
      mesh.position.y = progressAdjustedHeight;
      mesh.position.z = Math.sin(time * adjustedSpeed * speedMultiplier + particle.orbitalOffset) * orbitRadius;
      
      // Make it start going downward with progress
      if (progress > 0) {
        const downwardSpeed = progress * 2 * speed * (particle.value / 100);
        mesh.position.y -= downwardSpeed * heightFactor;
      }
      
      // Update rotation
      mesh.rotation.x += particle.rotationSpeed.x * delta * 2 * speed;
      mesh.rotation.y += particle.rotationSpeed.y * delta * 2 * speed;
      mesh.rotation.z += particle.rotationSpeed.z * delta * 2 * speed;
      
      // Update material properties for highlighted particles
      if (particle.highlight) {
        const material = mesh.material as THREE.MeshStandardMaterial;
        if (material) {
          // Pulsing emission on highlighted particles
          const pulseFrequency = 2 + particle.value / 100; // Higher value money pulses faster
          const emission = 0.5 + Math.sin(time * pulseFrequency) * 0.5;
          material.emissive.setRGB(emission, 0, 0);
          material.emissiveIntensity = 1 + Math.sin(time * pulseFrequency) * 0.5;
        }
      }
    });
  });
  
  // Memoized money instances
  const moneyInstances = useMemo(() => {
    return particles.current.map((particle, i) => {
      const { position, scale, rotation, type, value, highlight } = particle;
      
      // Create material based on type
      const material = new THREE.MeshStandardMaterial({
        map: type === 'bill' ? euroBillTexture : euroCoinTexture,
        roughness: type === 'bill' ? 0.6 : 0.2,
        metalness: type === 'bill' ? 0.1 : 0.8,
        emissive: highlight ? new THREE.Color(1, 0, 0) : new THREE.Color(0, 0, 0),
        emissiveIntensity: highlight ? 1 : 0,
      });
      
      // Create mesh based on type
      return (
        <mesh
          key={i}
          position={[position.x, position.y, position.z]}
          scale={[scale.x, scale.y, scale.z]}
          rotation={[rotation.x, rotation.y, rotation.z]}
          castShadow
          receiveShadow
        >
          {type === 'bill' ? (
            <boxGeometry args={[1, 0.1, 0.6]} />
          ) : (
            <cylinderGeometry args={[0.5, 0.5, 0.1, 32]} />
          )}
          <primitive object={material} attach="material" />
          
          {/* Add text label for high-value bills */}
          {type === 'bill' && value >= 100 && (
            <Text
              position={[0, 0.06, 0]}
              rotation={[0, 0, 0]}
              fontSize={0.2}
              color="#000000"
              anchorX="center"
              anchorY="middle"
            >
              {`€${value}`}
            </Text>
          )}
        </mesh>
      );
    });
  }, [euroBillTexture, euroCoinTexture, initialized]);
  
  // Stats display
  const stats = useMemo(() => {
    if (!initialized) return { total: 0, suspicious: 0 };
    
    const total = particles.current.reduce((sum, p) => sum + p.value, 0);
    const suspicious = particles.current
      .filter(p => p.highlight)
      .reduce((sum, p) => sum + p.value, 0);
      
    return { total, suspicious };
  }, [initialized]);
  
  // Render vortex
  return (
    <group ref={group}>
      {initialized && moneyInstances}
      
      {/* Display key statistics */}
      <group position={[0, height / 2 + 3, 0]} rotation={[0, -camera.rotation.y, 0]}>
        <Text
          position={[0, 2, 0]}
          fontSize={1.5}
          font="/fonts/Roboto-Bold.ttf"
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.05}
          outlineColor="#000000"
        >
          €{stats.total.toLocaleString('lt-LT', { maximumFractionDigits: 0 })}
        </Text>
        
        <Text
          position={[0, 0.5, 0]}
          fontSize={0.8}
          font="/fonts/Roboto-Regular.ttf"
          color="#aaaaaa"
          anchorX="center"
          anchorY="middle"
        >
          VALSTYBĖS BIUDŽETAS
        </Text>
        
        {highlight && (
          <Text
            position={[0, -1, 0]}
            fontSize={0.9}
            font="/fonts/Roboto-Bold.ttf"
            color="#ff3333"
            anchorX="center"
            anchorY="middle"
          >
            €{stats.suspicious.toLocaleString('lt-LT', { maximumFractionDigits: 0 })} ĮTARTINŲ LĖŠŲ
          </Text>
        )}
      </group>
    </group>
  );
} 