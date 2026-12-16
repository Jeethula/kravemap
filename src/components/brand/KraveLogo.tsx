import React from "react";
import { cn } from "@/lib/utils";

interface KraveLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  withPin?: boolean;
}

export function KraveLogo({
  className,
  size = "md",
  withPin = true,
}: KraveLogoProps) {
  const sizeClasses = {
    sm: "text-xl",
    md: "text-2xl",
    lg: "text-4xl",
  }[size];

  return (
    <span className={cn("inline-flex items-center gap-1.5 select-none", className)}>
      {withPin && (
        <svg
          aria-hidden="true"
          viewBox="0 0 28 34"
          className={cn(
            "shrink-0",
            size === "sm" ? "h-5 w-4" : size === "lg" ? "h-8 w-6" : "h-6 w-5"
          )}
        >
          <path
            d="M14 0C6.27 0 0 6.27 0 14c0 9.6 14 20 14 20s14-10.4 14-20C28 6.27 21.73 0 14 0z"
            fill="var(--pin)"
          />
          <circle cx="14" cy="13" r="5.5" fill="var(--turmeric)" />
        </svg>
      )}
      <span className={cn("km-logo-skew text-grape font-normal", sizeClasses)}>
        KRAVEMAP
      </span>
    </span>
  );
}
