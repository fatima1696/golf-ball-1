// Run: npx tsx scripts/selftest-golf.ts   (no browser, no network)
import { readFileSync } from "node:fs";
import { overshoot, stagger, shake, pulse, ramp, hash } from "../src/lib/motion";
import { eventsToCues, density, MERGE_GAP } from "../src/lib/events";
import { sepDeg, dragCoeff, wakeHalf, sepX, streamY, flight, FLIGHT, dust, spark, airParticle, wakeParticle,
  shellParticle, LANES, fib } from "../src/lib/golf";
import { SENTENCES, estimateTimes, sceneSpans, SCENES } from "../src/lib/golfPlan";
import { events, beats } from "../src/lib/golfEvents";

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.error("FAIL", msg); } else console.log("ok  ", msg); };
const near = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) <= eps;

// ---- facts in the picture (script sentences 1, 4-8, 10)
ok(near(FLIGHT.dimpled.range / FLIGHT.smooth.range, 2), "dimpled ball flies exactly twice as far (script: twice the distance)");
ok(near(dragCoeff(1) / dragCoeff(0), 0.5), "dimpled drag is half the smooth drag");
ok(near(wakeHalf(1) / wakeHalf(0), 0.5), "dimpled wake is half as wide (script: narrow wake means less drag)");
ok(sepDeg(1) > sepDeg(0) + 30, "air stays attached further round the back (script: wraps further around)");
ok(sepX(1) > sepX(0), "separation point moves downstream when dimpled");
ok(near(flight(FLIGHT.smooth.T, false).d, 10) && near(flight(FLIGHT.dimpled.T, true).d, 20), "landing distances are 10 and 20");
ok(near(flight(FLIGHT.smooth.T, false).h, 0) && near(flight(0, true).h, 0), "flights start and end on the ground");
ok(flight(1.4, true).h > flight(0.95, false).h, "spinning dimpled ball flies higher (lift)");
{ let prev = -1, mono = true; for (let s = 0; s <= 2.8; s += 0.02) { const d = flight(s, true).d; if (d < prev) mono = false; prev = d; } ok(mono, "distance never goes backwards"); }

// ---- streamlines: never cross, continuous at the separation point
for (const k of [0, 0.5, 1]) {
  let crossing = 0, jump = 0;
  const pos = LANES.filter((h) => h > 0);
  for (let x = -4; x <= 5; x += 0.1) {
    let prev = -Infinity;
    for (const h of pos) { const y = streamY(x, h, 1, k); if (y < prev - 1e-6) crossing++; prev = y; }
  }
  for (const h of LANES) { const xs = sepX(k); jump = Math.max(jump, Math.abs(streamY(xs - 1e-4, h, 1, k) - streamY(xs + 1e-4, h, 1, k))); }
  ok(crossing === 0, `streamlines never cross (k=${k})`);
  ok(jump < 0.01, `streamlines continuous at separation (k=${k}, jump ${jump.toFixed(4)})`);
}
ok(streamY(-4, 1.8, 1, 0) > 0 && streamY(2, -1.1, 1, 0) < 0, "lanes keep their side of the ball");
ok(Math.abs(streamY(3, 0.5, 1, 0)) > Math.abs(streamY(3, 0.5, 1, 1)) + 0.4, "smooth wake edge is wider than dimpled wake edge downstream");

// ---- motion helpers
{ let peak = 0; for (let t = 0; t <= 1; t += 0.005) peak = Math.max(peak, overshoot(t, 0, 1)); ok(peak > 1.05 && peak < 1.12, `overshoot peaks above 1 (${peak.toFixed(3)})`); }
ok(overshoot(5, 0, 1) === 1 && overshoot(-1, 0, 1) === 0, "overshoot settles to exactly 1");
{ const first = [0, 1, 2, 3].map((i) => { for (let t = 0; t < 3; t += 0.005) if (stagger(t, 0, i) > 0.5) return t; return Infinity; });
  ok(first.every((v, i, a) => i === 0 || v > a[i - 1]), "stagger: each item arrives after the previous one"); }
{ const r = (s: string) => hash(s.length * 31 + s.charCodeAt(s.length - 1)); const a = shake(12, 10, 8, 0.3, r), b = shake(12, 10, 8, 0.3, r);
  ok(a[0] === b[0] && a[1] === b[1], "shake is deterministic"); ok(shake(30, 10, 8, 0.3, r)[0] === 0, "shake is zero outside its window"); }
