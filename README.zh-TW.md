# XiuAI Homebrew Tap

[English](./README.md) | [简体中文](./README.zh-CN.md) | **繁體中文** | [日本語](./README.ja.md) | [Русский](./README.ru.md)

**[XIU](https://xiu.ai/zh-hant/integrations)** 官方 Homebrew Tap —— 由 XiuAI 開發與維護的 macOS 桌面應用程式，用來連線並切換 AI 程式設計 Agent 應用（Claude Code、Codex 等），內建組態檔自動備份與還原功能。

## 安裝（macOS Apple Silicon，macOS 12+）

```bash
brew install --cask xiuai-labs/tap/xiu
```

或先加入 Tap 再安裝：

```bash
brew tap xiuai-labs/tap
brew install --cask xiu
```

## 安全性與驗證

- 採用 Apple Developer ID Application 憑證簽章並通過 Apple 公證（`.app` 與 `.dmg` 皆已封裝公證票證）
- 無本機流量代理：XIU 寫入標準用戶端組態檔，編輯前提供差異預覽並自動建立備份
- 公開發布的 SHA256 校驗和：`https://cli.xiu.ai/desktop/alpha/v<version>/checksums.txt`

## 解除安裝

永久解除安裝前，請先在 XIU 中前往 **Settings > Account**（設定 > 帳戶）並執行 **Disconnect all and clean up**（中斷全部連線並清理），確保本機 Agent 組態檔完整還原。

```bash
brew uninstall --cask xiuai-labs/tap/xiu
```

## 相關連結

- 產品頁面：[https://xiu.ai/zh-hant/integrations](https://xiu.ai/zh-hant/integrations)
- 技術文件：[https://docs.xiu.ai/zh-hant/router/integrations/](https://docs.xiu.ai/zh-hant/router/integrations/)
- 入門組態範本：[https://github.com/xiuai-labs/xiu-examples](https://github.com/xiuai-labs/xiu-examples)
- 開源 LLM API 真實性驗證器：[https://github.com/xiuai-labs/api-verify](https://github.com/xiuai-labs/api-verify)（線上驗證中心：[https://xiu.ai/zh-hant/verify](https://xiu.ai/zh-hant/verify)）
- 問題與回饋：於本儲存庫開啟 Issue，或聯絡 `contact@xiu.ai`
