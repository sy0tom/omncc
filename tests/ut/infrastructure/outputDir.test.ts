import { describe, expect, test } from "bun:test";
import { mkdir, readdir } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import {
  assertOutputDirWritable,
  makeTmpDirBeside,
  removeDir,
  replaceOutputDir,
} from "@/infrastructure";
import { listFiles, useWorkDir } from "../../helpers";

const workDir = useWorkDir();

describe("assertOutputDirWritable", () => {
  test("出力先がなければ通す", () => {
    expect(() => assertOutputDirWritable(join(workDir(), "out"))).not.toThrow();
  });

  test("出力先があれば force のときだけ通す", async () => {
    const output = join(workDir(), "out");
    await mkdir(output);

    expect(() => assertOutputDirWritable(output)).toThrow(
      `Output directory ${output} already exists`,
    );
    expect(() => assertOutputDirWritable(output, true)).not.toThrow();
  });
});

describe("makeTmpDirBeside", () => {
  test("出力先と同じ親ディレクトリに一時ディレクトリを作る", async () => {
    const tmpDir = await makeTmpDirBeside(join(workDir(), "out"));

    expect(dirname(tmpDir)).toBe(workDir());
    expect(basename(tmpDir)).toStartWith(".omncc-tmp-");
    expect(await readdir(tmpDir)).toEqual([]);
  });
});

describe("replaceOutputDir", () => {
  async function makeTmpDirWith(file: string): Promise<string> {
    const tmpDir = join(workDir(), "tmp");
    await Bun.write(join(tmpDir, file), "new");
    return tmpDir;
  }

  test("出力先がなければ一時ディレクトリを移動する", async () => {
    const tmpDir = await makeTmpDirWith("new.txt");
    const output = join(workDir(), "out");

    await replaceOutputDir(tmpDir, output);

    expect(await listFiles(output)).toEqual(["new.txt"]);
    expect(await readdir(workDir())).toEqual(["out"]);
  });

  test("出力先があれば force のときだけ置き換える", async () => {
    const tmpDir = await makeTmpDirWith("new.txt");
    const output = join(workDir(), "out");
    await Bun.write(join(output, "stale.txt"), "stale");

    await expect(replaceOutputDir(tmpDir, output)).rejects.toThrow(
      "already exists",
    );
    expect(await listFiles(output)).toEqual(["stale.txt"]);

    await replaceOutputDir(tmpDir, output, true);
    expect(await listFiles(output)).toEqual(["new.txt"]);
  });
});

describe("removeDir", () => {
  test("中身ごと消し、なくてもエラーにしない", async () => {
    const dir = join(workDir(), "dir");
    await Bun.write(join(dir, "nested/file.txt"), "x");

    await removeDir(dir);
    await removeDir(dir);

    expect(await readdir(workDir())).toEqual([]);
  });
});
