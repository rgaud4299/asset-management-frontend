"use client";

import * as React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";

import { cn } from "./utils";

function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "inline-icon-btn peer inline-flex h-5 w-9 min-w-9 shrink-0 items-center rounded-full border border-transparent p-0.5 transition-all outline-none data-[state=checked]:bg-emerald-600 data-[state=unchecked]:bg-[#e9ecef] focus-visible:border-emerald-600 focus-visible:ring-[3px] focus-visible:ring-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50 dark:data-[state=unchecked]:bg-slate-700",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "pointer-events-none block size-4 shrink-0 rounded-full bg-white shadow-sm ring-0 transition-transform data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0 dark:bg-slate-100",
        )}
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
