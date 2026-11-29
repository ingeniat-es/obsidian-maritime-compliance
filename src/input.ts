import type { MaritimeSettings } from "./settings";

export function parseSimpleInput(source: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const rawLine of source.split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const index = line.indexOf(":");
    if (index === -1) continue;
    const key = line.slice(0, index).trim();
    const value = line.slice(index + 1).trim().replace(/^["']|["']$/g, "");
    if (!key) continue;
    const number = Number(value);
    out[key] = value !== "" && Number.isFinite(number) ? number : value;
  }
  return out;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function mergeSettings(settings: MaritimeSettings, ...sources: unknown[]): Record<string, unknown> {
  const base: Record<string, unknown> = {
    fuel_type: settings.defaultFuelType,
    eua_price_eur: settings.defaultEuaPriceEur,
    voyage_type: settings.defaultVoyageType,
    year: settings.defaultYear,
    lng_slip_pct: settings.defaultLngSlipPct,
  };
  for (const source of sources) {
    if (isRecord(source)) Object.assign(base, source);
  }
  return base;
}
