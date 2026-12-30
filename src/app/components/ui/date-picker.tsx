import { useMemo, useState } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isAfter,
  isBefore,
  isSameDay,
  isSameMonth,
  isToday,
  parse,
  isValid,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function parseIsoDate(value?: string): Date | null {
  if (!value) return null;
  const trimmed = value.slice(0, 10);
  const d = parse(trimmed, "yyyy-MM-dd", new Date());
  return isValid(d) ? d : null;
}

export interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  isClearable?: boolean;
  minDate?: string;
  maxDate?: string;
  className?: string;
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Select date",
  disabled = false,
  isClearable = true,
  minDate,
  maxDate,
  className,
}: DatePickerProps) {
  const selected = useMemo(() => parseIsoDate(value), [value]);
  const minD = useMemo(() => parseIsoDate(minDate), [minDate]);
  const maxD = useMemo(() => parseIsoDate(maxDate), [maxDate]);

  const [open, setOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"days" | "months" | "years">("days");
  const [viewDate, setViewDate] = useState<Date>(() => selected || new Date());
  const [yearPageStart, setYearPageStart] = useState(() =>
    Math.floor((selected || new Date()).getFullYear() / 12) * 12
  );

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      const base = selected || new Date();
      setViewDate(base);
      setYearPageStart(Math.floor(base.getFullYear() / 12) * 12);
      setViewMode("days");
    }
  };

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(viewDate));
    const end = endOfWeek(endOfMonth(viewDate));
    return eachDayOfInterval({ start, end });
  }, [viewDate]);

  const years = useMemo(
    () => Array.from({ length: 12 }, (_, idx) => yearPageStart + idx),
    [yearPageStart]
  );

  const isDateDisabled = (day: Date) => {
    const d = startOfDay(day);
    if (minD && isBefore(d, startOfDay(minD))) return true;
    if (maxD && isAfter(d, startOfDay(maxD))) return true;
    return false;
  };

  const selectDate = (day: Date) => {
    if (isDateDisabled(day)) return;
    onChange(format(day, "yyyy-MM-dd"));
    setOpen(false);
  };

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={handleOpenChange}>
      <PopoverPrimitive.Trigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={cn(
            "flex h-[42px] w-full items-center justify-between gap-2 rounded-xl border border-[#e9ecef] bg-[#f8f9fa] px-3.5 text-left text-sm transition-colors cursor-pointer",
            "hover:border-primary-300 hover:bg-white focus:border-primary-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/20",
            open && "border-primary-500 bg-white ring-2 ring-primary-500/20",
            disabled && "cursor-not-allowed opacity-50 pointer-events-none",
            className
          )}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <CalendarIcon size={16} className="text-primary-600 shrink-0" />
            <span
              className={cn(
                "truncate",
                selected ? "text-[#212529] font-medium" : "text-[#8b99a7]"
              )}
            >
              {selected ? format(selected, "dd MMM yyyy") : placeholder}
            </span>
          </span>

          {isClearable && selected && !disabled && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.stopPropagation();
                  onChange("");
                }
              }}
              className="inline-flex items-center justify-center rounded-full p-1 text-[#8b99a7] hover:bg-slate-200 hover:text-slate-700 transition-colors cursor-pointer shrink-0"
              title="Clear date"
            >
              <X size={13} />
            </span>
          )}
        </button>
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-[10050] w-[288px] rounded-2xl border border-[#e9ecef] bg-white p-3.5 shadow-2xl shadow-slate-900/12 outline-none"
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={() => {
                if (viewMode === "days") setViewDate(subMonths(viewDate, 1));
                else if (viewMode === "months")
                  setViewDate(new Date(viewDate.getFullYear() - 1, viewDate.getMonth(), 1));
                else setYearPageStart((y) => y - 12);
              }}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6c757d] hover:bg-slate-100 hover:text-[#212529] transition-colors cursor-pointer"
              aria-label="Previous"
            >
              <ChevronLeft size={16} />
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setViewMode((m) => (m === "months" ? "days" : "months"))
                }
                className="px-2 py-1 rounded-lg text-sm font-bold text-[#212529] hover:bg-primary-50 hover:text-primary-700 transition-colors cursor-pointer"
              >
                {format(viewDate, "MMMM")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setYearPageStart(Math.floor(viewDate.getFullYear() / 12) * 12);
                  setViewMode((m) => (m === "years" ? "days" : "years"));
                }}
                className="px-2 py-1 rounded-lg text-sm font-bold text-[#212529] hover:bg-primary-50 hover:text-primary-700 transition-colors cursor-pointer"
              >
                {viewDate.getFullYear()}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                if (viewMode === "days") setViewDate(addMonths(viewDate, 1));
                else if (viewMode === "months")
                  setViewDate(new Date(viewDate.getFullYear() + 1, viewDate.getMonth(), 1));
                else setYearPageStart((y) => y + 12);
              }}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6c757d] hover:bg-slate-100 hover:text-[#212529] transition-colors cursor-pointer"
              aria-label="Next"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Days Grid */}
          {viewMode === "days" && (
            <>
              <div className="grid grid-cols-7 mb-1">
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="h-7 flex items-center justify-center text-[11px] font-bold uppercase text-[#adb5bd]"
                  >
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-y-0.5">
                {days.map((day) => {
                  const outside = !isSameMonth(day, viewDate);
                  const isSel = selected ? isSameDay(day, selected) : false;
                  const today = isToday(day);
                  const off = isDateDisabled(day);
                  return (
                    <button
                      key={day.toISOString()}
                      type="button"
                      disabled={off}
                      onClick={() => selectDate(day)}
                      className={cn(
                        "h-9 w-9 mx-auto rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center justify-center",
                        isSel
                          ? "bg-primary-600 text-white shadow-sm shadow-primary-500/30 hover:bg-primary-700"
                          : today
                          ? "border border-primary-400 text-primary-700 bg-primary-50/70 hover:bg-primary-100"
                          : outside
                          ? "text-[#ced4da] hover:bg-slate-50"
                          : "text-[#212529] hover:bg-slate-100",
                        off && "opacity-30 cursor-not-allowed hover:bg-transparent"
                      )}
                    >
                      {format(day, "d")}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* Month Picker Grid */}
          {viewMode === "months" && (
            <div className="grid grid-cols-3 gap-2 py-2">
              {MONTHS.map((m, idx) => {
                const active = viewDate.getMonth() === idx;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setViewDate(new Date(viewDate.getFullYear(), idx, 1));
                      setViewMode("days");
                    }}
                    className={cn(
                      "py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer",
                      active
                        ? "bg-primary-600 text-white"
                        : "bg-[#f8f9fa] text-[#212529] hover:bg-primary-50 hover:text-primary-700"
                    )}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          )}

          {/* Year Picker Grid */}
          {viewMode === "years" && (
            <div className="grid grid-cols-3 gap-2 py-2">
              {years.map((yr) => {
                const active = viewDate.getFullYear() === yr;
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => {
                      setViewDate(new Date(yr, viewDate.getMonth(), 1));
                      setViewMode("months");
                    }}
                    className={cn(
                      "py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer",
                      active
                        ? "bg-primary-600 text-white"
                        : "bg-[#f8f9fa] text-[#212529] hover:bg-primary-50 hover:text-primary-700"
                    )}
                  >
                    {yr}
                  </button>
                );
              })}
            </div>
          )}

          {/* Footer Quick Actions */}
          <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[#e9ecef]">
            <button
              type="button"
              onClick={() => selectDate(new Date())}
              disabled={isDateDisabled(new Date())}
              className="text-xs font-bold text-primary-600 hover:text-primary-700 px-2 py-1 rounded-lg hover:bg-primary-50 transition-colors cursor-pointer disabled:opacity-40"
            >
              Today
            </button>
            {isClearable && selected ? (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
                className="text-xs font-semibold text-[#6c757d] hover:text-rose-600 px-2 py-1 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
              >
                Clear
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-xs font-semibold text-[#6c757d] hover:text-[#212529] px-2 py-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Close
              </button>
            )}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
