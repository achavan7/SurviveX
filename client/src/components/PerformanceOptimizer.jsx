// Performance optimizer for Coastal District — M8 Performance and Visual Optimization.
// Applies DPR capping, shadow map quality settings, and provides LOD utilities
// for vegetation, props, and building interiors.

import * as THREE from "three";
import { useEffect, useRef } from "react";
import { configurePerformance, mergeAdjacentGeometries } from "../scenes/CoastalDistrict/LODManager";

// Three.js WebGLRenderer capping and shadow configuration.
// Called once after the Three.js canvas is mounted.
export function usePerformanceOptimization() {
  const rendererRef = useRef();

  // Apply DPR cap and shadow map settings when renderer is available
  useEffect(() => {
    if (!rendererRef.current) return;

    const renderer = rendererRef.current;

    // Cap device pixel ratio to avoid Retina screen overload
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

    // Shadow map quality
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.minFilter = THREE.LinearFilter;
    renderer.shadowMap.mapSize.set(1024, 1024);

    // Store reference for potential later use
    rendererRef.current = renderer;
  }, []);

  // Expose utilities for use in other components
  return {
    configurePerformance: (renderer, options) =>
      configurePerformance(renderer, options),
    mergeAdjacentGeometries,
  };
}

// Helper to get the Three.js renderer from @react-three/fiber Canvas
export function useThreeRenderer() {
  const ref = useRef();

  useEffect(() => {
    // @react-three/fiber attaches the renderer to the group's userData
    // We'll attach it via a callback ref pattern
  }, []);

  return ref;
}