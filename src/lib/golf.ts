// Pure golf-ball aerodynamics model used to DRAW the video. Stylised, but every number
// shown in the picture comes from here and is checked in scripts/selftest-golf.ts.
import { clamp01, lerp, smooth, hash } from "./motion";

/** k = 0 -> smooth ball, k = 1 -> dimpled ball. */
export const sepDeg = (k: number) => lerp(80, 120, k);          // boundary-layer separation angle from the front stagnation point
export const dragCoeff = (k: number) => lerp(0.5, 0.25, k);     // "about half the drag" (stylised round numbers)
export const wakeHalf = (k: number, R = 1) => lerp(1.5, 0.75, k) * R; // half-width of the wake

/** Distance of separation point along the flow axis (x grows downstream, ball centre at 0). */
export const sepX = (k: number, R = 1) => -R * Math.cos((sepDeg(k) * Math.PI) / 180);
export const silhouette = (x: number, R = 1) => { const a = Math.abs(x) / R; return a >= 1 ? 0 : R * Math.sqrt(1 - a * a); };

const A_SQUEEZE = 1.1;   // lanes inside this |h| (in R) wrap the ball and then separate
/** y of a streamline that starts at lateral offset h upstream, as a function of x. */
export function streamY(x: number, h: number, R: number, k: number): number {
  const s = h < 0 ? -1 : 1;
  const a = Math.abs(h);
  const bulge = 0.12 * R * Math.exp(-Math.pow(x / (1.8 * R), 2));
  const hug = (xx: number) => Math.max(a + bulge * (xx === x ? 1 : Math.exp(-Math.pow(xx / (1.8 * R), 2))), silhouette(xx, R) * 1.06 + 0.02 * R);
  const xs = sepX(k, R);
  if (a > 2.2 * R) return s * (a + bulge);
  const wh = wakeHalf(k, R);
  const target = a <= A_SQUEEZE * R
    ? wh * (0.6 + 0.4 * (a / (A_SQUEEZE * R)))
    : Math.max(a, wh + (a - A_SQUEEZE * R) * 0.8);
  if (a > A_SQUEEZE * R + 1e-9 && x <= xs) return s * Math.max(a + bulge, silhouette(x, R) * 1.06 + 0.02 * R);
  if (x <= xs) return s * hug(x);
  const ys = a > A_SQUEEZE * R ? Math.max(a + 0.12 * R * Math.exp(-Math.pow(xs / (1.8 * R), 2)), silhouette(xs, R) * 1.06 + 0.02 * R) : hug(xs);
  return s * (ys + (target - ys) * smooth((x - xs) / (2.5 * R)));
}

/** Backspin: downstream flow is pushed down (so the ball is pushed up). delta in radians. */
export const spinDeflect = (y: number, x: number, delta: number, R = 1) =>
  y - Math.tan(delta) * Math.max(0, x) * smooth(x / R);

// ---------------------------------------------------------------- flight
export const FLIGHT = {
  smooth:  { T: 1.9, range: 10, peak: 2.2 },
  dimpled: { T: 2.8, range: 20, peak: 4.0 },
};
export function flight(ts: number, dimpled: boolean) {
  const f = dimpled ? FLIGHT.dimpled : FLIGHT.smooth;
  const u = clamp01(ts / f.T);
  return { d: f.range * u * (1.15 - 0.15 * u), h: f.peak * 4 * u * (1 - u), u, landed: ts >= f.T };
}

// ---------------------------------------------------------------- closed-form particles
export type P4 = [number, number, number, number];

/** Ambient dust: drifts slowly, wraps inside a box. */
export function dust(i: number, t: number, w = 6, h = 8, d = 4): P4 {
  const x = (hash(i) - 0.5) * w + Math.sin(t * 0.3 + i) * 0.25;
  const yy = (hash(i + 99) + t * (0.02 + 0.03 * hash(i + 7))) % 1;
  return [x, (yy - 0.5) * h, (hash(i + 33) - 0.5) * d, 0.012 + 0.02 * hash(i + 5)];
}

