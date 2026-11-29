import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { t, localeTag } from "../lib/i18n";
import Segmented from "./Segmented";
import {
  Bin2, Check, CircleAlert, ClipboardPaste, Clock, Download, FolderOpen,
  Headphones, Play, RotateCcw, Scissors, Search, Settings, Video, X,
} from "./icons";
import {
  activeStates, duration, formatName, statusLabels,
  type Job, type Page, type Request,
} from "../lib/types";

type Props = {
  page: Exclude<Page, "settings">;
  jobs: Job[];
  activeCount: number;
  completedCount: number;
  filter: string;
  setFilter: (value: string) => void;
  search: string;
  setSearch: (value: string) => void;
  adding: boolean;
  onClear: () => void;
  onClearCompleted: () => void;
  onShowHistory: () => void;
  onFocusUrl: () => void;
  onPlay: (job: Job) => void;
  onAction: (command: string, args?: Record<string, unknown>) => void;
  onRetry: (request: Request) => Promise<void>;
  onRemove: (job: Job) => void;
  onCopyLink: (url: string) => void;
};

const statusIcons = { queued: Clock, downloading: Download, processing: Settings, completed: Check, failed: CircleAlert, cancelled: X };
const steps = [
  [ClipboardPaste, "Вставьте ссылку"],
  [Scissors, "Выберите формат и фрагмент"],
  [Download, "Сохраните файл"],
] as const;

export default function JobList(props: Props) {
  const { page, jobs, filter, search, setSearch } = props;
  const history = page === "history";
  const [retrying, setRetrying] = useState(false);
  const pool = history ? jobs.filter((job) => !activeStates.includes(job.status)) : jobs;
  const failed = pool.filter((job) => job.status === "failed");
  const visible = pool.filter((job) =>
    (filter === "all" || (filter === "active" ? activeStates.includes(job.status)
      : filter === "completed" ? job.status === "completed" : job.request.kind === filter)) &&
    job.request.title.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())
  );
  const date = new Intl.DateTimeFormat(localeTag(), { day: "numeric", month: "long", year: "numeric" });
  const groups = new Map<string, Job[]>();
  for (const job of visible) {
    const key = history ? date.format(job.created) : "";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(job);
  }
  const filters = history
    ? [["all", t("Все")], ["video", t("Видео")], ["audio", t("Аудио")]] as const
    : [["all", t("Все")], ["active", t("В процессе")], ["completed", t("Завершённые")]] as const;

  async function retryFailed() {
    setRetrying(true);
    try {
      for (const job of failed) await props.onRetry(job.request);
    } finally {
      setRetrying(false);
    }
  }

  return (
    <section className="queue-section">
      <div className="section-heading">
        {!history && <div>
          <h2>{t("Ваши загрузки")}</h2>
          {(props.activeCount > 0 || props.completedCount > 0) && (
            <p>{t("{0} в работе · {1} завершено", { 0: props.activeCount, 1: props.completedCount })}</p>
          )}
        </div>}
        <div className="queue-commands">
          {failed.length > 0 && <button className="text-button" disabled={retrying || props.adding} onClick={() => void retryFailed()}>
            <RotateCcw size={16} />{t("Повторить ошибки")}
          </button>}
          {!history && props.completedCount > 0 && <button className="text-button" onClick={props.onClearCompleted}>
            {t("Очистить завершённые")}
          </button>}
          {history ? (
            pool.length > 0 && <button className="button ghost small" onClick={props.onClear}><Bin2 size={16} />{t("Очистить")}</button>
          ) : <button className="text-button" onClick={props.onShowHistory}>{t("Вся история")}</button>}
        </div>
      </div>
      {pool.length > 0 && <div className="queue-toolbar">
        <Segmented label={t("Фильтр")} size="sm" value={filter} onChange={props.setFilter} options={filters} />
        <label className="queue-search">
          <Search size={16} />
          <input placeholder={t("Найти файл…")} aria-label={t("Поиск загрузок")} value={search}
            onChange={(event) => setSearch(event.target.value)} />
          {search && <button type="button" className="icon-button" aria-label={t("Сбросить поиск")} onClick={() => setSearch("")}><X size={16} /></button>}
        </label>
      </div>}
      {visible.length === 0 ? (
        <div className="job-list">
          <div className={"empty-state" + (!pool.length && !history ? " queue-intro" : "")}>
            {!pool.length && !history ? <>
              <h3>{t("Первая загрузка")}</h3>
              <ol>
                {steps.map(([Icon, label]) => <li key={label}><Icon size={20} />{t(label)}</li>)}
              </ol>
              <button className="text-button" onClick={props.onFocusUrl}>
                {t("Добавить ссылку")} <kbd>Ctrl</kbd><kbd>L</kbd>
              </button>
            </> : <>
              <span className="empty-icon">{history ? <Clock size={20} /> : <Download size={20} />}</span>
              <h3>{t(search ? "Ничего не найдено" : !pool.length && history ? "Здесь будет ваша история"
                : filter === "active" ? "Нет активных загрузок" : filter === "completed"
                  ? "Пока нет завершённых загрузок" : "Нет загрузок по этому фильтру")}</h3>
              <p>{t(search ? "Попробуйте другое название файла." : !pool.length && history
                ? "Завершённые, отменённые и неудачные загрузки появятся здесь." : "Выберите другой фильтр.")}</p>
            </>}
          </div>
        </div>
      ) : [...groups].map(([name, list]) => (
        <section className="job-group" key={name}>
          {name && <h3 className="job-date">{name}</h3>}
          <div className="job-list">
            {list.map((job) => <JobRow key={job.id} job={job} adding={props.adding || retrying}
              onPlay={props.onPlay} onAction={props.onAction} onRetry={props.onRetry}
              onRemove={props.onRemove} onCopyLink={props.onCopyLink} />)}
          </div>
        </section>
      ))}
    </section>
  );
}

