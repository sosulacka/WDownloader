use super::*;
use std::sync::OnceLock;
use tauri::plugin::{Builder, PluginHandle, TauriPlugin};

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Tools {
    python: PathBuf,
    extractor: PathBuf,
    ffmpeg: PathBuf,
    ffprobe: PathBuf,
    quickjs: PathBuf,
    python_home: PathBuf,
    certificates: PathBuf,
    library_path: String,
    temp: PathBuf,
}

static TOOLS: OnceLock<Tools> = OnceLock::new();
struct Bridge(PluginHandle<tauri::Wry>);

pub(super) fn plugin() -> TauriPlugin<tauri::Wry> {
    Builder::new("wd-android")
        .setup(|app, api| {
            let handle =
                api.register_android_plugin("com.wdownloader.android", "WdownloaderBridge")?;
            app.manage(Bridge(handle));
            Ok(())
        })
        .build()
}

fn call<T: serde::de::DeserializeOwned>(
    app: &tauri::AppHandle,
    method: &str,
    payload: impl Serialize,
) -> Result<T, String> {
    app.state::<Bridge>()
        .0
        .run_mobile_plugin(method, payload)
        .map_err(|error| error.to_string())
}

pub(super) async fn init(app: tauri::AppHandle) -> Result<(), String> {
    if TOOLS.get().is_some() {
        return Ok(());
    }
    tauri::async_runtime::spawn_blocking(move || {
        let tools: Tools = call(&app, "tools", ())?;
        for path in [
            &tools.python,
            &tools.extractor,
            &tools.ffmpeg,
            &tools.ffprobe,
            &tools.quickjs,
        ] {
            if !path.is_file() {
                return Err(format!("Не найден компонент: {}", path.display()));
            }
        }
        let _ = TOOLS.set(tools);
        Ok(())
    })
    .await
    .map_err(|error| error.to_string())?
}

pub(super) fn locate(name: &str) -> Option<PathBuf> {
    let tools = TOOLS.get()?;
    let file = match name {
        "yt-dlp" => &tools.extractor,
        "ffmpeg" => &tools.ffmpeg,
        "ffprobe" => &tools.ffprobe,
        "quickjs" => &tools.quickjs,
        _ => return None,
    };
    file.is_file().then(|| file.clone())
}

pub(super) fn prepare_command(cmd: &mut Command) {
    cmd.process_group(0);
    if let Some(tools) = TOOLS.get() {
        cmd.env("LD_LIBRARY_PATH", &tools.library_path)
            .env("SSL_CERT_FILE", &tools.certificates)
            .env("PYTHONHOME", &tools.python_home)
            .env("TMPDIR", &tools.temp);
        if let Some(dir) = tools.python.parent() {
            let mut path = std::env::split_paths(&std::env::var_os("PATH").unwrap_or_default())
                .collect::<Vec<_>>();
            path.push(dir.to_owned());
            if let Ok(path) = std::env::join_paths(path) {
                cmd.env("PATH", path);
            }
        }
    }
}

pub(super) fn extractor_command() -> Result<Command, String> {
    let tools = TOOLS.get().ok_or("Компоненты Android ещё не готовы.")?;
    let mut cmd = command(&tools.python);
    cmd.arg(&tools.extractor).env("HOME", &tools.python_home);
    cmd.args([
        "--js-runtimes",
        &format!("quickjs:{}", tools.quickjs.display()),
    ]);
    Ok(cmd)
}

pub(super) fn kill_group(pid: u32) {
    if let Ok(group) = i32::try_from(pid) {
        if group > 0 {
            // У процесса своя группа, включая дочерний FFmpeg.
            unsafe { libc::kill(-group, libc::SIGKILL) };
        }
    }
}

#[derive(Deserialize)]
pub(super) struct Saved {
    pub uri: String,
    pub name: String,
}

pub(super) fn export_file(
    app: &tauri::AppHandle,
    source: &Path,
    target: &Path,
) -> Result<Saved, String> {
    let name = target
        .file_name()
        .ok_or("Не удалось определить имя файла.")?
        .to_string_lossy();
    call(
        app,
        "exportFile",
        serde_json::json!({ "source": source, "name": name }),
    )
}

pub(super) async fn import_file(
    app: tauri::AppHandle,
    uri: String,
    destination: PathBuf,
) -> Result<PathBuf, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let _: Value = call(
            &app,
            "importFile",
            serde_json::json!({
                "uri": uri,
                "destination": destination,
            }),
        )?;
        Ok(destination)
    })
    .await
    .map_err(|error| error.to_string())?
}

pub(super) fn open_downloads(app: &tauri::AppHandle) -> Result<(), String> {
    call::<Value>(app, "openDownloads", ()).map(|_| ())
}

pub(super) fn open_link(app: &tauri::AppHandle, url: String) -> Result<(), String> {
    call::<Value>(app, "openLink", serde_json::json!({ "url": url })).map(|_| ())
}

#[tauri::command]
pub(super) async fn open_youtube_app(app: tauri::AppHandle, url: String) -> Result<(), String> {
    let url = normalize_url(&url)?;
    if !is_youtube(&url) {
        return Err("Нужна ссылка на YouTube.".into());
    }
    call::<Value>(&app, "openYoutube", serde_json::json!({ "url": url })).map(|_| ())
}

#[derive(Deserialize)]
struct Text {
    text: String,
}

pub(super) fn read_session_file(app: &tauri::AppHandle, uri: String) -> Result<String, String> {
    call::<Text>(app, "readSessionFile", serde_json::json!({ "uri": uri })).map(|result| result.text)
}

#[tauri::command]
pub(super) async fn take_shared_link(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let text: Text = call(&app, "takeSharedLink", ())?;
    Ok(text.text.split_whitespace().find_map(|part| {
        normalize_url(part.trim_matches(|ch| matches!(ch, '(' | ')' | '<' | '>' | ',' | '"'))).ok()
    }))
}

#[tauri::command]
pub(super) async fn read_clipboard(app: tauri::AppHandle) -> Result<String, String> {
    call::<Text>(&app, "readClipboard", ()).map(|value| value.text)
}

#[tauri::command]
pub(super) async fn write_clipboard(app: tauri::AppHandle, text: String) -> Result<(), String> {
    call::<Value>(&app, "writeClipboard", serde_json::json!({ "url": text })).map(|_| ())
}

#[tauri::command]
pub(super) async fn set_system_bars(app: tauri::AppHandle, dark: bool) -> Result<(), String> {
    call::<Value>(&app, "systemBars", serde_json::json!({ "dark": dark })).map(|_| ())
}
