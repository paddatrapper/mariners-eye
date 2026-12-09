export interface Vector2D {
  x: number; // Nautical miles relative to center
  y: number; // Nautical miles relative to center
}

export interface GeodeticCoord {
  lat: number;
  lon: number;
}

export type TrackType = "own-ship" | "vessel" | "buoy";

export interface RadarTrack {
  id: string;
  type: TrackType;
  name: string;
  position: Vector2D;
  speed: number; // Current speed through water (knots)
  heading: number; // Vessel heading (0-360 degrees True)
  cog: number; // Course Over Ground (0-360 degrees True)
  sog: number; // Speed Over Ground (knots)
  targetSpeed: number; // Target speed (knots)
  targetHeading: number; // Target heading (degrees True)
  maxSpeed: number; // Maximum speed capability
  maxAcceleration: number; // knots per second
  maxTurnRate: number; // degrees per second
  route?: Vector2D[]; // Waypoints that the track goes round without end
  routeIndex?: number; // The waypoint that the track goes to
}

export interface HelmOrders {
  heading?: number; // degrees True
  speed?: number; // knots through the water
}

/**
 * A coastline or a structure. If closed is true, the last point connects to
 * the first point. A structure, for example a pontoon, is low. It gives an
 * echo, but it does not hide the echoes behind it. Without a kind, the
 * landmass is a coastline.
 */
export interface Landmass {
  id: string;
  name: string;
  kind?: "coastline" | "structure";
  closed: boolean;
  points: Vector2D[];
}

export interface RadarScenario {
  id: string;
  name: string;
  datum: GeodeticCoord;
  tracks: RadarTrack[];
  landmasses: Landmass[];
  drift?: Vector2D; // Tidal stream (knots, x east and y north)
  gpsAvailable?: boolean;
}
