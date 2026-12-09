import { z } from "zod";
import { MARK_ID_PREFIX } from "@/lib/chart/types";

export const OWN_SHIP_ID = "atlantic-85";

const latitude = z.number().min(-90).max(90);
const longitude = z.number().min(-180).max(180);
const bearing = z.number().min(0).max(360);
const speed = z.number().min(0);

const position = z.object({ lat: latitude, lon: longitude });

const start = position.extend({ heading: bearing, speed });

const vesselDetails = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  speed,
  maxSpeed: speed.optional(),
  maxTurnRate: z.number().positive().optional(), // degrees per second
});

const straightVessel = vesselDetails.extend({
  lat: latitude,
  lon: longitude,
  heading: bearing,
});

/**
 * The vessel starts at the first waypoint and goes round the route without
 * end. After the last waypoint, it goes to the first again.
 */
const routeVessel = vesselDetails.extend({
  route: z.array(position).min(2),
});

const vessel = z.union([routeVessel, straightVessel]);

/**
 * Each track in a scenario must have a different id. The own ship and the
 * chart marks are also tracks, so a vessel cannot use their ids.
 */
const vesselIds = z.array(vessel).superRefine((vessels, context) => {
  const seen = new Set<string>();
  vessels.forEach(({ id }, index) => {
    const path = [index, "id"];
    if (seen.has(id)) {
      context.addIssue({
        code: "custom",
        path,
        message: `An earlier vessel has the same id "${id}".`,
      });
    }
    if (id === OWN_SHIP_ID) {
      context.addIssue({
        code: "custom",
        path,
        message: `The id "${id}" is for the own ship.`,
      });
    }
    if (id.startsWith(MARK_ID_PREFIX)) {
      context.addIssue({
        code: "custom",
        path,
        message: `A vessel id must not start with "${MARK_ID_PREFIX}". Chart marks use these ids.`,
      });
    }
    seen.add(id);
  });
});

export const scenarioFileSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  chart: z.string().min(1),
  datum: position,
  ownShip: z.object({ starts: z.array(start).min(1) }),
  tide: z.object({ set: bearing, rate: speed }),
  vessels: vesselIds.default([]),
  gpsAvailable: z.boolean().default(true),
});

export type ScenarioFile = z.infer<typeof scenarioFileSchema>;
export type ScenarioVessel = z.infer<typeof vessel>;
