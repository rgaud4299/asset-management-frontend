import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { categoryApi, subcategoryApi } from "@/lib/api-services";
import { ApiError } from "@/lib/api-client";
import type { Category, Pagination, Subcategory } from "@/lib/types";
import { Switch } from "@/app/components/ui/switch";
import { DeleteModal } from "@/app/components/ui/delete-modal";
import { TableEmptyState } from "@/app/components/ui/table-empty-state";
import { SearchableDropdown } from "@/app/components/ui/searchable-dropdown";
import { TableSkeleton } from "@/app/components/ui/shimmer";
import { cn } from "@/lib/utils";

interface FormState {
  name: string;
  code: string;
  categoryId: string;
  description: string;
  isActive: boolean;
}

export default function SubcategoriesPage() {
  const [items, setItems] = useState<Subcategory[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pageSize: 10,
    totalItems: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "true" | "false">(
    "all"
  );
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<Subcategory | null>(null);
  const [form, setForm] = useState<FormState>({
    name: "",
    code: "",
    categoryId: "",
    description: "",
    isActive: true,
  });
  const [saving, setSaving] = useState(false);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<Subcategory | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const res = await categoryApi.list({ page: 1, pageSize: 100 });
      setCategories(res.data || []);
    } catch {
      // handled silently
    }
  }, []);

  const fetchSubcategories = useCallback(
    async (page = pagination.page) => {
      setLoading(true);
      try {
        const res = await subcategoryApi.list({
          page,
          pageSize: pagination.pageSize,
          search: search.trim() || undefined,
          categoryId: categoryFilter || undefined,
          isActive:
            statusFilter === "all" ? undefined : statusFilter === "true",
        });
        setItems(res.data || []);
        if (res.pagination) setPagination(res.pagination);
      } catch (err) {
        toast.error(
          err instanceof ApiError ? err.message : "Failed to load subcategories"
        );
      } finally {
        setLoading(false);
      }
    },
    [
      pagination.page,
      pagination.pageSize,
      search,
      categoryFilter,
      statusFilter,
    ]
  );

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSubcategories(1);
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, categoryFilter, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "",
      code: "",
      categoryId: "",
      description: "",
      isActive: true,
    });
    setIsFormOpen(true);
  };

  const openEdit = (sub: Subcategory) => {
    setEditing(sub);
    setForm({
      name: sub.name,
      code: sub.code,
      categoryId: sub.categoryId,
      description: sub.description || "",
      isActive: sub.isActive,
    });
    setIsFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.categoryId) {
      toast.error("Please select a parent category.");
      return;
    }
    if (form.name.trim().length < 2 || !form.code.trim()) {
      toast.error("Name (min 2 chars) and unique code are required.");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await subcategoryApi.update(editing.id, {
          name: form.name.trim(),
          code: form.code.trim(),
          categoryId: form.categoryId,
          description: form.description.trim()
            ? form.description.trim()
            : null,
          isActive: form.isActive,
        });
        toast.success("Subcategory updated successfully");
      } else {
        await subcategoryApi.create({
          name: form.name.trim(),
          code: form.code.trim(),
          categoryId: form.categoryId,
          ...(form.description.trim()
            ? { description: form.description.trim() }
            : {}),
          isActive: form.isActive,
        });
        toast.success("Subcategory created successfully");
      }
      setIsFormOpen(false);
      fetchSubcategories(editing ? pagination.page : 1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (sub: Subcategory) => {
    setTogglingId(sub.id);
    try {
      await subcategoryApi.toggleStatus(sub.id, !sub.isActive);
      toast.success(
        `Subcategory marked as ${!sub.isActive ? "Active" : "Inactive"}`
      );
      setItems((prev) =>
        prev.map((item) =>
          item.id === sub.id ? { ...item, isActive: !sub.isActive } : item
        )
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to update status"
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await subcategoryApi.remove(deleteTarget.id);
      toast.success("Subcategory deleted successfully");
      setDeleteTarget(null);
      fetchSubcategories(pagination.page);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to delete subcategory"
      );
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
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#adb5bd]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or code..."
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>
          <div className="w-full sm:w-52">
            <SearchableDropdown
              value={categoryFilter}
              onValueChange={(val) => setCategoryFilter(val)}
              placeholder="All Categories"
              searchPlaceholder="Search category..."
              allOption={{ value: "", label: "All Categories" }}
              options={categories.map((cat) => ({
                value: cat.id,
                label: cat.name,
              }))}
            />
          </div>
          <div className="w-full sm:w-44">
            <SearchableDropdown
              value={statusFilter}
              onValueChange={(val) =>
                setStatusFilter((val || "all") as "all" | "true" | "false")
              }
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
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold shadow-xs transition-all cursor-pointer shrink-0"
        >
          <Plus size={16} />
          Add Subcategory
        </button>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 shadow-xs overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : items.length === 0 ? (
          <TableEmptyState
            message="No subcategories found"
            description="Create asset subcategories linked to a parent category."
            action={
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 text-white text-sm font-bold hover:bg-primary-700 cursor-pointer"
              >
                <Plus size={15} /> Create Subcategory
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8f9fa] dark:bg-slate-950/60 border-b border-[#e9ecef] dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-[#6c757d] dark:text-slate-400">
                  <th className="py-3.5 px-5">Subcategory</th>
                  <th className="py-3.5 px-4">Code</th>
                  <th className="py-3.5 px-4">Parent Category</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Created</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e9ecef] dark:divide-slate-800 text-sm">
                {items.map((sub) => (
                  <tr
                    key={sub.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <Layers size={17} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#212529] dark:text-slate-100 truncate">
                            {sub.name}
                          </p>
                          {sub.description && (
                            <p className="text-xs text-[#6c757d] dark:text-slate-400 truncate max-w-[260px]">
                              {sub.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[#495057] dark:text-slate-300 font-semibold">
                        {sub.code}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
                        {sub.category?.name || "—"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="inline-flex items-center gap-2.5">
                        <Switch
                          checked={sub.isActive}
                          disabled={togglingId === sub.id}
                          onCheckedChange={() => handleToggleStatus(sub)}
                          aria-label={`Toggle ${sub.name} status`}
                          className="cursor-pointer"
                        />
                        {togglingId === sub.id ? (
                          <Loader2 size={13} className="animate-spin text-[#6c757d]" />
                        ) : (
                          <span
                            className={cn(
                              "text-xs font-semibold",
                              sub.isActive ? "text-emerald-700" : "text-rose-600"
                            )}
                          >
                            {sub.isActive ? "Active" : "Inactive"}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#6c757d] dark:text-slate-400 whitespace-nowrap">
                      {new Date(sub.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(sub)}
                          className="p-2 rounded-lg text-[#6c757d] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600 transition-colors cursor-pointer"
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(sub)}
                          className="p-2 rounded-lg text-[#6c757d] hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 transition-colors cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3.5 border-t border-[#e9ecef] dark:border-slate-800 text-xs text-[#6c757d] dark:text-slate-400">
            <span>
              Page <strong>{pagination.page}</strong> of{" "}
              <strong>{pagination.totalPages}</strong> ({pagination.totalItems}{" "}
              items)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => fetchSubcategories(pagination.page - 1)}
                className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-800 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchSubcategories(pagination.page + 1)}
                className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-800 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/50 p-4"
          onClick={() => !saving && setIsFormOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-[#e9ecef] dark:border-slate-800 shadow-2xl overflow-visible"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e9ecef] dark:border-slate-800">
              <h3 className="text-base font-bold">
                {editing ? "Edit Subcategory" : "Create Subcategory"}
              </h3>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 rounded-lg text-[#adb5bd] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[#6c757d] dark:text-slate-400 mb-1.5 block">
                  Parent Category *
                </label>
                <SearchableDropdown
                  value={form.categoryId}
                  onValueChange={(val) => setForm({ ...form, categoryId: val })}
                  placeholder="Select category..."
                  searchPlaceholder="Search category..."
                  isClearable={false}
                  options={categories.map((cat) => ({
                    value: cat.id,
                    label: cat.name,
                  }))}
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[#6c757d] dark:text-slate-400 mb-1.5 block">
                  Subcategory Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Laptops"
                  className={modalInputCls}
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[#6c757d] dark:text-slate-400 mb-1.5 block">
                  Unique Code *
                </label>
                <input
                  type="text"
                  required
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="e.g. IT-LAP"
                  className={cn(modalInputCls, "font-mono")}
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[#6c757d] dark:text-slate-400 mb-1.5 block">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Optional description..."
                  className={modalInputCls}
                />
              </div>
              <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm({ ...form, isActive: e.target.checked })
                  }
                  className="w-4 h-4 accent-primary-600 rounded"
                />
                Active subcategory
              </label>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#e9ecef] dark:border-slate-800 text-sm font-semibold text-[#6c757d] hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 size={15} className="animate-spin" />}
                  {editing ? "Save Changes" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        toggle={() => setDeleteTarget(null)}
        title="Delete Subcategory?"
        message={
          <>
            Are you sure you want to delete{" "}
            <strong>{deleteTarget?.name}</strong> (
            <span className="font-mono">{deleteTarget?.code}</span>)?
          </>
        }
        isLoading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}

const modalInputCls =
  "w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500";
