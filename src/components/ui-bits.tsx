import { useEffect, useState, type ReactNode, type HTMLAttributes } from "react";
import { X } from "lucide-react";

export function GlassCard({ className = "", style, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`glass rounded-2xl p-5 transition-all duration-300 hover:border-white/20 ${className}`}
      style={style}
      {...rest}
    >
      {children}
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 mb-6 animate-float-in">
      <div className="min-w-0">
        <h1 className="truncate text-2xl md:text-3xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

export function CountUp({ value, duration = 900, prefix = "", suffix = "", decimals = 0 }: { value: number; duration?: number; prefix?: string; suffix?: string; decimals?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(value * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <span>{prefix}{n.toFixed(decimals)}{suffix}</span>;
}

export function CircularProgress({ value, max = 100, label, sublabel, color = "var(--color-primary)", size = 140 }: { value: number; max?: number; label?: string; sublabel?: string; color?: string; size?: number }) {
  const pct = Math.max(0, Math.min(1, value / max));
  const r = size / 2 - 10;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="oklch(1 0 0 / 0.08)" strokeWidth="10" fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: "stroke-dashoffset 800ms cubic-bezier(.2,.8,.2,1)", filter: `drop-shadow(0 0 6px ${color})` }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="text-2xl font-bold">{label}</div>
          {sublabel && <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{sublabel}</div>}
        </div>
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, maxWidth = "max-w-lg" }: { open: boolean; onClose: () => void; title: string; children: ReactNode; maxWidth?: string }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center p-4 animate-float-in" style={{ background: "oklch(0.1 0.02 265 / 0.7)", backdropFilter: "blur(8px)" }} onClick={onClose}>
      <div className={`glass-strong rounded-2xl p-6 w-full ${maxWidth} max-h-[90vh] overflow-y-auto`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted-foreground hover:bg-white/5 hover:text-foreground transition">
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1.5">{label}</span>
      {children}
    </label>
  );
}

export const inputCls = "w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-sm outline-none focus:border-primary focus:bg-white/[0.07] transition placeholder:text-muted-foreground/60";

export function Button({ variant = "primary", className = "", children, ...rest }: { variant?: "primary" | "success" | "warning" | "destructive" | "info" | "ghost" | "outline" } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const map: Record<string, string> = {
    primary: "bg-gradient-to-br from-primary to-[oklch(0.55_0.22_295)] text-primary-foreground hover:glow-primary",
    success: "bg-gradient-to-br from-success to-[oklch(0.6_0.16_170)] text-success-foreground hover:glow-success",
    warning: "bg-gradient-to-br from-warning to-[oklch(0.75_0.15_70)] text-warning-foreground hover:glow-warning",
    destructive: "bg-gradient-to-br from-destructive to-[oklch(0.55_0.22_20)] text-destructive-foreground hover:glow-destructive",
    info: "bg-gradient-to-br from-info to-[oklch(0.7_0.13_200)] text-info-foreground hover:glow-info",
    ghost: "bg-white/5 text-foreground hover:bg-white/10 border border-white/10",
    outline: "bg-transparent text-foreground border border-white/15 hover:bg-white/5",
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none ${map[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Badge({ children, color = "primary" }: { children: ReactNode; color?: "primary" | "success" | "warning" | "destructive" | "info" | "muted" }) {
  const map: Record<string, string> = {
    primary: "bg-primary/15 text-primary border-primary/30",
    success: "bg-success/15 text-success border-success/30",
    warning: "bg-warning/15 text-warning border-warning/30",
    destructive: "bg-destructive/15 text-destructive border-destructive/30",
    info: "bg-info/15 text-info border-info/30",
    muted: "bg-white/5 text-muted-foreground border-white/10",
  };
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${map[color]}`}>{children}</span>;
}

export function Stagger({ children, delay = 60 }: { children: ReactNode[]; delay?: number }) {
  return (
    <>
      {children.map((c, i) => (
        <div key={i} className="animate-float-in" style={{ animationDelay: `${i * delay}ms` }}>{c}</div>
      ))}
    </>
  );
}
