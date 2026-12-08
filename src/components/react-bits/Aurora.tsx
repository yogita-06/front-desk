"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

interface AuroraProps {
  className?: string;
  colorStops?: [string, string, string];
  intensity?: number;
}

/**
 * React Bits-inspired Aurora ambient background.
 * Uses GPU-composited radial gradients and respects prefers-reduced-motion.
 */
export function Aurora({
  className,
  colorStops = ["#3B82F6", "#8B5CF6", "#06B6D4"],
  intensity = 0.28,
}: AuroraProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden select-none",
        className
      )}
    >
      <motion.div
        animate={
          shouldReduceMotion
            ? undefined
            : {
                x: ["-6%", "6%", "-4%"],
                y: ["-4%", "5%", "-4%"],
                scale: [1, 1.08, 1],
              }
        }
        transition={{
          duration: 18,
          repeat: Infinity,
          repeatType: "mirror",
          ease: "easeInOut",
        }}
        style={{
          opacity: intensity,
          background: `radial-gradient(60% 55% at 25% 20%, ${colorStops[0]} 0%, transparent 70%),
                       radial-gradient(55% 50% at 75% 25%, ${colorStops[1]} 0%, transparent 70%),
                       radial-gradient(50% 45% at 50% 80%, ${colorStops[2]} 0%, transparent 70%)`,
        }}
        className="absolute -inset-[15%] blur-[90px] will-change-transform"
      />
    </div>
  );
}
