# 技術スタック

| 用途       | 使うもの                                                                    |
| ---------- | --------------------------------------------------------------------------- |
| 実行環境   | Bun(YAML の読み書き、ファイル操作、テストも Bun の機能を使う)               |
| 言語       | TypeScript 7(型の検査は `bun check`)                                        |
| CLI        | commander                                                                   |
| lint       | oxlint(`.oxlintrc.json`)                                                    |
| Markdown   | markdownlint-cli2(`.markdownlint-cli2.jsonc`。行は 80 文字以内、表は対象外) |
| 依存の更新 | Renovate、Dependabot([dependencies.md](dependencies.md))                    |
| 書式       | prettier(`.prettierrc.json`)                                                |
| git hook   | lefthook(`lefthook.yml`)                                                    |

## ソースの構成

依存の向きは cli → usecase → domain、infrastructure の一方向にする。

| ディレクトリ          | 役割                                                  |
| --------------------- | ----------------------------------------------------- |
| `src/index.ts`        | エントリポイント。`main(argv)` が終了コードを返す     |
| `src/cli/`            | コマンドとオプションの定義                            |
| `src/usecase/`        | 読み込み、検証、書き出しの流れをまとめる              |
| `src/domain/`         | 設定の検証と bundle の組み立て。ファイルには触れない  |
| `src/infrastructure/` | 設定の読み込み、ファイルの存在確認、bundle の書き出し |
| `src/types/`          | 層をまたいで使う型                                    |
| `src/exception/`      | 層をまたいで使う例外                                  |
| `src/constants.ts`    | 層をまたいで使う定数                                  |

- 各ディレクトリに `index.ts` を置き、外からはそこを通して import する。
- 別のディレクトリは `@/<ディレクトリ>` のエイリアスで、同じディレクトリは相対パスで import する。
- domain はファイルの存在確認を `PathProbe` で受け取り、テストでは差し替える。
