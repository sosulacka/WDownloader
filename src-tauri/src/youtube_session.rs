#[cfg(not(target_os = "android"))]
use std::io::Read;
use std::{fs, io::Write, path::PathBuf};
use tauri::Manager;

const INVALID_FILE: &str = "Нужен файл cookies.txt в формате Netscape для выбранной платформы.";
const STORAGE_ERROR: &str = "Не удалось сохранить сессию в папке приложения.";
const MAX_SIZE: u64 = 5 * 1024 * 1024;

#[derive(Clone, Copy, serde::Deserialize)]
#[serde(rename_all = "snake_case")]
pub(super) enum Service {
    Youtube,
    Vk,
    Twitch,
    Tiktok,
    Soundcloud,
}

impl Service {
    pub(super) fn from_url(url: &str) -> Option<Self> {
        match super::platform::platform(&url::Url::parse(url).ok()?)? {
            "YouTube" => Some(Self::Youtube),
            "VK Видео" => Some(Self::Vk),
            "Twitch" => Some(Self::Twitch),
            "TikTok" => Some(Self::Tiktok),
            "SoundCloud" => Some(Self::Soundcloud),
            _ => None,
        }
    }

    fn file(self) -> &'static str {
        match self {
            Self::Youtube => "youtube-cookies.txt",
            Self::Vk => "vk-cookies.txt",
            Self::Twitch => "twitch-cookies.txt",
            Self::Tiktok => "tiktok-cookies.txt",
            Self::Soundcloud => "soundcloud-cookies.txt",
        }
    }

    fn includes_domain(self, domain: &str) -> bool {
        let roots: &[&str] = match self {
            Self::Youtube => &["youtube.com", "youtu.be"],
            Self::Vk => &["vk.com", "vk.ru", "vkvideo.ru"],
            Self::Twitch => &["twitch.tv"],
            Self::Tiktok => &["tiktok.com"],
            Self::Soundcloud => &["soundcloud.com", "snd.sc"],
        };
        roots.iter().any(|&root| {
            domain == root
                || domain
                    .strip_suffix(root)
                    .is_some_and(|prefix| prefix.ends_with('.'))
        })
    }
}

fn folder(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_local_data_dir()
        .map(|dir| dir.join("auth"))
        .map_err(|_| STORAGE_ERROR.into())
}

pub(super) struct SessionFile {
    pub path: PathBuf,
}

impl Drop for SessionFile {
    fn drop(&mut self) {
        let _ = fs::remove_file(&self.path);
    }
}

fn write_private(path: &std::path::Path, data: &[u8]) -> Result<(), String> {
    let mut options = fs::OpenOptions::new();
    options.write(true).create_new(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        options.mode(0o600);
    }
    let mut file = options.open(path).map_err(|_| STORAGE_ERROR.to_string())?;
    file.write_all(data)
        .and_then(|_| file.sync_all())
        .map_err(|_| STORAGE_ERROR.into())
}

// yt-dlp может обновлять файл, поэтому каждый запрос получает свою копию.
pub(super) fn prepare(
    app: &tauri::AppHandle,
    service: Service,
) -> Result<Option<SessionFile>, String> {
    let dir = folder(app)?;
    let data = match fs::read(dir.join(service.file())) {
        Ok(data) => data,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(None),
        Err(_) => {
            return Err("Не удалось прочитать сессию. Импортируйте её заново в настройках.".into())
        }
    };
    let session = SessionFile {
        path: dir.join(format!("request-{}.cookies.txt", uuid::Uuid::new_v4())),
    };
    write_private(&session.path, &data)?;
    Ok(Some(session))
}

#[cfg(not(target_os = "android"))]
fn read_file(path: String) -> Result<Vec<u8>, String> {
    let file = fs::File::open(path).map_err(|_| INVALID_FILE.to_string())?;
    let mut bytes = Vec::new();
    file.take(MAX_SIZE + 1)
        .read_to_end(&mut bytes)
        .map_err(|_| INVALID_FILE.to_string())?;
    Ok(bytes)
}

fn filter_cookies(service: Service, bytes: &[u8]) -> Result<String, String> {
    if bytes.len() as u64 > MAX_SIZE {
        return Err(INVALID_FILE.into());
    }
    let text = std::str::from_utf8(bytes).map_err(|_| INVALID_FILE.to_string())?;
    let mut lines = text.trim_start_matches('\u{feff}').lines();
    if !matches!(
        lines.next(),
        Some("# Netscape HTTP Cookie File" | "# HTTP Cookie File")
    ) {
        return Err(INVALID_FILE.into());
    }
    let header = "# Netscape HTTP Cookie File\r\n";
    let mut cookies = String::from(header);
    for line in lines {
        let row = line.strip_prefix("#HttpOnly_").unwrap_or(line);
        if row.is_empty() || row.starts_with('#') {
            continue;
        }
        let fields: Vec<_> = row.split('\t').collect();
        if fields.len() != 7 {
            return Err(INVALID_FILE.into());
        }
        let domain = fields[0].trim_start_matches('.').to_ascii_lowercase();
        if !service.includes_domain(&domain) {
            continue;
        }
        if !matches!(fields[1], "TRUE" | "FALSE")
            || !fields[2].starts_with('/')
            || !matches!(fields[3], "TRUE" | "FALSE")
            || fields[4].parse::<u64>().is_err()
            || fields[5].is_empty()
        {
            return Err(INVALID_FILE.into());
        }
        cookies.push_str(line);
        cookies.push_str("\r\n");
    }
    if cookies.len() == header.len() {
        return Err(INVALID_FILE.into());
    }
    Ok(cookies)
}

