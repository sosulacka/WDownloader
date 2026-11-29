import { useEffect, useRef, useState } from "react";

export default function Logo({ size = 28 }: { size?: number }) {
  return <img className="logo-mark" src="/favicon.svg" alt="" width={size} height={size} draggable={false} />;
}

export function Wordmark() {
  return <span className="wordmark">Wdownloader</span>;
}

export function BrandButton({ size = 32, onSecret }: { size?: number; onSecret: () => void }) {
  const [taps, setTaps] = useState(0);
  const count = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function tap() {
    clearTimeout(timer.current);
    count.current += 1;
    if (count.current === 3) {
      count.current = 0;
      setTaps(0);
      onSecret();
      return;
    }
    setTaps(count.current);
    timer.current = setTimeout(() => { count.current = 0; setTaps(0); }, 600);
  }

  return <button type="button" className={"brand-logo" + (taps ? " tap-" + taps : "")}
    aria-label="Wdownloader" onClick={tap}><Logo size={size} /></button>;
}
