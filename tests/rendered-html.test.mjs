import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const projectFile = (path) => new URL(`../${path}`, import.meta.url);

test("keeps the journal data flow and editing interactions intact", async () => {
  const [page, entriesRoute, entryRoute, photoRoute] = await Promise.all([
    readFile(projectFile("app/page.tsx"), "utf8"),
    readFile(projectFile("app/api/entries/route.ts"), "utf8"),
    readFile(projectFile("app/api/entries/[id]/route.ts"), "utf8"),
    readFile(projectFile("app/api/photos/[id]/route.ts"), "utf8"),
  ]);

  assert.match(page, /fetch\("\/api\/entries"/);
  assert.match(page, /method: "POST"/);
  assert.match(page, /method: "PUT"/);
  assert.match(page, /method: "DELETE"/);
  assert.match(page, /event\.key === "Enter"/);
  assert.match(page, /contentInput\.current\?\.focus\(\)/);
  assert.match(page, /Array\.from\(new Set\(\[\.\.\.value, \.\.\.next\]\)\)/);
  assert.match(entriesRoute, /env\.DB/);
  assert.match(entriesRoute, /env\.MEDIA\.put/);
  assert.match(entryRoute, /env\.MEDIA\.delete/);
  assert.match(photoRoute, /env\.MEDIA\.get/);
});

test("defines one immersive academy world with accessible controls and future interfaces only", async () => {
  const [page, config, styles, layout, soundscape, manifest, weatherRoute] = await Promise.all([
    readFile(projectFile("app/page.tsx"), "utf8"),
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
  assert.match(page, /className="world-scene"/);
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
  assert.match(page, /interior-backdrop/);
  assert.match(page, /navigator\.geolocation\.getCurrentPosition/);
  assert.match(page, /setInterval\(\(\) => void syncWeather\(\), 15 \* 60 \* 1000\)/);
  assert.match(page, /presetFromLiveWeather/);
  assert.match(page, /className=\{`weather-layer \$\{weatherKind\}`\}/);
  assert.match(page, /setWeatherDensity/);
  assert.match(page, /setWeatherSize/);
  assert.match(page, /setWeatherSpeed/);
  assert.doesNotMatch(page, /onPointerMove=\{moveScene\}/);
  assert.match(page, /unoptimized/);
  assert.match(styles, /prefers-reduced-motion:\s*reduce/);
  assert.match(styles, /\.magic-world\.low-performance/);
  assert.match(styles, /100vw/);
  assert.match(styles, /parchment-unroll/);
  assert.match(styles, /crumpled-paper-texture\.avif/);
  assert.match(styles, /@keyframes weather-snow/);
  assert.match(styles, /@keyframes weather-rain/);
  assert.match(styles, /not\(\[data-scene="grounds"\]\) \.weather-layer/);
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
