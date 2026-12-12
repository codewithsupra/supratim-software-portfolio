"use client";

/* eslint-disable react-hooks/immutability --
   three.js objects here are built once and then mutated on every animation frame inside
   useFrame. None of it is React state, so the compiler rules about render purity do not
   apply. */

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { about, hero } from "@/lib/content";
import { Hotspot } from "./hotspot";
import { glowMap, mats } from "./materials";
import { k } from "./palette";
import { makeScreenMaterial } from "./screen-material";
import { carpetTexture, drawnTexture, floorAlpha, font, MONO, neon } from "./textures";
import {
  BACK_Z,
  CAB,
  CHANGER,
  COUNTER,
  COUNTER_ROT,
  JUKEBOX,
  JUKEBOX_ROT,
  LEFT_X,
  ROOM,
  SCOREBOARD,
  SCREEN,
  SIGNS_X,
  cabinets,
  type CabinetSlot,
  type V3,
} from "./layout";
import { fx, useKiosk, type Station } from "./store";

type M = THREE.Material;

function Box({ s, p, r, m }: { s: V3; p: V3; r?: V3; m: M }) {
  return (
    <mesh position={p} rotation={r} material={m}>
      <boxGeometry args={s} />
    </mesh>
  );
}

function Cyl({ a, p, r, m, seg = 20 }: { a: [number, number, number]; p: V3; r?: V3; m: M; seg?: number }) {
  return (
    <mesh position={p} rotation={r} material={m}>
      <cylinderGeometry args={[a[0], a[1], a[2], seg]} />
    </mesh>
  );
}

/** Deterministic noise so the dust is the same on every load. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Neon colour for each cabinet's marquee and side stripes, cycled. */
const MARQUEE = [
  { hex: k.neonPink, mat: "neonPink" },
  { hex: k.neonYellow, mat: "neonYellow" },
  { hex: k.neonGreen, mat: "neonGreen" },
  { hex: k.neonOrange, mat: "neonOrange" },
  { hex: k.neonViolet, mat: "neonViolet" },
] as const;

/* ------------------------------------------------------------------ floor */

export function Floor() {
  const reflector = useMemo(() => {
    const res = fx.coarse ? 512 : 1024;
    const r = new Reflector(new THREE.PlaneGeometry(60, 60), {
      textureWidth: res,
      textureHeight: res,
      color: new THREE.Color(k.reflect),
      clipBias: 0.003,
    });
    r.rotation.x = -Math.PI / 2;
    return r;
  }, []);
  const top = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: k.floor,
        transparent: true,
        alphaMap: floorAlpha(),
        roughness: 0.9,
        metalness: 0,
      }),
    [],
  );
  useEffect(
    () => () => {
      reflector.geometry.dispose();
      (reflector.material as M).dispose();
      reflector.getRenderTarget().dispose();
    },
    [reflector],
  );
  return (
    <>
      <primitive object={reflector} />
      <mesh rotation-x={-Math.PI / 2} position-y={0.004} material={top}>
        <planeGeometry args={[60, 60]} />
      </mesh>
    </>
  );
}

/* ------------------------------------------------------------------ the room */

