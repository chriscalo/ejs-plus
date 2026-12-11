import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, execSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { render } from "./index.js";

const packageFolder = fileURLToPath(new URL("./", import.meta.url));
const fixturesFolder = fileURLToPath(new URL("./fixtures/", import.meta.url));

describe("render()", () => {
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
    // fixtures/shout.js is an ES module, which require() loads on current Node.
    const expected = "HELLO\n";
    const actual = render("./fixtures/shout.ejs", { word: "hello" });
    assert.strictEqual(actual, expected);
  });
});

// Installs the npm pack tarball in a separate project folder, so these tests
// load exactly the files that would be published, never the source in place.
describe("the published package", () => {
  const projectFolder = mkdtempSync(join(tmpdir(), "ejs-plus-"));
  
  before(() => {
    installPackedPackage(projectFolder);
  });
  
  after(() => {
    rmSync(projectFolder, { recursive: true, force: true });
  });
  
  test("loads with require() from a CommonJS module", () => {
    const expected = "Hello, World!\n";
    const actual = runCaller(projectFolder, "commonjs");
    assert.strictEqual(actual, expected);
  });
  
  test("loads with import from an ES module", () => {
    const expected = "Hello, World!\n";
    const actual = runCaller(projectFolder, "module");
    assert.strictEqual(actual, expected);
  });
});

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

// Copies the fixtures into projectFolder and unpacks the package into its
// node_modules. The package's dependencies are linked from this repository's
// node_modules instead of installed, so the test needs no network.
function installPackedPackage(projectFolder) {
  cpSync(fixturesFolder, projectFolder, { recursive: true });
  
  const tarballName = runNpm(
    ["pack", "--silent", "--pack-destination", projectFolder],
    { cwd: packageFolder, encoding: "utf8" },
  ).trim();
  const installedFolder = join(projectFolder, "node_modules", "ejs-plus");
  mkdirSync(installedFolder, { recursive: true });
  execFileSync("tar", [
    "--extract",
    "--file",
    join(projectFolder, tarballName),
    "--directory",
    installedFolder,
    "--strip-components=1",
  ]);
  
  const manifestPath = join(installedFolder, "package.json");
  const { dependencies } = JSON.parse(readFileSync(manifestPath, "utf8"));
  for (const name of Object.keys(dependencies)) {
    symlinkSync(
      join(packageFolder, "node_modules", name),
      join(projectFolder, "node_modules", name),
      "junction",
    );
  }
}

// Runs npm without a shell where it can. Under npm test, npm_execpath names
// npm's own JavaScript entry point, which Node runs on every platform. Run
// directly, Windows offers only npm.cmd, which Node can start only in a shell.
function runNpm(args, options) {
  const npmScript = process.env.npm_execpath;
  if (npmScript) {
    return execFileSync(process.execPath, [npmScript, ...args], options);
  }
  if (process.platform === "win32") {
    const command = ["npm", ...args].map((arg) => `"${arg}"`).join(" ");
    return execSync(command, options);
  }
  return execFileSync("npm", args, options);
}

// Runs a fixture caller from the project folder rather than the caller's own
// folder, so the template path must resolve against the calling file.
function runCaller(projectFolder, callerType) {
  const callerPath = join(
    projectFolder,
    "package-callers",
    callerType,
    "render.js",
  );
  return execFileSync(process.execPath, [callerPath], {
    cwd: projectFolder,
    encoding: "utf8",
  });
}
