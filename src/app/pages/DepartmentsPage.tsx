import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Info,
  Loader2,
  Mail,
  MapPin,
  MoreVertical,
  Pencil,
  Phone,
  Plus,
  QrCode,
  Save,
  Search,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { departmentApi, locationApi } from "@/lib/api-services";
import { ApiError } from "@/lib/api-client";
import type {
  DepartmentItem,
  LocationItem,
  Pagination,
} from "@/lib/types";
import { DeleteModal } from "@/app/components/ui/delete-modal";
import { TableEmptyState } from "@/app/components/ui/table-empty-state";
import { SearchableDropdown } from "@/app/components/ui/searchable-dropdown";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/app/components/ui/dropdown-menu";
import { CardGridSkeleton } from "@/app/components/ui/shimmer";
import { cn } from "@/lib/utils";

interface FormState {
  name: string;
  code: string;
  headName: string;
  locationId: string;
  phone: string;
  email: string;
  isActive: boolean;
}

const emptyForm: FormState = {
  name: "",
  code: "",
  headName: "",
  locationId: "",
  phone: "",
  email: "",
  isActive: true,
};

const inputWithIconCls =
  "w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500";

function ToggleSwitch({
  checked,
  disabled,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-60",
        checked ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-700"
      )}
    >
      <span
        className={cn(
          "inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-sm transition-transform",
          checked ? "translate-x-[22px]" : "translate-x-[3px]"
        )}
      />
    </button>
  );
}

