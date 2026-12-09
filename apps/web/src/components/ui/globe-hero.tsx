"use client";

import React from "react";
import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";

const GlobeCanvas = dynamic(() => import("./globe-canvas"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center">
      <div className="size-48 rounded-full border border-blue-500/20 animate-pulse" />
    </div>
  ),
});

export interface DotGlobeHeroProps extends React.HTMLAttributes<HTMLDivElement> {
  rotationSpeed?: number;
  globeRadius?: number;
  globeColor?: string;
  className?: string;
  children?: React.ReactNode;
}

const DotGlobeHero = React.forwardRef<HTMLDivElement, DotGlobeHeroProps>(
  (
    {
      rotationSpeed = 0.0035,
      globeRadius = 1.35,
      globeColor = "#38bdf8",
      className,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        className={cn(
          "relative w-full min-h-[calc(100vh-4rem)] overflow-hidden",
          className
        )}
        {...props}
      >
        {/* Content Layer */}
        <div className="relative z-10 flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] w-full py-12">
          {children}
        </div>

        {/* 3D Canvas Background Layer */}
        <div className="absolute inset-0 z-0 pointer-events-none opacity-85">
          <GlobeCanvas
            rotationSpeed={rotationSpeed}
            globeRadius={globeRadius}
            globeColor={globeColor}
          />
        </div>
      </div>
    );
  }
);

DotGlobeHero.displayName = "DotGlobeHero";

export { DotGlobeHero };
