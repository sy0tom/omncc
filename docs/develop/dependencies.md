# 依存の更新

依存の更新の PR は、Renovate と Dependabot が作る。

| ツール     | 担当すること                                                              | 設定                                                   |
| ---------- | ------------------------------------------------------------------------- | ------------------------------------------------------ |
| Renovate   | `package.json` と `bun.lock`、`.github/workflows/` の action、runner、Bun | [renovate.json](../../renovate.json)                   |
| Dependabot | すべての依存のセキュリティ更新                                            | [.github/dependabot.yml](../../.github/dependabot.yml) |

- リリースから 3 日経ってから PR を作る(Renovate の `minimumReleaseAge`)。
- Renovate は、action の更新と同じ PR で `actions.lock` も作り直す。
  `gh actions-lock` のバージョンは `renovate.json` の `constraints.ghActionsLock` で固定し、
  CI の `actions-lock` のジョブと同じバージョンにそろえる。
- Renovate の PR のタイトルは Conventional Commits にする(`semanticCommits`)。
  `dependencies` の更新は `fix(deps):` で patch のリリースになり、
  `devDependencies`、action、runner の更新は `chore(deps):` でリリースにならない。
- Renovate は `vulnerabilityAlerts` を無効にしている。
  セキュリティ更新は、Dependabot alerts で検知し、Dependabot security updates が PR を作る。
- `dependabot.yml` の `open-pull-requests-limit: 0` で、Dependabot の通常の更新は止めている。
  このファイルは、セキュリティ更新の PR に付けるラベルの設定にだけ使う。

## merge

| 更新の種類      | merge                         |
| --------------- | ----------------------------- |
| major           | 手動でレビューして merge する |
| minor(0.x 以外) | CI が通ったら自動で merge     |
| minor(0.x)      | 手動でレビューして merge する |
| patch           | CI が通ったら自動で merge     |

0.x の minor は、semver では破壊的変更を含みうるため、自動で merge しない。
自動の merge は、Renovate は自身で、Dependabot は CI の `dependabot-automerge` のジョブで行う。

## ラベル

| ラベル                    | 付ける PR                      |
| ------------------------- | ------------------------------ |
| `dependencies`            | すべての依存の更新             |
| `renovate`、`dependabot`  | 作ったツール                   |
| `bun`、`github-actions`   | 更新したファイル(マネージャー) |
| `major`、`minor`、`patch` | 更新の種類                     |
| `security`                | Dependabot のセキュリティ更新  |
