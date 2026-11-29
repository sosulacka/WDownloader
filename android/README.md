# Wdownloader для Android

Android 10 и новее. Приложение использует тот же интерфейс Astro/React, дизайн, иконку и Rust-движок, что и Windows. На телефоне навигация располагается снизу. В `native/` есть только интеграция с Android для меню "Поделиться", буфера обмена, запуска системных приложений и записи в MediaStore.

Загрузки, выбор качества и формата, обрезка, плеер и история работают через общие Rust-команды. Готовые файлы сохраняются в **Загрузки / Wdownloader**. Приложение обрабатывает очередь, пока живёт процесс. На Android компоненты обновляются вместе с APK.

Если YouTube требует входа, нажмите **Импортировать сессию YouTube** и выберите файл `cookies.txt` своей сессии в формате Netscape. Wdownloader повторит анализ ссылки. Для остальных сервисов файл можно выбрать в **Настройки → Сессии платформ**. Команда **Открыть в приложении YouTube** открывает ролик для просмотра. Установленный YouTube и браузер хранят свои сессии отдельно.

## Сборка

Установите Node.js 24, Rust stable, JDK 21, Android SDK 36, Build Tools 36.0.0 и NDK 27.2.12479018. Задайте `ANDROID_HOME` и `NDK_HOME` и выполните из корня репозитория.

```sh
npm ci
rustup target add aarch64-linux-android
npm run android:build
```

Скрипт подготовит проект Tauri в `src-tauri/gen/android/`, соберёт ARM64 debug APK и напечатает путь. Gradle-проект генерируется из версии Tauri в lockfile. После первой сборки откройте `src-tauri/gen/android/` в Android Studio. При отказе Windows создавать симлинк скрипт копирует уже собранную библиотеку и запускает Gradle для ARM64 debug. Адаптивная иконка лаунчера берёт знак и цвет фона из `public/favicon.svg`.

Для дополнительных архитектур установите соответствующие Rust targets и передайте аргументы Tauri. Например, `npm run android:build -- --debug --target aarch64 x86_64 --split-per-abi`. GitHub Actions прикладывает проверочный ARM64 APK к прогонам [Android build](https://github.com/sosulacka/WDownloader/actions/workflows/android.yml).

yt-dlp, Python, QuickJS и FFmpeg поставляются через `youtubedl-android` 0.18.1. Инструкции сборки зависимостей и их лицензии доступны в проекте библиотеки. [Исходники youtubedl-android 0.18.1](https://github.com/yausername/youtubedl-android/tree/0.18.1)

[Условия использования](../legal/terms.md) · [Политика конфиденциальности](../legal/privacy.md) · [GPL-3.0-only](../LICENSE)
