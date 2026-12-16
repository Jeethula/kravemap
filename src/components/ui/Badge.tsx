import React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "pin" | "turmeric" | "outline" | "danger";
}

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  const variants = {
    default: "bg-block text-ink border border-line",
    pin: "bg-pin-soft text-grape border border-pin/20",
    turmeric: "bg-turmeric/20 text-ink border border-turmeric/40",
    outline: "bg-transparent text-muted border border-line",
    danger: "bg-danger/15 text-danger border border-danger/30",
  }[variant];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium",
        variants,
        className
      )}
      {...props}
    />
  );
}
