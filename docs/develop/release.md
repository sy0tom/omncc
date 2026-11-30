# リリース

`main` への merge から、release-please がリリース PR を作る。
リリース PR を merge すると、tag と GitHub Release を作り、npm に公開する。
workflow は [.github/workflows/release.yml](../../.github/workflows/release.yml)。

| ジョブ           | 内容                                                                       |
| ---------------- | -------------------------------------------------------------------------- |
| `release-please` | リリース PR を作る、更新する。merge されたら tag と GitHub Release を作る  |
| `publish`        | リリースができたら、承認を待ち、tag の時点を build して `npm publish` する |

## 版の決め方

release-please は、`main` の commit の要約行(Conventional Commits)から版を決める。
squash merge では PR のタイトルが要約行になるので、PR のタイトルを Conventional Commits にする。

| 要約行の種類                       | 1.0.0 より前 | 1.0.0 以降 |
| ---------------------------------- | ------------ | ---------- |
| `feat`                             | minor        | minor      |
| `fix`、`perf`                      | patch        | patch      |
| `!` 付き、または `BREAKING CHANGE` | minor        | major      |
| `chore`、`ci`、`docs`、`test` など | 上げない     | 上げない   |

- Conventional Commits でない要約行は、release-please が読めずに飛ばす。
- 版を指定するときは、`release-please-config.json` の `packages."."` に `release-as` を足す。
  その版を出したら `release-as` を消す。残すと、次のリリース PR も同じ版になる。
- `CHANGELOG.md` と `.release-please-manifest.json` は release-please が書く。手で直さない。

## 公開の認証

npm には `@sy0tom/omncc` の名前で公開する。
`omncc` は既存の `once` に近すぎるとして npm に拒否されるため、スコープを付けている。
コマンドの名前は `bin` で決まるので `omncc` のまま。

npm には Trusted Publishing(GitHub Actions の OIDC)で公開し、npm のトークンを置かない。
provenance も付く。

| 設定                          | 場所                                     | 値                                                |
| ----------------------------- | ---------------------------------------- | ------------------------------------------------- |
| Trusted Publisher             | npmjs.com の `@sy0tom/omncc` の Settings | `sy0tom/omncc`、`release.yml`、環境 `npm`         |
| 変数 `NPM_TRUSTED_PUBLISHING` | GitHub の Settings → Variables           | `true` のときだけ `publish` が動く                |
| 環境 `npm`                    | GitHub の Settings → Environments        | `v*` の tag からだけ使える。`sy0tom` の承認が要る |

`publish` は承認を待って止まる。Actions の実行の画面で Review deployments から承認する。

## release-please のトークン

`GITHUB_TOKEN` で作った PR では CI が動かず、`main` の必須の checks を満たせない。
そのため、GitHub App のトークンでリリース PR を作る。

1. GitHub App を作る(Settings → Developer settings → GitHub Apps)。
   - Webhook: 無効にする。
   - Repository permissions: Contents、Issues、Pull requests を Read and write、
     Metadata を Read-only。Issues はリリース PR のラベルに使う。
2. App を `sy0tom/omncc` だけに install する。
3. omncc の Settings に登録する。
   - Variables: `RELEASE_APP_CLIENT_ID` に App の Client ID。
   - Secrets: `RELEASE_APP_PRIVATE_KEY` に App の秘密鍵(`.pem` の中身)。

## 最初の公開

Trusted Publisher は npm に既にあるパッケージにしか設定できない。
そのため、最初の版は手元から公開する。

0.1.0 は `omncc` の名前で npm に拒否されたため、npm での最初の版は 0.1.1 になる。

1. リリース PR(0.1.1)を merge する。`v0.1.1` の tag と GitHub Release ができる。
   変数 `NPM_TRUSTED_PUBLISHING` がないので、`publish` は動かない。
2. tag の時点から公開する。npm のアカウントで 2FA を有効にしておく。

   ```bash
   git switch --detach v0.1.1
   bun install --frozen-lockfile
   npm login
   npm publish --access public
   ```

3. npmjs.com で `@sy0tom/omncc` の Trusted Publisher を上の表のとおりに設定する。
   Publishing access は「Require two-factor authentication and disallow tokens」にする。
4. 変数 `NPM_TRUSTED_PUBLISHING` を `true` にする。
   次のリリースから、`publish` が自動で公開する。
