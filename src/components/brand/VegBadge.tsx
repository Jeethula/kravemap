import React from "react";
import { cn } from "@/lib/utils";

export type FoodCategoryValue =
  | "VEG"
  | "NON_VEG"
  | "EGG"
  | "VEGAN"
  | "UNKNOWN";

interface VegBadgeProps {
  category: FoodCategoryValue | string;
  showLabel?: boolean;
  size?: "sm" | "md";
  className?: string;
}

const CATEGORY_META: Record<
  FoodCategoryValue,
  { label: string; colorClass: string; borderClass: string }
> = {
  VEG: {
    label: "Veg",
    colorClass: "bg-[var(--veg)]",
    borderClass: "border-[var(--veg)] text-[var(--veg)]",
  },
  NON_VEG: {
    label: "Non-Veg",
    colorClass: "bg-[var(--nonveg)]",
    borderClass: "border-[var(--nonveg)] text-[var(--nonveg)]",
  },
  EGG: {
    label: "Egg",
    colorClass: "bg-[var(--egg)]",
    borderClass: "border-[var(--egg)] text-[var(--egg)]",
  },
  VEGAN: {
    label: "Vegan",
    colorClass: "bg-[var(--vegan)]",
    borderClass: "border-[var(--vegan)] text-[var(--vegan)]",
  },
  UNKNOWN: {
    label: "Unverified",
    colorClass: "bg-muted",
    borderClass: "border-muted text-muted",
  },
};

export function VegBadge({
  category,
  showLabel = false,
  size = "sm",
  className,
}: VegBadgeProps) {
  const key = (
    category in CATEGORY_META ? category : "UNKNOWN"
  ) as FoodCategoryValue;
  const meta = CATEGORY_META[key];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-mono text-[11px] font-medium",
        className
      )}
      title={`Dietary category: ${meta.label} (community-reported)`}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex items-center justify-center rounded-[3px] border-[1.5px] shrink-0",
          meta.borderClass,
          size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"
        )}
      >
        {key === "UNKNOWN" ? (
          <span className="text-[9px] leading-none font-bold">?</span>
        ) : key === "NON_VEG" ? (
          <svg
            viewBox="0 0 10 10"
            className={size === "sm" ? "h-2 w-2" : "h-2.5 w-2.5"}
          >
            <polygon points="5,1 9,9 1,9" fill="var(--nonveg)" />
          </svg>
        ) : (
          <span
            className={cn(
              "rounded-full",
              meta.colorClass,
              size === "sm" ? "h-1.5 w-1.5" : "h-2 w-2"
            )}
          />
        )}
      </span>
      {showLabel ? (
        <span className="text-ink/85">{meta.label}</span>
      ) : (
        <span className="sr-only">{meta.label}</span>
      )}
    </span>
  );
}
