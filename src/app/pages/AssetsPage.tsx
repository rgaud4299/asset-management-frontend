import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  BarChart3,
  Building2,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  DoorOpen,
  Eye,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  Info,
  Layers,
  Loader2,
  Lock,
  MapPin,
  MoreVertical,
  Package,
  Pencil,
  Percent,
  Plus,
  QrCode,
  Receipt,
  Save,
  Search,
  ShieldCheck,
  Table2,
  Trash2,
  TrendingDown,
  Upload,
  X,
} from "lucide-react";
import {
  assetApi,
  categoryApi,
  locationApi,
  subcategoryApi,
  vendorApi,
} from "@/lib/api-services";
import { ApiError, getAssetUrl } from "@/lib/api-client";
import type {
  AssetCondition,
  AssetItem,
  AssetStatus,
  AssetType,
  BulkAssetUploadResult,
  Category,
  DepreciationFrequency,
  DepreciationMethod,
  LocationItem,
  Pagination,
  Subcategory,
  VendorItem,
} from "@/lib/types";
import { DeleteModal } from "@/app/components/ui/delete-modal";
import { TableEmptyState } from "@/app/components/ui/table-empty-state";
import { SearchableDropdown } from "@/app/components/ui/searchable-dropdown";
import { DatePicker } from "@/app/components/ui/date-picker";
import { CardGridSkeleton } from "@/app/components/ui/shimmer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/app/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const STATUS_TABS: { value: "ALL" | "ACTIVE" | AssetStatus; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "AVAILABLE", label: "Available" },
  { value: "ASSIGNED", label: "Assigned" },
  { value: "UNDER_MAINTENANCE", label: "Under Maintenance" },
  { value: "DAMAGED", label: "Damaged" },
  { value: "LOST", label: "Lost" },
  { value: "STOLEN", label: "Stolen" },
  { value: "RETIRED", label: "Retired" },
  { value: "DISPOSED", label: "Disposed" },
];

const STATUS_BADGE_MAP: Record<AssetStatus, string> = {
  AVAILABLE: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400",
  ASSIGNED: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400",
  UNDER_MAINTENANCE: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
  DAMAGED: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400",
  LOST: "bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-400",
  STOLEN: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400",
  RETIRED: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
  DISPOSED: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
};

const formatEnum = (v: string) =>
  v
    .split("_")
    .map((p) => p[0] + p.slice(1).toLowerCase())
    .join(" ");

interface DepreciationPreview {
  cost: number;
  rate: number;
  elapsedYears: number;
  bookValue: number;
  annualDepCost: number;
  periodCost: number;
  freqLabel: string;
  freqUnit: string;
}

function computeDepreciationPreview(
  costStr: string,
  rateStr: string,
  purchaseDateStr: string,
  method: DepreciationMethod,
  frequency: DepreciationFrequency
): DepreciationPreview | null {
  const cost = Number(costStr);
  if (!costStr || Number.isNaN(cost) || cost <= 0) return null;
  const rate = Number(rateStr);
  const hasRate = rateStr !== "" && !Number.isNaN(rate) && rate > 0;
  const pd = purchaseDateStr ? new Date(purchaseDateStr) : null;
  const validDate = Boolean(pd && !Number.isNaN(pd.getTime()));
  const elapsedYears = validDate && pd
    ? Math.max(0, (Date.now() - pd.getTime()) / (365.25 * 24 * 3600 * 1000))
    : 0;

  let rawBookValue = cost;
  if (hasRate && validDate) {
    rawBookValue =
      method === "WRITTEN_DOWN_VALUE"
        ? cost * Math.pow(Math.max(0, 1 - rate / 100), elapsedYears)
        : cost * Math.max(0, 1 - (rate / 100) * elapsedYears);
  }
  const bookValue = Math.max(1, rawBookValue);
  const annualDepCost = hasRate
    ? Math.round(
        (method === "WRITTEN_DOWN_VALUE" ? bookValue : cost) * (rate / 100)
      )
    : 0;

  const freqLabel =
    frequency === "MONTHLY"
      ? "Monthly"
      : frequency === "QUARTERLY"
      ? "Quarterly"
      : "Yearly";
  const freqUnit =
    frequency === "MONTHLY"
      ? "Month"
      : frequency === "QUARTERLY"
      ? "Quarter"
      : "Year";
  const periodCost =
    frequency === "MONTHLY"
      ? Math.round(annualDepCost / 12)
      : frequency === "QUARTERLY"
      ? Math.round(annualDepCost / 4)
      : annualDepCost;

  return {
    cost,
    rate: hasRate ? rate : 0,
    elapsedYears,
    bookValue,
    annualDepCost,
    periodCost,
    freqLabel,
    freqUnit,
  };
}

interface FormState {
  categoryId: string;
  subcategoryId: string;
  assetCode: string;
  assetTag: string;
  name: string;
  assetType: AssetType;
  condition: AssetCondition;
  brand: string;
  model: string;
  serialNumber: string;
  description: string;
  purchaseDate: string;
  quantity: string;
  invoiceNumber: string;
  vendorId: string;
  poNumber: string;
  purchaseCost: string;
  depreciationFrequency: DepreciationFrequency;
  depreciationMethod: DepreciationMethod;
  depreciationRate: string;
  warrantyStartDate: string;
  warrantyEndDate: string;
  locationId: string;
  status: AssetStatus;
}

const emptyForm: FormState = {
  categoryId: "",
  subcategoryId: "",
  assetCode: "",
  assetTag: "",
  name: "",
  assetType: "PHYSICAL",
  condition: "GOOD",
  brand: "",
  model: "",
  serialNumber: "",
  description: "",
  purchaseDate: "",
  quantity: "1",
  invoiceNumber: "",
  vendorId: "",
  poNumber: "",
  purchaseCost: "",
  depreciationFrequency: "YEARLY",
  depreciationMethod: "STRAIGHT_LINE",
  depreciationRate: "",
  warrantyStartDate: "",
  warrantyEndDate: "",
  locationId: "",
  status: "AVAILABLE",
};

const inputCls =
  "w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500";

