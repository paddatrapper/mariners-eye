import { afterEach, describe, it, expect, vi } from "vitest";
import { SimulationEngine } from "../SimulationEngine";
import type { RadarScenario, RadarTrack } from "../types";

const mockScenario: RadarScenario = {
  id: "test-solent",
  name: "Solent Exercise",
  datum: { lat: 50.8, lon: -1.0 },
  landmasses: [
    {
      id: "isle-of-wight-close",
      name: "Close Island",
      closed: true,
      points: [
        { x: 1, y: 1 },
        { x: 3, y: 1 },
        { x: 3, y: 3 },
        { x: 1, y: 3 },
      ],
    },
    {
      id: "france-far",
      name: "Far Continent",
      closed: true,
      points: [
        { x: 30, y: 30 },
        { x: 32, y: 30 },
        { x: 32, y: 32 },
        { x: 30, y: 32 },
      ],
    },
  ],
  tracks: [
    {
      id: "atlantic-85",
      type: "own-ship",
      name: "Lifeboat",
      position: { x: 0, y: 0 },
      speed: 25,
      heading: 90,
      cog: 90,
      sog: 25,
      targetSpeed: 25,
      targetHeading: 90,
      maxSpeed: 40,
      maxAcceleration: 5, // knots per second
      maxTurnRate: 10, // degrees per second
    },
  ],
};

