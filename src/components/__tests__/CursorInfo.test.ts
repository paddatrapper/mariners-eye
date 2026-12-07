import { describe, expect, it } from "vitest";
import CursorInfo from "../CursorInfo.vue";
import { demoScenario } from "@/test-utils/demoScenario";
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

  it("should show distance and bearing but no position when there is no GPS", async () => {
    const wrapper = mountWithPlugins(CursorInfo, { stubActions: false });
    const radar = useRadarStore();
    radar.initializeEngine({ ...demoScenario, gpsAvailable: false });
    const display = useDisplayStore();
    display.orientation = "N-UP";
    display.cursor = cursorHalfwayUp;
    display.setTransmitting(true);
    await nextTick();

    expect(readout(wrapper)).toEqual(["---", "---", "0.750 NM", "000°T"]);

    radar.revealPosition();
    await nextTick();
    expect(readout(wrapper)[0]).toBe("50°48.750'N");
  });
});
