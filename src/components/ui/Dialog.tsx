"use client";

import { useEffect, useRef } from "react";

interface DialogProps {
  open: boolean;
  title: string;
  onDismiss: () => void;
  children: React.ReactNode;
}

export default function Dialog({ open, title, onDismiss, children }: DialogProps) {
  const backdropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDismiss();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onDismiss]);

  if (!open) return null;

  return (
    <div
      ref={backdropRef}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
      onMouseDown={(event) => {
        if (event.target === backdropRef.current) onDismiss();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="fade-up w-full max-w-md rounded-md border border-edge bg-surface-2 p-6 shadow-2xl shadow-black"
      >
        <h2 className="font-display text-xl tracking-tight">{title}</h2>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}
