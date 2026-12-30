import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Briefcase,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  IdCard,
  Loader2,
  Mail,
  MapPin,
  MoreVertical,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { departmentApi, employeeApi, locationApi } from "@/lib/api-services";
import { ApiError } from "@/lib/api-client";
import type {
  DepartmentItem,
  EmployeeItem,
  LocationItem,
  Pagination,
} from "@/lib/types";
import { DeleteModal } from "@/app/components/ui/delete-modal";
import { TableEmptyState } from "@/app/components/ui/table-empty-state";
import { SearchableDropdown } from "@/app/components/ui/searchable-dropdown";
import { DatePicker } from "@/app/components/ui/date-picker";
import { TableSkeleton } from "@/app/components/ui/shimmer";
import { StatusBadge } from "@/app/components/ui/status-badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/app/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface FormState {
  name: string;
  designation: string;
  joiningDate: string;
  phone: string;
  email: string;
  departmentId: string;
  locationId: string;
  isActive: boolean;
}

const emptyForm: FormState = {
  name: "",
  designation: "",
  joiningDate: "",
  phone: "",
  email: "",
  departmentId: "",
  locationId: "",
  isActive: true,
};

const inputWithIconCls =
  "w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500";

export default function EmployeesPage() {
  const [items, setItems] = useState<EmployeeItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pageSize: 12,
    totalItems: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [locFilter, setLocFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "true" | "false">("all");
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<EmployeeItem | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<EmployeeItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    Promise.all([
      departmentApi.list({ page: 1, pageSize: 100 }),
      locationApi.list({ page: 1, pageSize: 100 }),
    ])
      .then(([d, l]) => {
        setDepartments(d.data || []);
        setLocations(l.data || []);
      })
      .catch(() => {});
  }, []);

  const fetchEmployees = useCallback(
    async (page = pagination.page) => {
      setLoading(true);
      try {
        const res = await employeeApi.list({
          page,
          pageSize: pagination.pageSize,
          search: search.trim() || undefined,
          departmentId: deptFilter || undefined,
          locationId: locFilter || undefined,
          isActive: statusFilter === "all" ? undefined : statusFilter === "true",
        });
        setItems(res.data || []);
        if (res.pagination) setPagination(res.pagination);
      } catch (err) {
        toast.error(err instanceof ApiError ? err.message : "Failed to load employees");
      } finally {
        setLoading(false);
      }
    },
    [pagination.page, pagination.pageSize, search, deptFilter, locFilter, statusFilter]
  );

  useEffect(() => {
    const t = setTimeout(() => fetchEmployees(1), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, deptFilter, locFilter, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setIsFormOpen(true);
  };

  const openEdit = (emp: EmployeeItem) => {
    setEditing(emp);
    setForm({
      name: emp.name,
      designation: emp.designation || "",
      joiningDate: emp.joiningDate ? emp.joiningDate.slice(0, 10) : "",
      phone: emp.phone || "",
      email: emp.email || "",
      departmentId: emp.departmentId || "",
      locationId: emp.locationId || "",
      isActive: emp.isActive,
    });
    setIsFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      toast.error("Employee name must be at least 2 characters.");
      return;
    }
    if (form.phone.trim() && !/^\d{10}$/.test(form.phone.trim())) {
      toast.error("Mobile number must be exactly 10 digits.");
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await employeeApi.update(editing.id, {
          name: form.name.trim(),
          designation: form.designation.trim() || null,
          joiningDate: form.joiningDate || null,
          phone: form.phone.trim() || null,
          email: form.email.trim() || null,
          departmentId: form.departmentId || null,
          locationId: form.locationId || null,
          isActive: form.isActive,
        });
        toast.success("Employee updated successfully");
      } else {
        await employeeApi.create({
          name: form.name.trim(),
          ...(form.designation.trim() ? { designation: form.designation.trim() } : {}),
          ...(form.joiningDate ? { joiningDate: form.joiningDate } : {}),
          ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
          ...(form.email.trim() ? { email: form.email.trim() } : {}),
          ...(form.departmentId ? { departmentId: form.departmentId } : {}),
          ...(form.locationId ? { locationId: form.locationId } : {}),
          isActive: form.isActive,
        });
        toast.success("Employee added successfully");
      }
      setIsFormOpen(false);
      fetchEmployees(editing ? pagination.page : 1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (emp: EmployeeItem) => {
    setTogglingId(emp.id);
    try {
      const next = !emp.isActive;
      await employeeApi.toggleStatus(emp.id, next);
      toast.success(`Employee marked as ${next ? "Active" : "Inactive"}`);
      setItems((prev) =>
        prev.map((item) => (item.id === emp.id ? { ...item, isActive: next } : item))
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
      await employeeApi.remove(deleteTarget.id);
      toast.success("Employee deleted successfully");
      setDeleteTarget(null);
      fetchEmployees(pagination.page);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete employee");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#e9ecef] dark:border-slate-800 shadow-xs">
        <div className="flex flex-1 flex-col sm:flex-row flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#adb5bd]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone..."
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>
          <div className="w-full sm:w-44">
            <SearchableDropdown
              value={deptFilter}
              onValueChange={(v) => setDeptFilter(v || "")}
              placeholder="All Departments"
              options={[
                { value: "", label: "All Departments" },
                ...departments.map((d) => ({ value: d.id, label: d.name })),
              ]}
            />
          </div>
          <div className="w-full sm:w-44">
            <SearchableDropdown
              value={locFilter}
              onValueChange={(v) => setLocFilter(v || "")}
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
        <button type="button" onClick={openCreate} className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold shadow-xs cursor-pointer shrink-0">
          <Plus size={16} /> Add Employee
        </button>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 shadow-xs overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : items.length === 0 ? (
          <TableEmptyState
            message="No employees found"
            description="Add your first employee to assign assets later."
            action={
              <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 text-white text-sm font-bold hover:bg-primary-700 cursor-pointer">
                <Plus size={15} /> Add Employee
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8f9fa] dark:bg-slate-950/60 border-b border-[#e9ecef] dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-[#6c757d]">
                  <th className="py-3.5 px-5">Employee</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Department</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">Joined</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e9ecef] dark:divide-slate-800 text-sm">
                {items.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-violet-50 dark:bg-violet-500/15 text-violet-600 flex items-center justify-center shrink-0 font-bold text-xs">
                          {emp.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#212529] dark:text-slate-100 truncate">{emp.name}</p>
                          <p className="text-xs text-[#6c757d] truncate">{emp.designation || "—"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#495057] dark:text-slate-300 space-y-0.5">
                      {emp.phone && <p className="font-mono flex items-center gap-1.5"><Phone size={12} /> {emp.phone}</p>}
                      {emp.email && <p className="flex items-center gap-1.5"><Mail size={12} /> {emp.email}</p>}
                      {!emp.phone && !emp.email && <span className="text-[#adb5bd]">—</span>}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {emp.department ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-primary-50 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300 font-semibold">
                          <Building2 size={12} /> {emp.department.name}
                        </span>
                      ) : <span className="text-[#adb5bd]">—</span>}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {emp.location ? (
                        <span className="inline-flex items-center gap-1 text-[#495057] dark:text-slate-300">
                          <MapPin size={12} className="text-rose-500" /> {emp.location.name}
                        </span>
                      ) : <span className="text-[#adb5bd]">—</span>}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#6c757d] whitespace-nowrap">
                      {emp.joiningDate ? new Date(emp.joiningDate).toLocaleDateString() : "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={emp.isActive ? "Active" : "Inactive"} loading={togglingId === emp.id} onClick={() => handleToggle(emp)} />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button type="button" className="p-1.5 rounded-lg text-[#6c757d] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                            <MoreVertical size={16} />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-36">
                          <DropdownMenuItem onClick={() => openEdit(emp)} className="cursor-pointer gap-2"><Pencil size={15} /> Edit</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setDeleteTarget(emp)} className="cursor-pointer gap-2 text-rose-600 focus:text-rose-600"><Trash2 size={15} /> Delete</DropdownMenuItem>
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
              <button type="button" disabled={pagination.page <= 1} onClick={() => fetchEmployees(pagination.page - 1)} className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-800 disabled:opacity-40 cursor-pointer"><ChevronLeft size={16} /></button>
              <button type="button" disabled={pagination.page >= pagination.totalPages} onClick={() => fetchEmployees(pagination.page + 1)} className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-800 disabled:opacity-40 cursor-pointer"><ChevronRight size={16} /></button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Modal matching screenshot */}
      {isFormOpen && (
        <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/50 p-3 sm:p-4" onClick={() => !saving && setIsFormOpen(false)}>
          <div className="w-full max-w-lg max-h-[92dvh] rounded-2xl bg-white dark:bg-slate-900 border border-[#e9ecef] dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-primary-700 to-primary-600 text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center"><IdCard size={20} /></div>
                <div>
                  <h3 className="text-base font-bold leading-tight">{editing ? "Edit Employee" : "Add New Employee"}</h3>
                  <p className="text-xs text-white/80">Employee profile, department &amp; location</p>
                </div>
              </div>
              <button type="button" onClick={() => setIsFormOpen(false)} className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"><X size={18} /></button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="p-4 rounded-xl border border-[#e9ecef] dark:border-slate-800 space-y-3">
                <p className="text-xs font-bold flex items-center gap-1.5"><UserRound size={14} className="text-primary-600" /> Basic Details</p>
                <div className="relative">
                  <UserRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600" />
                  <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Employee Name *" className={inputWithIconCls} />
                </div>
                <div className="relative">
                  <Briefcase size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600" />
                  <input type="text" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} placeholder="Designation" className={inputWithIconCls} />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">Joining Date</label>
                  <DatePicker
                    value={form.joiningDate}
                    onChange={(val) => setForm({ ...form, joiningDate: val })}
                    placeholder="Select joining date"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl border border-[#e9ecef] dark:border-slate-800 space-y-3">
                <p className="text-xs font-bold flex items-center gap-1.5"><Phone size={14} className="text-primary-600" /> Contact Details</p>
                <div className="relative">
                  <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600" />
                  <input type="text" inputMode="numeric" maxLength={10} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "") })} placeholder="Mobile Number" className={inputWithIconCls} />
                </div>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600" />
                  <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email Address" className={inputWithIconCls} />
                </div>
              </div>

              <div className="p-4 rounded-xl border border-[#e9ecef] dark:border-slate-800 space-y-3">
                <p className="text-xs font-bold flex items-center gap-1.5"><Building2 size={14} className="text-primary-600" /> Department &amp; Location</p>
                <div>
                  <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">Department</label>
                  <SearchableDropdown
                    value={form.departmentId}
                    onValueChange={(v) => setForm({ ...form, departmentId: v || "" })}
                    placeholder="Select Department"
                    options={departments.map((d) => ({ value: d.id, label: `${d.name} (${d.code})` }))}
                  />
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
                <div>
                  <label className="text-[11px] font-semibold text-[#6c757d] mb-1 block">Status</label>
                  <SearchableDropdown
                    value={form.isActive ? "true" : "false"}
                    onValueChange={(v) => setForm({ ...form, isActive: v !== "false" })}
                    searchable={false}
                    isClearable={false}
                    reorderSelected={false}
                    options={[
                      { value: "true", label: "Active" },
                      { value: "false", label: "Inactive" },
                    ]}
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button type="button" onClick={() => setIsFormOpen(false)} className="flex-1 py-2.5 rounded-xl border border-[#e9ecef] dark:border-slate-700 text-sm font-semibold text-[#495057] dark:text-slate-300 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className={cn("flex-[1.6] inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold disabled:opacity-60 cursor-pointer")}>
                  {saving && <Loader2 size={15} className="animate-spin" />}
                  {editing ? "Save Changes" : "Add Employee"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        toggle={() => setDeleteTarget(null)}
        title="Delete Employee?"
        message={<>Are you sure you want to delete <strong>{deleteTarget?.name}</strong>?</>}
        isLoading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
