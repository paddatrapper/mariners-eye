import { z } from "zod";

const latitude = z.number().min(-90).max(90);
const longitude = z.number().min(-180).max(180);
const bearing = z.number().min(0).max(360);
const speed = z.number().min(0);

const position = z.object({ lat: latitude, lon: longitude });

const start = position.extend({ heading: bearing, speed });

const vessel = position.extend({
  id: z.string().min(1),
  name: z.string().min(1),
  heading: bearing,
  speed,
  maxSpeed: speed.optional(),
});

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
