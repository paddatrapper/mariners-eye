import { beforeEach, describe, it, expect } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useDisplayStore } from "../display";
import { useMarkersStore } from "../markers";
import { useRadarStore } from "../radar";
import { demoScenario } from "@/test-utils/demoScenario";
import { RANGE_SCALES } from "@/lib/radar-engine/rangeScales";

describe("display store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("should start at 1.5 NM", () => {
    expect(useDisplayStore().range).toBe(1.5);
  });

  it("should stop at the largest range", () => {
    const display = useDisplayStore();
    for (let i = 0; i < RANGE_SCALES.length + 2; i++) display.rangeUp();
    expect(display.range).toBe(12);
  });

  it("should stop at the smallest range", () => {
    const display = useDisplayStore();
    for (let i = 0; i < RANGE_SCALES.length + 2; i++) display.rangeDown();
    expect(display.range).toBe(0.125);
  });

  it("should keep the EBL and PIL true directions when the orientation changes", () => {
    // The demo lifeboat heads 090.
    useRadarStore().tracks = [demoScenario.tracks[0]];
    const markers = useMarkersStore();
    markers.values.ebl1 = 333;
    markers.pils.pil1 = { angle: 0, offset: 0.375 };
    const display = useDisplayStore();

    display.toggleOrientation();
    expect(display.orientation).toBe("N-UP");
    expect(markers.values.ebl1).toBeCloseTo(63);
    expect(markers.pils.pil1?.angle).toBeCloseTo(90);
    expect(markers.pils.pil1?.offset).toBe(0.375);

    display.toggleOrientation();
    expect(display.orientation).toBe("H-UP");
    expect(markers.values.ebl1).toBeCloseTo(333);
    expect(markers.pils.pil1?.angle).toBeCloseTo(0);
  });
});
