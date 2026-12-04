import { describe, expect, it } from "vitest";
import CursorInfo from "../CursorInfo.vue";
import { demoScenario } from "@/lib/scenarios/demo";
import { useDisplayStore } from "@/stores/display";
import { useRadarStore } from "@/stores/radar";
import { mountWithPlugins } from "@/test-utils/mount";

const cursorHalfwayUp = { displayBearing: 0, radiusFraction: 0.5 };

function readout(wrapper: ReturnType<typeof mountWithPlugins>): string[] {
  return wrapper.findAll("p").map((line) => line.text());
}

describe("CursorInfo", () => {
  it("should show no values in standby", () => {
    const wrapper = mountWithPlugins(CursorInfo, {
      initialState: {
        radar: { tracks: demoScenario.tracks },
        display: { transmitting: false, cursor: cursorHalfwayUp },
      },
    });

    expect(readout(wrapper)).toEqual(["---", "---", "---", "---"]);
  });

  it("should show latitude, longitude, distance and bearing when transmitting", async () => {
    const wrapper = mountWithPlugins(CursorInfo, { stubActions: false });
    const radar = useRadarStore();
    radar.initializeEngine(demoScenario);
    radar.tracks = demoScenario.tracks;
    const display = useDisplayStore();
    display.orientation = "N-UP";
    display.cursor = cursorHalfwayUp;
    display.setTransmitting(true);
    await nextTick();

    // Own ship is at the datum (50°48'N 001°00'W). The range is 1.5 NM.
    expect(readout(wrapper)).toEqual([
      "50°48.750'N",
      "001°00.000'W",
      "0.750 NM",
      "000°T",
    ]);
  });
});
