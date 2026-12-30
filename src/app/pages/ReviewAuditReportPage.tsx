import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Search,
  Wrench,
} from "lucide-react";
import { categoryApi, locationApi, reportApi } from "@/lib/api-services";
import { ApiError } from "@/lib/api-client";
import type {
  Category,
  LocationItem,
  Pagination,
  ReviewAuditSummary,
  ReviewScheduleItem,
  ReviewStatus,
} from "@/lib/types";
import { TableEmptyState } from "@/app/components/ui/table-empty-state";
import { SearchableDropdown } from "@/app/components/ui/searchable-dropdown";
import { CardGridSkeleton } from "@/app/components/ui/shimmer";
import { cn } from "@/lib/utils";

const TYPE_LABEL: Record<string, string> = {
  ROUTINE_REVIEW: "Routine Review",
  ANNUAL_AUDIT: "Annual Audit",
  QUARTERLY_CHECK: "Quarterly Check",
  PHYSICAL_VERIFICATION: "Physical Verification",
  COMPLIANCE_AUDIT: "Compliance Audit",
  CONDITION_ASSESSMENT: "Condition Assessment",
  OTHER: "Other",
};

const OUTCOME_LABEL: Record<string, string> = {
  PASSED: "Passed",
  NEEDS_MAINTENANCE: "Needs Maintenance",
  DAMAGED: "Damaged",
  MISSING: "Missing",
};

const STATUS_STYLE: Record<ReviewStatus, string> = {
  SCHEDULED: "bg-sky-50 text-sky-700 border-sky-200",
  IN_PROGRESS: "bg-amber-50 text-amber-700 border-amber-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CANCELLED: "bg-slate-100 text-slate-600 border-slate-200",
};

const STATUS_OPTIONS = [
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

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

const inputCls =
  "w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950 text-[#212529] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500";

export default function ReviewAuditReportPage() {
  const [audits, setAudits] = useState<ReviewScheduleItem[]>([]);
  const [summary, setSummary] = useState<ReviewAuditSummary>({
    totalAudits: 0,
    completed: 0,
    pending: 0,
    maintenance: 0,
  });
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pageSize: 20,
    totalItems: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [locationId, setLocationId] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    Promise.allSettled([
      locationApi.list({ page: 1, pageSize: 100 }),
      categoryApi.list({ page: 1, pageSize: 100 }),
    ]).then(([l, c]) => {
      if (l.status === "fulfilled") setLocations(l.value.data || []);
      if (c.status === "fulfilled") setCategories(c.value.data || []);
    });
  }, []);

  const fetchReport = useCallback(
    async (page = pagination.page) => {
      setLoading(true);
      try {
        const res = await reportApi.getReviewAudit({
          page,
          pageSize: pagination.pageSize,
          search: search.trim() || undefined,
          status: (statusFilter || undefined) as ReviewStatus | undefined,
          locationId: locationId || undefined,
          categoryId: categoryId || undefined,
        });
        setAudits(res.data || []);
        if (res.summary) setSummary(res.summary);
        if (res.pagination) setPagination(res.pagination);
      } catch (err) {
        toast.error(err instanceof ApiError ? err.message : "Failed to load audit report");
      } finally {
        setLoading(false);
      }
    },
    [search, statusFilter, locationId, categoryId, pagination.page, pagination.pageSize]
  );

  useEffect(() => {
    const t = setTimeout(() => fetchReport(1), 250);
    return () => clearTimeout(t);
  }, [search, statusFilter, locationId, categoryId]);

  return (
    <div className="space-y-5">
      {/* KPI Cards (Dashboard-style) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {[
          { label: "Total Audits", value: summary.totalAudits, icon: ClipboardCheck, cls: "text-primary-600" },
          { label: "Completed", value: summary.completed, icon: CheckCircle2, cls: "text-emerald-600" },
          { label: "Pending", value: summary.pending, icon: Clock, cls: "text-amber-500" },
          { label: "Maintenance", value: summary.maintenance, icon: Wrench, cls: "text-rose-500" },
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
      <div className="bg-white rounded-2xl border border-[#e9ecef] shadow-xs p-4 flex flex-col xl:flex-row xl:items-center gap-3">
        <div className="relative w-full md:w-80 shrink-0">
          <Search className="w-4 h-4 text-[#6c757d] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, title, auditor..."
            className={cn(inputCls, "pl-10")}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
          <SearchableDropdown
            placeholder="All Statuses"
            value={statusFilter}
            onValueChange={setStatusFilter}
          options={STATUS_OPTIONS}
          allOption={{ value: "", label: "All Statuses" }}
          showInitials={false}
        />
        <SearchableDropdown
          placeholder="All Locations"
          value={locationId}
          onValueChange={setLocationId}
          options={locations.map((l) => ({ value: l.id, label: l.name }))}
          allOption={{ value: "", label: "All Locations" }}
          showInitials={false}
        />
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

      {/* Audit List */}
      {loading ? (
        <CardGridSkeleton count={6} columns={3} compact />
      ) : audits.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800">
          <TableEmptyState message="No review & audit records found." />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {audits.map((a) => (
            <div
              key={a.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-indigo-50 text-primary-600 dark:bg-indigo-950/50 dark:text-indigo-300">
                  {a.reviewCode}
                </span>
                <span
                  className={cn(
                    "px-2.5 py-0.5 rounded-full text-[11px] font-bold border",
                    STATUS_STYLE[a.status]
                  )}
                >
                  {a.status}
                </span>
              </div>

              <div>
                <h3 className="font-bold text-[#212529] dark:text-slate-100">
                  {a.title}
                </h3>
                <p className="text-xs text-[#6c757d] mt-1">
                  Type: {TYPE_LABEL[a.reviewType] || a.reviewType}
                  {a.auditorName ? ` · Auditor: ${a.auditorName}` : ""}
                </p>
              </div>

              <div className="pt-2.5 border-t border-[#e9ecef] dark:border-slate-800 flex items-center justify-between text-xs text-[#6c757d]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  Review: {formatDateShort(a.completedAt || a.startDate)}
                </span>
                {a.auditOutcome && (
                  <span className="font-semibold text-[#212529] dark:text-slate-200">
                    {OUTCOME_LABEL[a.auditOutcome] || a.auditOutcome}
                  </span>
                )}
              </div>

              {a.findings && (
                <p className="text-xs text-[#495057] dark:text-slate-300 line-clamp-2">
                  {a.findings}
                </p>
              )}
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
