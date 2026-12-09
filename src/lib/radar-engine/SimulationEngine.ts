import type {
  RadarScenario,
  RadarTrack,
  Landmass,
  GeodeticCoord,
  HelmOrders,
  Vector2D,
} from "./types";
import { computeAABB, aabbOverlap, splitLandmass } from "./geo";
import { normaliseBearing } from "./projection";
import { steerAlongRoute } from "./routes";
import type { AABB } from "./geo";

export class SimulationEngine {
  private scenario: RadarScenario;
  private movingTracks: RadarTrack[];
  private staticTracks: readonly RadarTrack[];
  private isRunning: boolean = false;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private lastTickTime = 0;
  private updateCallbacks: Array<(tracks: RadarTrack[]) => void> = [];
  private drift: Vector2D = { x: 0, y: 0 };
  private cachedLandmasses: Array<Landmass & { aabb: AABB }> = [];

  private static readonly TICK_RATE_MS = 50; // 20 updates per second
  private static readonly MAXIMUM_STEP_MS = 250;
  private static readonly MS_PER_HOUR = 1000 * 60 * 60;
  private static readonly MAXIMUM_RADIUS = 50; // NM
  private static readonly MAXIMUM_RADAR_DISTANCE = 12; // NM
  private static readonly CHUNK_POINTS = 64;

  /** The engine changes only the tracks, so it shares the landmasses. */
  constructor(initialScenario: RadarScenario) {
    this.scenario = {
      ...initialScenario,
      datum: { ...initialScenario.datum },
      tracks: structuredClone(initialScenario.tracks),
    };
    this.movingTracks = this.scenario.tracks.filter((t) => !this.isMoored(t));
    this.staticTracks = Object.freeze(
      this.scenario.tracks.filter((t) => this.isMoored(t)),
    );
    this.drift = { ...(this.scenario.drift ?? { x: 0, y: 0 }) };
    this.cacheLandmassAABBs();
  }

  private cacheLandmassAABBs() {
    this.cachedLandmasses = this.scenario.landmasses
      .flatMap((land) => splitLandmass(land, SimulationEngine.CHUNK_POINTS))
      .map((land) => ({ ...land, aabb: computeAABB(land.points) }));
  }

  public setDrift(drift: Vector2D) {
    this.drift = { ...drift };
  }

  public getDrift(): Vector2D {
    return { ...this.drift };
  }

  /**
   * Gives a new heading and speed to a track. The track turns and changes
   * speed at its own limits.
   */
  public setOrders(trackId: string, orders: HelmOrders) {
    const track = this.movingTracks.find((t) => t.id === trackId);
    if (!track) return;

    if (orders.heading !== undefined) {
      track.targetHeading = normaliseBearing(orders.heading);
    }
    if (orders.speed !== undefined) {
      track.targetSpeed = Math.max(0, Math.min(track.maxSpeed, orders.speed));
    }
  }

  /**
   * Starts the simulation. Each step uses the real time since the last step,
   * but not more than MAXIMUM_STEP_MS. While the page is hidden, the
   * simulation pauses. Thus the trainee does not lose the situation when they
   * change to a different tab, and the engine does not use the CPU.
   */
  public start() {
    if (this.isRunning) return;
    this.isRunning = true;
    document.addEventListener("visibilitychange", this.onVisibilityChange);
    if (!document.hidden) this.startTimer();
  }

  public stop() {
    document.removeEventListener("visibilitychange", this.onVisibilityChange);
    this.stopTimer();
    this.isRunning = false;
  }

  private readonly onVisibilityChange = () => {
    if (document.hidden) {
      this.stopTimer();
    } else {
      this.startTimer();
    }
  };

  private startTimer() {
    if (this.intervalId) return;
    this.lastTickTime = performance.now();
    this.intervalId = setInterval(() => {
      const now = performance.now();
      const elapsedMs = Math.min(
        now - this.lastTickTime,
        SimulationEngine.MAXIMUM_STEP_MS,
      );
      this.lastTickTime = now;
      this.tick(elapsedMs);
    }, SimulationEngine.TICK_RATE_MS);
  }

  private stopTimer() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private tick(elapsedMs: number) {
    this.updatePositions(elapsedMs);
    this.notifySubscribers();
  }

  private updatePositions(elapsedMs: number) {
    const dtSeconds = elapsedMs / 1000;
    const dtHours = elapsedMs / SimulationEngine.MS_PER_HOUR;

    for (const track of this.movingTracks) {
      steerAlongRoute(track);
      this.updateTrackHeading(track, dtSeconds);
      this.updateTrackSpeed(track, dtSeconds);
      const groundVelocity = this.calculateGroundVelocity(track);
      const nextPosition = this.applyDeadReckoning(
        track,
        groundVelocity,
        dtHours,
      );
      if (this.isInsideWorkingArea(nextPosition)) {
        track.position = nextPosition;
      } else {
        this.haltTrack(track);
      }
    }
  }

  private isMoored(track: RadarTrack): boolean {
    return track.type === "buoy";
  }