ok(pulse(0.4, 0.2, 0.4) > 0.99 && pulse(0, 0.2) === 0, "pulse peaks mid-window, zero outside");
ok(JSON.stringify(dust(5, 1.5)) === JSON.stringify(dust(5, 1.5)), "dust is deterministic");
ok(JSON.stringify(airParticle(9, 3.3, 1, 0.4)) === JSON.stringify(airParticle(9, 3.3, 1, 0.4)), "air particles are deterministic");
ok(JSON.stringify(wakeParticle(9, 3.3, 1, 0)) === JSON.stringify(wakeParticle(9, 3.3, 1, 0)), "wake particles are deterministic");
ok(spark(1, 0.5, 1, [0, 0, 0])[3] === 0, "sparks invisible before their start");
{ const [x, y, z] = shellParticle(3, 2, 1, 0, 120); ok(Math.abs(Math.hypot(x, y, z) - 1.04) < 0.01, "shell particles sit just above the ball surface when calm"); }
{ const p = fib(10, 240); ok(near(Math.hypot(...p), 1, 1e-9), "dimple points lie on the unit sphere"); }

// ---- sound cues
{
  const cues = eventsToCues([{ t: 1, kind: "pop" }, { t: 1.05, kind: "pop" }, { t: 2, kind: "arrive" }, { t: 2, kind: "land" }]);
  const pops = cues.filter((c) => c.kind === "pop");
  ok(pops.length === 1, "same-kind cues closer than 0.12 s are merged");
  const at2 = cues.filter((c) => Math.abs(c.at - 2) < 0.1).sort((a, b) => a.at - b.at);
  ok(at2.length === 2 && at2[1].at - at2[0].at >= 0.05 - 1e-9, "different kinds at the same instant are offset by 0.05 s");
  for (const kind of ["tick", "thud", "whoosh"]) {
    const ts = eventsToCues(events("hook", [0.2], 4.65)).filter((c) => c.kind === kind).map((c) => c.at);
    ok(ts.every((t, i) => i === 0 || t - ts[i - 1] >= MERGE_GAP - 1e-9), `no two ${kind} cues closer than ${MERGE_GAP} s`);
  }
}

// ---- script / plan consistency
{
  const covered = SCENES.flatMap((s) => { const r: number[] = []; for (let k = s.sentences[0]; k <= s.sentences[1]; k++) r.push(k); return r; });
  ok(covered.length === SENTENCES.length && covered.every((v, i) => v === i), "every sentence belongs to exactly one scene, in order");
  const plan = JSON.parse(readFileSync(new URL("../src/data/golfball.plan.json", import.meta.url), "utf8"));
  ok(plan.scenes.length === SCENES.length && plan.scenes.every((s: any, i: number) => s.id === SCENES[i].id && s.sentences[0] === SCENES[i].sentences[0] && s.sentences[1] === SCENES[i].sentences[1]), "plan.json scenes match golfPlan.ts");
  const texts = plan.overlays.filter((o: any) => o.type !== "title").length + 1;
  ok(texts <= 8, `at most 8 text overlays (${texts})`);
}

// ---- density audit (guide section 14): longest gap <= 0.8 s, >= 0.7 cues per second, per scene
{
  const { starts, total } = estimateTimes();
  const spans = sceneSpans(starts, total);
  let all = 0;
  console.log("\nscene    len   cues  cues/s  longest gap");
  for (const s of spans) {
    const evs = events(s.id, s.marks, s.len);
    const d = density(evs, s.len);
    all += d.cues;
    console.log(`${s.id.padEnd(8)} ${s.len.toFixed(2)}  ${String(d.cues).padStart(4)}  ${d.perSecond.toFixed(2)}    ${d.longestGap.toFixed(2)}`);
    ok(d.longestGap <= 0.8 + 1e-9, `${s.id}: longest gap ${d.longestGap.toFixed(2)} s <= 0.8`);
    ok(d.perSecond >= 0.7, `${s.id}: ${d.perSecond.toFixed(2)} cues/s >= 0.7`);
    const bt = beats(s.id, s.marks, s.len);
    const late = Object.entries(bt).filter(([k, v]) => k !== "countDur" && k !== "laneGap" && k !== "waveGap" && k !== "sepDur" && k !== "shrinkDur" && k !== "spinDur" && v > s.len + 1e-9);
    ok(late.length === 0, `${s.id}: all beats fall inside the scene${late.length ? " (late: " + late.map(([k, v]) => `${k}=${v.toFixed(2)}`).join(", ") + ")" : ""}`);
  }
  ok(all / total >= 0.5, `video averages >= 1 cue per 2 s (${(all / total).toFixed(2)}/s)`);
}

console.log(fails ? `\n${fails} FAILED` : "\nall checks passed");
process.exit(fails ? 1 : 0);
