# XiuAI Homebrew Tap

[English](./README.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [日本語](./README.ja.md) | **Русский**

Официальный Homebrew tap для **[XIU](https://xiu.ai/ru/integrations)** — десктопного приложения для macOS от команды XiuAI, предназначенного для подключения и переключения AI-агентов программирования (Claude Code, Codex и др.) с автоматическим резервным копированием и восстановлением конфигураций.

## Установка (macOS Apple Silicon, macOS 12+)

```bash
brew install --cask xiuai-labs/tap/xiu
```

Или сначала подключите tap:

```bash
brew tap xiuai-labs/tap
brew install --cask xiu
```

## Безопасность и проверка целостности

- Подписано сертификатом Apple Developer ID Application и прошло нотаризацию Apple (квитанции прикреплены к `.app` и `.dmg`)
- Без локального прокси-сервера трафика: XIU записывает стандартные файлы конфигурации клиентов с предпросмотром diff и автоматическим резервным копированием перед изменением
- Опубликованные контрольные суммы SHA256: `https://cli.xiu.ai/desktop/alpha/v<version>/checksums.txt`

## Удаление

Перед окончательным удалением откройте в XIU раздел **Settings > Account** («Настройки > Аккаунт») и выполните **Disconnect all and clean up** («Отключить всё и очистить»), чтобы аккуратно восстановить локальные конфигурации агентов.

```bash
brew uninstall --cask xiuai-labs/tap/xiu
```

## Ссылки

- Страница продукта: https://xiu.ai/ru/integrations
- Документация: https://docs.xiu.ai/ru/router/integrations/
- Шаблоны конфигураций: https://github.com/xiuai-labs/xiu-examples
- Открытый верификатор подлинности LLM API: https://github.com/xiuai-labs/api-verify (онлайн-проверка: https://xiu.ai/ru/verify)
- Обратная связь и ошибки: откройте Issue в этом репозитории или напишите на `contact@xiu.ai`
