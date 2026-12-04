// Screen-space treatments for the golf-ball video. All frame-driven, no CSS transitions.
import React from "react";
import { AbsoluteFill } from "remotion";
import { pulse } from "../lib/motion";

/** Slow drifting gradient behind the 3D layer (needs a transparent ThreeStage). */
export const Backdrop: React.FC<{ t: number; warm?: boolean }> = ({ t, warm = false }) => {
  const ang = 170 + 12 * Math.sin(t * 0.35);
  const mid = 50 + 10 * Math.sin(t * 0.5);
  const c1 = warm ? "#2a1a14" : "#0a1930";
  const c2 = warm ? "#4a2a1c" : "#0f3a4a";
  return <AbsoluteFill style={{ background: `linear-gradient(${ang}deg, ${c1}, ${c2} ${mid}%, #0b1d3a)` }} />;
};

export const Vignette: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)", pointerEvents: "none" }} />
);

/** Short white pop on an impact beat (3-6 frames at 30 fps). */
export const Flash: React.FC<{ t: number; at: number; dur?: number; peak?: number }> = ({ t, at, dur = 0.14, peak = 0.55 }) => {
  const o = pulse(t, at, dur) * peak;
  return o > 0.001 ? <AbsoluteFill style={{ background: "#ffffff", opacity: o, pointerEvents: "none" }} /> : null;
};
