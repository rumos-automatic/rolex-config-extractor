# Changelog

All notable changes to this project will be documented in this file.

## [2.0.0] - 2026-01-11

### Added
- サイドパネル方式に変更（Chrome Side Panel API使用）
- リアルタイム進捗表示
  - 現在処理中のモデル名
  - 進捗バー（X/14モデル）
  - 抽出件数カウンター
  - 詳細ログ表示
- 抽出停止機能
- 進捗メッセージのbackground経由中継

### Changed
- ポップアップ方式からサイドパネル方式に移行
- content.jsで進捗をchrome.runtime.sendMessageで送信
- ページ遷移しても進捗確認可能に

### Fixed
- chrome.storage API使用時のエラーを修正（storage依存を削除）
- コンテンツスクリプト接続エラーの改善（pingハンドラー追加）

## [1.0.0] - 2026-01-11

### Added
- 初期リリース
- Rolex設定ページから14モデルの情報を抽出
- ポップアップUIで抽出開始
- CSV自動ダウンロード機能
- ダイアル選択肢の取得
- 日本語対応（UTF-8 BOM付きCSV）

### Known Issues
- 一部モデルでダイアル選択肢が取得できない場合がある
- 全組み合わせ（素材×ベゼル×ブレスレット×ダイアル）は未実装
