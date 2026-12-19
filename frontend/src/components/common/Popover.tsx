import { useEffect, useRef, useState, type ReactNode } from "react";

interface PopoverProps {
  label: string;
  icon: ReactNode;
  active?: boolean;
  children: (close: () => void) => ReactNode;
}

export default function Popover({ label, icon, active, children }: PopoverProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-10 w-10 items-center justify-center rounded-lg text-white transition hover:brightness-110 ${
          active || open ? "bg-pressed" : "bg-linear-to-r from-primary-start to-primary-end"
        }`}
      >
        {icon}
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-20 w-72 rounded-lg border border-primary-start/20 bg-white p-4 shadow-lg">
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}