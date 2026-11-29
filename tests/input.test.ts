import { describe, expect, it } from "vitest";
import { mergeSettings, parseSimpleInput } from "../src/input";
import { DEFAULT_SETTINGS } from "../src/settings";

describe("code block input", () => {
  it("parses simple key: value lines", () => {
    const parsed = parseSimpleInput(`# comment\nfuel_type: MGO\nquantity_t: 1200\nyear: "2025"\n`);
    expect(parsed).toEqual({ fuel_type: "MGO", quantity_t: 1200, year: 2025 });
  });

  it("merges saved defaults with note/code values", () => {
    const merged = mergeSettings(DEFAULT_SETTINGS, { quantity_t: 500 }, { fuel_type: "LNG" });
    expect(merged.fuel_type).toBe("LNG");
    expect(merged.quantity_t).toBe(500);
    expect(merged.eua_price_eur).toBe(80);
    expect(merged.voyage_type).toBe("INTRA");
  });
});
