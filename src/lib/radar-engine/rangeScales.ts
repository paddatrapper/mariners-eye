export interface RangeScale {
  range: number; // NM
  ringInterval: number; // NM
}

export const RANGE_SCALES: readonly RangeScale[] = [
  { range: 0.125, ringInterval: 0.025 },
  { range: 0.25, ringInterval: 0.05 },
  { range: 0.5, ringInterval: 0.1 },
  { range: 0.75, ringInterval: 0.25 },
  { range: 1.5, ringInterval: 0.25 },
  { range: 3, ringInterval: 0.5 },
  { range: 6, ringInterval: 1 },
  { range: 12, ringInterval: 2 },
];

export const DEFAULT_RANGE_INDEX = RANGE_SCALES.findIndex(
  (scale) => scale.range === 1.5,
);
