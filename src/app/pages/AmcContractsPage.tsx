import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileCheck2,
  FileText,
  IndianRupee,
  Loader2,
  Pencil,
  Plus,
  Search,
  Store,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { amcContractApi, assetApi, vendorApi } from "@/lib/api-services";
import { ApiError, getAssetUrl } from "@/lib/api-client";
import type {
  AmcContractItem,
  AmcContractStatus,
  AmcContractType,
  AssetItem,
  CoverageScope,
  Pagination,
  PaymentFrequency,
  ServiceFrequency,
  VendorItem,
} from "@/lib/types";
import { DeleteModal } from "@/app/components/ui/delete-modal";
import { TableEmptyState } from "@/app/components/ui/table-empty-state";
import { SearchableDropdown } from "@/app/components/ui/searchable-dropdown";
import { DatePicker } from "@/app/components/ui/date-picker";
import { CardGridSkeleton } from "@/app/components/ui/shimmer";
import { cn } from "@/lib/utils";

const TYPE_OPTIONS = [
  { value: "AMC", label: "AMC" },
  { value: "CAMC", label: "CAMC" },
];

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Active" },
  { value: "DRAFT", label: "Draft" },
  { value: "EXPIRED", label: "Expired" },
  { value: "RENEWED", label: "Renewed" },
];

const SERVICE_FREQ_OPTIONS = [
  { value: "MONTHLY", label: "Monthly" },
  { value: "QUARTERLY", label: "Quarterly" },
  { value: "HALF_YEARLY", label: "Half-Yearly" },
  { value: "YEARLY", label: "Yearly" },
];

const PAYMENT_FREQ_OPTIONS = [
  { value: "ONE_TIME", label: "One-time" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "QUARTERLY", label: "Quarterly" },
  { value: "HALF_YEARLY", label: "Half-Yearly" },
  { value: "YEARLY", label: "Yearly" },
];

const SCOPE_OPTIONS: Array<{ value: CoverageScope; label: string }> = [
  { value: "LABOUR", label: "Labour" },
  { value: "SPARE_PARTS", label: "Spare Parts" },
  { value: "SERVICING", label: "Servicing" },
  { value: "REPAIRS", label: "Repairs" },
];

const STATUS_STYLE: Record<AmcContractStatus, { label: string; cls: string }> = {
  ACTIVE: {
    label: "Active",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
  },
  DRAFT: {
    label: "Draft",
    cls: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  },
  EXPIRED: {
    label: "Expired",
    cls: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800",
  },
  RENEWED: {
    label: "Renewed",
    cls: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800",
  },
};

const labelOf = (opts: Array<{ value: string; label: string }>, v?: string) =>
  opts.find((o) => o.value === v)?.label || v || "—";

const formatINR = (val?: number | null) =>
  val !== null && val !== undefined
    ? `₹${Number(val).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`
    : "—";

