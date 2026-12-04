// Beat times (scene-local seconds) for every scene. Scenes animate from BEATS, and EVENTS are built
// from the same numbers, so picture and sound cannot drift apart. Pure: no Remotion / Three / React.
import type { Ev } from "./events";
import { FLIGHT } from "./golf";

export type Beats = Record<string, number>;
const m = (marks: number[], i: number, fb: number) => (marks && marks[i] !== undefined ? marks[i] : fb);

export function beats(id: string, marks: number[], L: number): Beats {
  const a = m(marks, 0, 0), b = m(marks, 1, a + 3.9), c = m(marks, 2, b + 3);
  switch (id) {
    case "hook": return {
      arrive0: a - 0.15, arrive1: a - 0.03, title: a + 0.12, launch: a + 0.5, countStart: a + 0.8, countDur: 1.9,
      landS: a + 0.5 + FLIGHT.smooth.T, landD: a + 0.5 + FLIGHT.dimpled.T, num: a + 0.5 + FLIGHT.dimpled.T + 0.05,
      flag0: a + 0.5 + FLIGHT.dimpled.T + 0.25, flag1: a + 0.5 + FLIGHT.dimpled.T + 0.4, pull: a + 0.5 + FLIGHT.dimpled.T + 0.9, out: L - 0.4,
    };
    case "smooth": return {
      cut: a, ballIn: a + 0.1, lane0: a + 0.4, laneGap: 0.1, pillWake: a + 1.0, wakeGrow0: a + 1.1, wakeFull: a + 1.9,
      eddy0: a + 2.3, eddy1: a + 2.8, eddy2: a + 3.3, eddy3: a + 3.8,
      arrow: b + 0.05, arrowHit: b + 0.4, strain: b + 0.9, drag: b + 1.5, tug0: b + 2.1, tug1: b + 2.7, out: L - 0.35,
    };
    case "stir": return {
      cut: a, ballIn: a + 0.1, pillBL: a + 0.5, wave0: a + 0.8, waveGap: 0.15, turb: a + 2.0, swirl0: a + 2.5, swirl1: a + 3.0,
      orbit: b, cling0: b + 0.3, clingFull: b + 1.6, flash: b + 2.1, swirl2: b + 2.5, out: L - 0.35,
    };
    case "wake": return {
      orbit: a, sep0: a + 0.3, sepDur: 1.4, sepDone: a + 1.8, swirl: a + 2.4, swirl2: a + 2.9,
      shrinkStart: b + 0.2, shrinkDur: 1.2, narrow: b + 1.5, spark: b + 1.6, settle0: b + 2.1, settle1: b + 2.7, arrowIn: b + 0.05,
      arrowShrink: c + 0.1, arrowHit: c + 0.6, less: c + 1.1, reveal: c + 1.8, out: L - 0.3,
    };
    case "spin": return {
      whip: a, ballIn: a + 0.1, spin0: a + 0.4, spinDur: 1.0, pillLift: a + 1.2, deflect0: a + 1.4, lift: a + 2.2, swish: a + 2.8, out: L - 0.35,
    };
    case "close": return {
      arrive0: a + 0.05, arrive1: a + 0.15, launch: a + 0.25, countStart: a + 0.55, countDur: 1.4, num: a + 1.6,
      landS: a + 0.25 + FLIGHT.smooth.T, swing: a + 2.6, landD: a + 0.25 + FLIGHT.dimpled.T, loop: L - 0.05,
    };
  }
  return {};
}

