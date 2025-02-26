'use client';

import { animated, useSpring } from '@react-spring/three';
import { Sphere } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

// Animated sphere that reacts to user interactions
function AnimatedSphere({ scrollY }: { scrollY: number }) {
  const sphereRef = useRef<THREE.Mesh>(null);
  const { viewport } = useThree();
  
  // Spring animation for distort and color based on scroll
  const { distortValue, colorA, colorB, speedValue } = useSpring({
    distortValue: 0.4 + scrollY * 0.0005,
    colorA: scrollY > 200 ? '#00c4b4' : '#f8d29c',
    colorB: scrollY > 500 ? '#1a2a44' : '#00c4b4',
    speedValue: 2 + scrollY * 0.001,
    config: { mass: 2, tension: 200, friction: 40 }
  });

  // Update sphere on each frame
  useFrame((state) => {
    if (!sphereRef.current) return;
    
    // Rotate the sphere slowly
    sphereRef.current.rotation.x = state.clock.getElapsedTime() * 0.15;
    sphereRef.current.rotation.y = state.clock.getElapsedTime() * 0.1;
    
    // Make sphere follow mouse movement slightly
    sphereRef.current.position.x = THREE.MathUtils.lerp(
      sphereRef.current.position.x,
      state.mouse.x * 0.3,
      0.05
    );
    sphereRef.current.position.y = THREE.MathUtils.lerp(
      sphereRef.current.position.y,
      state.mouse.y * 0.3,
      0.05
    );
  });

  return (
    <animated.mesh ref={sphereRef} position={[0, 0, 0]} scale={[2, 2, 2]}>
      <Sphere args={[1, 64, 64]}>
        <animated.meshStandardMaterial
          attach="material"
          roughness={0.4}
          metalness={0.8}
          color={colorA}
          clearcoat={1}
          clearcoatRoughness={0.1}
        />
      </Sphere>
    </animated.mesh>
  );
}

// Scene component that contains our 3D objects
function Scene({ scrollY }: { scrollY: number }) {
  return (
    <>
      <ambientLight intensity={0.8} />
      <pointLight position={[10, 10, 10]} intensity={1} />
      <pointLight position={[-10, -10, -10]} intensity={0.5} color="#00c4b4" />
      <AnimatedSphere scrollY={scrollY} />
      {/* We disable orbit controls for production but keep it for development/debugging */}
      {/* <OrbitControls enableZoom={false} enablePan={false} /> */}
    </>
  );
}

export default function GlowingSphere() {
  const [scrollY, setScrollY] = useState(0);
  
  // Track scroll position for animations
  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY);
    };
    
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  
  return (
    <div className="absolute inset-0 opacity-90 z-0">
      <Canvas 
        camera={{ position: [0, 0, 5], fov: 75 }}
        gl={{ antialias: true, alpha: true }}
        dpr={[1, 2]} // Responsive performance
      >
        <Scene scrollY={scrollY} />
      </Canvas>
    </div>
  );
} 