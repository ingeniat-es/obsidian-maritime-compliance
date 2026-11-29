import {
  calculateCii,
  calculateEts,
  calculateFuelEu,
  type CIIInput,
  type ETSInput,
  type FuelEUInput,
  type VoyageType,
} from "./formulas";

export type Frontmatter = Record<string, unknown>;

function stringValue(fm: Frontmatter, key: string): string {
  const value = fm[key];
  if (value === undefined || value === null) throw new Error(`Missing frontmatter field: ${key}`);
  return String(value);
}

function numberValue(fm: Frontmatter, key: string): number {
  const value = fm[key];
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`Missing or invalid numeric frontmatter field: ${key}`);
  return parsed;
}

function optionalString(fm: Frontmatter, key: string, fallback: string): string {
  const value = fm[key];
  return value === undefined || value === null ? fallback : String(value);
}

function fmt(value: number, digits = 2): string {
  return value.toLocaleString("en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function etsInput(fm: Frontmatter): ETSInput {
  return {
    fuelType: stringValue(fm, "fuel_type"),
    quantityT: numberValue(fm, "quantity_t"),
    year: numberValue(fm, "year"),
    euaPriceEur: numberValue(fm, "eua_price_eur"),
    voyageType: optionalString(fm, "voyage_type", "INTRA").toUpperCase() as VoyageType,
  };
}

function fuelEuInput(fm: Frontmatter): FuelEUInput {
  return {
    fuelType: stringValue(fm, "fuel_type"),
    quantityT: numberValue(fm, "quantity_t"),
    year: numberValue(fm, "year"),
    voyageType: optionalString(fm, "voyage_type", "INTRA").toUpperCase() as VoyageType,
  };
}

function ciiInput(fm: Frontmatter): CIIInput {
  return {
    shipType: stringValue(fm, "ship_type"),
    co2Tonnes: numberValue(fm, "co2_tonnes"),
    capacity: numberValue(fm, "capacity"),
    distanceNm: numberValue(fm, "distance_nm"),
    year: numberValue(fm, "year"),
  };
}

export function etsCallout(fm: Frontmatter): string {
  const input = etsInput(fm);
  const result = calculateEts(input);
  const voyageId = optionalString(fm, "voyage_id", "voyage");
  return [
    `> [!info] EU ETS screening — ${voyageId}`,
    `> Fuel: ${input.fuelType} · ${fmt(input.quantityT, 0)} t · ${input.voyageType} · ${input.year}`,
    `> Emissions: **${fmt(result.emissionsTco2e)} tCO2e**`,
    `> Phase-in: ${fmt(result.phaseIn * 100, 0)}% · Coverage: ${fmt(result.coverage * 100, 0)}% · EUA: EUR ${fmt(input.euaPriceEur)}/t`,
    `> Estimated allowance cost: **EUR ${fmt(result.costEur)}**`,
    `> Screening output only. Verify the current ETS text before compliance use.`,
    "",
  ].join("\n");
}

export function fuelEuCallout(fm: Frontmatter): string {
  const input = fuelEuInput(fm);
  const result = calculateFuelEu(input);
  return [
    `> [!info] FuelEU screening — ${input.year}`,
    `> Fuel: ${input.fuelType} · ${fmt(input.quantityT, 0)} t · ${input.voyageType}`,
    `> GHG intensity: **${fmt(result.ghgIntensity, 3)} gCO2eq/MJ**`,
    `> Target: ${fmt(result.target)} gCO2eq/MJ · ${result.compliant ? "under target" : "over target"}`,
    `> Compliance balance: ${fmt(result.balanceGco2eq, 0)} gCO2eq`,
    `> Penalty screening: **EUR ${fmt(result.penaltyEur)}**`,
    `> Screening output only. No EU-EEZ voyage scoping or certification effects applied.`,
    "",
  ].join("\n");
}

export function ciiCallout(fm: Frontmatter): string {
  const input = ciiInput(fm);
  const result = calculateCii(input);
  return [
    `> [!info] CII screening — ${input.year}`,
    `> Ship type: ${input.shipType} · Capacity: ${fmt(input.capacity, 0)} ${result.capacityUnit}`,
    `> Attained CII: **${fmt(result.annualCii)}** · Required CII: ${fmt(result.requiredCii)}`,
    `> Rating: **${result.rating}**`,
    `> A boundary ${fmt(result.boundaries.A)} · B ${fmt(result.boundaries.B)} · C ${fmt(result.boundaries.C)} · D ${fmt(result.boundaries.D)}`,
    `> Screening output only. A D rating requires three consecutive years; this callout cannot establish that.`,
    "",
  ].join("\n");
}

export const COMPLIANCE_NOTE_TEMPLATE = `---
imo: ""
voyage_id: ""
fuel_type: VLSFO
quantity_t: 0
voyage_type: INTRA
year: 2025
eua_price_eur: 80
ship_type: Container
co2_tonnes: 0
capacity: 0
distance_nm: 0
source: ""
verification_status: draft
---

# Vessel / voyage note

## Facts

- IMO:
- Operator:
- Reporting year:
- Source:

## Screening

<!-- Run the plugin commands to insert calculation callouts here. -->

## Review notes

- Verification status:
- Open questions:
`;
