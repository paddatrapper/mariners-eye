import type {
  RadarScenario,
  RadarTrack,
  TrackType,
  Vector2D,
} from "@/lib/radar-engine/types";

interface TrackSetup {
  id: string;
  type: TrackType;
  name: string;
  position: Vector2D;
  heading: number;
  speed: number;
  maxSpeed?: number;
}

function track({
  heading,
  speed,
  maxSpeed = 40,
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
    maxTurnRate: 10,
  };
}

// Land shapes are approximate. They are not real coastline.
export const demoScenario: RadarScenario = {
  id: "demo",
  name: "Demo Exercise",
  datum: { lat: 50.8, lon: -1.0 },
  landmasses: [
    {
      id: "north-shore",
      name: "North Shore",
      polygon: [
        { x: -4, y: 1.2 },
        { x: -2.5, y: 1.0 },
        { x: -1.2, y: 1.3 },
        { x: 0, y: 1.1 },
        { x: 1.2, y: 1.5 },
        { x: 2.5, y: 1.3 },
        { x: 4, y: 1.6 },
        { x: 4, y: 4 },
        { x: -4, y: 4 },
      ],
    },
    {
      id: "small-island",
      name: "Small Island",
      polygon: [
        { x: 2.0, y: 0.4 },
        { x: 2.6, y: 0.3 },
        { x: 3.1, y: 0.5 },
        { x: 2.9, y: 0.9 },
        { x: 2.3, y: 0.9 },
      ],
    },
  ],
  tracks: [
    track({
      id: "atlantic-85",
      type: "own-ship",
      name: "Lifeboat",
      position: { x: 0, y: 0 },
      heading: 90,
      speed: 10,
      maxSpeed: 35, // Atlantic 85 top speed
    }),
    track({
      id: "east-cardinal",
      type: "buoy",
      name: "East Cardinal",
      position: { x: 1.0, y: 0.5 },
      heading: 0,
      speed: 0,
    }),
    track({
      id: "ferry",
      type: "vessel",
      name: "Ferry",
      position: { x: -1.0, y: -0.6 },
      heading: 80,
      speed: 12,
    }),
    track({
      id: "yacht",
      type: "vessel",
      name: "Yacht",
      position: { x: 1.5, y: -1.0 },
      heading: 270,
      speed: 5,
    }),
    track({
      id: "fishing-vessel",
      type: "vessel",
      name: "Fishing Vessel",
      position: { x: 3.6, y: 0.75 },
      heading: 0,
      speed: 2,
    }),
  ],
};
