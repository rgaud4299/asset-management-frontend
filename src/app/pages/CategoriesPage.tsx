import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  FolderKanban,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { categoryApi } from "@/lib/api-services";
import { ApiError } from "@/lib/api-client";
import type { Category, Pagination } from "@/lib/types";
import { StatusBadge } from "@/app/components/ui/status-badge";
import { Switch } from "@/app/components/ui/switch";
import { DeleteModal } from "@/app/components/ui/delete-modal";
import { TableEmptyState } from "@/app/components/ui/table-empty-state";
import { SearchableDropdown } from "@/app/components/ui/searchable-dropdown";
import { TableSkeleton } from "@/app/components/ui/shimmer";
import { cn } from "@/lib/utils";

interface FormState {
  name: string;
  code: string;
  description: string;
  isActive: boolean;
}

const emptyForm: FormState = {
  name: "",
  code: "",
  description: "",
  isActive: true,
};

export default function CategoriesPage() {
  const [items, setItems] = useState<Category[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pageSize: 10,
    totalItems: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "true" | "false">(
    "all"
  );
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  // Detail modal
  const [detail, setDetail] = useState<Category | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCategories = useCallback(
    async (page = pagination.page) => {
      setLoading(true);
      try {
        const res = await categoryApi.list({
          page,
          pageSize: pagination.pageSize,
          search: search.trim() || undefined,
          isActive:
            statusFilter === "all" ? undefined : statusFilter === "true",
        });
        setItems(res.data || []);
        if (res.pagination) setPagination(res.pagination);
      } catch (err) {
        toast.error(
          err instanceof ApiError ? err.message : "Failed to load categories"
        );
      } finally {
        setLoading(false);
      }
    },
    [pagination.page, pagination.pageSize, search, statusFilter]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCategories(1);
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setIsFormOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      code: cat.code || "",
      description: cat.description || "",
      isActive: cat.isActive,
    });
    setIsFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      toast.error("Category name must be at least 2 characters.");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await categoryApi.update(editing.id, {
          name: form.name.trim(),
          code: form.code.trim() ? form.code.trim() : null,
          description: form.description.trim()
            ? form.description.trim()
            : null,
          isActive: form.isActive,
        });
        toast.success("Category updated successfully");
      } else {
        await categoryApi.create({
          name: form.name.trim(),
          ...(form.code.trim() ? { code: form.code.trim() } : {}),
          ...(form.description.trim()
            ? { description: form.description.trim() }
            : {}),
          isActive: form.isActive,
        });
        toast.success("Category created successfully");
      }
      setIsFormOpen(false);
      fetchCategories(editing ? pagination.page : 1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (cat: Category) => {
    setTogglingId(cat.id);
    try {
      await categoryApi.toggleStatus(cat.id, !cat.isActive);
      toast.success(
        `Category marked as ${!cat.isActive ? "Active" : "Inactive"}`
      );
      setItems((prev) =>
        prev.map((item) =>
          item.id === cat.id ? { ...item, isActive: !cat.isActive } : item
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

  const handleViewDetail = async (id: string) => {
    setLoadingDetail(true);
    try {
      const res = await categoryApi.getById(id);
      setDetail(res.data);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to fetch details"
      );
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await categoryApi.remove(deleteTarget.id);
      toast.success("Category deleted successfully");
      setDeleteTarget(null);
      fetchCategories(pagination.page);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to delete category"
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#e9ecef] dark:border-slate-800 shadow-xs">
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
          Add Category
        </button>
      </div>

      {/* Table Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 shadow-xs overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : items.length === 0 ? (
          <TableEmptyState
            message="No categories found"
            description="Create your first asset category to start organizing assets."
            action={
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 text-white text-sm font-bold hover:bg-primary-700 cursor-pointer"
              >
                <Plus size={15} /> Create Category
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8f9fa] dark:bg-slate-950/60 border-b border-[#e9ecef] dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-[#6c757d] dark:text-slate-400">
                  <th className="py-3.5 px-5">Category</th>
                  <th className="py-3.5 px-4">Code</th>
                  <th className="py-3.5 px-4">Subcategories</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Created</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e9ecef] dark:divide-slate-800 text-sm">
                {items.map((cat) => (
                  <tr
                    key={cat.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-primary-50 dark:bg-primary-500/15 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
                          <FolderKanban size={17} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#212529] dark:text-slate-100 truncate">
                            {cat.name}
                          </p>
                          {cat.description && (
                            <p className="text-xs text-[#6c757d] dark:text-slate-400 truncate max-w-[260px]">
                              {cat.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {cat.code ? (
                        <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[#495057] dark:text-slate-300 font-semibold">
                          {cat.code}
                        </span>
                      ) : (
                        <span className="text-xs text-[#adb5bd]">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#495057] dark:text-slate-300">
                      {cat._count?.subcategories ?? 0}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="inline-flex items-center gap-2.5">
                        <Switch
                          checked={cat.isActive}
                          disabled={togglingId === cat.id}
                          onCheckedChange={() => handleToggleStatus(cat)}
                          aria-label={`Toggle ${cat.name} status`}
                          className="cursor-pointer"
                        />
                        {togglingId === cat.id ? (
                          <Loader2 size={13} className="animate-spin text-[#6c757d]" />
                        ) : (
                          <span
                            className={cn(
                              "text-xs font-semibold",
                              cat.isActive ? "text-emerald-700" : "text-rose-600"
                            )}
                          >
                            {cat.isActive ? "Active" : "Inactive"}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#6c757d] dark:text-slate-400 whitespace-nowrap">
                      {new Date(cat.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleViewDetail(cat.id)}
                          className="p-2 rounded-lg text-[#6c757d] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600 transition-colors cursor-pointer"
                          title="View Details"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(cat)}
                          className="p-2 rounded-lg text-[#6c757d] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600 transition-colors cursor-pointer"
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(cat)}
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

        {/* Pagination */}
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
                onClick={() => fetchCategories(pagination.page - 1)}
                className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-800 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchCategories(pagination.page + 1)}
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
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-[#e9ecef] dark:border-slate-800 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e9ecef] dark:border-slate-800">
              <h3 className="text-base font-bold">
                {editing ? "Edit Category" : "Create Category"}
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
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. IT Equipment"
                  className={modalInputCls}
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[#6c757d] dark:text-slate-400 mb-1.5 block">
                  Code (Optional)
                </label>
                <input
                  type="text"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="e.g. IT-EQ"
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
                  placeholder="Short description of assets in this category..."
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
                Active category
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

      {/* Detail Modal */}
      {(detail || loadingDetail) && (
        <div
          className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/50 p-4"
          onClick={() => setDetail(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-[#e9ecef] dark:border-slate-800 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e9ecef] dark:border-slate-800">
              <h3 className="text-base font-bold">Category Details</h3>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="p-1.5 rounded-lg text-[#adb5bd] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            {loadingDetail ? (
              <div className="py-16 flex justify-center">
                <Loader2 className="animate-spin text-primary-600" />
              </div>
            ) : detail ? (
              <div className="p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h4 className="text-lg font-bold">{detail.name}</h4>
                    <p className="text-xs font-mono text-[#6c757d] mt-0.5">
                      {detail.code || "No code"} • ID: {detail.id}
                    </p>
                  </div>
                  <StatusBadge
                    status={detail.isActive ? "Active" : "Inactive"}
                  />
                </div>
                {detail.description && (
                  <p className="text-sm text-[#495057] dark:text-slate-300 bg-[#f8f9fa] dark:bg-slate-950 p-3 rounded-xl">
                    {detail.description}
                  </p>
                )}
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#6c757d] dark:text-slate-400 mb-2">
                    Subcategories ({detail.subcategories?.length ?? 0})
                  </p>
                  {detail.subcategories && detail.subcategories.length > 0 ? (
                    <div className="max-h-56 overflow-y-auto divide-y divide-[#e9ecef] dark:divide-slate-800 border border-[#e9ecef] dark:border-slate-800 rounded-xl">
                      {detail.subcategories.map((sub) => (
                        <div
                          key={sub.id}
                          className="px-3.5 py-2.5 flex items-center justify-between text-sm"
                        >
                          <div>
                            <p className="font-semibold">{sub.name}</p>
                            <p className="text-xs font-mono text-[#6c757d]">
                              {sub.code}
                            </p>
                          </div>
                          <StatusBadge
                            status={sub.isActive ? "Active" : "Inactive"}
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#6c757d] py-4 text-center border border-dashed border-[#e9ecef] dark:border-slate-800 rounded-xl">
                      No subcategories attached yet.
                    </p>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        toggle={() => setDeleteTarget(null)}
        title="Delete Category?"
        message={
          <>
            Are you sure you want to delete{" "}
            <strong>{deleteTarget?.name}</strong>? Categories that still have
            subcategories cannot be deleted.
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
