# Why golf balls have dimples: complete Remotion + Three.js project

This is now a **self-contained project**: push it to an empty GitHub repo and run the workflow.

## Run it
- **GitHub:** copy `github-workflows/render-golf-video.yml` to `.github/workflows/`, then Actions -> Render golf ball video.
  First run `frames: 0-150`, then `600-750`, then `all`.
- **Locally:** `npm install`, `npm run data`, `npm start` (Remotion Studio), `npm run render`.
- **Tests (no browser):** `npm test`.

## What was added to make it standalone
`package.json` (Remotion 4.0.200 packages pinned to one version, three 0.160, fiber 8.15), `tsconfig.json`, `remotion.config.ts`,
`src/index.ts`, `src/Root.tsx` (composition id `GolfBall`, 720x1280, 30 fps), `src/Short.tsx`, `src/three/ThreeStage.tsx`,
`src/lib/{camera,resolve,captions,types}.ts`, `src/components/{Overlays,Captions,SoundTrack}.tsx`, `src/theme.ts`,
`src/scenes/registry.ts`, `scripts/{build-script-json,retime,tts-elevenlabs}.mjs`, `scripts/make_music.py`, and generated
`public/sfx/*.wav`, `public/music/bed.mp3`, `src/data/script.json` (timing estimated until a voice exists).

Known simplifications: scene transitions are all cross-fades (`xfStyle` in the plan is ignored); the music bed is a simple synth pad.



## Files
| Path | What it is |
|---|---|
| `script.txt` | the 10-sentence narration, exactly as given |
| `src/data/golfball.plan.json` | meta, 6 scenes, 7 overlays (title, two `2×` numbers, four pills) |
| `src/lib/motion.ts` | `overshoot`, `stagger`, `idleBob`, `pulse`, `shake`, `hash` (pure) |
| `src/lib/events.ts` | motion events -> sound cues, plus the density audit (pure) |
| `src/lib/golf.ts` | the aerodynamics model that draws the picture (pure) |
| `src/lib/golfEvents.ts` | beat times per scene and the events built from them (pure) |
| `src/lib/golfPlan.ts` | sentences, scene map, first-guess timing (pure) |
| `src/three/GolfParts.tsx`, `src/three/FlowField.tsx` | Particles, GolfBall, Arrow, WakeBubble, FlightWorld, FlowField |
| `src/components/GolfFx.tsx` | Backdrop, Vignette, Flash |
| `src/scenes/GolfScenes.tsx` | GolfHook, GolfSmooth, GolfStir, GolfWake, GolfSpin, GolfClose |
| `scripts/selftest-golf.ts` | 60+ checks incl. density audit: `npx tsx scripts/selftest-golf.ts` |
| `scripts/make_sfx_variants.py` | synthesises 10 cue types x 3 variants into `public/sfx/` |
| `scripts/make-cues-golf.ts` | writes the `sfx` list from scene events after re-timing |

## Notes on the Three.js scenes

## What is in the picture (all from `lib/golf.ts`, all tested)
- Dimpled flight range is exactly 2x the smooth one (10 vs 20 units).
- Separation moves from 80 deg to 120 deg round the ball; wake half-width goes 1.5R -> 0.75R; drag coefficient 0.5 -> 0.25 (stylised round numbers, never shown as text).
- Flow runs down the screen (portrait framing): the ball moves up, drag points down.

## Not verified
The 3D scenes have **not been rendered**. Logic, timing, sound cues and TypeScript (against stand-in declarations) are checked; the first real look is the GitHub test render.