function SimpleBarcode({ code }: { code: string }) {
  const bars = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i < code.length; i++) {
      const c = code.charCodeAt(i);
      out.push((c % 3) + 1, ((c >> 2) % 2) + 1, ((c >> 4) % 3) + 1);
    }
    return out;
  }, [code]);
  return (
    <div className="flex items-stretch justify-center gap-[2px] h-14 px-4 bg-white rounded-lg py-2 border border-slate-200">
      {bars.map((w, idx) => (
        <div
          key={idx}
          className={idx % 2 === 0 ? "bg-slate-900" : "bg-transparent"}
          style={{ width: `${w * 2}px` }}
        />
      ))}
    </div>
  );
}

export default function AssetsPage() {
  const [items, setItems] = useState<AssetItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [vendors, setVendors] = useState<VendorItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pageSize: 12,
    totalItems: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState("");
  const [statusTab, setStatusTab] = useState<"ALL" | "ACTIVE" | AssetStatus>("ALL");
  const [loading, setLoading] = useState(true);

  // Chooser & Bulk Upload state
  const [isAddChooserOpen, setIsAddChooserOpen] = useState(false);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [bulkCategoryId, setBulkCategoryId] = useState("");
  const [bulkAssetType, setBulkAssetType] = useState<AssetType>("PHYSICAL");
  const [bulkDownloading, setBulkDownloading] = useState(false);
  const [bulkUploading, setBulkUploading] = useState(false);
  const [bulkResult, setBulkResult] = useState<BulkAssetUploadResult | null>(null);
  const bulkFileRef = useRef<HTMLInputElement>(null);

  const openBulkUpload = () => {
    setIsAddChooserOpen(false);
    setBulkCategoryId("");
    setBulkAssetType("PHYSICAL");
    setBulkResult(null);
    setIsBulkOpen(true);
  };

  const handleDownloadTemplate = async () => {
    setBulkDownloading(true);
    try {
      await assetApi.downloadBulkTemplate();
      toast.success("Template downloaded");
    } catch {
      toast.error("Failed to download template");
    } finally {
      setBulkDownloading(false);
    }
  };

  const handleBulkFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (bulkFileRef.current) bulkFileRef.current.value = "";
    if (!file) return;
    if (!bulkCategoryId) {
      toast.error("Please select a target category first");
      return;
    }

    setBulkUploading(true);
    setBulkResult(null);
    try {
      const res = await assetApi.bulkUpload({
        file,
        categoryId: bulkCategoryId,
        assetType: bulkAssetType,
      });
      setBulkResult(res.data);
      toast.success(
        `${res.data.createdCount} asset(s) imported${
          res.data.failedCount ? `, ${res.data.failedCount} skipped` : ""
        }`
      );
      fetchAssets(1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Bulk upload failed");
    } finally {
      setBulkUploading(false);
    }
  };

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<AssetItem | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const [qrPreview, setQrPreview] = useState<{ name: string; code: string; tag: string } | null>(null);
  const [detail, setDetail] = useState<AssetItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AssetItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const invoiceInputRef = useRef<HTMLInputElement>(null);

  const loadDropdowns = useCallback(async () => {
    const [c, s, v, l] = await Promise.allSettled([
      categoryApi.list({ page: 1, pageSize: 100 }),
      subcategoryApi.list({ page: 1, pageSize: 100 }),
      vendorApi.list({ page: 1, pageSize: 100 }),
      locationApi.list({ page: 1, pageSize: 100 }),
    ]);

    if (c.status === "fulfilled") {
      setCategories(c.value.data || []);
    } else {
      toast.error(
        c.reason instanceof ApiError ? c.reason.message : "Failed to load categories"
      );
    }

    if (s.status === "fulfilled") {
      setSubcategories(s.value.data || []);
    } else {
      toast.error(
        s.reason instanceof ApiError ? s.reason.message : "Failed to load subcategories"
      );
    }

    if (v.status === "fulfilled") {
      setVendors(v.value.data || []);
    } else {
      toast.error(
        v.reason instanceof ApiError ? v.reason.message : "Failed to load vendors"
      );
    }

    if (l.status === "fulfilled") {
      setLocations(l.value.data || []);
    } else {
      toast.error(
        l.reason instanceof ApiError ? l.reason.message : "Failed to load locations"
      );
    }
  }, []);

  useEffect(() => {
    loadDropdowns();
  }, [loadDropdowns]);

  // Dynamically load subcategories when category changes
  useEffect(() => {
    if (!isFormOpen || !form.categoryId) return;
    let active = true;
    subcategoryApi
      .list({ page: 1, pageSize: 100, categoryId: form.categoryId })
      .then((res) => {
        if (!active || !res.data) return;
        setSubcategories((prev) => {
          const others = prev.filter((item) => item.categoryId !== form.categoryId);
          return [...others, ...res.data];
        });
      })
      .catch(() => {
        // already handled on initial load
      });
    return () => {
      active = false;
    };
  }, [isFormOpen, form.categoryId]);

  const fetchAssets = useCallback(
    async (page = pagination.page) => {
      setLoading(true);
      try {
        const res = await assetApi.list({
          page,
          pageSize: pagination.pageSize,
          search: search.trim() || undefined,
          status: statusTab !== "ALL" && statusTab !== "ACTIVE" ? statusTab : undefined,
          isActive: statusTab === "ACTIVE" ? true : undefined,
        });
        setItems(res.data || []);
        if (res.pagination) setPagination(res.pagination);
      } catch (err) {
        toast.error(err instanceof ApiError ? err.message : "Failed to load assets");
      } finally {
        setLoading(false);
      }
    },
    [pagination.page, pagination.pageSize, search, statusTab]
  );

  useEffect(() => {
    const t = setTimeout(() => fetchAssets(1), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusTab]);

  // Cascading dropdown options
  const filteredSubcategories = useMemo(
    () => subcategories.filter((s) => !form.categoryId || s.categoryId === form.categoryId),
    [subcategories, form.categoryId]
  );

  const depPreview = useMemo(
    () =>
      computeDepreciationPreview(
        form.purchaseCost,
        form.depreciationRate,
        form.purchaseDate,
        form.depreciationMethod,
        form.depreciationFrequency
      ),
    [
      form.purchaseCost,
      form.depreciationRate,
      form.purchaseDate,
      form.depreciationMethod,
      form.depreciationFrequency,
    ]
  );

  const selectedLocation = useMemo(
    () => locations.find((l) => l.id === form.locationId) || null,
    [locations, form.locationId]
  );

  const selectedLocationDetails = useMemo(() => {
    if (!selectedLocation) return null;
    const bList = selectedLocation.buildings || [];
    const buildingNames = bList.map((b) => b.name).filter(Boolean);
    const floorNames = bList
      .flatMap((b) => (b.floors || []).map((f) => f.name))
      .filter(Boolean);
    const roomNames = bList
      .flatMap((b) => (b.floors || []).flatMap((f) => f.rooms || []))
      .filter(Boolean);
    return {
      buildings: buildingNames.join(", "),
      floors: floorNames.join(", "),
      rooms: roomNames.join(", "),
      address: selectedLocation.address || "",
    };
  }, [selectedLocation]);

  const openCreate = async () => {
    setEditing(null);
    setForm(emptyForm);
    setPhotoFile(null);
    setInvoiceFile(null);
    setIsFormOpen(true);
    loadDropdowns();
    try {
      const res = await assetApi.getNextCodes();
      if (res.data) {
        setForm((prev) => ({
          ...prev,
          assetCode: res.data.assetCode,
          assetTag: res.data.assetTag,
        }));
      }
    } catch {
      // backend auto-generates if omitted
    }
  };

  const openEdit = (a: AssetItem) => {
    setEditing(a);
    setPhotoFile(null);
    setInvoiceFile(null);
    loadDropdowns();
    setForm({
      categoryId: a.categoryId,
      subcategoryId: a.subcategoryId || "",
      assetCode: a.assetCode,
      assetTag: a.assetTag,
      name: a.name,
      assetType: a.assetType,
      condition: a.condition,
      brand: a.brand || "",
      model: a.model || "",
      serialNumber: a.serialNumber || "",
      description: a.description || "",
      purchaseDate: a.purchaseDate ? a.purchaseDate.slice(0, 10) : "",
      quantity: String(a.quantity || 1),
      invoiceNumber: a.invoiceNumber || "",
      vendorId: a.vendorId || "",
      poNumber: a.poNumber || "",
      purchaseCost: a.purchaseCost !== null && a.purchaseCost !== undefined ? String(a.purchaseCost) : "",
      depreciationFrequency: a.depreciationFrequency,
      depreciationMethod: a.depreciationMethod,
      depreciationRate: a.depreciationRate !== null && a.depreciationRate !== undefined ? String(a.depreciationRate) : "",
      warrantyStartDate: a.warrantyStartDate ? a.warrantyStartDate.slice(0, 10) : "",
      warrantyEndDate: a.warrantyEndDate ? a.warrantyEndDate.slice(0, 10) : "",
      locationId: a.locationId,
      status: a.status,
    });
    setIsFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.categoryId) return toast.error("Please select an asset category.");
    if (form.name.trim().length < 2) return toast.error("Asset name must be at least 2 characters.");
    if (!form.locationId) return toast.error("Please select a location / campus.");
    const qty = Number(form.quantity);
    if (!Number.isInteger(qty) || qty < 1) return toast.error("Quantity must be at least 1.");
    if (
      form.warrantyStartDate &&
      form.warrantyEndDate &&
      new Date(form.warrantyEndDate) < new Date(form.warrantyStartDate)
    ) {
      return toast.error("Warranty end date cannot be before warranty start date.");
    }

    setSaving(true);
    try {
      let savedAsset: AssetItem;
      if (editing) {
        const res = await assetApi.update(editing.id, {
          categoryId: form.categoryId,
          subcategoryId: form.subcategoryId || null,
          assetCode: form.assetCode.trim() || undefined,
          assetTag: form.assetTag.trim() || undefined,
          name: form.name.trim(),
          assetType: form.assetType,
          condition: form.condition,
          brand: form.brand.trim() || null,
          model: form.model.trim() || null,
          serialNumber: form.serialNumber.trim() || null,
          description: form.description.trim() || null,
          purchaseDate: form.purchaseDate || null,
          quantity: qty,
          invoiceNumber: form.invoiceNumber.trim() || null,
          vendorId: form.vendorId || null,
          poNumber: form.poNumber.trim() || null,
          purchaseCost: form.purchaseCost !== "" ? Number(form.purchaseCost) : null,
          depreciationFrequency: form.depreciationFrequency,
          depreciationMethod: form.depreciationMethod,
          depreciationRate: form.depreciationRate !== "" ? Number(form.depreciationRate) : null,
          warrantyStartDate: form.warrantyStartDate || null,
          warrantyEndDate: form.warrantyEndDate || null,
          locationId: form.locationId,
          status: form.status,
        });
        savedAsset = res.data;
        toast.success("Asset updated successfully");
      } else {
        const res = await assetApi.create({
          categoryId: form.categoryId,
          ...(form.subcategoryId ? { subcategoryId: form.subcategoryId } : {}),
          ...(form.assetCode.trim() ? { assetCode: form.assetCode.trim() } : {}),
          ...(form.assetTag.trim() ? { assetTag: form.assetTag.trim() } : {}),
          name: form.name.trim(),
          assetType: form.assetType,
          condition: form.condition,
          ...(form.brand.trim() ? { brand: form.brand.trim() } : {}),
          ...(form.model.trim() ? { model: form.model.trim() } : {}),
          ...(form.serialNumber.trim() ? { serialNumber: form.serialNumber.trim() } : {}),
          ...(form.description.trim() ? { description: form.description.trim() } : {}),
          ...(form.purchaseDate ? { purchaseDate: form.purchaseDate } : {}),
          quantity: qty,
          ...(form.invoiceNumber.trim() ? { invoiceNumber: form.invoiceNumber.trim() } : {}),
          ...(form.vendorId ? { vendorId: form.vendorId } : {}),
          ...(form.poNumber.trim() ? { poNumber: form.poNumber.trim() } : {}),
          ...(form.purchaseCost !== "" ? { purchaseCost: Number(form.purchaseCost) } : {}),
          depreciationFrequency: form.depreciationFrequency,
          depreciationMethod: form.depreciationMethod,
          ...(form.depreciationRate !== "" ? { depreciationRate: Number(form.depreciationRate) } : {}),
          ...(form.warrantyStartDate ? { warrantyStartDate: form.warrantyStartDate } : {}),
          ...(form.warrantyEndDate ? { warrantyEndDate: form.warrantyEndDate } : {}),
          locationId: form.locationId,
          status: form.status,
        });
        savedAsset = res.data;
        toast.success("Asset created successfully");
      }

      if (photoFile) {
        await assetApi.uploadPhoto(savedAsset.id, photoFile);
      }
      if (invoiceFile) {
        await assetApi.uploadInvoice(savedAsset.id, invoiceFile);
      }

      setIsFormOpen(false);
      fetchAssets(editing ? pagination.page : 1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await assetApi.remove(deleteTarget.id);
      toast.success("Asset deleted successfully");
      setDeleteTarget(null);
      fetchAssets(pagination.page);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete asset");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#e9ecef] dark:border-slate-800 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#adb5bd]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search asset name, tag, ID, brand..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
          />
        </div>
        <button
          type="button"
          onClick={() => setIsAddChooserOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold shadow-xs cursor-pointer shrink-0"
        >
          <Plus size={16} /> Add Asset
        </button>
      </div>

      {/* Horizontal Status Filter Pills matching Screenshot */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {STATUS_TABS.map((t) => {
          const active = statusTab === t.value;
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => setStatusTab(t.value)}
              className={cn(
                "px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer shrink-0",
                active
                  ? "bg-primary-600 text-white border-primary-600"
                  : "bg-white dark:bg-slate-900 text-[#495057] dark:text-slate-300 border-[#e9ecef] dark:border-slate-800 hover:bg-slate-50"
              )}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Asset Cards Grid matching Screenshot */}
      {loading ? (
        <CardGridSkeleton count={6} columns={3} />
      ) : items.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800">
          <TableEmptyState
            message="No assets found"
            description="Add your first asset with valuation, warranty, and location details."
            action={
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 text-white text-sm font-bold cursor-pointer"
              >
                <Plus size={15} /> Add Asset
              </button>
            }
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {items.map((a) => (
              <div
                key={a.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 p-4 shadow-xs hover:shadow-md hover:border-primary-200 dark:hover:border-primary-800 transition-all flex flex-col gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-primary-600 dark:text-blue-400 flex items-center justify-center shrink-0 overflow-hidden">
                    {a.photoUrl ? (
                      <img
                        src={getAssetUrl(a.photoUrl)}
                        alt={a.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package size={20} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-[#212529] dark:text-slate-100 truncate">
                      {a.name}
                    </h3>
                    <p className="text-xs font-mono text-[#6c757d] truncate mt-0.5">
                      Tag: {a.assetTag}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0",
                      STATUS_BADGE_MAP[a.status]
                    )}
                  >
                    {formatEnum(a.status)}
                  </span>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="p-1 rounded-lg text-[#6c757d] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                      >
                        <MoreVertical size={16} />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-40">
                      <DropdownMenuItem onClick={() => setDetail(a)} className="cursor-pointer gap-2">
                        <Eye size={14} /> View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() =>
                          setQrPreview({ name: a.name, code: a.assetCode, tag: a.assetTag })
                        }
                        className="cursor-pointer gap-2"
                      >
                        <QrCode size={14} /> Barcode / Tag
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => openEdit(a)} className="cursor-pointer gap-2">
                        <Pencil size={14} /> Edit Asset
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setDeleteTarget(a)}
                        className="cursor-pointer gap-2 text-rose-600 focus:text-rose-600"
                      >
                        <Trash2 size={14} /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 text-[11px] font-semibold">
                    <Layers size={12} /> Qty: {a.quantity}
                    {a.quantity > 1
                      ? ` (${a.availableQuantity} Avail • ${a.assignedQuantity} Assign)`
                      : ""}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold",
                      a.isInsured
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                        : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                    )}
                  >
                    <ShieldCheck size={12} />
                    {a.isInsured ? "Insured" : "Not Insured"}
                  </span>
                </div>

                <div className="pt-2 border-t border-[#f1f3f5] dark:border-slate-800 flex items-center justify-between text-xs gap-2">
                  <p className="flex items-center gap-1 text-[#6c757d] truncate min-w-0">
                    <MapPin size={13} className="text-rose-500 shrink-0" />
                    <span className="truncate">{a.location?.name || "—"}</span>
                  </p>
                  <span className="font-bold text-amber-600 dark:text-amber-400 shrink-0">
                    ₹{(a.currentBookValue ?? a.purchaseCost ?? 0).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3.5 bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 text-xs text-[#6c757d]">
              <span>
                Page <strong>{pagination.page}</strong> of{" "}
                <strong>{pagination.totalPages}</strong> ({pagination.totalItems} assets)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => fetchAssets(pagination.page - 1)}
                  className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => fetchAssets(pagination.page + 1)}
                  className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Asset Modal matching Screenshots 1-3 */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/50 p-3 sm:p-4"
          onClick={() => !saving && setIsFormOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[92dvh] rounded-2xl bg-white dark:bg-slate-900 border border-[#e9ecef] dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-primary-700 to-primary-600 text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                  <Package size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold leading-tight">
                    {editing ? "Edit Asset" : "Add New Asset"}
                  </h3>
                  <p className="text-xs text-white/80">
                    Asset details, location &amp; financial details
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Basic Asset Information */}
              <div className="p-4 rounded-xl border border-[#e9ecef] dark:border-slate-800 space-y-3">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <Info size={14} className="text-primary-600" /> Basic Asset Information *
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                      Asset Category *
                    </label>
                    <SearchableDropdown
                      value={form.categoryId}
                      onValueChange={(v) =>
                        setForm({ ...form, categoryId: v || "", subcategoryId: "" })
                      }
                      placeholder="Select Category"
                      options={categories.map((c) => ({ value: c.id, label: c.name }))}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                      Asset Subcategory
                    </label>
                    <SearchableDropdown
                      value={form.subcategoryId}
                      onValueChange={(v) => setForm({ ...form, subcategoryId: v || "" })}
                      placeholder="Select Subcategory"
                      options={filteredSubcategories.map((s) => ({
                        value: s.id,
                        label: `${s.name} (${s.code})`,
                      }))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                      Asset ID
                    </label>
                    <input
                      type="text"
                      value={form.assetCode}
                      onChange={(e) => setForm({ ...form, assetCode: e.target.value })}
                      placeholder="AST-00001"
                      className={cn(inputCls, "font-mono")}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                      Asset Tag
                    </label>
                    <input
                      type="text"
                      value={form.assetTag}
                      onChange={(e) => setForm({ ...form, assetTag: e.target.value })}
                      placeholder="TAG-00001"
                      className={cn(inputCls, "font-mono")}
                    />
                  </div>
                </div>

                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Asset Name *"
                  className={inputCls}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                      Asset Type
                    </label>
                    <SearchableDropdown
                      value={form.assetType}
                      onValueChange={(v) =>
                        setForm({ ...form, assetType: (v || "PHYSICAL") as AssetType })
                      }
                      searchable={false}
                      isClearable={false}
                      reorderSelected={false}
                      options={[
                        { value: "PHYSICAL", label: "Physical" },
                        { value: "DIGITAL", label: "Digital" },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                      Physical Condition
                    </label>
                    <SearchableDropdown
                      value={form.condition}
                      onValueChange={(v) =>
                        setForm({ ...form, condition: (v || "GOOD") as AssetCondition })
                      }
                      searchable={false}
                      isClearable={false}
                      reorderSelected={false}
                      options={[
                        { value: "GOOD", label: "Good" },
                        { value: "OPERATIONAL", label: "Operational" },
                        { value: "EXCELLENT", label: "Excellent" },
                        { value: "POOR", label: "Poor" },
                        { value: "OLD_BUT_FUNCTIONAL", label: "Old but functional" },
                        { value: "NON_FUNCTIONAL", label: "Non-Functional" },
                      ]}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    placeholder="Brand"
                    className={inputCls}
                  />
                  <input
                    type="text"
                    value={form.model}
                    onChange={(e) => setForm({ ...form, model: e.target.value })}
                    placeholder="Model"
                    className={inputCls}
                  />
                </div>

                <input
                  type="text"
                  value={form.serialNumber}
                  onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
                  placeholder="Asset Serial Number"
                  className={cn(inputCls, "font-mono")}
                />

                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Description"
                  className={inputCls}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                  />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-400 text-xs font-bold hover:bg-primary-50 cursor-pointer"
                  >
                    <Camera size={15} />
                    {photoFile ? photoFile.name : "Upload Asset Photo"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setQrPreview({
                        name: form.name || "New Asset",
                        code: form.assetCode || "AST-00000",
                        tag: form.assetTag || "TAG-00000",
                      })
                    }
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-400 text-xs font-bold hover:bg-primary-50 cursor-pointer"
                  >
                    <QrCode size={15} /> Preview QR / Barcode
                  </button>
                </div>
              </div>

              {/* Purchase Information */}
              <div className="p-4 rounded-xl border border-[#e9ecef] dark:border-slate-800 space-y-3">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <Receipt size={14} className="text-primary-600" /> Purchase Information
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                      Purchase Date
                    </label>
                    <DatePicker
                      value={form.purchaseDate}
                      onChange={(val) => setForm({ ...form, purchaseDate: val })}
                      placeholder="Select purchase date"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                      Quantity *
                    </label>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      required
                      value={form.quantity}
                      onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                </div>
                <input
                  type="text"
                  value={form.invoiceNumber}
                  onChange={(e) => setForm({ ...form, invoiceNumber: e.target.value })}
                  placeholder="Purchase Invoice Number"
                  className={inputCls}
                />
                <div>
                  <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                    Vendor / Supplier
                  </label>
                  <SearchableDropdown
                    value={form.vendorId}
                    onValueChange={(v) => setForm({ ...form, vendorId: v || "" })}
                    placeholder="Select Vendor / Supplier"
                    options={vendors.map((v) => ({ value: v.id, label: `${v.name} (${v.code})` }))}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={form.poNumber}
                    onChange={(e) => setForm({ ...form, poNumber: e.target.value })}
                    placeholder="Purchase Order Number"
                    className={inputCls}
                  />
                  <div className="relative">
                    <IndianRupee size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6c757d]" />
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={form.purchaseCost}
                      onChange={(e) => setForm({ ...form, purchaseCost: e.target.value })}
                      placeholder="Purchase Cost (₹)"
                      className={cn(inputCls, "pl-9")}
                    />
                  </div>
                </div>
                <input
                  ref={invoiceInputRef}
                  type="file"
                  accept="application/pdf,image/*"
                  className="hidden"
                  onChange={(e) => setInvoiceFile(e.target.files?.[0] || null)}
                />
                <button
                  type="button"
                  onClick={() => invoiceInputRef.current?.click()}
                  className="inline-flex items-center gap-2 py-2 px-3 rounded-xl border border-dashed border-[#d0d7de] dark:border-slate-700 text-xs font-semibold text-[#495057] dark:text-slate-300 hover:bg-slate-50 cursor-pointer"
                >
                  <FileText size={14} className="text-primary-600" />
                  {invoiceFile ? invoiceFile.name : "Upload Invoice (PDF / Image)"}
                </button>
              </div>

              {/* Depreciation & Valuation */}
              <div className="p-4 rounded-xl border border-[#e9ecef] dark:border-slate-800 space-y-3.5">
                <p className="text-xs font-bold flex items-center gap-1.5 text-primary-700">
                  <TrendingDown size={14} className="text-primary-600" /> Depreciation &amp; Valuation *
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                      Depreciation Frequency
                    </label>
                    <SearchableDropdown
                      value={form.depreciationFrequency}
                      onValueChange={(v) =>
                        setForm({
                          ...form,
                          depreciationFrequency: (v || "YEARLY") as DepreciationFrequency,
                        })
                      }
                      searchable={false}
                      isClearable={false}
                      reorderSelected={false}
                      options={[
                        {
                          value: "YEARLY",
                          label: "Yearly",
                          icon: <Clock size={14} className="text-primary-600" />,
                        },
                        {
                          value: "QUARTERLY",
                          label: "Quarterly",
                          icon: <Clock size={14} className="text-primary-600" />,
                        },
                        {
                          value: "MONTHLY",
                          label: "Monthly",
                          icon: <Clock size={14} className="text-primary-600" />,
                        },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                      Depreciation Method
                    </label>
                    <SearchableDropdown
                      value={form.depreciationMethod}
                      onValueChange={(v) =>
                        setForm({
                          ...form,
                          depreciationMethod: (v || "STRAIGHT_LINE") as DepreciationMethod,
                        })
                      }
                      searchable={false}
                      isClearable={false}
                      reorderSelected={false}
                      options={[
                        { value: "STRAIGHT_LINE", label: "Straight-line" },
                        { value: "WRITTEN_DOWN_VALUE", label: "Written-down value" },
                      ]}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                    Annual Depreciation Rate (%)
                  </label>
                  <div className="relative">
                    <Percent
                      size={14}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600 pointer-events-none"
                    />
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step="0.01"
                      value={form.depreciationRate}
                      onChange={(e) => setForm({ ...form, depreciationRate: e.target.value })}
                      placeholder="e.g. 20"
                      className={cn(inputCls, "pl-9 pr-9")}
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#6c757d] pointer-events-none">
                      %
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6c757d] mt-1">
                    {form.depreciationMethod === "WRITTEN_DOWN_VALUE"
                      ? `Applied ${
                          form.depreciationFrequency === "MONTHLY"
                            ? "monthly"
                            : form.depreciationFrequency === "QUARTERLY"
                            ? "quarterly"
                            : "yearly"
                        } to the remaining book value.`
                      : `Applied ${
                          form.depreciationFrequency === "MONTHLY"
                            ? "monthly"
                            : form.depreciationFrequency === "QUARTERLY"
                            ? "quarterly"
                            : "yearly"
                        } to the original purchase cost.`}
                  </p>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-primary-700 mb-1 block">
                    Current Book Value (Calculated) (₹)
                  </label>
                  <div className="relative">
                    <TrendingDown
                      size={15}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600 pointer-events-none"
                    />
                    <input
                      type="text"
                      readOnly
                      value={
                        depPreview
                          ? depPreview.bookValue.toLocaleString("en-IN", {
                              maximumFractionDigits: 2,
                            })
                          : ""
                      }
                      placeholder="Auto-calculated"
                      className={cn(
                        inputCls,
                        "pl-9 bg-slate-100/90 font-bold text-[#212529] cursor-default"
                      )}
                    />
                  </div>
                  <p className="text-[11px] text-[#6c757d] mt-1">
                    Auto-calculated based on purchase cost and rate. Clamped to minimum ₹1.
                  </p>
                </div>

                {depPreview && (
                  <div className="rounded-xl border border-primary-100 bg-primary-50/40 p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-primary-100">
                      <span className="text-xs font-bold text-primary-800 inline-flex items-center gap-1.5">
                        <BarChart3 size={14} className="text-primary-600" />
                        {depPreview.freqLabel} Depreciation Live Preview
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700">
                        Minimum Value: ₹1
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#6c757d]">
                          {depPreview.freqLabel} Depreciation Rate / Cost:
                        </span>
                        <span className="font-bold text-[#212529]">
                          ₹{depPreview.periodCost.toLocaleString("en-IN")} / {depPreview.freqUnit}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#6c757d]">Elapsed Asset Age:</span>
                        <span className="font-bold text-[#212529]">
                          {depPreview.elapsedYears.toFixed(1)} Years
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#6c757d]">Calculated Book Value Today:</span>
                        <span className="font-bold text-primary-700">
                          ₹
                          {depPreview.bookValue.toLocaleString("en-IN", {
                            maximumFractionDigits: 2,
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Warranty */}
              <div className="p-4 rounded-xl border border-[#e9ecef] dark:border-slate-800 space-y-3">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-primary-600" /> Warranty
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                      Warranty Start Date
                    </label>
                    <DatePicker
                      value={form.warrantyStartDate}
                      onChange={(val) => setForm({ ...form, warrantyStartDate: val })}
                      placeholder="Select start date"
                      maxDate={form.warrantyEndDate || undefined}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                      Warranty End Date
                    </label>
                    <DatePicker
                      value={form.warrantyEndDate}
                      onChange={(val) => setForm({ ...form, warrantyEndDate: val })}
                      placeholder="Select end date"
                      minDate={form.warrantyStartDate || undefined}
                    />
                  </div>
                </div>
              </div>

              {/* Location Information */}
              <div className="p-4 rounded-xl border border-[#e9ecef] dark:border-slate-800 space-y-3">
                <p className="text-xs font-bold flex items-center gap-1.5 text-primary-700">
                  <MapPin size={14} className="text-primary-600" /> Location Information *
                </p>
                <div>
                  <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                    Location / Campus *
                  </label>
                  <SearchableDropdown
                    value={form.locationId}
                    onValueChange={(v) =>
                      setForm({
                        ...form,
                        locationId: v || "",
                      })
                    }
                    placeholder="Select Location / Campus *"
                    options={locations.map((l) => ({
                      value: l.id,
                      label: `${l.name} (${l.code})`,
                    }))}
                  />
                </div>

                {selectedLocation && selectedLocationDetails && (
                  <div className="space-y-2.5 pt-1">
                    <div>
                      <label className="text-[11px] font-semibold text-[#6c757d] mb-1 flex items-center gap-1">
                        Building
                        <Lock size={10} className="text-[#adb5bd]" />
                      </label>
                      <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-[#e9ecef] bg-[#f8f9fa] text-sm cursor-default select-text">
                        <div className="w-7 h-7 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
                          <Building2 size={14} />
                        </div>
                        <span className="font-semibold text-primary-800 truncate flex-1">
                          {selectedLocationDetails.buildings || "No building configured"}
                        </span>
                        <CheckCircle2 size={15} className="text-primary-600 shrink-0" />
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-[#6c757d] mb-1 flex items-center gap-1">
                        Floor
                        <Lock size={10} className="text-[#adb5bd]" />
                      </label>
                      <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-[#e9ecef] bg-[#f8f9fa] text-sm cursor-default select-text">
                        <div className="w-7 h-7 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
                          <Layers size={14} />
                        </div>
                        <span className="font-semibold text-primary-800 truncate flex-1">
                          {selectedLocationDetails.floors || "No floor configured"}
                        </span>
                        <CheckCircle2 size={15} className="text-primary-600 shrink-0" />
                      </div>
                    </div>

                    {selectedLocationDetails.rooms && (
                      <div>
                        <label className="text-[11px] font-semibold text-[#6c757d] mb-1 flex items-center gap-1">
                          Room / Area
                          <Lock size={10} className="text-[#adb5bd]" />
                        </label>
                        <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-[#e9ecef] bg-[#f8f9fa] text-sm cursor-default select-text">
                          <div className="w-7 h-7 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
                            <DoorOpen size={14} />
                          </div>
                          <span className="font-semibold text-primary-800 truncate flex-1">
                            {selectedLocationDetails.rooms}
                          </span>
                          <CheckCircle2 size={15} className="text-primary-600 shrink-0" />
                        </div>
                      </div>
                    )}

                    {selectedLocationDetails.address && (
                      <div>
                        <label className="text-[11px] font-semibold text-[#6c757d] mb-1 flex items-center gap-1">
                          Address
                          <Lock size={10} className="text-[#adb5bd]" />
                        </label>
                        <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-[#e9ecef] bg-[#f8f9fa] text-sm cursor-default select-text">
                          <div className="w-7 h-7 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
                            <MapPin size={14} />
                          </div>
                          <span className="font-medium text-[#495057] truncate flex-1">
                            {selectedLocationDetails.address}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Asset Status */}
              <div className="p-4 rounded-xl border border-[#e9ecef] dark:border-slate-800 space-y-3">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <Building2 size={14} className="text-primary-600" /> Asset Status
                </p>
                <SearchableDropdown
                  value={form.status}
                  onValueChange={(v) =>
                    setForm({ ...form, status: (v || "AVAILABLE") as AssetStatus })
                  }
                  searchable={false}
                  isClearable={false}
                  reorderSelected={false}
                  direction="up"
                  options={[
                    { value: "AVAILABLE", label: "Available" },
                    { value: "DAMAGED", label: "Damaged" },
                    { value: "LOST", label: "Lost" },
                    { value: "STOLEN", label: "Stolen" },
                    { value: "RETIRED", label: "Retired" },
                    { value: "DISPOSED", label: "Disposed" },
                  ]}
                />
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#e9ecef] dark:border-slate-700 text-sm font-semibold text-[#495057] dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-[1.6] inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
                >
                  {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                  Save Asset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QR / Barcode Preview Modal */}
      {qrPreview && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4"
          onClick={() => setQrPreview(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-[#e9ecef] dark:border-slate-800 shadow-2xl p-6 space-y-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Asset Barcode Preview</h3>
              <button
                type="button"
                onClick={() => setQrPreview(null)}
                className="p-1 rounded-lg text-[#adb5bd] hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-4 rounded-xl bg-[#f8f9fa] dark:bg-slate-950 border border-[#e9ecef] dark:border-slate-800 space-y-2.5">
              <p className="text-sm font-bold">{qrPreview.name}</p>
              <SimpleBarcode code={`${qrPreview.code}-${qrPreview.tag}`} />
              <p className="font-mono text-xs font-bold text-primary-600">
                {qrPreview.code} &bull; {qrPreview.tag}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-2.5 rounded-xl bg-primary-600 text-white text-sm font-bold cursor-pointer"
            >
              Print Tag
            </button>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detail && (
        <div
          className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/50 p-4"
          onClick={() => setDetail(null)}
        >
          <div
            className="w-full max-w-xl max-h-[85dvh] rounded-2xl bg-white dark:bg-slate-900 border border-[#e9ecef] dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e9ecef] dark:border-slate-800 shrink-0">
              <h3 className="text-base font-bold">Asset Details</h3>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="p-1.5 rounded-lg text-[#adb5bd] hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-lg font-bold">{detail.name}</h4>
                  <p className="font-mono text-[#6c757d]">
                    {detail.assetCode} &bull; {detail.assetTag}
                  </p>
                </div>
                <span className={cn("px-2.5 py-1 rounded-full text-xs font-bold", STATUS_BADGE_MAP[detail.status])}>
                  {formatEnum(detail.status)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 bg-[#f8f9fa] dark:bg-slate-950 p-4 rounded-xl">
                <p><strong>Category:</strong> {detail.category?.name || "—"}</p>
                <p><strong>Subcategory:</strong> {detail.subcategory?.name || "—"}</p>
                <p><strong>Type:</strong> {formatEnum(detail.assetType)}</p>
                <p><strong>Condition:</strong> {formatEnum(detail.condition)}</p>
                <p><strong>Brand / Model:</strong> {[detail.brand, detail.model].filter(Boolean).join(" ") || "—"}</p>
                <p className="font-mono"><strong>Serial:</strong> {detail.serialNumber || "—"}</p>
                <p><strong>Qty:</strong> {detail.quantity} ({detail.availableQuantity} Avail / {detail.assignedQuantity} Assign)</p>
                <p><strong>Book Value:</strong> ₹{(detail.currentBookValue ?? detail.purchaseCost ?? 0).toLocaleString("en-IN")}</p>
                <p><strong>Vendor:</strong> {detail.vendor?.name || "—"}</p>
                <p><strong>Location:</strong> {detail.location?.name || "—"}</p>
                <p><strong>Warranty:</strong> {detail.warrantyEndDate ? new Date(detail.warrantyEndDate).toLocaleDateString() : "—"}</p>
                <p>
                  <strong>Insured:</strong>{" "}
                  {detail.isInsured
                    ? detail.activeInsurancePolicy
                      ? `Yes — ${detail.activeInsurancePolicy.insuranceCompany} (${detail.activeInsurancePolicy.policyNumber})`
                      : "Yes"
                    : "No"}
                </p>
              </div>
              {(detail.photoUrl || detail.invoiceUrl) && (
                <div className="flex gap-3">
                  {detail.photoUrl && (
                    <a
                      href={getAssetUrl(detail.photoUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-primary-600 font-semibold hover:underline"
                    >
                      <Camera size={14} /> View Photo
                    </a>
                  )}
                  {detail.invoiceUrl && (
                    <a
                      href={getAssetUrl(detail.invoiceUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-primary-600 font-semibold hover:underline"
                    >
                      <FileText size={14} /> View Invoice
                    </a>
                  )}
                </div>
              )}
              {detail.description && (
                <p className="text-sm text-[#495057] dark:text-slate-300 flex items-start gap-2">
                  <DoorOpen size={15} className="shrink-0 mt-0.5 text-[#6c757d]" />
                  {detail.description}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        toggle={() => setDeleteTarget(null)}
        title="Delete Asset?"
        message={
          <>
            Are you sure you want to delete <strong>{deleteTarget?.name}</strong> (
            <span className="font-mono">{deleteTarget?.assetTag}</span>)? Assets with active
            assignments cannot be deleted.
          </>
        }
        isLoading={deleting}
        onConfirm={handleDelete}
      />

      {/* Add New Asset Chooser Modal matching Screenshot 1 */}
      {isAddChooserOpen && (
        <div
          className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/50 p-4"
          onClick={() => setIsAddChooserOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-[#e9ecef] dark:border-slate-800 shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-[#212529] dark:text-slate-100">
                  Add New Asset
                </h3>
                <p className="text-xs text-[#6c757d] dark:text-slate-400 mt-1">
                  Select how you would like to register assets into inventory.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddChooserOpen(false)}
                className="p-1.5 rounded-lg text-[#6c757d] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  setIsAddChooserOpen(false);
                  openCreate();
                }}
                className="w-full flex items-center gap-3.5 p-4 rounded-2xl border border-[#e9ecef] dark:border-slate-800 hover:border-primary-300 hover:bg-primary-50/40 dark:hover:bg-slate-800/70 transition-all text-left cursor-pointer group"
              >
                <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#1e3a8a] dark:text-blue-300 flex items-center justify-center shrink-0">
                  <FileText size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-[#212529] dark:text-slate-100">
                    Single Asset Entry
                  </p>
                  <p className="text-xs text-[#6c757d] dark:text-slate-400 mt-0.5">
                    Add single asset entry directly.
                  </p>
                </div>
                <ChevronRight
                  size={18}
                  className="text-[#adb5bd] group-hover:text-primary-600 shrink-0"
                />
              </button>

              <button
                type="button"
                onClick={openBulkUpload}
                className="w-full flex items-center gap-3.5 p-4 rounded-2xl border border-[#e9ecef] dark:border-slate-800 hover:border-amber-300 hover:bg-amber-50/40 dark:hover:bg-slate-800/70 transition-all text-left cursor-pointer group"
              >
                <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <Table2 size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-[#212529] dark:text-slate-100">
                    Bulk Asset Entry
                  </p>
                  <p className="text-xs text-[#6c757d] dark:text-slate-400 mt-0.5">
                    Add multi asset entry or CSV / Excel import.
                  </p>
                </div>
                <ChevronRight
                  size={18}
                  className="text-[#adb5bd] group-hover:text-amber-600 shrink-0"
                />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Asset Upload Modal matching Screenshot 2 */}
      {isBulkOpen && (
        <div
          className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/50 p-3 sm:p-4"
          onClick={() => !bulkUploading && setIsBulkOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[92dvh] rounded-2xl bg-[#f8f9fa] dark:bg-slate-900 border border-[#e9ecef] dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-[#1e3a8a] to-[#2563eb] text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                  <FileSpreadsheet size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold leading-tight">
                    Bulk Asset Upload
                  </h3>
                  <p className="text-xs text-blue-100">
                    Select Category → Fill Excel/CSV File → Upload File
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={bulkUploading}
                onClick={() => setIsBulkOpen(false)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Step 1 */}
              <div className="bg-white dark:bg-slate-950 rounded-2xl border border-[#e9ecef] dark:border-slate-800 p-4 space-y-3">
                <p className="text-xs font-bold text-[#212529] dark:text-slate-100 flex items-center gap-1.5">
                  <Layers size={15} className="text-[#1e3a8a]" />
                  Step 1: Select Target Category *
                </p>
                <SearchableDropdown
                  value={bulkCategoryId}
                  onValueChange={(v) => setBulkCategoryId(v || "")}
                  placeholder="Choose category for these assets..."
                  options={categories.map((c) => ({ value: c.id, label: c.name }))}
                  showInitials={false}
                />
                <div>
                  <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">
                    Select Asset Type *
                  </label>
                  <SearchableDropdown
                    value={bulkAssetType}
                    onValueChange={(v) =>
                      setBulkAssetType((v || "PHYSICAL") as AssetType)
                    }
                    options={[
                      { value: "PHYSICAL", label: "Physical" },
                      { value: "DIGITAL", label: "Digital" },
                    ]}
                    searchable={false}
                    isClearable={false}
                    showInitials={false}
                  />
                </div>
              </div>

              {/* Step 2 */}
              <div className="bg-white dark:bg-slate-950 rounded-2xl border border-[#e9ecef] dark:border-slate-800 p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#1e3a8a] dark:text-blue-300 flex items-center justify-center shrink-0">
                    <FileText size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#212529] dark:text-slate-100">
                      Step 2: Blank Template File
                    </p>
                    <p className="text-xs text-[#6c757d] dark:text-slate-400 mt-0.5">
                      Standard CSV template with all asset column headers.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={bulkDownloading}
                  onClick={handleDownloadTemplate}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#1e3a8a]/30 bg-white dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-slate-800 text-[#1e3a8a] dark:text-blue-300 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {bulkDownloading ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Download size={14} />
                  )}
                  Download File (.csv)
                </button>
              </div>

              {/* Step 3 */}
              <div className="bg-white dark:bg-slate-950 rounded-2xl border border-[#e9ecef] dark:border-slate-800 p-5 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-950/50 text-[#1e3a8a] dark:text-blue-300 flex items-center justify-center mx-auto">
                  <Upload size={22} />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#212529] dark:text-slate-100">
                    Step 3: Upload Completed File
                  </p>
                  <p className="text-xs text-[#6c757d] dark:text-slate-400 mt-1 max-w-xs mx-auto">
                    Select your filled CSV or Excel (.xlsx / .xls) file to automatically register assets into inventory.
                  </p>
                </div>
                <input
                  ref={bulkFileRef}
                  type="file"
                  accept=".csv,.xlsx,.xls,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  className="hidden"
                  onChange={handleBulkFileChange}
                />
                <button
                  type="button"
                  disabled={bulkUploading || !bulkCategoryId}
                  onClick={() => bulkFileRef.current?.click()}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#1e3a8a] hover:bg-[#1d4ed8] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {bulkUploading ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <FileSpreadsheet size={16} />
                  )}
                  {bulkUploading
                    ? "Importing Assets..."
                    : "Select File & Save Directly"}
                </button>
                {!bulkCategoryId && (
                  <p className="text-[11px] text-amber-600 font-medium">
                    Select a target category in Step 1 first.
                  </p>
                )}
              </div>

              {/* Result Summary */}
              {bulkResult && (
                <div className="bg-white dark:bg-slate-950 rounded-2xl border border-[#e9ecef] dark:border-slate-800 p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#212529] dark:text-slate-100">
                      Import Summary
                    </span>
                    <span className="text-[#6c757d]">
                      Total rows: {bulkResult.totalRows}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold">
                      {bulkResult.createdCount} Imported
                    </span>
                    {bulkResult.failedCount > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold">
                        {bulkResult.failedCount} Skipped
                      </span>
                    )}
                  </div>
                  {bulkResult.errors.length > 0 && (
                    <div className="max-h-32 overflow-y-auto rounded-lg bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 p-2.5 space-y-1">
                      {bulkResult.errors.map((err, idx) => (
                        <p key={idx} className="text-[11px] text-rose-700 dark:text-rose-300">
                          <strong>Row {err.row} ({err.name}):</strong> {err.message}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
