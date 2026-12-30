import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Search,
  UserCheck,
  UserRound,
  X,
} from "lucide-react";
import {
  departmentApi,
  employeeApi,
  locationApi,
  reportApi,
} from "@/lib/api-services";
import { ApiError } from "@/lib/api-client";
import type {
  AssignedReportEmployeeGroup,
  AssignedReportItem,
  AssignedReportStatusFilter,
  AssignedReportSummary,
  DepartmentItem,
  EmployeeItem,
  LocationItem,
  Pagination,
} from "@/lib/types";
import { TableEmptyState } from "@/app/components/ui/table-empty-state";
import { SearchableDropdown } from "@/app/components/ui/searchable-dropdown";
import { CardGridSkeleton } from "@/app/components/ui/shimmer";
import { cn } from "@/lib/utils";

const formatDateShort = (iso?: string | null) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const BADGE: Record<string, string> = {
  ISSUED: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800",
  OVERDUE: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800",
  RETURNED: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
};

const inputCls =
  "w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950 text-[#212529] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500";

export default function AssetAssignedReportPage() {
  const [view, setView] = useState<"all" | "by-employee">("all");
  const [statusFilter, setStatusFilter] = useState<AssignedReportStatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [locationId, setLocationId] = useState("");

  const [rows, setRows] = useState<Array<AssignedReportItem | AssignedReportEmployeeGroup>>([]);
  const [summary, setSummary] = useState<AssignedReportSummary>({
    total: 0,
    issued: 0,
    overdue: 0,
    returned: 0,
    totalAssignmentsCount: 0,
    employeesCount: 0,
  });
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pageSize: 20,
    totalItems: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);

  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);

  useEffect(() => {
    Promise.allSettled([
      employeeApi.list({ page: 1, pageSize: 100 }),
      departmentApi.list({ page: 1, pageSize: 100 }),
      locationApi.list({ page: 1, pageSize: 100 }),
    ]).then(([e, d, l]) => {
      if (e.status === "fulfilled") setEmployees(e.value.data || []);
      if (d.status === "fulfilled") setDepartments(d.value.data || []);
      if (l.status === "fulfilled") setLocations(l.value.data || []);
    });
  }, []);

  const fetchReport = useCallback(
    async (page = pagination.page) => {
      setLoading(true);
      try {
        const res = await reportApi.getAssetAssigned({
          page,
          pageSize: pagination.pageSize,
          view,
          status: statusFilter,
          search: search.trim() || undefined,
          employeeId: employeeId || undefined,
          departmentId: departmentId || undefined,
          locationId: locationId || undefined,
        });
        setRows(res.data || []);
        if (res.summary) setSummary(res.summary);
        if (res.pagination) setPagination(res.pagination);
      } catch (err) {
        toast.error(err instanceof ApiError ? err.message : "Failed to load report");
      } finally {
        setLoading(false);
      }
    },
    [view, statusFilter, search, employeeId, departmentId, locationId, pagination.page, pagination.pageSize]
  );

  useEffect(() => {
    const t = setTimeout(() => fetchReport(1), 250);
    return () => clearTimeout(t);
  }, [view, statusFilter, search, employeeId, departmentId, locationId]);

  const resetFilters = () => {
    setEmployeeId("");
    setDepartmentId("");
    setLocationId("");
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip (Dashboard-style cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {[
          { label: "Total Assignments", value: summary.total, icon: ClipboardList, cls: "text-sky-500" },
          { label: "Currently Issued", value: summary.issued, icon: UserCheck, cls: "text-primary-600" },
          { label: "Overdue", value: summary.overdue, icon: AlertTriangle, cls: "text-rose-500" },
          { label: "Returned", value: summary.returned, icon: CheckCircle2, cls: "text-emerald-600" },
        ].map((k) => (
          <div
            key={k.label}
            className="p-4 sm:p-5 rounded-2xl bg-white border border-[#e9ecef] shadow-xs hover:shadow-md hover:border-primary-200 transition-all flex flex-col justify-between min-h-[112px]"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs sm:text-[13px] font-medium text-[#495057] leading-snug">
                {k.label}
              </span>
              <k.icon size={18} className={cn("shrink-0", k.cls)} />
            </div>
            <p className={cn("text-xl sm:text-2xl font-bold tracking-tight mt-4", k.cls)}>
              {k.value}
            </p>
          </div>
        ))}
      </div>

      {/* Search + Inline Filters + View Toggle + Status Chips */}
      <div className="bg-white rounded-2xl border border-[#e9ecef] shadow-xs p-4 space-y-3.5">
        {/* Row 1: Search (same width as Insurance Master) + All 3 Dropdowns */}
        <div className="flex flex-col xl:flex-row xl:items-center gap-3">
          <div className="relative w-full md:w-80 shrink-0">
            <Search className="w-4 h-4 text-[#6c757d] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search employee, asset, tag, dept..."
              className={cn(inputCls, "pl-10")}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
            <SearchableDropdown
              placeholder="All Employees"
              value={employeeId}
              onValueChange={setEmployeeId}
              options={employees.map((e) => ({ value: e.id, label: e.name }))}
              allOption={{ value: "", label: "All Employees" }}
              showInitials={false}
            />
            <SearchableDropdown
              placeholder="All Departments"
              value={departmentId}
              onValueChange={setDepartmentId}
              options={departments.map((d) => ({ value: d.id, label: d.name }))}
              allOption={{ value: "", label: "All Departments" }}
              showInitials={false}
            />
            <div className="flex gap-2">
              <div className="flex-1 min-w-0">
                <SearchableDropdown
                  placeholder="All Locations"
                  value={locationId}
                  onValueChange={setLocationId}
                  options={locations.map((l) => ({ value: l.id, label: l.name }))}
                  allOption={{ value: "", label: "All Locations" }}
                  showInitials={false}
                />
              </div>
              {(employeeId || departmentId || locationId) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-2.5 rounded-xl border border-rose-200 text-rose-500 hover:bg-rose-50 cursor-pointer shrink-0"
                  title="Reset filters"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Row 2: View Switcher + Status Chips */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#f1f3f5]">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex w-fit items-center p-1 rounded-xl bg-[#f1f3f5] border border-[#e9ecef] shrink-0">
              <button
                type="button"
                onClick={() => setView("all")}
                className={cn(
                  "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors outline-none cursor-pointer whitespace-nowrap",
                  view === "all"
                    ? "bg-primary-600 text-white shadow-xs"
                    : "text-[#6c757d] hover:text-[#212529]"
                )}
              >
                All Assignments ({summary.totalAssignmentsCount})
              </button>
              <button
                type="button"
                onClick={() => setView("by-employee")}
                className={cn(
                  "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors outline-none cursor-pointer whitespace-nowrap",
                  view === "by-employee"
                    ? "bg-primary-600 text-white shadow-xs"
                    : "text-[#6c757d] hover:text-[#212529]"
                )}
              >
                By Employee ({summary.employeesCount})
              </button>
            </div>

            <div className="h-5 w-px bg-[#e9ecef] hidden sm:block" />

            <div className="flex items-center gap-2 flex-wrap">
              {(
                [
                  { value: "ALL", label: "All" },
                  { value: "ISSUED", label: "Currently Issued" },
                  { value: "OVERDUE", label: "Overdue" },
                  { value: "RETURNED", label: "Returned" },
                ] as const
              ).map((chip) => (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() => setStatusFilter(chip.value)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer",
                    statusFilter === chip.value
                      ? "bg-primary-600 text-white border-primary-600"
                      : chip.value === "OVERDUE"
                      ? "bg-rose-50/70 text-rose-600 border-rose-200 hover:bg-rose-50"
                      : "bg-[#f8f9fa] text-[#495057] border-[#e9ecef] hover:bg-slate-100"
                  )}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Report List */}
      {loading ? (
        <CardGridSkeleton
          count={view === "all" ? 6 : 4}
          columns={view === "all" ? 3 : 2}
          compact
        />
      ) : rows.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800">
          <TableEmptyState message="No assignment records match your filters." />
        </div>
      ) : view === "all" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {(rows as AssignedReportItem[]).map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-[#212529] dark:text-slate-100 truncate">
                    {item.asset?.name} ({item.asset?.assetCode})
                  </h3>
                  <p className="text-xs text-primary-600 font-medium mt-0.5">
                    Tag: {item.asset?.assetTag} · Qty: {item.quantity}
                  </p>
                </div>
                <span
                  className={cn(
                    "px-2.5 py-0.5 rounded-lg text-[10px] font-bold border shrink-0",
                    BADGE[item.reportStatus]
                  )}
                >
                  {item.reportStatus}
                </span>
              </div>

              <div className="rounded-xl bg-[#f8f9fa] dark:bg-slate-800/60 px-3 py-2 flex items-center gap-2 text-xs text-[#212529] dark:text-slate-200">
                <UserRound className="w-3.5 h-3.5 text-primary-600 shrink-0" />
                <span className="truncate font-medium">
                  {item.employee?.name}
                  {item.department?.name ? ` · ${item.department.name}` : ""}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#6c757d]">
                <span>Issued: {formatDateShort(item.assignedDate)}</span>
                <span>
                  {item.status === "RETURNED"
                    ? `Returned: ${formatDateShort(item.returnedAt)}`
                    : `Due: ${formatDateShort(item.dueDate)}`}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(rows as AssignedReportEmployeeGroup[]).map((group) => (
            <div
              key={group.employee.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 p-5 space-y-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
                  <UserRound className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-[#212529] dark:text-slate-100 truncate">
                    {group.employee.name}
                  </h3>
                  <p className="text-xs text-[#6c757d] truncate">
                    {group.department?.name ? `Dept: ${group.department.name} · ` : ""}
                    Total Assets: {group.totalAssets}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 text-xs font-bold">
                  {group.currentlyIssued} Currently Issued
                </span>
                {group.overdue > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-bold">
                    {group.overdue} Overdue
                  </span>
                )}
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold">
                  {group.returned} Returned
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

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
