import { toPolar } from "./projection";
import type { RadarTrack } from "./types";

export const WAYPOINT_ARRIVAL_NM = 0.1;

/**
 * Orders a track that has a route to steer to its next waypoint. When the
 * track is near the waypoint, it goes to the one after it. After the last
 * waypoint, it goes to the first again.
 */
export function steerAlongRoute(track: RadarTrack): void {
  const route = track.route;
  if (!route || route.length === 0) return;

  let index = (track.routeIndex ?? 0) % route.length;
  let toWaypoint = toPolar(route[index], track.position);
  if (toWaypoint.range < WAYPOINT_ARRIVAL_NM) {
    index = (index + 1) % route.length;
    toWaypoint = toPolar(route[index], track.position);
  }
  track.routeIndex = index;
  track.targetHeading = toWaypoint.bearing;
}
