import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const projectFile = (path) => new URL(`../${path}`, import.meta.url);

test("keeps the journal data flow and editing interactions intact", async () => {
  const [journalEditor, memoriesWorkspace, tagInput, entriesRoute, entryRoute, photoRoute] = await Promise.all([
    readFile(projectFile("app/components/journal-editor.tsx"), "utf8"),
    readFile(projectFile("app/components/memories-workspace.tsx"), "utf8"),
    readFile(projectFile("app/components/tag-input.tsx"), "utf8"),
    readFile(projectFile("app/api/entries/route.ts"), "utf8"),
    readFile(projectFile("app/api/entries/[id]/route.ts"), "utf8"),
    readFile(projectFile("app/api/photos/[id]/route.ts"), "utf8"),
  ]);

  assert.match(journalEditor, /fetch\("\/api\/entries"/);
  assert.match(journalEditor, /method: "POST"/);
  assert.match(journalEditor, /event\.key === "Enter"/);
  assert.match(journalEditor, /contentInput\.current\?\.focus\(\)/);
  assert.match(memoriesWorkspace, /method: "PUT"/);
  assert.match(memoriesWorkspace, /method: "DELETE"/);
  assert.match(tagInput, /event\.key === "Enter"/);
  assert.match(tagInput, /Array\.from\(new Set\(\[\.\.\.value, \.\.\.next\]\)\)/);
  assert.match(entriesRoute, /env\.DB/);
  assert.match(entriesRoute, /env\.MEDIA\.put/);
  assert.match(entryRoute, /env\.MEDIA\.delete/);
  assert.match(photoRoute, /env\.MEDIA\.get/);
});

test("defines one immersive academy world with accessible controls and future interfaces only", async () => {
  const [page, worldScene, config, styles, layout, soundscape, manifest, weatherRoute] = await Promise.all([
    readFile(projectFile("app/page.tsx"), "utf8"),
    readFile(projectFile("app/components/world-scene.tsx"), "utf8"),
    readFile(projectFile("app/theme/theme-config.ts"), "utf8"),
    readFile(projectFile("app/globals.css"), "utf8"),
    readFile(projectFile("app/layout.tsx"), "utf8"),
    readFile(projectFile("app/theme/soundscape-manager.ts"), "utf8"),
    readFile(projectFile("public/assets/themes/magic-academy/theme-assets.json"), "utf8"),
    readFile(projectFile("app/api/weather/route.ts"), "utf8"),
  ]);

  assert.match(config, /id: "academy"/);
  assert.doesNotMatch(config, /id: "meadow"/);
  for (const id of ["forest", "shanhai", "fengyi"]) {
    assert.match(config, new RegExp(`id: "${id}"`));
  }
  assert.match(config, /status: "interface-only"/);
  assert.match(worldScene, /className="world-scene"/);
  assert.match(worldScene, /interior-backdrop/);
  assert.match(worldScene, /className=\{`weather-layer \$\{weatherKind\}`\}/);
  assert.match(worldScene, /unoptimized/);
  assert.match(page, /data-time=\{worldTime\}/);
  assert.match(page, /aria-label="学院世界导航"/);
  assert.match(page, /openWorkspace\("write"\)/);
  assert.match(page, /closeWorkspace/);
  assert.match(page, /type WorldScene = "grounds" \| "hall" \| "classroom" \| "archive" \| "bedroom" \| "desk"/);
  assert.match(page, /changeWorldScene\("hall"\)/);
  assert.match(page, /changeWorldScene\("classroom"\)/);
  assert.match(page, /changeWorldScene\("archive"\)/);
  assert.match(page, /changeWorldScene\("bedroom"\)/);
  assert.match(page, /changeWorldScene\("desk"\)/);
  assert.match(page, /data-scene=\{currentScene\}/);
  assert.match(page, /navigator\.geolocation\.getCurrentPosition/);
  assert.match(page, /setInterval\(\(\) => void syncWeather\(\), 15 \* 60 \* 1000\)/);
  assert.match(page, /presetFromLiveWeather/);
  assert.match(page, /setWeatherDensity/);
  assert.match(page, /setWeatherSize/);
  assert.match(page, /setWeatherSpeed/);
  assert.doesNotMatch(page, /onPointerMove=\{moveScene\}/);
  assert.match(styles, /prefers-reduced-motion:\s*reduce/);
  assert.match(styles, /\.magic-world\.low-performance/);
  assert.match(styles, /100vw/);
  assert.match(styles, /parchment-unroll/);
  assert.match(styles, /crumpled-paper-texture\.avif/);
  assert.match(styles, /@keyframes weather-snow/);
  assert.match(styles, /@keyframes weather-rain/);
  assert.match(styles, /not\(\[data-scene="grounds"\]\):not\(\[data-scene="desk"\]\) \.weather-layer/);
  assert.match(styles, /grid-template-columns:\s*repeat\(7/);
  assert.match(soundscape, /document\.hidden/);
  assert.match(soundscape, /audio\.loop = true/);
  assert.match(soundscape, /new AudioContextClass/);
  assert.match(soundscape, /requestAnimationFrame/);
  assert.match(manifest, /ambient-day-birds\.mp3/);
  assert.match(manifest, /wax-seal-save\.mp3/);
  assert.match(manifest, /crumpled-paper-texture\.avif/);
  assert.match(manifest, /interior-hall\.avif/);
  assert.match(manifest, /interior-classroom\.avif/);
  assert.match(manifest, /interior-archive\.avif/);
  assert.match(manifest, /interior-bedroom\.avif/);
  assert.match(manifest, /interior-bedroom-desk\.avif/);
  assert.match(weatherRoute, /https:\/\/api\.open-meteo\.com\/v1\/forecast/);
  assert.match(weatherRoute, /temperature_2m/);
  assert.match(weatherRoute, /weather_code/);
  assert.match(weatherRoute, /latitude < -90/);
  assert.match(layout, /title: "艾尔登霍尔 · 英伦魔法学院"/);
});
