export function installDemo(options = {}) {
  if (window.__TAURI_INTERNALS__ || !new URL(location.href).searchParams.has("demo")) return;
  const { theme = "dark", scale = 100, language = "ru", scenario = "empty", motion = true } = options;
  localStorage.setItem("wd-language", language);
  localStorage.setItem("wd-appearance", JSON.stringify({ theme, scale, motion }));
  localStorage.setItem("wd-setup-theme", theme);
  if (options.consent !== false) {
    localStorage.setItem("wd-legal-accepted", options.revision || "2026-11-29");
  }

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const callbacks = new Map();
  const events = new Map();
  const emit = (event, payload) => {
    for (const id of events.get(event) || []) callbacks.get(id)?.({ event, payload, id });
  };
  const folder = "C:\\Users\\Demo\\Downloads\\Wdownloader";
  const toolsFolder = "C:\\Users\\Demo\\AppData\\Local\\com.wdownloader.desktop\\tools";
  const dependencies = { ytDlp: "yt-dlp.exe", ffmpeg: "ffmpeg.exe", ffprobe: "ffprobe.exe", deno: "deno.exe", folder, toolsFolder };
  const thumbnail = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><rect width="640" height="360" fill="#27282d"/><path d="M0 340 220 60 420 340Z" fill="#db7857"/><circle cx="480" cy="135" r="106" fill="#e8be92"/><path d="M0 300Q140 176 315 270T640 230V360H0Z" fill="#484654"/></svg>')}`;
  const title = language === "en" ? "Editing workshop: from cut to export" : "Монтаж: от склейки до экспорта";
  const channel = language === "en" ? "Media Workshop" : "Медиамастерская";
  const networkError = language === "en" ? "The connection timed out. Try again." : "Время ожидания соединения истекло. Повторите попытку.";
  const statuses = ["downloading", "queued", "processing", "completed", "failed", "cancelled"];
  let jobs = scenario === "queue" ? statuses.map((status, index) => ({
    id: `demo-${index}`, status, progress: 46, speed: 2726297, eta: 38,
    error: status === "failed" ? networkError : null,
    file: status === "completed" ? `${folder}\\Workshop.mp4` : null,
    created: Date.UTC(2026, 10, 28, 10) - index * 5e7,
    request: { url: "https://youtu.be/DemoExample", title: `${title} / ${index + 1}`, kind: "video", format: "mp4", quality: "1080", folder, metadata: true, thumbnail },
  })) : [];
  const stopped = new Set();
  let installed = !scenario.startsWith("tools-");
  let youtubeSessionSaved = false;
  const saveJob = (job) => {
    jobs = [job, ...jobs.filter(({ id }) => id !== job.id)];
    emit("download-update", job);
  };
  async function download(job) {
    await wait(250);
    for (const progress of [11, 27, 46, 62, 78, 100]) {
      if (stopped.has(job.id)) return;
      saveJob({ ...job, progress, status: "downloading", speed: 3000000, eta: Math.ceil((100 - progress) / 5) });
      await wait(260);
    }
    if (stopped.has(job.id)) return;
    saveJob({ ...job, status: "processing", progress: 100 });
    await wait(450);
    if (!stopped.has(job.id)) saveJob({ ...job, status: "completed", progress: 100, file: `${folder}\\Workshop.mp4` });
  }
  async function invoke(command, args = {}) {
    switch (command) {
      case "plugin:event|listen": {
        const listeners = events.get(args.event) || new Set();
        events.set(args.event, listeners.add(args.handler));
        return args.handler;
      }
      case "plugin:event|unlisten": return events.get(args.event)?.delete(args.eventId);
      case "plugin:window|is_maximized": return false;
      case "plugin:webview|set_webview_zoom": throw new Error("Browser preview uses CSS zoom");
      case "check_dependencies": return installed ? dependencies : { ...dependencies, ytDlp: null };
      case "update_ytdlp": return { status: "current", version: "2026.11.28" };
      case "youtube_session_status": return false;
      case "session_connected": return args.service === "youtube" && youtubeSessionSaved;
      case "plugin:dialog|open": return scenario === "youtube-sign-in" ? "content://demo/cookies.txt" : null;
      case "import_service_session":
        if (scenario !== "youtube-sign-in" || args.service !== "youtube" || args.path !== "content://demo/cookies.txt") return false;
        youtubeSessionSaved = true;
        return true;
      case "get_jobs": return jobs;
      case "clear_history": jobs = jobs.filter(({ status }) => statuses.slice(0, 3).includes(status)); return;
      case "remove_jobs": jobs = jobs.filter(({ id, status }) => !args.ids.includes(id) || statuses.slice(0, 3).includes(status)); return;
      case "ensure_dependencies": {
        for (const progress of [null, 48, 100]) {
          emit("install-progress", { tool: "yt-dlp", stage: "downloading", progress, downloaded: progress || 0, total: progress === null ? null : 100 });
          await wait(progress === null ? 1700 : 1300);
        }
        if (scenario === "tools-error") throw { tool: "yt-dlp", message: networkError, folder: toolsFolder };
        installed = true;
        return dependencies;
      }
      case "inspect_video": {
        await wait(options.analysisDelay ?? 850);
        if (scenario === "youtube-sign-in" && !youtubeSessionSaved) {
          throw "YouTube требует входа для скачивания. Импортируйте файл своей сессии, чтобы повторить запрос.";
        }
        if (args.url.includes("error")) throw new Error(networkError);
        const audio = args.url.includes("audio");
        return { id: "workshop", url: args.url, title, channel, duration: 96, thumbnail, heights: audio ? [] : [2160, 1080, 720], views: null, platform: audio ? "SoundCloud" : "YouTube", hasVideo: !audio, hasAudio: true, subtitles: ["ru", "en"] };
      }
      case "open_youtube_app":
        if (scenario === "youtube-sign-in") window.dispatchEvent(new CustomEvent("demo-youtube-open", { detail: args.url }));
        return;
      case "start_download": {
        const job = { id: crypto.randomUUID(), request: args.request, progress: 0, status: "queued", speed: null, eta: null, file: null, error: null, created: Date.now() };
        void download(job);
        return job;
      }
      case "cancel_download": {
        stopped.add(args.id);
        const job = jobs.find(({ id }) => id === args.id);
        if (job) saveJob({ ...job, status: "cancelled" });
        return;
      }
      case "prepare_preview": return { path: options.mediaUrl || ("/@fs/" + options.mediaPath), duration: 96, peaks: Array.from({ length: 180 }, (_, i) => 0.15 + 0.75 * Math.abs(Math.sin(i * 1.22) * Math.cos(i * 0.17))) };
      case "open_folder": if (scenario === "tools-error") throw new Error(networkError); return;
      case "sponsor_segments": return [];
      case "save_extra": return `${folder}\\Workshop.${args.format}`;
      case "info": return { version: options.version || "3.0.0", mode: scenario === "confirm" ? "uninstall" : "install", ready: true, installed: false, size: 11325225, dir: "C:\\Users\\Demo\\AppData\\Local\\Programs\\Wdownloader" };
      case "install":
        for (const progress of [0, 18, 39, 67, 88, 100]) {
          emit("progress", { progress, stage: progress === 100 ? "finish" : "copy", file: progress < 88 ? "Wdownloader.exe" : "Ярлыки" });
          await wait(420);
        }
        if (scenario === "error") throw new Error(networkError);
        return;
      default: return null;
    }
  }
  let callbackId = 0;
  window.isTauri = true;
  window.__TAURI_INTERNALS__ = {
    invoke, metadata: { currentWindow: { label: "main" }, currentWebview: { label: "main", windowLabel: "main" } },
    transformCallback(callback) { const id = ++callbackId; callbacks.set(id, callback); return id; },
    convertFileSrc(path) { return path; },
  };
  window.__TAURI_EVENT_PLUGIN_INTERNALS__ = { unregisterListener(event, id) { callbacks.delete(id); events.get(event)?.delete(id); } };
  window.__TAURI__ = {
    core: { invoke },
    event: { listen(event, handler) { const id = window.__TAURI_INTERNALS__.transformCallback(handler); return invoke("plugin:event|listen", { event, handler: id }); } },
    window: { getCurrentWindow: () => ({ setTitle: async () => {}, minimize: async () => {} }) },
  };
}
