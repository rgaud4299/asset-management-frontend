import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  History,
  Loader2,
  Pencil,
  Play,
  Plus,
  Repeat,
  Search,
  Trash2,
  Upload,
  UserRound,
  Wrench,
  X,
  XCircle,
} from "lucide-react";
import { assetApi, maintenanceApi, vendorApi } from "@/lib/api-services";
import { ApiError, getAssetUrl } from "@/lib/api-client";
import type {
  AssetItem,
  MaintenanceItem,
  MaintenancePriority,
  MaintenanceStatus,
  MaintenanceSummary,
  MaintenanceType,
  Pagination,
  ReminderBefore,
  RepeatSchedule,
  VendorItem,
} from "@/lib/types";
import { DeleteModal } from "@/app/components/ui/delete-modal";
import { TableEmptyState } from "@/app/components/ui/table-empty-state";
import { SearchableDropdown } from "@/app/components/ui/searchable-dropdown";
import { DatePicker } from "@/app/components/ui/date-picker";
import { CardGridSkeleton } from "@/app/components/ui/shimmer";
import { cn } from "@/lib/utils";

const TYPE_OPTIONS = [
  { value: "PREVENTIVE", label: "Preventive" },
  { value: "CORRECTIVE", label: "Corrective" },
  { value: "BREAKDOWN", label: "Breakdown" },
  { value: "INSPECTION", label: "Inspection" },
  { value: "CALIBRATION", label: "Calibration" },
  { value: "OTHER", label: "Other" },
];

const PRIORITY_OPTIONS = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
  { value: "CRITICAL", label: "Critical" },
];

const REPEAT_OPTIONS = [
  { value: "NEVER", label: "Never" },
  { value: "WEEKLY", label: "Weekly" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "QUARTERLY", label: "Quarterly" },
  { value: "HALF_YEARLY", label: "Half-Yearly" },
  { value: "YEARLY", label: "Yearly" },
];

const REMINDER_OPTIONS = [
  { value: "NONE", label: "No reminder" },
  { value: "SAME_DAY", label: "Same day" },
  { value: "ONE_DAY_BEFORE", label: "1 day before" },
  { value: "THREE_DAYS_BEFORE", label: "3 days before" },
  { value: "ONE_WEEK_BEFORE", label: "1 week before" },
];

