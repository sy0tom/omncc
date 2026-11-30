import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { join } from "node:path";
import { main } from "@/index";
import pkg from "../../package.json" with { type: "json" };
import { fixtureConfig, useWorkDir } from "../helpers";

const workDir = useWorkDir();

let log: ReturnType<typeof spyOn>;
let error: ReturnType<typeof spyOn>;
let stderr: ReturnType<typeof spyOn>;

beforeEach(() => {
  log = spyOn(console, "log").mockImplementation(() => {});
  error = spyOn(console, "error").mockImplementation(() => {});
  stderr = spyOn(process.stderr, "write").mockImplementation(() => true);
});

afterEach(() => {
  log.mockRestore();
  error.mockRestore();
  stderr.mockRestore();
});

function run(...args: string[]): Promise<number> {
  return main(["bun", "omncc", ...args]);
}

describe("main", () => {
  test("成功したときは出力先を表示し、0 を返す", async () => {
    const output = join(workDir(), "out");

    expect(await run("build", fixtureConfig("valid"), "-o", output)).toBe(0);
    expect(log).toHaveBeenCalledWith(`Built ${output}`);
    expect(error).not.toHaveBeenCalled();
  });

  test("検証エラーのときは、すべてのエラーを表示して 1 を返す", async () => {
    const output = join(workDir(), "out");

    expect(await run("build", fixtureConfig("invalid"), "-o", output)).toBe(1);
    expect(error).toHaveBeenCalledWith(
      [
        "omncc build failed:",
        '  - skill "missing-dir": skills/missing is not a directory',
        '  - skill "file": skills/file.md is not a directory',
        '  - skill "no-skill-md": skills/no-skill-md/SKILL.md does not exist',
        '  - skill "unreferenced": skills/unreferenced is not a directory',
        '  - agent "a": agents/missing.md does not exist',
        '  - agent "b": path is required',
        '  - agent "../escape": name cannot be used as a directory name',
        '  - root: skill "undefined-skill" is not defined in omncc_resources.skills',
        '  - root.tools.fn: only "type: mcp" tools are supported',
        '  - agent "a": circular reference (a -> b -> a)',
        '  - root: agent "undefined-agent" is not defined in omncc_resources.agents',
      ].join("\n"),
    );
    expect(log).not.toHaveBeenCalled();
  });

  test("出力先があり -f がないときは、そのことを表示して 1 を返す", async () => {
    const output = join(workDir(), "out");
    await Bun.write(join(output, "stale.txt"), "stale");

    expect(
      await run("build", fixtureConfig("inline-instructions"), "-o", output),
    ).toBe(1);
    expect(error).toHaveBeenCalledWith(
      `Output directory ${output} already exists`,
    );
  });

  test("設定ファイルがないときは、そのことを表示して 1 を返す", async () => {
    const config = fixtureConfig("missing");

    expect(await run("build", config, "-o", join(workDir(), "out"))).toBe(1);
    expect(error).toHaveBeenCalledWith(`Config file ${config} does not exist`);
  });

  test("--version のときは package.json の version を表示して 0 を返す", async () => {
    const stdout = spyOn(process.stdout, "write").mockImplementation(
      () => true,
    );
    try {
      expect(await run("--version")).toBe(0);
      expect(stdout).toHaveBeenCalledWith(`${pkg.version}\n`);
    } finally {
      stdout.mockRestore();
    }
  });

  test("引数が足りないときは、commander のエラーを表示して 1 を返す", async () => {
    expect(await run("build")).toBe(1);
    expect(stderr).toHaveBeenCalledWith(
      "error: missing required argument 'config'\n",
    );
    expect(error).not.toHaveBeenCalled();
  });
});
