import { describe, it, expect } from "vitest";
import { parseOverpassResponse } from "../overpass";

const node = {
  type: "node",
  id: 1,
  lat: 50.8,
  lon: -1.3,
  tags: { "seamark:type": "buoy_cardinal" },
};

const way = {
  type: "way",
  id: 2,
  nodes: [10, 11],
  geometry: [
    { lat: 50.8, lon: -1.3 },
    { lat: 50.81, lon: -1.29 },
  ],
  tags: { natural: "coastline" },
};

const relation = {
  type: "relation",
  id: 3,
  members: [{ type: "way", ref: 2, role: "outer" }],
  tags: { natural: "water" },
};

describe("parseOverpassResponse", () => {
  it("should give the elements of a correct response", () => {
    const response = parseOverpassResponse({
      version: 0.6,
      generator: "Overpass API",
      elements: [node, way, relation],
    });

    expect(response).toEqual({ elements: [node, way, relation] });
  });

  it.each([
    ["the response is not an object", "<html>Error</html>"],
    ["the response has no elements", { version: 0.6 }],
    [
      "an element has an unknown type",
      { elements: [{ ...node, type: "area" }] },
    ],
    ["an element has no id", { elements: [{ ...node, id: undefined }] }],
    ["a coordinate is not a number", { elements: [{ ...node, lat: "50.8" }] }],
    [
      "a geometry point has no longitude",
      { elements: [{ ...way, geometry: [{ lat: 50.8 }] }] },
    ],
    ["a tag value is not text", { elements: [{ ...node, tags: { ref: 1 } }] }],
    [
      "a member has no ref",
      { elements: [{ ...relation, members: [{ type: "way", role: "" }] }] },
    ],
  ])("should stop when %s", (_, data) => {
    expect(() => parseOverpassResponse(data)).toThrow(
      "The Overpass response is not correct",
    );
  });

  it("should stop when Overpass did not complete the query", () => {
    expect(() =>
      parseOverpassResponse({
        elements: [node],
        remark: "runtime error: Query timed out",
      }),
    ).toThrow("Overpass did not complete: runtime error: Query timed out");
  });
});
