import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const checks = ["hardware-check", "error-and-apps-report", "suspicious-process-check"];

// A batch file needs cmd.exe, so other systems skip these.
describe.skipIf(process.platform !== "win32")("run-all-checks.bat /refresh", () => {
  let root: string;
  let folder: string;

  const published = (check: string) => join(root, "src", "content", "cases", check, `${check}.ps1`);
  const copy = (check: string) => join(folder, `${check}.ps1`);
  const copies = () => checks.map((check) => (existsSync(copy(check)) ? readFileSync(copy(check), "utf8") : null));

  function refresh(answer: string, env: Record<string, string> = {}) {
    const { status, stdout, stderr } = spawnSync("cmd.exe", ["/d", "/s", "/c", `""${join(folder, "run-all-checks.bat")}" /refresh"`], {
      input: answer,
      env: { ...process.env, ...env },
      encoding: "utf8",
      windowsVerbatimArguments: true,
      timeout: 15_000,
    });
    return { status, output: stdout + stderr };
  }

  beforeEach(() => {
    // The & and the space break any path the batch file leaves unquoted.
    root = mkdtempSync(join(realpathSync.native(tmpdir()), "run all & checks-"));
    folder = join(root, "scripts");
    mkdirSync(folder);
    copyFileSync(resolve("scripts/run-all-checks.bat"), join(folder, "run-all-checks.bat"));
    for (const check of checks) {
      mkdirSync(join(root, "src", "content", "cases", check), { recursive: true });
      writeFileSync(published(check), `published ${check}`);
      writeFileSync(copy(check), "old");
    }
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it("shows the full path of every source, and copies nothing when the answer is no", () => {
    const { status, output } = refresh("n\r\n");
    for (const check of checks) expect(output).toContain(published(check));
    expect(copies()).toEqual(["old", "old", "old"]);
    expect(status).toBe(1);
  });

  it("copies nothing when no answer comes", () => {
    expect(refresh("").status).toBe(1);
    expect(copies()).toEqual(["old", "old", "old"]);
  });

  // A variable with this name hides the real exit code of the question.
  it("copies nothing after a no when ERRORLEVEL is set in the environment", () => {
    expect(refresh("n\r\n", { ERRORLEVEL: "1" }).status).toBe(1);
    expect(copies()).toEqual(["old", "old", "old"]);
  });

  it("copies all three after a yes", () => {
    const { status } = refresh("y\r\n");
    expect(copies()).toEqual([
      "published hardware-check",
      "published error-and-apps-report",
      "published suspicious-process-check",
    ]);
    expect(status).toBe(0);
  });

  it("copies nothing, even after a yes, when one source is missing", () => {
    rmSync(published("suspicious-process-check"));
    const { status, output } = refresh("y\r\n");
    expect(output).toContain(published("suspicious-process-check"));
    expect(copies()).toEqual(["old", "old", "old"]);
    expect(status).toBe(2);
  });
});
