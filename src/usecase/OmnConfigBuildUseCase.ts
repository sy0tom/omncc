import { basename, dirname, resolve } from "node:path";
import { resolveBundlePlan } from "@/domain";
import {
  assertOutputDirWritable,
  fsPathProbe,
  loadOmncConfig,
  makeTmpDirBeside,
  removeDir,
  replaceOutputDir,
  writeBundle,
} from "@/infrastructure";

function buildOmniConfigBuildUseCase() {
  return {
    execute: async (
      config: string,
      options: { output?: string; force?: boolean },
    ): Promise<string> => {
      const { output, force } = options;
      const omncConfig = await loadOmncConfig(config);
      const plan = resolveBundlePlan(
        omncConfig,
        dirname(resolve(config)),
        fsPathProbe,
      );

      const outputDir = resolve(resolveOutputDir(config, output));
      assertOutputDirWritable(outputDir, force);

      const tmpDir = await makeTmpDirBeside(outputDir);
      try {
        await writeBundle(plan, tmpDir);
        await replaceOutputDir(tmpDir, outputDir, force);
      } catch (error) {
        await removeDir(tmpDir);
        throw error;
      }
      return outputDir;
    },
  };
}

function resolveOutputDir(config: string, output?: string): string {
  return output ?? basename(config).replace(/\.[^.]*$/, "");
}

export { buildOmniConfigBuildUseCase };
