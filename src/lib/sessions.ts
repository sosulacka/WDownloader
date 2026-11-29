import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { t } from "./i18n";

export const services = [
  ["youtube", "YouTube"],
  ["vk", "VK Видео"],
  ["twitch", "Twitch"],
  ["tiktok", "TikTok"],
  ["soundcloud", "SoundCloud"],
] as const;

export async function importSessionFile(service: string, mobile: boolean) {
  const path = await open({
    title: t("Файл сессии"),
    multiple: false,
    directory: false,
    filters: mobile ? undefined : [{ name: "Netscape cookies.txt", extensions: ["txt"] }],
  });
  return typeof path === "string" && await invoke<boolean>("import_service_session", { service, path });
}
