# omncc の仕様

omncc 形式の YAML を、omnigent のディレクトリ形式(bundle)に変換する。
omnigent の設定は [AGENT_YAML_SPEC.md][agent-yaml-spec] を見る。

[agent-yaml-spec]: https://github.com/omnigent-ai/omnigent/blob/main/docs/AGENT_YAML_SPEC.md

## CLI

```bash
omncc build <config> [-o <output>] [-f]
```

| オプション              | 内容                                            |
| ----------------------- | ----------------------------------------------- |
| `-o, --output <output>` | 出力先。省くとカレントの `<config のベース名>/` |
| `-f, --force`           | 出力先が既にあるときに置き換える                |

- 出力先が既にあるときは、`-f` がなければエラーにする。
- 一時ディレクトリに組み立ててから出力先へ移動する。
- 途中で失敗したときは一時ディレクトリを消し、出力先は変えない。

## 入力: omncc 形式の YAML

```yaml
spec_version: 1
name: support-agent
instructions: prompts/root.md # ファイルなら AGENTS.md としてコピーする
executor:
  type: omnigent
  config: { harness: codex, model: gpt-5.6-sol }
skills: [code-convention] # ルートのエージェントが使う skill
tools:
  github: { type: mcp, url: https://example.com/mcp } # そのまま引き継ぐ
  agents: [code-implementer, code-reviewer] # omncc_resources.agents を参照する

omncc_resources:
  skills:
    code-convention: { path: skills/code-convention } # SKILL.md を含むディレクトリ
    code-review: { path: skills/code-review }
  agents:
    code-implementer:
      path: agents/code-implementer.md # プロンプト。AGENTS.md としてコピーする
      skills: [code-convention]
      executor: { type: omnigent, config: { harness: claude-sdk } }
      tools: { agents: [code-reviewer] } # 入れ子の subagent も参照できる
    code-reviewer:
      path: agents/code-reviewer.md
      skills: [code-review]
```

すべての設定を使った例は
[tests/fixtures/fullset/omnc.yaml](../../tests/fixtures/fullset/omnc.yaml) にある。

- `omncc_resources` 以外のキーは、omnigent の設定としてルートの `config.yaml` にそのまま引き継ぐ。
- `omncc_resources` は omncc だけが解釈し、出力からは取り除く。
- 相対パスは、omncc の YAML ファイルがあるディレクトリから解決する。

## 出力: omnigent のディレクトリ形式

```text
<output>/
  config.yaml        # omncc_resources を除き、instructions を AGENTS.md にしたもの
  AGENTS.md          # ルートの instructions がファイルのとき
  skills/code-convention/SKILL.md
  agents/code-implementer/
    config.yaml      # spec_version、name、instructions、skills、引き継いだキー
    AGENTS.md
    skills/code-convention/SKILL.md
    agents/code-reviewer/
      ...
```

## 変換のルール

- skill のディレクトリは、中身ごと `skills/<name>/` にコピーする。
- skill は、参照したエージェントの bundle にだけコピーする。
- agent の `path` のファイルは `AGENTS.md` としてコピーする。
  `path` と `skills` 以外のキーは `config.yaml` にそのまま入れる。
- agent の `name` を省いたときは、リソース名を使う。
- `tools.agents` の名前は `omncc_resources.agents` から探し、入れ子を含めて `agents/<name>/` を作る。
- tools は `type: mcp` と `agents` だけを扱う。MCP の内容はそのまま引き継ぎ、MCP が参照するファイルはコピーしない。

## 検証

omncc は omncc の設定だけを検証し、エラーはまとめて報告する。
名前に使える文字や名前の重複など、omnigent の設定の制約は omnigent に任せる。

- 定義したリソースの元がない。参照されていないリソースも確かめる。
  - skill: `path` のディレクトリに `SKILL.md` がない。
  - agent: `path` のファイルがない。`path` は必須。
- `omncc_resources` にない skill 名や agent 名を参照している。
- リソース名に `/` や `..` など、ディレクトリ名に使えないものがある。
- subagent の参照が循環している。
- `type: mcp` 以外の tool がある。
