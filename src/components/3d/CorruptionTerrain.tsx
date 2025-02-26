import { Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';

interface CorruptionPoint {
  x: number;
  z: number;
  intensity: number;
  label?: string;
}

interface CorruptionTerrainProps {
  resolution?: number;
  peaks?: CorruptionPoint[];
  interact?: boolean;
  revealDetails?: boolean;
}

export default function CorruptionTerrain({
  resolution = 64,
  peaks = [],
  interact = false,
  revealDetails = false
}: CorruptionTerrainProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  const peakRefs = useRef<THREE.Group[]>([]);
  
  // Generate a heightmap based on corruption points
  const { positions, normals, indices, uvs, heightMap } = useMemo(() => {
    const gridSize = resolution;
    const segmentSize = 1;
    const size = gridSize * segmentSize;
    const halfSize = size / 2;
    
    const positions = new Float32Array(gridSize * gridSize * 3);
    const normals = new Float32Array(gridSize * gridSize * 3);
    const uvs = new Float32Array(gridSize * gridSize * 2);
    const heightMap = new Float32Array(gridSize * gridSize);
    
    // Initialize height map with base values
    for (let i = 0; i < heightMap.length; i++) {
      heightMap[i] = 0;
    }
    
    // Apply corruption peaks to height map
    for (const peak of peaks) {
      // Convert peak coordinates to grid coordinates
      const gridX = Math.floor((peak.x + halfSize) / segmentSize);
      const gridZ = Math.floor((peak.z + halfSize) / segmentSize);
      
      // Apply peak intensity with falloff
      const falloffRadius = 10;
      for (let z = 0; z < gridSize; z++) {
        for (let x = 0; x < gridSize; x++) {
          const index = z * gridSize + x;
          const distance = Math.sqrt(
            Math.pow(x - gridX, 2) + 
            Math.pow(z - gridZ, 2)
          );
          
          if (distance < falloffRadius) {
            const falloff = 1 - (distance / falloffRadius);
            heightMap[index] += peak.intensity * falloff * falloff * 3;
          }
        }
      }
    }
    
    // Create grid of vertices
    for (let z = 0; z < gridSize; z++) {
      for (let x = 0; x < gridSize; x++) {
        const i = z * gridSize + x;
        const i3 = i * 3;
        const i2 = i * 2;
        
        // Position
        positions[i3] = x * segmentSize - halfSize;
        positions[i3 + 1] = heightMap[i];
        positions[i3 + 2] = z * segmentSize - halfSize;
        
        // UV
        uvs[i2] = x / (gridSize - 1);
        uvs[i2 + 1] = z / (gridSize - 1);
        
        // Normal (will be computed later)
        normals[i3] = 0;
        normals[i3 + 1] = 1;
        normals[i3 + 2] = 0;
      }
    }
    
    // Create indices for faces
    const indices = [];
    for (let z = 0; z < gridSize - 1; z++) {
      for (let x = 0; x < gridSize - 1; x++) {
        const i = z * gridSize + x;
        const a = i;
        const b = i + 1;
        const c = i + gridSize;
        const d = i + gridSize + 1;
        
        indices.push(a, b, c);
        indices.push(c, b, d);
      }
    }
    
    return { positions, normals, indices, uvs, heightMap };
  }, [resolution, peaks]);
  
  // Create the peak markers
  const peakMarkers = useMemo(() => {
    return peaks.map((peak, index) => {
      // Only create markers for significant corruption
      if (peak.intensity < 0.5) return null;
      
      return (
        <group
          key={index}
          position={[peak.x, peak.intensity * 3 + 1, peak.z]}
          ref={el => el && (peakRefs.current[index] = el)}
        >
          <mesh>
            <sphereGeometry args={[0.3, 16, 16]} />
            <meshStandardMaterial 
              color="#ff3030"
              emissive="#ff0000"
              emissiveIntensity={1}
            />
          </mesh>
          
          {revealDetails && peak.label && (
            <Text
              position={[0, 1, 0]}
              fontSize={0.5}
              color="#ffffff"
              anchorX="center"
              anchorY="bottom"
              outlineWidth={0.05}
              outlineColor="#000000"
            >
              {peak.label}
            </Text>
          )}
        </group>
      );
    });
  }, [peaks, revealDetails]);
  
  // Animation and interaction
  useFrame((state, delta) => {
    if (!meshRef.current || !materialRef.current) return;
    
    // Animate the corruption terrain
    const time = state.clock.getElapsedTime();
    
    // Pulse the corruption peaks
    peakRefs.current.forEach((peak, i) => {
      if (!peak) return;
      // Stagger the animations
      const offsetTime = time + i * 0.5;
      const pulse = (Math.sin(offsetTime * 2) + 1) * 0.5;
      
      // Scale and glow effect
      peak.scale.setScalar(1 + pulse * 0.2);
      const material = peak.children[0].material as THREE.MeshStandardMaterial;
      if (material) {
        material.emissiveIntensity = 0.5 + pulse * 1.5;
      }
    });
    
    // Subtle terrain movement
    if (materialRef.current) {
      materialRef.current.displacementScale = 1.5 + Math.sin(time * 0.2) * 0.1;
    }
  });
  
  return (
    <group>
      <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={positions.length / 3}
            array={positions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-normal"
            count={normals.length / 3}
            array={normals}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-uv"
            count={uvs.length / 2}
            array={uvs}
            itemSize={2}
          />
          <bufferAttribute
            attach="index"
            count={indices.length}
            array={new Uint16Array(indices)}
            itemSize={1}
          />
        </bufferGeometry>
        
        <meshStandardMaterial
          ref={materialRef}
          color="#252530"
          roughness={0.6}
          metalness={0.3}
          wireframe={false}
          vertexColors={true}
          side={THREE.DoubleSide}
        >
          <gradientTexture
            attach="emissiveMap"
            stops={[0, 0.2, 0.4, 0.6, 1]}
            colors={['#000000', '#003366', '#0066cc', '#cc3300', '#ff0000']}
          />
        </meshStandardMaterial>
      </mesh>
      
      {/* Corruption peak markers */}
      {peakMarkers}
      
      {/* Ambient light for basic illumination */}
      <ambientLight intensity={0.2} />
      
      {/* Directional light to create shadows */}
      <directionalLight
        position={[10, 20, 10]}
        intensity={1}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      
      {/* Point lights at corruption peaks */}
      {peaks.map((peak, i) => (
        peak.intensity > 0.7 && (
          <pointLight
            key={`light-${i}`}
            position={[peak.x, peak.intensity * 3 + 1, peak.z]}
            intensity={2}
            color="#ff3030"
            distance={10}
            decay={2}
          />
        )
      ))}
    </group>
  );
} 