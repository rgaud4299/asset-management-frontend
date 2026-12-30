import React from "react";
import clsx from "clsx";

/* ================== TYPES ================== */
export type StatusType =
  | "All"
  | "Active"
  | "Inactive"
  | "Banned"
  | "Success"
  | "Failure"
  | "Pending"
  | "Rejected"
  | "Approved"
  | string;

export interface StatusBadgeProps {
  status: StatusType;
  onClick?: (e?: any) => void;
  loading?: boolean;
  className?: string;
  displayText?: string;
  textSize?: "xs" | "sm" | "base" | "lg" | "xl";
  useBounceLoader?: boolean;
  icon?: React.ReactNode;
}

/* ================== STYLES ================== */
const STATUS_CLASSES: Record<string, string> = {
  Active:
    "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/25 rounded-full font-bold",
  Approved:
    "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/25 rounded-full font-bold",
  Success:
    "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/25 rounded-full font-bold",
  Pending:
    "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/25 rounded-full font-bold",
  Upcoming:
    "bg-primary-50 text-primary-700 border border-primary-200 dark:bg-primary-500/15 dark:text-primary-400 dark:border-primary-500/25 rounded-full font-bold",
  Inactive:
    "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/25 rounded-full font-bold",
  Failure:
    "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/25 rounded-full font-bold",
  Failed:
    "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/25 rounded-full font-bold",
  Rejected:
    "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/25 rounded-full font-bold",
  Expired:
    "bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 rounded-full font-bold",
  Banned:
    "bg-rose-100 text-rose-700 border border-rose-300 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800 rounded-full font-bold",
  All:
    "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-white rounded-full font-bold",
};

/* ================== COMPONENT ================== */
export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  onClick,
  loading = false,
  className,
  displayText,
  textSize = "xs",
  icon,
}) => {
  // Normalize capitalized status if needed
  const normalizedKey = status
    ? status.charAt(0).toUpperCase() + status.slice(1).toLowerCase()
    : "Active";

  const classes =
    STATUS_CLASSES[normalizedKey] ||
    STATUS_CLASSES[status] ||
    STATUS_CLASSES.Active;

  return (
    <span
      className={clsx(
        "relative px-2.5 py-1 min-w-[70px] select-none inline-flex items-center justify-center transition-all",
        classes,
        textSize === "xs" && "text-xs",
        textSize === "sm" && "text-sm",
        textSize === "base" && "text-base",
        textSize === "lg" && "text-lg",
        textSize === "xl" && "text-xl",
        {
          "cursor-not-allowed pointer-events-none opacity-70": loading,
          "cursor-pointer hover:opacity-90 active:scale-95": !loading,
        },
        className
      )}
      onClick={loading ? undefined : onClick}
      role="status"
    >
      {/* 🔒 TEXT (SPACE HOLDER – NEVER REMOVED SO DIMENSIONS DON'T COLLAPSE) */}
      <span
        className={clsx(
          "inline-flex items-center gap-1 transition-opacity",
          loading && "opacity-0",
        )}
      >
        {icon}
        {displayText || status}
      </span>

      {/* 🔥 LOADER (OVERLAY – DOES NOT AFFECT SIZE) */}
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="button-bounce-loader button-bounce-loader-sm" />
        </span>
      )}
    </span>
  );
};

export default StatusBadge;
