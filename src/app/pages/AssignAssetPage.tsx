import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Building2,
  Calendar,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardSignature,
  History,
  Info,
  Loader2,
  PackageCheck,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import {
  assetApi,
  assignmentApi,
  categoryApi,
  departmentApi,
  employeeApi,
  locationApi,
  subcategoryApi,
} from "@/lib/api-services";
import { ApiError, getAssetUrl } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import type {
  AssetAssignmentItem,
  AssetItem,
  AssignmentCondition,
  Category,
  DepartmentItem,
  EmployeeItem,
  LocationItem,
  Pagination,
  Subcategory,
} from "@/lib/types";
import { DeleteModal } from "@/app/components/ui/delete-modal";
import { TableEmptyState } from "@/app/components/ui/table-empty-state";
import { SearchableDropdown } from "@/app/components/ui/searchable-dropdown";
import { DatePicker } from "@/app/components/ui/date-picker";
import { CardGridSkeleton } from "@/app/components/ui/shimmer";
import { cn } from "@/lib/utils";

const CONDITION_LABEL: Record<AssignmentCondition, string> = {
  GOOD_WORKING: "Good / Working",
  MINOR_WEAR: "Minor Wear",
  NEEDS_REPAIR: "Needs Repair",
  DAMAGED: "Damaged",
};

const CONDITION_OPTIONS = [
  { value: "GOOD_WORKING", label: "Good / Working" },
  { value: "MINOR_WEAR", label: "Minor Wear" },
  { value: "NEEDS_REPAIR", label: "Needs Repair" },
  { value: "DAMAGED", label: "Damaged" },
];

const inputCls =
  "w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500";

