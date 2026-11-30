import { describe, expect, test } from "bun:test";
import { OmncBuildError } from "@/exception";
import { loadOmncConfig } from "@/infrastructure";
import { fixtureConfig, fixturePath } from "../../helpers";

describe("loadOmncConfig", () => {
  test("YAML のマッピングを読み込む", async () => {
    const config = await loadOmncConfig(fixtureConfig("inline-instructions"));

    expect(config).toEqual({ name: "root", instructions: "Be brief." });
  });

  test("ファイルがないときはエラーにする", async () => {
    const path = fixturePath("missing", "omnc.yaml");

    await expect(loadOmncConfig(path)).rejects.toThrow(
      `Config file ${path} does not exist`,
    );
  });

  test("トップレベルがマッピングでないときは OmncBuildError にする", async () => {
    const path = fixtureConfig("not-mapping");

    const error = await loadOmncConfig(path).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(OmncBuildError);
    expect((error as OmncBuildError).errors).toEqual([
      `${path}: top level must be a mapping`,
    ]);
  });
});