const formatDateShort = (iso?: string) => {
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

export default function AmcContractsPage() {
  const [contracts, setContracts] = useState<AmcContractItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pageSize: 12,
    totalItems: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | AmcContractStatus>("ALL");
  const [typeFilter, setTypeFilter] = useState("");

  const [vendors, setVendors] = useState<VendorItem[]>([]);
  const [assets, setAssets] = useState<AssetItem[]>([]);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<AmcContractItem | null>(null);
  const [title, setTitle] = useState("");
  const [contractNumber, setContractNumber] = useState("");
  const [creationDate, setCreationDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [contractType, setContractType] = useState<AmcContractType>("AMC");
  const [status, setStatus] = useState<AmcContractStatus>("ACTIVE");
  const [vendorId, setVendorId] = useState("");
  const [vendorName, setVendorName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [vendorAddress, setVendorAddress] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [numberOfVisits, setNumberOfVisits] = useState("");
  const [serviceFrequency, setServiceFrequency] =
    useState<ServiceFrequency>("QUARTERLY");
  const [amount, setAmount] = useState("");
  const [paymentFrequency, setPaymentFrequency] =
    useState<PaymentFrequency>("QUARTERLY");
  const [paymentTerms, setPaymentTerms] = useState("");
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const [assetPickerSearch, setAssetPickerSearch] = useState("");
  const [coverageScope, setCoverageScope] = useState<CoverageScope[]>([]);
  const [remarks, setRemarks] = useState("");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [existingDocUrl, setExistingDocUrl] = useState<string | null>(null);
  const [removeExistingDoc, setRemoveExistingDoc] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<AmcContractItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadRefs = useCallback(async () => {
    const [v, a] = await Promise.allSettled([
      vendorApi.list({ page: 1, pageSize: 100 }),
      assetApi.list({ page: 1, pageSize: 100 }),
    ]);
    if (v.status === "fulfilled") setVendors(v.value.data || []);
    if (a.status === "fulfilled") setAssets(a.value.data || []);
  }, []);

  useEffect(() => {
    loadRefs();
  }, [loadRefs]);

  const fetchContracts = useCallback(
    async (page = pagination.page) => {
      setLoading(true);
      try {
        const res = await amcContractApi.list({
          page,
          pageSize: pagination.pageSize,
          search: search.trim() || undefined,
          status: statusFilter === "ALL" ? undefined : statusFilter,
          contractType: (typeFilter || undefined) as AmcContractType | undefined,
        });
        setContracts(res.data || []);
        if (res.pagination) setPagination(res.pagination);
      } catch (err) {
        toast.error(
          err instanceof ApiError ? err.message : "Failed to load contracts"
        );
      } finally {
        setLoading(false);
      }
    },
    [pagination.page, pagination.pageSize, search, statusFilter, typeFilter]
  );

  useEffect(() => {
    const t = setTimeout(() => fetchContracts(1), 250);
    return () => clearTimeout(t);
  }, [search, statusFilter, typeFilter]);

  const vendorOptions = useMemo(
    () =>
      vendors.map((v) => ({
        value: v.id,
        label: `${v.name} (${v.code})`,
      })),
    [vendors]
  );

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

  const handleVendorChange = (id: string) => {
    setVendorId(id);
    const v = vendors.find((x) => x.id === id);
    if (v) {
      setVendorName(v.name);
      setContactPerson(v.contactPerson);
      setContactPhone(v.phone);
      setVendorAddress(
        `${v.streetAddress}, ${v.city}, ${v.state} - ${v.pinCode}`
      );
      setGstNumber(v.gstNumber || "");
    }
  };

  const openCreateModal = () => {
    setEditing(null);
    setTitle("");
    setContractNumber("");
    setCreationDate(new Date().toISOString().slice(0, 10));
    setContractType("AMC");
    setStatus("ACTIVE");
    setVendorId("");
    setVendorName("");
    setContactPerson("");
    setContactPhone("");
    setVendorAddress("");
    setGstNumber("");
    setStartDate(new Date().toISOString().slice(0, 10));
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    setEndDate(nextYear.toISOString().slice(0, 10));
    setNumberOfVisits("4");
    setServiceFrequency("QUARTERLY");
    setAmount("");
    setPaymentFrequency("QUARTERLY");
    setPaymentTerms("");
    setSelectedAssetIds([]);
    setAssetPickerSearch("");
    setCoverageScope([]);
    setRemarks("");
    setDocFile(null);
    setExistingDocUrl(null);
    setRemoveExistingDoc(false);
    setIsModalOpen(true);
  };

  const openEditModal = (c: AmcContractItem) => {
    setEditing(c);
    setTitle(c.title);
    setContractNumber(c.contractNumber);
    setCreationDate(c.creationDate.slice(0, 10));
    setContractType(c.contractType);
    setStatus(c.status);
    setVendorId(c.vendorId || "");
    setVendorName(c.vendorName || "");
    setContactPerson(c.contactPerson || "");
    setContactPhone(c.contactPhone || "");
    setVendorAddress(c.vendorAddress || "");
    setGstNumber(c.gstNumber || "");
    setStartDate(c.startDate.slice(0, 10));
    setEndDate(c.endDate.slice(0, 10));
    setNumberOfVisits(
      c.numberOfVisits !== null && c.numberOfVisits !== undefined
        ? String(c.numberOfVisits)
        : ""
    );
    setServiceFrequency(c.serviceFrequency);
    setAmount(c.amount !== null && c.amount !== undefined ? String(c.amount) : "");
    setPaymentFrequency(c.paymentFrequency);
    setPaymentTerms(c.paymentTerms || "");
    setSelectedAssetIds(c.assets.map((a) => a.id));
    setAssetPickerSearch("");
    setCoverageScope(c.coverageScope || []);
    setRemarks(c.remarks || "");
    setDocFile(null);
    setExistingDocUrl(c.documentUrl || null);
    setRemoveExistingDoc(false);
    setIsModalOpen(true);
  };

  const toggleScope = (s: CoverageScope) => {
    setCoverageScope((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
  };

  const toggleAsset = (id: string) => {
    setSelectedAssetIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleQuickStatus = async (c: AmcContractItem, next: AmcContractStatus) => {
    try {
      await amcContractApi.updateStatus(c.id, next);
      toast.success(`Contract marked as ${STATUS_STYLE[next].label}`);
      await fetchContracts(pagination.page);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to update status"
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || title.trim().length < 2) {
      return toast.error("Contract title must be at least 2 characters");
    }
    if (!contractNumber.trim()) {
      return toast.error("Contract number is required");
    }
    if (!startDate || !endDate) {
      return toast.error("Select both start date and end date");
    }
    if (new Date(endDate) < new Date(startDate)) {
      return toast.error("Contract end date cannot be before start date");
    }
    if (contactPhone.trim() && !/^\d{10}$/.test(contactPhone.trim())) {
      return toast.error("Contact number must be exactly 10 digits");
    }

    setSaving(true);
    try {
      let contractId: string;
      const base = {
        title: title.trim(),
        contractNumber: contractNumber.trim(),
        creationDate: creationDate || undefined,
        contractType,
        status,
        startDate,
        endDate,
        serviceFrequency,
        paymentFrequency,
        assetIds: selectedAssetIds,
        coverageScope,
      };

      if (editing) {
        const res = await amcContractApi.update(editing.id, {
          ...base,
          vendorId: vendorId || null,
          vendorName: vendorName.trim() || null,
          contactPerson: contactPerson.trim() || null,
          contactPhone: contactPhone.trim() || null,
          vendorAddress: vendorAddress.trim() || null,
          gstNumber: gstNumber.trim().toUpperCase() || null,
          numberOfVisits: numberOfVisits ? Number(numberOfVisits) : null,
          amount: amount !== "" ? Number(amount) : null,
          paymentTerms: paymentTerms.trim() || null,
          remarks: remarks.trim() || null,
        });
        contractId = res.data.id;
        if (removeExistingDoc && !docFile) {
          await amcContractApi.removeDocument(contractId);
        }
        toast.success("AMC/CAMC contract updated");
      } else {
        const res = await amcContractApi.create({
          ...base,
          vendorId: vendorId || undefined,
          vendorName: vendorName.trim() || undefined,
          contactPerson: contactPerson.trim() || undefined,
          contactPhone: contactPhone.trim() || undefined,
          vendorAddress: vendorAddress.trim() || undefined,
          gstNumber: gstNumber.trim().toUpperCase() || undefined,
          numberOfVisits: numberOfVisits ? Number(numberOfVisits) : undefined,
          amount: amount !== "" ? Number(amount) : undefined,
          paymentTerms: paymentTerms.trim() || undefined,
          remarks: remarks.trim() || undefined,
        });
        contractId = res.data.id;
        toast.success("AMC/CAMC contract created");
      }

      if (docFile) {
        try {
          await amcContractApi.uploadDocument(contractId, docFile);
        } catch (err) {
          toast.error(
            err instanceof ApiError
              ? `Contract saved, but document upload failed: ${err.message}`
              : "Contract saved, but document upload failed"
          );
        }
      }

      setIsModalOpen(false);
      await fetchContracts(editing ? pagination.page : 1);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to save contract"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await amcContractApi.remove(deleteTarget.id);
      toast.success("Contract deleted");
      setDeleteTarget(null);
      await fetchContracts(pagination.page);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to delete contract"
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Action Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 p-4 space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative w-full md:w-80 shrink-0">
            <Search className="w-4 h-4 text-[#6c757d] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search contract no, title, or vendor..."
              className={cn(inputCls, "pl-10")}
            />
          </div>
          <div className="w-full md:w-52 shrink-0">
            <SearchableDropdown
              placeholder="All Types"
              value={typeFilter}
              onValueChange={setTypeFilter}
              options={TYPE_OPTIONS}
              allOption={{ value: "", label: "All Types" }}
              showInitials={false}
              isClearable
            />
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="md:ml-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Contract
          </button>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            {(
              [
                { value: "ALL", label: "All" },
                { value: "ACTIVE", label: "Active" },
                { value: "DRAFT", label: "Draft" },
                { value: "EXPIRED", label: "Expired" },
                { value: "RENEWED", label: "Renewed" },
              ] as const
            ).map((chip) => {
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
            {pagination.totalItems} contracts
          </span>
        </div>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <CardGridSkeleton count={6} columns={3} />
      ) : contracts.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800">
          <TableEmptyState
            message="No AMC / CAMC contracts found."
            description="Add an AMC or CAMC contract to track vendor details, service visits, payment terms, and covered assets."
            action={
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 text-white text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Contract
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {contracts.map((c) => {
            const st = STATUS_STYLE[c.status];
            return (
              <div
                key={c.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 p-5 flex flex-col gap-3.5 hover:shadow-md transition-shadow"
              >
                {/* Top chips + actions */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-blue-50 text-primary-600 dark:bg-blue-950/50 dark:text-blue-300">
                      {c.contractType}
                    </span>
                    <span className="text-xs font-semibold text-[#6c757d] dark:text-slate-400 truncate">
                      {c.contractNumber}
                    </span>
                  </div>
                  <span
                    className={cn(
                      "px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0",
                      st.cls
                    )}
                  >
                    {st.label}
                  </span>
                </div>

                {/* Title & Vendor */}
                <div>
                  <h3 className="font-bold text-[#212529] dark:text-slate-100 leading-snug">
                    {c.title}
                  </h3>
                  {(c.vendorName || c.vendor?.name) && (
                    <p className="text-xs text-[#6c757d] dark:text-slate-400 mt-1 inline-flex items-center gap-1.5">
                      <Store className="w-3.5 h-3.5" />
                      Vendor: {c.vendorName || c.vendor?.name}
                    </p>
                  )}
                </div>

                {/* Validity & Amount */}
                <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-[#e9ecef] dark:border-slate-800 text-xs">
                  <div>
                    <p className="text-[11px] text-[#6c757d] dark:text-slate-400">
                      Validity
                    </p>
                    <p className="font-semibold text-[#212529] dark:text-slate-100 mt-0.5">
                      {formatDateShort(c.startDate)} – {formatDateShort(c.endDate)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-[#6c757d] dark:text-slate-400">
                      Contract Amount
                    </p>
                    <p className="font-bold text-primary-600 dark:text-blue-300 mt-0.5">
                      {formatINR(c.amount)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-[#6c757d] dark:text-slate-400">
                  <span>Assets Covered: {c.coveredAssetCount}</span>
                  <span className="font-semibold text-primary-600 dark:text-blue-300">
                    Frequency: {labelOf(SERVICE_FREQ_OPTIONS, c.serviceFrequency)}
                  </span>
                </div>

                {c.coverageScope.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {c.coverageScope.map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#f8f9fa] dark:bg-slate-800 text-[#495057] dark:text-slate-300 border border-[#e9ecef] dark:border-slate-700"
                      >
                        {labelOf(SCOPE_OPTIONS, s)}
                      </span>
                    ))}
                  </div>
                )}

                {/* Footer */}
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#e9ecef] dark:border-slate-800 mt-auto">
                  {c.documentUrl ? (
                    <a
                      href={getAssetUrl(c.documentUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-700 bg-[#f8f9fa] dark:bg-slate-800 text-xs font-semibold text-primary-600 dark:text-blue-300 hover:bg-primary-50 transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Document
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <select
                      value={c.status}
                      onChange={(e) =>
                        handleQuickStatus(c, e.target.value as AmcContractStatus)
                      }
                      aria-label="Update contract status"
                      className="px-2 py-1 rounded-lg border border-[#e9ecef] dark:border-slate-700 bg-[#f8f9fa] dark:bg-slate-800 text-[11px] font-semibold text-[#495057] dark:text-slate-300 cursor-pointer"
                    >
                      {STATUS_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(c)}
                      className="p-2 rounded-lg text-[#495057] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      title="Edit contract"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(c)}
                      className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      title="Delete contract"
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
              onClick={() => fetchContracts(pagination.page - 1)}
              className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-700 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => fetchContracts(pagination.page + 1)}
              className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-700 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Create / Edit Contract Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-primary-800 to-primary-600 text-white px-5 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <FileCheck2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-base leading-tight">
                    {editing ? "Edit AMC / CAMC Contract" : "New AMC / CAMC Contract"}
                  </h2>
                  <p className="text-xs text-white/85">
                    Contract details, vendor, validity, scope and covered assets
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
              {/* Basic Contract Information */}
              <div className="space-y-3">
                <p className="text-sm font-bold text-[#212529] dark:text-slate-100">
                  Basic Contract Information
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Contract Title / Name *
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Annual IT Hardware AMC"
                      className={inputCls}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Contract Number *
                    </label>
                    <input
                      type="text"
                      value={contractNumber}
                      onChange={(e) => setContractNumber(e.target.value)}
                      placeholder="e.g. AMC-59888"
                      className={inputCls}
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Creation Date
                    </label>
                    <DatePicker
                      value={creationDate}
                      onChange={setCreationDate}
                      placeholder="Select date"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Contract Type
                    </label>
                    <SearchableDropdown
                      value={contractType}
                      onValueChange={(v) =>
                        setContractType((v || "AMC") as AmcContractType)
                      }
                      options={TYPE_OPTIONS}
                      showInitials={false}
                      isClearable={false}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Status
                    </label>
                    <SearchableDropdown
                      value={status}
                      onValueChange={(v) =>
                        setStatus((v || "ACTIVE") as AmcContractStatus)
                      }
                      options={STATUS_OPTIONS}
                      showInitials={false}
                      isClearable={false}
                    />
                  </div>
                </div>
              </div>

              {/* Vendor / Service Provider Details */}
              <div className="space-y-3">
                <p className="text-sm font-bold text-[#212529] dark:text-slate-100 inline-flex items-center gap-2">
                  <Store className="w-4 h-4 text-primary-600" />
                  Vendor / Service Provider Details
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Select Vendor
                    </label>
                    <SearchableDropdown
                      value={vendorId}
                      onValueChange={handleVendorChange}
                      options={vendorOptions}
                      placeholder="Select vendor (auto-fills details)"
                      showInitials={false}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Vendor Name
                    </label>
                    <input
                      type="text"
                      value={vendorName}
                      onChange={(e) => setVendorName(e.target.value)}
                      placeholder="Vendor / company name"
                      className={inputCls}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Contact Person
                    </label>
                    <input
                      type="text"
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Contact Number (10 digits)
                    </label>
                    <input
                      type="text"
                      maxLength={10}
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      GSTIN
                    </label>
                    <input
                      type="text"
                      maxLength={15}
                      value={gstNumber}
                      onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                      className={inputCls}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    Vendor Address
                  </label>
                  <input
                    type="text"
                    value={vendorAddress}
                    onChange={(e) => setVendorAddress(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              {/* Contract Validity & Service Frequency */}
              <div className="space-y-3">
                <p className="text-sm font-bold text-[#212529] dark:text-slate-100 inline-flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-primary-600" />
                  Contract Validity & Service Frequency
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Start Date *
                    </label>
                    <DatePicker
                      value={startDate}
                      onChange={setStartDate}
                      placeholder="Select start date"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      End Date *
                    </label>
                    <DatePicker
                      value={endDate}
                      onChange={setEndDate}
                      minDate={startDate || undefined}
                      placeholder="Select end date"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      No. of Visits
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={numberOfVisits}
                      onChange={(e) => setNumberOfVisits(e.target.value)}
                      placeholder="4"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Service Frequency
                    </label>
                    <SearchableDropdown
                      value={serviceFrequency}
                      onValueChange={(v) =>
                        setServiceFrequency(
                          (v || "QUARTERLY") as ServiceFrequency
                        )
                      }
                      options={SERVICE_FREQ_OPTIONS}
                      showInitials={false}
                      isClearable={false}
                    />
                  </div>
                </div>
              </div>

              {/* Financial & Payment Terms */}
              <div className="space-y-3">
                <p className="text-sm font-bold text-[#212529] dark:text-slate-100 inline-flex items-center gap-2">
                  <IndianRupee className="w-4 h-4 text-emerald-600" />
                  Financial & Payment Terms
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Amount (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="25000"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                      Payment Frequency
                    </label>
                    <SearchableDropdown
                      value={paymentFrequency}
                      onValueChange={(v) =>
                        setPaymentFrequency(
                          (v || "QUARTERLY") as PaymentFrequency
                        )
                      }
                      options={PAYMENT_FREQ_OPTIONS}
                      showInitials={false}
                      isClearable={false}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                    Payment Terms
                  </label>
                  <input
                    type="text"
                    value={paymentTerms}
                    onChange={(e) => setPaymentTerms(e.target.value)}
                    placeholder="e.g. 50% advance, 50% after 2nd visit"
                    className={inputCls}
                  />
                </div>
              </div>

              {/* Coverage Scope */}
              <div className="space-y-2.5">
                <p className="text-sm font-bold text-[#212529] dark:text-slate-100">
                  Coverage Details (Scope of Work)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {SCOPE_OPTIONS.map((opt) => {
                    const checked = coverageScope.includes(opt.value);
                    return (
                      <label
                        key={opt.value}
                        className={cn(
                          "flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors",
                          checked
                            ? "bg-primary-50 border-primary-300 text-primary-700 dark:bg-primary-950/40 dark:border-primary-700 dark:text-primary-300"
                            : "bg-[#f8f9fa] border-[#e9ecef] text-[#495057] dark:bg-slate-950 dark:border-slate-800 dark:text-slate-300"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleScope(opt.value)}
                          className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                        />
                        {opt.label}
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Covered Assets */}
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
                <div className="max-h-36 overflow-y-auto rounded-xl border border-[#e9ecef] dark:border-slate-800 divide-y divide-[#e9ecef] dark:divide-slate-800">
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
                            "flex items-center gap-3 px-3 py-2 text-xs cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60",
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

              {/* Document Upload */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-[#212529] dark:text-slate-100 block">
                  Contract Document (PDF / Image)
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
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 text-xs">
                    <span className="truncate font-medium text-emerald-800">
                      {docFile.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDocFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      className="text-rose-500 p-1 cursor-pointer"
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
                      Attached Contract Document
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
                        className="text-rose-500 p-1 cursor-pointer"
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
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-[#cbd5e1] dark:border-slate-700 hover:border-primary-400 text-xs font-semibold text-[#495057] dark:text-slate-300 cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-primary-600" />
                    Upload Contract Document
                  </button>
                )}
              </div>

              {/* Remarks */}
              <div>
                <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                  Remarks / Notes
                </label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Contract terms or notes..."
                  className={cn(inputCls, "resize-none")}
                />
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
                  {editing ? "Save Changes" : "Save Contract"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        toggle={() => !deleting && setDeleteTarget(null)}
        title="Delete AMC / CAMC Contract"
        message={
          deleteTarget
            ? `Are you sure you want to delete contract "${deleteTarget.title}" (${deleteTarget.contractNumber})?`
            : ""
        }
        confirmText="Delete"
        isLoading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
