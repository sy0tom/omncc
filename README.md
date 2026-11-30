# omncc

omnigent の YAML を踏襲した omncc 形式の設定を、
omnigent のディレクトリ形式(bundle)に変換する CLI。

subagent ごとの skills を、元のファイルからコピーして配置する。
これにより、複数の subagent で使う skill を 1 か所で管理できる。

## 使い方

[Bun](https://bun.com/) 1.4.5 以上が要る。Node.js では動かない。

```bash
bunx @sy0tom/omncc build path/to/omnc.yaml -o out/support-agent
omnigent run out/support-agent
```

常に使う場合は、`bun add -g @sy0tom/omncc` で入れて `omncc build ...` で実行する。

| オプション              | 内容                                            |
| ----------------------- | ----------------------------------------------- |
| `-o, --output <output>` | 出力先。省くとカレントの `<config のベース名>/` |
| `-f, --force`           | 出力先が既にあるときに置き換える                |

## 設定の書き方

omnigent の設定に `omncc_resources` を足し、skill と subagent の元のパスを定義する。
ルートと subagent からは、定義した名前で参照する。

```yaml
name: support-agent
skills: [code-convention]
tools:
  agents: [code-reviewer]

omncc_resources:
  skills:
    code-convention: { path: skills/code-convention }
  agents:
    code-reviewer:
      path: agents/code-reviewer.md
      skills: [code-convention]
```

## ドキュメント

| ドキュメント                                                 | 内容                                              |
| ------------------------------------------------------------ | ------------------------------------------------- |
| [docs/spec/](docs/spec/README.md)                            | 入力と出力の形式、変換のルール、検証              |
| [docs/develop/setup.md](docs/develop/setup.md)               | 開発環境のセットアップとよく使うコマンド          |
| [docs/develop/tech-stack.md](docs/develop/tech-stack.md)     | 技術スタックとソースの構成                        |
| [docs/develop/test-policy.md](docs/develop/test-policy.md)   | テストの種類とカバレッジの方針                    |
| [docs/develop/ci.md](docs/develop/ci.md)                     | CI のジョブ、action の固定、fork からの PR の扱い |
| [docs/develop/dependencies.md](docs/develop/dependencies.md) | Renovate と Dependabot による依存の更新           |
| [docs/develop/release.md](docs/develop/release.md)           | release-please と npm への公開                    |
