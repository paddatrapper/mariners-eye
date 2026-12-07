const THOUSANDTHS_PER_DEGREE = 60 * 1000;

function formatDegreesMinutes(
  value: number,
  degreeDigits: number,
  positive: string,
  negative: string,
): string {
  const hemisphere = value >= 0 ? positive : negative;
  const thousandths = Math.round(Math.abs(value) * THOUSANDTHS_PER_DEGREE);
  const degrees = Math.floor(thousandths / THOUSANDTHS_PER_DEGREE);
  const minutes = (thousandths % THOUSANDTHS_PER_DEGREE) / 1000;
  return `${String(degrees).padStart(degreeDigits, "0")}°${minutes
    .toFixed(3)
    .padStart(6, "0")}'${hemisphere}`;
}

export function formatLatitude(latitude: number): string {
  return formatDegreesMinutes(latitude, 2, "N", "S");
}

export function formatLongitude(longitude: number): string {
  return formatDegreesMinutes(longitude, 3, "E", "W");
}

export function formatBearing(bearing: number): string {
  const wholeDegrees = Math.round(bearing) % 360;
  return `${String(wholeDegrees).padStart(3, "0")}°T`;
}

export function formatDistance(nauticalMiles: number): string {
  return `${nauticalMiles.toFixed(3)} NM`;
}
