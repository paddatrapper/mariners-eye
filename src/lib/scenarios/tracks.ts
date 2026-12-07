import type { RadarTrack, TrackType, Vector2D } from "@/lib/radar-engine/types";

export interface TrackSetup {
  id: string;
  type: TrackType;
  name: string;
  position: Vector2D;
  heading: number;
  speed: number;
  maxSpeed?: number;
  maxTurnRate?: number;
}

export const DEFAULT_MAX_SPEED = 40;
export const ATLANTIC_85_MAX_SPEED = 35;
export const DEFAULT_MAX_TURN_RATE = 10;

export function track({
  heading,
  speed,
  maxSpeed = DEFAULT_MAX_SPEED,
  maxTurnRate = DEFAULT_MAX_TURN_RATE,
  ...setup
}: TrackSetup): RadarTrack {
  return {
    ...setup,
    heading,
    cog: heading,
    targetHeading: heading,
    speed,
    sog: speed,
    targetSpeed: speed,
    maxSpeed,
    maxAcceleration: 5,
    maxTurnRate,
  };
}
