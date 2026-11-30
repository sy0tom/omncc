# AGENTS.md

omncc 形式の YAML を omnigent のディレクトリ形式(bundle)に変換する CLI。

## ルール

- Node.js、npm、vite ではなく Bun を使う(`bun install`、`bun test`、`bun check`、`bunx`)。
- 層の依存の向き(cli → usecase → domain、infrastructure)を守る。domain ではファイルに触れない。
- 別のディレクトリは `@/<ディレクトリ>` のエイリアスで、各ディレクトリの `index.ts` を通して import する。
- omncc は omncc の設定だけを検証する。omnigent の設定の制約は omnigent に任せる。
- コードを変えたら `bun run typecheck`、`bun run lint`、`bun run format:check`、
  `bun test` を通す。
  ut のカバレッジは層ごとに 90% 以上を保つ(`bun run test:coverage`)。
- pre-commit の hook を `--no-verify` で飛ばさない。
- PR のタイトルは Conventional Commits(`feat: ...`、`fix: ...`)にする。
  squash merge の要約行になり、release-please が版を決めるのに使う。
- 仕様や開発の方法が変わるときは、`docs/` の該当ファイルも更新する。

## 参照先

必要になったときに読む。

| いつ読むか                                                  | ファイル                                                                                        |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 入力と出力の形式、変換のルール、検証を確かめる、変える      | [docs/spec/README.md](docs/spec/README.md)                                                      |
| 開発環境を用意する、コマンドを実行する                      | [docs/develop/setup.md](docs/develop/setup.md)                                                  |
| ファイルを追加する、どの層に置くかを決める                  | [docs/develop/tech-stack.md](docs/develop/tech-stack.md)                                        |
| テストを追加する、fixtures を作る、カバレッジを見る         | [docs/develop/test-policy.md](docs/develop/test-policy.md)                                      |
| workflow を変える、CI の失敗を調べる、fork の PR を承認する | [docs/develop/ci.md](docs/develop/ci.md)                                                        |
| 依存を足す、更新する、Renovate と Dependabot の PR を扱う   | [docs/develop/dependencies.md](docs/develop/dependencies.md)                                    |
| リリースする、npm への公開の設定を変える                    | [docs/develop/release.md](docs/develop/release.md)                                              |
| omnigent の設定のキーや制約を確かめる                       | [AGENT_YAML_SPEC.md](https://github.com/omnigent-ai/omnigent/blob/main/docs/AGENT_YAML_SPEC.md) |
| Bun の API の使い方を確かめる                               | `node_modules/bun-types/docs/**.mdx`                                                            |
