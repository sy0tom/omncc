# テストの方針

| 種類 | 場所         | 内容                                                    |
| ---- | ------------ | ------------------------------------------------------- |
| ut   | `tests/ut/`  | 層(cli、usecase、domain、infrastructure、exception)ごと |
| it   | `tests/it/`  | `main` を呼び、正常と異常のときのメッセージを確かめる   |
| e2e  | `tests/e2e/` | shell から実行し、出力したファイルの構成を確かめる      |

## カバレッジ

- ut だけで測り、層ごとに行と関数の両方で 90% 以上にする。
- Bun の閾値は全体でしか判定できないため、層ごとの判定は `scripts/checkLayerCoverage.ts` で行う。
- `bun run test:coverage` で、測定と層ごとの判定をまとめて実行する。

## fixtures と出力

- 入力の設定とリソースは `tests/fixtures/<ケース名>/` に置く。
- ut と it は一時ディレクトリに出力し、テストごとに消す。
- e2e の出力は `tests/e2e/output/<ケース名>/` に残る(git 管理外)。次に e2e を実行したときに消える。
