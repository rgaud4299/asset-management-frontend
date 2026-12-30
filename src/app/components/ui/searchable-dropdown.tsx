import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronDown, Search, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SearchableDropdownOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
}

interface SearchableDropdownProps {
  /** Label displayed above the dropdown */
  label?: string;
  /** Placeholder text when nothing is selected */
  placeholder?: string;
  /** Currently selected value */
  value: string;
  /** Callback when a value is selected */
  onValueChange: (value: string) => void;
  /** Array of options to display */
  options: SearchableDropdownOption[];
  /** Enable search functionality (default: true) */
  searchable?: boolean;
  /** Search input placeholder */
  searchPlaceholder?: string;
  /** Show footer with count (default: false) */
  showCount?: boolean;
  /** Count label text (e.g., "users", "items") */
  countLabel?: string;
  /** Custom className for the trigger button */
  triggerClassName?: string;
  /** Custom className for the dropdown panel */
  dropdownClassName?: string;
  /** "All" option config — if provided, shows an "All" option at the top */
  allOption?: {
    value: string;
    label: string;
    icon?: React.ReactNode;
  };
  /** Disabled state */
  disabled?: boolean;
  /** Number of items to load per batch for client-side pagination (default: 10) */
  pageSize?: number;
  /** Callback to load more items (server-side pagination) */
  onLoadMore?: () => void;
  /** Whether there are more items to load (server-side pagination) */
  hasMore?: boolean;
  /** Whether items are currently loading (server-side pagination) */
  isLoading?: boolean;
  /** Callback when search value changes (server-side search) */
  onSearchChange?: (search: string) => void;
  /** If true, search is handled server-side (no client-side filtering) */
  serverSideSearch?: boolean;
  /** Whether to show initials/icons next to options (default: true) */
  showInitials?: boolean;
  /** Dropdown menu expand direction ('up' | 'down') (default: 'down') */
  direction?: "up" | "down";
  /** Whether the selection can be cleared (default: true) */
  isClearable?: boolean;
  /** Whether to bring the selected option to the top of the list (default: true) */
  reorderSelected?: boolean;
}

