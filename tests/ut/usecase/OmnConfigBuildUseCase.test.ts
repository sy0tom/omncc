import { describe, expect, test } from "bun:test";
import { chmod, cp, readdir, realpath } from "node:fs/promises";
import { join } from "node:path";
import { OmncBuildError } from "@/exception";
import { buildOmniConfigBuildUseCase } from "@/usecase";
import {
  fixtureConfig,
  fixturePath,
  listFiles,
  readYaml,
  useWorkDir,
} from "../../helpers";

const workDir = useWorkDir();
const useCase = buildOmniConfigBuildUseCase();

describe("OmnConfigBuildUseCase", () => {
  test("bundle を書き出し、出力先の絶対パスを返す", async () => {
    const output = join(workDir(), "out");

    expect(await useCase.execute(fixtureConfig("valid"), { output })).toBe(
      output,
    );

    const reviewerDir = "agents/implementer/agents/reviewer";
    expect(await listFiles(output)).toEqual([
      "AGENTS.md",
      "agents/implementer/AGENTS.md",
      `${reviewerDir}/AGENTS.md`,
      `${reviewerDir}/config.yaml`,
      `${reviewerDir}/skills/review/SKILL.md`,
      `${reviewerDir}/skills/review/references/checklist.md`,
      `${reviewerDir}/skills/shared/SKILL.md`,
      "agents/implementer/config.yaml",
      "agents/implementer/skills/shared/SKILL.md",
      "config.yaml",
      "skills/shared/SKILL.md",
    ]);
    expect(await readdir(workDir())).toEqual(["out"]);
  });

  test("output を省くと、カレントディレクトリに設定ファイルのベース名で出力する", async () => {
    const cwd = process.cwd();
    process.chdir(workDir());
    try {
      const outputDir = await useCase.execute(fixtureConfig("valid"), {});

      expect(outputDir).toBe(join(await realpath(workDir()), "omnc"));
      expect(await readYaml(join(outputDir, "config.yaml"))).toMatchObject({
        name: "root",
      });
    } finally {
      process.chdir(cwd);
    }
  });

  test("検証エラーのときは OmncBuildError を投げ、何も残さない", async () => {
    const output = join(workDir(), "out");

    await expect(
      useCase.execute(fixtureConfig("invalid"), { output }),
    ).rejects.toBeInstanceOf(OmncBuildError);
    expect(await readdir(workDir())).toEqual([]);
  });

  test("設定ファイルがないときはエラーにする", async () => {
    const config = fixtureConfig("missing");

    await expect(
      useCase.execute(config, { output: join(workDir(), "out") }),
    ).rejects.toThrow(`Config file ${config} does not exist`);
  });

  test("出力先があるときは force がなければエラーにし、force で置き換える", async () => {
    const config = fixtureConfig("inline-instructions");
    const output = join(workDir(), "out");
    await Bun.write(join(output, "stale.txt"), "stale");

    await expect(useCase.execute(config, { output })).rejects.toThrow(
      `Output directory ${output} already exists`,
    );
    expect(await listFiles(output)).toEqual(["stale.txt"]);

    await useCase.execute(config, { output, force: true });
    expect(await listFiles(output)).toEqual(["config.yaml"]);
    expect(await readdir(workDir())).toEqual(["out"]);
  });

  test("書き出しに失敗したときは一時ディレクトリを消す", async () => {
    // 読み取り権限だけを外すと、SKILL.md の確認は通り、ディレクトリのコピーで失敗する
    const source = join(workDir(), "src");
    await cp(fixturePath("valid"), source, { recursive: true });
    const skillDir = join(source, "skills/review");
    await chmod(skillDir, 0o311);
    const output = join(workDir(), "out");
    try {
      await expect(
        useCase.execute(join(source, "omnc.yaml"), { output }),
      ).rejects.toThrow();
    } finally {
      await chmod(skillDir, 0o755);
    }

    expect(await readdir(workDir())).toEqual(["src"]);
  });
});