type RowProps = Pick<Props, "adding" | "onPlay" | "onAction" | "onRetry" | "onRemove" | "onCopyLink"> & { job: Job };

function JobRow({ job, adding, onPlay, onAction, onRetry, onRemove, onCopyLink }: RowProps) {
  const { request, status } = job;
  const running = activeStates.includes(status);
  const isDownloading = status === "downloading";
  const isProcessing = status === "processing";
  const StatusIcon = statusIcons[status];
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const quality = request.quality === "best" ? t("Лучшее качество") : request.kind === "video"
    ? request.quality + "p" : t("{0} кбит/с", { 0: request.quality });

  useLayoutEffect(() => {
    if (!menu || !popup.current) return;
    const view = popup.current;
    const zoom = Number(getComputedStyle(document.documentElement).zoom) || 1;
    const { width, height } = view.getBoundingClientRect();
    const left = Math.min(menu.x, innerWidth - width - 8);
    const top = Math.min(menu.y, innerHeight - height - 8);
    view.style.left = Math.max(left, 8) / zoom + "px";
    view.style.top = Math.max(top, 8) / zoom + "px";
    view.querySelector("button")?.focus();
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const dismiss = (event: Event) => {
      if (event.target instanceof Node && (popup.current?.contains(event.target) || button.current?.contains(event.target))) return;
      setMenu(null);
    };
    window.addEventListener("pointerdown", dismiss);
    window.addEventListener("resize", dismiss);
    return () => {
      window.removeEventListener("pointerdown", dismiss);
      window.removeEventListener("resize", dismiss);
    };
  }, [menu]);

  function run(operation: () => void) {
    setMenu(null);
    operation();
    button.current?.focus();
  }

  return (
    <div className={"job-row " + status} onContextMenu={(event) => {
      if (getSelection()?.toString()) return;
      event.preventDefault();
      setMenu({ x: event.clientX, y: event.clientY });
    }}>
      <span className="job-icon">
        {request.kind === "audio" ? <Headphones size={20} /> : <Video size={20} />}
        {request.kind === "video" && request.thumbnail && <img src={request.thumbnail} alt="" loading="lazy"
          referrerPolicy="no-referrer" onError={(event) => { event.currentTarget.hidden = true; }} />}
      </span>
      <div className="job-content">
        <h3 title={request.title}>{request.title}</h3>
        <div className="job-meta"><span>{formatName(request.format)}</span><span>{quality}</span>
          {request.clip && <span>{t("Фрагмент")}</span>}
        </div>
      </div>
      <span className={"job-status " + status}><StatusIcon size={16} />{t(statusLabels[status])}</span>
      <div className="job-actions">
        {status === "completed" && <button className="icon-button" data-tooltip={t("Воспроизвести")}
          aria-label={t("Воспроизвести в приложении")} onClick={() => onPlay(job)}><Play size={16} /></button>}
        {running ? <button className="icon-button" aria-label={t("Отменить: {0}", { 0: request.title })}
          data-tooltip={t("Отменить")} onClick={() => onAction("cancel_download", { id: job.id })}><X size={16} /></button>
          : status === "completed" ? <button className="icon-button" data-tooltip={t("Показать в папке")}
            aria-label={t("Показать в папке")} onClick={() => onAction("open_folder", { id: job.id })}><FolderOpen size={16} /></button>
          : <button className="icon-button" aria-label={t("Повторить загрузку")} data-tooltip={t("Повторить загрузку")}
            disabled={adding} onClick={() => void onRetry(request)}><RotateCcw size={16} /></button>}
        <button ref={button} className="icon-button" aria-label={t("Действия загрузки")} aria-expanded={!!menu}
          data-tooltip={t("Действия загрузки")} onClick={(event) => {
            const bounds = event.currentTarget.getBoundingClientRect();
            setMenu(menu ? null : { x: bounds.left, y: bounds.bottom + 4 });
          }}>&hellip;</button>
      </div>
      {(isDownloading || isProcessing) && <div className="progress-row">
        <div className={"progress-track" + (isProcessing ? " indeterminate" : "")} role="progressbar"
          aria-label={t("Прогресс скачивания")} aria-valuenow={isDownloading ? Math.round(job.progress) : undefined}>
          <i style={isDownloading ? { transform: "scaleX(" + Math.max(0, Math.min(1, job.progress / 100)) + ")" } : undefined} />
        </div>
        {isDownloading && <div className="progress-stats">
          <span>{Math.floor(job.progress)}%</span>
          {job.speed !== null && <span>{t("{0} МБ/с", { 0: (job.speed / 1048576).toFixed(1) })}</span>}
          {job.eta !== null && job.eta > 0 && <span>{t("Осталось {0}", { 0: duration(job.eta) })}</span>}
        </div>}
      </div>}
      {job.error && <p className="job-error">{t(job.error)}</p>}
      {menu && createPortal(<div role="group" aria-label={t("Действия загрузки")} className="job-menu" ref={popup}
        onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setMenu(null); }}
        onKeyDown={(event) => { if (event.key === "Escape") { setMenu(null); button.current?.focus(); } }}>
        {status === "completed" && <button onClick={() => run(() => onAction("open_folder", { id: job.id }))}>{t("Показать в папке")}</button>}
        <button onClick={() => run(() => onCopyLink(request.url))}>{t("Копировать ссылку")}</button>
        {!running && <button onClick={() => run(() => onRemove(job))}>{t("Удалить из истории")}</button>}
      </div>, document.body)}
    </div>
  );
}
