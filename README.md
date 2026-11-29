<div align="center">

[English](README.en.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner/banner-dark-ru.png" width="2560" height="800">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/banner/banner-light-ru.png" width="2560" height="800">
  <img src="docs/assets/banner/banner-social-ru.png" width="2560" height="1280" alt="Wdownloader. Окно загрузки видео и аудио">
</picture>

Видео и аудио с YouTube, VK Видео, Twitch, TikTok и SoundCloud. С обрезкой до скачивания.

[![Релиз](https://img.shields.io/github/v/release/sosulacka/WDownloader?style=flat-square&color=933d28)](https://github.com/sosulacka/WDownloader/releases/latest)
[![Скачивания](https://img.shields.io/github/downloads/sosulacka/WDownloader/total?style=flat-square&color=933d28)](https://github.com/sosulacka/WDownloader/releases)
![Windows 10/11](https://img.shields.io/badge/Windows-10%20%2F%2011-933d28?style=flat-square)
[![GPL-3.0](https://img.shields.io/badge/лицензия-GPL--3.0-933d28?style=flat-square)](LICENSE)

<a href="https://github.com/sosulacka/WDownloader/releases/latest"><img alt="Скачать установщик Windows" height="28" src="https://img.shields.io/badge/Скачать-установщик%20Windows-933d28?style=flat-square"></a>

Windows 10/11 x64 · права администратора не нужны

Сборки 3.0.0 из `main` доступны в GitHub Actions. [Windows](https://github.com/sosulacka/WDownloader/actions/workflows/windows.yml?query=branch%3Amain+is%3Asuccess) · [Android](https://github.com/sosulacka/WDownloader/actions/workflows/android.yml?query=branch%3Amain+is%3Asuccess)

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/demo/hero.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/demo/hero-light.gif">
  <img src="docs/assets/demo/hero.gif" width="100%" alt="Вставка ссылки, анализ и скачивание файла">
</picture>

</div>

## Как это выглядит

**Обрезка и предпросмотр** позволяют приблизить участок волны до 8×, выбрать границы и уточнить их тайм-кодом. [Демо обрезки](docs/assets/demo/trim.gif)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screens/trim-dark-ru.png">
  <img src="docs/assets/screens/trim-light-ru.png" width="2560" height="1480" alt="Редактор обрезки с волной, границами и тайм-кодами">
</picture>

**Очередь** показывает скорость, оставшееся время и доступные действия по каждой задаче. [Демо очереди](docs/assets/demo/queue.gif)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screens/queue-dark-ru.png">
  <img src="docs/assets/screens/queue-light-ru.png" width="2560" height="1480" alt="Очередь загрузок с обложками, статусами и прогрессом">
</picture>

**Оформление** включает тёмную, светлую и системную темы, масштаб 85–125% и настройку движения. [Демо тем](docs/assets/demo/themes.gif)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screens/settings-dark-ru.png">
  <img src="docs/assets/screens/settings-light-ru.png" width="2560" height="1480" alt="Настройки темы, масштаба и стиля иконок">
</picture>

## Что можно делать

- **Скачать отдельное видео или трек** с выбором формата и верхней границы качества.
- **Сохранить фрагмент** с точностью до десятой секунды.
- **Смотреть и слушать в приложении** с регулировкой скорости и повтором. [Демо плеера](docs/assets/demo/player.gif)
- **Управлять очередью и историей** с поиском, фильтрами, отменой и повтором.
- **Сохранять обложки и субтитры** в JPG, WebP, SRT или TXT.
- **Обрабатывать звук** с нормализацией громкости, удалением пауз и усилением речи.

<details>
<summary>Другие возможности</summary>

- `Ctrl+L` фокусирует поле ссылки. Можно вставить адрес кнопкой или перетащить ссылку в окно.
- SponsorBlock показывает известные вставки и удаляет их при полной загрузке YouTube.
- История ссылается на готовые файлы. Совпадающие имена получают номера.

</details>

| Площадки | Видео | Аудио |
| --- | --- | --- |
| YouTube, VK Видео, Twitch, TikTok, SoundCloud | MP4, MKV, WebM, MOV | MP3, M4A, WAV, FLAC, Opus, AAC, OGG |

## Установка на Windows

1. Откройте [последний релиз](https://github.com/sosulacka/WDownloader/releases/latest) и скачайте файл с окончанием `-setup.exe`. Архив `-portable.zip` запускается без установки.
2. Запустите установщик, выберите папку и нажмите **Установить**. При появлении SmartScreen проверьте, что файл скачан со страницы проекта, и сверьте SHA-256 с `SHA256SUMS.txt` из релиза. Для проверенного файла Windows может показать **Подробнее → Выполнить в любом случае**.
3. При первом запуске приложение скачает yt-dlp, FFmpeg и Deno из репозиториев поставщиков. [Демо установщика](docs/assets/demo/installer.gif) · [Демо первого запуска](docs/assets/demo/first-run.gif)

Для свежей сборки из `main` откройте последний успешный запуск и скачайте `windows-x64` из раздела **Artifacts**. [Сборки Windows](https://github.com/sosulacka/WDownloader/actions/workflows/windows.yml?query=branch%3Amain+is%3Asuccess)

> [!NOTE]
> Wdownloader работает с отдельными видео, записями завершённых трансляций и треками. Плейлисты и прямые эфиры не поддерживаются. Выбранное разрешение ограничивает качество сверху. Площадки могут требовать вход и проверять IP и регион. Для разрешённого скачивания можно импортировать файл своей сессии в настройках.

## Android

В каталоге [android](android/) лежит порт для Android 10 и новее с общим Rust-движком и интерфейсом Wdownloader. Он принимает ссылки через меню **Поделиться**, сохраняет файлы в **Загрузки / Wdownloader** и хранит историю на устройстве. Команды сборки, проверочные APK и отличия от Windows описаны в [инструкции Android](android/README.md).

Если YouTube требует входа при анализе ссылки, кнопка **Импортировать сессию YouTube** открывает выбор файла и повторяет анализ после импорта. APK для ARM64 лежит в артефакте `wdownloader-android-arm64-debug` последней успешной сборки. [Сборки Android](https://github.com/sosulacka/WDownloader/actions/workflows/android.yml?query=branch%3Amain+is%3Asuccess)

## Разработка

Подробности сборки, архитектуры, локального демо и пересборки ассетов есть в [документации разработчика](docs/DEVELOPMENT.md). Windows-версия использует Tauri, Rust, React и Astro.

## Документы и лицензия

Используйте приложение для материалов, которые разрешено скачивать. [Пользовательское соглашение](legal/terms.md) · [Политика конфиденциальности](legal/privacy.md) · [GPL-3.0-only](LICENSE) · [Лицензии ресурсов](licenses/).
