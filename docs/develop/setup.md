# 開発環境のセットアップ

[Bun](https://bun.com/) を入れてから、依存を入れる。

```bash
bun install
```

## よく使うコマンド

| コマンド                       | 内容                                                 |
| ------------------------------ | ---------------------------------------------------- |
| `bun run start build <config>` | `src/index.ts` から CLI を実行する                   |
| `bun test`                     | すべてのテストを実行する                             |
| `bun run test:ut`              | ut だけを実行する(`test:it`、`test:e2e` も同じ)      |
| `bun run test:coverage`        | ut のカバレッジを測り、層ごとに 90% 以上かを確かめる |
| `bun run typecheck`            | 型を検査する                                         |

テストの方針は [test-policy.md](test-policy.md) を見る。
