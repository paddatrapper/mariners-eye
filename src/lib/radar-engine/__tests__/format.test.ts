import { describe, it, expect } from "vitest";
import { formatBearing, formatLatitude, formatLongitude } from "../format";

describe("position format", () => {
  it("should show degrees, decimal minutes and hemisphere", () => {
    expect(formatLatitude(50.8)).toBe("50°48.000'N");
    expect(formatLatitude(-33.5)).toBe("33°30.000'S");
    expect(formatLongitude(-1.0)).toBe("001°00.000'W");
    expect(formatLongitude(18.25)).toBe("018°15.000'E");
  });

  it("should carry rounded minutes into the degrees", () => {
    expect(formatLatitude(50.9999999)).toBe("51°00.000'N");
  });
});

describe("bearing format", () => {
  it("should show three whole degrees True", () => {
    expect(formatBearing(47.3)).toBe("047°T");
    expect(formatBearing(5.5)).toBe("006°T");
    expect(formatBearing(359.6)).toBe("000°T");
  });
});
