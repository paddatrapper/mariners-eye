import { describe, expect, it } from "vitest";
import { helmOrderForKey } from "../helm";
import type { RadarTrack } from "../types";

const ownShip = {
  targetHeading: 90,
  targetSpeed: 10,
} as RadarTrack;

describe("helmOrderForKey", () => {
  it.each([
    ["ArrowLeft", false, { heading: 89 }],
    ["KeyA", false, { heading: 89 }],
    ["ArrowRight", false, { heading: 91 }],
    ["KeyD", false, { heading: 91 }],
    ["ArrowLeft", true, { heading: 80 }],
    ["KeyD", true, { heading: 100 }],
    ["ArrowUp", false, { speed: 11 }],
    ["KeyW", false, { speed: 11 }],
    ["ArrowDown", false, { speed: 9 }],
    ["KeyS", false, { speed: 9 }],
    ["KeyW", true, { speed: 15 }],
    ["ArrowDown", true, { speed: 5 }],
  ])("should map %s (Shift: %s) to %o", (code, shiftKey, order) => {
    expect(helmOrderForKey(code, shiftKey, ownShip)).toEqual(order);
  });

  it("should wrap the heading at north", () => {
    const northbound = { ...ownShip, targetHeading: 355 };
    expect(helmOrderForKey("KeyD", true, northbound)).toEqual({ heading: 5 });
    const nearNorth = { ...ownShip, targetHeading: 5 };
    expect(helmOrderForKey("KeyA", true, nearNorth)).toEqual({ heading: 355 });
  });

  it("should not order a speed below 0", () => {
    const slow = { ...ownShip, targetSpeed: 2 };
    expect(helmOrderForKey("KeyS", true, slow)).toEqual({ speed: 0 });
  });

  it("should ignore other keys", () => {
    expect(helmOrderForKey("KeyQ", false, ownShip)).toBeNull();
    expect(helmOrderForKey("Space", false, ownShip)).toBeNull();
  });
});
