import { describe, expect, it } from "vitest";
import TargetInfo from "../TargetInfo.vue";
import { mountWithPlugins } from "@/test-utils/mount";

describe("TargetInfo", () => {
  it("should show three placeholder columns and the units when there are no targets", () => {
    const wrapper = mountWithPlugins(TargetInfo);

    const rows = wrapper
      .findAll(".target-table tbody tr")
      .map((row) => row.findAll("th, td").map((cell) => cell.text()));

    expect(rows).toEqual([
      ["ID", "==", "==", "==", ""],
      ["STAT", "===", "===", "===", ""],
      ["BRG", "===", "===", "===", "°"],
      ["RNG", "=.===", "=.===", "=.===", "NM"],
      ["COG", "===", "===", "===", "°"],
      ["SOG", "==.=", "==.=", "==.=", "KT"],
      ["CPA", "==.=", "==.=", "==.=", "NM"],
      ["TCPA", "==.=", "==.=", "==.=", "MIN"],
      ["BCR", "==.=", "==.=", "==.=", "NM"],
      ["BCT", "==.=", "==.=", "==.=", "MIN"],
    ]);
  });
});
