// Six scenes for "Why golf balls have dimples". Timing comes from lib/golfEvents `beats`, the same
// numbers that generate the sound cues, so picture and sound stay locked together.
// Assumed project APIs: ThreeStage({keys, lights, drift}), CamKey3D, SceneProps ({meta, params:{marks, len?}}).
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeStage } from "../three/ThreeStage";
import type { CamKey3D } from "../lib/camera";
import type { SceneProps } from "../lib/types";
import { Backdrop, Vignette, Flash } from "../components/GolfFx";
import { GolfBall, Particles, Arrow, FlightWorld } from "../three/GolfParts";
import { FlowField } from "../three/FlowField";
import { beats, events as sceneEvents } from "../lib/golfEvents";
import { estimateTimes, sceneSpans } from "../lib/golfPlan";
import { overshoot, ramp, pulse, idleBob, lerp } from "../lib/motion";
import { dragCoeff, shellParticle, dust, fib, spark, sepDeg } from "../lib/golf";

const FALLBACK = (() => { const { starts, total } = estimateTimes(); return sceneSpans(starts, total); })();
function useBeats(id: string, params: any) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fb = FALLBACK.find((s) => s.id === id)!;
  const marks: number[] = params?.marks?.length ? params.marks : fb.marks;
  const L: number = params?.len ?? fb.len;
  return { t: frame / fps, frame, B: beats(id, marks, L), L };
}

// Exposed so scripts/make-cues-golf.ts and the density audit read the same events as the animation.
export const events = sceneEvents;

const Frame: React.FC<{ t: number; keys: CamKey3D[]; warm?: boolean; fx?: React.ReactNode; children: React.ReactNode }> = ({ t, keys, warm, fx, children }) => (
  <AbsoluteFill>
    <Backdrop t={t} warm={warm} />
    <ThreeStage keys={keys} lights="glow" drift={0.4}>{children}</ThreeStage>
    {fx}
    <Vignette />
  </AbsoluteFill>
);

const V = -Math.PI / 2;   // rotate flow so it runs down the screen (portrait video)

// ------------------------------------------------------------------ 1. hook
export const HOOK_KEY0: CamKey3D = { t: 0, pos: [0, 1.7, 5.5], look: [0, 0.8, -3], fov: 38 };
export const GolfHook: React.FC<SceneProps> = ({ params }) => {
  const { t, B, L } = useBeats("hook", params);
  const keys: CamKey3D[] = [
    HOOK_KEY0,
    { t: B.launch, pos: [0, 1.5, 4.2], look: [0, 1, -6], fov: 40 },
    { t: B.launch + 1.3, pos: [0, 4, -2], look: [0, 1.2, -12], fov: 44 },
    { t: B.landD, pos: [0, 8, 4], look: [0, 0, -12], fov: 48 },
    { t: L, pos: [3, 9, 6], look: [0, 0, -12], fov: 50 },
  ];
  return (
    <Frame t={t} keys={keys} fx={<Flash t={t} at={B.landD} />}>
      <FlightWorld t={t} launch={B.launch} arrive0={B.arrive0} arrive1={B.arrive1}
        flagS={overshoot(t, B.flag0, 0.5)} flagD={overshoot(t, B.flag1, 0.5)} />
    </Frame>
  );
};

// ------------------------------------------------------------------ 2. smooth ball, wide wake, drag
export const GolfSmooth: React.FC<SceneProps> = ({ params }) => {
  const { t, B, L } = useBeats("smooth", params);
  const keys: CamKey3D[] = [
    { t: 0, pos: [-1.5, -0.5, 11], look: [0, -1.5, 0], fov: 38 },
    { t: B.wakeFull, pos: [0.6, -1.9, 8.5], look: [0, -1.6, 0], fov: 36 },
    { t: B.arrow, pos: [0, -1.8, 9.5], look: [0, -1.6, 0], fov: 37 },
    { t: L, pos: [0.3, -1.9, 8], look: [0, -1.6, 0], fov: 36 },
  ];
  const eddy = [B.eddy0, B.eddy1, B.eddy2, B.eddy3].reduce((s, e) => s + pulse(t, e, 0.5) * 0.12, 0);
  const tug = pulse(t, B.tug0, 0.45) + pulse(t, B.tug1, 0.45);
  const arrowGrow = overshoot(t, B.arrow, 0.6) * (1 + 0.15 * pulse(t, B.strain, 0.4));
  return (
    <Frame t={t} keys={keys} warm fx={<Flash t={t} at={B.drag} peak={0.35} />}>
      <FlowField t={t} k={0} rotZ={V} air={ramp(t, B.lane0, B.lane0 + 0.6)} wake={ramp(t, B.wakeGrow0, B.wakeFull)}
        wakePulse={eddy} ball={overshoot(t, B.ballIn, 0.7)} dx={0.14 * tug + idleBob(t, 0.03, 0.6)}
        arrowLen={3.2 * dragCoeff(0) * arrowGrow} dimpled={false} wakeColor="#fb923c" />
      <group position={[0, -2, -1]}>
        <Particles count={70} color="#fde68a" opacity={0.4} fn={(i) => { const p = dust(i, t, 4, 8, 2); return [p[0], p[1], p[2], p[3] * 1.6]; }} />
      </group>
    </Frame>
  );
};

