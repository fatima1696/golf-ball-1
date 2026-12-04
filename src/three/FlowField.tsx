// Air flowing past a ball: streamline particles, a turbulent wake, a drag arrow, a separation marker.
// Flow runs along local +x; the caller rotates the wrapper (rotZ = -PI/2 makes the flow run down the screen).
import React from "react";
import { LANES, PER_LANE, airParticle, wakeParticle, sepX, wakeHalf, WAKE_LEN, silhouette } from "../lib/golf";
import { Particles, GolfBall, Arrow, WakeBubble } from "./GolfParts";

export type FlowProps = {
  t: number; R?: number; k: number; rotZ?: number; delta?: number;
  air?: number;          // 0..1 presence of the free-stream particles
  wake?: number;         // 0..1 how much wake has grown
  wakePulse?: number;    // extra wake scale on an eddy beat (0..~0.2)
  ball?: number;         // ball scale (arrival)
  dx?: number;           // ball tug along the flow
  arrowLen?: number; arrowW?: number;
  dimpled?: boolean; dimpleK?: number; pulseFn?: (i: number) => number;
  marker?: number;       // 0..1 separation ring on the ball
  spinZ?: number;
  wakeColor?: string; airColor?: string;
};

export const FlowField: React.FC<FlowProps> = ({
  t, R = 1, k, rotZ = 0, delta = 0, air = 1, wake = 1, wakePulse = 0, ball = 1, dx = 0, arrowLen = 0, arrowW = 0.06,
  dimpled = true, dimpleK = 1, pulseFn, marker = 0, spinZ = 0, wakeColor = "#fb923c", airColor = "#bae6fd",
}) => {
  const xs = sepX(k, R);
  const half = wakeHalf(k, R);
  const g = Math.max(wake, 1e-3);
  return (
    <group rotation={[0, 0, rotZ]}>
      <Particles count={LANES.length * PER_LANE} color={airColor} opacity={0.8}
        fn={(i) => { const p = airParticle(i, t, R, k, delta); return [p[0], p[1], p[2], p[3] * air]; }} />
      <group rotation={[0, 0, -delta]}>
        <WakeBubble x={xs} length={WAKE_LEN * R * g} half={half * g * (1 + wakePulse)} color={wakeColor} opacity={0.14 + 0.1 * wakePulse} />
        <Particles count={60} color={wakeColor} opacity={0.75}
          fn={(i) => { const p = wakeParticle(i, t, R, k, g); return [p[0], p[1], p[2], p[3] * wake]; }} />
      </group>
      <group position={[dx, 0, 0]}>
        <GolfBall R={R} dimpled={dimpled} dimpleK={dimpleK} scale={Math.max(ball, 1e-3)} rot={[0, 0, spinZ]} pulseFn={pulseFn} dimpleColor="#7aa7c7" />
        {marker > 0.01 && (
          <mesh position={[xs, 0, 0]} rotation={[0, Math.PI / 2, 0]} scale={marker}>
            <torusGeometry args={[Math.max(silhouette(xs, R) * 1.03, 0.05), 0.025 * R, 8, 48]} />
            <meshBasicMaterial color="#fde047" />
          </mesh>
        )}
        <Arrow len={arrowLen} w={arrowW} pos={[R * 0.9, 0, 0.05]} color="#fb7185" />
      </group>
    </group>
  );
};
