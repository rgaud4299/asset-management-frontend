import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Package,
  Search,
  UserCheck,
  Wrench,
} from "lucide-react";
import { categoryApi, reportApi } from "@/lib/api-services";
import { ApiError } from "@/lib/api-client";
import type {
  AssetStatus,
  Category,
  LocationReportGrandSummary,
  LocationReportRow,
  Pagination,
} from "@/lib/types";
import { TableEmptyState } from "@/app/components/ui/table-empty-state";
import { SearchableDropdown } from "@/app/components/ui/searchable-dropdown";
import { TableSkeleton } from "@/app/components/ui/shimmer";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS = [
  { value: "AVAILABLE", label: "Available" },
  { value: "ASSIGNED", label: "Assigned" },
  { value: "UNDER_MAINTENANCE", label: "Under Maintenance" },
  { value: "DAMAGED", label: "Damaged" },
  { value: "LOST", label: "Lost" },
  { value: "STOLEN", label: "Stolen" },
  { value: "RETIRED", label: "Retired" },
  { value: "DISPOSED", label: "Disposed" },
];

const inputCls =
  "w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950 text-[#212529] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500";

export default function LocationWiseReportPage() {
  const [rows, setRows] = useState<LocationReportRow[]>([]);
  const [summary, setSummary] = useState<LocationReportGrandSummary>({
    totalStock: 0,
    hubsTracked: 0,
    assigned: 0,
    available: 0,
    maintenance: 0,
    assignedPercent: 0,
    availablePercent: 0,
    maintenancePercent: 0,
  });
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pageSize: 50,
    totalItems: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    categoryApi
      .list({ page: 1, pageSize: 100 })
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  const fetchReport = useCallback(
    async (page = pagination.page) => {
      setLoading(true);
      try {
        const res = await reportApi.getLocationWise({
          page,
          pageSize: pagination.pageSize,
          search: search.trim() || undefined,
          status: (statusFilter || undefined) as AssetStatus | undefined,
          categoryId: categoryId || undefined,
        });
        setRows(res.data || []);
        if (res.grandSummary) setSummary(res.grandSummary);
        if (res.pagination) setPagination(res.pagination);
      } catch (err) {
        toast.error(err instanceof ApiError ? err.message : "Failed to load report");
      } finally {
        setLoading(false);
      }
    },
    [search, statusFilter, categoryId, pagination.page, pagination.pageSize]
  );

  useEffect(() => {
    const t = setTimeout(() => fetchReport(1), 250);
    return () => clearTimeout(t);
  }, [search, statusFilter, categoryId]);

  return (
    <div className="space-y-5">
      {/* KPI Cards (Dashboard-style, matching DashboardPage) */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5 sm:gap-4">
        {[
          { label: "Total Stock", value: summary.totalStock, icon: Package, cls: "text-sky-500" },
          { label: "Hubs Tracked", value: summary.hubsTracked, icon: Building2, cls: "text-indigo-600" },
          { label: "Assigned", value: summary.assigned, icon: UserCheck, cls: "text-primary-600" },
          { label: "Available", value: summary.available, icon: CheckCircle2, cls: "text-emerald-600" },
          { label: "Maintenance", value: summary.maintenance, icon: Wrench, cls: "text-amber-500" },
        ].map((card) => (
          <div
            key={card.label}
            className="p-4 sm:p-5 rounded-2xl bg-white border border-[#e9ecef] shadow-xs hover:shadow-md hover:border-primary-200 transition-all flex flex-col justify-between min-h-[112px]"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs sm:text-[13px] font-medium text-[#495057] leading-snug">
                {card.label}
              </span>
              <card.icon size={18} className={cn("shrink-0", card.cls)} />
            </div>
            <p className={cn("text-xl sm:text-2xl font-bold tracking-tight mt-4", card.cls)}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-[#e9ecef] shadow-xs p-4 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative w-full md:w-80 shrink-0">
          <Search className="w-4 h-4 text-[#6c757d] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search location name or code..."
            className={cn(inputCls, "pl-10")}
          />
        </div>
        <div className="w-full md:w-52 shrink-0">
          <SearchableDropdown
            placeholder="All Statuses"
            value={statusFilter}
            onValueChange={setStatusFilter}
            options={STATUS_OPTIONS}
            allOption={{ value: "", label: "All Statuses" }}
            showInitials={false}
          />
        </div>
        <div className="w-full md:w-52 shrink-0">
          <SearchableDropdown
            placeholder="All Categories"
            value={categoryId}
            onValueChange={setCategoryId}
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
            allOption={{ value: "", label: "All Categories" }}
            showInitials={false}
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#e9ecef] shadow-xs overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : rows.length === 0 ? (
          <TableEmptyState message="No locations found." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-primary-600 text-white text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5 text-left font-bold">Location</th>
                  <th className="px-4 py-3.5 text-center font-bold">Total</th>
                  <th className="px-4 py-3.5 text-center font-bold">Assigned</th>
                  <th className="px-4 py-3.5 text-center font-bold">Avail.</th>
                  <th className="px-4 py-3.5 text-center font-bold">Maint.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e9ecef] dark:divide-slate-800">
                {rows.map((r) => (
                  <tr
                    key={r.locationId}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2 font-semibold text-[#212529] dark:text-slate-100">
                        <MapPin className="w-4 h-4 text-primary-600 shrink-0" />
                        <span>{r.name}</span>
                        <span className="text-[11px] font-medium text-[#6c757d]">
                          ({r.code})
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold text-[#212529] dark:text-slate-100">
                      {r.total}
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold text-sky-600 dark:text-sky-400">
                      {r.assigned}
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold text-emerald-600 dark:text-emerald-400">
                      {r.available}
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold text-amber-600 dark:text-amber-400">
                      {r.maintenance}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 px-4 py-3">
          <p className="text-xs text-[#6c757d]">
            Page {pagination.page} of {pagination.totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => fetchReport(pagination.page - 1)}
              className="p-1.5 rounded-lg border border-[#e9ecef] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => fetchReport(pagination.page + 1)}
              className="p-1.5 rounded-lg border border-[#e9ecef] disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
