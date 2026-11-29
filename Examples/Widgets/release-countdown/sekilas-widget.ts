// A small typed wrapper around the `sekilas` command, for widgets written in TypeScript. It needs Node 22.18 or newer
// (it runs .ts files as they are, so write only syntax that can be erased: no enums, no parameter properties).
// It is the seed of a package; copy it next to your script.
import { execFileSync } from "node:child_process";

export type Tint = "orange" | "green" | "cyan" | "purple" | "red" | "blue" | "gray";

/** Fields every template accepts. */
export interface Common {
  /** Shows the widget's glyph beside the notch. */
  active?: boolean;
  /** At most 6 characters, shown beside the glyph when no official time wants the space. */
  glyphText?: string;
  tint?: Tint;
  /** Up to 2 action ids from the manifest, shown at the card's foot. */
  actions?: string[];
}

export interface ValueState extends Common { template: "value"; value: string; caption?: string }
export interface GaugeState extends Common { template: "gauge"; percent: number; label: string; resetsAt?: string }
export interface Row { title: string; subtitle?: string; time?: string; tint?: Tint }
export interface ListState extends Common { template: "list"; rows: Row[] }
export interface CountdownState extends Common { template: "countdown"; endsAt: string; label: string }
export interface ButtonsState extends Omit<Common, "actions"> { template: "buttons"; actions: string[] }

export type State = ValueState | GaugeState | ListState | CountdownState | ButtonsState;

/** The id Sekilas gives the script. */
export const widgetId: string = process.env.SEKILAS_WIDGET_ID ?? "";

/** What a script was started for: "launch", "wake", "open" or "action:<id>". */
export const event: string = process.env.SEKILAS_EVENT ?? "";

/** A setting the owner filled in (or its default); a toggle is "true" or "false". */
export function setting(key: string): string {
  return process.env[`SEKILAS_SETTING_${key.toUpperCase()}`] ?? "";
}

function sekilas(...args: string[]): void {
  execFileSync("sekilas", args, { stdio: "inherit" });
}

/** Replaces what the card shows. */
export function set(state: State): void {
  sekilas("set", widgetId, "--json", JSON.stringify(state));
}

/** Asks for a peek. Sekilas allows one a minute per widget, and the manifest must say `"peek": true`. */
export function peek(title: string, actions: string[] = []): void {
  sekilas("peek", widgetId, title, ...actions.flatMap((id) => ["--action", id]));
}

/** Empties the card. */
export function clear(): void {
  sekilas("clear", widgetId);
}
