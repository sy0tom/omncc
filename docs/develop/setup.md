# 開発環境のセットアップ

[Bun](https://bun.com/) を入れてから、依存を入れる。

```bash
bun install
```

`bun install` は `prepare` で `lefthook install` も実行し、pre-commit の hook を入れる。
hook は stage したファイルに `oxlint`、`markdownlint-cli2`、`prettier --check` をかけ、
違反があれば commit を止める。
書式の違反は `bun run format` で直す。

## よく使うコマンド

| コマンド                       | 内容                                                 |
| ------------------------------ | ---------------------------------------------------- |
| `bun run start build <config>` | `src/index.ts` から CLI を実行する                   |
| `bun run build`                | 公開する `dist/index.js` を作る                      |
| `bun test`                     | すべてのテストを実行する                             |
| `bun run test:ut`              | ut だけを実行する(`test:it`、`test:e2e` も同じ)      |
| `bun run test:coverage`        | ut のカバレッジを測り、層ごとに 90% 以上かを確かめる |
| `bun run typecheck`            | 型を検査する                                         |
| `bun run lint`                 | `lint:ts` と `lint:md` を実行する                    |
| `bun run lint:ts`              | oxlint で検査する。警告も失敗にする                  |
| `bun run lint:md`              | markdownlint-cli2 で Markdown を検査する             |
| `bun run format`               | prettier で書式を直す                                |
| `bun run format:check`         | prettier で書式を検査する                            |

テストの方針は [test-policy.md](test-policy.md) を見る。
