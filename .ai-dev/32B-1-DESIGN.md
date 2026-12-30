# 32B-1 デザイン研究
v51.55 main 5ffe1f83、workflow 52721319822 success。構文検査のみ、実描画未確認。研究のみ、Ver変更なし。
既存 presentation_effects の burst, radiance, shockwave, particles, afterimage, fracture, glow, prism32, metal32, gloss32 と個別タイムラインを活用。
06 放射状閃光 motion_radiance 1450ms: 黒紺/白金。0–160ms細い放射線収束、160–300ms中心局所発光、300–1100ms文字と放射線外向き移動、1100–1450ms残光。サンレイ研磨の方向性反射をCSS conic gradientで再現。12層目標。
07 光の収束 motion_focus 1700ms: 深青/シアン/銀。0–400ms四方向の細い光が中心へ、400–520ms圧縮と局所光、520–1400ms文字保持、1400–1700ms細線に収束。回折格子とプリズム。14層目標。
08 衝撃波 motion_shockwave 1500ms: 黒/銅/橙。0–180ms暗い中心、180ms内輪、270ms外輪、文字は衝撃に合わせ短い拡縮、350–1200ms保持。円は縦横比維持、ニュートンリング風の薄膜色は外輪のみ。12層目標。
09 多重残像 motion_echo 1550ms: 黒紫/青紫/銀。0–330ms左右にずれた文字シルエット3枚が順次合体、330–1250ms本体文字、1250–1550ms逆方向へ残像退場。低品質は残像1枚。ホログラム分光色は残像のみ。12層目標。
10 亀裂・破砕 motion_shatter 1800ms: 黒/氷青/銀。0–220ms細い亀裂、220–450ms分割片が外向きに移動・回転、450–1450ms文字保持、1450–1800ms残片消失。クラックドアイス箔・ダイヤモンドカット風の固定多角形、決定的な座標。16–20層目標、軽量は4片程度。
共通: 主文字の暗い縁と明るい面、光は文字を覆わない、局所光のみ、連続点滅なし、transform/opacity中心。新規候補 radial rays, converging beams, elliptical ring (aspect ratio preserve), spectral text echoes, polygon shards. 既存エンジンの32層上限、1–2秒、ID通信維持。画像なし。低品質6–10層目標。実装時に全11既存+5新規の登録整合性、高低品質、盤面/全画面、終了後DOM解放、Chromium/WebKitを検査。実機負荷と見栄えは未確認。次32B-2。
