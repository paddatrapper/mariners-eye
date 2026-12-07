import { describe, it, expect, vi } from "vitest";
import { steerAlongRoute, WAYPOINT_ARRIVAL_NM } from "../routes";
import { SimulationEngine } from "../SimulationEngine";
import type { RadarScenario, RadarTrack, Vector2D } from "../types";

function routeTrack(position: Vector2D, routeIndex: number): RadarTrack {
  return {
    id: "ferry",
    type: "vessel",
    name: "Ferry",
    position,
    speed: 12,
    heading: 0,
    cog: 0,
    sog: 12,
    targetSpeed: 12,
    targetHeading: 0,
    maxSpeed: 40,
    maxAcceleration: 5,
    maxTurnRate: 10,
    route: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
    ],
    routeIndex,
  };
}

describe("steerAlongRoute", () => {
  it("should order the heading to the next waypoint", () => {
    const track = routeTrack({ x: 0, y: 0 }, 1);

    steerAlongRoute(track);
    expect(track.targetHeading).toBeCloseTo(90, 6);
    expect(track.routeIndex).toBe(1);
  });

  it("should go to the waypoint after it when the track is near the waypoint", () => {
    const track = routeTrack({ x: 1 - WAYPOINT_ARRIVAL_NM / 2, y: 0 }, 1);

    steerAlongRoute(track);
    expect(track.routeIndex).toBe(2);
    expect(track.targetHeading).toBeCloseTo(3, 0);
  });

  it("should go to the first waypoint again after the last one", () => {
    const track = routeTrack({ x: 1, y: 1 }, 2);

    steerAlongRoute(track);
    expect(track.routeIndex).toBe(0);
    expect(track.targetHeading).toBeCloseTo(225, 6);
  });

  it("should not change a track without a route", () => {
    const track = { ...routeTrack({ x: 0, y: 0 }, 0), route: undefined };

    steerAlongRoute(track);
    expect(track.targetHeading).toBe(0);
  });

  it("should make the engine move a vessel round its route", () => {
    vi.useFakeTimers();
    const scenario: RadarScenario = {
      id: "route",
      name: "Route",
      datum: { lat: 50.8, lon: -1.3 },
      landmasses: [],
      tracks: [{ ...routeTrack({ x: 0, y: 0 }, 1), heading: 90 }],
    };
    const engine = new SimulationEngine(scenario);
    let ferry: RadarTrack | undefined;
    engine.onUpdate((tracks) => (ferry = tracks[0]));

    engine.start();
    // At 12 kn, 1 NM takes 300 s.
    vi.advanceTimersByTime(400_000);
    engine.stop();
    vi.useRealTimers();

    expect(ferry!.position.x).toBeGreaterThan(0.8);
    expect(ferry!.position.y).toBeGreaterThan(0.2);
    expect(ferry!.targetHeading).toBeCloseTo(0, -1);
  });
});
