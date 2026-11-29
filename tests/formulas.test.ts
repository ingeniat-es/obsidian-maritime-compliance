import { describe, expect, it } from "vitest";
import { calculateCii, calculateEts, calculateFuelEu, getEtsPhaseIn, getFuelEuTarget } from "../src/formulas";

describe("EU ETS screening", () => {
  it("uses the official maritime phase-in schedule", () => {
    expect(getEtsPhaseIn(2024)).toBeCloseTo(0.4, 10);
    expect(getEtsPhaseIn(2025)).toBeCloseTo(0.7, 10);
    expect(getEtsPhaseIn(2026)).toBeCloseTo(1, 10);
    expect(() => getEtsPhaseIn(2023)).toThrow();
  });

  it("matches the Python calculator for a VLSFO 2025 voyage", () => {
    const result = calculateEts({ fuelType: "VLSFO", quantityT: 1000, year: 2025, euaPriceEur: 80, voyageType: "INTRA" });
    expect(result.emissionsTco2e).toBeCloseTo(2179.8, 3);
    expect(result.costEur).toBeCloseTo(174384, 2);
  });

  it("rejects unsupported fuels", () => {
    expect(() => calculateEts({ fuelType: "UNOBTAINIUM", quantityT: 1, year: 2025, euaPriceEur: 80 })).toThrow(/Unsupported fuel/);
  });
});

describe("FuelEU screening", () => {
  it("uses flat five-year targets", () => {
    expect(getFuelEuTarget(2025)).toBeCloseTo(89.3368, 4);
    expect(getFuelEuTarget(2030)).toBeCloseTo(85.6904, 4);
    expect(() => getFuelEuTarget(2024)).toThrow();
  });

  it("matches the Python calculator for a VLSFO 2030 voyage", () => {
    const result = calculateFuelEu({ fuelType: "VLSFO", quantityT: 1000, year: 2030, voyageType: "INTRA" });
    expect(result.totalEnergyMj).toBeCloseTo(40_500_000, 3);
    expect(result.ghgIntensity).toBeCloseTo(91.744, 3);
    expect(result.target).toBeCloseTo(85.6904, 4);
    expect(result.balanceGco2eq).toBeCloseTo(-245_178_800, 0);
    expect(result.penaltyEur).toBeCloseTo(156_434.2, 2);
    expect(result.compliant).toBe(false);
  });
});

describe("CII screening", () => {
  it("matches the Python calculator for the golden container case", () => {
    const result = calculateCii({ shipType: "Container", co2Tonnes: 5000, capacity: 10000, distanceNm: 50000, year: 2026 });
    expect(result.annualCii).toBeCloseTo(10, 6);
    expect(result.requiredCii).toBeCloseTo(19.54, 2);
    expect(result.rating).toBe("A");
    expect(result.capacityUnit).toBe("DWT");
  });

  it("supports common type aliases", () => {
    const result = calculateCii({ shipType: "Bulker", co2Tonnes: 5000, capacity: 10000, distanceNm: 50000, year: 2026 });
    expect(["A", "B", "C", "D", "E"]).toContain(result.rating);
  });
});
