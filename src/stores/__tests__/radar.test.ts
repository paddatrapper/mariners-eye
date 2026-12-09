import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useMarkersStore } from "../markers";
import { useRadarStore } from "../radar";

describe("radar store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  afterEach(() => {
    useRadarStore().stopSimulation();
  });

  it("should load and start the selected scenario", async () => {
    const radar = useRadarStore();
    await radar.selectScenario("free-run");

    expect(radar.scenarioId).toBe("free-run");
    expect(radar.isRunning).toBe(true);
    expect(radar.ownShip?.type).toBe("own-ship");
    expect(radar.positionKnown).toBe(true);
  });

  it("should hide the position in a scenario without GPS until it is revealed", async () => {
    const radar = useRadarStore();
    await radar.selectScenario("position-fix");

    expect(radar.positionKnown).toBe(false);
    radar.revealPosition();
    expect(radar.positionKnown).toBe(true);
  });

  it("should turn off the markers when the scenario changes", async () => {
    const radar = useRadarStore();
    const markers = useMarkersStore();
    markers.showPil("pil1", 1.5);

    await radar.selectScenario("free-run");

    expect(markers.pils.pil1).toBeNull();
  });

  it("should not change the scenario for an unknown id", async () => {
    const radar = useRadarStore();
    await radar.selectScenario("unknown");

    expect(radar.scenarioId).toBeNull();
    expect(radar.engine).toBeNull();
  });

  it("should show that it loads until the chart is ready", async () => {
    const radar = useRadarStore();
    const selected = radar.selectScenario("free-run");

    expect(radar.loading).toBe(true);
    await selected;
    expect(radar.loading).toBe(false);
  });

  it("should start only the last scenario that the trainee selects", async () => {
    const radar = useRadarStore();
    const first = radar.selectScenario("free-run");
    const second = radar.selectScenario("position-fix");
    await Promise.all([first, second]);

    expect(radar.scenarioId).toBe("position-fix");
    expect(radar.gpsAvailable).toBe(false);
  });

  it("should keep the buoys out of the track updates", async () => {
    vi.useFakeTimers();
    const radar = useRadarStore();
    await radar.selectScenario("free-run");
    const staticTracks = radar.staticTracks;
    const firstTracks = radar.tracks;

    vi.advanceTimersByTime(100);

    expect(radar.tracks).not.toBe(firstTracks);

    expect(staticTracks.length).toBeGreaterThan(0);
    expect(staticTracks.every((t) => t.type === "buoy")).toBe(true);
    expect(radar.tracks.some((t) => t.type === "buoy")).toBe(false);
    expect(radar.ownShip?.type).toBe("own-ship");
    expect(radar.staticTracks).toBe(staticTracks);
    vi.useRealTimers();
  });
});