// ------------------------------------------------------------------ 3. dimples stir the thin layer
export const GolfStir: React.FC<SceneProps> = ({ params }) => {
  const { t, B, L } = useBeats("stir", params);
  const keys: CamKey3D[] = [
    { t: 0, pos: [0, 0, 7], look: [0, 0, 0], fov: 34 },
    { t: B.turb, pos: [1.5, 0.8, 6.5], look: [0, 0, 0], fov: 34 },
    { t: B.orbit, pos: [-1.5, 0.5, 6.5], look: [0, 0, 0], fov: 34 },
    { t: B.clingFull, pos: [0, -1, 6], look: [0, -0.3, 0], fov: 34 },
    { t: L, pos: [1, 0, 6.5], look: [0, 0, 0], fov: 34 },
  ];
  const turb = ramp(t, B.turb - 0.4, B.turb + 0.4) * (1 - 0.5 * ramp(t, B.cling0, B.clingFull));
  const reach = lerp(80, 120, ramp(t, B.cling0, B.clingFull));
  const shellGlow = 0.1 + 0.14 * ramp(t, B.cling0, B.clingFull);
  const order = React.useMemo(() => Array.from({ length: 240 }, (_, i) => Math.min(7, Math.floor(((1 - fib(i, 240)[1]) / 2) * 8))), []);
  const pulseFn = (i: number) => overshoot(t, B.wave0 + order[i] * B.waveGap, 0.4) * (1 + 0.9 * pulse(t, B.wave0 + order[i] * B.waveGap + 0.2, 0.4));
  return (
    <Frame t={t} keys={keys} fx={<Flash t={t} at={B.flash} peak={0.3} />}>
      <group rotation={[0, 0, V]}>
        <GolfBall R={1} dimpled dimpleK={1} scale={Math.max(overshoot(t, B.ballIn, 0.7), 1e-3)} pulseFn={pulseFn} dimpleColor="#7aa7c7" rot={[idleBob(t, 0.15, 0.3), 0, 0]} />
        <mesh><sphereGeometry args={[1.08, 32, 24]} /><meshBasicMaterial color="#2dd4bf" transparent opacity={shellGlow} depthWrite={false} /></mesh>
        <Particles count={110} color="#5eead4" opacity={0.95} fn={(i) => { const p = shellParticle(i, t, 1, turb, reach); return [p[0], p[1], p[2], p[3] * ramp(t, B.pillBL, B.pillBL + 0.5)]; }} />
      </group>
      <group position={[0, 0, -1]}>
        <Particles count={80} color="#bae6fd" opacity={0.45} fn={(i) => { const p = dust(i, t, 4.5, 5, 3); return [p[0], p[1], p[2], p[3] * 1.8]; }} />
      </group>
    </Frame>
  );
};

