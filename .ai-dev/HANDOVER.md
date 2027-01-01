# 開発引き継ぎ（最初に読む）
更新: 2026-12-30 / 31F
次工程: 実対戦・操作検証後に正式版判定。v51.42-rc1 は機能17まで実装、18〜19のブラウザ起動検査3/3合格（run 52622633813）。
未検証: 実機操作、対戦同期、保存互換性、カード加工、実際のドラッグ操作、DEV-08全ツリー監査。正式版の判定は保留。
開始時はROADMAP.jsonと最新コミットを確認。部分取得・SHA照合・静的検査を使用し、全文・Base64は出力しない。

本体更新ごとに表示Verを更新する。v51.43: 手札内の位置交換、スマホ3列折返し。

## v51.44
ゾーン間移動時にレスト解除。同一ゾーン内は維持。共通移動処理の82ケース検査合格。実機・オンライン未検証。次はターンエンド連動。今後本体更新ごとにVer更新。

## v51.45
デッキにバトルフェイズ、その他デッキにターンエンドを初期登録。ゾーン別変更可。ターンエンドで自分のレスト解除、演出OFFでも処理。オンライン実機未検証。

## v51.46 / 25
画面Ver表記のPC・Android・iPhone相当ブラウザ検査合格。実際のオンライン対戦同期は未検証。次は26。

## v51.48 / 26A
ゾーン一覧で複数選択、一括移動。サーバー管理デッキ制限維持。実機未検証。次は26B。

## v51.49 / 26A
移動ショートカットの個人設定・順序変更。実機未検証。次は31。

## v51.50 / 26A
盤面レイアウト設定。実機未検証。次は31B。

## v51.51 / 26A
演出種類別設定・操作履歴一覧。実機未検証。次は31C。

## v51.52 / 26A
公開盤面同期の直列化・失敗時再試行・旧セッション応答破棄。実通信未検証。次は31D。

## 31D / v51.52
PC・Android・iPhone相当の起動、Ver、横溢れ、演出API、列数設定保存の検査合格。実対戦・再接続・ドラッグは未検証。正式版保留。本体変更なしのためVer据置。

## 31E–31F / v51.52
31D run 52683018228、31E run 52683179220 合格。模擬100重複同期要求は同時1件・次回予約1件。非対戦時送信なし。初期画面転送1574692 bytes、17リソース、2208 DOM。演出OFF保存復元合格。実操作・実通信・再接続・対戦中負荷・不要ファイル参照監査は未完了。正式版保留。本体変更なし。検査用ワークフローはdev07-structureに保持。

## v51.53
ターンエンドの盤面参照・ローカル検証対応・再試行修正。実対戦未検証。

## v51.54
演出設定を2列化。描画品質は全幅。

## v51.55
32A-2: five cutins and lightweight finishes. Browser visual verification pending.

## v51.56
32A remake + 32B-2: ten cutins, opaque foreground text. Browser visual verification pending.

## v51.57
Width-based clipped cutin stage, thinner text outline, versioned scripts and browser playback gate.

## v51.58
32R: refined swift band prototype; other cutins unchanged.


### VAR-02 verification (R54, 2027-01-01)
- 73 variable cutins × 3 language modes: 219/219 passed Chromium 393×852 DOM/SVG/Canvas label audit; zero page errors.
- GitHub Actions run 53105412364, audit commit aa7e369c63b7925063c2081ca6c44f9605c94726.
- VAR-02 basic text conversion and rendering complete. Visual clipping, old decorative labels, long text and actual iOS remain VAR-03/09 scope.
- Next: VAR-03. Main simulator unchanged.


### VAR-03 verification (R56)
- 657/657 passed Chromium 393×852 audit, run 53107161749, commit ebc535936d24568ad93934ac5077390166542d5a. Zero page errors.
- Short/normal/max labels, three language modes, DOM width, visible SVG viewport and bilingual bounding-box overlap checks passed at 65% playback. Non-rendered SVG definitions and intentional echoes excluded.
- VAR-03 complete within automated scope. Canvas pixel overlap, actual iOS readability and full timeline visual checks deferred to VAR-09.
- Next VAR-04 palette linkage. Main simulator unchanged.

### VAR-04 R58
- Run 53110060257 passed 1095/1095, zero page errors. Six palettes ×73 plus 657 layout cases. Visual palette quality deferred to VAR-09.
- VAR-05/06 browser UI checks added; results pending. Main unchanged.

### VAR-05 R58
- Runs 53110496075 and 53110846449 passed 1095 render cases, 11 UI cases and 12 responsive cases. VAR-05 complete within Chromium scope; iOS physical device pending VAR-09.
- VAR-06 persistence/export/import audit added; pending CI.

### VAR-06/07
- VAR-06 run 53111127344 passed all 1124 cases, no page errors.
- R59 inline same-origin SVG effect images for clock control; four clock path tests added, CI pending. Main unchanged.

### VAR-07/08
- R59 run 53111920841 passed four clock paths and prior 1124 cases, zero page errors. Fixed SVG visual comparison pending VAR-09.
- VAR-08 audit added for 85 roundtrips and 10 invalid packets; actual multiplayer transport pending VAR-10.

### VAR-08/09
- Run 53112124068 passed 85 roundtrips and 10 invalid packets, max tested 363 bytes, zero page errors. Live transport deferred to VAR-10.
- VAR-09 all 85 default playback and cleanup audit added, pending CI. Visual quality, real iOS and sustained load still unverified.

### VAR-10 / v51.59
- VAR-09 run 53112481184 passed 1308 cases. Main catalog switched to 85 studio cutins, clock runtime and signal codec connected, service worker updated. Existing studio per-ID saved settings read on send. Main browser regression, in-board editor/preset UI, live transport and visual checks pending.

### v51.60–51.61
- Run 53114078165 passed 1314 cases including six main checks. v51.61 adds local preview and preset JSON import/export, version/cache bumped. Updated audit pending. Actual two-client transport, physical iOS, JSON roundtrip in main remain unverified.

### VAR-10 completion / v51.62
- Run 53116061462 at 249904c9125ef0a105b1a7b98197099c7c93d85d passed 1324 checks (1308 studio + 16 main), zero page errors. All 85 playback checks passed. JSON actual export/import and simulated send/receive, duplicate/invalid/wrong-room rejection passed. Fixed offsetParent visibility detection using client rects and computed visibility. Implementation and automated acceptance complete. Physical iOS and real two-client server transport remain manual acceptance; do not claim verified. Main version v51.62.
