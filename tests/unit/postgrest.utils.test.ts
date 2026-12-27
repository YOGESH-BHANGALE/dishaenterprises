import { describe, expect, it } from "vitest";
import { buildSearchFilter, toPositiveInt } from "@/lib/utils/postgrest";

describe("PostgREST helpers", () => {
  it("quotes the search text so it cannot add conditions", () => {
    expect(buildSearchFilter(["name", "sku"], "a,sku.eq.X")).toBe(
      'name.ilike."%a,sku.eq.X%",sku.ilike."%a,sku.eq.X%"'
    );
  });

  it("escapes quotes, backslashes and LIKE wildcards", () => {
    // Two layers: LIKE needs \% and the quoted value then needs \\%.
    expect(buildSearchFilter(["name"], '5% "a_b" \\')).toBe(
      String.raw`name.ilike."%5\\% \"a\\_b\" \\\\%"`
    );
  });

  it.each([
    [undefined, 1],
    [0, 1],
    [-3, 1],
    [1.5, 1],
    [Number.NaN, 1],
    [Infinity, 1],
    [7, 7],
    [500, 100],
  ])("turns page %s into %s", (value, expected) => {
    expect(toPositiveInt(value, 1, 100)).toBe(expected);
  });
});
