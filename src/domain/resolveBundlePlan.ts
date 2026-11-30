import { join, resolve } from "node:path";
import { INSTRUCTIONS_FILE, SKILL_FILE } from "@/constants";
import { OmncBuildError } from "@/exception";
import type {
  AgentName,
  AgentResourceConfig,
  BundlePlan,
  OmncConfig,
  OmncResourcesConfig,
  OmnigentFields,
  PathProbe,
  SkillName,
  SkillPlan,
} from "@/types";

// ---- 内部で使う型 ----

interface ResourceSources {
  skills: Map<SkillName, string>;
  agents: Map<AgentName, string>;
}

interface SourceContext {
  baseDir: string;
  probe: PathProbe;
  errors: string[];
}

/** 元のリソースに問題があればエラーメッセージを返す */
type SourceCheck = (
  source: string,
  path: string,
  probe: PathProbe,
) => string | undefined;

interface ResolveContext extends SourceContext {
  resources: OmncResourcesConfig;
  /** 元のリソースが見つかったものだけを持つ */
  sources: ResourceSources;
}

// ---- 入口 ----

/**
 * omncc の設定から書き出す内容を決める。
 * omnigent の設定の妥当性は omnigent に任せ、omncc_resources とその参照だけを検証する。
 * ファイルの確認は probe を通して行い、エラーはまとめて OmncBuildError で投げる。
 */
export function resolveBundlePlan(
  omncConfig: OmncConfig,
  baseDir: string,
  probe: PathProbe,
): BundlePlan {
  const errors: string[] = [];
  const resources = omncConfig.omncc_resources ?? {};
  const sources = resolveResourceSources(resources, { baseDir, probe, errors });

  const { omncc_resources: _, ...rootFields } = omncConfig;
  const context: ResolveContext = {
    resources,
    sources,
    baseDir,
    probe,
    errors,
  };
  const plan = resolveBundle(rootFields, "root", [], context);

  if (errors.length > 0) {
    throw new OmncBuildError(errors);
  }
  return plan;
}

// ---- 1. 元のリソースの確認 ----

/** 参照されているかに関わらず、定義したリソースの元のファイルがあるかを確かめる */
function resolveResourceSources(
  resources: OmncResourcesConfig,
  context: SourceContext,
): ResourceSources {
  return {
    skills: resolveSources(
      "skill",
      resources.skills,
      checkSkillSource,
      context,
    ),
    agents: resolveSources(
      "agent",
      resources.agents,
      checkAgentSource,
      context,
    ),
  };
}

function resolveSources(
  kind: "skill" | "agent",
  group: Record<string, { path?: unknown }> | undefined,
  checkSource: SourceCheck,
  { baseDir, probe, errors }: SourceContext,
): Map<string, string> {
  const sources = new Map<string, string>();
  for (const [name, resource] of Object.entries(group ?? {})) {
    const label = `${kind} "${name}"`;
    if (!isSafeDirName(name)) {
      errors.push(`${label}: name cannot be used as a directory name`);
      continue;
    }
    if (typeof resource?.path !== "string") {
      errors.push(`${label}: path is required`);
      continue;
    }
    const source = resolve(baseDir, resource.path);
    const error = checkSource(source, resource.path, probe);
    if (error) {
      errors.push(`${label}: ${error}`);
    } else {
      sources.set(name, source);
    }
  }
  return sources;
}

const checkSkillSource: SourceCheck = (source, path, probe) => {
  if (probe(source) !== "dir") return `${path} is not a directory`;
  if (probe(join(source, SKILL_FILE)) !== "file") {
    return `${path}/${SKILL_FILE} does not exist`;
  }
};

const checkAgentSource: SourceCheck = (source, path, probe) => {
  if (probe(source) !== "file") return `${path} does not exist`;
};

// ---- 2. bundle の組み立て(ルートから subagent へ再帰する) ----

