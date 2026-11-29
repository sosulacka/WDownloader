# Сборка Wdownloader

## Windows

Установите Node.js 24, Rust stable, Microsoft C++ Build Tools с пакетом Desktop development with C++ и WebView2 Runtime. Для разработки и тестов понадобятся `npm ci` и команды ниже. [Требования Tauri](https://v2.tauri.app/start/prerequisites/)

| Команда | Результат |
| --- | --- |
| `npm run desktop` | Окно приложения с нативными вызовами |
| `npm run dev` | Локальный интерфейс на `http://127.0.0.1:1420` |
| `npm run build` | Проверка Astro и TypeScript, сборка в `dist/` |
| `npm test` | Тесты TypeScript |
| `cargo test --manifest-path src-tauri/Cargo.toml --locked` | Тесты Rust |
| `npm run setup:tools` | Загрузка yt-dlp, FFmpeg и Deno в `tools/` |
| `npm run setup:build` | Установщик Windows в `dist-installer/` |

Astro гидратирует интерфейс React. Rust принимает параметры через Tauri, запускает yt-dlp и FFmpeg и отдаёт события очереди, предпросмотра и установки компонентов. Настройки и текущая редакция принятия хранятся локально. Изменяя условия или политику, обновите `legal/revision.txt`, чтобы обе платформы запросили принятие заново.

Установщик компилируется отдельно из `installer/`. Его build script копирует общие токены, кнопки и стили пасхалки из `src/styles/` в каталог сборки. Онлайн-установщик загружает внешние компоненты при первом запуске приложения. Существующие офлайн-артефакты относятся к старым версиям.

## Демо, баннеры и аудит

Установите Chromium командой `npx playwright install chromium` или задайте `WD_BROWSER` с путём к локальному Chromium. На Windows скрипты используют установленный Chrome при его наличии. Для GIF нужен FFmpeg из `tools/` или `PATH`. Путь можно переопределить через `WD_FFMPEG`.

- `npm run demo:gifs` генерирует GIF, PNG и WebM в `docs/assets/demo/`. Аргументы после `--` ограничивают список сцен, например `npm run demo:gifs -- hero trim`.
- `npm run design:banners` снимает интерфейс по двум темам и языкам, затем пересобирает баннеры.
- `npm run design:audit -- after` снимает матрицу экранов из текущего `dist/`. Сначала выполните `npm run build`. `WD_AUDIT_QUICK=1` оставит настольные снимки 1320×900 и полный прогон установщика. Для исходной версии установите `WD_AUDIT_BASELINE` на каталог проекта с её `dist/` и `installer/ui/`, доступный внутри репозитория, и задайте `WD_LEGAL_REVISION=2026-11-28`.
- При `npm run dev` откройте `/?demo=1`. Для фикстур установщика, очереди и ошибок используйте скрипты Playwright. Параметр `scenario=queue` или `scenario=tools-error` выбирает фикстуру в браузерном демо. Продакшен-сборка не включает точку входа демо.

Исходники баннеров находятся в `design/banner/`. Снимки показывают фактический интерфейс с синтетическим медиа. [Отчёт аудита](design-audit/report.md)

## Android

Android использует общий интерфейс и движок Rust. Скрипт из `android/` собирает проект Tauri через Android SDK 36 и NDK. [Сборка и тестирование Android](../android/README.md)
