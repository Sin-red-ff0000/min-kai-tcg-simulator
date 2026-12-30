# 32A-1 演出研究
研究のみ。本体・Ver変更なし。次は32A-2。
既存 presentation_engine.js / presentation_effects.js / presentation_online.js のレイヤー、WAAPI、品質、ID通信を再利用。最大32層、1000–2000ms。画像・音声・外部フォント不要。
参考: https://www.ibm.com/design/language/animation/classic-principles/ ; https://media.gdcvault.com/gdc2018/presentations/Lyndon_Michael_ZipThwackPing.pdf ; https://media.gdcvault.com/GDC%2B2022/Speaker%2BSlides/VFXasagamedesignlanguage_Nguyen_An-Tim.pdf
予兆→主動作→余韻、視線誘導、速度差、二次動作、明暗差を採用。
| ID案 | 名称 | ms | 衝撃ms | 文字保持ms | 色 | 構成 |
|---|---|---:|---|---|---|---|
| motion_swift | 高速横断 | 1300 | 130 | 220–1020 | 赤黒白金 | 右から帯、遅れて文字、背景線、左退場 |
| motion_double | 二重斬撃 | 1550 | 190,370 | 400–1250 | 琥珀金白 | 平行斬撃2本、2撃目強調、背後Ⅱ |
| motion_cross | 交差斬撃 | 1600 | 160,340 | 360–1300 | 紫紅紫銀 | 逆方向斬撃、交点光と円波 |
| motion_clash | 左右衝突 | 1700 | 280,480 | 500–1400 | 赤青白 | 左右帯衝突、青押返し、短い文字振動 |
| motion_clamp | 上下挟撃 | 1650 | 310 | 340–1350 | 紫紺銀白 | 上下装飾枠、中央文字固定、光沢 |
名称・IDは制作時に既存registryとの重複確認。Wカウント等は用途例でありルール自動処理なし。
共通追加候補: 金属調帯、細線装飾、斜め刃、左右衝突パネル、上下枠、短い残像、局所光。既存blade/shockwave/particles/afterimage/glowを活用。新規effectは固定描画、動きはtransform/opacity。必須層は文字・主形状・主動作。高品質10–18層、軽量6–9層を目標。optionalで装飾削減。低品質でshine/streaks/flashが非表示になる点に注意。局所閃光のみ、連続点滅なし。reduced-motion時は静的表示を検討。盤面操作を妨げない。既存演出ID・ターンエンド処理変更なし。
制作時: registry登録、SWキャッシュ確認、Ver更新、構文・JSON・全5種の高低品質ブラウザ再生/終了/DOM解放/盤面と全体表示確認。旧版受信互換性確認。実機負荷は未測定。静止構図案のみ、実際のエンジンでの試作比較は未実施。
