"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import React, { useRef, useMemo } from "react";
import * as THREE from "three";

interface GlobeCanvasProps {
  rotationSpeed?: number;
  globeRadius?: number;
  globeColor?: string;
}

const GlobeMesh: React.FC<{
  rotationSpeed: number;
  radius: number;
  color?: string;
}> = ({ rotationSpeed, radius, color = "#38bdf8" }) => {
  const groupRef = useRef<THREE.Group>(null!);
  const innerRef = useRef<THREE.Group>(null!);
  const ringRef = useRef<THREE.Mesh>(null!);

  // Generate particle dots on sphere surface
  const dotsGeometry = useMemo(() => {
    const count = 750;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const phi = Math.acos(-1 + (2 * i) / count);
      const theta = Math.sqrt(count * Math.PI) * phi;
      positions[i * 3] = radius * Math.cos(theta) * Math.sin(phi);
      positions[i * 3 + 1] = radius * Math.sin(theta) * Math.sin(phi);
      positions[i * 3 + 2] = radius * Math.cos(phi);
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geom;
  }, [radius]);

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.rotation.y += rotationSpeed;
      groupRef.current.rotation.x += rotationSpeed * 0.3;
    }
    if (innerRef.current) {
      innerRef.current.rotation.y -= rotationSpeed * 0.6;
      innerRef.current.rotation.z += rotationSpeed * 0.2;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += rotationSpeed * 0.5;
    }
  });

  return (
    <group ref={groupRef}>
      {/* 1. Luminous Surface Dots (Dot Globe) */}
      <points geometry={dotsGeometry}>
        <pointsMaterial
          size={0.045}
          color={color}
          transparent
          opacity={0.85}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* 2. Outer Wireframe Sphere */}
      <mesh>
        <sphereGeometry args={[radius, 36, 36]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.25}
          wireframe
        />
      </mesh>

      {/* 3. Inner Counter-Rotating Core */}
      <group ref={innerRef}>
        <mesh>
          <sphereGeometry args={[radius * 0.82, 20, 20]} />
          <meshBasicMaterial
            color="#c084fc"
            transparent
            opacity={0.18}
            wireframe
          />
        </mesh>
      </group>

      {/* 4. Glowing Orbital Ring */}
      <mesh ref={ringRef} rotation={[Math.PI / 3, 0, 0]}>
        <torusGeometry args={[radius * 1.28, 0.015, 16, 100]} />
        <meshBasicMaterial
          color="#818cf8"
          transparent
          opacity={0.45}
        />
      </mesh>
    </group>
  );
};

export default function GlobeCanvas({
  rotationSpeed = 0.003,
  globeRadius = 1.35,
  globeColor = "#38bdf8",
}: GlobeCanvasProps) {
  return (
    <Canvas
      gl={{ antialias: true, alpha: true }}
      style={{ background: "transparent", width: "100%", height: "100%" }}
    >
      <PerspectiveCamera makeDefault position={[0, 0, 3.2]} fov={65} />
      <ambientLight intensity={0.8} />
      <pointLight position={[10, 10, 10]} intensity={1.5} color="#38bdf8" />
      <pointLight position={[-10, -10, -10]} intensity={0.8} color="#c084fc" />

      <GlobeMesh
        rotationSpeed={rotationSpeed}
        radius={globeRadius}
        color={globeColor}
      />
    </Canvas>
  );
}
