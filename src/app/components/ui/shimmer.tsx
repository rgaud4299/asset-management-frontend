import { cn } from "@/lib/utils";

export function Shimmer({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("shimmer rounded-lg", className)}
    />
  );
}

export function CardGridSkeleton({
  count = 6,
  columns = 3,
  compact = false,
}: {
  count?: number;
  columns?: 2 | 3;
  compact?: boolean;
}) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading"
      className={cn(
        "grid grid-cols-1 gap-4",
        columns === 2 ? "md:grid-cols-2" : "md:grid-cols-2 xl:grid-cols-3"
      )}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-2xl border border-[#e9ecef] p-5 shadow-xs flex flex-col gap-4"
        >
          {/* Header */}
          <div className="flex items-start gap-3">
            <Shimmer className="w-11 h-11 rounded-xl shrink-0" />
            <div className="flex-1 min-w-0 space-y-2 pt-0.5">
              <Shimmer className="h-4 w-3/4" />
              <Shimmer className="h-3 w-1/2" />
            </div>
            <Shimmer className="h-6 w-16 rounded-full shrink-0" />
          </div>

          {/* Badges / Tags */}
          <div className="flex flex-wrap gap-2">
            <Shimmer className="h-6 w-20 rounded-lg" />
            <Shimmer className="h-6 w-24 rounded-lg" />
            {!compact && <Shimmer className="h-6 w-16 rounded-lg" />}
          </div>

          {/* Body lines */}
          {!compact && (
            <div className="space-y-2">
              <Shimmer className="h-3 w-full" />
              <Shimmer className="h-3 w-4/5" />
            </div>
          )}

          {/* Footer */}
          <div className="pt-3 border-t border-[#f1f3f5] flex items-center justify-between gap-3 mt-auto">
            <Shimmer className="h-3.5 w-2/5" />
            <Shimmer className="h-7 w-24 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({
  rows = 6,
  cols = 5,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <div aria-busy="true" aria-label="Loading" className="w-full overflow-x-auto">
      <div className="min-w-[600px]">
        {/* Header bar */}
        <div className="grid gap-4 px-5 py-3.5 bg-[#f8f9fa] border-b border-[#e9ecef]" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((_, i) => (
            <Shimmer key={i} className="h-3 w-20" />
          ))}
        </div>

        {/* Rows */}
        <div className="divide-y divide-[#e9ecef]">
          {Array.from({ length: rows }).map((_, rowIdx) => (
            <div
              key={rowIdx}
              className="grid gap-4 items-center px-5 py-4"
              style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: cols }).map((_, colIdx) =>
                colIdx === 0 ? (
                  <div key={colIdx} className="flex items-center gap-3 min-w-0">
                    <Shimmer className="w-9 h-9 rounded-xl shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <Shimmer className="h-3.5 w-3/4" />
                      <Shimmer className="h-2.5 w-1/2" />
                    </div>
                  </div>
                ) : colIdx === cols - 1 ? (
                  <div key={colIdx} className="flex justify-end gap-1.5">
                    <Shimmer className="w-7 h-7 rounded-lg" />
                    <Shimmer className="w-7 h-7 rounded-lg" />
                  </div>
                ) : (
                  <Shimmer
                    key={colIdx}
                    className={cn(
                      "h-3.5",
                      colIdx % 2 === 0 ? "w-20 rounded-full" : "w-24"
                    )}
                  />
                )
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function NotificationListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading" className="divide-y divide-[#e9ecef]">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="p-5 flex items-start justify-between gap-4">
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <Shimmer className="h-4 w-16 rounded-full" />
              <Shimmer className="h-3 w-28" />
            </div>
            <Shimmer className="h-4 w-2/5" />
            <Shimmer className="h-3.5 w-3/4" />
          </div>
          <Shimmer className="h-7 w-20 rounded-lg shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function TablePageShimmer({ cols = 6 }: { cols?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading table" className="space-y-5">
      <div className="bg-white rounded-2xl border border-[#e9ecef] p-4 flex flex-col sm:flex-row gap-3">
        <Shimmer className="h-10 w-full sm:w-80 rounded-xl" />
        <Shimmer className="h-10 w-full sm:w-44 rounded-xl" />
        <Shimmer className="h-10 w-36 rounded-xl sm:ml-auto" />
      </div>
      <div className="bg-white rounded-2xl border border-[#e9ecef] shadow-xs overflow-hidden">
        <TableSkeleton rows={6} cols={cols} />
      </div>
    </div>
  );
}

export function DashboardShimmer() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard" className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 p-6 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="shimmer-dark w-11 h-11 rounded-xl shrink-0" />
            <div className="space-y-2">
              <div className="shimmer-dark h-3.5 w-36 rounded" />
              <div className="shimmer-dark h-3 w-48 rounded" />
            </div>
          </div>
          <div className="shimmer-dark h-7 w-24 rounded-full" />
        </div>
        <div className="space-y-2">
          <div className="shimmer-dark h-10 w-44 rounded-xl" />
          <div className="shimmer-dark h-3 w-40 rounded" />
        </div>
      </div>
      <div className="space-y-4">
        <Shimmer className="h-5 w-36 rounded" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="p-4 sm:p-5 rounded-2xl bg-white border border-[#e9ecef] min-h-[116px] sm:min-h-[126px] flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <Shimmer className="h-3.5 w-24" />
                <Shimmer className="w-5 h-5 rounded-md" />
              </div>
              <Shimmer className="h-7 w-20 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ProfileShimmer() {
  return (
    <div aria-busy="true" aria-label="Loading profile" className="max-w-4xl space-y-6">
      <div className="bg-white rounded-2xl border border-[#e9ecef] p-6 space-y-6">
        <div className="flex items-center gap-5 pb-6 border-b border-[#e9ecef]">
          <Shimmer className="w-20 h-20 rounded-2xl shrink-0" />
          <div className="space-y-2 flex-1">
            <Shimmer className="h-5 w-44" />
            <Shimmer className="h-3.5 w-56" />
            <Shimmer className="h-8 w-28 rounded-xl mt-2" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Shimmer className="h-3 w-24" />
              <Shimmer className="h-10 w-full rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PageShimmer({ pathname = "" }: { pathname?: string }) {
  if (pathname === "/") return <DashboardShimmer />;

  if (
    pathname.startsWith("/categories") ||
    pathname.startsWith("/subcategories") ||
    pathname.startsWith("/vendors")
  ) {
    return <TablePageShimmer cols={6} />;
  }

  if (pathname.startsWith("/employees")) {
    return <TablePageShimmer cols={5} />;
  }

  if (pathname.startsWith("/notifications")) {
    return (
      <div aria-busy="true" aria-label="Loading notifications" className="bg-white rounded-2xl border border-[#e9ecef] overflow-hidden">
        <NotificationListSkeleton count={5} />
      </div>
    );
  }

  if (pathname.startsWith("/profile")) {
    return <ProfileShimmer />;
  }

  const columns: 2 | 3 = pathname.startsWith("/assign-asset") ? 2 : 3;
  const compact =
    pathname.startsWith("/assign-asset") || pathname.startsWith("/departments");

  return (
    <div aria-busy="true" aria-label="Loading page" className="space-y-5">
      <div className="bg-white rounded-2xl border border-[#e9ecef] p-4 flex flex-col sm:flex-row gap-3">
        <Shimmer className="h-10 w-full sm:w-80 rounded-xl" />
        <Shimmer className="h-10 w-full sm:w-48 rounded-xl" />
        <Shimmer className="h-10 w-36 rounded-xl sm:ml-auto" />
      </div>
      <CardGridSkeleton count={columns === 2 ? 4 : 6} columns={columns} compact={compact} />
    </div>
  );
}
