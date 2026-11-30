import { cp, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { YAML } from "bun";
import { INSTRUCTIONS_FILE } from "@/constants";
import type { BundlePlan } from "@/types";

export async function writeBundle(plan: BundlePlan, dir: string) {
  await mkdir(dir, { recursive: true });
  await Bun.write(join(dir, "config.yaml"), toYaml(plan.config));

  if (plan.instructionsSource) {
    await Bun.write(
      join(dir, INSTRUCTIONS_FILE),
      Bun.file(plan.instructionsSource),
    );
  }

  for (const skill of plan.skills) {
    await cp(skill.source, join(dir, "skills", skill.name), {
      recursive: true,
    });
  }

  for (const [name, agent] of Object.entries(plan.agents)) {
    await writeBundle(agent, join(dir, "agents", name));
  }
}

function toYaml(config: unknown): string {
  // 同じオブジェクトを共有していると YAML のアンカーになるため、複製して共有を外す
  return YAML.stringify(JSON.parse(JSON.stringify(config)), null, 2) + "\n";
}
