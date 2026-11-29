export type VoyageType = "INTRA" | "EXTRA";

export interface ETSInput {
  fuelType: string;
  quantityT: number;
  year: number;
  euaPriceEur: number;
  voyageType?: VoyageType;
  lngSlipPct?: number;
}

export interface ETSResult {
  emissionsTco2e: number;
  costEur: number;
  phaseIn: number;
  coverage: number;
  effectiveFactor: number;
}

export interface FuelEUInput {
  fuelType: string;
  quantityT: number;
  year: number;
  voyageType?: VoyageType;
}

export interface FuelEUResult {
  totalEnergyMj: number;
  ghgIntensity: number;
  target: number;
  balanceGco2eq: number;
  penaltyEur: number;
  compliant: boolean;
  scope: number;
}

export interface CIIInput {
  shipType: string;
  co2Tonnes: number;
  capacity: number;
  distanceNm: number;
  year: number;
}

export interface CIIResult {
  annualCii: number;
  requiredCii: number;
  rating: "A" | "B" | "C" | "D" | "E";
  capacityUnit: "DWT" | "GT";
  boundaries: { A: number; B: number; C: number; D: number };
}

const ETS_FACTORS: Record<string, number> = {
  VLSFO: 3.114, LSFO: 3.114, LFO: 3.114, HFO: 3.114,
  MGO: 3.206, LSMGO: 3.206, DFO: 3.206,
  LNG: 2.75,
  LPG: 3.0, LPG_PROPANE: 3.0, PROPANE: 3.0,
  LPG_BUTANE: 3.03, BUTANE: 3.03,
  METHANOL: 1.375, ETHANOL: 1.913,
  BIO_FUEL: 0, BIOGAS: 0, AMMONIA: 0, HYDROGEN: 0,
};

const ETS_NON_CO2: Record<string, [number, number]> = {
  VLSFO: [0.00005, 0.00018], LSFO: [0.00005, 0.00018],
  LFO: [0.00005, 0.00018], HFO: [0.00005, 0.00018],
  MGO: [0.00005, 0.00018], LSMGO: [0.00005, 0.00018], DFO: [0.00005, 0.00018],
  LNG: [0, 0.00011],
  LPG: [0, 0.00018], LPG_PROPANE: [0, 0.00018], PROPANE: [0, 0.00018],
  LPG_BUTANE: [0, 0.00018], BUTANE: [0, 0.00018],
  METHANOL: [0.00005, 0.00018], ETHANOL: [0.00005, 0.00018],
  BIO_FUEL: [0, 0], BIOGAS: [0, 0], AMMONIA: [0, 0], HYDROGEN: [0, 0],
};

const PHASE_IN: Record<number, number> = {
  2024: 0.4, 2025: 0.7, 2026: 1, 2027: 1, 2028: 1, 2029: 1, 2030: 1,
};

export function getEtsPhaseIn(year: number): number {
  if (year < 2024) throw new Error("EU ETS maritime coverage starts in 2024");
  return PHASE_IN[year] ?? 1;
}

export function calculateEts(input: ETSInput): ETSResult {
  const key = input.fuelType.trim().toUpperCase();
  if (!(key in ETS_FACTORS)) throw new Error(`Unsupported fuel type for EU ETS: ${input.fuelType}`);
  if (input.quantityT < 0 || input.euaPriceEur < 0) throw new Error("Fuel quantity and EUA price cannot be negative");

  const voyageType = input.voyageType ?? "INTRA";
  const coverage = voyageType === "INTRA" ? 1 : voyageType === "EXTRA" ? 0.5 : NaN;
  if (Number.isNaN(coverage)) throw new Error("voyage_type must be INTRA or EXTRA");

  const phaseIn = getEtsPhaseIn(input.year);
  const co2Factor = ETS_FACTORS[key];
  const nonCo2 = ETS_NON_CO2[key] ?? [0, 0];
  const slip = key === "LNG" ? (input.lngSlipPct ?? 3.1) / 100 : 0;
  const effectiveFactor = input.year >= 2026
    ? co2Factor + (nonCo2[0] * 28 + nonCo2[1] * 265) * (1 - slip) + slip * 28
    : co2Factor;

  const emissionsTco2e = input.quantityT * effectiveFactor * coverage * phaseIn;
  const costEur = emissionsTco2e * input.euaPriceEur;
  return { emissionsTco2e, costEur, phaseIn, coverage, effectiveFactor };
}

interface FuelEUFactor {
  lcv: number; wtt: number; cfCo2: number; cfCh4: number; cfN2o: number;
}

const FUEL_EU_FACTORS: Record<string, FuelEUFactor> = {
  VLSFO: { lcv: 0.0405, wtt: 13.5, cfCo2: 3.114, cfCh4: 0.00005, cfN2o: 0.00018 },
  HFO: { lcv: 0.0405, wtt: 13.5, cfCo2: 3.114, cfCh4: 0.00005, cfN2o: 0.00018 },
  LSFO: { lcv: 0.0405, wtt: 13.2, cfCo2: 3.114, cfCh4: 0.00005, cfN2o: 0.00018 },
  LFO: { lcv: 0.041, wtt: 13.2, cfCo2: 3.151, cfCh4: 0.00005, cfN2o: 0.00018 },
  MGO: { lcv: 0.0427, wtt: 14.4, cfCo2: 3.206, cfCh4: 0.00005, cfN2o: 0.00018 },
  LSMGO: { lcv: 0.0427, wtt: 14.4, cfCo2: 3.206, cfCh4: 0.00005, cfN2o: 0.00018 },
  MDO: { lcv: 0.0427, wtt: 14.4, cfCo2: 3.206, cfCh4: 0.00005, cfN2o: 0.00018 },
};

