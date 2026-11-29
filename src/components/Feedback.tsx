import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { t } from "../lib/i18n";
import { Check, CircleAlert, X } from "./icons";

type Notice = { id: number; text: string; tone: "info" | "error" };

export function ToastStack({ items, dismiss }: { items: Notice[]; dismiss: (id: number) => void }) {
  return <div className="toast-stack">{items.map((item) => <Toast key={item.id} item={item} dismiss={dismiss} />)}</div>;
}

function Toast({ item, dismiss }: { item: Notice; dismiss: (id: number) => void }) {
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const paused = hover || focus;
  const remaining = useRef(4250);
  useEffect(() => {
    if (paused) return;
    const start = performance.now();
    const timer = window.setTimeout(() => dismiss(item.id), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (performance.now() - start));
    };
  }, [dismiss, item.id, paused]);
  const Icon = item.tone === "error" ? CircleAlert : Check;
  return <div className={"toast " + item.tone} data-paused={paused || undefined}
    onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}
    onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}>
    <Icon size={17} />
    <span role={item.tone === "error" ? "alert" : "status"}>{t(item.text)}</span>
    <button className="icon-button" onClick={() => dismiss(item.id)} aria-label={t("Закрыть уведомление")}><X size={15} /></button>
    <i className="toast-timer" />
  </div>;
}

export function Tooltip() {
  const id = useId();
  const popup = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  useEffect(() => {
    let timer: number | undefined;
    let owner: HTMLElement | null = null;
    let last = -Infinity;
    const target = (event: Event) => event.target instanceof Element ? event.target.closest<HTMLElement>("[data-tooltip]") : null;
    function show(element: HTMLElement | null) {
      if (element === owner) return;
      clearTimeout(timer);
      owner = element;
      setAnchor(null);
      if (!element) return;
      const next = () => { if (element.isConnected) { last = performance.now(); setAnchor(element); } };
      timer = window.setTimeout(next, performance.now() - last < 400 ? 0 : 400);
    }
    const enter = (event: PointerEvent) => { if (event.pointerType !== "touch") show(target(event)); };
    const exit = (event: PointerEvent) => {
      if (owner && event.relatedTarget instanceof Node && owner.contains(event.relatedTarget)) return;
      if (document.activeElement !== owner || !owner?.matches(":focus-visible")) show(null);
    };
    const focus = (event: FocusEvent) => {
      const element = target(event);
      if (element?.matches(":focus-visible")) show(element);
    };
    const hide = () => show(null);
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") hide(); };
    document.addEventListener("pointerover", enter);
    document.addEventListener("pointerout", exit);
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", hide);
    document.addEventListener("pointerdown", hide);
    document.addEventListener("keydown", escape);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerover", enter);
      document.removeEventListener("pointerout", exit);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", hide);
      document.removeEventListener("pointerdown", hide);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  useLayoutEffect(() => {
    if (!anchor || !popup.current) return;
    const tooltip = popup.current;
    const ids = anchor.getAttribute("aria-describedby");
    anchor.setAttribute("aria-describedby", [ids, id].filter(Boolean).join(" "));
    const place = () => {
      const box = anchor.getBoundingClientRect();
      if (!anchor.isConnected || !box.width || box.bottom < 0 || box.top > innerHeight) {
        tooltip.style.visibility = "hidden";
        return;
      }
      const { width, height } = tooltip.getBoundingClientRect();
      const zoom = Number(getComputedStyle(document.documentElement).zoom) || 1;
      const left = Math.max(8, Math.min(innerWidth - width - 8, box.left + (box.width - width) / 2));
      const above = box.top - height - 8;
      const top = above >= 8 ? above : Math.min(innerHeight - height - 8, box.bottom + 8);
      tooltip.style.left = left / zoom + "px";
      tooltip.style.top = Math.max(8, top) / zoom + "px";
      tooltip.style.visibility = "visible";
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      if (ids) anchor.setAttribute("aria-describedby", ids);
      else anchor.removeAttribute("aria-describedby");
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [anchor, id]);
  return anchor ? createPortal(<div className="app-tooltip" id={id} role="tooltip" ref={popup}>{anchor.dataset.tooltip}</div>, document.body) : null;
}
