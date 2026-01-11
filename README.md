# Rolex Config Extractor

Rolex公式サイトの時計設定ページから、全モデルの設定情報を自動抽出し、CSVファイルとして出力するChrome拡張機能。

## 機能

- Rolex公式サイト（rolex.com/watches/configure）から時計設定データを自動抽出
- サイドパネルでリアルタイム進捗表示
- 抽出中の停止機能
- CSV形式で自動ダウンロード（Excel対応UTF-8 BOM付き）

## インストール方法

1. このリポジトリをクローンまたはダウンロード
2. Chromeで `chrome://extensions/` を開く
3. 右上の「デベロッパーモード」をON
4. 「パッケージ化されていない拡張機能を読み込む」をクリック
5. `rolex-config-extractor` フォルダを選択

## 使い方

1. [Rolex設定ページ](https://www.rolex.com/ja/watches/configure) を開く
2. 拡張機能アイコンをクリック → サイドパネルが開く
3. 「抽出開始」ボタンをクリック
4. 進捗を確認しながら待機
5. 完了後、CSVファイルが自動ダウンロード

## CSV出力フォーマット

| カラム名 | 内容 |
|---------|------|
| ModelName | モデル名（日本語） |
| ReferenceNo | リファレンス番号 |
| CaseMaterial | ケース素材 |
| CaseSize | ケースサイズ |
| DialSignature | ダイアル上のモデルロゴ |
| BezelPattern | ベゼルパターン |
| DialBaseColor | ダイアル基本色 |
| DialType | ダイアルタイプ（ライト/カラー/ダーク/宝石入り） |
| DialPattern | ダイアルパターン |
| DialHasGem | 宝石有無（TRUE/FALSE） |
| BraceletPattern | ブレスレットパターン |
| BuybackPrice | 販売価格（円） |

## 技術仕様

- Manifest V3
- Chrome Side Panel API
- Content Script によるDOM操作
- 非同期処理による順次抽出

## ファイル構成

```
rolex-config-extractor/
├── manifest.json          # 拡張機能マニフェスト
├── sidepanel/
│   ├── sidepanel.html     # サイドパネルUI
│   └── sidepanel.js       # サイドパネルロジック
├── scripts/
│   ├── content.js         # コンテンツスクリプト（抽出ロジック）
│   └── background.js      # Service Worker
├── popup/                 # （旧バージョン、現在未使用）
└── icons/                 # アイコン生成ツール
```

## 今後の予定

- [ ] 全素材の組み合わせ抽出
- [ ] 全ベゼルの組み合わせ抽出
- [ ] 全ブレスレットの組み合わせ抽出
- [ ] 全ダイアルの組み合わせ抽出
- [ ] 抽出データのプレビュー機能

## ライセンス

MIT License

## 注意事項

この拡張機能は個人利用を目的としています。Rolex公式サイトへの過度なアクセスは避けてください。
