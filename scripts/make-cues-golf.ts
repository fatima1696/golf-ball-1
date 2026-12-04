// Build the sound-cue list from scene events. Run after retime.mjs so sentenceTimes are real:
//   npx tsx scripts/make-cues-golf.ts src/data/golfball.json            (writes `sfx` into that file)
// Falls back to the words/3.05 estimate when the file has no sentenceTimes (first pass).
// Assumed shape of the generated JSON: { meta:{durationSec}, sentenceTimes:number[] (start seconds), sfx?:Cue[] }.
import { readFileSync, writeFileSync } from "node:fs";
import { eventsToCues, density } from "../src/lib/events";
import { events } from "../src/lib/golfEvents";
import { estimateTimes, sceneSpans } from "../src/lib/golfPlan";

const file = process.argv[2] ?? "src/data/golfball.json";
const json = JSON.parse(readFileSync(file, "utf8"));
const est = estimateTimes();
const starts: number[] = json.sentenceTimes?.length === est.starts.length ? json.sentenceTimes : est.starts;
const total: number = json.meta?.durationSec ?? est.total;
const spans = sceneSpans(starts, total);

const sfx: { at: number; file: string; vol: number; rate?: number }[] = [];
let warn = 0;
for (const s of spans) {
  const evs = events(s.id, s.marks, s.len);
  const d = density(evs, s.len);
  const status = d.longestGap <= 0.8 && d.perSecond >= 0.7 ? "ok" : "CHECK";
  if (status === "CHECK") warn++;
  console.log(`${s.id.padEnd(7)} ${s.from.toFixed(2)}-${s.to.toFixed(2)}s  ${String(d.cues).padStart(3)} cues  gap ${d.longestGap.toFixed(2)}  ${status}`);
  for (const c of eventsToCues(evs)) if (c.at < s.len) sfx.push({ at: +(s.from + c.at).toFixed(3), file: c.file, vol: +c.vol.toFixed(3), ...(c.rate ? { rate: +c.rate.toFixed(4) } : {}) });
}
sfx.sort((a, b) => a.at - b.at);
json.sfx = sfx;
writeFileSync(file, JSON.stringify(json, null, 2));
console.log(`\n${sfx.length} cues written to ${file} (${(sfx.length / total).toFixed(2)}/s)${warn ? `  -- ${warn} scene(s) need a look: re-timed narration moved the beats` : ""}`);
