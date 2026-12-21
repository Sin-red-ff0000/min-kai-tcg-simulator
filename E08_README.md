# v51.39 E08 引き継ぎ
E07を基準に通信時刻の有限値検証、部屋単位の重複判定、同期送信例外時の再生解除、追加素材の取得成功時のキャッシュ保存を修正。Service Workerのキャッシュ名を更新。
Muse: v51.38からはE08差分ZIPをルートへ展開。既にE07適用済みなら同じ差分を適用可能。他の改修がある場合はindex.htmlを上書きせず差分統合。完全版は別ディレクトリに展開して確認。GitHubへの公開は未実施。
素材追加: python devtools/manage_presentations.py pack SOURCE.json PACKAGE.zip / install PACKAGE.zip --dry-run / install PACKAGE.zip / validate。既存ID上書き不可。追加素材の初回取得にはネット接続が必要。
確認済み: Chromium 390/1024pxの模擬盤面、8データ、同時再生、重複拒否、OFF、NaN拒否、同期送信例外、時間終了。node構文検査、登録検証。
未確認: 本体起動、実対戦・Supabase接続、iPhone実機、キャッシュの実ブラウザ検証、既存機能の全回帰、非同期送信失敗。仮画像スタンプ2種類。公開前に2端末で対戦し6種を双方から発動、拡縮・反転・OFF・退出・再接続・旧スタンプを確認すること。
