"use client";

import * as React from "react";
import { CheckIcon } from "lucide-react";
import { cn } from "./utils";

export interface CheckboxProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> {
  checked?: boolean | "indeterminate";
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  [key: string]: any;
}

const Checkbox = React.forwardRef<HTMLButtonElement, CheckboxProps>(
  (
    {
      className,
      checked,
      defaultChecked = false,
      onCheckedChange,
      disabled,
      onClick,
      ...props
    },
    ref
  ) => {
    const [isChecked, setIsChecked] = React.useState<boolean>(
      checked !== undefined ? Boolean(checked) : defaultChecked
    );

    const isControlled = checked !== undefined;
    const currentChecked = isControlled ? Boolean(checked) : isChecked;

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (disabled) return;
      const next = !currentChecked;
      if (!isControlled) {
        setIsChecked(next);
      }
      onCheckedChange?.(next);
      onClick?.(e);
    };

    return (
      <button
        type="button"
        role="checkbox"
        ref={ref}
        disabled={disabled}
        data-slot="checkbox"
        data-state={currentChecked ? "checked" : "unchecked"}
        aria-checked={currentChecked}
        onClick={handleClick}
        className={cn(
          "peer inline-icon-btn flex items-center justify-center shrink-0 size-4 min-h-[16px] max-h-[16px] min-w-[16px] max-w-[16px] aspect-square rounded-[4px] border border-input shadow-xs transition-shadow outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
          "bg-white dark:bg-slate-900 border-[#ced4da] dark:border-slate-700",
          "data-[state=checked]:bg-primary-600 data-[state=checked]:border-primary-600 data-[state=checked]:text-white",
          className
        )}
        {...props}
      >
        {currentChecked && (
          <CheckIcon className="size-3.5 stroke-[2.8]" />
        )}
      </button>
    );
  }
);

Checkbox.displayName = "Checkbox";

export { Checkbox };
