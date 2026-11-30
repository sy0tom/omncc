import { YAML } from "bun";
import { OmncBuildError } from "@/exception";
import type { OmncConfig } from "@/types";

export async function loadOmncConfig(config: string): Promise<OmncConfig> {
  const file = Bun.file(config);
  if (!(await file.exists())) {
    throw new Error(`Config file ${config} does not exist`);
  }
  const parsed = YAML.parse(await file.text());
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new OmncBuildError([`${config}: top level must be a mapping`]);
  }
  return parsed as OmncConfig;
}
