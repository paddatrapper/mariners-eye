import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config.ts";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: "jsdom",
      // Let Vite process the CSS files that Vuetify imports.
      server: { deps: { inline: ["vuetify"] } },
      setupFiles: ["src/test-utils/setup.ts"],
    },
  }),
);
