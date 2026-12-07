export type LatLon = [lat: number, lon: number];

export type ChartLineKind = "coastline" | "structure";

export interface ChartLine {
  id: string;
  kind: ChartLineKind;
  closed: boolean;
  points: LatLon[];
}

export interface ChartMark {
  id: string;
  name: string;
  type: string;
  lat: number;
  lon: number;
}

export interface Chart {
  id: string;
  name: string;
  source: string;
  licence: string;
  fetched: string;
  lines: ChartLine[];
  marks: ChartMark[];
}
