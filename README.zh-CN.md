# XiuAI Homebrew Tap

[English](./README.md) | **简体中文** | [繁體中文](./README.zh-TW.md) | [日本語](./README.ja.md) | [Русский](./README.ru.md)

**[XIU](https://xiu.ai/zh/integrations)** 官方 Homebrew Tap —— 由 XiuAI 开发和维护的 macOS 桌面端应用，用于一键接入并切换 AI 编程工具（Claude Code、Codex 等），自带配置文件自动备份与一键还原。

## 安装（macOS Apple Silicon，macOS 12+）

```bash
brew install --cask xiuai-labs/tap/xiu
```

或先添加 Tap 再安装：

```bash
brew tap xiuai-labs/tap
brew install --cask xiu
```

## 安全与完整性校验

- 使用 Apple Developer ID Application 证书签名并通过苹果公证（`.app` 与 `.dmg` 均已装订公证票据）
- 无本地流量代理：XIU 直接写入标准客户端配置文件，修改前提供差异预览并自动创建备份
- 公开发布的 SHA256 校验和：`https://cli.xiu.ai/desktop/alpha/v<version>/checksums.txt`

## 卸载

彻底卸载前，请先在 XIU 内进入 **Settings > Account**（设置 > 账户）并执行 **Disconnect all and clean up**（断开全部连接并清理），确保本地 Agent 配置文件干净还原。

```bash
brew uninstall --cask xiuai-labs/tap/xiu
```

## 相关链接

- 产品主页：[https://xiu.ai/zh/integrations](https://xiu.ai/zh/integrations)
- 接入文档：[https://docs.xiu.ai/router/integrations/](https://docs.xiu.ai/router/integrations/)
- 入门配置示例：[https://github.com/xiuai-labs/xiu-examples](https://github.com/xiuai-labs/xiu-examples)
- 开源 LLM API 真实性验证器：[https://github.com/xiuai-labs/api-verify](https://github.com/xiuai-labs/api-verify)（在线验证中心：[https://xiu.ai/zh/verify](https://xiu.ai/zh/verify)）
- 问题与反馈：在本仓库提交 Issue，或发送邮件至 `contact@xiu.ai`
