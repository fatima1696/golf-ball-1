// Reusable 3D pieces for the golf-ball video. Every prop is a function of scene time `t`.
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { P4, fib, flight, FLIGHT, spark, dust } from "../lib/golf";
import { overshoot } from "../lib/motion";

/** One InstancedMesh of small spheres. fn(i) -> [x, y, z, scale]. Closed-form, no state. */
export const Particles: React.FC<{
  count: number; fn: (i: number) => P4; color?: string; opacity?: number; radius?: number;
}> = ({ count, fn, color = "#ffffff", opacity = 0.9, radius = 1 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    for (let i = 0; i < count; i++) {
      const [x, y, z, s] = fn(i);
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(Math.max(s, 1e-4));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined as any, undefined as any, count]} frustumCulled={false}>
      <sphereGeometry args={[radius, 8, 8]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
    </instancedMesh>
  );
};

const DIMPLES = 240;
/** Golf ball. `dimpleK` 0..1 scales the dimple discs; `pulseFn(i)` multiplies each dimple's scale. */
export const GolfBall: React.FC<{
  R?: number; dimpled?: boolean; dimpleK?: number; color?: string; dimpleColor?: string;
  pos?: [number, number, number]; rot?: [number, number, number]; scale?: number; pulseFn?: (i: number) => number;
}> = ({ R = 1, dimpled = true, dimpleK = 1, color = "#fafafa", dimpleColor = "#8fa6bd", pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, pulseFn }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const zAxis = useMemo(() => new THREE.Vector3(0, 0, 1), []);
  const pts = useMemo(() => Array.from({ length: DIMPLES }, (_, i) => fib(i, DIMPLES)), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m || !dimpled) return;
    for (let i = 0; i < DIMPLES; i++) {
      const n = new THREE.Vector3(...pts[i]);
      dummy.position.copy(n).multiplyScalar(R * 1.004);
      dummy.quaternion.setFromUnitVectors(zAxis, n);
      dummy.scale.setScalar(Math.max(R * dimpleK * (pulseFn ? pulseFn(i) : 1), 1e-4));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <group position={pos} rotation={rot} scale={scale}>
      <mesh>
        <sphereGeometry args={[R, 40, 28]} />
        <meshStandardMaterial color={color} roughness={0.35} />
      </mesh>
      {dimpled && (
        <instancedMesh ref={ref} args={[undefined as any, undefined as any, DIMPLES]} frustumCulled={false}>
          <circleGeometry args={[0.085, 10]} />
          <meshStandardMaterial color={dimpleColor} roughness={0.6} side={THREE.DoubleSide} />
        </instancedMesh>
      )}
    </group>
  );
};

/** Arrow pointing along +x from its tail. Rotate the wrapper to aim it. */
export const Arrow: React.FC<{
  len: number; color?: string; w?: number; pos?: [number, number, number]; rot?: [number, number, number];
}> = ({ len, color = "#fb7185", w = 0.06, pos = [0, 0, 0], rot = [0, 0, 0] }) => {
  if (len < 0.02) return null;
  const head = Math.min(0.3, len * 0.45);
  const shaft = Math.max(len - head, 0.001);
  return (
    <group position={pos} rotation={rot}>
      <mesh position={[shaft / 2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <cylinderGeometry args={[w, w, shaft, 12]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position={[shaft + head / 2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[w * 2.4, head, 14]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
};

/** Translucent ellipsoid that marks the wake. Local +x is downstream. */
export const WakeBubble: React.FC<{
  x: number; length: number; half: number; opacity?: number; color?: string; rotZ?: number;
}> = ({ x, length, half, opacity = 0.16, color = "#fb923c", rotZ = 0 }) => (
  <group rotation={[0, 0, rotZ]}>
    <mesh position={[x + length / 2, 0, 0]} scale={[Math.max(length / 2, 1e-3), Math.max(half, 1e-3), Math.max(half * 0.5, 1e-3)]}>
      <sphereGeometry args={[1, 24, 16]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  </group>
);

/** Fairway: ground, grid, distance posts, two balls on tees that fly the model flights. */
export const FlightWorld: React.FC<{
  t: number; launch: number; arrive0?: number; arrive1?: number; flagS?: number; flagD?: number; sparksFrom?: number;
}> = ({ t, launch, arrive0 = -9, arrive1 = -9, flagS = 0, flagD = 0 }) => {
  const ts = t - launch;
  const s = flight(ts, false), d = flight(ts, true);
  const on0 = overshoot(t, arrive0, 0.6), on1 = overshoot(t, arrive1, 0.6);
  const BR = 0.45;
  const posS: [number, number, number] = [-0.9, BR + s.h, -s.d];
  const posD: [number, number, number] = [0.9, BR + d.h, -d.d];
  const spin = (x: number) => [-Math.max(0, x) * 14, 0, 0] as [number, number, number];
  const trail = (dimpled: boolean, color: string) => (
    <Particles count={36} color={color} opacity={0.7}
      fn={(i) => {
        const tt = ts - i * 0.045;
        if (tt <= 0 || ts <= 0) return [0, -99, 0, 0];
        const f = flight(tt, dimpled);
        return [dimpled ? 0.9 : -0.9, BR + f.h, -f.d, 0.07 * (1 - i / 36)];
      }} />
  );
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -12]}>
        <planeGeometry args={[40, 60]} />
        <meshStandardMaterial color="#14532d" roughness={1} />
      </mesh>
      <gridHelper args={[60, 30, "#2dd4bf", "#166534"]} position={[0, 0.01, -12]} />
      {[[-1.8, -FLIGHT.smooth.range, flagS, "#fb923c"], [1.8, -FLIGHT.dimpled.range, flagD, "#2dd4bf"]].map(([x, z, g, c], i) => (
        <mesh key={i} position={[x as number, 0.9 * (g as number), z as number]} scale={[1, Math.max(g as number, 1e-3), 1]}>
          <boxGeometry args={[0.14, 1.8, 0.14]} />
          <meshBasicMaterial color={c as string} />
        </mesh>
      ))}
      {[-0.9, 0.9].map((x) => (
        <mesh key={x} position={[x, 0.12, 0]}><cylinderGeometry args={[0.05, 0.03, 0.24, 8]} /><meshStandardMaterial color="#fde68a" /></mesh>
      ))}
      <GolfBall R={BR} dimpled={false} color="#ffe2b8" pos={posS} rot={spin(ts)} scale={Math.max(on0, 1e-3)} />
      <GolfBall R={BR} dimpled dimpleColor="#7aa7c7" pos={posD} rot={spin(ts)} scale={Math.max(on1, 1e-3)} />
      {trail(false, "#fb923c")}
      {trail(true, "#2dd4bf")}
      <Particles count={24} color="#fb923c" fn={(i) => spark(i, t, launch + FLIGHT.smooth.T, [-0.9, 0.2, -FLIGHT.smooth.range])} />
      <Particles count={24} color="#2dd4bf" fn={(i) => spark(i, t, launch + FLIGHT.dimpled.T, [0.9, 0.2, -FLIGHT.dimpled.range])} />
      <Particles count={24} color="#ffffff" fn={(i) => spark(i + 50, t, launch, [i % 2 ? 0.9 : -0.9, 0.3, 0], 0.5, 1.6)} />
      <group position={[0, 3, -10]}>
        <Particles count={90} color="#bae6fd" opacity={0.5} fn={(i) => { const p = dust(i, t, 14, 8, 30); return [p[0], p[1], p[2], p[3] * 1.6]; }} />
      </group>
    </group>
  );
};