fn import(app: &tauri::AppHandle, service: Service, bytes: &[u8]) -> Result<bool, String> {
    let cookies = filter_cookies(service, bytes)?;
    let dir = folder(app)?;
    fs::create_dir_all(&dir).map_err(|_| STORAGE_ERROR.to_string())?;
    let temporary = SessionFile {
        path: dir.join(format!("import-{}.cookies.txt", uuid::Uuid::new_v4())),
    };
    write_private(&temporary.path, cookies.as_bytes())?;
    fs::rename(&temporary.path, dir.join(service.file())).map_err(|_| STORAGE_ERROR.to_string())?;
    Ok(true)
}

#[cfg(not(target_os = "android"))]
pub(super) fn store(app: &tauri::AppHandle, cookies: &str) -> Result<(), String> {
    import(app, Service::Youtube, cookies.as_bytes()).map(|_| ())
}

#[tauri::command]
pub(super) async fn import_service_session(
    app: tauri::AppHandle,
    service: Service,
    path: String,
) -> Result<bool, String> {
    tauri::async_runtime::spawn_blocking(move || {
        #[cfg(target_os = "android")]
        let bytes = super::android::read_session_file(&app, path)?.into_bytes();
        #[cfg(not(target_os = "android"))]
        let bytes = read_file(path)?;
        import(&app, service, &bytes)
    })
    .await
    .map_err(|error| error.to_string())?
}

#[tauri::command]
pub(super) fn session_connected(app: tauri::AppHandle, service: Service) -> Result<bool, String> {
    Ok(folder(&app)?.join(service.file()).is_file())
}

#[tauri::command]
pub(super) fn clear_service_session(
    app: tauri::AppHandle,
    service: Service,
) -> Result<bool, String> {
    match fs::remove_file(folder(&app)?.join(service.file())) {
        Ok(()) => Ok(false),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(false),
        Err(_) => Err("Не удалось удалить сессию. Закройте загрузки и попробуйте снова.".into()),
    }
}

#[tauri::command]
pub(super) fn youtube_session_connected(app: tauri::AppHandle) -> Result<bool, String> {
    session_connected(app, Service::Youtube)
}

#[tauri::command]
pub(super) async fn import_youtube_session(
    app: tauri::AppHandle,
    path: String,
) -> Result<bool, String> {
    import_service_session(app, Service::Youtube, path).await
}

#[tauri::command]
pub(super) fn clear_youtube_session(app: tauri::AppHandle) -> Result<bool, String> {
    clear_service_session(app, Service::Youtube)
}

#[tauri::command]
pub(super) fn open_youtube_session_help() -> Result<(), String> {
    #[cfg(windows)]
    let mut cmd = super::command("explorer.exe");
    #[cfg(target_os = "macos")]
    let mut cmd = super::command("open");
    #[cfg(all(unix, not(target_os = "macos")))]
    let mut cmd = super::command("xdg-open");
    cmd.kill_on_drop(false)
        .arg("https://github.com/yt-dlp/yt-dlp/wiki/Extractors#exporting-youtube-cookies")
        .spawn()
        .map_err(|_| "Не удалось открыть инструкцию в браузере.".to_string())?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn filters_to_service_domains() {
        let data = concat!(
            "# Netscape HTTP Cookie File\n",
            "#HttpOnly_.accounts.youtube.com\tTRUE\t/\tTRUE\t0\tLOGIN_INFO\ttest\n",
            ".notyoutube.com\tTRUE\t/\tTRUE\t0\tsession\tother\n",
            ".youtube.com.example.org\tTRUE\t/\tTRUE\t0\tid\tother\n",
            ".twitch.tv\tTRUE\t/\tTRUE\t0\tid\ttwitch\n",
        );
        let filtered = filter_cookies(Service::Youtube, data.as_bytes()).unwrap();
        assert!(filtered.contains("LOGIN_INFO"));
        assert!(!filtered.contains("other"));
        assert!(!filtered.contains("twitch"));
        assert!(filter_cookies(Service::Vk, data.as_bytes()).is_err());
    }
}
