import { App, PluginSettingTab, Setting } from "obsidian";
import type MaritimeCompliancePlugin from "./main";
import type { MaritimeSettings } from "./settings";

export class MaritimeSettingTab extends PluginSettingTab {
  constructor(app: App, private plugin: MaritimeCompliancePlugin) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "Maritime Compliance Companion" });
    containerEl.createEl("p", { text: "Defaults are used only when a note does not provide the field." });

    new Setting(containerEl)
      .setName("Default fuel type")
      .addText((text) => text.setPlaceholder("VLSFO").setValue(this.plugin.settings.defaultFuelType)
        .onChange(async (value) => {
          this.plugin.settings.defaultFuelType = value.trim().toUpperCase() || "VLSFO";
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName("Default EUA price (EUR/t)")
      .addText((text) => text.setPlaceholder("80").setValue(String(this.plugin.settings.defaultEuaPriceEur))
        .onChange(async (value) => {
          const parsed = Number(value);
          if (Number.isFinite(parsed) && parsed >= 0) {
            this.plugin.settings.defaultEuaPriceEur = parsed;
            await this.plugin.saveSettings();
          }
        }));

    new Setting(containerEl)
      .setName("Default voyage type")
      .addDropdown((dropdown) => dropdown
        .addOption("INTRA", "INTRA")
        .addOption("EXTRA", "EXTRA")
        .setValue(this.plugin.settings.defaultVoyageType)
        .onChange(async (value) => {
          this.plugin.settings.defaultVoyageType = value;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName("Default reporting year")
      .addText((text) => text.setPlaceholder("2025").setValue(String(this.plugin.settings.defaultYear))
        .onChange(async (value) => {
          const parsed = Number(value);
          if (Number.isInteger(parsed) && parsed >= 2024 && parsed <= 2030) {
            this.plugin.settings.defaultYear = parsed;
            await this.plugin.saveSettings();
          }
        }));

    new Setting(containerEl)
      .setName("Default LNG slip (%)")
      .setDesc("Used for EU ETS LNG calculations from 2026.")
      .addText((text) => text.setPlaceholder("3.1").setValue(String(this.plugin.settings.defaultLngSlipPct))
        .onChange(async (value) => {
          const parsed = Number(value);
          if (Number.isFinite(parsed) && parsed >= 0) {
            this.plugin.settings.defaultLngSlipPct = parsed;
            await this.plugin.saveSettings();
          }
        }));
  }
}
