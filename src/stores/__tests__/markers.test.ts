import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useMarkersStore } from "../markers";

const RANGE = 1.5;

describe("markers store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("should start VRM 1 at 40 % and VRM 2 at 60 % of the range", () => {
    const markers = useMarkersStore();
    markers.startAdjusting("vrm1", RANGE, 0);
    expect(markers.adjustingValue).toBeCloseTo(0.6);
    markers.startAdjusting("vrm2", RANGE, 0);
    expect(markers.adjustingValue).toBeCloseTo(0.9);
    expect(markers.adjusting).toBe("vrm2");
  });

  it("should start an EBL on the heading line", () => {
    const markers = useMarkersStore();
    markers.startAdjusting("ebl1", RANGE, 0);
    expect(markers.adjustingValue).toBe(0);
  });

  it("should move the marker from its start value and keep it on accept", () => {
    const markers = useMarkersStore();
    markers.startAdjusting("vrm1", RANGE, 0);
    markers.nudge(0, 20, 0.01, RANGE);
    markers.accept();
    expect(markers.values.vrm1).toBeCloseTo(0.8);
    expect(markers.adjusting).toBeNull();
    expect(markers.adjustingValue).toBeNull();
  });

  it("should adjust a set marker again from its value", () => {
    const markers = useMarkersStore();
    markers.startAdjusting("ebl1", RANGE, 0);
    markers.nudge(180, 0, 0.01, RANGE);
    markers.accept();
    markers.startAdjusting("ebl1", RANGE, 0);
    expect(markers.adjustingValue).toBeCloseTo(45);
  });

  it("should keep the old value when the adjustment is cancelled", () => {
    const markers = useMarkersStore();
    markers.startAdjusting("ebl1", RANGE, 0);
    markers.nudge(180, 0, 0.01, RANGE);
    markers.accept();
    markers.startAdjusting("ebl1", RANGE, 0);
    markers.nudge(40, 0, 0.01, RANGE);
    markers.cancel();
    expect(markers.values.ebl1).toBeCloseTo(45);
    expect(markers.adjusting).toBeNull();
  });

  it("should leave a new marker off when its first adjustment is cancelled", () => {
    const markers = useMarkersStore();
    markers.startAdjusting("vrm2", RANGE, 0);
    markers.cancel();
    expect(markers.values.vrm2).toBeNull();
  });

  it("should stop adjusting the first marker when a second one starts", () => {
    const markers = useMarkersStore();
    markers.startAdjusting("ebl1", RANGE, 0);
    markers.startAdjusting("ebl2", RANGE, 0);
    expect(markers.adjusting).toBe("ebl2");
    expect(markers.values.ebl1).toBeNull();
  });

  it("should turn a marker off", () => {
    const markers = useMarkersStore();
    markers.startAdjusting("ebl1", RANGE, 0);
    markers.accept();
    markers.turnOff("ebl1");
    expect(markers.values.ebl1).toBeNull();
  });

  it("should not move a PIL that is on when it is shown again", () => {
    const markers = useMarkersStore();
    markers.showPil("pil1", RANGE);
    markers.grabPil("pil1", "centre", 0);
    markers.updatePil({ angle: 0, offset: 1 });
    markers.releasePil();
    markers.showPil("pil1", 6);
    expect(markers.pils.pil1).toEqual({ angle: 0, offset: 1 });
  });

  it("should put a PIL back when the drag is cancelled", () => {
    const markers = useMarkersStore();
    markers.showPil("pil2", RANGE);
    markers.grabPil("pil2", "end", 0);
    markers.updatePil({ angle: 120, offset: 0.375 });
    markers.cancel();
    expect(markers.pils.pil2).toEqual({ angle: 90, offset: 0.375 });
    expect(markers.pilDrag).toBeNull();
  });

  it("should turn a PIL off", () => {
    const markers = useMarkersStore();
    markers.showPil("pil1", RANGE);
    markers.turnOffPil("pil1");
    expect(markers.pils.pil1).toBeNull();
  });

  it("should put a dragged PIL back before it changes the orientation", () => {
    const markers = useMarkersStore();
    markers.showPil("pil1", RANGE);
    markers.grabPil("pil1", "centre", 0);
    markers.updatePil({ angle: 0, offset: 1 });
    markers.keepTrueDirections(90, "H-UP", "N-UP");
    expect(markers.pilDrag).toBeNull();
    expect(markers.pils.pil1).toEqual({ angle: 90, offset: 0.375 });
  });
});
