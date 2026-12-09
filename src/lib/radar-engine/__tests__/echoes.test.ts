import { describe, it, expect } from "vitest";
import {
  computeEchoes,
  LAND_RAY_STEP_DEG,
  TARGET_BEAM_WIDTH_DEG,
} from "../echoes";
import type { Landmass, RadarTrack, Vector2D } from "../types";

function trackAt(id: string, position: Vector2D): RadarTrack {
  return {
    id,
    type: id === "own" ? "own-ship" : "vessel",
    name: id,
    position,
    speed: 0,
    heading: 0,
    cog: 0,
    sog: 0,
    targetSpeed: 0,
    targetHeading: 0,
    maxSpeed: 0,
    maxAcceleration: 0,
    maxTurnRate: 0,
  };
}

const ownShip = trackAt("own", { x: 0, y: 0 });

// Land 2 NM north of own ship, 2 NM wide.
const northLand: Landmass = {
  id: "north",
  name: "North",
  closed: true,
  points: [
    { x: -1, y: 2 },
    { x: 1, y: 2 },
    { x: 1, y: 3 },
    { x: -1, y: 3 },
  ],
};

const landEchoes = (echoes: ReturnType<typeof computeEchoes>) =>
  echoes.filter((e) => e.width === LAND_RAY_STEP_DEG);
const targetEchoes = (echoes: ReturnType<typeof computeEchoes>) =>
  echoes.filter((e) => e.width === TARGET_BEAM_WIDTH_DEG);

describe("computeEchoes", () => {
  it("should show the near coast of land ahead at the correct range", () => {
    const echoes = landEchoes(computeEchoes(ownShip, [], [northLand], 3));

    const ahead = echoes.find((e) => e.bearing === 0);
    expect(ahead?.near).toBeCloseTo(2, 5);
    expect(echoes.find((e) => e.bearing === 90)).toBeUndefined();
    expect(echoes.every((e) => e.bearing <= 27 || e.bearing >= 333)).toBe(true);
  });

  it("should hide a target behind land", () => {
    const hidden = trackAt("hidden", { x: 0, y: 4 });
    const echoes = computeEchoes(ownShip, [hidden], [northLand], 6);

    expect(targetEchoes(echoes)).toHaveLength(0);
  });

  it("should show a target in open water at its range and bearing", () => {
    const target = trackAt("target", { x: 2, y: -2 });
    const echoes = targetEchoes(
      computeEchoes(ownShip, [ownShip, target], [northLand], 6),
    );

    expect(echoes).toHaveLength(1);
    expect(echoes[0].bearing).toBeCloseTo(135, 5);
    expect((echoes[0].near + echoes[0].far) / 2).toBeCloseTo(
      Math.hypot(2, 2),
      5,
    );
  });

  it("should not join the ends of an open coastline", () => {
    // A bay that is open to the west.
    const bay: Landmass = {
      id: "bay",
      name: "Bay",
      closed: false,
      points: [
        { x: -1, y: 2 },
        { x: 1, y: 2 },
        { x: 1, y: -2 },
        { x: -1, y: -2 },
      ],
    };
    const bearingsWithLand = (land: Landmass) =>
      landEchoes(computeEchoes(ownShip, [], [land], 3)).map((e) => e.bearing);

    expect(bearingsWithLand(bay)).toContain(90);
    expect(bearingsWithLand(bay)).not.toContain(270);
    expect(bearingsWithLand({ ...bay, closed: true })).toContain(270);
  });

  it("should show land and targets behind a structure, but not a structure behind land", () => {
    const pontoon: Landmass = {
      id: "pontoon",
      name: "Pontoon",
      kind: "structure",
      closed: false,
      points: [
        { x: -0.5, y: 1 },
        { x: 0.5, y: 1 },
      ],
    };
    const pierBehindLand: Landmass = {
      ...pontoon,
      id: "pier",
      points: [
        { x: -0.5, y: 4 },
        { x: 0.5, y: 4 },
      ],
    };
    const target = trackAt("target", { x: 0, y: 1.5 });
    const echoes = computeEchoes(
      ownShip,
      [target],
      [pontoon, northLand, pierBehindLand],
      6,
    );

    const ahead = landEchoes(echoes)
      .filter((e) => e.bearing === 0)
      .map((e) => e.near);
    expect(ahead).toHaveLength(2);
    expect(ahead).toEqual(
      expect.arrayContaining([expect.closeTo(1, 5), expect.closeTo(2, 5)]),
    );
    expect(targetEchoes(echoes)).toHaveLength(1);
  });

  it("should not show echoes past the selected range", () => {
    const target = trackAt("target", { x: 2, y: -2 });
    const echoes = computeEchoes(ownShip, [target], [northLand], 1.5);

    expect(echoes).toHaveLength(0);
  });

  it("should not show a target in the corner past the selected range", () => {
    const corner = trackAt("corner", { x: 1.4, y: -1.4 });
    const inside = trackAt("inside", { x: 1, y: -1 });
    const echoes = computeEchoes(ownShip, [corner, inside], [], 1.5);

    expect(echoes).toHaveLength(1);
    expect(echoes[0].near).toBeLessThan(Math.SQRT2);
  });
});
