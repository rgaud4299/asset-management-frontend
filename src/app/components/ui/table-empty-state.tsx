import React from "react";
import { cn } from "@/lib/utils";

const noDataPlaceholderSrc = `${import.meta.env.BASE_URL}no-data-placeholder.svg`;

export interface TableEmptyStateProps {
  message?: string;
  description?: string;
  className?: string;
  imageClassName?: string;
  action?: React.ReactNode;
}

export function TableEmptyState({
  message = "No records found.",
  description,
  className,
  imageClassName,
  action,
}: TableEmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center py-20 sm:py-24 px-4 text-center select-none w-full",
        className
      )}
    >
      <img
        src={noDataPlaceholderSrc}
        alt="No records found"
        className={cn(
          "w-24 sm:w-28 md:w-32 h-auto mb-4 opacity-85 dark:opacity-75 dark:brightness-95 transition-opacity",
          imageClassName
        )}
      />
      <p className="text-base sm:text-lg font-semibold text-[#6c757d] dark:text-slate-300 tracking-tight">
        {message}
      </p>
      {description && (
        <p className="text-xs sm:text-sm text-[#adb5bd] dark:text-slate-500 mt-1.5 max-w-sm">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export default TableEmptyState;
