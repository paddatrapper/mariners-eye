# AGENTS.md

Mariner's Eye is a web app that simulates the radar of a navigation system. It is a training tool. Crew use it to practise radar navigation when they are not on the boat.

The simulation does not have to model radar physics or vessel motion in the water exactly. It must be sufficiently realistic for training. Do not add physical accuracy that does not help the crew to practise.

The app uses Vue 3, Vuetify 4, Pinia 3, Vue Router 5 and Vite 8. Refer to `package.json` for exact versions.

## Setup

- Use Node.js 26. CI and the `Dockerfile` use this version. `.node-version` gives this version to Node.js version managers (for example `fnm`). The component tests need jsdom, and jsdom does not start on Node.js 20 or earlier.
- Use Yarn 4 through Corepack: `corepack enable`, then `yarn install --immutable`.

## Commands

| Task                   | Command                      | Notes                                                                                                                                                  |
| ---------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Dev server             | `yarn dev`                   | Opens at http://localhost:3000.                                                                                                                        |
| Unit tests             | `yarn test:unit --run`       | Always add `--run`. Without it, Vitest stays in watch mode and does not stop. To run one file, add a pattern: `yarn test:unit SimulationEngine --run`. |
| Type check             | `yarn type-check`            | Also checks the test files.                                                                                                                            |
| Lint                   | `yarn lint`                  | Runs `eslint --fix`. It changes files.                                                                                                                 |
| Lint check             | `yarn lint:check`            | Runs `eslint` without changes. Fails on errors and on warnings. CI uses this.                                                                          |
| Format and file checks | `pre-commit run --all-files` | Runs prettier, codespell and the file checks. Prettier is not a project dependency.                                                                    |
| Production build       | `yarn build`                 | Runs the type check and `vite build` at the same time. Output goes to `dist/`.                                                                         |
| Chart data             | `yarn chart:fetch`           | Gets the chart from OpenStreetMap again and writes `src/data/charts/calshot.json`. Run it only when the chart must change. CI does not run it.         |

Before you finish a change, run the same checks as CI, in this order:

    yarn install --immutable && yarn type-check && yarn lint:check && yarn test:unit --run && yarn build-only

## Project layout

- `src/pages/`: Routes. Each file is one route. Vue Router makes the routes from the file names. Do not add routes by hand in `src/router/`.
- `src/layouts/`: Page layouts. `default.vue` applies to all pages.
- `src/components/`: UI components. They register automatically. Do not import them by hand.
- `src/composables/`: Shared composition functions (`useXxx`).
- `src/stores/`: Pinia stores.
- `src/lib/`: Logic that does not use Vue. Put the tests for a folder in its `__tests__/*.test.ts`.
  - `radar-engine/`: The simulation and the radar picture logic.
  - `chart/`: Changes OpenStreetMap data into a chart. `scripts/fetch-chart.ts` runs this code in Node.js, so these files use relative imports with the `.ts` extension, and not the `@` alias.
  - `scenarios/`: The scenario file format (`schema.ts`), the list of scenarios and the conversion to a simulation scenario.
- `src/data/charts/`: Chart files. The data is from OpenStreetMap (ODbL). Do not edit these files by hand. The file name is the chart id. The app loads a chart only when a scenario uses it.
- `src/data/scenarios/`: Scenario files. Each JSON file is one exercise. The app finds new files automatically.
- `scripts/`: Scripts that you run by hand.
- `src/plugins/`: Vue plugin setup, for example Vuetify.
- `src/styles/`: Global SCSS. `settings.scss` sets Vuetify variables.

The `@` alias points to `src/`.

The APIs from `vue` and `vue-router`, and `defineStore` and `storeToRefs` from `pinia`, import automatically. Do not add import lines for them.

## Tests

- Vitest runs all tests in jsdom (`vitest.config.ts`).
- Put the tests for a folder in its `__tests__/` folder, for example `src/components/__tests__/Radar.test.ts`.
- Mount components with `mountWithPlugins` from `src/test-utils/mount.ts`. It adds Vuetify and a new testing Pinia for each test.
- Store actions are spies by default. Set `stubActions: false` when the test needs the real actions. Use `initialState` to set store state before the component mounts.
- jsdom does not lay out the page. All elements have a size of 0 at position (0, 0). Do not test the layout in component tests.

## Generated files

Vite makes these files again each time `yarn dev` or `yarn build` runs. Do not edit them by hand. Commit the changes that Vite makes to them.

- `src/auto-imports.d.ts`
- `src/components.d.ts`
- `src/route-map.d.ts`
- `.eslintrc-auto-import.json`

## Dependency resolutions

`resolutions` in `package.json` replaces a vulnerable transitive dependency when no upstream release fixes it. Remove an entry when its parent package uses a fixed version.

- `js-beautify/glob`: `js-beautify` 2.0.3 needs `glob@^13`. No 13.x release fixes the glob advisories. Only the `js-beautify` CLI uses glob. `@vue/test-utils` does not use the CLI.
- `editorconfig/minimatch`: `editorconfig` 3.0.2 (through `js-beautify`) needs `minimatch@^10`. No 10.x release fixes the minimatch advisories. Only the `js-beautify` CLI uses `editorconfig`.

## CI and deployment

- `.github/workflows/test-and-build.yml` runs the checks above on each pull request to `main` and on each push to `main`. Only on a push to `main` does it then build the `Dockerfile` and push the image to GHCR.
- The image is nginx. It runs as a user that is not root and listens on port 8080. It serves the static files from `dist/`. `nginx/default.conf` is the server configuration. It compresses text files with gzip.
- `nginx/security-headers.conf` sets the security headers, for example the Content Security Policy. If a `location` block has an `add_header`, nginx does not send the headers from the `server` block. Thus each `location` block that has an `add_header` must also `include` this file.