function resolveBundle(
  fields: OmnigentFields,
  label: string,
  ancestors: AgentName[],
  context: ResolveContext,
): BundlePlan {
  const { skills, tools, ...rest } = fields;
  const config: OmnigentFields = { ...rest };
  const plan: BundlePlan = { config, skills: [], agents: {} };

  const instructionsSource = resolveInstructionsFile(
    rest.instructions,
    context,
  );
  if (instructionsSource) {
    plan.instructionsSource = instructionsSource;
    config.instructions = INSTRUCTIONS_FILE;
  }

  const skillNames = readNameList(skills, `${label}.skills`, context.errors);
  if (skillNames.length > 0) {
    plan.skills = skillNames.flatMap((name) => {
      const skill = resolveSkill(name, label, context);
      return skill ? [skill] : [];
    });
    config.skills = skillNames;
  }

  if (tools !== undefined) {
    config.tools = resolveTools(tools, label, ancestors, plan, context);
  }
  return plan;
}

function resolveInstructionsFile(
  instructions: unknown,
  context: ResolveContext,
): string | undefined {
  if (typeof instructions !== "string" || instructions.includes("\n")) {
    return undefined;
  }
  const source = resolve(context.baseDir, instructions);
  return context.probe(source) === "file" ? source : undefined;
}

function resolveSkill(
  name: SkillName,
  label: string,
  context: ResolveContext,
): SkillPlan | undefined {
  if (!Object.hasOwn(context.resources.skills ?? {}, name)) {
    context.errors.push(
      `${label}: skill "${name}" is not defined in omncc_resources.skills`,
    );
    return undefined;
  }
  const source = context.sources.skills.get(name);
  return source ? { name, source } : undefined;
}

function resolveTools(
  tools: unknown,
  label: string,
  ancestors: AgentName[],
  plan: BundlePlan,
  context: ResolveContext,
): unknown {
  if (!isRecord(tools)) {
    context.errors.push(`${label}.tools: must be a mapping`);
    return tools;
  }
  for (const [toolName, tool] of Object.entries(tools)) {
    if (toolName === "agents") continue;
    if (!isRecord(tool) || tool.type !== "mcp") {
      context.errors.push(
        `${label}.tools.${toolName}: only "type: mcp" tools are supported`,
      );
    }
  }

  const agentNames = readNameList(
    tools.agents,
    `${label}.tools.agents`,
    context.errors,
  );
  for (const name of agentNames) {
    const agent = resolveAgent(name, label, ancestors, context);
    if (agent) plan.agents[name] = agent;
  }
  return tools;
}

function resolveAgent(
  name: AgentName,
  label: string,
  ancestors: AgentName[],
  context: ResolveContext,
): BundlePlan | undefined {
  if (ancestors.includes(name)) {
    const cycle = [...ancestors, name].join(" -> ");
    context.errors.push(`agent "${name}": circular reference (${cycle})`);
    return undefined;
  }
  const agents = context.resources.agents ?? {};
  if (!Object.hasOwn(agents, name)) {
    context.errors.push(
      `${label}: agent "${name}" is not defined in omncc_resources.agents`,
    );
    return undefined;
  }

  const { path: _, ...fields } = agents[name] as AgentResourceConfig;
  const agentFields: OmnigentFields = { spec_version: 1, name, ...fields };
  const plan = resolveBundle(
    agentFields,
    `agent "${name}"`,
    [...ancestors, name],
    context,
  );

  const source = context.sources.agents.get(name);
  if (source) {
    plan.instructionsSource = source;
    plan.config.instructions = INSTRUCTIONS_FILE;
  }
  return plan;
}

// ---- 補助 ----

function isSafeDirName(name: string): boolean {
  return name !== "" && name !== "." && name !== ".." && !/[/\\]/.test(name);
}

function readNameList(
  value: unknown,
  label: string,
  errors: string[],
): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || !value.every((v) => typeof v === "string")) {
    errors.push(`${label}: must be a list of names`);
    return [];
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