export function events(id: string, marks: number[], L: number): Ev[] {
  const B = beats(id, marks, L);
  const ev: Ev[] = [];
  const e = (t: number, kind: Ev["kind"], extra: Partial<Ev> = {}) => ev.push({ t, kind, ...extra });
  switch (id) {
    case "hook":
      e(B.arrive0, "arrive", { i: 0 }); e(B.arrive1, "arrive", { i: 1 }); e(B.title, "pop");
      e(B.launch, "whip"); e(B.launch, "burst"); e(B.countStart, "count", { dur: B.countDur });
      e(B.landS, "arrive", { i: 2 }); e(B.landD, "arrive", { i: 3 }); e(B.landD, "land"); e(B.num, "pop", { i: 7 });
      e(B.flag0, "pop", { i: 2 }); e(B.flag1, "pop", { i: 4 }); e(B.pull, "swap");
      e(B.out, "swap");
      break;
    case "smooth":
      e(B.cut, "swap"); e(B.ballIn, "arrive");
      for (let i = 0; i < 5; i++) e(B.lane0 + i * B.laneGap, "pop", { i });
      e(B.pillWake, "pop", { i: 7 }); e(B.wakeFull, "reveal");
      e(B.eddy0, "swap", { gain: 0.6 }); e(B.eddy1, "swap", { gain: 0.6 }); e(B.eddy2, "swap", { gain: 0.6 }); e(B.eddy3, "swap", { gain: 0.6 });
      e(B.arrow, "whip"); e(B.arrowHit, "arrive"); e(B.strain, "swap", { gain: 0.6 });
      e(B.drag, "land"); e(B.drag + 0.02, "pop", { i: 5 });
      e(B.tug0, "arrive", { gain: 0.5 }); e(B.tug1, "arrive", { gain: 0.5 }); e(B.out, "swap");
      break;
    case "stir":
      e(B.cut, "swap"); e(B.ballIn, "arrive"); e(B.pillBL, "pop", { i: 7 });
      for (let i = 0; i < 8; i++) e(B.wave0 + i * B.waveGap, "pop", { i });
      e(B.turb, "burst"); e(B.swirl0, "swap", { gain: 0.6 }); e(B.swirl1, "swap", { gain: 0.6 });
      e(B.orbit, "whip"); e(B.cling0, "swap"); e(B.clingFull, "reveal"); e(B.flash, "burst", { gain: 0.6 });
      e(B.swirl2, "swap", { gain: 0.6 }); e(B.out, "swap");
      break;
    case "wake":
      e(B.orbit, "whip"); e(B.sep0, "count", { dur: B.sepDur }); e(B.sepDone, "land"); e(B.swirl, "swap", { gain: 0.6 }); e(B.swirl2, "swap", { gain: 0.6 });
      e(B.arrowIn, "arrive", { gain: 0.6 }); e(B.shrinkStart, "count", { dur: B.shrinkDur }); e(B.narrow, "land"); e(B.spark, "burst", { gain: 0.6 });
      e(B.settle0, "swap", { gain: 0.6 }); e(B.settle1, "swap", { gain: 0.6 });
      e(B.arrowShrink, "whip"); e(B.arrowHit, "arrive", { gain: 0.7 }); e(B.less, "pop", { i: 3 }); e(B.reveal, "reveal");
      e(B.out, "swap");
      break;
    case "spin":
      e(B.whip, "whip"); e(B.ballIn, "arrive"); e(B.spin0, "count", { dur: B.spinDur }); e(B.pillLift, "pop", { i: 7 });
      e(B.deflect0, "swap"); e(B.lift, "reveal"); e(B.lift, "burst", { gain: 0.7 }); e(B.swish, "swap", { gain: 0.6 }); e(B.out, "swap");
      break;
    case "close":
      e(B.arrive0, "arrive", { i: 0 }); e(B.arrive1, "arrive", { i: 1 }); e(B.launch, "whip"); e(B.launch, "burst");
      e(B.countStart, "count", { dur: B.countDur }); e(B.num, "pop", { i: 7 }); e(B.landS, "arrive", { i: 2 });
      e(B.swing, "swap"); e(B.landD, "arrive", { i: 3 }); e(B.landD, "land"); e(B.landD, "burst", { gain: 0.7 }); e(B.loop, "loop");
      break;
  }
  return ev;
}
