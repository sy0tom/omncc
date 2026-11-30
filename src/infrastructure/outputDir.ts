import { existsSync } from "node:fs";
import { mkdir, rename, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { randomUUIDv7 } from "bun";

export function assertOutputDirWritable(outputDir: string, force = false) {
  if (existsSync(outputDir) && !force) {
    throw new Error(`Output directory ${outputDir} already exists`);
  }
}

/** rename が別のデバイスをまたがないよう、出力先と同じ親ディレクトリに作る */
export async function makeTmpDirBeside(outputDir: string): Promise<string> {
  const tmpDir = join(dirname(outputDir), `.omncc-tmp-${randomUUIDv7()}`);
  await mkdir(tmpDir, { recursive: true });
  return tmpDir;
}

export async function replaceOutputDir(
  tmpDir: string,
  outputDir: string,
  force = false,
) {
  assertOutputDirWritable(outputDir, force);
  await removeDir(outputDir);
  await rename(tmpDir, outputDir);
}

export async function removeDir(dir: string) {
  await rm(dir, { recursive: true, force: true });
}
