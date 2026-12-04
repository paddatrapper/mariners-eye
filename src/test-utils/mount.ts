import { mount, type ComponentMountingOptions } from "@vue/test-utils";
import { createTestingPinia, type TestingOptions } from "@pinia/testing";
import { vi } from "vitest";
import { createVuetify } from "vuetify";
import type { Component } from "vue";

type PiniaOptions = Pick<TestingOptions, "initialState" | "stubActions">;

/**
 * Mounts a component with Vuetify and a new testing Pinia. Store actions are
 * spies. Set stubActions to false to run the real actions.
 */
export function mountWithPlugins<T extends Component>(
  component: T,
  {
    initialState,
    stubActions,
    ...options
  }: ComponentMountingOptions<T> & PiniaOptions = {},
) {
  const pinia = createTestingPinia({
    createSpy: vi.fn,
    initialState,
    stubActions,
  });
  return mount(component, {
    ...options,
    global: {
      ...options.global,
      plugins: [...(options.global?.plugins ?? []), createVuetify(), pinia],
    },
  });
}