  /**
   * Step 1: Heading convergence (Shortest angular path)
   */
  private updateTrackHeading(track: RadarTrack, dtSeconds: number): void {
    let diff = (track.targetHeading - track.heading + 180) % 360;
    if (diff < 0) diff += 360;
    diff -= 180;

    const maxTurnAmount = track.maxTurnRate * dtSeconds;
    const actualTurn = Math.max(-maxTurnAmount, Math.min(maxTurnAmount, diff));
    track.heading = (track.heading + actualTurn + 360) % 360;
  }

  /**
   * Step 2: Speed Through Water (STW) convergence bounded by acceleration
   */
  private updateTrackSpeed(track: RadarTrack, dtSeconds: number): void {
    const speedDiff = track.targetSpeed - track.speed;
    const maxSpeedChange = track.maxAcceleration * dtSeconds;
    const actualSpeedChange = Math.max(
      -maxSpeedChange,
      Math.min(maxSpeedChange, speedDiff),
    );
    track.speed = Math.max(
      0,
      Math.min(track.maxSpeed, track.speed + actualSpeedChange),
    );
  }

  /**
   * Steps 3, 4 & 5: Compute propulsion vector, inject drift, and derive COG/SOG.
   */
  private calculateGroundVelocity(track: RadarTrack): Vector2D {
    // Propulsion Vector (Heading: 0 True is North (+Y), 90 True is East (+X))
    const headingRad = track.heading * (Math.PI / 180);
    const propX = track.speed * Math.sin(headingRad);
    const propY = track.speed * Math.cos(headingRad);

    // Combine propulsion and environmental drift
    const groundX = propX + this.drift.x;
    const groundY = propY + this.drift.y;

    // Derive SOG & COG
    track.sog = Math.sqrt(groundX * groundX + groundY * groundY);

    const cogDeg = Math.atan2(groundX, groundY) * (180 / Math.PI);
    track.cog = (cogDeg + 360) % 360;

    return { x: groundX, y: groundY };
  }

  /**
   * Step 6: Calculate the next local coordinate position using dead reckoning.
   */
  private applyDeadReckoning(
    track: RadarTrack,
    groundVelocity: Vector2D,
    dtHours: number,
  ): Vector2D {
    return {
      x: track.position.x + groundVelocity.x * dtHours,
      y: track.position.y + groundVelocity.y * dtHours,
    };
  }

  /**
   * Step 7: Enforce Working Area Constraint (50 NM Radius).
   */
  private isInsideWorkingArea(position: Vector2D): boolean {
    return (
      Math.hypot(position.x, position.y) <= SimulationEngine.MAXIMUM_RADIUS
    );
  }

  private haltTrack(track: RadarTrack): void {
    track.speed = 0;
    track.targetSpeed = 0;
    track.sog = 0;
  }

  /**
   * Calls the callback after each step with the tracks that can move. Buoys
   * do not move, so they are not in the update. Use getStaticTracks for them.
   */
  public onUpdate(callback: (tracks: RadarTrack[]) => void) {
    this.updateCallbacks.push(callback);
  }

  private notifySubscribers() {
    const tracksSnapshot = this.getMovingTracks();
    for (const callback of this.updateCallbacks) {
      callback(tracksSnapshot);
    }
  }

  /** Gives a copy of the tracks that can move, for example the own ship. */
  public getMovingTracks(): RadarTrack[] {
    return this.movingTracks.map((t) => ({
      id: t.id,
      type: t.type,
      name: t.name,
      position: { x: t.position.x, y: t.position.y },
      speed: t.speed,
      heading: t.heading,
      cog: t.cog,
      sog: t.sog,
      targetSpeed: t.targetSpeed,
      targetHeading: t.targetHeading,
      maxSpeed: t.maxSpeed,
      maxAcceleration: t.maxAcceleration,
      maxTurnRate: t.maxTurnRate,
    }));
  }

  /** Gives the tracks that do not move, for example buoys. */
  public getStaticTracks(): readonly RadarTrack[] {
    return this.staticTracks;
  }

  public getLandmasses(): Landmass[] {
    return this.scenario.landmasses;
  }

  /**
   * Gives the parts of the landmasses that can be in the given range of the
   * own ship. Long lines are split into parts, so that a short range uses
   * fewer edges.
   */
  public getActiveLandmasses(
    range: number = SimulationEngine.MAXIMUM_RADAR_DISTANCE,
  ): Landmass[] {
    const ownShip = this.movingTracks.find((t) => t.type === "own-ship");
    if (!ownShip) return [];

    const searchDistance = Math.min(
      range,
      SimulationEngine.MAXIMUM_RADAR_DISTANCE,
    );
    const radarAABB: AABB = {
      minX: ownShip.position.x - searchDistance,
      maxX: ownShip.position.x + searchDistance,
      minY: ownShip.position.y - searchDistance,
      maxY: ownShip.position.y + searchDistance,
    };

    return this.cachedLandmasses
      .filter((land) => aabbOverlap(land.aabb, radarAABB))
      .map(({ id, name, kind, closed, points }) => ({
        id,
        name,
        kind,
        closed,
        points,
      }));
  }

  public getDatum(): GeodeticCoord {
    return this.scenario.datum;
  }
}
