import { z } from "zod";

const coordinate = z.object({ lat: z.number(), lon: z.number() });

const overpassElementSchema = z.object({
  type: z.enum(["node", "way", "relation"]),
  id: z.number().int(),
  lat: z.number().optional(),
  lon: z.number().optional(),
  nodes: z.array(z.number().int()).optional(),
  geometry: z.array(coordinate).optional(),
  members: z
    .array(
      z.object({ type: z.string(), ref: z.number().int(), role: z.string() }),
    )
    .optional(),
  tags: z.record(z.string(), z.string()).optional(),
});

const overpassResponseSchema = z.object({
  elements: z.array(overpassElementSchema),
  remark: z.string().optional(),
});

export type OverpassElement = z.infer<typeof overpassElementSchema>;
export type OverpassResponse = Pick<
  z.infer<typeof overpassResponseSchema>,
  "elements"
>;

/**
 * Makes sure that the data from Overpass has the form that the chart
 * conversion uses. Overpass gives a remark when the query stopped before it
 * was complete, for example after a timeout. Then the elements are not
 * complete, so this function also stops.
 */
export function parseOverpassResponse(data: unknown): OverpassResponse {
  const result = overpassResponseSchema.safeParse(data);
  if (!result.success) {
    throw new Error(
      `The Overpass response is not correct:\n${z.prettifyError(result.error)}`,
    );
  }
  if (result.data.remark) {
    throw new Error(`Overpass did not complete: ${result.data.remark}`);
  }
  return { elements: result.data.elements };
}
