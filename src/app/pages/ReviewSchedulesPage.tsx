import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  Loader2,
  MapPin,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import {
  assetApi,
  categoryApi,
  employeeApi,
  locationApi,
  reviewScheduleApi,
  subcategoryApi,
} from "@/lib/api-services";
import { ApiError, getAssetUrl } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import type {
  AssetItem,
  AuditOutcome,
  Category,
  EmployeeItem,
  LocationItem,
  Pagination,
  ReviewScheduleItem,
  ReviewStatus,
  ReviewSummary,
  ReviewType,
  Subcategory,
} from "@/lib/types";
import { DeleteModal } from "@/app/components/ui/delete-modal";
import { TableEmptyState } from "@/app/components/ui/table-empty-state";
import { SearchableDropdown } from "@/app/components/ui/searchable-dropdown";
import { DatePicker } from "@/app/components/ui/date-picker";
import { cn } from "@/lib/utils";

const REVIEW_TYPE_OPTIONS = [
  { value: "ROUTINE_REVIEW", label: "Routine Review" },
  { value: "ANNUAL_AUDIT", label: "Annual Audit" },
  { value: "QUARTERLY_CHECK", label: "Quarterly Check" },
  { value: "PHYSICAL_VERIFICATION", label: "Physical Verification" },
  { value: "COMPLIANCE_AUDIT", label: "Compliance Audit" },
  { value: "CONDITION_ASSESSMENT", label: "Condition Assessment" },
  { value: "OTHER", label: "Other" },
];