export default function DepartmentsPage() {
  const [items, setItems] = useState<DepartmentItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pageSize: 12,
    totalItems: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "true" | "false">("all");
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<DepartmentItem | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<DepartmentItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    locationApi
      .list({ page: 1, pageSize: 100 })
      .then((res) => setLocations(res.data || []))
      .catch(() => {});
  }, []);

  const fetchDepartments = useCallback(
    async (page = pagination.page) => {
      setLoading(true);
      try {
        const res = await departmentApi.list({
          page,
          pageSize: pagination.pageSize,
          search: search.trim() || undefined,
          locationId: locationFilter || undefined,
          isActive: statusFilter === "all" ? undefined : statusFilter === "true",
        });
        setItems(res.data || []);
        if (res.pagination) setPagination(res.pagination);
      } catch (err) {
        toast.error(err instanceof ApiError ? err.message : "Failed to load departments");
      } finally {
        setLoading(false);
      }
    },
    [pagination.page, pagination.pageSize, search, locationFilter, statusFilter]
  );

  useEffect(() => {
    const t = setTimeout(() => fetchDepartments(1), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, locationFilter, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setIsFormOpen(true);
  };

  const openEdit = (dept: DepartmentItem) => {
    setEditing(dept);
    setForm({
      name: dept.name,
      code: dept.code,
      headName: dept.headName || "",
      locationId: dept.locationId || "",
      phone: dept.phone || "",
      email: dept.email || "",
      isActive: dept.isActive,
    });
    setIsFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      toast.error("Department name must be at least 2 characters.");
      return;
    }
    if (!form.code.trim()) {
      toast.error("Department code is required.");
      return;
    }
    if (form.phone.trim() && !/^\d{10}$/.test(form.phone.trim())) {
      toast.error("Phone number must be exactly 10 digits.");
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await departmentApi.update(editing.id, {
          name: form.name.trim(),
          code: form.code.trim(),
          headName: form.headName.trim() || null,
          locationId: form.locationId || null,
          phone: form.phone.trim() || null,
          email: form.email.trim() || null,
          isActive: form.isActive,
        });
        toast.success("Department updated successfully");
      } else {
        await departmentApi.create({
          name: form.name.trim(),
          code: form.code.trim(),
          ...(form.headName.trim() ? { headName: form.headName.trim() } : {}),
          ...(form.locationId ? { locationId: form.locationId } : {}),
          ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
          ...(form.email.trim() ? { email: form.email.trim() } : {}),
          isActive: form.isActive,
        });
        toast.success("Department created successfully");
      }
      setIsFormOpen(false);
      fetchDepartments(editing ? pagination.page : 1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (dept: DepartmentItem) => {
    setTogglingId(dept.id);
    try {
      const next = !dept.isActive;
      await departmentApi.toggleStatus(dept.id, next);
      toast.success(`Department marked as ${next ? "Active" : "Inactive"}`);
      setItems((prev) =>
        prev.map((item) => (item.id === dept.id ? { ...item, isActive: next } : item))
      );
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
      await departmentApi.remove(deleteTarget.id);
      toast.success("Department deleted successfully");
      setDeleteTarget(null);
      fetchDepartments(pagination.page);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete department");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#e9ecef] dark:border-slate-800 shadow-xs">
        <div className="flex flex-1 flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#adb5bd]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, code, or head..."
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>
          <div className="w-full sm:w-48">
            <SearchableDropdown
              value={locationFilter}
              onValueChange={(v) => setLocationFilter(v || "")}
              placeholder="All Locations"
              options={[
                { value: "", label: "All Locations" },
                ...locations.map((l) => ({ value: l.id, label: l.name })),
              ]}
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
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold shadow-xs cursor-pointer shrink-0"
        >
          <Plus size={16} /> Add Department
        </button>
      </div>

      {/* Cards */}
      {loading ? (
        <CardGridSkeleton count={6} columns={3} compact />
      ) : items.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800">
          <TableEmptyState
            message="No departments found"
            description="Create your first department to organize employees."
            action={
              <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 text-white text-sm font-bold hover:bg-primary-700 cursor-pointer">
                <Plus size={15} /> Add Department
              </button>
            }
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {items.map((dept) => (
              <div key={dept.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 p-5 shadow-xs hover:shadow-md hover:border-primary-200 dark:hover:border-primary-800 transition-all space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-[#212529] dark:text-slate-100 truncate">{dept.name}</h3>
                    <span className="inline-flex items-center mt-1.5 px-2.5 py-0.5 rounded-lg bg-primary-50 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300 text-xs font-semibold font-mono">
                      Code: {dept.code}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={cn("text-xs font-semibold", dept.isActive ? "text-emerald-600" : "text-slate-400")}>
                      {dept.isActive ? "Active" : "Inactive"}
                    </span>
                    <ToggleSwitch checked={dept.isActive} disabled={togglingId === dept.id} onChange={() => handleToggle(dept)} />
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button type="button" className="p-1.5 rounded-lg text-[#6c757d] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                          <MoreVertical size={17} />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-36">
                        <DropdownMenuItem onClick={() => openEdit(dept)} className="cursor-pointer gap-2">
                          <Pencil size={15} /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setDeleteTarget(dept)} className="cursor-pointer gap-2 text-rose-600 focus:text-rose-600">
                          <Trash2 size={15} /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-[#495057] dark:text-slate-300 pt-1">
                  {dept.headName && (
                    <p className="flex items-center gap-2">
                      <UserRound size={14} className="text-primary-600 shrink-0" />
                      <span><strong className="font-semibold">Head:</strong> {dept.headName}</span>
                    </p>
                  )}
                  {dept.location && (
                    <p className="flex items-center gap-2">
                      <MapPin size={14} className="text-rose-500 shrink-0" />
                      <span>Location: {dept.location.name}</span>
                    </p>
                  )}
                  {dept.phone && (
                    <p className="flex items-center gap-2 font-mono">
                      <Phone size={14} className="text-[#6c757d] shrink-0" />
                      <span>{dept.phone}</span>
                    </p>
                  )}
                  {dept.email && (
                    <p className="flex items-center gap-2 truncate">
                      <Mail size={14} className="text-[#6c757d] shrink-0" />
                      <span className="truncate">{dept.email}</span>
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-[#f1f3f5] dark:border-slate-800 flex items-center justify-between text-[11px] text-[#6c757d]">
                  <span>Employees</span>
                  <span className="font-bold text-[#212529] dark:text-slate-200">{dept._count?.employees ?? 0}</span>
                </div>
              </div>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3.5 bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 text-xs text-[#6c757d]">
              <span>Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.totalItems} items)</span>
              <div className="flex gap-2">
                <button type="button" disabled={pagination.page <= 1} onClick={() => fetchDepartments(pagination.page - 1)} className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-800 disabled:opacity-40 cursor-pointer"><ChevronLeft size={16} /></button>
                <button type="button" disabled={pagination.page >= pagination.totalPages} onClick={() => fetchDepartments(pagination.page + 1)} className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-800 disabled:opacity-40 cursor-pointer"><ChevronRight size={16} /></button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Modal matching screenshot */}
      {isFormOpen && (
        <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/50 p-3 sm:p-4" onClick={() => !saving && setIsFormOpen(false)}>
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-[#e9ecef] dark:border-slate-800 shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-primary-700 to-primary-600 text-white px-5 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                  <Building2 size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold leading-tight">{editing ? "Edit Department" : "Add New Department"}</h3>
                  <p className="text-xs text-white/80">Department details, head, location &amp; contact</p>
                </div>
              </div>
              <button type="button" onClick={() => setIsFormOpen(false)} className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div className="p-4 rounded-xl border border-[#e9ecef] dark:border-slate-800 space-y-3.5">
                <p className="text-xs font-bold text-[#212529] dark:text-slate-100 flex items-center gap-1.5">
                  <Info size={14} className="text-primary-600" /> Department Information
                </p>

                <div className="relative">
                  <Building2 size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600" />
                  <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Department Name *" className={inputWithIconCls} />
                </div>

                <div className="relative">
                  <QrCode size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600" />
                  <input type="text" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="Department Code *" className={cn(inputWithIconCls, "font-mono")} />
                </div>

                <div className="relative">
                  <UserRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600" />
                  <input type="text" value={form.headName} onChange={(e) => setForm({ ...form, headName: e.target.value })} placeholder="Department Head" className={inputWithIconCls} />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">Location / Campus</label>
                  <SearchableDropdown
                    value={form.locationId}
                    onValueChange={(v) => setForm({ ...form, locationId: v || "" })}
                    placeholder="Select Location / Campus"
                    options={locations.map((l) => ({ value: l.id, label: `${l.name} (${l.code})` }))}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="relative">
                    <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600" />
                    <input type="text" inputMode="numeric" maxLength={10} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "") })} placeholder="Phone (10 digits)" className={inputWithIconCls} />
                  </div>
                  <div className="relative">
                    <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600" />
                    <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email" className={inputWithIconCls} />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-sm font-semibold">Status ({form.isActive ? "Active" : "Inactive"}):</span>
                  <ToggleSwitch checked={form.isActive} onChange={(isActive) => setForm({ ...form, isActive })} />
                </div>
              </div>

              <div className="flex gap-2.5">
                <button type="button" onClick={() => setIsFormOpen(false)} className="flex-1 py-2.5 rounded-xl border border-[#e9ecef] dark:border-slate-700 text-sm font-semibold text-[#495057] dark:text-slate-300 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="flex-[1.6] inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold disabled:opacity-60 cursor-pointer">
                  {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                  Save Department
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        toggle={() => setDeleteTarget(null)}
        title="Delete Department?"
        message={<>Are you sure you want to delete <strong>{deleteTarget?.name}</strong>? Departments with employees cannot be deleted.</>}
        isLoading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
