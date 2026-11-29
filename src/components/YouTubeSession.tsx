import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { t } from "../lib/i18n";
import { importSessionFile, services } from "../lib/sessions";
import { errorText } from "../lib/types";
import { CircleAlert, Check, Folder, Link, LoaderCircle } from "./icons";
import Select from "./Select";

export default function PlatformSessions({ desktop, mobile }: { desktop: boolean; mobile: boolean }) {
  const [service, setService] = useState<string>("youtube");
  const [connected, setConnected] = useState<boolean | null>(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const busy = working || connected === null;

  useEffect(() => {
    let disposed = false;
    if (!desktop) {
      setConnected(false);
      return;
    }
    invoke<boolean>("session_connected", { service })
      .then((value) => { if (!disposed) setConnected(value); })
      .catch((e) => {
        if (!disposed) {
          setConnected(false);
          setError(errorText(e));
        }
      });
    return () => { disposed = true; };
  }, [desktop, service]);

  async function importSession() {
    setWorking(true);
    setError("");
    try {
      if (await importSessionFile(service, mobile)) setConnected(true);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setWorking(false);
    }
  }

  async function login() {
    setWorking(true);
    setError("");
    try {
      if (await invoke<boolean>("youtube_login")) setConnected(true);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setWorking(false);
    }
  }

  async function disconnect() {
    setWorking(true);
    setError("");
    try {
      setConnected(await invoke<boolean>("clear_service_session", { service }));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setWorking(false);
    }
  }

  return (
    <section className="card settings-card wide session-card">
      <div className="card-title">
        <span className="card-title-icon"><Link size={18} /></span>
        <div>
          <h2>{t("Сессии платформ")}</h2>
          <p>{t("Используйте свою сессию, когда площадке требуется вход.")}</p>
        </div>
        <span className="session-status" role="status">
          {busy ? <LoaderCircle size={15} className="spin" /> : connected ? <Check size={15} /> : null}
          {t(busy ? "Проверяем…" : connected ? "Сохранена" : "Без входа")}
        </span>
      </div>
      <Select label={t("Платформа")} value={service} disabled={busy} onChange={(value) => {
        if (value === service) return;
        setConnected(null);
        setError("");
        setService(value);
      }}>
        {services.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </Select>
      <p className="session-description">
        {t("Выберите файл cookies.txt своей сессии в формате Netscape. Wdownloader сохранит только cookies выбранной платформы на этом устройстве.")}
      </p>
      <div className="session-actions">
        {!mobile && service === "youtube" && <button type="button" className="button primary small" disabled={!desktop || busy} onClick={() => void login()}>
          <Link size={15} />
          {t(connected ? "Войти заново" : "Войти в YouTube")}
        </button>}
        <button type="button" className={`button ${!mobile && service === "youtube" ? "ghost" : "primary"} small`} disabled={!desktop || busy} onClick={() => void importSession()}>
          <Folder size={15} />
          {t(connected ? "Заменить файл сессии" : "Импортировать cookies.txt")}
        </button>
        {connected && (
          <button type="button" className="button ghost small" disabled={!desktop || busy} onClick={() => void disconnect()}>
            {t("Отключить сессию")}
          </button>
        )}
        {!mobile && service === "youtube" && <button type="button" className="button ghost small" disabled={!desktop} onClick={() => {
          void invoke("open_youtube_session_help").catch((e) => setError(errorText(e)));
        }}>
          {t("Как получить файл")}
        </button>}
      </div>
      <p className="session-description session-note">
        {t("Храните файл в тайне. Если площадка отклонит сессию или срок её действия истечёт, потребуется свежий файл.")}
      </p>
      {error && <div className="inline-error" role="alert"><CircleAlert size={17} /><span>{t(error)}</span></div>}
    </section>
  );
}
