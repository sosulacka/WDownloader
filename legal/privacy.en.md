# Privacy policy

Revision of 29 November 2026. This policy applies to Wdownloader for Windows and Android. The developer is CYN, from the sosulacka/WDownloader project on GitHub. Third-party sites have their own policies.

## Data on your device

The app uses the link you type, paste or send with the Android share menu for the action you choose. It reads the clipboard when you press Paste. There are no built-in advertising trackers, analytics or automatic error reports. The developer receives neither your history nor your files.

On Windows, the app keeps language, appearance, options, the destination folder, links, titles, task states and file paths locally. Previews can cache a media copy and waveform data. Intermediate media files may remain after a crash.

On Android, app storage holds document acceptance, appearance, options, links, titles, task status and links to saved files. Partial downloads and previews are held in private cache. Finished files go to the shared Downloads / Wdownloader folder. System backup is disabled for app data.

## Network requests

When analyzing media, displaying thumbnails (including in the download queue), preparing previews or downloading, Wdownloader and yt-dlp contact the platform you chose and its media and image servers. These recipients see your IP address, request parameters and information required to access the material. Requests go directly to those services without passing through a developer-operated server.

On Windows, component installs and yt-dlp update checks use GitHub and providers' repositories.

When SponsorBlock is enabled, the app sends the first four characters of the hashed video ID to sponsor.ajay.app to request segments. yt-dlp makes a separate request when downloading with SponsorBlock enabled. The service sees the request's IP address.

## Optional sessions

On Windows or Android, you can choose a cookies.txt file for YouTube, VK Video, Twitch, TikTok or SoundCloud. Wdownloader stores cookies for the selected platform's domains in its app data folder and provides them to yt-dlp when analyzing, previewing or downloading from that platform. Windows also offers YouTube sign-in through Google's sign-in window. Google handles the password.

Wdownloader deletes temporary cookie copies after normal completion. A crash can leave a copy in the app data folder. Cookies can provide access to your session. Keep them private and leave them out of public error reports.

## Deletion and revised documents

Clearing history removes records and leaves downloaded files. You can remove each saved session in Settings. When uninstalling, choose to delete application data to remove settings, history, cache and tools. On Android, clear cache or app data from system settings. Uninstalling removes private app data. Shared files can be deleted in a file manager.

Acceptance applies to the displayed revision and stays on your device. When the revision changes, the app presents the documents before opening the workspace. You can close the app before accepting. The documents are available in the app and the repository.

Send questions through the Issues section of sosulacka/WDownloader. Issues are public. Remove private links, cookies, local paths and personal information before posting.
