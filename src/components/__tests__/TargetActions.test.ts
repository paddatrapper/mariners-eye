import { describe, expect, it } from "vitest";
import TargetActions from "../TargetActions.vue";
import { demoScenario } from "@/test-utils/demoScenario";
import { useRadarStore } from "@/stores/radar";
import { mountWithPlugins } from "@/test-utils/mount";

function position(wrapper: ReturnType<typeof mountWithPlugins>): string {
  return wrapper.findAll("p.label-info")[2].text();
}

describe("TargetActions", () => {
  it("should show the own-ship position when there is GPS", async () => {
    const wrapper = mountWithPlugins(TargetActions, { stubActions: false });
    useRadarStore().initializeEngine(demoScenario);
    await nextTick();

    expect(position(wrapper)).toBe("50°48.000'N001°00.000'W");
  });

  it("should not show the own-ship position when there is no GPS", async () => {
    const wrapper = mountWithPlugins(TargetActions, { stubActions: false });
    useRadarStore().initializeEngine({ ...demoScenario, gpsAvailable: false });
    await nextTick();

    expect(position(wrapper)).toBe("------");
  });
});
