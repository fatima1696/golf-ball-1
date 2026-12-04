// Script, scene map and a first-guess timing (words / 3.05 per second), shared by tests and cue generation.
export const SENTENCES = [
  "A golf ball with dimples flies about twice as far as a smooth one.",
  "A smooth ball leaves a wide, messy wake of air behind it.",
  "That wake pulls the ball backward. This is drag.",
  "Dimples stir the thin layer of air touching the ball.",
  "This stirred air clings to the surface for longer.",
  "It wraps further around the back of the ball.",
  "So the wake behind the ball becomes narrow.",
  "A narrow wake means less drag.",
  "Dimples also help a spinning ball stay in the air.",
  "Same ball, same hit, twice the distance.",
];
export const SCENES: { id: string; sentences: [number, number] }[] = [
  { id: "hook", sentences: [0, 0] },
  { id: "smooth", sentences: [1, 2] },
  { id: "stir", sentences: [3, 4] },
  { id: "wake", sentences: [5, 7] },
  { id: "spin", sentences: [8, 8] },
  { id: "close", sentences: [9, 9] },
];
export const WPS = 3.05, GAP = 0.35, START = 0.2, TAIL = 0.6;

export function estimateTimes(sentences = SENTENCES): { starts: number[]; total: number } {
  const starts: number[] = [];
  let t = START;
  for (const s of sentences) { starts.push(t); t += s.split(/\s+/).length / WPS + GAP; }
  return { starts, total: t + TAIL };
}

export type Span = { id: string; from: number; to: number; marks: number[]; len: number };
/** Scene spans + scene-local marks (start of each of the scene's sentences). */
export function sceneSpans(starts: number[], total: number): Span[] {
  return SCENES.map((s, n) => {
    const from = n === 0 ? 0 : starts[s.sentences[0]];
    const next = SCENES[n + 1];
    const to = next ? starts[next.sentences[0]] : total;
    const marks: number[] = [];
    for (let k = s.sentences[0]; k <= s.sentences[1]; k++) marks.push(starts[k] - from);
    return { id: s.id, from, to, marks, len: to - from };
  });
}