export function SearchableDropdown({
  label,
  placeholder,
  value,
  onValueChange,
  options,
  searchable = true,
  searchPlaceholder = "Search...",
  showCount = false,
  countLabel = "items",
  triggerClassName,
  dropdownClassName,
  allOption,
  disabled = false,
  pageSize = 10,
  onLoadMore,
  hasMore: hasMoreProp,
  isLoading = false,
  onSearchChange,
  serverSideSearch = false,
  showInitials = false,
  direction = "down",
  isClearable = true,
  reorderSelected = true,
}: SearchableDropdownProps) {
  const isServerSide = Boolean(onLoadMore);
  const [isOpen, setIsOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [visibleCount, setVisibleCount] = React.useState(pageSize);
  const wrapperRef = React.useRef<HTMLDivElement | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);
  const searchTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSearchRef = React.useRef(search);

  React.useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
        setSearch("");
        // Reset server-side search when closing
        if (serverSideSearch && onSearchChange && lastSearchRef.current !== "") {
          lastSearchRef.current = "";
          onSearchChange("");
        }
      }
    };
    document.addEventListener("pointerdown", handlePointerDown, true);
    return () => document.removeEventListener("pointerdown", handlePointerDown, true);
  }, [isOpen, serverSideSearch, onSearchChange]);

  React.useEffect(() => {
    if (isOpen && searchable && inputRef.current) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [isOpen, searchable]);

  // Trigger onSearchChange when search query changes (for server-side search)
  React.useEffect(() => {
    if (!serverSideSearch || !onSearchChange) return;

    if (search === lastSearchRef.current) return;

    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
    }

    searchTimerRef.current = setTimeout(() => {
      lastSearchRef.current = search;
      onSearchChange(search);
    }, 300);

    return () => {
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
      }
    };
  }, [search, serverSideSearch, onSearchChange]);

  // Reset visible count when search changes or dropdown reopens (client-side only)
  React.useEffect(() => {
    if (!isServerSide) {
      setVisibleCount(pageSize);
    }
  }, [search, isOpen, pageSize, isServerSide]);

  const selectedLabel = React.useMemo(() => {
    if (allOption && value === allOption.value) return allOption.label;
    return options.find((o) => o.value === value)?.label || placeholder || "Select...";
  }, [value, options, allOption, placeholder]);

  // Bring selected option to the top of the list
  const reorderedOptions = React.useMemo(() => {
    if (!reorderSelected || !value || (allOption && value === allOption.value)) {
      return options;
    }

    const selectedOpt = options.find((o) => o.value === value);
    if (selectedOpt) {
      const remaining = options.filter((o) => o.value !== value);
      return [selectedOpt, ...remaining];
    } else {
      // If selected option is not in the list (e.g. server-side pagination),
      // prepend a temporary option so it is displayed at the top and checked.
      if (selectedLabel && selectedLabel !== placeholder && selectedLabel !== "Select...") {
        return [{ value, label: selectedLabel }, ...options];
      }
    }
    return options;
  }, [options, value, allOption, selectedLabel, placeholder, reorderSelected]);

  // Client-side filtering (skip if server-side search)
  const filteredOptions = React.useMemo(() => {
    if (serverSideSearch || !search.trim()) return reorderedOptions;
    const query = search.toLowerCase();
    return reorderedOptions.filter((o) => o.label.toLowerCase().includes(query));
  }, [search, reorderedOptions, serverSideSearch]);

  // IntersectionObserver for infinite scroll
  React.useEffect(() => {
    if (!isOpen || !sentinelRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          if (isServerSide && onLoadMore && !isLoading) {
            onLoadMore();
          } else if (!isServerSide) {
            setVisibleCount((prev) => prev + pageSize);
          }
        }
      },
      { root: listRef.current, threshold: 0.1 }
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [isOpen, pageSize, filteredOptions.length, isServerSide, onLoadMore, isLoading]);

  const visibleOptions = React.useMemo(() => {
    if (isServerSide) return filteredOptions; // Server handles pagination
    return filteredOptions.slice(0, visibleCount);
  }, [filteredOptions, visibleCount, isServerSide]);

  const hasMore = isServerSide ? (hasMoreProp ?? false) : visibleCount < filteredOptions.length;

  const [focusedIndex, setFocusedIndex] = React.useState(-1);

  // Reset focus index when options list or open state changes
  React.useEffect(() => {
    setFocusedIndex(-1);
  }, [isOpen, search]);

  const selectableOptions = React.useMemo(() => {
    const list: Array<{ value: string; label: string }> = [];
    if (allOption) {
      list.push({ value: allOption.value, label: allOption.label });
    }
    visibleOptions.forEach((o) => {
      list.push({ value: o.value, label: o.label });
    });
    return list;
  }, [allOption, visibleOptions]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter") {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setFocusedIndex((prev) => {
          if (selectableOptions.length === 0) return -1;
          const next = prev + 1;
          return next >= selectableOptions.length ? 0 : next;
        });
        break;
      case "ArrowUp":
        e.preventDefault();
        setFocusedIndex((prev) => {
          if (selectableOptions.length === 0) return -1;
          const next = prev - 1;
          return next < 0 ? selectableOptions.length - 1 : next;
        });
        break;
      case "Enter":
        e.preventDefault();
        if (focusedIndex >= 0 && focusedIndex < selectableOptions.length) {
          const selected = selectableOptions[focusedIndex];
          onValueChange(selected.value);
          setIsOpen(false);
          setSearch("");
        }
        break;
      case "Escape":
        e.preventDefault();
        setIsOpen(false);
        setSearch("");
        break;
      case "Tab":
        setIsOpen(false);
        setSearch("");
        break;
    }
  };

  const getInitials = (name: string) => {
    const parts = name.replace(/\s*\(.*\)\s*$/, "").trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return (parts[0]?.[0] || "?").toUpperCase();
  };

  // Scroll focused option into view
  React.useEffect(() => {
    if (focusedIndex < 0 || !listRef.current) return;
    const container = listRef.current;
    const children = container.querySelectorAll("button");
    const activeEl = children[focusedIndex] as HTMLElement;
    if (activeEl) {
      const containerTop = container.scrollTop;
      const containerBottom = containerTop + container.clientHeight;
      const elemTop = activeEl.offsetTop;
      const elemBottom = elemTop + activeEl.offsetHeight;

      if (elemTop < containerTop) {
        container.scrollTop = elemTop;
      } else if (elemBottom > containerBottom) {
        container.scrollTop = elemBottom - container.clientHeight;
      }
    }
  }, [focusedIndex]);

  return (
    <div ref={wrapperRef} onKeyDown={handleKeyDown} className={cn("relative flex flex-col", isOpen ? "z-50" : "z-0")}>
      {label && (
        <label className="mb-1 block h-4 text-xs font-semibold uppercase leading-4 tracking-wider text-[#6c757d] dark:text-slate-400">{label}</label>
      )}
      <button
        type="button"
        disabled={disabled}
        onPointerDown={(e) => {
          e.preventDefault();
          if (!disabled) setIsOpen((o) => !o);
        }}
        className={cn(
          "box-border flex h-[42px] min-h-0 w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer",
          "border-[#e9ecef] bg-[#f8f9fa] text-[#212529] hover:border-primary-300 hover:bg-white focus:border-primary-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/20",
          "dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-900",
          isOpen && "border-primary-500 bg-white ring-2 ring-primary-500/20 hover:border-primary-500 dark:bg-slate-900",
          triggerClassName,
          disabled && "cursor-not-allowed opacity-50 pointer-events-none select-none shadow-none hover:border-[#e9ecef] dark:hover:border-slate-800",
        )}
      >
        <span className={cn("truncate", !value && "text-[#8b99a7] dark:text-slate-500")}>{selectedLabel}</span>
        <div className="flex items-center gap-2 md:gap-3 shrink-0">
          {isClearable && value && (!allOption || value !== allOption.value) && (
            <span
              role="button"
              tabIndex={0}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onValueChange(allOption ? allOption.value : "");
                setSearch("");
              }}
              className="inline-flex items-center justify-center rounded-full p-1 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 text-[#8b99a7] transition-colors cursor-pointer touch-manipulation"
              title="Clear selection"
            >
              <X size={14} />
            </span>
          )}
          <ChevronDown
            size={16}
            className={cn("shrink-0 text-[#8b99a7] transition-transform duration-200", isOpen && "rotate-180")}
          />
        </div>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className={cn(
              "absolute left-0 z-50 w-full min-w-[220px] rounded-xl border border-[#e9ecef] bg-white shadow-2xl shadow-slate-200/70 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/30",
              direction === "up" ? "bottom-full mb-2" : "top-full mt-2",
              dropdownClassName,
            )}
          >
            {/* Search Input */}
            {searchable && (
              <div className="border-b border-[#e9ecef] px-3 py-2 dark:border-slate-800">
                <div className="flex items-center gap-2 rounded-lg bg-[#f8f9fa] px-2.5 py-1.5 dark:bg-slate-950">
                  <Search size={14} className="shrink-0 text-[#adb5bd]" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="w-full bg-transparent text-xs text-[#212529] outline-none placeholder:text-[#adb5bd] dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="text-[#adb5bd] hover:text-[#212529] dark:hover:text-slate-100"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Options List */}
            <div ref={listRef} className="max-h-[240px] overflow-y-auto scroll-smooth p-1.5">
              {/* All Option */}
              {allOption && (() => {
                const isAllFocused = focusedIndex === 0;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      onValueChange(allOption.value);
                      setIsOpen(false);
                      setSearch("");
                    }}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                      value === allOption.value
                        ? "bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-400"
                        : isAllFocused
                        ? "bg-slate-100 text-[#212529] dark:bg-slate-800 dark:text-slate-100"
                        : "text-[#212529] hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800",
                    )}
                  >
                    {allOption.icon && (
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-700">
                        {allOption.icon}
                      </div>
                    )}
                    <span className="font-medium">{allOption.label}</span>
                    {value === allOption.value && (
                      <Check size={14} className="ml-auto text-primary-600" />
                    )}
                  </button>
                );
              })()}

              {filteredOptions.length === 0 ? (
                <div className="px-3 py-4 text-center text-xs text-[#adb5bd]">
                  No results found
                </div>
              ) : (
                visibleOptions.map((option, index) => {
                  const isOptionFocused = focusedIndex === (allOption ? index + 1 : index);
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        onValueChange(option.value);
                        setIsOpen(false);
                        setSearch("");
                      }}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors cursor-pointer",
                        value === option.value
                          ? "bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-400"
                          : isOptionFocused
                          ? "bg-slate-100 text-[#212529] dark:bg-slate-800 dark:text-slate-100"
                          : "text-[#212529] hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800",
                      )}
                    >
                      {option.icon ? (
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full">
                          {option.icon}
                        </div>
                      ) : showInitials ? (
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-400 to-primary-600 text-[10px] font-bold text-white">
                          {getInitials(option.label)}
                        </div>
                      ) : null}
                      <span className="truncate font-medium">{option.label}</span>
                      {value === option.value && (
                        <Check size={14} className="ml-auto shrink-0 text-primary-600" />
                      )}
                    </button>
                  );
                })
              )}

              {/* Sentinel for infinite scroll */}
              {hasMore && (
                <div ref={sentinelRef} className="flex items-center justify-center py-2">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-200 border-t-primary-600" />
                </div>
              )}
            </div>

            {/* Footer */}
            {showCount && (
              <div className="border-t border-[#e9ecef] px-3 py-2 dark:border-slate-800">
                <p className="text-[10px] text-[#adb5bd]">
                  {options.length} {countLabel} available
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
