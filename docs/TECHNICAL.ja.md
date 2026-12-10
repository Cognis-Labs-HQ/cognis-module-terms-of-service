# 技術情報

法務文書モジュールはMarkdownを版ごとに公開し、現在公開されている文書一式へのアカウントの明示的な同意を記録します。登録、ログイン後の同意確認、公開文書、管理者向け報告を統合します。

## インターフェース

公開Composerページは `/terms-of-service`、`/privacy-policy`、`/eula` です。固定slugは `terms-of-service`、`privacy-policy`、`eula` で、HTTPルートの基点は `/api/v1/modules/terms-of-service` です。

| メソッドとサフィックス      | アクセスと結果                                                         |
| --------------------------- | ---------------------------------------------------------------------- |
| `GET /public`               | 匿名で取得できる公開済み文書の一覧。                                   |
| `GET /public/:slug`         | 匿名で取得する現在のMarkdown。未公開は `404 not_published`。           |
| `GET /documents`            | 管理者向けの現在の文書一覧。                                           |
| `PUT /documents/:slug`      | 管理者の公開処理。空でない `{markdown}`、ボディは1,000,000バイトまで。 |
| `GET /consent`              | ログイン済みアカウントの現在の同意状況。                               |
| `POST /consent`             | `{accepted: true, versions: {slug: hash}}` による同意。                |
| `GET /consent-report/:slug` | 管理者向けアカウント別同意報告。                                       |
| `GET /consent-diff/:slug`   | 同意した版と最新版の比較。                                             |

同意には現在公開中のすべての版が必要です。不正または不足する組み合わせは `400`、古い版は競合となります。履歴を取得できない場合は空の差分ではなく、比較できないことを明示します。

同意バージョンを比較するエンドポイントは、公開フロー `terms-of-service:consentDiff` の `validate`、`execute`、`present` を順に実行します。モジュールのフック ID は `terms-of-service:consentDiff.validate`、`terms-of-service:consentDiff.execute`、`terms-of-service:consentDiff.present` です。

### インストール済みコマンドの構文

```text
cognisctl modules:terms-of-service:documents
cognisctl modules:terms-of-service:consent
```

## 設定

モジュール設定フォームはありません。管理者は法務セクションで固定の3文書を作成します。保存は `docs:versionStore` に不変の版を公開し、プレビューは下書きの表示だけです。`db:executor` で `terms_of_service_consents` に同意を保存します。無効化・再起動でも内容は維持され、アンインストールでの消去には `deleteContent` が必要です。

登録には `auth:onboarding`、ほかに文書比較、アカウント、フッター、オフライン規則のホスト契約が必要です。完全な要件はマニフェストに宣言され、必須機能がない場合は初期化を拒否します。

## 動作

### 公開と閲覧

Composerが配置と見出しナビゲーションを管理します。匿名の閲覧者にはアカウント操作のない文書枠、ログイン済みには通常のシェルを表示します。フッターに含めるのは公開済み文書だけです。`?view=changes` は `ui:documentDiff` を通して、同意済みの版と最新版の比較を要求します。

エディターは下書きMarkdownと公開済み内容を分けます。保存は公開、破棄は復元です。閉じる・エディターを取り除く際は未保存変更の保護を適用し、不変の公開版は削除しません。報告にはアカウント検索、すべて・同意済み・未同意、10行ごとのページ分割、同意した版と最新のハッシュがあります。公開時に再計算し、表示中の報告は5秒ごとに更新します。

### 同意と登録

`session:isAuthenticated` で確認されたアカウントセッションでは、認証時とフォアグラウンドの5秒ごとの確認で、各公開文書を独立して調べます。単一の同意ダイアログに未同意文書を表示し、必要なすべてのチェックを選ぶまで送信できず、公開中の版一式を記録します。拒否はホストのログアウトを使い、公開文書ページではこのダイアログを表示しません。法的文書が公開されている場合、モジュールは `share:loadContent` の `checkRequirements` でゲストの同意を確認します。リビジョンは文書の版と共有リンクから決まります。`share:respondToContentRequirement` を通じてモジュールが翻訳済みのダイアログを表示し、送信されたリビジョンをサーバー側で検証してからコンテンツを開きます。 ゲスト同意ダイアログのガイドでは、文書の確認、同意して共有アイテムを開く操作を案内します。対象とヘルプの操作は、開いているダイアログに紐づきます。

「アカウントを作成」を押すと、作成前に共通の同意ダイアログが開きます。ダイアログには公開済み文書へのリンクがあり、確認して同意した版だけを記録します。 登録はバージョン1の `auth:onboarding` 契約で `terms-of-service:consent:status` と `terms-of-service:consent:record` だけを提供します。Authが検証済みアカウントを供給し、資格情報の範囲と有効期間を検証します。モジュールは非同期処理の前後で権限を確認し、準備フロー自体は検証のみで同意を保存できません。公開と同意はストアをまたぐトランザクションではなく、同時公開ですぐに再同意が必要になる場合があります。応答を失っただけでは書き込み結果は判断できません。

### オフラインとライフサイクル

サーバー確認済みの同意スナップショットはアカウント単位です。既知の未同意版はオフライン閲覧とキューの再送を止め、オフラインでは同意できません。キャッシュ失敗時はオフライン許可を取り消しますが、オンライン確認は続けます。復旧後は再認証と規則更新の後に再送します。通常のエンドポイントの一時的な不通はログに残して再確認し、翻訳不足は同意確認を迂回せず伝播します。

無効化でフック、フッター、定期確認を解除します。アカウント削除では当該同意を削除します。ユーザーと管理者のガイドは閲覧、下書き・プレビュー、既存の同意状況を扱い、代理で同意や公開をしません。

サーバーが同意を受理すると、アカウント利用者とゲストに確認通知を表示します。ゲスト向けガイドは任意です。起動できない場合も同意の操作は利用できます。

ゲストとログイン済みの利用者は同じ必須の同意ダイアログとチェック欄を使います。ゲストは同意を送信すると共有アイテムを開けます。

## セキュリティ

公開と全アカウント報告には管理者権限が必要で、公開Markdownは匿名で閲覧できます。同意のIDはセッションのクレームまたはAuthの登録操作コンテキストから取得し、クライアント指定のアカウントIDは使いません。正確な現行版への明示的な同意が必要です。資格の失効とDB書き込みは別処理で、遅い中断ではコミット済み内容を取り消せません。本文や資格情報をログへ含めず、診断と翻訳済みエラーはホスト機能を使います。

## リファレンス

- [manifest.json](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/manifest.json)
- [bootstrap.js](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/bootstrap.js)
- [Cognis](https://github.com/Cognis-Labs-HQ/Cognis/blob/HEAD/src/docs/modules/external/TECHNICAL.en.md)

- [api/routes/documents/index.js](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/api/routes/documents/index.js)
- [api/consent/onboarding.js](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/api/consent/onboarding.js)
- [api/store.js](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/api/store.js)
- [cli/index.js](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/cli/index.js)

- [ホストのモジュール・文書標準](https://github.com/Cognis-Labs-HQ/Cognis/blob/HEAD/src/docs/standard/TECHNICAL.ja.md)
