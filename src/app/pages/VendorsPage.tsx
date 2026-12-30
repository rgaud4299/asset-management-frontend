import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AlignLeft,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Landmark,
  Loader2,
  Mail,
  MapPin,
  MoreVertical,
  Pencil,
  Phone,
  Plus,
  Search,
  Store,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { vendorApi } from "@/lib/api-services";
import { ApiError } from "@/lib/api-client";
import type { Pagination, VendorItem } from "@/lib/types";
import { DeleteModal } from "@/app/components/ui/delete-modal";
import { TableEmptyState } from "@/app/components/ui/table-empty-state";
import { SearchableDropdown } from "@/app/components/ui/searchable-dropdown";
import { StatusBadge } from "@/app/components/ui/status-badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/app/components/ui/dropdown-menu";
import { TableSkeleton } from "@/app/components/ui/shimmer";
import { cn } from "@/lib/utils";

const VENDOR_TYPES = [
  "IT",
  "Furniture",
  "Electrical",
  "Maintenance",
  "Office Supplies",
  "Security",
  "AMC / Service Provider",
  "Other",
];

const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

interface FormState {
  name: string;
  code: string;
  vendorType: string;
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  pinCode: string;
  streetAddress: string;
  gstNumber: string;
  panNumber: string;
  accountHolderName: string;
  bankAccountNumber: string;
  ifscCode: string;
  remarks: string;
  isActive: boolean;
}

const emptyForm: FormState = {
  name: "",
  code: "",
  vendorType: "",
  contactPerson: "",
  phone: "",
  email: "",
  city: "",
  state: "",
  pinCode: "",
  streetAddress: "",
  gstNumber: "",
  panNumber: "",
  accountHolderName: "",
  bankAccountNumber: "",
  ifscCode: "",
  remarks: "",
  isActive: true,
};

const inputCls =
  "w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500";

