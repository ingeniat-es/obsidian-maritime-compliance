import { Editor, MarkdownFileInfo, Notice, Plugin } from "obsidian";
import { COMPLIANCE_NOTE_TEMPLATE, ciiCallout, etsCallout, fuelEuCallout, type Frontmatter } from "./notes";
import { DEFAULT_SETTINGS, type MaritimeSettings } from "./settings";
import { MaritimeSettingTab } from "./setting-tab";
import { mergeSettings, parseSimpleInput } from "./input";
import { PRIMARY_SOURCE_BLOCK } from "./sources";

export default class MaritimeCompliancePlugin extends Plugin {
  settings: MaritimeSettings = { ...DEFAULT_SETTINGS };

  async onload(): Promise<void> {
    await this.loadSettings();
    this.addSettingTab(new MaritimeSettingTab(this.app, this));

    this.addCommand({ id: "insert-ets-callout", name: "Insert EU ETS voyage cost callout", editorCallback: (editor, view) => this.insertFrom(editor, view, etsCallout) });
    this.addCommand({ id: "insert-fueleu-callout", name: "Insert FuelEU screening callout", editorCallback: (editor, view) => this.insertFrom(editor, view, fuelEuCallout) });
    this.addCommand({ id: "insert-cii-callout", name: "Insert CII rating callout", editorCallback: (editor, view) => this.insertFrom(editor, view, ciiCallout) });
    this.addCommand({ id: "insert-compliance-note", name: "Insert compliance note template", editorCallback: (editor) => this.insertText(editor, COMPLIANCE_NOTE_TEMPLATE) });
    this.addCommand({ id: "insert-primary-sources", name: "Insert primary-source block", editorCallback: (editor) => this.insertText(editor, PRIMARY_SOURCE_BLOCK) });

    this.registerMarkdownCodeBlockProcessor("maritime-ets", (source, el) => this.renderBlock(el, source, etsCallout));
    this.registerMarkdownCodeBlockProcessor("maritime-fueleu", (source, el) => this.renderBlock(el, source, fuelEuCallout));
    this.registerMarkdownCodeBlockProcessor("maritime-cii", (source, el) => this.renderBlock(el, source, ciiCallout));
  }

  async loadSettings(): Promise<void> {
    const saved = (await this.loadData()) as Partial<MaritimeSettings> | null;
    this.settings = { ...DEFAULT_SETTINGS, ...(saved ?? {}) };
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  private insertFrom(editor: Editor, view: MarkdownFileInfo, build: (fm: Frontmatter) => string): void {
    const frontmatter = (view.file ? this.app.metadataCache.getFileCache(view.file)?.frontmatter : undefined) ?? {};
    try {
      this.insertText(editor, build(mergeSettings(this.settings, frontmatter)));
    } catch (error) {
      new Notice(`Maritime Compliance: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  private renderBlock(el: HTMLElement, source: string, build: (fm: Frontmatter) => string): void {
    try {
      const text = build(mergeSettings(this.settings, parseSimpleInput(source)));
      const box = el.createEl("div", { cls: "maritime-callout" });
      for (const rawLine of text.split("\n")) {
        const clean = rawLine.trim().replace(/^>\s*/, "").replace(/\*\*/g, "").trim();
        if (clean) box.createEl("div", { cls: "maritime-callout-row", text: clean });
      }
    } catch (error) {
      el.createEl("div", {
        cls: "maritime-error",
        text: `Maritime Compliance: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  private insertText(editor: Editor, text: string): void {
    editor.replaceRange(text, editor.getCursor());
  }
}