const FUEL_EU_REDUCTIONS: Array<[number, number]> = [
  [2050, -0.8], [2045, -0.62], [2040, -0.31], [2035, -0.145], [2030, -0.06], [2025, -0.02],
];

export function getFuelEuTarget(year: number): number {
  if (year < 2025) throw new Error("FuelEU Maritime applies from reporting year 2025");
  const reduction = FUEL_EU_REDUCTIONS.find(([start]) => year >= start)?.[1] ?? 0;
  return 91.16 * (1 + reduction);
}

export function calculateFuelEu(input: FuelEUInput): FuelEUResult {
  const key = input.fuelType.trim().toUpperCase();
  if (!(key in FUEL_EU_FACTORS)) throw new Error(`Unsupported fuel type for FuelEU: ${input.fuelType}`);
  if (input.quantityT < 0) throw new Error("Fuel quantity cannot be negative");

  const voyageType = input.voyageType ?? "INTRA";
  const scope = voyageType === "INTRA" ? 1 : voyageType === "EXTRA" ? 0.5 : NaN;
  if (Number.isNaN(scope)) throw new Error("voyage_type must be INTRA or EXTRA");

  const factor = FUEL_EU_FACTORS[key];
  const massG = input.quantityT * 1_000_000 * scope;
  const totalEnergyMj = massG * factor.lcv;
  const ttw = factor.cfCo2 + factor.cfCh4 * 25 + factor.cfN2o * 298;
  const totalGhgG = massG * (factor.wtt * factor.lcv + ttw);
  const ghgIntensity = totalGhgG / totalEnergyMj;
  const target = getFuelEuTarget(input.year);
  const balanceGco2eq = (target - ghgIntensity) * totalEnergyMj;
  const penaltyEur = balanceGco2eq < 0
    ? (Math.abs(balanceGco2eq) / (ghgIntensity * 41_000)) * 2_400
    : 0;
  return { totalEnergyMj, ghgIntensity, target, balanceGco2eq, penaltyEur, compliant: balanceGco2eq >= 0, scope };
}

const CII_REFERENCES: Record<string, [number, number, "DWT" | "GT"]> = {
  Container: [1984, 0.489, "DWT"],
  Bulk: [4745, 0.622, "DWT"],
  Tanker: [5247, 0.61, "DWT"],
  RoRo: [1967, 0.485, "GT"],
  General_Cargo: [588, 0.3885, "DWT"],
};
const CII_ALIASES: Record<string, string> = {
  Bulker: "Bulk", "Oil Tanker": "Tanker", "Chemical Tanker": "Tanker", "General Cargo": "General_Cargo",
};
const CII_VECTORS: Record<string, [number, number, number, number]> = {
  Container: [0.83, 0.94, 1.07, 1.19], Bulk: [0.86, 0.94, 1.06, 1.18],
  Tanker: [0.82, 0.93, 1.08, 1.28], RoRo: [0.76, 0.89, 1.08, 1.27],
  General_Cargo: [0.83, 0.94, 1.06, 1.19],
};
const CII_REDUCTIONS: Record<number, number> = {
  2023: 0.05, 2024: 0.07, 2025: 0.09, 2026: 0.11,
  2027: 0.13625, 2028: 0.1625, 2029: 0.18875, 2030: 0.215,
};

export function calculateCii(input: CIIInput): CIIResult {
  const type = CII_ALIASES[input.shipType] ?? input.shipType;
  if (!(type in CII_REFERENCES)) throw new Error(`Unsupported CII ship type: ${input.shipType}`);
  if (input.capacity <= 0 || input.distanceNm <= 0 || input.co2Tonnes < 0) throw new Error("CII inputs must be positive; CO2 may be zero");

  let [a, c, capacityUnit] = CII_REFERENCES[type];
  if (type === "General_Cargo" && input.capacity >= 20_000) { a = 31_948; c = 0.792; }
  const refCapacity = type === "Bulk" && input.capacity > 279_000 ? 279_000 : input.capacity;
  const z = CII_REDUCTIONS[input.year];
  if (z === undefined) throw new Error(`No IMO CII reduction factor configured for ${input.year}`);

  const annualCii = (input.co2Tonnes * 1_000_000) / (input.capacity * input.distanceNm);
  const referenceLine = a * Math.pow(refCapacity, -c);
  const requiredCii = referenceLine * (1 - z);
  const [d1, d2, d3, d4] = CII_VECTORS[type];
  const boundaries = { A: requiredCii * d1, B: requiredCii * d2, C: requiredCii * d3, D: requiredCii * d4 };
  const rating: CIIResult["rating"] =
    annualCii <= boundaries.A ? "A" :
    annualCii <= boundaries.B ? "B" :
    annualCii <= boundaries.C ? "C" :
    annualCii <= boundaries.D ? "D" : "E";
  return { annualCii, requiredCii, rating, capacityUnit, boundaries };
}
