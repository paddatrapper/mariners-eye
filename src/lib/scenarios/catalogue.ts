import type { Chart } from "@/lib/chart/types";
import { scenarioFileSchema, type ScenarioFile } from "./schema";

export const DEFAULT_SCENARIO_ID = "free-run";

/**
 * Gives the scenario files that are correct and that use a known chart,
 * sorted by name. It logs an error for each file that it cannot use. When two
 * files have the same id, it uses only the first file.
 */
export function readScenarioFiles(
  files: Record<string, unknown>,
  chartIds: string[],
): ScenarioFile[] {
  const scenarios: ScenarioFile[] = [];
  const paths = new Map<string, string>();
  for (const [path, content] of Object.entries(files)) {
    const result = scenarioFileSchema.safeParse(content);
    if (!result.success) {
      console.error(`Scenario ${path} is not correct:`, result.error.issues);
    } else if (!chartIds.includes(result.data.chart)) {
      console.error(
        `Scenario ${path} uses the unknown chart "${result.data.chart}".`,
      );
    } else if (paths.has(result.data.id)) {
      const earlier = paths.get(result.data.id);
      console.error(
        `Scenario ${path} has the id "${result.data.id}". ${earlier} has the same id.`,
      );
    } else {
      paths.set(result.data.id, path);
      scenarios.push(result.data);
    }
  }
  return scenarios.sort((a, b) => a.name.localeCompare(b.name));
}

const CHART_FOLDER = "/src/data/charts/";

const chartLoaders = import.meta.glob<Chart>("/src/data/charts/*.json", {
  import: "default",
});

/** The chart id is the name of the chart file without ".json". */
export const chartIds: string[] = Object.keys(chartLoaders).map((path) =>
  path.slice(CHART_FOLDER.length, -".json".length),
);

/**
 * Loads a chart when it is necessary. Each chart is a separate file in the
 * build, so the app does not download charts that it does not use.
 */
export async function loadChart(id: string): Promise<Chart | undefined> {
  return chartLoaders[`${CHART_FOLDER}${id}.json`]?.();
}

export const scenarioFiles: ScenarioFile[] = readScenarioFiles(
  import.meta.glob("/src/data/scenarios/*.json", {
    eager: true,
    import: "default",
  }),
  chartIds,
);
