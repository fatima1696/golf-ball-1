import type React from "react";
import type { SceneProps } from "../lib/types";
import { GolfHook, GolfSmooth, GolfStir, GolfWake, GolfSpin, GolfClose } from "./GolfScenes";

/** Names used in the plan's `component` field. */
export const SCENE_REGISTRY: Record<string, React.FC<SceneProps>> = {
  GolfHook, GolfSmooth, GolfStir, GolfWake, GolfSpin, GolfClose,
};
