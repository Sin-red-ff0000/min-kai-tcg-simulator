# 32A-1 追加研究：カード加工の流用
本体変更なし。ソース部分取得による調査。
確認箇所: fx_trial_preview.html 170–173,249–375,385–470（Canvas 2D、画素計算、原画依存処理、加工式）; index.html 26126–26320（iframe、postMessage、キャッシュ100件、傾斜要求95ms制限）; presentation_engine.js 1–63（WAAPI、合成、品質、レイヤー）。
原画不要の加工式: metal-foil, lacquer-coat, prism, diamond-cut, damascus, guilloche, caustics, circuit, oil-slick, aurora, newton, liquid, molten-metal, gunmetal, heat-titanium, dichroic-film 等。原画の輝度・輪郭・サンプリング依存の加工はそのまま利用しない。
方針: 既存加工iframeを対戦中に呼ばない。カード保存形式・鑑賞処理を変更しない。まず presentation_effects 側に軽量質感処理を追加し、既存式の方向性反射・微細模様・局所光を移植。CSS/SVGで再現できるものを優先。必要なら小さな手続き生成Canvasを一度生成して再利用し、光の移動はtransform/opacity。毎フレーム全画素再計算しない。文字は背景クリップ等の互換性確認、単色フォールバック。外部素材・画像通信なし。
32A-2: 高速横断=赤黒メタル＋グロス、二重斬撃=金属箔＋ダマスカス、交差斬撃=銀箔＋プリズム、左右衝突=ガンメタル＋青赤反射、上下挟撃=銀箔＋光導回路。軽量時は主形状・文字を残し微細模様を省く。既存ID維持、追加IDのみ通信、Ver更新。将来の共通化はカード加工の回帰テスト後に判断。
未実施: 実際の加工出力比較、ブラウザ性能計測、移植コード、実機検証。95msは要求間隔でFPS測定値ではない。