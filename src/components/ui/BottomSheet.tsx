"use client";

import React, { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
}

export function BottomSheet({
  open,
  onClose,
  title,
  children,
  className,
}: BottomSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
    };
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, string>)}
      className={cn(
        "mt-auto mb-0 mx-auto w-full max-w-lg rounded-t-3xl md:my-auto md:rounded-2xl border border-line bg-card p-0 text-ink shadow-[var(--shadow)] max-h-[86dvh] overflow-y-auto",
        className
      )}
    >
      <div className="sticky top-0 z-10 flex flex-col border-b border-line bg-card/95 px-5 pt-2.5 pb-3 backdrop-blur">
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-line md:hidden" />
        <div className="flex items-center justify-between">
          <h1 id={titleId} className="text-base font-bold text-ink">
            {title}
          </h1>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-block hover:text-ink cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}
