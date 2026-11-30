import type { AgentName, OmnigentFields, SkillName } from "./OmncConfig";

/** 1 つの bundle(ルートか agents/<name>/)に書き出す内容 */
export interface BundlePlan {
  config: OmnigentFields;
  instructionsSource?: string;
  skills: SkillPlan[];
  agents: Record<AgentName, BundlePlan>;
}

export interface SkillPlan {
  name: SkillName;
  source: string;
}