// ------------------------------------------------------------------ 4. wraps further, wake narrows, less drag
export const GolfWake: React.FC<SceneProps> = ({ params }) => {
  const { t, B, L } = useBeats("wake", params);
  const k = ramp(t, B.sep0, B.narrow);                 // one slider: 0 = smooth ball behaviour, 1 = dimpled behaviour
  const kd = ramp(t, B.arrowShrink, B.arrowShrink + 0.7);
  const keys: CamKey3D[] = [
    { t: 0, pos: [2.5, -1.4, 8], look: [0, -1.6, 0], fov: 36 },
    { t: B.sep0 + 0.6, pos: [-2, -2, 8.5], look: [0, -1.6, 0], fov: 36 },
    { t: B.shrinkStart, pos: [0, -1.9, 8.8], look: [0, -1.6, 0], fov: 36 },
    { t: B.arrowShrink, pos: [0.8, -1.4, 7.5], look: [0, -1.4, 0], fov: 36 },
    { t: L, pos: [0, -1.8, 8], look: [0, -1.6, 0], fov: 36 },
  ];
  const arrowLen = 3.2 * lerp(dragCoeff(0), dragCoeff(1), kd) * overshoot(t, B.arrowIn, 0.6);
  const ring = overshoot(t, B.sep0 - 0.2, 0.5) * (1 + 0.25 * pulse(t, B.swirl, 0.5) + 0.25 * pulse(t, B.sepDone, 0.4));
  return (
    <Frame t={t} keys={keys} fx={<Flash t={t} at={B.reveal} peak={0.4} />}>
      <FlowField t={t} k={k} rotZ={V} wake={1} wakePulse={0.1 * pulse(t, B.settle0, 0.5) + 0.1 * pulse(t, B.settle1, 0.5)}
        arrowLen={arrowLen} arrowW={0.06 * lerp(1, 0.7, kd)} marker={ring} wakeColor={k > 0.5 ? "#5eead4" : "#fb923c"} />
      <group position={[0, -2, -1]}>
        <Particles count={70} color="#fde68a" opacity={0.4} fn={(i) => { const p = dust(i, t, 4, 8, 2); return [p[0], p[1], p[2], p[3] * 1.6]; }} />
      </group>
    </Frame>
  );
};
export const separationAngleAt = (k: number) => sepDeg(k);

// ------------------------------------------------------------------ 5. spin lift
export const GolfSpin: React.FC<SceneProps> = ({ params }) => {
  const { t, B, L } = useBeats("spin", params);
  const keys: CamKey3D[] = [
    { t: 0, pos: [0.4, 0.2, 9], look: [0, 0, 0], fov: 40 },
    { t: B.lift, pos: [0, 0.4, 8], look: [0, 0.2, 0], fov: 40 },
    { t: L, pos: [0, 0.2, 8.6], look: [0, 0, 0], fov: 40 },
  ];
  const delta = ramp(t, B.deflect0, B.deflect0 + 0.9) * 0.35;
  const lift = overshoot(t, B.lift, 0.6);
  const R = 0.7;
  return (
    <Frame t={t} keys={keys} fx={<Flash t={t} at={B.lift} peak={0.35} />}>
      <group position={[-0.4, 0, 0]}>
        <FlowField t={t} R={R} k={1} delta={delta} wake={ramp(t, B.ballIn, B.ballIn + 0.5)} ball={overshoot(t, B.ballIn, 0.7)}
          spinZ={-t * 9} air={ramp(t, B.ballIn, B.ballIn + 0.4)} wakeColor="#5eead4" />
        <Particles count={14} color="#fde047" opacity={0.95}
          fn={(i) => { const a = -t * 9 + (i / 14) * Math.PI * 2; const s = ramp(t, B.spin0, B.spin0 + 0.4); return [Math.cos(a) * R * 1.35, Math.sin(a) * R * 1.35, 0.05, 0.05 * s]; }} />
        <Arrow len={1.5 * lift} w={0.07} color="#4ade80" pos={[0, R * 1.05, 0.05]} rot={[0, 0, Math.PI / 2]} />
        <Particles count={20} color="#86efac" opacity={0.9} fn={(i) => spark(i, t, B.lift, [0, R * 1.6, 0.05], 0.6, 1.4)} />
      </group>
      <group position={[0, 0, -1]}>
        <Particles count={70} color="#bae6fd" opacity={0.4} fn={(i) => { const p = dust(i, t, 4, 7, 2); return [p[0], p[1], p[2], p[3] * 1.6]; }} />
      </group>
    </Frame>
  );
};

// ------------------------------------------------------------------ 6. same hit, twice the distance (loops to the hook)
export const GolfClose: React.FC<SceneProps> = ({ params }) => {
  const { t, B, L } = useBeats("close", params);
  const keys: CamKey3D[] = [
    { t: 0, pos: [2, 2.4, 6], look: [0, 0.8, -3], fov: 38 },
    { t: B.launch, pos: [0, 1.5, 4.2], look: [0, 1, -6], fov: 40 },
    { t: B.launch + 1.2, pos: [0, 4, -2], look: [0, 1.2, -12], fov: 44 },
    { t: B.swing, pos: [1, 5, 3], look: [0, 0, -10], fov: 46 },
    { t: L, pos: HOOK_KEY0.pos, look: HOOK_KEY0.look, fov: HOOK_KEY0.fov },   // returns to the video's first key
  ];
  return (
    <Frame t={t} keys={keys} fx={<Flash t={t} at={B.landD} peak={0.4} />}>
      <FlightWorld t={t} launch={B.launch} arrive0={B.arrive0} arrive1={B.arrive1} flagS={1} flagD={1} />
    </Frame>
  );
};