export function ArcadeRoom() {
  const m = mats();
  const w = ROOM.x1 - ROOM.x0;
  const d = ROOM.z1 - ROOM.z0;
  const cx = (ROOM.x0 + ROOM.x1) / 2;
  const cz = (ROOM.z0 + ROOM.z1) / 2;
  const carpet = useMemo(() => {
    const map = carpetTexture({ base: k.carpet, marks: [k.neonPink, k.neonViolet, k.neonYellow, k.prizeB] });
    map.repeat.set(w / 1.3, d / 1.3);
    return new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0, transparent: true, opacity: 0.97 });
  }, [w, d]);
  const sign = useMemo(
    () =>
      glowMap(
        drawnTexture(1400, 300, (ctx, cw, ch) => {
          neon(ctx, "SUPRATIM'S ARCADE", cw / 2, ch * 0.4, font(600, 130), k.neonPink, 26);
          neon(ctx, "BUILDS  ·  SYSTEMS  ·  AI", cw / 2, ch * 0.82, font(500, 54), k.neonViolet, 16);
        }),
        1.5,
      ),
    [],
  );
  return (
    <group>
      {/* carpet */}
      <mesh rotation-x={-Math.PI / 2} position={[cx, 0.008, cz]} material={carpet}>
        <planeGeometry args={[w, d]} />
      </mesh>
      {/* walls */}
      <Box s={[w + 0.12, ROOM.h, 0.12]} p={[cx - 0.06, ROOM.h / 2, BACK_Z - 0.06]} m={m.wall} />
      <Box s={[0.12, ROOM.h, d]} p={[LEFT_X - 0.06, ROOM.h / 2, cz]} m={m.wallDark} />
      {/* skirting */}
      <Box s={[w, 0.12, 0.03]} p={[cx, 0.06, BACK_Z + 0.015]} m={m.trim} />
      <Box s={[0.03, 0.12, d]} p={[LEFT_X + 0.015, 0.06, cz]} m={m.trim} />
      {/* neon strips: along the top of both walls, and a band just above the cabinets */}
      <Box s={[w, 0.035, 0.035]} p={[cx, ROOM.h - 0.06, BACK_Z + 0.03]} m={m.neonPink} />
      <Box s={[0.035, 0.035, d]} p={[LEFT_X + 0.03, ROOM.h - 0.06, cz]} m={m.neonViolet} />
      <Box s={[3.95, 0.025, 0.025]} p={[-0.55, 2.12, BACK_Z + 0.03]} m={m.neonYellow} />
      <Box s={[0.025, 0.025, d - 0.2]} p={[LEFT_X + 0.03, 2.12, cz]} m={m.neonOrange} />
      {/* a vertical tube on the open corner */}
      <Box s={[0.035, ROOM.h - 0.1, 0.035]} p={[ROOM.x1 - 0.03, ROOM.h / 2, BACK_Z + 0.03]} m={m.neonPink} />
      {/* main sign over the back row */}
      <Box s={[3.5, 0.78, 0.05]} p={[-0.55, 2.66, BACK_Z + 0.03]} m={m.wallDark} />
      <mesh position={[-0.55, 2.66, BACK_Z + 0.06]} material={sign}>
        <planeGeometry args={[3.4, 0.73]} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ cabinets = work */

function terminalTexture(): THREE.CanvasTexture {
  return drawnTexture(640, 440, (ctx, w, h) => {
    ctx.fillStyle = "#03020a";
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = `600 34px ${MONO}`;
    ctx.fillStyle = k.accent;
    ctx.fillText("termpilot", 40, 40);
    ctx.font = `400 24px ${MONO}`;
    const lines: [string, string][] = [
      ["mode", "Build · Plan"],
      ["tools", "read · glob · grep"],
      ["", "edit · bash"],
      ["models", "Claude · OpenAI · Gemini"],
    ];
    lines.forEach(([a, b], i) => {
      ctx.fillStyle = k.inkMuted;
      ctx.fillText(a, 40, 120 + i * 50);
      ctx.fillStyle = k.ink;
      ctx.fillText(b, 170, 120 + i * 50);
    });
    ctx.fillStyle = k.accent;
    ctx.fillText("›", 40, 340);
    ctx.fillRect(70, 342, 16, 28);
  });
}

function useScreenTexture(slot: CabinetSlot): { tex: THREE.Texture | null; fit: THREE.Vector2 } {
  const shot = slot.project.screenshot;
  // A project with no web page (Termpilot) gets a drawn terminal instead of a screenshot.
  const drawn = useMemo(() => (shot ? null : terminalTexture()), [shot]);
  const [loaded, setLoaded] = useState<THREE.Texture | null>(null);
  const fit = useMemo(() => new THREE.Vector2(1, 1), []);
  useEffect(() => () => drawn?.dispose(), [drawn]);
  useEffect(() => {
    if (!shot) return;
    let alive = true;
    let tex: THREE.Texture | null = null;
    new THREE.TextureLoader().load(shot, (t) => {
      if (!alive) return t.dispose();
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      const img = t.image as { width: number; height: number };
      const screenAspect = SCREEN.w / SCREEN.h;
      const imgAspect = img.width / img.height;
      // Crop the sides of a wide screenshot rather than squashing it onto the screen.
      if (imgAspect > screenAspect) fit.set(screenAspect / imgAspect, 1);
      tex = t;
      setLoaded(t);
    });
    return () => {
      alive = false;
      tex?.dispose();
    };
  }, [shot, fit]);
  return { tex: drawn ?? loaded, fit };
}

function Cabinet({ slot }: { slot: CabinetSlot }) {
  const m = mats();
  const { tex, fit } = useScreenTexture(slot);
  const hovered = useKiosk((s) => s.hover === `cab-${slot.project.id}`);
  const tint = MARQUEE[slot.index % MARQUEE.length]!;
  const screen = useMemo(() => {
    if (!tex) return null;
    const mat = makeScreenMaterial(tex, fit);
    mat.uniforms.uSeed!.value = slot.index * 1.37;
    return mat;
  }, [tex, fit, slot.index]);
  useEffect(() => () => screen?.dispose(), [screen]);
  const marquee = useMemo(
    () =>
      glowMap(
        drawnTexture(640, 200, (ctx, w, h) => {
          ctx.fillStyle = "rgba(8,6,18,0.94)";
          ctx.fillRect(0, 0, w, h);
          const title = slot.project.title.toUpperCase();
          const size = title.length > 10 ? 64 : 78;
          neon(ctx, title, w / 2, h * 0.48, font(700, size), tint.hex, 14);
          ctx.font = `500 26px ${MONO}`;
          ctx.fillStyle = k.inkMuted;
          ctx.textAlign = "center";
          ctx.fillText(`PLAYER ${slot.project.index}`, w / 2, h * 0.86);
        }),
        0.8,
      ),
    [slot.project.index, slot.project.title, tint.hex],
  );

  useFrame((state, dt) => {
    if (!screen) return;
    screen.uniforms.uTime!.value = state.clock.elapsedTime;
    screen.uniforms.uPower!.value = fx.power;
    const h = screen.uniforms.uHover!;
    h.value += ((hovered ? 1 : 0) - h.value) * Math.min(1, dt * 8);
  });

  const body = m.cab[slot.index % m.cab.length]!;
  const stripe = m.stripes[tint.mat];
  const { w, d } = CAB;
  const front = d / 2;
  return (
    <group position={[slot.x, 0, slot.z]} rotation={[0, slot.rot, 0]}>
      <Hotspot
        id={`cab-${slot.project.id}`}
        label={slot.project.title}
        station={`project:${slot.project.id}`}
        halo={{ size: [w + 0.06, 1.98, 0.02], pos: [0, 1.0, front + 0.09] }}
      >
        {/* lower body and the screen housing set back above it */}
        <Box s={[w, 0.95, d]} p={[0, 0.475, 0]} m={body} />
        <Box s={[w, 0.78, d * 0.78]} p={[0, 0.95 + 0.39, -d * 0.11]} m={body} />
        {/* bezel and screen, tilted back a little */}
        <group position={[0, CAB.screenY, CAB.screenZ - 0.02]} rotation={[-0.1, 0, 0]}>
          <Box s={[SCREEN.w + 0.06, SCREEN.h + 0.06, 0.02]} p={[0, 0, 0]} m={m.bezel} />
          <mesh position={[0, 0, 0.012]} material={screen ?? m.screenOff}>
            <planeGeometry args={[SCREEN.w, SCREEN.h]} />
          </mesh>
        </group>
        {/* control panel: joystick and two buttons */}
        <group position={[0, 1.0, front + 0.04]} rotation={[-0.38, 0, 0]}>
          <Box s={[w, 0.07, 0.3]} p={[0, 0, 0]} m={m.bezel} />
          <Cyl a={[0.012, 0.012, 0.09]} p={[-0.16, 0.08, 0.02]} m={m.chrome} />
          <mesh position={[-0.16, 0.135, 0.02]} material={m.button}>
            <sphereGeometry args={[0.03, 16, 16]} />
          </mesh>
          <Cyl a={[0.026, 0.026, 0.02]} p={[0.06, 0.045, 0.03]} m={m.button} />
          <Cyl a={[0.026, 0.026, 0.02]} p={[0.15, 0.045, -0.01]} m={stripe} />
        </group>
        {/* marquee and cap */}
        <Box s={[w, 0.24, 0.3]} p={[0, 1.85, 0.06]} m={body} />
        <mesh position={[0, 1.85, 0.211]} material={marquee}>
          <planeGeometry args={[w - 0.04, 0.2]} />
        </mesh>
        <Box s={[w + 0.02, 0.03, 0.32]} p={[0, 1.985, 0.06]} m={m.black} />
        {/* neon edge stripes up both front corners */}
        <Box s={[0.014, 1.8, 0.014]} p={[-w / 2 - 0.004, 1.0, front - 0.01]} m={stripe} />
        <Box s={[0.014, 1.8, 0.014]} p={[w / 2 + 0.004, 1.0, front - 0.01]} m={stripe} />
        {/* coin door */}
        <Box s={[0.26, 0.3, 0.01]} p={[0, 0.5, front + 0.005]} m={m.trim} />
        <Box s={[0.03, 0.065, 0.008]} p={[-0.06, 0.56, front + 0.012]} m={m.coin} />
        <Box s={[0.03, 0.065, 0.008]} p={[0.06, 0.56, front + 0.012]} m={m.coin} />
        <Box s={[w, 0.08, 0.01]} p={[0, 0.04, front + 0.005]} m={m.black} />
      </Hotspot>
    </group>
  );
}

export function Cabinets() {
  return (
    <>
      {cabinets.map((slot) => (
        <Cabinet key={slot.project.id} slot={slot} />
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ jukebox = about */

export function Jukebox() {
  const m = mats();
  const [x, , z] = JUKEBOX;
  const selection = useMemo(
    () =>
      glowMap(
        drawnTexture(600, 420, (ctx, w) => {
          ctx.fillStyle = "rgba(20,8,14,0.9)";
          ctx.fillRect(0, 0, w, 420);
          neon(ctx, "ABOUT ME", w / 2, 70, font(700, 66), k.neonOrange, 12);
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = font(600, 40);
          ctx.fillStyle = k.ink;
          ctx.fillText(`${hero.name.first} ${hero.name.second}`.toUpperCase(), w / 2, 160);
          ctx.font = `500 25px ${MONO}`;
          ctx.fillStyle = k.inkMuted;
          hero.eyebrow.split(" · ").forEach((line, i) => ctx.fillText(line.toUpperCase(), w / 2, 230 + i * 48));
        }),
        1.05,
      ),
    [],
  );
  return (
    <group position={[x, 0, z]} rotation={[0, JUKEBOX_ROT, 0]}>
      <Hotspot id="jukebox" label="About me" station="about" halo={{ size: [0.98, 1.68, 0.62], pos: [0, 0.84, 0] }}>
        <pointLight color={k.warmLight} intensity={2.4} distance={3} decay={2} position={[0, 1.1, 0.7]} />
        <Box s={[0.88, 0.04, 0.54]} p={[0, 0.02, 0]} m={m.chrome} />
        <Box s={[0.86, 1.15, 0.52]} p={[0, 0.615, 0]} m={m.jukebox} />
        {/* arched top */}
        <mesh position={[0, 1.19, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.jukebox}>
          <cylinderGeometry args={[0.43, 0.43, 0.52, 32, 1, false, -Math.PI / 2, Math.PI]} />
        </mesh>
        {/* glowing tubes: the arch and both sides */}
        <mesh position={[0, 1.19, 0.265]} material={m.tube}>
          <torusGeometry args={[0.39, 0.024, 10, 40, Math.PI]} />
        </mesh>
        <Cyl a={[0.024, 0.024, 1.0]} p={[-0.39, 0.69, 0.265]} m={m.tube} />
        <Cyl a={[0.024, 0.024, 1.0]} p={[0.39, 0.69, 0.265]} m={m.tube} />
        {/* the selection window */}
        <mesh position={[0, 0.98, 0.262]} material={selection}>
          <planeGeometry args={[0.6, 0.42]} />
        </mesh>
        {/* speaker */}
        <mesh position={[0, 0.42, 0.262]} material={m.black}>
          <circleGeometry args={[0.17, 32]} />
        </mesh>
        <mesh position={[0, 0.42, 0.264]} material={m.chrome}>
          <ringGeometry args={[0.165, 0.185, 32]} />
        </mesh>
      </Hotspot>
    </group>
  );
}

/* ------------------------------------------------------------------ high scores = open source */

export function ScoreBoard() {
  const m = mats();
  const [x, y, z] = SCOREBOARD;
  const face = useMemo(
    () =>
      glowMap(
        drawnTexture(1040, 720, (ctx, w) => {
          ctx.fillStyle = "rgba(8,6,18,0.95)";
          ctx.fillRect(0, 0, w, 720);
          neon(ctx, "HIGH SCORES", w / 2, 95, font(700, 104), k.neonYellow, 14);
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = `500 32px ${MONO}`;
          ctx.fillStyle = k.inkMuted;
          ctx.fillText("OPEN SOURCE  ·  TIPTAP", w / 2, 200);
          ctx.font = `600 46px ${MONO}`;
          const rows: [string, string, string][] = [
            ["1ST", "PR #7977", "MERGED"],
            ["2ND", "PR #7998", "MERGED"],
          ];
          rows.forEach(([a, b, c], i) => {
            const ry = 320 + i * 100;
            ctx.textAlign = "left";
            ctx.fillStyle = k.neonPink;
            ctx.fillText(a, 120, ry);
            ctx.fillStyle = k.ink;
            ctx.fillText(b, 320, ry);
            ctx.textAlign = "right";
            ctx.fillStyle = k.neonGreen;
            ctx.fillText(c, w - 120, ry);
          });
          ctx.textAlign = "center";
          ctx.font = `500 34px ${MONO}`;
          ctx.fillStyle = k.inkMuted;
          ctx.fillText(`${about.stats[2]?.value ?? ""} STARS ON THE REPO`, w / 2, 610);
        }),
        1.0,
      ),
    [],
  );
  return (
    <Hotspot id="scoreboard" label="Open source: Tiptap" station="open-source" halo={{ size: [1.42, 1.0, 0.1], pos: [x, y, z + 0.04] }}>
      <group position={[x, y, z]}>
        <Box s={[1.36, 0.94, 0.06]} p={[0, 0, 0]} m={m.wallDark} />
        <mesh position={[0, 0, 0.032]} material={face}>
          <planeGeometry args={[1.3, 0.9]} />
        </mesh>
        <Box s={[1.4, 0.022, 0.022]} p={[0, 0.48, 0.03]} m={m.neonYellow} />
        <Box s={[1.4, 0.022, 0.022]} p={[0, -0.48, 0.03]} m={m.neonYellow} />
        <Box s={[0.022, 0.98, 0.022]} p={[-0.7, 0, 0.03]} m={m.neonYellow} />
        <Box s={[0.022, 0.98, 0.022]} p={[0.7, 0, 0.03]} m={m.neonYellow} />
      </group>
    </Hotspot>
  );
}

/* ------------------------------------------------------------------ prize counter = contact */

export function PrizeCounter() {
  const m = mats();
  const [x, , z] = COUNTER;
  const sign = useMemo(
    () =>
      glowMap(
        drawnTexture(720, 240, (ctx, w, h) => {
          neon(ctx, "PRIZES", w / 2, h * 0.42, font(700, 110), k.neonGreen, 16);
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = `500 36px ${MONO}`;
          ctx.fillStyle = k.ink;
          ctx.fillText("CONTACT", w / 2, h * 0.84);
        }),
        1.3,
      ),
    [],
  );
  const prizes = useMemo(() => {
    const r = rng(5);
    return Array.from({ length: 9 }, (_, i) => ({
      p: [-0.46 + i * 0.115, 0.92 + r() * 0.04, -0.08 + r() * 0.16] as V3,
      s: 0.035 + r() * 0.025,
      round: i % 2 === 0,
      mat: i % 3,
    }));
  }, []);
  return (
    <group position={[x, 0, z]} rotation={[0, COUNTER_ROT, 0]}>
      <Hotspot id="counter" label="Contact" station="contact" halo={{ size: [1.3, 1.62, 0.64], pos: [0, 0.81, 0] }}>
        <pointLight color={k.warmLight} intensity={2} distance={2.8} decay={2} position={[0.2, 1.9, 0.8]} />
        <Box s={[1.2, 0.85, 0.55]} p={[0, 0.425, 0]} m={m.counter} />
        <Box s={[1.18, 0.022, 0.022]} p={[0, 0.83, 0.285]} m={m.neonPink} />
        <Box s={[1.18, 0.022, 0.022]} p={[0, 0.1, 0.285]} m={m.neonViolet} />
        {/* glass case of prizes */}
        <Box s={[1.16, 0.36, 0.5]} p={[0, 1.03, 0]} m={m.glass} />
        {([-0.57, 0.57] as const).map((px) =>
          ([-0.24, 0.24] as const).map((pz) => <Box key={`${px}${pz}`} s={[0.018, 0.36, 0.018]} p={[px, 1.03, pz]} m={m.chrome} />),
        )}
        <Box s={[1.18, 0.02, 0.52]} p={[0, 1.22, 0]} m={m.chrome} />
        {prizes.map((pr, i) =>
          pr.round ? (
            <mesh key={i} position={pr.p} material={m.prizes[pr.mat]!}>
              <sphereGeometry args={[pr.s, 16, 16]} />
            </mesh>
          ) : (
            <Box key={i} s={[pr.s * 1.6, pr.s * 1.6, pr.s * 1.6]} p={pr.p} r={[0, i * 0.5, 0]} m={m.prizes[pr.mat]!} />
          ),
        )}
        {/* ticket dispenser */}
        <Box s={[0.22, 0.3, 0.2]} p={[0.4, 1.38, -0.05]} m={m.changer} />
        <Box s={[0.12, 0.05, 0.01]} p={[0.4, 1.45, 0.055]} m={m.ticket} />
        <Box s={[0.06, 0.004, 0.22]} p={[0.4, 1.3, 0.12]} r={[0.5, 0, 0]} m={m.ticket} />
        {/* sign on the counter front */}
        <mesh position={[0, 0.47, 0.277]} material={sign}>
          <planeGeometry args={[0.8, 0.27]} />
        </mesh>
      </Hotspot>
    </group>
  );
}

/* ------------------------------------------------------------------ change machine (decor) */

export function ChangeMachine() {
  const m = mats();
  const [x, , z] = CHANGER;
  const label = useMemo(
    () =>
      glowMap(
        drawnTexture(400, 120, (ctx, w, h) => {
          neon(ctx, "CHANGE", w / 2, h / 2, font(700, 70), k.neonYellow, 10);
        }),
        1.1,
      ),
    [],
  );
  return (
    <group position={[x, 0, z]} rotation={[0, Math.PI / 2, 0]}>
      <Box s={[0.5, 1.4, 0.4]} p={[0, 0.7, 0]} m={m.changer} />
      <mesh position={[0, 1.25, 0.202]} material={label}>
        <planeGeometry args={[0.42, 0.13]} />
      </mesh>
      <Box s={[0.16, 0.2, 0.01]} p={[0, 0.9, 0.205]} m={m.bezel} />
      <Box s={[0.08, 0.02, 0.008]} p={[0, 0.92, 0.212]} m={m.coin} />
      <Box s={[0.3, 0.1, 0.12]} p={[0, 0.45, 0.24]} m={m.black} />
    </group>
  );
}

/* ------------------------------------------------------------------ neon signs = navigation */

const ARROWS: { label: string; tip: string; station: Station; y: number; z: number; dir: 1 | -1; color: string }[] = [
  { label: "PLAY", tip: "Work", station: "work", y: 2.78, z: 0.3, dir: 1, color: k.neonPink },
  { label: "HIGH SCORES", tip: "Open source", station: "open-source", y: 2.78, z: 1.55, dir: -1, color: k.neonYellow },
  { label: "JUKEBOX", tip: "About me", station: "about", y: 2.42, z: 0.3, dir: 1, color: k.neonOrange },
  { label: "PRIZES", tip: "Contact", station: "contact", y: 2.42, z: 1.55, dir: -1, color: k.neonGreen },
];

function arrowGeometry(): THREE.ExtrudeGeometry {
  const w = 1.0;
  const h = 0.26;
  const s = new THREE.Shape();
  s.moveTo(-w / 2, -h / 2);
  s.lineTo(w / 2 - 0.12, -h / 2);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2 - 0.12, h / 2);
  s.lineTo(-w / 2, h / 2);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false });
  g.translate(0, 0, -0.02);
  return g;
}

function Arrow({ a }: { a: (typeof ARROWS)[number] }) {
  const m = mats();
  const geo = useMemo(() => arrowGeometry(), []);
  const face = useMemo(
    () =>
      glowMap(
        drawnTexture(560, 128, (ctx, w, h) => {
          neon(ctx, a.label, w / 2, h / 2 + 2, font(700, a.label.length > 8 ? 54 : 64), a.color, 10);
        }),
        1.3,
      ),
    [a.label, a.color],
  );
  // On the left wall, facing into the room (+x).
  return (
    <group position={[SIGNS_X + 0.03, a.y, a.z]} rotation={[0, Math.PI / 2, 0]}>
      <Hotspot id={`sign-${a.station}`} label={a.tip} station={a.station} halo={{ size: [1.06, 0.32, 0.08], pos: [0, 0, 0] }}>
        <group scale={[a.dir, 1, 1]}>
          <mesh geometry={geo} material={m.wallDark} />
        </group>
        <mesh position={[-0.03 * a.dir, 0, 0.022]} material={face}>
          <planeGeometry args={[0.86, 0.2]} />
        </mesh>
      </Hotspot>
    </group>
  );
}

export function NeonSigns() {
  return (
    <>
      {ARROWS.map((a) => (
        <Arrow key={a.label} a={a} />
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ stools by the counter */

function Stool({ p }: { p: V3 }) {
  const m = mats();
  return (
    <group position={p}>
      <Cyl a={[0.18, 0.17, 0.06]} p={[0, 0.66, 0]} m={m.prizes[0]!} />
      <Cyl a={[0.025, 0.025, 0.6]} p={[0, 0.34, 0]} m={m.chrome} />
      <Cyl a={[0.15, 0.17, 0.03]} p={[0, 0.03, 0]} m={m.chrome} />
      <mesh position={[0, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.chrome}>
        <torusGeometry args={[0.11, 0.008, 8, 24]} />
      </mesh>
    </group>
  );
}

export function Stools() {
  return (
    <>
      <Stool p={[1.55, 0, 2.15]} />
      <Stool p={[0.25, 0, 0.1]} />
    </>
  );
}

/* ------------------------------------------------------------------ drifting dust in the light */

export function Dust({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const r = rng(11);
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      p[i * 3] = ROOM.x0 + 0.2 + r() * (ROOM.x1 - ROOM.x0 - 0.4);
      p[i * 3 + 1] = 0.2 + r() * 3;
      p[i * 3 + 2] = ROOM.z0 + 0.2 + r() * (ROOM.z1 - ROOM.z0 - 0.4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return g;
  }, [count]);
  const mat = useMemo(
    () =>
      new THREE.PointsMaterial({
        size: 0.018,
        color: k.dust,
        transparent: true,
        opacity: 0.4,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  );
  useFrame((_, dt) => {
    if (fx.reduced) return;
    const a = geo.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      let y = a.getY(i) + dt * 0.05;
      if (y > 3.2) y = 0.2;
      a.setY(i, y);
    }
    a.needsUpdate = true;
  });
  return <points ref={ref} geometry={geo} material={mat} />;
}
