import { beforeEach, describe, it, expect } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useDisplayStore } from "../display";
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
});
