import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import { resolveBundlePlan } from "@/domain";
import { OmncBuildError } from "@/exception";
import type { OmncConfig, PathKind, PathProbe } from "@/types";
import { fixtureConfig, fixturePath, readYaml } from "../../helpers";

const BASE_DIR = "/base";

/** BASE_DIR からの相対パスで、存在するファイルとディレクトリを指定する */
function fakeProbe(entries: Record<string, PathKind>): PathProbe {
  return (path) => {
    for (const [relPath, kind] of Object.entries(entries)) {
      if (join(BASE_DIR, relPath) === path) return kind;
    }
    return "missing";
  };
}

function abs(relPath: string): string {
  return join(BASE_DIR, relPath);
}

async function loadConfig(path: string): Promise<OmncConfig> {
  return readYaml(path);
}

function resolveErrors(config: OmncConfig, probe: PathProbe): string[] {
  try {
    resolveBundlePlan(config, BASE_DIR, probe);
  } catch (error) {
    if (error instanceof OmncBuildError) return error.errors;
    throw error;
  }
  throw new Error("resolveBundlePlan unexpectedly succeeded");
}

describe("resolveBundlePlan", () => {
  test("skills と入れ子の subagent を解決し、omnigent の設定を引き継ぐ", async () => {
    const config = await loadConfig(fixtureConfig("valid"));
    const probe = fakeProbe({
      "prompts/root.md": "file",
      "skills/shared": "dir",
      "skills/shared/SKILL.md": "file",
      "skills/review": "dir",
      "skills/review/SKILL.md": "file",
      "agents/implementer.md": "file",
      "agents/reviewer.md": "file",
    });
    const shared = { name: "shared", source: abs("skills/shared") };

    expect(resolveBundlePlan(config, BASE_DIR, probe)).toEqual({
      config: {
        spec_version: 1,
        name: "root",
        instructions: "AGENTS.md",
        executor: { type: "omnigent", config: { harness: "codex" } },
        skills: ["shared"],
        tools: {
          docs: { type: "mcp", url: "https://example.com/mcp" },
          agents: ["implementer"],
        },
      },
      instructionsSource: abs("prompts/root.md"),
      skills: [shared],
      agents: {
        implementer: {
          config: {
            spec_version: 1,
            name: "implementer",
            executor: { type: "omnigent", config: { harness: "claude-sdk" } },
            skills: ["shared"],
            tools: { agents: ["reviewer"] },
            instructions: "AGENTS.md",
          },
          instructionsSource: abs("agents/implementer.md"),
          skills: [shared],
          agents: {
            reviewer: {
              config: {
                spec_version: 1,
                name: "reviewer",
                description: "reviews diffs",
                skills: ["review", "shared"],
                instructions: "AGENTS.md",
              },
              instructionsSource: abs("agents/reviewer.md"),
              skills: [
                { name: "review", source: abs("skills/review") },
                shared,
              ],
              agents: {},
            },
          },
        },
      },
    });
  });

  test("ファイルでない instructions と omncc の対象外のキーはそのまま引き継ぐ", async () => {
    for (const path of [
      fixtureConfig("inline-instructions"),
      fixturePath("domain", "passthrough.yaml"),
    ]) {
      const config = await loadConfig(path);

      expect(resolveBundlePlan(config, BASE_DIR, fakeProbe({}))).toEqual({
        config,
        skills: [],
        agents: {},
      });
    }
  });

  test("元のリソースの不足と未定義の参照をまとめて報告する", async () => {
    const config = await loadConfig(fixtureConfig("invalid"));
    const probe = fakeProbe({
      "skills/file.md": "file",
      "skills/no-skill-md": "dir",
    });

    expect(resolveErrors(config, probe)).toEqual([
      'skill "missing-dir": skills/missing is not a directory',
      'skill "file": skills/file.md is not a directory',
      'skill "no-skill-md": skills/no-skill-md/SKILL.md does not exist',
      'skill "unreferenced": skills/unreferenced is not a directory',
      'agent "a": agents/missing.md does not exist',
      'agent "b": path is required',
      'agent "../escape": name cannot be used as a directory name',
      'root: skill "undefined-skill" is not defined in omncc_resources.skills',
      'root.tools.fn: only "type: mcp" tools are supported',
      'agent "a": circular reference (a -> b -> a)',
      'root: agent "undefined-agent" is not defined in omncc_resources.agents',
    ]);
  });

  test("skills と tools の形が違うときはエラーにする", async () => {
    const config = await loadConfig(
      fixturePath("domain", "invalid-shapes.yaml"),
    );

    expect(resolveErrors(config, fakeProbe({}))).toEqual([
      'skill "no-path": path is required',
      'agent "": name cannot be used as a directory name',
      "root.skills: must be a list of names",
      "root.tools: must be a mapping",
    ]);
  });
});
