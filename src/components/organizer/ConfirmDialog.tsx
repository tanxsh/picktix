"use client";

import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  error?: string | null;
  confirmLabel: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  message,
  error,
  confirmLabel,
  busy = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} title={title} onDismiss={busy ? () => {} : onCancel}>
      <p className="text-sm leading-6 text-muted">{message}</p>
      {error ? <p className="banner-error mt-3">{error}</p> : null}
      <div className="mt-5 flex justify-end gap-3">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm} disabled={busy}>
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
