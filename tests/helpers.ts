import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { afterEach, beforeEach } from "bun:test";
import { YAML } from "bun";

export const FIXTURES_DIR = join(import.meta.dir, "fixtures");

export function fixturePath(...segments: string[]): string {
  return join(FIXTURES_DIR, ...segments);
}

export function fixtureConfig(name: string): string {
  return fixturePath(name, "omnc.yaml");
}

/** テストごとに空の一時ディレクトリを用意し、終わったら消す */
export function useWorkDir(): () => string {
  let workDir = "";
  beforeEach(async () => {
    workDir = await mkdtemp(join(tmpdir(), "omncc-test-"));
  });
  afterEach(async () => {
    await rm(workDir, { recursive: true, force: true });
  });
  return () => workDir;
}

export async function listFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)))
    .toSorted();
}

export async function readYaml(path: string): Promise<any> {
  return YAML.parse(await Bun.file(path).text());
}

export async function readText(path: string): Promise<string> {
  return Bun.file(path).text();
}