const STATUS_OPTIONS = [
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

const OUTCOME_OPTIONS = [
  { value: "PASSED", label: "Passed / Good" },
  { value: "NEEDS_MAINTENANCE", label: "Needs Maintenance" },
  { value: "DAMAGED", label: "Damaged" },
  { value: "MISSING", label: "Missing" },
];

const STATUS_STYLE: Record<ReviewStatus, { label: string; cls: string }> = {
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

const labelOf = (opts: Array<{ value: string; label: string }>, v?: string | null) =>
  opts.find((o) => o.value === v)?.label || v || "—";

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

export default function ReviewSchedulesPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<ReviewScheduleItem[]>([]);
  const [summary, setSummary] = useState<ReviewSummary>({
    total: 0,
    scheduledCount: 0,
    inProgressCount: 0,
    completedCount: 0,
    cancelledCount: 0,
  });
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pageSize: 12,
    totalItems: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | ReviewStatus>("ALL");

  // Reference lists
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);

  // Create / Edit modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<ReviewScheduleItem | null>(null);
  const [reviewCode, setReviewCode] = useState("");
  const [title, setTitle] = useState("");
  const [reviewType, setReviewType] = useState<ReviewType>("ROUTINE_REVIEW");
  const [categoryId, setCategoryId] = useState("");
  const [subcategoryId, setSubcategoryId] = useState("");
  const [assetId, setAssetId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [building, setBuilding] = useState("");
  const [floor, setFloor] = useState("");
  const [room, setRoom] = useState("");
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState("");
  const [createdByName, setCreatedByName] = useState("");
  const [reviewerId, setReviewerId] = useState("");
  const [auditorName, setAuditorName] = useState("");
  const [instructions, setInstructions] = useState("");
  const [attachFile, setAttachFile] = useState<File | null>(null);
  const [existingAttachUrl, setExistingAttachUrl] = useState<string | null>(null);
  const [removeAttach, setRemoveAttach] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Complete / Status modal
  const [statusTarget, setStatusTarget] = useState<ReviewScheduleItem | null>(null);
  const [nextStatus, setNextStatus] = useState<ReviewStatus>("COMPLETED");
  const [auditOutcome, setAuditOutcome] = useState<AuditOutcome>("PASSED");
  const [findings, setFindings] = useState("");
  const [statusAuditor, setStatusAuditor] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<ReviewScheduleItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadRefs = useCallback(async () => {
    const [c, s, a, l, e] = await Promise.allSettled([
      categoryApi.list({ page: 1, pageSize: 100 }),
      subcategoryApi.list({ page: 1, pageSize: 100 }),
      assetApi.list({ page: 1, pageSize: 100 }),
      locationApi.list({ page: 1, pageSize: 100 }),
      employeeApi.list({ page: 1, pageSize: 100 }),
    ]);
    if (c.status === "fulfilled") setCategories(c.value.data || []);
    if (s.status === "fulfilled") setSubcategories(s.value.data || []);
    if (a.status === "fulfilled") setAssets(a.value.data || []);
    if (l.status === "fulfilled") setLocations(l.value.data || []);
    if (e.status === "fulfilled") setEmployees(e.value.data || []);
  }, []);

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  const fetchSchedules = useCallback(
    async (page = pagination.page) => {
      setLoading(true);
      try {
        const res = await reviewScheduleApi.list({
          page,
          pageSize: pagination.pageSize,
          search: search.trim() || undefined,
          status: statusFilter === "ALL" ? undefined : statusFilter,
        });
        setItems(res.data || []);
        if (res.summary) setSummary(res.summary);
        if (res.pagination) setPagination(res.pagination);
      } catch (err) {
        toast.error(
          err instanceof ApiError ? err.message : "Failed to load review schedules"
        );
      } finally {
        setLoading(false);
      }
    },
    [pagination.page, pagination.pageSize, search, statusFilter]
  );

  useEffect(() => {
    const t = setTimeout(() => fetchSchedules(1), 250);
    return () => clearTimeout(t);
  }, [search, statusFilter]);

  const filteredSubs = useMemo(
    () =>
      categoryId
        ? subcategories.filter((s) => s.categoryId === categoryId)
        : subcategories,
    [subcategories, categoryId]
  );

  const filteredAssets = useMemo(() => {
    return assets.filter((a) => {
      if (categoryId && a.categoryId !== categoryId) return false;
      if (subcategoryId && a.subcategoryId !== subcategoryId) return false;
      return true;
    });
  }, [assets, categoryId, subcategoryId]);

  const selectedLocation = useMemo(
    () => locations.find((l) => l.id === locationId) || null,
    [locations, locationId]
  );

  const buildingOptions = useMemo(
    () =>
      (selectedLocation?.buildings || []).map((b) => ({
        value: b.name,
        label: b.name,
      })),
    [selectedLocation]
  );

  const floorOptions = useMemo(() => {
    const b = (selectedLocation?.buildings || []).find((x) => x.name === building);
    return (b?.floors || []).map((f) => ({ value: f.name, label: f.name }));
  }, [selectedLocation, building]);

  const roomOptions = useMemo(() => {
    const b = (selectedLocation?.buildings || []).find((x) => x.name === building);
    const f = (b?.floors || []).find((x) => x.name === floor);
    return (f?.rooms || []).map((r) => ({ value: r, label: r }));
  }, [selectedLocation, building, floor]);

  const openCreateModal = async () => {
    setEditing(null);
    setReviewCode("");
    setTitle("");
    setReviewType("ROUTINE_REVIEW");
    setCategoryId("");
    setSubcategoryId("");
    setAssetId("");
    setLocationId("");
    setBuilding("");
    setFloor("");
    setRoom("");
    const today = new Date().toISOString().slice(0, 10);
    setStartDate(today);
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    setEndDate(nextWeek.toISOString().slice(0, 10));
    setCreatedByName(user?.fullName || "Admin");
    setReviewerId("");
    setAuditorName("");
    setInstructions("");
    setAttachFile(null);
    setExistingAttachUrl(null);
    setRemoveAttach(false);
    setIsModalOpen(true);
    try {
      const res = await reviewScheduleApi.getNextCode();
      setReviewCode(res.data.reviewCode);
    } catch {
      // backend auto-generates if empty
    }
  };

  const openEditModal = (r: ReviewScheduleItem) => {
    setEditing(r);
    setReviewCode(r.reviewCode);
    setTitle(r.title);
    setReviewType(r.reviewType);
    setCategoryId(r.categoryId);
    setSubcategoryId(r.subcategoryId || "");
    setAssetId(r.assetId);
    setLocationId(r.locationId);
    setBuilding(r.building || "");
    setFloor(r.floor || "");
    setRoom(r.room || "");
    setStartDate(r.startDate.slice(0, 10));
    setEndDate(r.endDate.slice(0, 10));
    setCreatedByName(r.createdByName || user?.fullName || "Admin");
    setReviewerId(r.reviewerId || "");
    setAuditorName(r.auditorName || "");
    setInstructions(r.instructions || "");
    setAttachFile(null);
    setExistingAttachUrl(r.attachmentUrl || null);
    setRemoveAttach(false);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || title.trim().length < 2) {
      return toast.error("Review title must be at least 2 characters");
    }
    if (!categoryId) return toast.error("Select a category");
    if (!assetId) return toast.error("Select a target asset");
    if (!locationId) return toast.error("Select a location");
    if (!startDate || !endDate) return toast.error("Select start and end dates");
    if (new Date(endDate) < new Date(startDate)) {
      return toast.error("Review end date cannot be before start date");
    }

    setSaving(true);
    try {
      let id: string;
      if (editing) {
        const res = await reviewScheduleApi.update(editing.id, {
          reviewCode: reviewCode.trim() || undefined,
          title: title.trim(),
          reviewType,
          categoryId,
          subcategoryId: subcategoryId || null,
          assetId,
          locationId,
          building: building || null,
          floor: floor || null,
          room: room || null,
          startDate,
          endDate,
          createdByName: createdByName.trim() || null,
          reviewerId: reviewerId || null,
          auditorName: auditorName.trim() || null,
          instructions: instructions.trim() || null,
        });
        id = res.data.id;
        if (removeAttach && !attachFile) {
          await reviewScheduleApi.removeAttachment(id);
        }
        toast.success("Review schedule updated");
      } else {
        const res = await reviewScheduleApi.create({
          reviewCode: reviewCode.trim() || undefined,
          title: title.trim(),
          reviewType,
          categoryId,
          subcategoryId: subcategoryId || undefined,
          assetId,
          locationId,
          building: building || undefined,
          floor: floor || undefined,
          room: room || undefined,
          startDate,
          endDate,
          createdByName: createdByName.trim() || undefined,
          reviewerId: reviewerId || undefined,
          auditorName: auditorName.trim() || undefined,
          instructions: instructions.trim() || undefined,
        });
        id = res.data.id;
        toast.success("Review schedule created");
      }

      if (attachFile) {
        try {
          await reviewScheduleApi.uploadAttachment(id, attachFile);
        } catch (err) {
          toast.error(
            err instanceof ApiError
              ? `Saved, but attachment failed: ${err.message}`
              : "Saved, but attachment upload failed"
          );
        }
      }

      setIsModalOpen(false);
      await fetchSchedules(editing ? pagination.page : 1);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to save review schedule"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStart = async (r: ReviewScheduleItem) => {
    try {
      await reviewScheduleApi.updateStatus(r.id, { status: "IN_PROGRESS" });
      toast.success(`Review "${r.reviewCode}" started`);
      await fetchSchedules(pagination.page);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to start review");
    }
  };

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusTarget) return;
    setUpdatingStatus(true);
    try {
      await reviewScheduleApi.updateStatus(statusTarget.id, {
        status: nextStatus,
        auditOutcome: nextStatus === "COMPLETED" ? auditOutcome : undefined,
        findings: findings.trim() || undefined,
        auditorName: statusAuditor.trim() || undefined,
      });
      toast.success("Review status updated");
      setStatusTarget(null);
      await fetchSchedules(pagination.page);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update status");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await reviewScheduleApi.remove(deleteTarget.id);
      toast.success("Review schedule deleted");
      setDeleteTarget(null);
      await fetchSchedules(pagination.page);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete schedule");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary Strip (Dashboard-style cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {[
          { label: "Total Schedules", value: summary.total, icon: CalendarCheck2, cls: "text-primary-600" },
          { label: "Scheduled", value: summary.scheduledCount, icon: Calendar, cls: "text-sky-500" },
          { label: "In Progress", value: summary.inProgressCount, icon: Clock, cls: "text-amber-500" },
          { label: "Completed", value: summary.completedCount, icon: CheckCircle2, cls: "text-emerald-600" },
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

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl border border-[#e9ecef] shadow-xs p-4 space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative w-full md:w-80 shrink-0">
            <Search className="w-4 h-4 text-[#6c757d] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, ID, asset, auditor..."
              className={cn(inputCls, "pl-10")}
            />
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold shadow-xs cursor-pointer shrink-0 md:ml-auto whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Create Schedule
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {(
            [
              { value: "ALL", label: "All" },
              { value: "SCHEDULED", label: "Scheduled" },
              { value: "IN_PROGRESS", label: "In Progress" },
              { value: "COMPLETED", label: "Completed" },
              { value: "CANCELLED", label: "Cancelled" },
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
                  : "bg-[#f8f9fa] dark:bg-slate-950 text-[#495057] dark:text-slate-300 border-[#e9ecef] dark:border-slate-800 hover:bg-slate-100"
              )}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-64 bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800">
          <Loader2 className="w-7 h-7 animate-spin text-primary-600" />
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800">
          <TableEmptyState
            message="No review schedules found."
            description="Schedule periodic asset verification and audits with target asset, location, timeline, and instructions."
            action={
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 text-white text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Create Schedule
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map((r) => {
            const st = STATUS_STYLE[r.status];
            return (
              <div
                key={r.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 p-5 flex flex-col gap-3.5 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-indigo-50 text-primary-600 dark:bg-indigo-950/50 dark:text-indigo-300">
                    {r.reviewCode}
                  </span>
                  <span
                    className={cn(
                      "px-2.5 py-0.5 rounded-full text-[11px] font-semibold border",
                      st.cls
                    )}
                  >
                    {st.label}
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-[#212529] dark:text-slate-100">
                    {r.title}
                  </h3>
                  <p className="text-xs text-[#6c757d] dark:text-slate-400 mt-0.5">
                    {labelOf(REVIEW_TYPE_OPTIONS, r.reviewType)}
                    {r.asset ? ` · ${r.asset.name} (${r.asset.assetTag})` : ""}
                  </p>
                </div>

                <div className="space-y-1.5 text-xs text-[#6c757d] dark:text-slate-400">
                  <p className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    {[r.location?.name, r.building, r.floor, r.room]
                      .filter(Boolean)
                      .join(" › ")}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    {formatDateShort(r.startDate)} – {formatDateShort(r.endDate)}
                  </p>
                  {(r.auditorName || r.reviewer?.name) && (
                    <p className="inline-flex items-center gap-1.5">
                      <UserRound className="w-3.5 h-3.5 shrink-0" />
                      Auditor: {r.auditorName || r.reviewer?.name}
                    </p>
                  )}
                  {r.auditOutcome && (
                    <p className="font-semibold text-[#212529] dark:text-slate-200">
                      Outcome: {labelOf(OUTCOME_OPTIONS, r.auditOutcome)}
                    </p>
                  )}
                </div>

                {r.attachmentUrl && (
                  <a
                    href={getAssetUrl(r.attachmentUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex w-fit items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#f8f9fa] dark:bg-slate-800 border border-[#e9ecef] dark:border-slate-700 text-[11px] font-semibold text-primary-600 hover:underline"
                  >
                    <FileText className="w-3 h-3" />
                    Attachment
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                )}

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#e9ecef] dark:border-slate-800 mt-auto">
                  <div className="flex items-center gap-1.5">
                    {r.status === "SCHEDULED" && (
                      <button
                        type="button"
                        onClick={() => handleStart(r)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-primary-600 text-xs font-bold cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        Start
                      </button>
                    )}
                    {(r.status === "SCHEDULED" || r.status === "IN_PROGRESS") && (
                      <button
                        type="button"
                        onClick={() => {
                          setStatusTarget(r);
                          setNextStatus("COMPLETED");
                          setAuditOutcome(r.auditOutcome || "PASSED");
                          setFindings(r.findings || "");
                          setStatusAuditor(r.auditorName || user?.fullName || "");
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        Complete
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(r)}
                      className="p-2 rounded-lg text-[#495057] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(r)}
                      className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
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
              onClick={() => fetchSchedules(pagination.page - 1)}
              className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-700 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => fetchSchedules(pagination.page + 1)}
              className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-700 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-[#1e3a8a] to-[#2563eb] text-white px-5 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <CalendarCheck2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-base leading-tight">
                    {editing ? "Edit Review Schedule" : "Create Asset Review Schedule"}
                  </h2>
                  <p className="text-xs text-white/85">
                    Schedule asset review, scope, location and timeline
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Schedule Details */}
              <div className="space-y-3">
                <p className="text-sm font-bold text-[#212529] dark:text-slate-100">
                  Schedule Details & Scope *
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Review ID
                    </label>
                    <input
                      type="text"
                      value={reviewCode}
                      onChange={(e) => setReviewCode(e.target.value)}
                      placeholder="REV-2026-0001"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Review Type *
                    </label>
                    <SearchableDropdown
                      value={reviewType}
                      onValueChange={(v) => setReviewType((v || "ROUTINE_REVIEW") as ReviewType)}
                      options={REVIEW_TYPE_OPTIONS}
                      showInitials={false}
                      isClearable={false}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    Review Title *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Q1 Physical Verification - Dell Laptop"
                    className={inputCls}
                    required
                  />
                </div>
              </div>

              {/* Category, Subcategory & Asset */}
              <div className="space-y-3">
                <p className="text-sm font-bold text-[#212529] dark:text-slate-100">
                  Category, Subcategory & Target Asset *
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Category *
                    </label>
                    <SearchableDropdown
                      value={categoryId}
                      onValueChange={(v) => {
                        setCategoryId(v);
                        setSubcategoryId("");
                        setAssetId("");
                      }}
                      options={categories.map((c) => ({ value: c.id, label: c.name }))}
                      placeholder="Select Category"
                      showInitials={false}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Subcategory
                    </label>
                    <SearchableDropdown
                      value={subcategoryId}
                      onValueChange={(v) => {
                        setSubcategoryId(v);
                        setAssetId("");
                      }}
                      options={filteredSubs.map((s) => ({ value: s.id, label: s.name }))}
                      placeholder="Select Subcategory"
                      showInitials={false}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    Specific Target Asset * ({filteredAssets.length} available)
                  </label>
                  <SearchableDropdown
                    value={assetId}
                    onValueChange={(v) => {
                      setAssetId(v);
                      const a = assets.find((x) => x.id === v);
                      if (a) {
                        if (!categoryId) setCategoryId(a.categoryId);
                        if (!subcategoryId && a.subcategoryId) setSubcategoryId(a.subcategoryId);
                        if (!locationId) {
                          setLocationId(a.locationId);
                        }
                      }
                    }}
                    options={filteredAssets.map((a) => ({
                      value: a.id,
                      label: `${a.name} · ${a.assetTag}`,
                    }))}
                    placeholder="Select Specific Asset"
                    showInitials={false}
                  />
                </div>
              </div>

              {/* Location Details */}
              <div className="space-y-3">
                <p className="text-sm font-bold text-[#212529] dark:text-slate-100">
                  Location Details *
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Campus / Branch *
                    </label>
                    <SearchableDropdown
                      value={locationId}
                      onValueChange={(v) => {
                        setLocationId(v);
                        setBuilding("");
                        setFloor("");
                        setRoom("");
                      }}
                      options={locations.map((l) => ({ value: l.id, label: `${l.name} (${l.code})` }))}
                      placeholder="Select Location"
                      showInitials={false}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Building
                    </label>
                    <SearchableDropdown
                      value={building}
                      onValueChange={(v) => {
                        setBuilding(v);
                        setFloor("");
                        setRoom("");
                      }}
                      options={buildingOptions}
                      placeholder="Select Building"
                      showInitials={false}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Floor
                    </label>
                    <SearchableDropdown
                      value={floor}
                      onValueChange={(v) => {
                        setFloor(v);
                        setRoom("");
                      }}
                      options={floorOptions}
                      placeholder="Select Floor"
                      showInitials={false}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Room / Area
                    </label>
                    <SearchableDropdown
                      value={room}
                      onValueChange={setRoom}
                      options={roomOptions}
                      placeholder="Select Room / Area"
                      showInitials={false}
                    />
                  </div>
                </div>
              </div>

              {/* Dates & Auditor */}
              <div className="space-y-3">
                <p className="text-sm font-bold text-[#212529] dark:text-slate-100">
                  Schedule Dates & Auditor *
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Review Start Date *
                    </label>
                    <DatePicker value={startDate} onChange={setStartDate} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Review End Date *
                    </label>
                    <DatePicker value={endDate} onChange={setEndDate} minDate={startDate || undefined} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Assign Auditor (Employee)
                    </label>
                    <SearchableDropdown
                      value={reviewerId}
                      onValueChange={(v) => {
                        setReviewerId(v);
                        const emp = employees.find((x) => x.id === v);
                        if (emp) setAuditorName(emp.name);
                      }}
                      options={employees.map((e) => ({ value: e.id, label: e.name }))}
                      placeholder="Select Reviewer"
                      showInitials={false}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Auditor Name
                    </label>
                    <input
                      type="text"
                      value={auditorName}
                      onChange={(e) => setAuditorName(e.target.value)}
                      placeholder="Auditor name"
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>

              {/* Attachment & Instructions */}
              <div className="space-y-3">
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/pdf,image/*,.doc,.docx"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    if (f) {
                      setAttachFile(f);
                      setRemoveAttach(false);
                    }
                  }}
                />
                {attachFile ? (
                  <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 text-xs">
                    <span className="truncate font-medium text-emerald-800">{attachFile.name}</span>
                    <button type="button" onClick={() => setAttachFile(null)} className="text-rose-500 p-1 cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : existingAttachUrl && !removeAttach ? (
                  <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#e9ecef] dark:border-slate-700 text-xs">
                    <a href={getAssetUrl(existingAttachUrl)} target="_blank" rel="noreferrer" className="text-primary-600 font-semibold hover:underline">
                      Attached File
                    </a>
                    <button type="button" onClick={() => setRemoveAttach(true)} className="text-rose-500 text-xs cursor-pointer">
                      Remove
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 border-dashed border-[#cbd5e1] dark:border-slate-700 text-xs font-semibold text-[#495057] dark:text-slate-300 cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-primary-600" />
                    Upload (Photos, Docs, PDF)
                  </button>
                )}

                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    Review Instructions (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="Instructions for the auditor..."
                    className={cn(inputCls, "resize-none")}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#e9ecef] dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#e9ecef] dark:border-slate-700 text-sm font-semibold text-[#495057] dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Complete / Status Modal */}
      {statusTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-[#1e3a8a] to-[#2563eb] text-white px-5 py-4 flex items-center justify-between">
              <h2 className="font-bold text-base">Complete Review ({statusTarget.reviewCode})</h2>
              <button
                type="button"
                onClick={() => setStatusTarget(null)}
                className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleStatusSubmit} className="p-5 space-y-4">
              <div>
                <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                  Status
                </label>
                <SearchableDropdown
                  value={nextStatus}
                  onValueChange={(v) => setNextStatus((v || "COMPLETED") as ReviewStatus)}
                  options={STATUS_OPTIONS}
                  showInitials={false}
                  isClearable={false}
                />
              </div>
              {nextStatus === "COMPLETED" && (
                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    Audit Outcome
                  </label>
                  <SearchableDropdown
                    value={auditOutcome}
                    onValueChange={(v) => setAuditOutcome((v || "PASSED") as AuditOutcome)}
                    options={OUTCOME_OPTIONS}
                    showInitials={false}
                    isClearable={false}
                  />
                </div>
              )}
              <div>
                <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                  Auditor Name
                </label>
                <input
                  type="text"
                  value={statusAuditor}
                  onChange={(e) => setStatusAuditor(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                  Findings / Remarks
                </label>
                <textarea
                  rows={3}
                  value={findings}
                  onChange={(e) => setFindings(e.target.value)}
                  placeholder="Condition notes or audit observations..."
                  className={cn(inputCls, "resize-none")}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStatusTarget(null)}
                  className="px-4 py-2 rounded-xl border border-[#e9ecef] text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingStatus}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {updatingStatus && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        toggle={() => !deleting && setDeleteTarget(null)}
        title="Delete Review Schedule"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}" (${deleteTarget.reviewCode})?`
            : ""
        }
        confirmText="Delete"
        isLoading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
