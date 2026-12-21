# XiuAI Homebrew Tap

[English](./README.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | **日本語** | [Русский](./README.ru.md)

**[XIU](https://xiu.ai/ja/integrations)** の公式 Homebrew Tap です。XIU は、AI コーディングエージェント（Claude Code、Codex など）の接続と切り替えを、設定ファイルの自動バックアップおよび復元機能付きで行える XiuAI 開発・保守の macOS デスクトップアプリです。

## インストール（macOS Apple Silicon、macOS 12+）

```bash
brew install --cask xiuai-labs/tap/xiu
```

または先に Tap を追加してインストールします：

```bash
brew tap xiuai-labs/tap
brew install --cask xiu
```

## セキュリティと検証

- Apple Developer ID Application 証明書による署名および公証済み（`.app` および `.dmg` に公証チケットをステープル済み）
- ローカルトラフィックプロキシなし：XIU は標準のクライアント設定ファイルを書き込み、編集前に差分プレビューと自動バックアップを作成します
- 公開 SHA256 チェックサム：`https://cli.xiu.ai/desktop/alpha/v<version>/checksums.txt`

## アンインストール

完全にアンインストールする前に、XIU 内の **Settings > Account**（設定 > アカウント）で **Disconnect all and clean up**（すべて切断してクリーンアップ）を実行し、ローカルのエージェント設定ファイルをきれいに復元してください。

```bash
brew uninstall --cask xiuai-labs/tap/xiu
```

## リンク

- 製品ページ：[https://xiu.ai/ja/integrations](https://xiu.ai/ja/integrations)
- ドキュメント：[https://docs.xiu.ai/ja/router/integrations/](https://docs.xiu.ai/ja/router/integrations/)
- スターター設定集：[https://github.com/xiuai-labs/xiu-examples](https://github.com/xiuai-labs/xiu-examples)
- オープンソース LLM API 正規性検証ツール：[https://github.com/xiuai-labs/api-verify](https://github.com/xiuai-labs/api-verify)（オンラインチェッカー：[https://xiu.ai/ja/verify](https://xiu.ai/ja/verify)）
- 不具合報告・フィードバック：このリポジトリで Issue を作成するか、`contact@xiu.ai` までご連絡ください
