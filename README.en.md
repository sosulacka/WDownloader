<div align="center">

[Русский](README.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner/banner-dark-en.png" width="2560" height="800">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/banner/banner-light-en.png" width="2560" height="800">
  <img src="docs/assets/banner/banner-social-en.png" width="2560" height="1280" alt="Wdownloader media download window">
</picture>

Download video and audio from YouTube, VK Video, Twitch, TikTok and SoundCloud. Trim before saving.

[![Release](https://img.shields.io/github/v/release/sosulacka/WDownloader?style=flat-square&color=933d28)](https://github.com/sosulacka/WDownloader/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/sosulacka/WDownloader/total?style=flat-square&color=933d28)](https://github.com/sosulacka/WDownloader/releases)
![Windows 10/11](https://img.shields.io/badge/Windows-10%20%2F%2011-933d28?style=flat-square)
[![GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-933d28?style=flat-square)](LICENSE)

<a href="https://github.com/sosulacka/WDownloader/releases/latest"><img alt="Download the Windows installer" height="28" src="https://img.shields.io/badge/Download-Windows%20installer-933d28?style=flat-square"></a>

Windows 10/11 x64 · no administrator rights needed

Builds of 3.0.0 from `main` are available in GitHub Actions. [Windows](https://github.com/sosulacka/WDownloader/actions/workflows/windows.yml?query=branch%3Amain+is%3Asuccess) · [Android](https://github.com/sosulacka/WDownloader/actions/workflows/android.yml?query=branch%3Amain+is%3Asuccess)

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/demo/hero.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/demo/hero-light.gif">
  <img src="docs/assets/demo/hero.gif" width="100%" alt="Pasting a link, reading media details and downloading">
</picture>

</div>

## What it looks like

**Preview and trim** by zooming into the waveform up to 8×, dragging its handles or entering timecodes. [Trim demo](docs/assets/demo/trim.gif)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screens/trim-dark-en.png">
  <img src="docs/assets/screens/trim-light-en.png" width="2560" height="1480" alt="The trim editor with waveform, handles and timecodes">
</picture>

**The queue** shows download speed, time remaining and available actions for each file. [Queue demo](docs/assets/demo/queue.gif)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screens/queue-dark-en.png">
  <img src="docs/assets/screens/queue-light-en.png" width="2560" height="1480" alt="The queue with thumbnails, statuses and progress">
</picture>

**Appearance** includes dark, light and system themes, 85–125% scaling and a motion setting. [Theme demo](docs/assets/demo/themes.gif)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screens/settings-dark-en.png">
  <img src="docs/assets/screens/settings-light-en.png" width="2560" height="1480" alt="Theme, scaling and icon style settings">
</picture>

## What you can do

- **Download one video or track** and choose the format and maximum quality.
- **Save a segment** down to a tenth of a second.
- **Play media in the app** with speed controls and looping. [Player demo](docs/assets/demo/player.gif)
- **Manage downloads and history** with search, filters, cancellation and retry.
- **Export thumbnails and subtitles** as JPG, WebP, SRT or TXT.
- **Process audio** with loudness normalization, silence removal and voice enhancement.

<details>
<summary>More features</summary>

- `Ctrl+L` focuses the link field. Paste with the clipboard button or drop a link onto the window.
- SponsorBlock shows known segments and removes them from full YouTube downloads.
- Open finished files from the history. Duplicate file names get a number.

</details>

| Platforms | Video | Audio |
| --- | --- | --- |
| YouTube, VK Video, Twitch, TikTok, SoundCloud | MP4, MKV, WebM, MOV | MP3, M4A, WAV, FLAC, Opus, AAC, OGG |

## Install on Windows

1. Open the [latest release](https://github.com/sosulacka/WDownloader/releases/latest) and download the `-setup.exe` asset. The `-portable.zip` archive runs without installation.
2. Open the installer, choose a folder and select **Install**. If SmartScreen appears, verify that the file came from the project's release and compare its SHA-256 with `SHA256SUMS.txt`. Windows may offer **More info → Run anyway** for a verified file.
3. On first launch, Wdownloader downloads yt-dlp, FFmpeg and Deno from their providers' repositories. [Installer demo](docs/assets/demo/installer.gif) · [First-launch demo](docs/assets/demo/first-run.gif)

For a recent build from `main`, open the latest successful run and download `windows-x64` from **Artifacts**. [Windows builds](https://github.com/sosulacka/WDownloader/actions/workflows/windows.yml?query=branch%3Amain+is%3Asuccess)

> [!NOTE]
> Wdownloader handles individual videos, completed streams and tracks. Playlists and live streams are unsupported. Resolution is an upper limit. Platforms may require sign-in or restrict access by IP address or region. Import your own session file in Settings for permitted downloads.

## Android

The [android](android/) directory contains the Android 10+ port with the shared Rust engine and Wdownloader interface. It handles shared links, saves files to **Downloads / Wdownloader**, and keeps history on your device. See the [Android guide](android/README.md) for builds, debug APKs and supported features.

If YouTube asks you to sign in while analyzing a link, **Import YouTube session** opens the file picker and retries the analysis after import. The ARM64 APK is in the `wdownloader-android-arm64-debug` artifact of the latest successful build. [Android builds](https://github.com/sosulacka/WDownloader/actions/workflows/android.yml?query=branch%3Amain+is%3Asuccess)

## Development

See the [development guide](docs/DEVELOPMENT.md) for build steps, architecture, the browser demo and asset generation. The Windows app uses Tauri, Rust, React and Astro.

## Documents and license

Use Wdownloader for media you have permission to download. [Terms of use](legal/terms.en.md) · [Privacy policy](legal/privacy.en.md) · [GPL-3.0-only](LICENSE) · [Third-party notices](licenses/).
