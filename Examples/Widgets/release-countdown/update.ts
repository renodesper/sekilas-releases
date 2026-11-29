// Pushes a countdown to the date set in Settings. Sekilas ticks the countdown itself, so this runs only on launch, wake
// and open, and sends the same end date each time.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { peek, set, setting } from "./sekilas-widget.ts";

const ANNOUNCED = ".announced"; // in the widget's folder, which is the working directory

const name = setting("name") || "Release";
// "2026-12-24 09:00" or "2026-12-24": read as local time.
const end = new Date(setting("date").trim().replace(" ", "T"));

if (Number.isNaN(end.getTime())) {
  set({ template: "countdown", endsAt: new Date().toISOString(), label: "Set a date in Settings → Widgets" });
} else {
  const daysLeft = Math.ceil((end.getTime() - Date.now()) / 86_400_000);
  set({
    template: "countdown",
    endsAt: end.toISOString(),
    label: name,
    tint: "purple",
    // The glyph shows beside the notch for the last 7 days.
    active: daysLeft > 0 && daysLeft <= 7,
    ...(daysLeft > 0 ? { glyphText: `${daysLeft}d` } : {}),
  });
  // One peek when the moment has come.
  const marker = `${name}@${end.toISOString()}`;
  const announced = existsSync(ANNOUNCED) ? readFileSync(ANNOUNCED, "utf8") : "";
  if (end.getTime() <= Date.now() && announced !== marker) {
    writeFileSync(ANNOUNCED, marker);
    peek(`${name} is here`);
  }
}
