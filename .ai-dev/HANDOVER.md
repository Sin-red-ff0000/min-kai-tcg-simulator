# 開発引き継ぎ（最初に読む）
更新: 2026-12-30 / DEV-02
対象: main / アプリ基準コミット 43f5401160afdffca39e5643becabfbf41f241b0
開発基盤: DEV-01〜05完了。次はDEV-06。読み込み .ai-dev/read-context.js、更新 .ai-dev/patch-context.js を処理側で利用。更新はpreview後apply、SHA必須。全ツリー未取得。
機能開発: 工程13コミット確認済み、動作未検証。基盤改善後は14へ。15〜20詳細未取得。
開始時: 最新コミット概要を確認し、このファイルとROADMAP.jsonを照合。必要な資料だけ読む。過去チャット全文やindex.html全文をモデルへ渡さない。
終了時: 実装コミット、テスト結果、未解決事項、次工程を更新。未検証を成功としない。中断時は途中状態を記録。
関連: RULES.md / ARCHITECTURE.md / ISSUES.json / TEST_RESULTS.json / DEV-01.md

