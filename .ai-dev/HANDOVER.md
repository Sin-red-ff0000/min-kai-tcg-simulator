# 開発引き継ぎ（最初に読む）
更新: 2026-12-30 / 機能17候補
次工程: 18 総合テスト。feature17-touch-fix に機能17実装、main未反映。静的31成功、実動作未検証。タッチ対応PCのマウス操作改善は未対応。
DEV-01〜06、09完了。07候補 dev07-structure / cbe67d8a は未公開、08全ツリー未取得、10静的統合検査済み・実動作未検証。
開始時はROADMAP.jsonと最新コミットを確認。mainと候補を混同しない。read-context.jsで検索・部分取得、patch-context.jsでpreview、SHA照合後に更新。run-checks.jsで静的検査。失敗時は公開しない。索引が古ければ再生成。結果は短く、全文・Base64は出力しない。
終了時は進捗、コミット、検査結果、未解決事項を記録。record-progress.jsはDEV工程用（機能14以降は別途対応）。