export default function VendorsPage() {
  const [items, setItems] = useState<VendorItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pageSize: 12,
    totalItems: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "true" | "false">("all");
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<VendorItem | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  const [detail, setDetail] = useState<VendorItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VendorItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchVendors = useCallback(
    async (page = pagination.page) => {
      setLoading(true);
      try {
        const res = await vendorApi.list({
          page,
          pageSize: pagination.pageSize,
          search: search.trim() || undefined,
          vendorType: typeFilter || undefined,
          isActive: statusFilter === "all" ? undefined : statusFilter === "true",
        });
        setItems(res.data || []);
        if (res.pagination) setPagination(res.pagination);
      } catch (err) {
        toast.error(err instanceof ApiError ? err.message : "Failed to load vendors");
      } finally {
        setLoading(false);
      }
    },
    [pagination.page, pagination.pageSize, search, typeFilter, statusFilter]
  );

  useEffect(() => {
    const t = setTimeout(() => fetchVendors(1), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, typeFilter, statusFilter]);

  const openCreate = async () => {
    setEditing(null);
    setForm(emptyForm);
    setIsFormOpen(true);
    try {
      const res = await vendorApi.getNextCode();
      if (res.data?.code) {
        setForm((prev) => ({ ...prev, code: res.data.code }));
      }
    } catch {
      // backend still auto-generates on save
    }
  };

  const openEdit = (v: VendorItem) => {
    setEditing(v);
    setForm({
      name: v.name,
      code: v.code,
      vendorType: v.vendorType,
      contactPerson: v.contactPerson,
      phone: v.phone,
      email: v.email,
      city: v.city,
      state: v.state,
      pinCode: v.pinCode,
      streetAddress: v.streetAddress,
      gstNumber: v.gstNumber || "",
      panNumber: v.panNumber,
      accountHolderName: v.accountHolderName,
      bankAccountNumber: v.bankAccountNumber,
      ifscCode: v.ifscCode,
      remarks: v.remarks || "",
      isActive: v.isActive,
    });
    setIsFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const gst = form.gstNumber.trim().toUpperCase();
    const pan = form.panNumber.trim().toUpperCase();
    const ifsc = form.ifscCode.trim().toUpperCase();

    if (form.name.trim().length < 2) return toast.error("Vendor / company name is required.");
    if (!form.vendorType.trim()) return toast.error("Select a vendor type / category.");
    if (!/^\d{10}$/.test(form.phone.trim())) return toast.error("Mobile number must be exactly 10 digits.");
    if (!/^\d{6}$/.test(form.pinCode.trim())) return toast.error("PIN code must be exactly 6 digits.");
    if (gst && !GST_REGEX.test(gst)) return toast.error("Enter a valid 15-character GSTIN.");
    if (!PAN_REGEX.test(pan)) return toast.error("Enter a valid 10-character PAN number.");
    if (!/^\d{9,18}$/.test(form.bankAccountNumber.trim())) return toast.error("Bank account number must be 9 to 18 digits.");
    if (!IFSC_REGEX.test(ifsc)) return toast.error("Enter a valid 11-character IFSC code.");

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        ...(form.code.trim() ? { code: form.code.trim() } : {}),
        vendorType: form.vendorType.trim(),
        contactPerson: form.contactPerson.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pinCode: form.pinCode.trim(),
        streetAddress: form.streetAddress.trim(),
        ...(gst ? { gstNumber: gst } : {}),
        panNumber: pan,
        accountHolderName: form.accountHolderName.trim(),
        bankAccountNumber: form.bankAccountNumber.trim(),
        ifscCode: ifsc,
        remarks: form.remarks.trim() || undefined,
        isActive: form.isActive,
      };

      if (editing) {
        await vendorApi.update(editing.id, {
          ...payload,
          gstNumber: gst || null,
          remarks: form.remarks.trim() || null,
        });
        toast.success("Vendor updated successfully");
      } else {
        await vendorApi.create(payload);
        toast.success("Vendor added successfully");
      }
      setIsFormOpen(false);
      fetchVendors(editing ? pagination.page : 1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (v: VendorItem) => {
    setTogglingId(v.id);
    try {
      const next = !v.isActive;
      await vendorApi.toggleStatus(v.id, next);
      toast.success(`Vendor marked as ${next ? "Active" : "Inactive"}`);
      setItems((prev) => prev.map((item) => (item.id === v.id ? { ...item, isActive: next } : item)));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update status");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await vendorApi.remove(deleteTarget.id);
      toast.success("Vendor deleted successfully");
      setDeleteTarget(null);
      fetchVendors(pagination.page);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete vendor");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#e9ecef] dark:border-slate-800 shadow-xs">
        <div className="flex flex-1 flex-col sm:flex-row flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#adb5bd]" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search vendor, code, GST, city..." className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500" />
          </div>
          <div className="w-full sm:w-44">
            <SearchableDropdown
              value={typeFilter}
              onValueChange={(v) => setTypeFilter(v || "")}
              placeholder="All Types"
              options={[{ value: "", label: "All Types" }, ...VENDOR_TYPES.map((t) => ({ value: t, label: t }))]}
            />
          </div>
          <div className="w-full sm:w-36">
            <SearchableDropdown
              value={statusFilter}
              onValueChange={(v) => setStatusFilter((v || "all") as "all" | "true" | "false")}
              searchable={false}
              isClearable={false}
              reorderSelected={false}
              options={[
                { value: "all", label: "All Status" },
                { value: "true", label: "Active" },
                { value: "false", label: "Inactive" },
              ]}
            />
          </div>
        </div>
        <button type="button" onClick={openCreate} className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold shadow-xs cursor-pointer shrink-0">
          <Plus size={16} /> Add Vendor
        </button>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 shadow-xs overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : items.length === 0 ? (
          <TableEmptyState
            message="No vendors found"
            description="Register your suppliers with tax and bank details."
            action={
              <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 text-white text-sm font-bold hover:bg-primary-700 cursor-pointer">
                <Plus size={15} /> Add Vendor
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8f9fa] dark:bg-slate-950/60 border-b border-[#e9ecef] dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-[#6c757d]">
                  <th className="py-3.5 px-5">Vendor</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">GSTIN</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e9ecef] dark:divide-slate-800 text-sm">
                {items.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-[#212529] dark:text-slate-100">{v.name}</p>
                      <span className="font-mono text-[11px] text-primary-600 font-semibold">{v.code}</span>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold">{v.vendorType}</span>
                    </td>
                    <td className="py-3.5 px-4 text-xs space-y-0.5">
                      <p className="font-medium flex items-center gap-1.5"><UserRound size={12} /> {v.contactPerson}</p>
                      <p className="font-mono text-[#6c757d] flex items-center gap-1.5"><Phone size={12} /> {v.phone}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#6c757d]">{v.city}, {v.state}</td>
                    <td className="py-3.5 px-4 font-mono text-xs">{v.gstNumber || "—"}</td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={v.isActive ? "Active" : "Inactive"} loading={togglingId === v.id} onClick={() => handleToggle(v)} />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button type="button" className="p-1.5 rounded-lg text-[#6c757d] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"><MoreVertical size={16} /></button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-36">
                          <DropdownMenuItem onClick={() => setDetail(v)} className="cursor-pointer gap-2"><Eye size={15} /> View</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEdit(v)} className="cursor-pointer gap-2"><Pencil size={15} /> Edit</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setDeleteTarget(v)} className="cursor-pointer gap-2 text-rose-600 focus:text-rose-600"><Trash2 size={15} /> Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3.5 border-t border-[#e9ecef] dark:border-slate-800 text-xs text-[#6c757d]">
            <span>Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.totalItems} items)</span>
            <div className="flex gap-2">
              <button type="button" disabled={pagination.page <= 1} onClick={() => fetchVendors(pagination.page - 1)} className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-800 disabled:opacity-40 cursor-pointer"><ChevronLeft size={16} /></button>
              <button type="button" disabled={pagination.page >= pagination.totalPages} onClick={() => fetchVendors(pagination.page + 1)} className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-800 disabled:opacity-40 cursor-pointer"><ChevronRight size={16} /></button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Vendor Modal matching screenshots */}
      {isFormOpen && (
        <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/50 p-3 sm:p-4" onClick={() => !saving && setIsFormOpen(false)}>
          <div className="w-full max-w-2xl max-h-[92dvh] rounded-2xl bg-white dark:bg-slate-900 border border-[#e9ecef] dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-primary-700 to-primary-600 text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center"><Store size={20} /></div>
                <div>
                  <h3 className="text-base font-bold leading-tight">{editing ? "Edit Vendor" : "Add New Vendor"}</h3>
                  <p className="text-xs text-white/80">Vendor details, address, PAN, GST &amp; bank details</p>
                </div>
              </div>
              <button type="button" onClick={() => setIsFormOpen(false)} className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"><X size={18} /></button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Basic Details */}
              <div className="p-4 rounded-xl border border-[#e9ecef] dark:border-slate-800 space-y-3">
                <p className="text-xs font-bold flex items-center gap-1.5"><Store size={14} className="text-primary-600" /> Basic Details</p>
                <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Vendor / Company Name *" className={inputCls} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">Vendor Code</label>
                    <input type="text" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="Auto-generated (e.g. VND-0001)" className={cn(inputCls, "font-mono")} />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">Vendor Type / Category *</label>
                    <SearchableDropdown
                      value={form.vendorType}
                      onValueChange={(v) => setForm({ ...form, vendorType: v || "" })}
                      placeholder="Select Vendor Type *"
                      options={VENDOR_TYPES.map((t) => ({ value: t, label: t }))}
                    />
                  </div>
                </div>
              </div>

              {/* Contact Details */}
              <div className="p-4 rounded-xl border border-[#e9ecef] dark:border-slate-800 space-y-3">
                <p className="text-xs font-bold flex items-center gap-1.5"><Phone size={14} className="text-primary-600" /> Contact Details</p>
                <input type="text" required value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} placeholder="Contact Person *" className={inputCls} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input type="text" required inputMode="numeric" maxLength={10} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "") })} placeholder="Mobile Number *" className={inputCls} />
                  <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email Address *" className={inputCls} />
                </div>
              </div>

              {/* Address & Location */}
              <div className="p-4 rounded-xl border border-[#e9ecef] dark:border-slate-800 space-y-3">
                <p className="text-xs font-bold flex items-center gap-1.5"><MapPin size={14} className="text-primary-600" /> Address &amp; Location</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input type="text" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City / District *" className={inputCls} />
                  <input type="text" required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="State *" className={inputCls} />
                  <input type="text" required inputMode="numeric" maxLength={6} value={form.pinCode} onChange={(e) => setForm({ ...form, pinCode: e.target.value.replace(/\D/g, "") })} placeholder="PIN Code *" className={cn(inputCls, "font-mono")} />
                </div>
                <input type="text" required value={form.streetAddress} onChange={(e) => setForm({ ...form, streetAddress: e.target.value })} placeholder="Street Address / Building / Area *" className={inputCls} />
              </div>

              {/* Tax & Legal Details */}
              <div className="p-4 rounded-xl border border-[#e9ecef] dark:border-slate-800 space-y-3">
                <p className="text-xs font-bold flex items-center gap-1.5"><FileText size={14} className="text-primary-600" /> Tax &amp; Legal Details</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input type="text" maxLength={15} value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value.toUpperCase() })} placeholder="GST Number (GSTIN) — Optional" className={cn(inputCls, "font-mono uppercase")} />
                  <input type="text" required maxLength={10} value={form.panNumber} onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })} placeholder="PAN Number *" className={cn(inputCls, "font-mono uppercase")} />
                </div>
              </div>

              {/* Bank & Financial Details */}
              <div className="p-4 rounded-xl border border-[#e9ecef] dark:border-slate-800 space-y-3">
                <p className="text-xs font-bold flex items-center gap-1.5"><Landmark size={14} className="text-primary-600" /> Bank &amp; Financial Details</p>
                <input type="text" required value={form.accountHolderName} onChange={(e) => setForm({ ...form, accountHolderName: e.target.value })} placeholder="Account Holder Name *" className={inputCls} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input type="text" required inputMode="numeric" maxLength={18} value={form.bankAccountNumber} onChange={(e) => setForm({ ...form, bankAccountNumber: e.target.value.replace(/\D/g, "") })} placeholder="Bank Account Number *" className={cn(inputCls, "font-mono")} />
                  <input type="text" required maxLength={11} value={form.ifscCode} onChange={(e) => setForm({ ...form, ifscCode: e.target.value.toUpperCase() })} placeholder="IFSC Code *" className={cn(inputCls, "font-mono uppercase")} />
                </div>
              </div>

              {/* Remarks */}
              <div className="p-4 rounded-xl border border-[#e9ecef] dark:border-slate-800 space-y-2.5">
                <p className="text-xs font-bold flex items-center gap-1.5"><AlignLeft size={14} className="text-primary-600" /> Remarks &amp; Notes</p>
                <textarea rows={2} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Remarks / Notes" className={inputCls} />
              </div>

              <div className="flex gap-2.5 pt-1">
                <button type="button" onClick={() => setIsFormOpen(false)} className="flex-1 py-2.5 rounded-xl border border-[#e9ecef] dark:border-slate-700 text-sm font-semibold text-[#495057] dark:text-slate-300 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="flex-[1.6] inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold disabled:opacity-60 cursor-pointer">
                  {saving && <Loader2 size={15} className="animate-spin" />}
                  {editing ? "Save Changes" : "Add Vendor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detail && (
        <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/50 p-4" onClick={() => setDetail(null)}>
          <div className="w-full max-w-lg max-h-[85dvh] rounded-2xl bg-white dark:bg-slate-900 border border-[#e9ecef] dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e9ecef] dark:border-slate-800 shrink-0">
              <h3 className="text-base font-bold">Vendor Details</h3>
              <button type="button" onClick={() => setDetail(null)} className="p-1.5 rounded-lg text-[#adb5bd] hover:bg-slate-100 cursor-pointer"><X size={18} /></button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto text-sm">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <h4 className="text-lg font-bold">{detail.name}</h4>
                  <p className="text-xs font-mono text-primary-600">{detail.code} &bull; {detail.vendorType}</p>
                </div>
                <StatusBadge status={detail.isActive ? "Active" : "Inactive"} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#f8f9fa] dark:bg-slate-950 p-3.5 rounded-xl">
                <p><strong>Contact:</strong> {detail.contactPerson}</p>
                <p className="font-mono"><strong>Phone:</strong> {detail.phone}</p>
                <p className="flex items-center gap-1"><Mail size={12} /> {detail.email}</p>
                <p><strong>PIN:</strong> {detail.pinCode}</p>
                <p className="sm:col-span-2"><strong>Address:</strong> {detail.streetAddress}, {detail.city}, {detail.state}</p>
                <p className="font-mono"><strong>GSTIN:</strong> {detail.gstNumber || "—"}</p>
                <p className="font-mono"><strong>PAN:</strong> {detail.panNumber}</p>
                <p className="sm:col-span-2"><strong>Account Holder:</strong> {detail.accountHolderName}</p>
                <p className="font-mono"><strong>Account No:</strong> {detail.bankAccountNumber}</p>
                <p className="font-mono"><strong>IFSC:</strong> {detail.ifscCode}</p>
                {detail.remarks && <p className="sm:col-span-2"><strong>Remarks:</strong> {detail.remarks}</p>}
              </div>
            </div>
          </div>
        </div>
      )}

      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        toggle={() => setDeleteTarget(null)}
        title="Delete Vendor?"
        message={<>Are you sure you want to delete <strong>{deleteTarget?.name}</strong>?</>}
        isLoading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
