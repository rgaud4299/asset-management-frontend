import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  IndianRupee,
  Loader2,
  Pencil,
  Plus,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { assetApi, insuranceApi } from "@/lib/api-services";
import { ApiError, getAssetUrl } from "@/lib/api-client";
import type {
  AssetItem,
  InsurancePolicyItem,
  InsurancePolicyType,
  InsuranceStatus,
  InsuranceSummary,
  Pagination,
} from "@/lib/types";
import { DeleteModal } from "@/app/components/ui/delete-modal";
import { TableEmptyState } from "@/app/components/ui/table-empty-state";
import { SearchableDropdown } from "@/app/components/ui/searchable-dropdown";
import { DatePicker } from "@/app/components/ui/date-picker";
import { CardGridSkeleton } from "@/app/components/ui/shimmer";
import { cn } from "@/lib/utils";

const POLICY_TYPE_LABELS: Record<InsurancePolicyType, string> = {
  ALL_RISK: "All-risk",
  FIRE_THEFT: "Fire & Theft",
  ELECTRONIC_EQUIPMENT: "Electronic Equipment",
  THIRD_PARTY: "Third-party",
  COMPREHENSIVE: "Comprehensive",
  OTHER: "Other",
};

const POLICY_TYPE_OPTIONS = (
  Object.keys(POLICY_TYPE_LABELS) as InsurancePolicyType[]
).map((key) => ({ value: key, label: POLICY_TYPE_LABELS[key] }));

const STATUS_STYLE: Record<InsuranceStatus, { label: string; cls: string }> = {
  ACTIVE: {
    label: "Active",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
  },
  UPCOMING: {
    label: "Upcoming",
    cls: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800",
  },
  EXPIRING_SOON: {
    label: "Expiring Soon",
    cls: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800",
  },
  EXPIRED: {
    label: "Expired",
    cls: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800",
  },
};

const STATUS_CHIPS: Array<{ value: "ALL" | InsuranceStatus; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "UPCOMING", label: "Upcoming" },
  { value: "EXPIRING_SOON", label: "Expiring Soon" },
  { value: "EXPIRED", label: "Expired" },
];

const inputCls =
  "w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950 text-[#212529] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500";

