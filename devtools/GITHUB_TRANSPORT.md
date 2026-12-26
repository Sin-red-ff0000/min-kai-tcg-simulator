# Python → ChatGPT GitHub 接続

開発者専用。プレイヤー向けUI・対戦処理は変更しない。PythonにGitHubの認証情報を渡さない。

## 仕組み

- github_transport.py が入力ファイルのサイズ、SHA-256、Git blob SHA、分割数を返す。
- github_connector_bridge.js の uploadFile は ChatGPT のツール実行環境で使用する。Pythonの標準出力を直接受け、6144バイトずつBase64で読み取り、GitHub接続の create_blob に送る。会話にBase64を出さない。
- 転送中に元ファイルが変わった場合、分割結果が壊れた場合、GitHubのSHAが一致しない場合は失敗扱いにする。
- 1ファイルの上限は2 MiB（実際の接続で確認済みの最大サイズは375173バイト。上限値はローカルテスト済み）。
- blobを作っただけでは公開ブランチのファイルは更新されない。

## 新規登録（スタンプ／カットイン共通）

新規登録は [PRESENTATION_REGISTRATION.md](PRESENTATION_REGISTRATION.md) の一括登録ツールを優先する。以下は従来の単体転送手順。

## 使い方（ChatGPT側）

1. 添付画像をローカルの作業領域に取得する。取得できない場合は停止し、画像の再添付を依頼する。
2. 対象リポジトリの最新の登録一覧と登録済みJSONに対して add_stamp.py を実行し、生成されたスタンプJSONと registry.json を確認する。テスト時は隔離した作業領域を使用する。
3. github_connector_bridge.js の確認済みの uploadFile 関数を、Python実行とGitHub接続の両方が利用できるツール実行環境で実行する。ローカルのreaderと実際のpathを渡す。

```js
const result = await uploadFile({
  repo: "Sin-red-ff0000/min-kai-tcg-simulator",
  reader: "devtools/github_transport.py",
  path: "stamps/stamp_example.json"
});
```

4. 本番登録の指示があるときのみ、スタンプJSONとregistry.jsonのblob SHAを使って最新のmainを基に1つのtree・commitを作成し、非強制・期待HEAD付きでrefを更新する。HEADが変わっていたら登録一覧を再取得し、重複検査からやり直す。テストではmainを動かさない。
5. コミット後、対象ファイルを読み戻し、blob SHAと登録一覧の対応を確認する。

このJSは一般のブラウザやPython単体では実行できない。ChatGPTのPython実行とGitHub接続を同じ処理から呼べる環境が必要。接続がない環境で成功と報告しない。

## テスト

```sh
python -m unittest discover -s devtools -p test_add_stamp.py -v
python -m unittest discover -s devtools -p test_github_transport.py -v
node devtools/test_github_connector_bridge.js
```

実接続テスト: 134836バイトのWebPの読み戻しでBase64全体が一致。既存のadd_stamp.pyによる375173バイトのスタンプJSONと145バイトのregistry.jsonを転送し、未参照のGitコミットから読み戻してSHAと関連を確認済み。合成画像のみ使用。
