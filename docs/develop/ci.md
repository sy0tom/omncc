# CI

`main` と `release/**` に向く PR と、`main` への push で
[.github/workflows/ci.yml](../../.github/workflows/ci.yml) が動く。

| ジョブ                 | 内容                                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------ |
| `typecheck`            | `bun run typecheck`                                                                  |
| `validate`             | `renovate-config-validator --strict` で `renovate.json` を検証する                   |
| `lint`                 | `bun run lint`(oxlint と markdownlint)と `bun run format:check`                      |
| `test (test:coverage)` | ut を実行し、層ごとのカバレッジが 90% 以上かを確かめる                               |
| `test (test:it)`       | it を実行する                                                                        |
| `test (test:e2e)`      | e2e を実行する                                                                       |
| `build`                | `dist` を build し、`--version` と fullset の build、`npm pack --dry-run` を実行する |
| `actions-lock`         | `gh actions-lock --verify` で `actions.lock` が古くないかを確かめる                  |
| `dependabot-automerge` | Dependabot の PR に更新の種類のラベルを付け、minor と patch を merge する            |

## action の固定

action は `.github/workflows/actions.lock` で commit に固定する。
workflow を変えたら、lockfile を作り直してコミットする。

```bash
gh extension install github/gh-actions-lock   # 初回のみ
gh actions-lock
```

- workflow には正確なタグ(例: `@v7.0.1`)を書く。リリースから 3 日経っていないタグは使わない。
- Bun のバージョンは、`oven-sh/setup-bun` の `bun-version` で固定する。

## fork からの PR

公開リポジトリのため、外部の貢献者の PR は、すべて maintainer が承認するまで workflow が動かない
(Settings → Actions → General の「Require approval for all external contributors」)。
承認する前に、PR の変更(特に `.github/` と `package.json` の scripts)を確かめる。
