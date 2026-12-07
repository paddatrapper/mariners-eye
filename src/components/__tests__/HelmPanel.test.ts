import { afterEach, describe, expect, it } from "vitest";
import type { VueWrapper } from "@vue/test-utils";
import HelmPanel from "../HelmPanel.vue";
import { demoScenario } from "@/lib/scenarios/demo";
import { useRadarStore } from "@/stores/radar";
import { mountWithPlugins } from "@/test-utils/mount";

// The demo lifeboat: heading 090, 10 kn.
const lifeboat = demoScenario.tracks[0];

let wrapper: VueWrapper | undefined;

function mountPanel() {
  wrapper = mountWithPlugins(HelmPanel, {
    props: { width: 220 },
    attachTo: document.body,
    initialState: {
      radar: { tracks: [{ ...lifeboat, targetHeading: 100, heading: 95 }] },
    },
  });
  return wrapper;
}

function pressKey(target: EventTarget, code: string) {
  target.dispatchEvent(
    new KeyboardEvent("keydown", { code, bubbles: true, cancelable: true }),
  );
}

describe("HelmPanel", () => {
  afterEach(() => {
    wrapper?.unmount();
    wrapper = undefined;
  });

  it("should show the ordered and actual heading and speed", () => {
    const panel = mountPanel();

    expect(panel.find('[data-test="heading-ordered"]').text()).toBe("100°T");
    expect(panel.find('[data-test="heading-actual"]').text()).toBe("095°T");
    expect(panel.find('[data-test="speed-ordered"]').text()).toBe("10.0 kn");
    expect(panel.find('[data-test="speed-actual"]').text()).toBe("10.0 kn");
  });

  it("should order a heading change from the step buttons", async () => {
    const panel = mountPanel();

    await panel.find('[data-test="heading-step-10"]').trigger("click");
    expect(useRadarStore().orderOwnShip).toHaveBeenLastCalledWith({
      heading: 110,
    });
  });

  it("should order a typed speed on Enter", async () => {
    const panel = mountPanel();
    const input = panel.find('[data-test="speed-input"] input');

    await input.setValue("22");
    await input.trigger("keydown", { key: "Enter" });
    expect(useRadarStore().orderOwnShip).toHaveBeenLastCalledWith({
      speed: 22,
    });
  });

  it("should steer with the arrow keys and WASD", () => {
    mountPanel();
    const radar = useRadarStore();

    pressKey(window, "ArrowRight");
    expect(radar.orderOwnShip).toHaveBeenLastCalledWith({ heading: 101 });
    pressKey(window, "KeyW");
    expect(radar.orderOwnShip).toHaveBeenLastCalledWith({ speed: 11 });
  });

  it("should not steer while the trainee types in a field", () => {
    const panel = mountPanel();
    const input = panel.find('[data-test="heading-input"] input');

    pressKey(input.element, "ArrowRight");
    pressKey(input.element, "KeyD");
    expect(useRadarStore().orderOwnShip).not.toHaveBeenCalled();
  });
});
