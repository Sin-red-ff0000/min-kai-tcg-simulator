# スタンプ・カットイン共通登録（開発者専用）

添付画像の取得とGitHub転送はChatGPT側の既存接続機能を使用する。ゲーム内に登録画面は追加しない。

## 登録データ

JSONの配列で指定する。1件から20件まで、スタンプとカットインの混在可。

```json
[
  {"type":"stamp","name":"スタンプ名","image":"image.png"},
  {"type":"cutin","name":"カットイン名","theme":"attack"},
  {"type":"cutin","name":"画像演出","theme":"arrival","image":"band.png","durationMs":1600,"opacity":0.85}
]
```

- スタンプは画像必須、カットインは名称のみでも可。
- カットインのテーマ: effect（効果）、attack（攻撃）、pain（ペイン）、arrival（降臨）、battle（バトル）、end（終了）。
- durationMs: 1000〜2000。色 color / light は #RRGGBB、帯の高さ height は盤面比率の1〜100、帯の opacity は0〜1。text で表示文字を名称と変更できる。
- cutin の effects は circuit/slash/fracture/radiance/chevron/horizon/frame/streaks/shine/flash/ornament/rings から最大8種類。preset は slide_right_to_left/swift/heavy/regal/calm/phase。画像の imageOpacity は0〜1、imageHeight は1〜100。画像付き演出は showText:false で文字なしにできる。
- stamp の preset は pop / stamp_shake、height は1〜100。
- PNG/JPEG/WebPの静止画。透明部分を保持してWebPに変換。スタンプは最大512×512、カットインは最大1024×512。画像は定義JSONと別ファイルに保存し、既存の相対パス読み込みを利用する。既存の埋め込み画像は変更しない。

## 実行手順

1. 対象リポジトリの最新mainのコミットSHAを取得し、そのコミットから両方の登録一覧と登録済み定義をローカルに取得する。ファイルのGit SHAが一致することを確認する。添付画像を取得できない場合は停止し再添付を依頼する。
2. spec.jsonを作る（画像パスはspecの位置を基準）。ステージ出力先は新規ディレクトリにする。
3. Pythonでステージを作る。元の登録一覧を書き換えず、重複・設定・画像を一括検証する。

```sh
python devtools/register_presentations.py --root snapshot --spec spec.json --out staged --base-commit PINNED_SHA
```

4. ChatGPTのツール実行環境で確認済みの github_connector_bridge.js と presentation_batch_bridge.js を読み込み、下記を実行。単体のブラウザやPythonから直接呼ぶ機能ではない。

```js
const result = await publishPresentationBatch({
  repo: "Sin-red-ff0000/min-kai-tcg-simulator",
  reader: "devtools/github_transport.py",
  stageDir: "staged",
  publish: false
});
```

publish=false（既定）は未参照コミットの作成・全ファイルの読み戻しまでで、本番mainを動かさない。実際の登録指示がある場合のみ publish=true を指定する。両方の登録一覧と素材を一つのコミットにする。既存ファイルのSHA、登録先の未使用、ステージのSHA、コミット読み戻し、mainの更新競合を検証する。mainが変化していたら最新からステージを再生成する。

既存 add_stamp.py は従来の互換用。新規のスタンプ／カットイン登録にはこちらを優先する。プレイヤーUI、盤面、オンライン通信、演出エンジンには変更を加えない。

## 検証

```sh
python -m unittest discover -s devtools -p test_register_presentations.py -v
node devtools/test_presentation_batch_bridge.js
# 任意: Pillow、Playwright、Chromium を用意して既存エンジンで再生
python devtools/verify_presentation_batch_render.py --engine-dir .
```

実接続テストでは合成画像、画像付きカットイン、文字カットインの3件と登録一覧を一つの未参照コミットに転送し、全7ファイルのSHAが一致した。
