import { z } from "zod";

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

export const scenarioFileSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  chart: z.string().min(1),
  datum: position,
  ownShip: z.object({ starts: z.array(start).min(1) }),
  tide: z.object({ set: bearing, rate: speed }),
  vessels: z.array(vessel).default([]),
  gpsAvailable: z.boolean().default(true),
});

export type ScenarioFile = z.infer<typeof scenarioFileSchema>;
export type ScenarioVessel = z.infer<typeof vessel>;