export default function AssignAssetPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"assigned" | "history">("assigned");
  const [historyFilter, setHistoryFilter] = useState<"ALL" | "ISSUED" | "RETURNED">("ALL");
  const [search, setSearch] = useState("");

  const [items, setItems] = useState<AssetAssignmentItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pageSize: 12,
    totalItems: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);

  // Reference lists
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);

  // Assign Modal
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [catId, setCatId] = useState("");
  const [subId, setSubId] = useState("");
  const [assetPickerSearch, setAssetPickerSearch] = useState("");
  const [selectedQtyMap, setSelectedQtyMap] = useState<Record<string, number>>({});
  const [showAllAssets, setShowAllAssets] = useState(false);
  const [employeeId, setEmployeeId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [assignedByName, setAssignedByName] = useState("");
  const [assignedDate, setAssignedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState("");
  const [condition, setCondition] = useState<AssignmentCondition>("GOOD_WORKING");
  const [remarks, setRemarks] = useState("");
  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const sigInputRef = useRef<HTMLInputElement>(null);

  // Return Modal
  const [returnTarget, setReturnTarget] = useState<AssetAssignmentItem | null>(null);
  const [returnDate, setReturnDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [returnCondition, setReturnCondition] = useState<AssignmentCondition>("GOOD_WORKING");
  const [returnNote, setReturnNote] = useState("");
  const [returning, setReturning] = useState(false);

  // Delete Modal
  const [deleteTarget, setDeleteTarget] = useState<AssetAssignmentItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadRefs = useCallback(async () => {
    const [c, s, a, e, d, l] = await Promise.allSettled([
      categoryApi.list({ page: 1, pageSize: 100 }),
      subcategoryApi.list({ page: 1, pageSize: 100 }),
      assetApi.list({ page: 1, pageSize: 100 }),
      employeeApi.list({ page: 1, pageSize: 100 }),
      departmentApi.list({ page: 1, pageSize: 100 }),
      locationApi.list({ page: 1, pageSize: 100 }),
    ]);
    if (c.status === "fulfilled") setCategories(c.value.data || []);
    if (s.status === "fulfilled") setSubcategories(s.value.data || []);
    if (a.status === "fulfilled") setAssets(a.value.data || []);
    if (e.status === "fulfilled") setEmployees(e.value.data || []);
    if (d.status === "fulfilled") setDepartments(d.value.data || []);
    if (l.status === "fulfilled") setLocations(l.value.data || []);
  }, []);

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  const fetchAssignments = useCallback(
    async (page = pagination.page) => {
      setLoading(true);
      try {
        const statusParam =
          activeTab === "assigned"
            ? "ISSUED"
            : historyFilter === "ALL"
            ? undefined
            : historyFilter;
        const res = await assignmentApi.list({
          page,
          pageSize: pagination.pageSize,
          search: search.trim() || undefined,
          status: statusParam,
        });
        setItems(res.data || []);
        if (res.pagination) setPagination(res.pagination);
      } catch (err) {
        toast.error(err instanceof ApiError ? err.message : "Failed to load assignments");
      } finally {
        setLoading(false);
      }
    },
    [activeTab, historyFilter, pagination.page, pagination.pageSize, search]
  );

  useEffect(() => {
    const t = setTimeout(() => fetchAssignments(1), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, historyFilter, search]);

  const filteredSubs = useMemo(
    () => subcategories.filter((s) => !catId || s.categoryId === catId),
    [subcategories, catId]
  );

  const availableAssets = useMemo(
    () =>
      assets.filter((a) => {
        if (a.availableQuantity <= 0) return false;
        if (
          ["UNDER_MAINTENANCE", "LOST", "STOLEN", "RETIRED", "DISPOSED", "DAMAGED"].includes(
            a.status
          )
        ) {
          return false;
        }
        if (catId && a.categoryId !== catId) return false;
        if (subId && a.subcategoryId !== subId) return false;
        const q = assetPickerSearch.trim().toLowerCase();
        if (q) {
          return (
            a.name.toLowerCase().includes(q) ||
            a.assetTag.toLowerCase().includes(q) ||
            a.assetCode.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [assets, catId, subId, assetPickerSearch]
  );

  const selectedEntries = useMemo(
    () =>
      Object.entries(selectedQtyMap)
        .filter(([, qty]) => qty > 0)
        .map(([id, qty]) => ({ assetId: id, quantity: qty })),
    [selectedQtyMap]
  );

  const selectedAssetCount = selectedEntries.length;
  const totalSelectedUnits = selectedEntries.reduce((s, x) => s + x.quantity, 0);

  const allVisibleSelected =
    availableAssets.length > 0 &&
    availableAssets.every((a) => (selectedQtyMap[a.id] || 0) > 0);

  const displayedAssets = showAllAssets
    ? availableAssets
    : availableAssets.slice(0, 5);

  const setAssetQty = (a: AssetItem, nextQty: number) => {
    const clamped = Math.max(0, Math.min(a.availableQuantity, nextQty));
    setSelectedQtyMap((prev) => {
      if (clamped <= 0) {
        const copy = { ...prev };
        delete copy[a.id];
        return copy;
      }
      return { ...prev, [a.id]: clamped };
    });
  };

  const toggleSelectAllVisible = () => {
    setSelectedQtyMap((prev) => {
      const next = { ...prev };
      if (allVisibleSelected) {
        for (const a of availableAssets) delete next[a.id];
      } else {
        for (const a of availableAssets) {
          if (!next[a.id] || next[a.id] < 1) next[a.id] = 1;
        }
      }
      return next;
    });
  };

  const openAssign = () => {
    setCatId("");
    setSubId("");
    setAssetPickerSearch("");
    setSelectedQtyMap({});
    setShowAllAssets(false);
    setEmployeeId("");
    setDepartmentId("");
    setLocationId("");
    setAssignedByName(user?.fullName || "");
    setAssignedDate(new Date().toISOString().slice(0, 10));
    setDueDate("");
    setCondition("GOOD_WORKING");
    setRemarks("");
    setSignatureFile(null);
    setIsAssignOpen(true);
    loadRefs();
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedEntries.length === 0) {
      return toast.error("Please select at least one asset to assign.");
    }
    if (!employeeId) return toast.error("Please select an employee.");

    for (const entry of selectedEntries) {
      const found = assets.find((a) => a.id === entry.assetId);
      if (found && entry.quantity > found.availableQuantity) {
        return toast.error(
          `Only ${found.availableQuantity} unit(s) available for ${found.name}.`
        );
      }
    }

    if (assignedDate && dueDate && new Date(dueDate) < new Date(assignedDate)) {
      return toast.error("Due date cannot be before assigned date.");
    }

    setSaving(true);
    try {
      const res = await assignmentApi.create({
        items: selectedEntries,
        employeeId,
        ...(departmentId ? { departmentId } : {}),
        ...(locationId ? { locationId } : {}),
        ...(assignedByName.trim() ? { assignedByName: assignedByName.trim() } : {}),
        assignedDate,
        ...(dueDate ? { dueDate } : {}),
        conditionAtAssignment: condition,
        ...(remarks.trim() ? { remarks: remarks.trim() } : {}),
      });

      const createdList =
        "assignments" in res.data && Array.isArray(res.data.assignments)
          ? res.data.assignments
          : [res.data as AssetAssignmentItem];

      if (signatureFile && createdList.length > 0) {
        await Promise.allSettled(
          createdList
            .filter((item) => Boolean(item?.id))
            .map((item) => assignmentApi.uploadSignature(item.id, signatureFile))
        );
      }

      toast.success(
        selectedEntries.length > 1
          ? `${selectedEntries.length} assets (${totalSelectedUnits} units) assigned successfully`
          : "Asset assigned successfully"
      );
      setIsAssignOpen(false);
      await loadRefs();
      fetchAssignments(1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to assign assets");
    } finally {
      setSaving(false);
    }
  };

  const handleReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTarget) return;
    setReturning(true);
    try {
      await assignmentApi.returnAsset(returnTarget.id, {
        returnedAt: returnDate,
        returnCondition,
        ...(returnNote.trim() ? { returnNote: returnNote.trim() } : {}),
      });
      toast.success("Asset returned successfully");
      setReturnTarget(null);
      await loadRefs();
      fetchAssignments(pagination.page);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Return failed");
    } finally {
      setReturning(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await assignmentApi.remove(deleteTarget.id);
      toast.success("Assignment deleted successfully");
      setDeleteTarget(null);
      await loadRefs();
      fetchAssignments(pagination.page);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar with Compact Tab Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-[#e9ecef] shadow-xs">
        <div className="flex flex-1 flex-col sm:flex-row sm:items-center gap-3 min-w-0">
          <div className="inline-flex w-fit items-center bg-[#f1f3f5] border border-[#e9ecef] p-1 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("assigned")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap",
                activeTab === "assigned"
                  ? "bg-primary-600 text-white shadow-xs"
                  : "text-[#6c757d] hover:text-[#212529]"
              )}
            >
              <PackageCheck size={14} /> Assigned
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap",
                activeTab === "history"
                  ? "bg-primary-600 text-white shadow-xs"
                  : "text-[#6c757d] hover:text-[#212529]"
              )}
            >
              <History size={14} /> History
            </button>
          </div>

          <div className="relative flex-1 max-w-sm">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#adb5bd]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search asset, tag, or employee..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-[#e9ecef] bg-[#f8f9fa] focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>

          {activeTab === "history" && (
            <div className="flex gap-1.5 shrink-0">
              {(["ALL", "ISSUED", "RETURNED"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setHistoryFilter(f)}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors",
                    historyFilter === f
                      ? "bg-primary-600 text-white border-primary-600"
                      : "bg-white text-[#495057] border-[#e9ecef] hover:bg-slate-50"
                  )}
                >
                  {f === "ALL" ? "All" : f === "ISSUED" ? "Issued" : "Returned"}
                </button>
              ))}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={openAssign}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold cursor-pointer shrink-0"
        >
          <Plus size={16} /> Assign Asset
        </button>
      </div>

      {/* Cards matching Screenshot 7 */}
      {loading ? (
        <CardGridSkeleton count={4} columns={2} compact />
      ) : items.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800">
          <TableEmptyState
            message={activeTab === "assigned" ? "No active assignments" : "No assignment history"}
            description="Issue an available asset to an employee to start tracking."
            action={
              <button
                type="button"
                onClick={openAssign}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 text-white text-sm font-bold cursor-pointer"
              >
                <Plus size={15} /> Assign Asset
              </button>
            }
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 p-5 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-[#212529] dark:text-slate-100 truncate">
                      {item.asset?.name || "Asset"}
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      <span className="text-[11px] font-mono text-[#6c757d] bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md font-semibold">
                        Tag: {item.asset?.assetTag}
                      </span>
                      <span className="text-[11px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400 px-2 py-0.5 rounded-md">
                        Condition: {CONDITION_LABEL[item.conditionAtAssignment]}
                      </span>
                      {item.signatureUrl && (
                        <a
                          href={getAssetUrl(item.signatureUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 px-2 py-0.5 rounded-md hover:underline"
                        >
                          <ClipboardSignature size={11} /> Signed
                        </a>
                      )}
                    </div>
                  </div>
                  <span
                    className={cn(
                      "px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0",
                      item.status === "RETURNED"
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                        : "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400"
                    )}
                  >
                    {item.status}
                  </span>
                </div>

                <div className="space-y-1 text-xs text-[#495057] dark:text-slate-300">
                  <p className="flex items-center gap-2 font-semibold">
                    <UserRound size={14} className="text-primary-600 shrink-0" />
                    <span>
                      {item.employee?.name}
                      {item.employee?.designation ? ` (${item.employee.designation})` : ""}
                      {item.quantity > 1 ? ` • Qty: ${item.quantity}` : ""}
                    </span>
                  </p>
                  <p className="flex items-center gap-2 text-[#6c757d]">
                    <Building2 size={14} className="shrink-0" />
                    <span>
                      {[item.department?.name, item.location?.name]
                        .filter(Boolean)
                        .join(" • ") || "—"}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6c757d]">
                  <span className="flex items-center gap-1">
                    <Calendar size={13} /> Assigned:{" "}
                    {new Date(item.assignedDate).toLocaleDateString()}
                  </span>
                  {item.status === "RETURNED" && item.returnedAt ? (
                    <span className="flex items-center gap-1 text-emerald-600 font-semibold">
                      <CalendarCheck size={13} /> Returned:{" "}
                      {new Date(item.returnedAt).toLocaleDateString()}
                    </span>
                  ) : item.dueDate ? (
                    <span>Due: {new Date(item.dueDate).toLocaleDateString()}</span>
                  ) : null}
                </div>

                {item.status === "RETURNED" && (item.returnNote || item.returnCondition) && (
                  <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 text-xs flex items-start gap-2">
                    <Info size={14} className="shrink-0 mt-0.5" />
                    <span>
                      Return Note: [{item.returnCondition ? CONDITION_LABEL[item.returnCondition] : "OK"}]{" "}
                      {item.returnNote || "—"}
                    </span>
                  </div>
                )}

                <div className="pt-2 border-t border-[#f1f3f5] dark:border-slate-800 flex items-center justify-end gap-2">
                  {item.status === "ISSUED" && (
                    <button
                      type="button"
                      onClick={() => {
                        setReturnTarget(item);
                        setReturnDate(new Date().toISOString().slice(0, 10));
                        setReturnCondition("GOOD_WORKING");
                        setReturnNote("");
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer"
                    >
                      <RotateCcw size={13} /> Mark Returned
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3.5 bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 text-xs text-[#6c757d]">
              <span>
                Page <strong>{pagination.page}</strong> of{" "}
                <strong>{pagination.totalPages}</strong> ({pagination.totalItems} records)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => fetchAssignments(pagination.page - 1)}
                  className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => fetchAssignments(pagination.page + 1)}
                  className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Assign Asset Modal matching Screenshots 5 & 6 */}
      {isAssignOpen && (
        <div
          className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/50 p-3 sm:p-4"
          onClick={() => !saving && setIsAssignOpen(false)}
        >
          <div
            className="w-full max-w-xl max-h-[92dvh] rounded-2xl bg-white dark:bg-slate-900 border border-[#e9ecef] dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-primary-700 to-primary-600 text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                  <PackageCheck size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold leading-tight">Assign Asset to Employee</h3>
                  <p className="text-xs text-white/80">
                    Select asset, employee, condition &amp; signature
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAssignOpen(false)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAssign} className="flex-1 overflow-y-auto p-5 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                    Select Category
                  </label>
                  <SearchableDropdown
                    value={catId}
                    onValueChange={(v) => {
                      setCatId(v || "");
                      setSubId("");
                      setShowAllAssets(false);
                    }}
                    placeholder="All Categories"
                    options={[
                      { value: "", label: "All Categories" },
                      ...categories.map((c) => ({ value: c.id, label: c.name })),
                    ]}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                    Select Subcategory
                  </label>
                  <SearchableDropdown
                    value={subId}
                    onValueChange={(v) => {
                      setSubId(v || "");
                      setShowAllAssets(false);
                    }}
                    placeholder="All Subcategories"
                    options={[
                      { value: "", label: "All Subcategories" },
                      ...filteredSubs.map((s) => ({ value: s.id, label: s.name })),
                    ]}
                  />
                </div>
              </div>

              {/* Multi-Select Assets Card matching Screenshot */}
              <div className="rounded-2xl border border-[#e9ecef] dark:border-slate-700 bg-white dark:bg-slate-950 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold text-[#212529] dark:text-slate-100 flex items-center gap-1.5">
                    <PackageCheck size={15} className="text-primary-600" />
                    Select Assets to Assign *
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-primary-700 text-white text-[11px] font-bold">
                    {selectedAssetCount} Selected ({totalSelectedUnits} Units)
                  </span>
                </div>

                <div className="relative">
                  <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#adb5bd]"
                  />
                  <input
                    type="text"
                    value={assetPickerSearch}
                    onChange={(e) => setAssetPickerSearch(e.target.value)}
                    placeholder="Search asset by name, tag..."
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                  />
                </div>

                {availableAssets.length > 0 && (
                  <label className="flex items-center gap-2.5 px-2 py-1 text-xs font-semibold text-[#212529] dark:text-slate-200 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAllVisible}
                      className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span>Select All ({availableAssets.length} Available)</span>
                  </label>
                )}

                <div className="divide-y divide-[#f1f3f5] dark:divide-slate-800 border border-[#e9ecef] dark:border-slate-800 rounded-xl overflow-hidden max-h-64 overflow-y-auto">
                  {availableAssets.length === 0 ? (
                    <p className="p-4 text-xs text-center text-[#6c757d]">
                      No available assets match your filter.
                    </p>
                  ) : (
                    displayedAssets.map((a) => {
                      const qty = selectedQtyMap[a.id] || 0;
                      const checked = qty > 0;
                      return (
                        <div
                          key={a.id}
                          className={cn(
                            "flex items-center gap-3 px-3 py-2.5 transition-colors",
                            checked
                              ? "bg-primary-50/60 dark:bg-primary-950/30"
                              : "hover:bg-slate-50 dark:hover:bg-slate-900/60"
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => setAssetQty(a, checked ? 0 : 1)}
                            className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 shrink-0 cursor-pointer"
                          />
                          <div
                            className="min-w-0 flex-1 cursor-pointer"
                            onClick={() => setAssetQty(a, checked ? 0 : 1)}
                          >
                            <p className="text-xs font-bold text-[#212529] dark:text-slate-100 leading-snug truncate">
                              {a.name}{" "}
                              <span className="font-mono font-semibold text-[#6c757d]">
                                ({a.assetTag})
                              </span>
                            </p>
                            <p className="text-[11px] text-[#6c757d] mt-0.5">
                              Stock: {a.availableQuantity} available
                            </p>
                          </div>

                          {/* Quantity Stepper */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={qty <= 0}
                              onClick={() => setAssetQty(a, qty - 1)}
                              className="w-7 h-7 rounded-full border border-[#cbd5e1] dark:border-slate-700 flex items-center justify-center text-sm font-bold text-[#495057] dark:text-slate-300 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                              aria-label={`Decrease quantity for ${a.name}`}
                            >
                              −
                            </button>
                            <input
                              type="number"
                              min={0}
                              max={a.availableQuantity}
                              value={qty}
                              onChange={(e) => {
                                const parsed = parseInt(e.target.value, 10);
                                setAssetQty(a, Number.isNaN(parsed) ? 0 : parsed);
                              }}
                              className="w-10 h-7 text-center text-xs font-bold rounded-lg border border-primary-300 dark:border-primary-700 bg-white dark:bg-slate-900 text-[#212529] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500/30"
                            />
                            <button
                              type="button"
                              disabled={qty >= a.availableQuantity}
                              onClick={() => setAssetQty(a, qty + 1)}
                              className="w-7 h-7 rounded-full border border-[#cbd5e1] dark:border-slate-700 flex items-center justify-center text-sm font-bold text-[#495057] dark:text-slate-300 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                              aria-label={`Increase quantity for ${a.name}`}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {availableAssets.length > 5 && (
                  <button
                    type="button"
                    onClick={() => setShowAllAssets((v) => !v)}
                    className="w-full py-1.5 text-xs font-bold text-primary-700 dark:text-primary-400 hover:underline cursor-pointer"
                  >
                    {showAllAssets
                      ? "Show Less"
                      : `See All (${availableAssets.length} Assets)`}
                  </button>
                )}
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                  Select Employee *
                </label>
                <SearchableDropdown
                  value={employeeId}
                  onValueChange={(v) => {
                    const nextId = v || "";
                    setEmployeeId(nextId);
                    const emp = employees.find((x) => x.id === nextId);
                    if (emp) {
                      if (emp.departmentId) setDepartmentId(emp.departmentId);
                      if (emp.locationId) setLocationId(emp.locationId);
                    }
                  }}
                  placeholder="Select Employee *"
                  options={employees.map((e) => ({
                    value: e.id,
                    label: e.designation ? `${e.name} (${e.designation})` : e.name,
                  }))}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                    Department
                  </label>
                  <SearchableDropdown
                    value={departmentId}
                    onValueChange={(v) => setDepartmentId(v || "")}
                    placeholder="Select Department"
                    options={departments.map((d) => ({ value: d.id, label: d.name }))}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                    Location / Campus
                  </label>
                  <SearchableDropdown
                    value={locationId}
                    onValueChange={(v) => setLocationId(v || "")}
                    placeholder="Select Location / Campus"
                    options={locations.map((l) => ({ value: l.id, label: l.name }))}
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                  Assigned By
                </label>
                <input
                  type="text"
                  value={assignedByName}
                  onChange={(e) => setAssignedByName(e.target.value)}
                  placeholder="Admin name"
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                    Assigned Date
                  </label>
                  <DatePicker
                    value={assignedDate}
                    onChange={setAssignedDate}
                    placeholder="Select assigned date"
                    maxDate={dueDate || undefined}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                    Due Date
                  </label>
                  <DatePicker
                    value={dueDate}
                    onChange={setDueDate}
                    placeholder="Select due date"
                    minDate={assignedDate || undefined}
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                  Condition at Assignment
                </label>
                <SearchableDropdown
                  value={condition}
                  onValueChange={(v) =>
                    setCondition((v || "GOOD_WORKING") as AssignmentCondition)
                  }
                  searchable={false}
                  isClearable={false}
                  reorderSelected={false}
                  options={CONDITION_OPTIONS}
                />
              </div>

              <textarea
                rows={2}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Remarks / Extra Notes"
                className={inputCls}
              />

              {/* Digital Signature Upload */}
              <div>
                <p className="text-xs font-bold text-[#212529] dark:text-slate-100 mb-1.5 flex items-center gap-1.5">
                  <ClipboardSignature size={14} className="text-primary-600" />
                  Digital Signature / Acknowledgement
                </p>
                <input
                  ref={sigInputRef}
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={(e) => setSignatureFile(e.target.files?.[0] || null)}
                />
                <button
                  type="button"
                  onClick={() => sigInputRef.current?.click()}
                  className="w-full py-4 px-4 rounded-xl border border-dashed border-[#c5d0e6] dark:border-slate-700 bg-[#f8faff] dark:bg-slate-950 text-center space-y-1 hover:bg-primary-50/40 cursor-pointer"
                >
                  <Upload size={18} className="mx-auto text-primary-600" />
                  <p className="text-xs font-bold text-primary-600">
                    {signatureFile
                      ? signatureFile.name
                      : "Upload Signature / Signed Slip"}
                  </p>
                  <p className="text-[11px] text-[#6c757d]">Image or PDF file</p>
                </button>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAssignOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#e9ecef] dark:border-slate-700 text-sm font-semibold text-[#495057] dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-[1.6] inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 size={15} className="animate-spin" />}
                  {selectedAssetCount > 1
                    ? `Assign ${selectedAssetCount} Assets (${totalSelectedUnits} Units)`
                    : "Assign Asset"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Return Asset Modal */}
      {returnTarget && (
        <div
          className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/50 p-4"
          onClick={() => !returning && setReturnTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-[#e9ecef] dark:border-slate-800 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#e9ecef] dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold">Return Asset</h3>
              <button
                type="button"
                onClick={() => setReturnTarget(null)}
                className="p-1 rounded-lg text-[#adb5bd] hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleReturn} className="p-5 space-y-3.5">
              <p className="text-xs text-[#6c757d]">
                Returning <strong>{returnTarget.asset?.name}</strong> from{" "}
                <strong>{returnTarget.employee?.name}</strong>.
              </p>
              <div>
                <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                  Return Date
                </label>
                <DatePicker
                  value={returnDate}
                  onChange={setReturnDate}
                  placeholder="Select return date"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                  Return Condition
                </label>
                <SearchableDropdown
                  value={returnCondition}
                  onValueChange={(v) =>
                    setReturnCondition((v || "GOOD_WORKING") as AssignmentCondition)
                  }
                  searchable={false}
                  isClearable={false}
                  reorderSelected={false}
                  options={CONDITION_OPTIONS}
                />
              </div>
              <textarea
                rows={2}
                value={returnNote}
                onChange={(e) => setReturnNote(e.target.value)}
                placeholder="Return note / remarks"
                className={inputCls}
              />
              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setReturnTarget(null)}
                  className="flex-1 py-2.5 rounded-xl border border-[#e9ecef] dark:border-slate-700 text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={returning}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
                >
                  {returning && <Loader2 size={15} className="animate-spin" />}
                  Confirm Return
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        toggle={() => setDeleteTarget(null)}
        title="Delete Assignment?"
        message={
          <>
            Delete assignment record for <strong>{deleteTarget?.asset?.name}</strong>? If
            currently issued, the asset will become available again.
          </>
        }
        isLoading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
