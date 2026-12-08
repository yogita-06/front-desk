"use client";

import React, { Suspense, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial, Sphere } from "@react-three/drei";
import { useReducedMotion } from "motion/react";
import type * as THREE from "three";

function AnimatedOrbMesh({
  isActive,
  mode,
}: {
  isActive: boolean;
  mode: "idle" | "listening" | "speaking";
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.getElapsedTime();
    meshRef.current.rotation.y = t * (mode === "speaking" ? 0.65 : 0.25);
    meshRef.current.rotation.x = Math.sin(t * 0.4) * 0.15;
  });

  const color =
    mode === "listening"
      ? "#06B6D4"
      : mode === "speaking"
      ? "#8B5CF6"
      : "#3B82F6";

  return (
    <Float speed={mode === "idle" ? 1.8 : 3.2} rotationIntensity={0.4} floatIntensity={0.6}>
      <Sphere ref={meshRef} args={[1.35, 64, 64]} scale={isActive ? 1.06 : 1}>
        <MeshDistortMaterial
          color={color}
          emissive="#1D4ED8"
          emissiveIntensity={mode === "speaking" ? 0.9 : 0.55}
          roughness={0.18}
          metalness={0.75}
          distort={mode === "speaking" ? 0.45 : mode === "listening" ? 0.35 : 0.24}
          speed={mode === "speaking" ? 3.5 : 1.8}
        />
      </Sphere>
    </Float>
  );
}

interface ReceptionistOrbProps {
  mode?: "idle" | "listening" | "speaking";
  className?: string;
}

export function ReceptionistOrb({
  mode = "idle",
  className = "h-64 w-64 sm:h-72 sm:w-72",
}: ReceptionistOrbProps) {
  const shouldReduceMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  if (shouldReduceMotion) {
    return (
      <div
        className={`relative flex items-center justify-center rounded-full bg-gradient-to-br from-blue-500/30 via-violet-500/30 to-cyan-500/20 border border-blue-400/30 ${className}`}
      >
        <div className="h-28 w-28 rounded-full bg-gradient-to-tr from-blue-600 to-violet-600 shadow-lg shadow-blue-500/30" />
      </div>
    );
  }

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`relative cursor-pointer select-none ${className}`}
      aria-label="Interactive 3D AI Receptionist Orb"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 rounded-full bg-gradient-to-tr from-blue-500/25 via-violet-500/25 to-cyan-400/20 blur-2xl"
      />
      <Canvas camera={{ position: [0, 0, 4.2], fov: 45 }} dpr={[1, 2]}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[4, 4, 4]} intensity={1.8} color="#93C5FD" />
        <pointLight position={[-4, -3, 2]} intensity={1.4} color="#A78BFA" />
        <Suspense fallback={null}>
          <AnimatedOrbMesh isActive={hovered} mode={mode} />
        </Suspense>
      </Canvas>
    </div>
  );
}
