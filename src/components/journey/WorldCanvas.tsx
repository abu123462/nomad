"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated imperatively inside the render loop, which is the intended R3F pattern */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import {
  oceanFragment,
  oceanVertex,
  raysFragment,
  seabedFragment,
  simpleWorldVertex,
  skyFragment,
  skyVertex,
  terrainFragment,
  terrainVertex,
  uvVertex,
} from "./shaders";

type Props = {
  /** 0..1 progress through the 3D part of the journey, written by the scroll timeline */
  progress: RefObject<number>;
  active: boolean;
  onReady?: () => void;
};

const SUN = new THREE.Vector3(0.25, 0.16, -1).normalize();
const UNDERWATER = new THREE.Color("#0b4e60");

// Camera flight: mountains → valley → cloud bank → ocean → under the surface
const PATH = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 16, 78),
  new THREE.Vector3(-2, 17, 20),
  new THREE.Vector3(4, 22, -45),
  new THREE.Vector3(0, 40, -120),
  new THREE.Vector3(0, 46, -185),
  new THREE.Vector3(0, 26, -260),
  new THREE.Vector3(0, 5, -330),
  new THREE.Vector3(0, -9, -372),
  new THREE.Vector3(0, -16, -420),
]);
const LOOK = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 20, -10),
  new THREE.Vector3(0, 16, -60),
  new THREE.Vector3(0, 24, -130),
  new THREE.Vector3(0, 44, -220),
  new THREE.Vector3(0, 30, -300),
  new THREE.Vector3(0, 4, -380),
  new THREE.Vector3(0, -2, -420),
  new THREE.Vector3(0, -14, -440),
  new THREE.Vector3(0, 30, -470),
]);

type Env = { at: number; fog: THREE.Color; density: number };
const ENV: Env[] = [
  { at: 0, fog: new THREE.Color("#9c7a82"), density: 0.0026 },
  { at: 0.25, fog: new THREE.Color("#b38a86"), density: 0.0042 },
  { at: 0.4, fog: new THREE.Color("#efe6de"), density: 0.03 },
  { at: 0.5, fog: new THREE.Color("#f1e3d6"), density: 0.028 },
  { at: 0.6, fog: new THREE.Color("#d49a7c"), density: 0.0032 },
  { at: 0.76, fog: new THREE.Color("#c88f78"), density: 0.004 },
  { at: 0.8, fog: new THREE.Color("#0c5566"), density: 0.03 },
  { at: 1, fog: new THREE.Color("#0b4e60"), density: 0.026 },
];

function sampleEnv(p: number, out: THREE.Color) {
  let i = 0;
  while (i < ENV.length - 2 && p > ENV[i + 1].at) i++;
  const a = ENV[i];
  const b = ENV[i + 1];
  const t = THREE.MathUtils.smoothstep(p, a.at, b.at);
  out.copy(a.fog).lerp(b.fog, t);
  return THREE.MathUtils.lerp(a.density, b.density, t);
}

