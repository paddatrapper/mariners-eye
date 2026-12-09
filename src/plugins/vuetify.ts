/**
 * plugins/vuetify.ts
 *
 * Framework documentation: https://vuetifyjs.com`
 */

// Styles
import "vuetify/styles";

// Composables
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";
import { mdiGithub, mdiMenuDown, mdiMenuUp } from "@mdi/js";

// https://vuetifyjs.com/en/introduction/why-vuetify/#feature-guides
export default createVuetify({
  icons: {
    defaultSet: "mdi",
    aliases: {
      ...aliases,
      github: mdiGithub,
      menuDown: mdiMenuDown,
      menuUp: mdiMenuUp,
    },
    sets: { mdi },
  },
  theme: {
    defaultTheme: "dark",
  },
});
