export interface MaritimeSettings {
  defaultFuelType: string;
  defaultEuaPriceEur: number;
  defaultVoyageType: string;
  defaultYear: number;
  defaultLngSlipPct: number;
}

export const DEFAULT_SETTINGS: MaritimeSettings = {
  defaultFuelType: "VLSFO",
  defaultEuaPriceEur: 80,
  defaultVoyageType: "INTRA",
  defaultYear: 2025,
  defaultLngSlipPct: 3.1,
};