const STATUS_OPTIONS = [
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

const STATUS_BADGE: Record<MaintenanceStatus, { label: string; cls: string }> = {
  SCHEDULED: {
    label: "Scheduled",
    cls: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800",
  },
  IN_PROGRESS: {
    label: "In Progress",
    cls: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800",
  },
  COMPLETED: {
    label: "Completed",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
  },
  CANCELLED: {
    label: "Cancelled",
    cls: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",
  },
};

const PRIORITY_BADGE: Record<MaintenancePriority, string> = {
  LOW: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  MEDIUM: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300",
  HIGH: "bg-orange-50 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300",
  CRITICAL: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300",
};

const labelOf = (opts: Array<{ value: string; label: string }>, v?: string) =>
  opts.find((o) => o.value === v)?.label || v || "—";

const formatINR = (val?: number | null) =>
  val !== null && val !== undefined
    ? `₹${Number(val).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`
    : "—";

const formatDateShort = (iso?: string | null) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const inputCls =
  "w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950 text-[#212529] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500";

export default function MaintenancePage() {
  const [activeTab, setActiveTab] = useState<"active" | "history">("active");
  const [statusFilter, setStatusFilter] = useState<"ALL" | MaintenanceStatus>("ALL");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [search, setSearch] = useState("");

  const [records, setRecords] = useState<MaintenanceItem[]>([]);
  const [summary, setSummary] = useState<MaintenanceSummary>({
    scheduledCount: 0,
    inProgressCount: 0,
    completedCount: 0,
    cancelledCount: 0,
    totalCost: 0,
  });
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pageSize: 12,
    totalItems: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);

  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [vendors, setVendors] = useState<VendorItem[]>([]);

  // Schedule Modal
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [assetId, setAssetId] = useState("");
  const [type, setType] = useState<MaintenanceType>("PREVENTIVE");
  const [priority, setPriority] = useState<MaintenancePriority>("MEDIUM");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [scheduledDate, setScheduledDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [repeatSchedule, setRepeatSchedule] = useState<RepeatSchedule>("NEVER");
  const [reminderBefore, setReminderBefore] =
    useState<ReminderBefore>("ONE_DAY_BEFORE");
  const [vendorId, setVendorId] = useState("");
  const [technicianVendor, setTechnicianVendor] = useState("");
  const [cost, setCost] = useState("");
  const [notes, setNotes] = useState("");
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const refInputRef = useRef<HTMLInputElement>(null);

  // Update Modal
  const [updateTarget, setUpdateTarget] = useState<MaintenanceItem | null>(null);
  const [updStatus, setUpdStatus] = useState<MaintenanceStatus>("IN_PROGRESS");
  const [updVendorId, setUpdVendorId] = useState("");
  const [updTechnician, setUpdTechnician] = useState("");
  const [updCost, setUpdCost] = useState("");
  const [updNotes, setUpdNotes] = useState("");
  const [updRefFile, setUpdRefFile] = useState<File | null>(null);
  const [updInvFile, setUpdInvFile] = useState<File | null>(null);
  const [savingUpdate, setSavingUpdate] = useState(false);
  const updRefInput = useRef<HTMLInputElement>(null);
  const updInvInput = useRef<HTMLInputElement>(null);

  // Quick status loading
  const [startingId, setStartingId] = useState<string | null>(null);

  // Delete Modal
  const [deleteTarget, setDeleteTarget] = useState<MaintenanceItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadRefs = useCallback(async () => {
    const [a, v] = await Promise.allSettled([
      assetApi.list({ page: 1, pageSize: 100 }),
      vendorApi.list({ page: 1, pageSize: 100 }),
    ]);
    if (a.status === "fulfilled") setAssets(a.value.data || []);
    if (v.status === "fulfilled") setVendors(v.value.data || []);
  }, []);

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  const fetchMaintenances = useCallback(
    async (page = pagination.page) => {
      setLoading(true);
      try {
        const res = await maintenanceApi.list({
          page,
          pageSize: pagination.pageSize,
          tab: statusFilter === "ALL" ? activeTab : undefined,
          status: statusFilter === "ALL" ? undefined : statusFilter,
          priority: (priorityFilter || undefined) as
            | MaintenancePriority
            | undefined,
          search: search.trim() || undefined,
        });
        setRecords(res.data || []);
        if (res.summary) setSummary(res.summary);
        if (res.pagination) setPagination(res.pagination);
      } catch (err) {
        toast.error(
          err instanceof ApiError
            ? err.message
            : "Failed to load maintenance records"
        );
      } finally {
        setLoading(false);
      }
    },
    [activeTab, statusFilter, priorityFilter, search, pagination.page, pagination.pageSize]
  );

  useEffect(() => {
    const t = setTimeout(() => fetchMaintenances(1), 250);
    return () => clearTimeout(t);
  }, [activeTab, statusFilter, priorityFilter, search]);

  const assetOptions = useMemo(
    () =>
      assets.map((a) => ({
        value: a.id,
        label: `${a.name} · ${a.assetTag}`,
      })),
    [assets]
  );

  const vendorOptions = useMemo(
    () =>
      vendors.map((v) => ({
        value: v.id,
        label: `${v.name} (${v.code})`,
      })),
    [vendors]
  );

  const openScheduleModal = () => {
    setAssetId("");
    setType("PREVENTIVE");
    setPriority("MEDIUM");
    setTitle("");
    setDescription("");
    setScheduledDate(new Date().toISOString().slice(0, 10));
    setRepeatSchedule("NEVER");
    setReminderBefore("ONE_DAY_BEFORE");
    setVendorId("");
    setTechnicianVendor("");
    setCost("");
    setNotes("");
    setReferenceFile(null);
    setIsScheduleOpen(true);
  };

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetId) return toast.error("Please select an asset");
    if (!title.trim() || title.trim().length < 2) {
      return toast.error("Maintenance title must be at least 2 characters");
    }
    if (!scheduledDate) return toast.error("Please select a scheduled date");

    setSavingSchedule(true);
    try {
      const res = await maintenanceApi.create({
        assetId,
        type,
        priority,
        title: title.trim(),
        description: description.trim() || undefined,
        scheduledDate,
        repeatSchedule,
        reminderBefore,
        vendorId: vendorId || undefined,
        technicianVendor: technicianVendor.trim() || undefined,
        cost: cost !== "" ? Number(cost) : undefined,
        notes: notes.trim() || undefined,
        status: "SCHEDULED",
      });

      if (referenceFile) {
        try {
          await maintenanceApi.uploadReference(res.data.id, referenceFile);
        } catch (err) {
          toast.error(
            err instanceof ApiError
              ? `Scheduled, but reference upload failed: ${err.message}`
              : "Scheduled, but reference upload failed"
          );
        }
      }

      toast.success("Maintenance scheduled successfully");
      setIsScheduleOpen(false);
      setActiveTab("active");
      setStatusFilter("ALL");
      await fetchMaintenances(1);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to schedule maintenance"
      );
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleStartWork = async (rec: MaintenanceItem) => {
    setStartingId(rec.id);
    try {
      await maintenanceApi.updateStatus(rec.id, { status: "IN_PROGRESS" });
      toast.success(`Started work on "${rec.title}"`);
      await fetchMaintenances(pagination.page);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to start maintenance"
      );
    } finally {
      setStartingId(null);
    }
  };

  const openUpdateModal = (rec: MaintenanceItem) => {
    setUpdateTarget(rec);
    setUpdStatus(rec.status === "SCHEDULED" ? "IN_PROGRESS" : rec.status);
    setUpdVendorId(rec.vendorId || "");
    setUpdTechnician(rec.technicianVendor || "");
    setUpdCost(rec.cost !== null && rec.cost !== undefined ? String(rec.cost) : "");
    setUpdNotes(rec.notes || "");
    setUpdRefFile(null);
    setUpdInvFile(null);
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updateTarget) return;

    setSavingUpdate(true);
    try {
      await maintenanceApi.update(updateTarget.id, {
        vendorId: updVendorId || null,
        technicianVendor: updTechnician.trim() || null,
        cost: updCost !== "" ? Number(updCost) : null,
        notes: updNotes.trim() || null,
      });

      if (updStatus !== updateTarget.status) {
        const res = await maintenanceApi.updateStatus(updateTarget.id, {
          status: updStatus,
          cost: updCost !== "" ? Number(updCost) : undefined,
          notes: updNotes.trim() || undefined,
        });
        if (res.data.nextScheduled) {
          toast.success(
            `Completed! Next recurring task scheduled for ${formatDateShort(
              res.data.nextScheduled.scheduledDate
            )}`
          );
        } else {
          toast.success("Maintenance updated");
        }
      } else {
        toast.success("Maintenance updated");
      }

      if (updRefFile) {
        await maintenanceApi.uploadReference(updateTarget.id, updRefFile);
      }
      if (updInvFile) {
        await maintenanceApi.uploadInvoice(updateTarget.id, updInvFile);
      }

      setUpdateTarget(null);
      await fetchMaintenances(pagination.page);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to update maintenance"
      );
    } finally {
      setSavingUpdate(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await maintenanceApi.remove(deleteTarget.id);
      toast.success("Maintenance record deleted");
      setDeleteTarget(null);
      await fetchMaintenances(pagination.page);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to delete record"
      );
    } finally {
      setDeleting(false);
    }
  };

  const activeChips: Array<{ value: "ALL" | MaintenanceStatus; label: string }> =
    activeTab === "active"
      ? [
          { value: "ALL", label: "All Active" },
          { value: "SCHEDULED", label: "Scheduled" },
          { value: "IN_PROGRESS", label: "In Progress" },
        ]
      : [
          { value: "ALL", label: "All History" },
          { value: "COMPLETED", label: "Completed" },
          { value: "CANCELLED", label: "Cancelled" },
        ];

  return (
    <div className="space-y-5">
      {/* Maintenance Dashboard Summary Card (Dashboard-style) */}
      <div className="rounded-2xl bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 p-4 sm:p-5 text-white shadow-lg shadow-primary-900/20 relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/15 flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-white">
                Maintenance Dashboard
              </p>
              <p className="text-xs text-white/85 mt-0.5 truncate">
                Active servicing, work logs, recurring schedules &amp; cost summary
              </p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[10px] font-bold uppercase tracking-wider text-white shrink-0">
            {summary.scheduledCount +
              summary.inProgressCount +
              summary.completedCount +
              summary.cancelledCount}{" "}
            Records
          </span>
        </div>

        <div className="relative z-10 mt-3.5">
          <p className="text-2xl sm:text-3xl font-bold tracking-tight">
            {formatINR(summary.totalCost)}
          </p>
          <p className="text-xs text-white/80 mt-0.5">
            Total servicing cost &bull; Live summary
          </p>
        </div>
      </div>

      {/* Maintenance KPI Cards (outside banner, Dashboard-style) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
        {[
          {
            label: "Scheduled",
            value: summary.scheduledCount,
            icon: Calendar,
            cls: "text-sky-600",
          },
          {
            label: "In Progress",
            value: summary.inProgressCount,
            icon: Wrench,
            cls: "text-amber-500",
          },
          {
            label: "Completed",
            value: summary.completedCount,
            icon: CheckCircle2,
            cls: "text-emerald-600",
          },
          {
            label: "Cancelled",
            value: summary.cancelledCount,
            icon: XCircle,
            cls: "text-slate-500",
          },
        ].map((card) => (
          <div
            key={card.label}
            className="px-4 py-3.5 rounded-2xl bg-white border border-[#e9ecef] shadow-xs hover:shadow-md hover:border-primary-200 transition-all flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-[13px] font-medium text-[#495057] leading-snug">
                {card.label}
              </span>
              <card.icon size={17} className={cn("shrink-0", card.cls)} />
            </div>
            <p className={cn("text-xl sm:text-2xl font-bold tracking-tight mt-2", card.cls)}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Unified Toolbar */}
      <div className="bg-white rounded-2xl border border-[#e9ecef] p-4 space-y-3.5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-[#6c757d] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search asset, title, vendor..."
              className={cn(inputCls, "pl-10")}
            />
          </div>

          <div className="w-full md:w-52 shrink-0">
            <SearchableDropdown
              placeholder="All Priorities"
              value={priorityFilter}
              onValueChange={setPriorityFilter}
              options={PRIORITY_OPTIONS}
              allOption={{ value: "", label: "All Priorities" }}
              showInitials={false}
              isClearable
            />
          </div>

          <button
            type="button"
            onClick={openScheduleModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap md:ml-auto"
          >
            <CalendarClock className="w-4 h-4" />
            Schedule Maintenance
          </button>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-2.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="inline-flex w-fit items-center p-1 rounded-xl bg-[#f1f3f5] border border-[#e9ecef] shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("active");
                  setStatusFilter("ALL");
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary-500/30 cursor-pointer whitespace-nowrap",
                  activeTab === "active"
                    ? "bg-primary-600 text-white shadow-xs"
                    : "text-[#6c757d] hover:text-[#212529]"
                )}
              >
                <Wrench className="w-3.5 h-3.5" />
                Active Servicing
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("history");
                  setStatusFilter("ALL");
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary-500/30 cursor-pointer whitespace-nowrap",
                  activeTab === "history"
                    ? "bg-primary-600 text-white shadow-xs"
                    : "text-[#6c757d] hover:text-[#212529]"
                )}
              >
                <History className="w-3.5 h-3.5" />
                History
              </button>
            </div>

            <div className="h-5 w-px bg-[#e9ecef] hidden sm:block" />

            <div className="flex items-center gap-2 flex-wrap">
              {activeChips.map((chip) => {
                const active = statusFilter === chip.value;
                return (
                  <button
                    key={chip.value}
                    type="button"
                    onClick={() => setStatusFilter(chip.value)}
                    className={cn(
                      "px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer",
                      active
                        ? "bg-primary-600 text-white border-primary-600"
                        : "bg-[#f8f9fa] text-[#495057] border-[#e9ecef] hover:bg-slate-100"
                    )}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>
          <span className="text-xs font-medium text-[#6c757d]">
            {pagination.totalItems} records
          </span>
        </div>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <CardGridSkeleton count={6} columns={3} />
      ) : records.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800">
          <TableEmptyState
            message={
              activeTab === "active"
                ? "No active or scheduled maintenance."
                : "No servicing history yet."
            }
            description="Schedule preventive or breakdown servicing to track work progress, costs, and invoices."
            action={
              activeTab === "active" ? (
                <button
                  type="button"
                  onClick={openScheduleModal}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 text-white text-sm font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Schedule Maintenance
                </button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {records.map((rec) => {
            const st = STATUS_BADGE[rec.status];
            return (
              <div
                key={rec.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 p-5 flex flex-col gap-3.5 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-primary-600 dark:text-blue-300 flex items-center justify-center shrink-0">
                      <Wrench className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-[#212529] dark:text-slate-100 truncate">
                        {rec.title}
                      </h3>
                      <p className="text-xs text-[#6c757d] dark:text-slate-400 truncate mt-0.5">
                        {rec.asset
                          ? `${rec.asset.name} · ${rec.asset.assetTag}`
                          : "Unknown asset"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openUpdateModal(rec)}
                      className="p-1.5 rounded-lg text-[#495057] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      title="Update maintenance"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(rec)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      title="Delete maintenance"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Badges */}
                <div className="flex flex-wrap gap-1.5">
                  <span
                    className={cn(
                      "px-2.5 py-0.5 rounded-full text-[11px] font-semibold border",
                      st.cls
                    )}
                  >
                    {st.label}
                  </span>
                  <span
                    className={cn(
                      "px-2.5 py-0.5 rounded-full text-[11px] font-semibold",
                      PRIORITY_BADGE[rec.priority]
                    )}
                  >
                    {labelOf(PRIORITY_OPTIONS, rec.priority)}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#f8f9fa] dark:bg-slate-800 text-[#495057] dark:text-slate-300 border border-[#e9ecef] dark:border-slate-700">
                    {labelOf(TYPE_OPTIONS, rec.type)}
                  </span>
                  {rec.repeatSchedule !== "NEVER" && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300">
                      <Repeat className="w-3 h-3" />
                      {labelOf(REPEAT_OPTIONS, rec.repeatSchedule)}
                    </span>
                  )}
                </div>

                {/* Meta */}
                <div className="space-y-1.5 text-xs text-[#6c757d] dark:text-slate-400">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      Scheduled {formatDateShort(rec.scheduledDate)}
                    </span>
                    <span className="font-bold text-[#212529] dark:text-slate-100">
                      {formatINR(rec.cost)}
                    </span>
                  </div>
                  {(rec.technicianVendor || rec.vendor?.name) && (
                    <p className="inline-flex items-center gap-1.5">
                      <UserRound className="w-3.5 h-3.5" />
                      {rec.technicianVendor || rec.vendor?.name}
                    </p>
                  )}
                  {rec.description && (
                    <p className="text-[#495057] dark:text-slate-300 line-clamp-2">
                      {rec.description}
                    </p>
                  )}
                </div>

                {/* Attachments */}
                {(rec.referenceUrl || rec.invoiceUrl) && (
                  <div className="flex flex-wrap gap-2">
                    {rec.referenceUrl && (
                      <a
                        href={getAssetUrl(rec.referenceUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#f8f9fa] dark:bg-slate-800 border border-[#e9ecef] dark:border-slate-700 text-[11px] font-medium text-primary-600 hover:underline"
                      >
                        <FileText className="w-3 h-3" />
                        Reference
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                    {rec.invoiceUrl && (
                      <a
                        href={getAssetUrl(rec.invoiceUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:underline"
                      >
                        <FileText className="w-3 h-3" />
                        Invoice
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </div>
                )}

                {/* Action Button */}
                {rec.status === "SCHEDULED" && (
                  <button
                    type="button"
                    disabled={startingId === rec.id}
                    onClick={() => handleStartWork(rec)}
                    className="mt-auto w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-primary-600/25 bg-blue-50/70 hover:bg-blue-100/80 dark:bg-blue-950/40 dark:hover:bg-blue-950/70 text-primary-600 dark:text-blue-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {startingId === rec.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    Start work
                  </button>
                )}
                {rec.status === "IN_PROGRESS" && (
                  <button
                    type="button"
                    onClick={() => openUpdateModal(rec)}
                    className="mt-auto w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Update / Complete work
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 px-4 py-3">
          <p className="text-xs text-[#6c757d]">
            Page {pagination.page} of {pagination.totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => fetchMaintenances(pagination.page - 1)}
              className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-700 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => fetchMaintenances(pagination.page + 1)}
              className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-700 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Schedule Maintenance Modal */}
      {isScheduleOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-primary-800 to-primary-600 text-white px-5 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <CalendarClock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-base leading-tight">
                    Schedule Maintenance
                  </h2>
                  <p className="text-xs text-white/85">
                    Plan the service, repeat schedule, vendor and reference
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsScheduleOpen(false)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleScheduleSubmit}
              className="flex-1 overflow-y-auto p-5 space-y-4"
            >
              <div>
                <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                  Choose an Asset *
                </label>
                <SearchableDropdown
                  value={assetId}
                  onValueChange={setAssetId}
                  options={assetOptions}
                  placeholder="Select an asset"
                  showInitials={false}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    Type
                  </label>
                  <SearchableDropdown
                    value={type}
                    onValueChange={(v) =>
                      setType((v || "PREVENTIVE") as MaintenanceType)
                    }
                    options={TYPE_OPTIONS}
                    showInitials={false}
                    isClearable={false}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    Priority
                  </label>
                  <SearchableDropdown
                    value={priority}
                    onValueChange={(v) =>
                      setPriority((v || "MEDIUM") as MaintenancePriority)
                    }
                    options={PRIORITY_OPTIONS}
                    showInitials={false}
                    isClearable={false}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                  Maintenance Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Routine Laptop Service / AC Filter Cleaning"
                  className={inputCls}
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                  Issue Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the issue or servicing checklist..."
                  className={cn(inputCls, "resize-none")}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    Scheduled Date *
                  </label>
                  <DatePicker
                    value={scheduledDate}
                    onChange={setScheduledDate}
                    placeholder="Select date"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    Repeat Schedule
                  </label>
                  <SearchableDropdown
                    value={repeatSchedule}
                    onValueChange={(v) =>
                      setRepeatSchedule((v || "NEVER") as RepeatSchedule)
                    }
                    options={REPEAT_OPTIONS}
                    showInitials={false}
                    isClearable={false}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    In-app Reminder
                  </label>
                  <SearchableDropdown
                    value={reminderBefore}
                    onValueChange={(v) =>
                      setReminderBefore(
                        (v || "ONE_DAY_BEFORE") as ReminderBefore
                      )
                    }
                    options={REMINDER_OPTIONS}
                    showInitials={false}
                    isClearable={false}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    Vendor (Optional)
                  </label>
                  <SearchableDropdown
                    value={vendorId}
                    onValueChange={(v) => {
                      setVendorId(v);
                      const found = vendors.find((x) => x.id === v);
                      if (found && !technicianVendor) {
                        setTechnicianVendor(found.name);
                      }
                    }}
                    options={vendorOptions}
                    placeholder="Select vendor"
                    showInitials={false}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    Technician / Vendor Name
                  </label>
                  <input
                    type="text"
                    value={technicianVendor}
                    onChange={(e) => setTechnicianVendor(e.target.value)}
                    placeholder="Technician or vendor name"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    Estimated Cost (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                    placeholder="1500"
                    className={inputCls}
                  />
                </div>
              </div>

              {/* Reference upload */}
              <div>
                <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                  Add a Reference (Photo / Quotation / Document)
                </label>
                <input
                  ref={refInputRef}
                  type="file"
                  accept="application/pdf,image/*"
                  className="hidden"
                  onChange={(e) => setReferenceFile(e.target.files?.[0] || null)}
                />
                {referenceFile ? (
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 text-xs">
                    <span className="truncate font-medium text-emerald-800">
                      {referenceFile.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setReferenceFile(null);
                        if (refInputRef.current) refInputRef.current.value = "";
                      }}
                      className="text-rose-500 p-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => refInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 border-dashed border-[#cbd5e1] dark:border-slate-700 hover:border-primary-400 text-xs font-semibold text-[#495057] dark:text-slate-300 cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-primary-600" />
                    Upload Photo / Quotation / Document
                  </button>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Extra instructions..."
                  className={cn(inputCls, "resize-none")}
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#e9ecef] dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsScheduleOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#e9ecef] dark:border-slate-700 text-sm font-semibold text-[#495057] dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSchedule}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {savingSchedule && <Loader2 className="w-4 h-4 animate-spin" />}
                  Create Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Maintenance Modal */}
      {updateTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-primary-800 to-primary-600 text-white px-5 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-base leading-tight">
                    Update Maintenance
                  </h2>
                  <p className="text-xs text-white/85">
                    Update progress, status, invoice and work notes
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUpdateTarget(null)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleUpdateSubmit}
              className="flex-1 overflow-y-auto p-5 space-y-4"
            >
              {/* Summary banner */}
              <div className="rounded-xl bg-[#f8f9fa] dark:bg-slate-800/60 border border-[#e9ecef] dark:border-slate-700 p-3.5">
                <p className="font-bold text-sm text-[#212529] dark:text-slate-100">
                  {updateTarget.title}
                </p>
                <p className="text-xs text-[#6c757d] dark:text-slate-400 mt-0.5">
                  {updateTarget.asset?.name} · {updateTarget.asset?.assetTag}
                </p>
                <p className="text-[11px] text-[#6c757d] dark:text-slate-400 mt-1">
                  {labelOf(TYPE_OPTIONS, updateTarget.type)} ·{" "}
                  {labelOf(PRIORITY_OPTIONS, updateTarget.priority)} priority ·{" "}
                  {formatDateShort(updateTarget.scheduledDate)}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    Work Status
                  </label>
                  <SearchableDropdown
                    value={updStatus}
                    onValueChange={(v) =>
                      setUpdStatus((v || updateTarget.status) as MaintenanceStatus)
                    }
                    options={STATUS_OPTIONS}
                    showInitials={false}
                    isClearable={false}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    Servicing Cost (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={updCost}
                    onChange={(e) => setUpdCost(e.target.value)}
                    placeholder="1800"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    Vendor (Optional)
                  </label>
                  <SearchableDropdown
                    value={updVendorId}
                    onValueChange={(v) => {
                      setUpdVendorId(v);
                      const found = vendors.find((x) => x.id === v);
                      if (found) setUpdTechnician(found.name);
                    }}
                    options={vendorOptions}
                    placeholder="Select vendor"
                    showInitials={false}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    Technician / Vendor
                  </label>
                  <input
                    type="text"
                    value={updTechnician}
                    onChange={(e) => setUpdTechnician(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              {/* Reference & Invoice Uploads */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    Photo / Document Attachment
                  </label>
                  <input
                    ref={updRefInput}
                    type="file"
                    accept="application/pdf,image/*"
                    className="hidden"
                    onChange={(e) => setUpdRefFile(e.target.files?.[0] || null)}
                  />
                  <button
                    type="button"
                    onClick={() => updRefInput.current?.click()}
                    className="w-full px-3 py-2.5 rounded-xl border border-dashed border-[#cbd5e1] dark:border-slate-700 text-xs font-semibold text-[#495057] dark:text-slate-300 hover:border-primary-400 truncate cursor-pointer"
                  >
                    {updRefFile
                      ? updRefFile.name
                      : updateTarget.referenceUrl
                      ? "Replace Reference"
                      : "Upload Reference"}
                  </button>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    Maintenance Invoice
                  </label>
                  <input
                    ref={updInvInput}
                    type="file"
                    accept="application/pdf,image/*"
                    className="hidden"
                    onChange={(e) => setUpdInvFile(e.target.files?.[0] || null)}
                  />
                  <button
                    type="button"
                    onClick={() => updInvInput.current?.click()}
                    className="w-full px-3 py-2.5 rounded-xl border border-dashed border-[#cbd5e1] dark:border-slate-700 text-xs font-semibold text-[#495057] dark:text-slate-300 hover:border-primary-400 truncate cursor-pointer"
                  >
                    {updInvFile
                      ? updInvFile.name
                      : updateTarget.invoiceUrl
                      ? "Replace Invoice"
                      : "Upload Invoice"}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={updNotes}
                  onChange={(e) => setUpdNotes(e.target.value)}
                  placeholder="Work remarks..."
                  className={cn(inputCls, "resize-none")}
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#e9ecef] dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setUpdateTarget(null)}
                  className="px-4 py-2.5 rounded-xl border border-[#e9ecef] dark:border-slate-700 text-sm font-semibold text-[#495057] dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingUpdate}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {savingUpdate && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        toggle={() => !deleting && setDeleteTarget(null)}
        title="Delete Maintenance Record"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"?`
            : ""
        }
        confirmText="Delete"
        isLoading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
