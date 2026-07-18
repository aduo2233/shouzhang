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

test("defines one extensible five-theme shell with accessible controls", async () => {
  const [page, config, panel, styles, layout, soundscape] = await Promise.all([
    readFile(projectFile("app/page.tsx"), "utf8"),
    readFile(projectFile("app/theme/theme-config.ts"), "utf8"),
    readFile(projectFile("app/components/ThemePanel.tsx"), "utf8"),
    readFile(projectFile("app/globals.css"), "utf8"),
    readFile(projectFile("app/layout.tsx"), "utf8"),
    readFile(projectFile("app/theme/soundscape-manager.ts"), "utf8"),
  ]);

  for (const id of ["meadow", "academy", "forest", "shanhai", "fengyi"]) {
    assert.match(config, new RegExp(`id: "${id}"`));
    assert.match(styles, new RegExp(`data-theme=\\"${id}\\"`));
  }
  assert.match(page, /data-theme=\{themeId\}/);
  assert.match(page, /data-motion=\{motion\}/);
  assert.match(panel, /aria-label="主题与氛围设置"/);
  assert.match(panel, /onFocus/);
  assert.match(styles, /prefers-reduced-motion:\s*reduce/);
  assert.match(styles, /grid-template-columns:\s*repeat\(7/);
  assert.match(soundscape, /document\.hidden/);
  assert.match(soundscape, /this\.audio\.loop = true/);
  assert.match(layout, /title: "拾光 · 我的生活手帐"/);
});
