# XiuAI Homebrew Tap

**English** | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [日本語](./README.ja.md) | [Русский](./README.ru.md)

Official Homebrew tap for **[XIU](https://xiu.ai/integrations)** — a macOS desktop app built and maintained by XiuAI to connect and switch AI coding agent apps (Claude Code, Codex, and more) with automatic config backups and restore.

## Install (macOS Apple Silicon, macOS 12+)

```bash
brew install --cask xiuai-labs/tap/xiu
```

Or tap first:

```bash
brew tap xiuai-labs/tap
brew install --cask xiu
```

## Security & Verification

- Signed with Apple Developer ID Application certificate and notarized (`.app` and `.dmg` stapled)
- No local traffic proxy: XIU writes standard client config files with preview diffs and automatic backups before editing
- Published SHA256 checksums: `https://cli.xiu.ai/desktop/alpha/v<version>/checksums.txt`

## Uninstall

Before uninstalling permanently, run **Disconnect all and clean up** in **Settings > Account** inside XIU so your local agent configs are restored cleanly.

```bash
brew uninstall --cask xiuai-labs/tap/xiu
```

## Links

- Product page: https://xiu.ai/integrations
- Documentation: https://docs.xiu.ai/en/router/integrations/
- Starter configs: https://github.com/xiuai-labs/xiu-examples
- Open-source LLM API authenticity verifier: https://github.com/xiuai-labs/api-verify (online checker: https://xiu.ai/verify)
- Issues & feedback: open an issue in this repository or contact `contact@xiu.ai`