/** Burst of sparks from `at`, ballistic, scale shrinks to 0 over `life`. */
export function spark(i: number, t: number, start: number, at: [number, number, number], life = 0.7, speed = 2.4): P4 {
  const age = t - start;
  if (age < 0 || age > life) return [0, -99, 0, 0];
  const th = hash(i * 3.1) * Math.PI * 2, ph = (hash(i * 5.7) - 0.3) * Math.PI;
  const v = speed * (0.5 + hash(i * 9.3));
  return [
    at[0] + Math.cos(th) * Math.cos(ph) * v * age,
    at[1] + Math.sin(ph) * v * age - 4.9 * age * age,
    at[2] + Math.sin(th) * Math.cos(ph) * v * age,
    0.06 * (1 - age / life),
  ];
}

/** Free-stream air particles. Lane j, copy c. Flow runs +x. */
export const LANES = [-2.3, -1.8, -1.4, -1.1, -0.8, -0.5, -0.2, 0.2, 0.5, 0.8, 1.1, 1.4, 1.8, 2.3];
export const PER_LANE = 7;
export const FLOW = { x0: -4, span: 10, speed: 2.2 };
export function airParticle(i: number, t: number, R: number, k: number, delta = 0): P4 {
  const lane = Math.floor(i / PER_LANE) % LANES.length;
  const c = i % PER_LANE;
  const x = FLOW.x0 + (((c + hash(lane * 1.7)) / PER_LANE) * FLOW.span + t * FLOW.speed) % FLOW.span;
  let y = streamY(x, LANES[lane] * R, R, k);
  if (delta) y = spinDeflect(y, x, delta, R);
  return [x, y, (hash(i + 3) - 0.5) * 0.2, Math.abs(LANES[lane]) <= 1.1 ? 0.045 : 0.03];
}

/** Turbulent wake particles: slower "dead air" that swirls inside the wake envelope. */
export const WAKE_LEN = 4;
export function wakeParticle(i: number, t: number, R: number, k: number, strength = 1): P4 {
  const xs = sepX(k, R);
  const L = WAKE_LEN * R;
  const u = (hash(i * 1.3) + t * 0.12) % 1;
  const x = xs + u * L;
  const half = (silhouette(xs, R) + (wakeHalf(k, R) - silhouette(xs, R)) * smooth(u * 1.2)) ;
  const side = hash(i * 2.9) * 2 - 1;
  const eddy = 0.22 * wakeHalf(k, R) * strength;
  const w = 3 + 4 * hash(i);
  return [
    x + Math.cos(t * w + i) * eddy,
    side * half * 0.92 + Math.sin(t * w + i * 1.7) * eddy,
    (hash(i + 11) - 0.5) * 0.3,
    0.04 + 0.025 * hash(i + 2),
  ];
}

/** Boundary-layer shell particles hugging the ball. turb 0..1 jitter, reachDeg how far round the ball they stay attached. */
export function shellParticle(i: number, t: number, R: number, turb: number, reachDeg: number): P4 {
  const u = (hash(i * 1.9) + t * 0.18) % 1;
  const th = (u * reachDeg * Math.PI) / 180;           // angle from front stagnation point
  const ph = hash(i * 4.3) * Math.PI * 2;               // meridian
  const j = turb * 0.07 * R;
  const r = R * 1.04 + Math.sin(t * 9 + i * 2.1) * j;
  const thj = th + Math.cos(t * 7 + i) * turb * 0.12;
  return [-r * Math.cos(thj), r * Math.sin(thj) * Math.cos(ph), r * Math.sin(thj) * Math.sin(ph), 0.035 + 0.02 * hash(i)];
}

/** Fibonacci sphere points for dimples. */
export function fib(i: number, n: number): [number, number, number] {
  const y = 1 - (2 * (i + 0.5)) / n;
  const r = Math.sqrt(Math.max(0, 1 - y * y));
  const phi = i * Math.PI * (3 - Math.sqrt(5));
  return [Math.cos(phi) * r, y, Math.sin(phi) * r];
}