describe("SimulationEngine Kinematics", () => {
  it("should advance the vessel accurately after 1 second (20 ticks)", () => {
    vi.useFakeTimers();
    const engine = new SimulationEngine(mockScenario);

    let updatedTracks: RadarTrack[] = [];
    engine.onUpdate((tracks) => {
      updatedTracks = tracks;
    });

    engine.start();
    vi.advanceTimersByTime(1000);
    engine.stop();

    const lifeboat = updatedTracks.find((t) => t.id === "atlantic-85");
    expect(lifeboat).toBeDefined();
    // At speed 25 knots, 1 second = 25 / 3600 NM.
    expect(lifeboat!.position.x).toBeCloseTo(25.0 / 3600, 5);
    expect(lifeboat!.position.y).toBeCloseTo(0, 5);

    vi.useRealTimers();
  });

  it("should ramp speed up and down according to acceleration constraints", () => {
    vi.useFakeTimers();

    // Create a scenario where initial speed is 0, target is 20 knots, max accel is 5 knots/s.
    const accelScenario = {
      ...mockScenario,
      tracks: [
        {
          ...mockScenario.tracks[0],
          speed: 0,
          targetSpeed: 20,
          maxAcceleration: 5,
        },
      ],
    };

    const engine = new SimulationEngine(accelScenario);
    let updatedTracks: RadarTrack[] = [];
    engine.onUpdate((tracks) => {
      updatedTracks = tracks;
    });

    engine.start();
    // Advance by 1 second. Max acceleration is 5 knots/s, so speed should reach exactly 5 knots.
    vi.advanceTimersByTime(1000);
    engine.stop();

    const lifeboat = updatedTracks.find((t) => t.id === "atlantic-85");
    expect(lifeboat!.speed).toBeCloseTo(5, 5);

    vi.useRealTimers();
  });

  it("should converge heading across compass boundaries using the shortest angular path", () => {
    vi.useFakeTimers();

    // Start heading 10, target heading 350. Turn rate is 10 deg/s.
    // Shortest path is turning left (counter-clockwise) by 20 degrees total.
    // In 1 second, it should turn exactly 10 degrees counter-clockwise (ending at 0).
    const turningScenario = {
      ...mockScenario,
      tracks: [
        {
          ...mockScenario.tracks[0],
          heading: 10,
          targetHeading: 350,
          maxTurnRate: 10,
        },
      ],
    };

    const engine = new SimulationEngine(turningScenario);
    let updatedTracks: RadarTrack[] = [];
    engine.onUpdate((tracks) => {
      updatedTracks = tracks;
    });

    engine.start();
    vi.advanceTimersByTime(1000);
    engine.stop();

    const lifeboat = updatedTracks.find((t) => t.id === "atlantic-85");
    expect(lifeboat!.heading).toBeCloseTo(0, 5);

    vi.useRealTimers();
  });

  it("should combine propulsion velocity and environmental tide to produce SOG & COG deviation", () => {
    vi.useFakeTimers();

    const staticScenario = {
      ...mockScenario,
      tracks: [
        {
          ...mockScenario.tracks[0],
          speed: 10, // Propelling East (heading 90) -> (10, 0)
          heading: 90,
          targetHeading: 90,
          targetSpeed: 10,
        },
      ],
    };

    const engine = new SimulationEngine(staticScenario);
    // Set environment drift: 10 knots North (0, 10)
    // Combined ground velocity should be (10, 10).
    // SOG = sqrt(10^2 + 10^2) = 14.14 knots.
    // COG = atan2(10, 10) = 45 degrees.
    engine.setDrift({ x: 0, y: 10 });

    let updatedTracks: RadarTrack[] = [];
    engine.onUpdate((tracks) => {
      updatedTracks = tracks;
    });

    engine.start();
    vi.advanceTimersByTime(50); // Just 1 tick to compute SOG/COG
    engine.stop();

    const lifeboat = updatedTracks.find((t) => t.id === "atlantic-85");
    expect(lifeboat!.sog).toBeCloseTo(Math.sqrt(200), 4);
    expect(lifeboat!.cog).toBeCloseTo(45, 4);

    vi.useRealTimers();
  });

  it("should filter landmasses using Axis-Aligned Bounding Box (AABB) intersection", () => {
    const engine = new SimulationEngine(mockScenario);

    // Island at {x: 2, y: 2} is within 12 NM. France at {x: 31, y: 31} is far outside.
    const activeLand = engine.getActiveLandmasses();

    expect(activeLand).toHaveLength(1);
    expect(activeLand[0].id).toBe("isle-of-wight-close");
  });

  it("should give only the landmasses near the selected range", () => {
    const engine = new SimulationEngine(mockScenario);

    expect(engine.getActiveLandmasses(0.5)).toHaveLength(0);
    expect(engine.getActiveLandmasses(1.5)).toHaveLength(1);
  });

  it("should split a long structure into parts of the same kind", () => {
    const longCoast = Array.from({ length: 200 }, (_, i) => ({
      x: -10 + i * 0.1,
      y: 0.5,
    }));
    const engine = new SimulationEngine({
      ...mockScenario,
      landmasses: [
        {
          id: "pier",
          name: "Pier",
          kind: "structure",
          closed: false,
          points: longCoast,
        },
      ],
    });

    const nearParts = engine.getActiveLandmasses(1);
    const allParts = engine.getActiveLandmasses(12);
    expect(nearParts.length).toBeGreaterThan(0);
    expect(nearParts.length).toBeLessThan(allParts.length);
    expect(allParts.every((part) => part.points.length <= 64)).toBe(true);
    expect(allParts.every((part) => part.kind === "structure")).toBe(true);
  });

  it("should use the tidal stream of the scenario", () => {
    const engine = new SimulationEngine({
      ...mockScenario,
      drift: { x: 1, y: 2 },
    });

    expect(engine.getDrift()).toEqual({ x: 1, y: 2 });
  });

  it("should keep buoys at their moored position when there is drift", () => {
    vi.useFakeTimers();

    const buoyScenario: RadarScenario = {
      ...mockScenario,
      tracks: [
        {
          ...mockScenario.tracks[0],
          id: "buoy-1",
          type: "buoy",
          position: { x: 2, y: 3 },
          speed: 0,
          targetSpeed: 0,
        },
      ],
    };

    const engine = new SimulationEngine(buoyScenario);
    engine.setDrift({ x: 3, y: 3 });

    let updatedTracks: RadarTrack[] = [];
    engine.onUpdate((tracks) => {
      updatedTracks = tracks;
    });

    engine.start();
    vi.advanceTimersByTime(1000);
    engine.stop();

    expect(updatedTracks).toEqual([]);
    expect(engine.getStaticTracks()[0].position).toEqual({ x: 2, y: 3 });

    vi.useRealTimers();
  });

  it("should keep a drifting vessel inside the 50 NM working area", () => {
    vi.useFakeTimers();

    const edgeScenario: RadarScenario = {
      ...mockScenario,
      tracks: [
        {
          ...mockScenario.tracks[0],
          position: { x: 49.999, y: 0 },
          speed: 40,
          targetSpeed: 40,
        },
      ],
    };

    const engine = new SimulationEngine(edgeScenario);
    engine.setDrift({ x: 5, y: 0 });

    let updatedTracks: RadarTrack[] = [];
    engine.onUpdate((tracks) => {
      updatedTracks = tracks;
    });

    engine.start();
    vi.advanceTimersByTime(10_000);
    engine.stop();

    const lifeboat = updatedTracks[0];
    expect(
      Math.hypot(lifeboat.position.x, lifeboat.position.y),
    ).toBeLessThanOrEqual(50);
    expect(lifeboat.speed).toBe(0);
    expect(lifeboat.sog).toBe(0);

    vi.useRealTimers();
  });

  describe("setOrders", () => {
    function runFor(engine: SimulationEngine, ms: number): RadarTrack[] {
      let updatedTracks: RadarTrack[] = [];
      engine.onUpdate((tracks) => {
        updatedTracks = tracks;
      });
      engine.start();
      vi.advanceTimersByTime(ms);
      engine.stop();
      return updatedTracks;
    }

    it("should normalise the heading and limit the speed", () => {
      vi.useFakeTimers();
      const engine = new SimulationEngine(mockScenario);

      engine.setOrders("atlantic-85", { heading: 370, speed: 99 });
      let lifeboat = runFor(engine, 50)[0];
      expect(lifeboat.targetHeading).toBe(10);
      expect(lifeboat.targetSpeed).toBe(40);

      engine.setOrders("atlantic-85", { speed: -5 });
      lifeboat = runFor(engine, 50)[0];
      expect(lifeboat.targetSpeed).toBe(0);
      expect(lifeboat.targetHeading).toBe(10);

      vi.useRealTimers();
    });

    it("should turn towards the ordered heading at the turn rate", () => {
      vi.useFakeTimers();
      const engine = new SimulationEngine(mockScenario);

      engine.setOrders("atlantic-85", { heading: 100 });
      expect(runFor(engine, 500)[0].heading).toBeCloseTo(95, 5);
      expect(runFor(engine, 1000)[0].heading).toBeCloseTo(100, 5);

      vi.useRealTimers();
    });

    it("should not give orders to buoys", () => {
      vi.useFakeTimers();
      const buoyScenario: RadarScenario = {
        ...mockScenario,
        tracks: [
          {
            ...mockScenario.tracks[0],
            id: "buoy-1",
            type: "buoy",
            speed: 0,
            targetSpeed: 0,
          },
        ],
      };
      const engine = new SimulationEngine(buoyScenario);

      engine.setOrders("buoy-1", { speed: 5 });
      runFor(engine, 50);
      expect(engine.getStaticTracks()[0].targetSpeed).toBe(0);

      vi.useRealTimers();
    });
  });

  describe("static tracks", () => {
    const buoy: RadarTrack = {
      ...mockScenario.tracks[0],
      id: "buoy-1",
      type: "buoy",
      speed: 0,
      targetSpeed: 0,
    };

    it("should give the buoys one time and only the moving tracks on each update", () => {
      vi.useFakeTimers();
      const engine = new SimulationEngine({
        ...mockScenario,
        tracks: [...mockScenario.tracks, buoy],
      });
      const updates: RadarTrack[][] = [];
      engine.onUpdate((tracks) => updates.push(tracks));

      engine.start();
      vi.advanceTimersByTime(100);
      engine.stop();

      expect(engine.getStaticTracks().map((t) => t.id)).toEqual(["buoy-1"]);
      expect(engine.getMovingTracks().map((t) => t.id)).toEqual([
        "atlantic-85",
      ]);
      expect(updates).toHaveLength(2);
      expect(updates.every((tracks) => tracks.length === 1)).toBe(true);
      expect(updates[0][0].id).toBe("atlantic-85");

      vi.useRealTimers();
    });

    it("should not change the scenario that it starts from", () => {
      const scenario = { ...mockScenario, tracks: [buoy] };
      const engine = new SimulationEngine(scenario);

      expect(engine.getStaticTracks()[0]).not.toBe(buoy);
      expect(engine.getStaticTracks()[0]).toEqual(buoy);
    });
  });

  describe("timing", () => {
    function lifeboatAfter(
      engine: SimulationEngine,
      run: () => void,
    ): RadarTrack {
      let updatedTracks: RadarTrack[] = [];
      engine.onUpdate((tracks) => {
        updatedTracks = tracks;
      });
      engine.start();
      run();
      engine.stop();
      return updatedTracks[0];
    }

    function setHidden(hidden: boolean) {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        get: () => hidden,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    }

    afterEach(() => {
      Reflect.deleteProperty(document, "hidden");
      vi.restoreAllMocks();
      vi.useRealTimers();
    });

    it("should move for the real time since the last step when the timer is late", () => {
      vi.useFakeTimers();
      const engine = new SimulationEngine(mockScenario);
      let now = 0;
      vi.spyOn(performance, "now").mockImplementation(() => now);

      const lifeboat = lifeboatAfter(engine, () => {
        for (let step = 0; step < 5; step++) {
          now += 200;
          vi.advanceTimersByTime(50);
        }
      });

      expect(lifeboat.position.x).toBeCloseTo(25.0 / 3600, 5);
    });

    it("should limit each step after a long pause", () => {
      vi.useFakeTimers();
      const engine = new SimulationEngine(mockScenario);
      let now = 0;
      vi.spyOn(performance, "now").mockImplementation(() => now);

      const lifeboat = lifeboatAfter(engine, () => {
        now += 60_000;
        vi.advanceTimersByTime(50);
      });

      expect(lifeboat.position.x).toBeCloseTo((25.0 / 3600) * 0.25, 5);
    });

    it("should pause while the page is hidden", () => {
      vi.useFakeTimers();
      const engine = new SimulationEngine(mockScenario);

      const lifeboat = lifeboatAfter(engine, () => {
        vi.advanceTimersByTime(500);
        setHidden(true);
        vi.advanceTimersByTime(60_000);
        setHidden(false);
        vi.advanceTimersByTime(500);
      });

      expect(lifeboat.position.x).toBeCloseTo(25.0 / 3600, 5);
    });

    it("should not start while the page is hidden", () => {
      vi.useFakeTimers();
      setHidden(true);
      const engine = new SimulationEngine(mockScenario);
      const onUpdate = vi.fn();
      engine.onUpdate(onUpdate);

      engine.start();
      vi.advanceTimersByTime(1000);
      engine.stop();
      setHidden(false);
      vi.advanceTimersByTime(1000);

      expect(onUpdate).not.toHaveBeenCalled();
    });
  });
});
