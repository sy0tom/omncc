import { beforeAll, describe, expect, test } from "bun:test";
import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { $ } from "bun";
import {
  fixtureConfig,
  fixturePath,
  listFiles,
  readText,
  readYaml,
} from "../helpers";

const ENTRY = join(import.meta.dir, "../../src/index.ts");
const FULLSET = fixtureConfig("fullset");
/** 実行後に確認できるよう残し、次の実行の開始時に消す */
const OUTPUT_ROOT = join(import.meta.dir, "output");

beforeAll(async () => {
  await rm(OUTPUT_ROOT, { recursive: true, force: true });
});

async function caseDir(name: string): Promise<string> {
  const dir = join(OUTPUT_ROOT, name);
  await mkdir(dir, { recursive: true });
  return dir;
}

function omncc(args: string[], cwd: string) {
  return $`bun ${ENTRY} ${args}`.cwd(cwd).quiet().nothrow();
}

describe("omncc build (e2e)", () => {
  test("fullset の設定から、omnigent のディレクトリ形式を正しく作る", async () => {
    const dir = await caseDir("fullset");
    const output = join(dir, "out");

    const result = await omncc(["build", FULLSET, "-o", output], dir);

    expect(result.exitCode).toBe(0);
    expect(result.stdout.toString()).toBe(`Built ${output}\n`);

    const implementer = "agents/implementer";
    const tester = `${implementer}/agents/tester`;
    const reviewer = "agents/reviewer";
    const copies: Record<string, string> = {
      "AGENTS.md": "prompts/orchestrator.md",
      "skills/code-convention/SKILL.md": "skills/code-convention/SKILL.md",
      [`${implementer}/AGENTS.md`]: "agents/implementer.md",
      [`${implementer}/skills/code-convention/SKILL.md`]:
        "skills/code-convention/SKILL.md",
      [`${implementer}/skills/code-implement/SKILL.md`]:
        "skills/code-implement/SKILL.md",
      [`${implementer}/skills/code-implement/scripts/run-tests.sh`]:
        "skills/code-implement/scripts/run-tests.sh",
      [`${tester}/AGENTS.md`]: "agents/tester.md",
      [`${tester}/skills/code-convention/SKILL.md`]:
        "skills/code-convention/SKILL.md",
      [`${reviewer}/AGENTS.md`]: "agents/reviewer.md",
      [`${reviewer}/skills/code-review/SKILL.md`]:
        "skills/code-review/SKILL.md",
      [`${reviewer}/skills/code-review/references/checklist.md`]:
        "skills/code-review/references/checklist.md",
    };
    const configs = [
      "config.yaml",
      `${implementer}/config.yaml`,
      `${tester}/config.yaml`,
      `${reviewer}/config.yaml`,
    ];
    expect(await listFiles(output)).toEqual(
      [...Object.keys(copies), ...configs].toSorted(),
    );

    for (const [copied, source] of Object.entries(copies)) {
      expect(await readText(join(output, copied))).toBe(
        await readText(fixturePath("fullset", source)),
      );
    }

    const { omncc_resources, ...rootFields } = await readYaml(FULLSET);
    const expectedAgentConfig = (name: string) => {
      const { path: _, ...fields } = omncc_resources.agents[name];
      return { spec_version: 1, name, ...fields, instructions: "AGENTS.md" };
    };
    expect(await readYaml(join(output, "config.yaml"))).toEqual({
      ...rootFields,
      instructions: "AGENTS.md",
    });
    expect(await readYaml(join(output, implementer, "config.yaml"))).toEqual(
      expectedAgentConfig("implementer"),
    );
    expect(await readYaml(join(output, tester, "config.yaml"))).toEqual(
      expectedAgentConfig("tester"),
    );
    expect(await readYaml(join(output, reviewer, "config.yaml"))).toEqual(
      expectedAgentConfig("reviewer"),
    );
  });

  test("-o を省くと、カレントディレクトリに設定ファイルのベース名で出力する", async () => {
    const dir = await caseDir("default-output");

    const result = await omncc(["build", FULLSET], dir);

    expect(result.exitCode).toBe(0);
    expect(await listFiles(join(dir, "omnc"))).toContain("config.yaml");
  });

  test("出力先があるときは -f がなければ失敗し、--force で置き換える", async () => {
    const dir = await caseDir("force");
    const output = join(dir, "out");
    await Bun.write(join(output, "stale.txt"), "stale");

    const rejected = await omncc(["build", FULLSET, "--output", output], dir);
    expect(rejected.exitCode).toBe(1);
    expect(rejected.stderr.toString()).toBe(
      `Output directory ${output} already exists\n`,
    );
    expect(await listFiles(output)).toEqual(["stale.txt"]);

    const replaced = await omncc(
      ["build", FULLSET, "-o", output, "--force"],
      dir,
    );
    expect(replaced.exitCode).toBe(0);
    const files = await listFiles(output);
    expect(files).toContain("config.yaml");
    expect(files).not.toContain("stale.txt");
  });
});
