"use client";

import { useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ArcadeRoom, Cabinets, ChangeMachine, Dust, Floor, Jukebox, NeonSigns, PrizeCounter, ScoreBoard, Stools } from "./models";
import { CameraRig } from "./rig";
import { PowerUp } from "./power";
import { Effects } from "./effects";
import { k } from "./palette";
import { fx, setState } from "./store";

/** Clears the hover state if the pointer leaves the canvas mid-hover. */
function PointerReset() {
  const { gl } = useThree();
  useEffect(() => {
    const el = gl.domElement;
    const off = () => {
      setState({ hover: null, tip: null });
      document.body.style.cursor = "";
    };
    el.addEventListener("pointerleave", off);
    return () => el.removeEventListener("pointerleave", off);
  }, [gl]);
  return null;
}

export default function Scene() {
  const q = fx.coarse ? { dpr: 1.35, bloom: 0.4, dust: 120 } : { dpr: 1.75, bloom: 0.5, dust: 260 };
  return (
    <Canvas
      dpr={[1, q.dpr]}
      gl={{ antialias: true, powerPreference: "high-performance", alpha: false, stencil: false }}
      camera={{ fov: 38, near: 0.05, far: 80, position: [7, 4, 10] }}
      onCreated={({ gl }) => {
        gl.setClearColor(k.bg);
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.0;
      }}
    >
      <fog attach="fog" args={[k.bg, 10, 26]} />
      <ambientLight color={k.violet} intensity={0.4} />
      <hemisphereLight args={[k.indigo, k.bg, 0.6]} />
      {/* the main sign, both rows of screens, and a cyan wash by the wall signs */}
      <pointLight color={k.signLight} intensity={5} distance={6} decay={2} position={[-0.55, 2.7, -0.6]} />
      <pointLight color={k.screenLight} intensity={2.6} distance={3.6} decay={2} position={[-0.6, 1.5, 0.1]} />
      <pointLight color={k.screenLight} intensity={2.2} distance={3.4} decay={2} position={[-1.8, 1.5, 1.0]} />
      <pointLight color={k.accent} intensity={1.2} distance={2.6} decay={2} position={[-2.4, 2.6, 0.95]} />
      <Floor />
      <ArcadeRoom />
      <Cabinets />
      <Jukebox />
      <ScoreBoard />
      <PrizeCounter />
      <ChangeMachine />
      <NeonSigns />
      <Stools />
      <Dust count={q.dust} />
      <CameraRig />
      <PowerUp />
      <PointerReset />
      <Effects bloomScale={q.bloom} />
    </Canvas>
  );
}
