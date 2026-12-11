import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import * as source from "./index.js";

// Consumers that call require("ejs-plus") get the CommonJS build in dist/, so
// every test runs against it as well as against the source.
const require = createRequire(import.meta.url);
const build = require("ejs-plus");

const fixturesFolder = fileURLToPath(new URL("./fixtures/", import.meta.url));

const entryPoints = [
  { description: "the ES module source", api: source },
  { description: "the CommonJS build", api: build },
];

for (const { description, api } of entryPoints) {
  describe(`render() from ${description}`, () => {
    const { render } = api;
    
    test("is a function named render", () => {
      const expected = "render";
      const actual = render.name;
      assert.strictEqual(actual, expected);
    });
    
    test("renders a template at a path relative to the caller", () => {
      // Runs from another folder, where a path resolved against the working
      // folder instead of this file would miss the template.
      const expected = "Hello, World!\n";
      const actual = inFolder(fixturesFolder, () => {
        return render("./fixtures/greeting.ejs", { name: "World" });
      });
      assert.strictEqual(actual, expected);
    });
    
    test("renders a template at an absolute path", () => {
      const templatePath = fileURLToPath(
        new URL("./fixtures/greeting.ejs", import.meta.url),
      );
      const expected = "Hello, World!\n";
      const actual = render(templatePath, { name: "World" });
      assert.strictEqual(actual, expected);
    });
    
    test("include() finds templates relative to the including one", () => {
      const expected = "-- Ada\n";
      const actual = render("./fixtures/letter.ejs", { author: "Ada" });
      assert.strictEqual(actual, expected);
    });
    
    test("require() finds modules relative to the template", () => {
      const expected = "HELLO\n";
      const actual = render("./fixtures/shout.ejs", { word: "hello" });
      assert.strictEqual(actual, expected);
    });
  });
}

// Runs work with folder as the working folder, then restores the original.
function inFolder(folder, work) {
  const originalFolder = process.cwd();
  process.chdir(folder);
  try {
    return work();
  } finally {
    process.chdir(originalFolder);
  }
}