function makeCloudTexture() {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 46; i++) {
    const x = size / 2 + (rnd() - 0.5) * size * 0.55;
    const y = size / 2 + (rnd() - 0.5) * size * 0.3;
    const r = size * (0.12 + rnd() * 0.2);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(255,255,255,0.22)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function World({ progress, onReady }: Omit<Props, "active">) {
  const { camera, scene, gl } = useThree();
  const fogColor = useMemo(() => new THREE.Color(), []);
  const pointer = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  const intro = useRef(0);
  const perf = useRef({ acc: 0, frames: 0 });
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpLook = useMemo(() => new THREE.Vector3(), []);

  const shared = useMemo(
    () => ({
      uTime: { value: 0 },
      uSunDir: { value: SUN },
      uFogColor: { value: new THREE.Color() },
      uFogDensity: { value: 0.004 },
      uCamPos: { value: new THREE.Vector3() },
      uUnder: { value: 0 },
      uCalm: { value: 0 },
    }),
    [],
  );

  const terrainMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: terrainVertex,
        fragmentShader: terrainFragment,
        uniforms: shared,
      }),
    [shared],
  );
  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        uniforms: shared,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    [shared],
  );
  const oceanMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: oceanVertex,
        fragmentShader: oceanFragment,
        uniforms: shared,
        side: THREE.DoubleSide,
      }),
    [shared],
  );
  const seabedMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: simpleWorldVertex,
        fragmentShader: seabedFragment,
        uniforms: shared,
      }),
    [shared],
  );
  const raysMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: uvVertex,
        fragmentShader: raysFragment,
        uniforms: { uTime: shared.uTime, uOpacity: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [shared],
  );

  const cloudTex = useMemo(() => makeCloudTexture(), []);

  // Sea of clouds below the peaks + a towering cloud bank between mountains and ocean
  const clouds = useMemo(() => {
    let s = 11;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const list: { pos: [number, number, number]; scale: number; group: "sea" | "bank"; speed: number }[] = [];
    for (let i = 0; i < 70; i++) {
      list.push({
        pos: [(r() - 0.5) * 320, -1 + r() * 5, 30 - r() * 200],
        scale: 34 + r() * 40,
        group: "sea",
        speed: 0.3 + r() * 0.6,
      });
    }
    for (let i = 0; i < 90; i++) {
      list.push({
        pos: [(r() - 0.5) * 160, 18 + r() * 50, -125 - r() * 95],
        scale: 30 + r() * 45,
        group: "bank",
        speed: 0.2 + r() * 0.4,
      });
    }
    return list;
  }, []);

  const cloudMats = useMemo(() => {
    const make = (color: string) =>
      new THREE.SpriteMaterial({ map: cloudTex, color, transparent: true, depthWrite: false, fog: true });
    return { sea: make("#f4d6c8"), bank: make("#fff7f0") };
  }, [cloudTex]);
  const cloudRefs = useRef<(THREE.Sprite | null)[]>([]);

  // Floating motes in the water column
  const motes = useMemo(() => {
    const count = 1400;
    const pos = new Float32Array(count * 3);
    let s = 3;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (r() - 0.5) * 120;
      pos[i * 3 + 1] = -2 - r() * 40;
      pos[i * 3 + 2] = -330 - r() * 160;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  const motesMat = useMemo(
    () =>
      new THREE.PointsMaterial({
        size: 0.22,
        color: "#bff6ef",
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  const motesRef = useRef<THREE.Points>(null);

  useEffect(() => {
    scene.fog = new THREE.FogExp2("#b98f8a", 0.004);
    const onMove = (e: PointerEvent) => {
      pointer.current.x = e.clientX / window.innerWidth - 0.5;
      pointer.current.y = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    // first frame compiled → tell the page we're live
    gl.compile(scene, camera);
    const id = requestAnimationFrame(() => onReady?.());
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(id);
      scene.fog = null;
    };
  }, [scene, gl, camera, onReady]);

  // Free GPU resources on unmount
  useEffect(
    () => () => {
      [terrainMat, skyMat, oceanMat, seabedMat, raysMat, motesMat, cloudMats.sea, cloudMats.bank].forEach((m) => m.dispose());
      cloudTex.dispose();
      motes.dispose();
    },
    [terrainMat, skyMat, oceanMat, seabedMat, raysMat, motesMat, cloudMats, cloudTex, motes],
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 20);
    const t = state.clock.elapsedTime;
    shared.uTime.value = t;
    intro.current = Math.min(1, intro.current + dt / 3.4);
    const ease = 1 - Math.pow(1 - intro.current, 4);

    // Progress is already smoothed once by the ScrollTrigger scrub that also drives the HTML layers,
    // so the camera reads it directly and stays frame-locked to the captions and transitions.
    const p = THREE.MathUtils.clamp(progress.current ?? 0, 0, 1);

    const pr = pointer.current;
    pr.sx += (pr.x - pr.sx) * (1 - Math.exp(-dt * 2.5));
    pr.sy += (pr.y - pr.sy) * (1 - Math.exp(-dt * 2.5));

    PATH.getPoint(p, tmpPos);
    LOOK.getPoint(p, tmpLook);
    // intro: start high and close, settle into the hero framing
    tmpPos.y += (1 - ease) * 18;
    tmpPos.z -= (1 - ease) * 30;
    tmpPos.x += pr.sx * 6 + Math.sin(t * 0.21) * 0.6;
    // Vertical parallax/bob fades out near the water line, so only scrolling takes the camera
    // through the surface — otherwise moving the mouse flipped the view above/below water.
    const nearSurface = THREE.MathUtils.smoothstep(Math.abs(tmpPos.y), 0.5, 6);
    shared.uCalm.value = 1 - THREE.MathUtils.smoothstep(Math.abs(tmpPos.y), 2, 9);
    tmpPos.y += (-pr.sy * 3 + Math.sin(t * 0.33) * 0.35) * nearSurface;
    camera.position.copy(tmpPos);
    camera.lookAt(tmpLook);
    camera.rotateZ(pr.sx * -0.03 + Math.sin(t * 0.17) * 0.004);

    const density = sampleEnv(p, fogColor);
    // Blend across a band around the surface: a hard switch flickered as the camera bobbed through y = 0.
    const k = THREE.MathUtils.smoothstep(-camera.position.y, -1.5, 1.5);
    fogColor.lerp(UNDERWATER, k);
    shared.uFogColor.value.copy(fogColor);
    shared.uFogDensity.value = THREE.MathUtils.lerp(density, 0.03, k);
    shared.uCamPos.value.copy(camera.position);
    shared.uUnder.value = k;
    const fog = scene.fog as THREE.FogExp2 | null;
    if (fog) {
      fog.color.copy(fogColor);
      fog.density = shared.uFogDensity.value;
    }
    gl.setClearColor(fogColor);

    raysMat.uniforms.uOpacity.value = THREE.MathUtils.smoothstep(p, 0.78, 0.86);

    cloudRefs.current.forEach((sp, i) => {
      if (!sp) return;
      const c = clouds[i];
      sp.position.x = c.pos[0] + Math.sin(t * 0.05 * c.speed + i) * 6 + t * c.speed * 0.35;
    });
    cloudMats.sea.opacity = 0.55 * (1 - k);
    cloudMats.bank.opacity = 0.85 * (1 - k);

    // Adaptive resolution: if the GPU can't hold ~45 fps, step the pixel ratio down (never below 1).
    const pf = perf.current;
    pf.acc += delta;
    pf.frames++;
    if (pf.frames === 90) {
      const avg = pf.acc / pf.frames;
      const dpr = state.viewport.dpr;
      if (avg > 1 / 45 && dpr > 1) state.setDpr(Math.max(1, dpr - 0.25));
      pf.acc = 0;
      pf.frames = 0;
    }

    if (motesRef.current) motesRef.current.rotation.y = t * 0.01;
  });

  return (
    <>
      <mesh material={skyMat} frustumCulled={false} renderOrder={-1}>
        <sphereGeometry args={[900, 32, 16]} />
      </mesh>
      <mesh material={terrainMat} rotation-x={-Math.PI / 2} position={[0, 0, -100]} frustumCulled={false}>
        <planeGeometry args={[520, 380, 300, 220]} />
      </mesh>
      <mesh material={oceanMat} rotation-x={-Math.PI / 2} position={[0, 0, -520]} frustumCulled={false}>
        <planeGeometry args={[1400, 760, 200, 120]} />
      </mesh>
      <mesh material={seabedMat} rotation-x={-Math.PI / 2} position={[0, -46, -420]}>
        <planeGeometry args={[600, 400, 1, 1]} />
      </mesh>
      <mesh material={raysMat} position={[0, -20, -445]}>
        <planeGeometry args={[110, 50]} />
      </mesh>
      <points ref={motesRef} geometry={motes} material={motesMat} />
      {clouds.map((c, i) => (
        <sprite
          key={i}
          ref={(el) => {
            cloudRefs.current[i] = el;
          }}
          material={cloudMats[c.group]}
          position={c.pos}
          scale={[c.scale, c.scale * 0.55, 1]}
        />
      ))}
    </>
  );
}

export default function WorldCanvas({ progress, active, onReady }: Props) {
  return (
    <Canvas
      className="!absolute inset-0"
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.6]}
      gl={{ antialias: true, powerPreference: "high-performance", alpha: false }}
      camera={{ fov: 50, near: 1, far: 1600, position: [0, 16, 78] }}
      aria-hidden
    >
      <World progress={progress} onReady={onReady} />
    </Canvas>
  );
}
