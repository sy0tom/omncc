import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import { writeBundle } from "@/infrastructure";
import type { BundlePlan } from "@/types";
import {
  fixturePath,
  listFiles,
  readText,
  readYaml,
  useWorkDir,
} from "../../helpers";

const workDir = useWorkDir();

const valid = (relPath: string) => fixturePath("valid", relPath);

describe("writeBundle", () => {
  test("config.yaml、AGENTS.md、skills、入れ子の agents を書き出す", async () => {
    const plan: BundlePlan = {
      config: { name: "root", instructions: "AGENTS.md" },
      instructionsSource: valid("prompts/root.md"),
      skills: [{ name: "review", source: valid("skills/review") }],
      agents: {
        child: {
          config: { name: "child" },
          skills: [],
          agents: {},
        },
      },
    };
    const output = join(workDir(), "out");

    await writeBundle(plan, output);

    expect(await listFiles(output)).toEqual([
      "AGENTS.md",
      "agents/child/config.yaml",
      "config.yaml",
      "skills/review/SKILL.md",
      "skills/review/references/checklist.md",
    ]);
    expect(await readYaml(join(output, "config.yaml"))).toEqual(plan.config);
    expect(await readText(join(output, "AGENTS.md"))).toBe(
      await readText(valid("prompts/root.md")),
    );
    expect(
      await readText(join(output, "skills/review/references/checklist.md")),
    ).toBe(await readText(valid("skills/review/references/checklist.md")));
  });

  test("同じオブジェクトを共有していても YAML のアンカーにしない", async () => {
    const shared = { type: "caller_process" };
    const plan: BundlePlan = {
      config: { os_env: shared, terminals: { shell: { os_env: shared } } },
      skills: [],
      agents: {},
    };
    const output = join(workDir(), "out");

    await writeBundle(plan, output);

    const yaml = await readText(join(output, "config.yaml"));
    expect(yaml).not.toMatch(/[&*]\d/);
    expect(await readYaml(join(output, "config.yaml"))).toEqual(plan.config);
  });
});
