/** omnigent の設定としてそのまま引き継ぐキー */
export type OmnigentFields = Record<string, unknown>;

export interface OmncConfig extends OmnigentFields {
  instructions?: unknown;
  skills?: SkillName[];
  tools?: ToolsConfig;
  omncc_resources?: OmncResourcesConfig;
}

export interface ToolsConfig extends OmnigentFields {
  agents?: AgentName[];
}

export interface McpToolConfig extends OmnigentFields {
  type: "mcp";
}

export interface OmncResourcesConfig {
  skills?: Record<SkillName, SkillResourceConfig>;
  agents?: Record<AgentName, AgentResourceConfig>;
}

export interface SkillResourceConfig {
  /** `SKILL.md` を含むディレクトリ */
  path: string;
}

export interface AgentResourceConfig extends OmnigentFields {
  /** AGENTS.md としてコピーするプロンプトのファイル */
  path: string;
  skills?: SkillName[];
  tools?: ToolsConfig;
}

export type SkillName = string;
export type AgentName = string;