const formatINR = (val: number) =>
  `₹${Number(val || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

const formatDateShort = (iso?: string) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function InsurancePage() {
  const [policies, setPolicies] = useState<InsurancePolicyItem[]>([]);
  const [summary, setSummary] = useState<InsuranceSummary>({
    totalPolicies: 0,
    activeCount: 0,
    upcomingCount: 0,
    expiringSoonCount: 0,
    expiredCount: 0,
    totalSumInsured: 0,
    totalPremium: 0,
  });
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pageSize: 12,
    totalItems: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | InsuranceStatus>("ALL");
  const [typeFilter, setTypeFilter] = useState<string>("");

  const [assets, setAssets] = useState<AssetItem[]>([]);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<InsurancePolicyItem | null>(null);
  const [insuranceCompany, setInsuranceCompany] = useState("");
  const [policyNumber, setPolicyNumber] = useState("");
  const [policyType, setPolicyType] = useState<InsurancePolicyType>("ALL_RISK");
  const [sumInsured, setSumInsured] = useState("");
  const [premium, setPremium] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const [assetPickerSearch, setAssetPickerSearch] = useState("");
  const [notes, setNotes] = useState("");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [existingDocUrl, setExistingDocUrl] = useState<string | null>(null);
  const [removeExistingDoc, setRemoveExistingDoc] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<InsurancePolicyItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAssets = useCallback(async () => {
    try {
      const res = await assetApi.list({ page: 1, pageSize: 100 });
      setAssets(res.data || []);
    } catch {
      // ignore background load error
    }
  }, []);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  const fetchPolicies = useCallback(
    async (page = pagination.page) => {
      setLoading(true);
      try {
        const res = await insuranceApi.list({
          page,
          pageSize: pagination.pageSize,
          search: search.trim() || undefined,
          status: statusFilter === "ALL" ? undefined : statusFilter,
          policyType: (typeFilter || undefined) as InsurancePolicyType | undefined,
        });
        setPolicies(res.data || []);
        if (res.summary) setSummary(res.summary);
        if (res.pagination) setPagination(res.pagination);
      } catch (err) {
        toast.error(
          err instanceof ApiError ? err.message : "Failed to load insurance policies"
        );
      } finally {
        setLoading(false);
      }
    },
    [pagination.page, pagination.pageSize, search, statusFilter, typeFilter]
  );

  useEffect(() => {
    const t = setTimeout(() => fetchPolicies(1), 250);
    return () => clearTimeout(t);
  }, [search, statusFilter, typeFilter]);

  const filteredAssets = useMemo(() => {
    const q = assetPickerSearch.trim().toLowerCase();
    if (!q) return assets;
    return assets.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.assetTag.toLowerCase().includes(q) ||
        a.assetCode.toLowerCase().includes(q)
    );
  }, [assets, assetPickerSearch]);

  const openCreateModal = () => {
    setEditing(null);
    setInsuranceCompany("");
    setPolicyNumber("");
    setPolicyType("ALL_RISK");
    setSumInsured("");
    setPremium("");
    setStartDate(new Date().toISOString().slice(0, 10));
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    setEndDate(nextYear.toISOString().slice(0, 10));
    setSelectedAssetIds([]);
    setAssetPickerSearch("");
    setNotes("");
    setDocFile(null);
    setExistingDocUrl(null);
    setRemoveExistingDoc(false);
    setIsModalOpen(true);
  };

  const openEditModal = (policy: InsurancePolicyItem) => {
    setEditing(policy);
    setInsuranceCompany(policy.insuranceCompany);
    setPolicyNumber(policy.policyNumber);
    setPolicyType(policy.policyType);
    setSumInsured(String(policy.sumInsured));
    setPremium(String(policy.premium));
    setStartDate(policy.startDate.slice(0, 10));
    setEndDate(policy.endDate.slice(0, 10));
    setSelectedAssetIds(policy.assets.map((a) => a.id));
    setAssetPickerSearch("");
    setNotes(policy.notes || "");
    setDocFile(null);
    setExistingDocUrl(policy.documentUrl || null);
    setRemoveExistingDoc(false);
    setIsModalOpen(true);
  };

  const toggleAsset = (id: string) => {
    setSelectedAssetIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!insuranceCompany.trim() || insuranceCompany.trim().length < 2) {
      return toast.error("Insurance company must be at least 2 characters");
    }
    if (!policyNumber.trim()) {
      return toast.error("Policy number is required");
    }
    const sumVal = Number(sumInsured);
    const premVal = Number(premium);
    if (sumInsured === "" || Number.isNaN(sumVal) || sumVal < 0) {
      return toast.error("Enter a valid sum insured amount");
    }
    if (premium === "" || Number.isNaN(premVal) || premVal < 0) {
      return toast.error("Enter a valid premium amount");
    }
    if (!startDate || !endDate) {
      return toast.error("Select both start date and end date");
    }
    if (new Date(endDate) < new Date(startDate)) {
      return toast.error("Policy end date cannot be before start date");
    }

    setSaving(true);
    try {
      let policyId: string;
      if (editing) {
        const res = await insuranceApi.update(editing.id, {
          insuranceCompany: insuranceCompany.trim(),
          policyNumber: policyNumber.trim(),
          policyType,
          sumInsured: sumVal,
          premium: premVal,
          startDate,
          endDate,
          assetIds: selectedAssetIds,
          notes: notes.trim() || null,
        });
        policyId = res.data.id;
        if (removeExistingDoc && !docFile) {
          await insuranceApi.removeDocument(policyId);
        }
        toast.success("Insurance policy updated");
      } else {
        const res = await insuranceApi.create({
          insuranceCompany: insuranceCompany.trim(),
          policyNumber: policyNumber.trim(),
          policyType,
          sumInsured: sumVal,
          premium: premVal,
          startDate,
          endDate,
          assetIds: selectedAssetIds,
          notes: notes.trim() || undefined,
        });
        policyId = res.data.id;
        toast.success("Insurance policy created");
      }

      if (docFile) {
        try {
          await insuranceApi.uploadDocument(policyId, docFile);
        } catch (err) {
          toast.error(
            err instanceof ApiError
              ? `Policy saved, but document upload failed: ${err.message}`
              : "Policy saved, but document upload failed"
          );
        }
      }

      setIsModalOpen(false);
      await fetchPolicies(editing ? pagination.page : 1);
      loadAssets();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to save insurance policy"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await insuranceApi.remove(deleteTarget.id);
      toast.success("Insurance policy deleted");
      setDeleteTarget(null);
      await fetchPolicies(pagination.page);
      loadAssets();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to delete insurance policy"
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Coverage Overview Summary Card (Dashboard-style) */}
      <div className="rounded-2xl bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 p-4 sm:p-5 text-white shadow-lg shadow-primary-900/20 relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/15 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-white">
                Coverage Overview
              </p>
              <p className="text-xs text-white/85 mt-0.5 truncate">
                {summary.totalPolicies}{" "}
                {summary.totalPolicies === 1 ? "policy" : "policies"} managed
              </p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[10px] font-bold uppercase tracking-wider text-white shrink-0">
            {summary.totalPolicies}{" "}
            {summary.totalPolicies === 1 ? "Policy" : "Policies"}
          </span>
        </div>

        <div className="relative z-10 mt-3.5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-2xl sm:text-3xl font-bold tracking-tight">
              {formatINR(summary.totalSumInsured)}
            </p>
            <p className="text-xs text-white/80 mt-0.5">
              Total sum insured &bull; Live coverage
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-[11px] uppercase tracking-wider text-white/80">
              Annual Premium
            </p>
            <p className="text-lg sm:text-xl font-bold text-white">
              {formatINR(summary.totalPremium)}
            </p>
          </div>
        </div>
      </div>

      {/* Insurance KPI Cards (outside banner, Dashboard-style) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
        {[
          {
            label: "Active Policies",
            value: summary.activeCount,
            icon: ShieldCheck,
            cls: "text-emerald-600",
          },
          {
            label: "Upcoming",
            value: summary.upcomingCount,
            icon: Clock,
            cls: "text-sky-600",
          },
          {
            label: "Expiring Soon",
            value: summary.expiringSoonCount,
            icon: ShieldAlert,
            cls: "text-amber-500",
          },
          {
            label: "Expired",
            value: summary.expiredCount,
            icon: ShieldX,
            cls: "text-rose-500",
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

      {/* Filters & Search */}
      <div className="bg-white rounded-2xl border border-[#e9ecef] p-4 space-y-3.5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-[#6c757d] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, policy no., asset..."
              className={cn(inputCls, "pl-10")}
            />
          </div>

          <div className="w-full md:w-52 shrink-0">
            <SearchableDropdown
              placeholder="All Policy Types"
              value={typeFilter}
              onValueChange={setTypeFilter}
              options={POLICY_TYPE_OPTIONS}
              allOption={{ value: "", label: "All Policy Types" }}
              showInitials={false}
              isClearable
            />
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap md:ml-auto"
          >
            <Plus className="w-4 h-4" />
            Add Policy
          </button>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            {STATUS_CHIPS.map((chip) => {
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
                      : "bg-[#f8f9fa] dark:bg-slate-950 text-[#495057] dark:text-slate-300 border-[#e9ecef] dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
                  )}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
          <span className="text-xs font-medium text-[#6c757d] dark:text-slate-400">
            {policies.length} showing ({pagination.totalItems} total)
          </span>
        </div>
      </div>

      {/* Policies Grid */}
      {loading ? (
        <CardGridSkeleton count={6} columns={3} />
      ) : policies.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800">
          <TableEmptyState
            message="No insurance policies found."
            description="Add a policy to track coverage amounts, renewal dates, documents, and protected assets."
            action={
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Policy
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {policies.map((policy) => {
            const st = STATUS_STYLE[policy.status];
            return (
              <div
                key={policy.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 p-5 flex flex-col gap-4 hover:shadow-md transition-shadow"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-primary-600 dark:text-blue-300 flex items-center justify-center shrink-0">
                      <Shield className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-[#212529] dark:text-slate-100 truncate">
                        {policy.insuranceCompany}
                      </h3>
                      <p className="text-xs text-[#6c757d] dark:text-slate-400 truncate mt-0.5">
                        Policy: {policy.policyNumber}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "px-2.5 py-1 rounded-full text-[11px] font-semibold border shrink-0",
                      st.cls
                    )}
                  >
                    {st.label}
                  </span>
                </div>

                {/* Sum Insured & Premium */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 px-3 py-2.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Sum Insured
                    </p>
                    <p className="text-sm font-bold text-emerald-800 dark:text-emerald-200 mt-1">
                      {formatINR(policy.sumInsured)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-[#e9ecef] dark:border-slate-700/60 px-3 py-2.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#495057] dark:text-slate-400 flex items-center gap-1">
                      <IndianRupee className="w-3.5 h-3.5" />
                      Premium
                    </p>
                    <p className="text-sm font-bold text-primary-600 dark:text-blue-200 mt-1">
                      {formatINR(policy.premium)}
                    </p>
                  </div>
                </div>

                {/* Meta */}
                <div className="flex items-center justify-between gap-2 text-xs text-[#6c757d] dark:text-slate-400">
                  <span className="font-medium text-[#495057] dark:text-slate-300">
                    {POLICY_TYPE_LABELS[policy.policyType]}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatDateShort(policy.startDate)} – {formatDateShort(policy.endDate)}
                  </span>
                </div>

                {/* Covered Assets */}
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#6c757d] dark:text-slate-400 mb-2">
                    Covered Assets ({policy.coveredAssetCount})
                  </p>
                  {policy.assets.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {policy.assets.slice(0, 4).map((a) => (
                        <span
                          key={a.id}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-[#f8f9fa] dark:bg-slate-800 border border-[#e9ecef] dark:border-slate-700 text-[#212529] dark:text-slate-200"
                        >
                          {a.name} · {a.assetTag}
                        </span>
                      ))}
                      {policy.assets.length > 4 && (
                        <span className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-[#6c757d]">
                          +{policy.assets.length - 4} more
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-[#adb5bd]">No assets linked</p>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#e9ecef] dark:border-slate-800 mt-auto">
                  {policy.documentUrl ? (
                    <a
                      href={getAssetUrl(policy.documentUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-700 bg-[#f8f9fa] dark:bg-slate-800 text-xs font-semibold text-primary-600 dark:text-blue-300 hover:bg-primary-50 dark:hover:bg-slate-700 transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      View Document
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-xs text-[#adb5bd]">No document</span>
                  )}

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(policy)}
                      className="p-2 rounded-lg text-[#495057] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      title="Edit Policy"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(policy)}
                      className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      title="Delete Policy"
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
              onClick={() => fetchPolicies(pagination.page - 1)}
              className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => fetchPolicies(pagination.page + 1)}
              className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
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
            {/* Header */}
            <div className="bg-gradient-to-r from-primary-800 to-primary-600 text-white px-5 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-base leading-tight">
                    {editing ? "Edit Policy" : "New Insurance Policy"}
                  </h2>
                  <p className="text-xs text-white/85">
                    Policy details, validity, document and covered assets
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

            <form
              onSubmit={handleSubmit}
              className="flex-1 overflow-y-auto p-5 space-y-5"
            >
              {/* Policy Details */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-[#212529] dark:text-slate-100">
                  <Building2 className="w-4 h-4 text-primary-600" />
                  Policy Details
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Insurance Company *
                    </label>
                    <input
                      type="text"
                      value={insuranceCompany}
                      onChange={(e) => setInsuranceCompany(e.target.value)}
                      placeholder="e.g. HDFC ERGO, ICICI Lombard"
                      className={inputCls}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Policy Number *
                    </label>
                    <input
                      type="text"
                      value={policyNumber}
                      onChange={(e) => setPolicyNumber(e.target.value)}
                      placeholder="e.g. POL-556865"
                      className={inputCls}
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    Policy Type
                  </label>
                  <SearchableDropdown
                    value={policyType}
                    onValueChange={(v) =>
                      setPolicyType((v || "ALL_RISK") as InsurancePolicyType)
                    }
                    options={POLICY_TYPE_OPTIONS}
                    placeholder="Select policy type"
                    showInitials={false}
                    isClearable={false}
                  />
                </div>
              </div>

              {/* Coverage & Premium */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-[#212529] dark:text-slate-100">
                  <IndianRupee className="w-4 h-4 text-emerald-600" />
                  Coverage & Premium
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Sum Insured (₹) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={sumInsured}
                      onChange={(e) => setSumInsured(e.target.value)}
                      placeholder="100000"
                      className={inputCls}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Premium (₹) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={premium}
                      onChange={(e) => setPremium(e.target.value)}
                      placeholder="5200"
                      className={inputCls}
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Policy Validity */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-[#212529] dark:text-slate-100">
                  <Calendar className="w-4 h-4 text-primary-600" />
                  Policy Validity
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Policy Start Date *
                    </label>
                    <DatePicker
                      value={startDate}
                      onChange={setStartDate}
                      placeholder="Select start date"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Policy End Date *
                    </label>
                    <DatePicker
                      value={endDate}
                      onChange={setEndDate}
                      minDate={startDate || undefined}
                      placeholder="Select end date"
                    />
                  </div>
                </div>
              </div>

              {/* Covered Assets Multi-Select */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#212529] dark:text-slate-100">
                    Covered Assets ({selectedAssetIds.length} selected)
                  </span>
                  {selectedAssetIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedAssetIds([])}
                      className="text-xs text-rose-500 hover:underline cursor-pointer"
                    >
                      Clear all
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={assetPickerSearch}
                  onChange={(e) => setAssetPickerSearch(e.target.value)}
                  placeholder="Filter assets by name, code, or tag..."
                  className={cn(inputCls, "py-2 text-xs")}
                />
                <div className="max-h-40 overflow-y-auto rounded-xl border border-[#e9ecef] dark:border-slate-800 divide-y divide-[#e9ecef] dark:divide-slate-800">
                  {filteredAssets.length === 0 ? (
                    <p className="p-3 text-xs text-center text-[#6c757d]">
                      No assets available
                    </p>
                  ) : (
                    filteredAssets.map((a) => {
                      const checked = selectedAssetIds.includes(a.id);
                      return (
                        <label
                          key={a.id}
                          className={cn(
                            "flex items-center gap-3 px-3 py-2.5 text-xs cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60",
                            checked && "bg-primary-50/60 dark:bg-primary-950/30"
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleAsset(a.id)}
                            className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-[#212529] dark:text-slate-100 truncate">
                              {a.name}
                            </p>
                            <p className="text-[11px] text-[#6c757d]">
                              {a.assetCode} · {a.assetTag}
                            </p>
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Policy Document Upload */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-[#212529] dark:text-slate-100 block">
                  Policy Document (PDF / Image)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    if (f) {
                      setDocFile(f);
                      setRemoveExistingDoc(false);
                    }
                  }}
                />
                {docFile ? (
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/30 dark:border-emerald-800 text-xs">
                    <span className="truncate font-medium text-emerald-800 dark:text-emerald-200">
                      {docFile.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDocFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      className="text-rose-500 hover:bg-rose-100 rounded p-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : existingDocUrl && !removeExistingDoc ? (
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-[#e9ecef] dark:border-slate-700 bg-[#f8f9fa] dark:bg-slate-800/50 text-xs">
                    <a
                      href={getAssetUrl(existingDocUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium text-primary-600 hover:underline truncate"
                    >
                      <FileText className="w-4 h-4 shrink-0" />
                      Attached Policy Document
                    </a>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-xs font-semibold text-primary-600 hover:underline cursor-pointer"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => setRemoveExistingDoc(true)}
                        className="text-rose-500 hover:bg-rose-50 rounded p-1 cursor-pointer"
                        title="Remove document"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-[#cbd5e1] dark:border-slate-700 hover:border-primary-400 text-xs font-semibold text-[#495057] dark:text-slate-300 transition-colors cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-primary-600" />
                    Add Policy Document (PDF / Image)
                  </button>
                )}
              </div>

              {/* Notes */}
              <div>
                <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Additional coverage terms or renewal reminders..."
                  className={cn(inputCls, "resize-none")}
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#e9ecef] dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#e9ecef] dark:border-slate-700 text-sm font-semibold text-[#495057] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editing ? "Save Changes" : "Add Policy"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        toggle={() => !deleting && setDeleteTarget(null)}
        title="Delete Insurance Policy"
        message={
          deleteTarget
            ? `Are you sure you want to delete policy "${deleteTarget.policyNumber}" (${deleteTarget.insuranceCompany})?`
            : ""
        }
        confirmText="Delete"
        isLoading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
