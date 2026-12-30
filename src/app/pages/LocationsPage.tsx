import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  DoorOpen,
  Eye,
  Home,
  Layers,
  Loader2,
  Mail,
  MapPin,
  MoreVertical,
  Network,
  Pencil,
  Phone,
  Plus,
  QrCode,
  Search,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { locationApi } from "@/lib/api-services";
import { ApiError } from "@/lib/api-client";
import type {
  LocationBuilding,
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

type WizardStep = 1 | 2 | 3 | 4;

interface FormState {
  name: string;
  code: string;
  address: string;
  isActive: boolean;
  buildings: LocationBuilding[];
  contactName: string;
  contactPhone: string;
  contactEmail: string;
}

const emptyForm: FormState = {
  name: "",
  code: "",
  address: "",
  isActive: true,
  buildings: [],
  contactName: "",
  contactPhone: "",
  contactEmail: "",
};

const STEPS: { step: WizardStep; title: string; subtitle: string }[] = [
  { step: 1, title: "Area / Campus", subtitle: "Basic location details" },
  { step: 2, title: "Buildings & Floors", subtitle: "Add structures in campus" },
  { step: 3, title: "Sections / Rooms", subtitle: "Map rooms to floors" },
  { step: 4, title: "Contact Details", subtitle: "Supervisor info" },
];

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputCls =
  "w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all";

const inputWithIconCls =
  "w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all";

function ToggleSwitch({
  checked,
  disabled,
  onChange,
  label,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label || "Toggle status"}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed",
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

export default function LocationsPage() {
  const [items, setItems] = useState<LocationItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    pageSize: 12,
    totalItems: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "true" | "false">(
    "all"
  );
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // 4-step Wizard Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<LocationItem | null>(null);
  const [step, setStep] = useState<WizardStep>(1);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  // Step 3 room mapping selection state
  const [selectedBuildingIdx, setSelectedBuildingIdx] = useState<string>("");
  const [selectedFloorIdx, setSelectedFloorIdx] = useState<string>("");
  const [roomInput, setRoomInput] = useState("");

  // Detail modal
  const [detail, setDetail] = useState<LocationItem | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<LocationItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchLocations = useCallback(
    async (page = pagination.page) => {
      setLoading(true);
      try {
        const res = await locationApi.list({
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
          err instanceof ApiError ? err.message : "Failed to load locations"
        );
      } finally {
        setLoading(false);
      }
    },
    [pagination.page, pagination.pageSize, search, statusFilter]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLocations(1);
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setStep(1);
    setSelectedBuildingIdx("");
    setSelectedFloorIdx("");
    setRoomInput("");
    setIsFormOpen(true);
  };

  const openEdit = (loc: LocationItem) => {
    const clonedBuildings: LocationBuilding[] = (loc.buildings || []).map(
      (b) => ({
        name: b.name,
        floors: (b.floors || []).map((f) => ({
          name: f.name,
          rooms: [...(f.rooms || [])],
        })),
      })
    );
    setEditing(loc);
    setForm({
      name: loc.name,
      code: loc.code,
      address: loc.address || "",
      isActive: loc.isActive,
      buildings: clonedBuildings,
      contactName: loc.contactName || "",
      contactPhone: loc.contactPhone || "",
      contactEmail: loc.contactEmail || "",
    });
    setStep(1);
    setSelectedBuildingIdx(clonedBuildings.length > 0 ? "0" : "");
    setSelectedFloorIdx(
      clonedBuildings[0]?.floors?.length ? "0" : ""
    );
    setRoomInput("");
    setIsFormOpen(true);
  };

  const validateStep = (targetStep: WizardStep): string | null => {
    if (targetStep === 1) {
      if (form.name.trim().length < 2) {
        return "Area/Campus name must be at least 2 characters.";
      }
      if (!form.code.trim()) {
        return "Location code is required.";
      }
    }

    if (targetStep === 2) {
      const seenBuildings = new Set<string>();
      for (let i = 0; i < form.buildings.length; i++) {
        const bName = form.buildings[i].name.trim();
        if (!bName) {
          return `Please enter a name for Building #${i + 1} or remove it.`;
        }
        const bKey = bName.toLowerCase();
        if (seenBuildings.has(bKey)) {
          return `Duplicate building name "${bName}".`;
        }
        seenBuildings.add(bKey);

        const seenFloors = new Set<string>();
        for (let j = 0; j < form.buildings[i].floors.length; j++) {
          const fName = form.buildings[i].floors[j].name.trim();
          if (!fName) {
            return `Please enter a floor name in "${bName}" or remove it.`;
          }
          const fKey = fName.toLowerCase();
          if (seenFloors.has(fKey)) {
            return `Duplicate floor name "${fName}" in "${bName}".`;
          }
          seenFloors.add(fKey);
        }
      }
    }

    if (targetStep === 4) {
      const cName = form.contactName.trim();
      const cPhone = form.contactPhone.trim();
      const cEmail = form.contactEmail.trim();
      if (cName && cName.length < 2) {
        return "Contact person name must be at least 2 characters.";
      }
      if (cPhone && !/^\d{10}$/.test(cPhone)) {
        return "Phone number must be exactly 10 digits.";
      }
      if (cEmail && !emailRegex.test(cEmail)) {
        return "Enter a valid contact email address.";
      }
    }

    return null;
  };

  const goNext = () => {
    const err = validateStep(step);
    if (err) {
      toast.error(err);
      return;
    }
    if (step === 2) {
      // Auto-select first building/floor when entering Step 3
      const nextB =
        selectedBuildingIdx &&
        form.buildings[Number(selectedBuildingIdx)]
          ? selectedBuildingIdx
          : form.buildings.length > 0
          ? "0"
          : "";
      setSelectedBuildingIdx(nextB);
      const bObj = nextB ? form.buildings[Number(nextB)] : null;
      const nextF =
        bObj && bObj.floors.length > 0
          ? selectedFloorIdx && bObj.floors[Number(selectedFloorIdx)]
            ? selectedFloorIdx
            : "0"
          : "";
      setSelectedFloorIdx(nextF);
    }
    setStep((prev) => Math.min(4, prev + 1) as WizardStep);
  };

  const goBack = () => setStep((prev) => Math.max(1, prev - 1) as WizardStep);

  // Building & Floor helpers (Step 2)
  const addBuilding = () => {
    setForm((prev) => ({
      ...prev,
      buildings: [...prev.buildings, { name: "", floors: [{ name: "", rooms: [] }] }],
    }));
  };

  const removeBuilding = (bIdx: number) => {
    setForm((prev) => ({
      ...prev,
      buildings: prev.buildings.filter((_, i) => i !== bIdx),
    }));
    setSelectedBuildingIdx("");
    setSelectedFloorIdx("");
  };

  const updateBuildingName = (bIdx: number, name: string) => {
    setForm((prev) => ({
      ...prev,
      buildings: prev.buildings.map((b, i) =>
        i === bIdx ? { ...b, name } : b
      ),
    }));
  };

  const addFloor = (bIdx: number) => {
    setForm((prev) => ({
      ...prev,
      buildings: prev.buildings.map((b, i) =>
        i === bIdx
          ? { ...b, floors: [...b.floors, { name: "", rooms: [] }] }
          : b
      ),
    }));
  };

  const removeFloor = (bIdx: number, fIdx: number) => {
    setForm((prev) => ({
      ...prev,
      buildings: prev.buildings.map((b, i) =>
        i === bIdx
          ? { ...b, floors: b.floors.filter((_, j) => j !== fIdx) }
          : b
      ),
    }));
    setSelectedFloorIdx("");
  };

  const updateFloorName = (bIdx: number, fIdx: number, name: string) => {
    setForm((prev) => ({
      ...prev,
      buildings: prev.buildings.map((b, i) =>
        i === bIdx
          ? {
              ...b,
              floors: b.floors.map((f, j) =>
                j === fIdx ? { ...f, name } : f
              ),
            }
          : b
      ),
    }));
  };

  // Room mapping helpers (Step 3)
  const activeBuildingIdx =
    selectedBuildingIdx !== "" ? Number(selectedBuildingIdx) : -1;
  const activeFloorIdx = selectedFloorIdx !== "" ? Number(selectedFloorIdx) : -1;
  const activeBuilding =
    activeBuildingIdx >= 0 ? form.buildings[activeBuildingIdx] : null;
  const activeFloor =
    activeBuilding && activeFloorIdx >= 0
      ? activeBuilding.floors[activeFloorIdx]
      : null;

  const handleAddRoom = () => {
    if (!activeBuilding || !activeFloor) {
      toast.error("Select a building and floor first.");
      return;
    }
    const trimmed = roomInput.trim();
    if (!trimmed) {
      toast.error("Enter a room or section name.");
      return;
    }
    if (
      activeFloor.rooms.some(
        (r) => r.trim().toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      toast.error(`Duplicate room name "${trimmed}" on this floor.`);
      return;
    }
    setForm((prev) => ({
      ...prev,
      buildings: prev.buildings.map((b, i) =>
        i === activeBuildingIdx
          ? {
              ...b,
              floors: b.floors.map((f, j) =>
                j === activeFloorIdx ? { ...f, rooms: [...f.rooms, trimmed] } : f
              ),
            }
          : b
      ),
    }));
    setRoomInput("");
  };

  const handleRemoveRoom = (roomIdx: number) => {
    if (!activeBuilding || !activeFloor) return;
    setForm((prev) => ({
      ...prev,
      buildings: prev.buildings.map((b, i) =>
        i === activeBuildingIdx
          ? {
              ...b,
              floors: b.floors.map((f, j) =>
                j === activeFloorIdx
                  ? { ...f, rooms: f.rooms.filter((_, k) => k !== roomIdx) }
                  : f
              ),
            }
          : b
      ),
    }));
  };

  const handleSave = async () => {
    for (const s of [1, 2, 4] as WizardStep[]) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        toast.error(err);
        return;
      }
    }

    const sanitizedBuildings: LocationBuilding[] = form.buildings.map((b) => ({
      name: b.name.trim(),
      floors: b.floors.map((f) => ({
        name: f.name.trim(),
        rooms: f.rooms.map((r) => r.trim()).filter(Boolean),
      })),
    }));

    setSaving(true);
    try {
      if (editing) {
        await locationApi.update(editing.id, {
          name: form.name.trim(),
          code: form.code.trim(),
          address: form.address.trim() ? form.address.trim() : null,
          isActive: form.isActive,
          buildings: sanitizedBuildings,
          contactName: form.contactName.trim()
            ? form.contactName.trim()
            : null,
          contactPhone: form.contactPhone.trim()
            ? form.contactPhone.trim()
            : null,
          contactEmail: form.contactEmail.trim()
            ? form.contactEmail.trim()
            : null,
        });
        toast.success("Location updated successfully");
      } else {
        await locationApi.create({
          name: form.name.trim(),
          code: form.code.trim(),
          ...(form.address.trim() ? { address: form.address.trim() } : {}),
          isActive: form.isActive,
          buildings: sanitizedBuildings,
          ...(form.contactName.trim()
            ? { contactName: form.contactName.trim() }
            : {}),
          ...(form.contactPhone.trim()
            ? { contactPhone: form.contactPhone.trim() }
            : {}),
          ...(form.contactEmail.trim()
            ? { contactEmail: form.contactEmail.trim() }
            : {}),
        });
        toast.success("Location created successfully");
      }
      setIsFormOpen(false);
      fetchLocations(editing ? pagination.page : 1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (loc: LocationItem) => {
    setTogglingId(loc.id);
    try {
      const next = !loc.isActive;
      await locationApi.toggleStatus(loc.id, next);
      toast.success(`Location marked as ${next ? "Active" : "Inactive"}`);
      setItems((prev) =>
        prev.map((item) =>
          item.id === loc.id ? { ...item, isActive: next } : item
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
      const res = await locationApi.getById(id);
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
      await locationApi.remove(deleteTarget.id);
      toast.success("Location deleted successfully");
      setDeleteTarget(null);
      fetchLocations(pagination.page);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to delete location"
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
              placeholder="Search by name, code, or supervisor..."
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
          Add Location
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <CardGridSkeleton count={6} columns={3} />
      ) : items.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800">
          <TableEmptyState
            message="No locations found"
            description="Add your first campus or area with buildings, floors, and rooms."
            action={
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 text-white text-sm font-bold hover:bg-primary-700 cursor-pointer"
              >
                <Plus size={15} /> Add Location
              </button>
            }
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {items.map((loc) => (
              <div
                key={loc.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 p-5 shadow-xs hover:shadow-md hover:border-primary-200 dark:hover:border-primary-800 transition-all flex flex-col gap-3.5"
              >
                {/* Card Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-[#212529] dark:text-slate-100 truncate">
                      {loc.name}
                    </h3>
                    <span className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-lg bg-primary-50 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300 text-xs font-semibold font-mono">
                      Code: {loc.code}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={cn(
                        "text-xs font-semibold hidden sm:inline",
                        loc.isActive
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-slate-400"
                      )}
                    >
                      {loc.isActive ? "Active" : "Inactive"}
                    </span>
                    <ToggleSwitch
                      checked={loc.isActive}
                      disabled={togglingId === loc.id}
                      onChange={() => handleToggleStatus(loc)}
                      label={`Toggle ${loc.name} status`}
                    />
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          className="p-1.5 rounded-lg text-[#6c757d] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          aria-label="More actions"
                        >
                          <MoreVertical size={17} />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuItem
                          onClick={() => handleViewDetail(loc.id)}
                          className="cursor-pointer gap-2"
                        >
                          <Eye size={15} /> View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => openEdit(loc)}
                          className="cursor-pointer gap-2"
                        >
                          <Pencil size={15} /> Edit Location
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setDeleteTarget(loc)}
                          className="cursor-pointer gap-2 text-rose-600 focus:text-rose-600"
                        >
                          <Trash2 size={15} /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                {/* Structure Summary Pill */}
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#f8f9fa] dark:bg-slate-950 border border-[#e9ecef] dark:border-slate-800 text-xs font-semibold text-[#343a40] dark:text-slate-300">
                  <Building2 size={15} className="text-primary-600 shrink-0" />
                  <span className="truncate">
                    {loc.counts?.buildings ?? 0} Buildings &bull;{" "}
                    {loc.counts?.floors ?? 0} Floors &bull;{" "}
                    {loc.counts?.rooms ?? 0} Rooms
                  </span>
                </div>

                {/* Address / Supervisor Preview */}
                {(loc.address || loc.contactName) && (
                  <div className="text-xs text-[#6c757d] dark:text-slate-400 space-y-1 pt-0.5">
                    {loc.address && (
                      <p className="flex items-center gap-1.5 truncate">
                        <MapPin size={13} className="shrink-0 text-[#adb5bd]" />
                        <span className="truncate">{loc.address}</span>
                      </p>
                    )}
                    {loc.contactName && (
                      <p className="flex items-center gap-1.5 truncate">
                        <UserRound
                          size={13}
                          className="shrink-0 text-[#adb5bd]"
                        />
                        <span className="truncate">
                          {loc.contactName}
                          {loc.contactPhone ? ` • ${loc.contactPhone}` : ""}
                        </span>
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3.5 bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 text-xs text-[#6c757d] dark:text-slate-400">
              <span>
                Page <strong>{pagination.page}</strong> of{" "}
                <strong>{pagination.totalPages}</strong> (
                {pagination.totalItems} locations)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => fetchLocations(pagination.page - 1)}
                  className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-800 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => fetchLocations(pagination.page + 1)}
                  className="p-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-800 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4-Step Wizard Modal (Add / Edit Location) */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/50 p-3 sm:p-4"
          onClick={() => !saving && setIsFormOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[92dvh] rounded-2xl bg-white dark:bg-slate-900 border border-[#e9ecef] dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Blue Gradient Header matching UI screenshots */}
            <div className="bg-gradient-to-r from-primary-700 to-primary-600 text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Network size={20} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold leading-tight truncate">
                    {editing ? "Edit Location" : "Add New Location"}
                  </h3>
                  <p className="text-xs text-white/80 truncate">
                    Setup Campus, Buildings, Floors &amp; Rooms
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setIsFormOpen(false)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body with Vertical Stepper */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              <div className="space-y-4">
                {STEPS.map((s, idx) => {
                  const isCurrent = step === s.step;
                  const isDone = step > s.step;
                  const isLast = idx === STEPS.length - 1;

                  return (
                    <div key={s.step} className="flex gap-3.5">
                      {/* Stepper Indicator Rail */}
                      <div className="flex flex-col items-center shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (editing || isDone) setStep(s.step);
                          }}
                          className={cn(
                            "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors",
                            isCurrent
                              ? "bg-primary-600 text-white shadow-sm"
                              : isDone
                              ? "bg-primary-600 text-white cursor-pointer"
                              : "bg-slate-200 dark:bg-slate-800 text-slate-500",
                            editing && !isCurrent && "cursor-pointer"
                          )}
                        >
                          {isDone ? <Check size={14} strokeWidth={3} /> : s.step}
                        </button>
                        {!isLast && (
                          <div
                            className={cn(
                              "w-[2px] flex-1 min-h-[20px] my-1",
                              isDone
                                ? "bg-primary-600"
                                : "bg-slate-200 dark:bg-slate-800"
                            )}
                          />
                        )}
                      </div>

                      {/* Step Header & Content */}
                      <div className={cn("flex-1 min-w-0", !isLast && "pb-2")}>
                        <button
                          type="button"
                          onClick={() => {
                            if (editing || isDone) setStep(s.step);
                          }}
                          className={cn(
                            "text-left",
                            (editing || isDone) && "cursor-pointer"
                          )}
                        >
                          <p
                            className={cn(
                              "text-sm font-bold leading-tight",
                              isCurrent || isDone
                                ? "text-[#212529] dark:text-slate-100"
                                : "text-slate-500 dark:text-slate-400"
                            )}
                          >
                            {s.title}
                          </p>
                          <p className="text-xs text-[#6c757d] dark:text-slate-400 mt-0.5">
                            {s.subtitle}
                          </p>
                        </button>

                        {/* STEP 1: Area / Campus */}
                        {isCurrent && s.step === 1 && (
                          <div className="mt-4 space-y-3.5">
                            <div>
                              <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                                Area / Campus Name *
                              </label>
                              <div className="relative">
                                <Building2
                                  size={16}
                                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600"
                                />
                                <input
                                  type="text"
                                  value={form.name}
                                  onChange={(e) =>
                                    setForm({ ...form, name: e.target.value })
                                  }
                                  placeholder="e.g. Main Campus"
                                  className={inputWithIconCls}
                                />
                              </div>
                            </div>

                            <div>
                              <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                                Location Code *
                              </label>
                              <div className="relative">
                                <QrCode
                                  size={16}
                                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600"
                                />
                                <input
                                  type="text"
                                  value={form.code}
                                  onChange={(e) =>
                                    setForm({ ...form, code: e.target.value })
                                  }
                                  placeholder="e.g. LOC001"
                                  className={cn(inputWithIconCls, "font-mono")}
                                />
                              </div>
                            </div>

                            <div>
                              <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                                Complete Address
                              </label>
                              <div className="relative">
                                <Home
                                  size={16}
                                  className="absolute left-3.5 top-3.5 text-primary-600"
                                />
                                <textarea
                                  rows={2}
                                  value={form.address}
                                  onChange={(e) =>
                                    setForm({
                                      ...form,
                                      address: e.target.value,
                                    })
                                  }
                                  placeholder="Enter complete street address..."
                                  className={inputWithIconCls}
                                />
                              </div>
                            </div>

                            <div className="flex items-center justify-between py-2 px-1">
                              <span className="text-sm font-semibold text-[#212529] dark:text-slate-200">
                                Status ({form.isActive ? "Active" : "Inactive"}):
                              </span>
                              <ToggleSwitch
                                checked={form.isActive}
                                onChange={(isActive) =>
                                  setForm({ ...form, isActive })
                                }
                              />
                            </div>

                            <div className="pt-1">
                              <button
                                type="button"
                                onClick={goNext}
                                className="w-full py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold transition-colors cursor-pointer"
                              >
                                Continue
                              </button>
                            </div>
                          </div>
                        )}

                        {/* STEP 2: Buildings & Floors */}
                        {isCurrent && s.step === 2 && (
                          <div className="mt-4 space-y-3.5">
                            {form.buildings.length === 0 ? (
                              <div className="py-6 text-center text-xs text-[#6c757d] border border-dashed border-[#d0d7de] dark:border-slate-700 rounded-xl">
                                No buildings added yet (optional). Add a
                                building to configure floors &amp; rooms.
                              </div>
                            ) : (
                              form.buildings.map((building, bIdx) => (
                                <div
                                  key={bIdx}
                                  className="p-4 rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-white dark:bg-slate-950/60 space-y-3"
                                >
                                  <div className="flex items-center gap-2">
                                    <div className="relative flex-1">
                                      <Building2
                                        size={16}
                                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600"
                                      />
                                      <input
                                        type="text"
                                        value={building.name}
                                        onChange={(e) =>
                                          updateBuildingName(
                                            bIdx,
                                            e.target.value
                                          )
                                        }
                                        placeholder="Building Name"
                                        className={inputWithIconCls}
                                      />
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => removeBuilding(bIdx)}
                                      className="p-2.5 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer shrink-0"
                                      title="Remove building"
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  </div>

                                  <div className="space-y-2 pl-1">
                                    <p className="text-xs font-bold text-[#495057] dark:text-slate-300">
                                      Floors:
                                    </p>
                                    {building.floors.map((floor, fIdx) => (
                                      <div
                                        key={fIdx}
                                        className="flex items-center gap-2"
                                      >
                                        <div className="relative flex-1">
                                          <Layers
                                            size={15}
                                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#adb5bd]"
                                          />
                                          <input
                                            type="text"
                                            value={floor.name}
                                            onChange={(e) =>
                                              updateFloorName(
                                                bIdx,
                                                fIdx,
                                                e.target.value
                                              )
                                            }
                                            placeholder="e.g., Ground Floor"
                                            className={inputWithIconCls}
                                          />
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            removeFloor(bIdx, fIdx)
                                          }
                                          className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer shrink-0"
                                          title="Remove floor"
                                        >
                                          <X size={16} />
                                        </button>
                                      </div>
                                    ))}
                                    <button
                                      type="button"
                                      onClick={() => addFloor(bIdx)}
                                      className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-600 dark:text-primary-400 hover:underline pt-1 cursor-pointer"
                                    >
                                      <Plus size={14} /> Add Floor
                                    </button>
                                  </div>
                                </div>
                              ))
                            )}

                            <button
                              type="button"
                              onClick={addBuilding}
                              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-400 text-xs font-bold hover:bg-primary-50 dark:hover:bg-primary-500/10 transition-colors cursor-pointer"
                            >
                              <Plus size={15} /> Add Another Building
                            </button>

                            <div className="flex gap-2.5 pt-2">
                              <button
                                type="button"
                                onClick={goNext}
                                className="flex-1 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold cursor-pointer"
                              >
                                Continue
                              </button>
                              <button
                                type="button"
                                onClick={goBack}
                                className="flex-1 py-2.5 rounded-xl border border-[#e9ecef] dark:border-slate-700 text-sm font-semibold text-[#495057] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                Back
                              </button>
                            </div>
                          </div>
                        )}

                        {/* STEP 3: Sections / Rooms */}
                        {isCurrent && s.step === 3 && (
                          <div className="mt-4 space-y-3.5">
                            {form.buildings.length === 0 ? (
                              <div className="py-8 text-center text-xs text-[#6c757d] border border-dashed border-[#d0d7de] dark:border-slate-700 rounded-xl space-y-1">
                                <DoorOpen
                                  size={26}
                                  className="mx-auto text-[#adb5bd]"
                                />
                                <p>
                                  No buildings configured. Go back to Step 2 to
                                  add buildings and floors, or continue to
                                  Contact Details.
                                </p>
                              </div>
                            ) : (
                              <>
                                <p className="text-xs text-[#6c757d] dark:text-slate-400">
                                  Select a Building and Floor to manage its
                                  Sections or Rooms.
                                </p>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <div>
                                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                                      Select Building
                                    </label>
                                    <SearchableDropdown
                                      value={selectedBuildingIdx}
                                      onValueChange={(val) => {
                                        const nextB = val || "";
                                        setSelectedBuildingIdx(nextB);
                                        const bObj =
                                          nextB !== ""
                                            ? form.buildings[Number(nextB)]
                                            : null;
                                        setSelectedFloorIdx(
                                          bObj && bObj.floors.length > 0
                                            ? "0"
                                            : ""
                                        );
                                      }}
                                      placeholder="Select Building"
                                      searchable={false}
                                      isClearable={false}
                                      reorderSelected={false}
                                      options={form.buildings.map((b, i) => ({
                                        value: String(i),
                                        label: b.name || `Building #${i + 1}`,
                                      }))}
                                    />
                                  </div>

                                  <div>
                                    <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                                      Select Floor
                                    </label>
                                    <SearchableDropdown
                                      value={selectedFloorIdx}
                                      onValueChange={(val) =>
                                        setSelectedFloorIdx(val || "")
                                      }
                                      placeholder="Select Floor"
                                      searchable={false}
                                      isClearable={false}
                                      reorderSelected={false}
                                      options={
                                        activeBuilding
                                          ? activeBuilding.floors.map(
                                              (f, j) => ({
                                                value: String(j),
                                                label:
                                                  f.name || `Floor #${j + 1}`,
                                              })
                                            )
                                          : []
                                      }
                                    />
                                  </div>
                                </div>

                                {activeBuilding && activeFloor ? (
                                  <div className="p-4 rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950/60 space-y-3">
                                    <div className="flex items-center gap-2 text-xs font-bold text-primary-600 dark:text-primary-400">
                                      <Network size={14} />
                                      <span>
                                        {activeBuilding.name} &gt;{" "}
                                        {activeFloor.name}
                                      </span>
                                    </div>

                                    {activeFloor.rooms.length === 0 ? (
                                      <p className="text-xs text-[#6c757d]">
                                        No rooms/sections added yet.
                                      </p>
                                    ) : (
                                      <div className="flex flex-wrap gap-2">
                                        {activeFloor.rooms.map((room, rIdx) => (
                                          <span
                                            key={rIdx}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-[#e9ecef] dark:border-slate-700 text-xs font-semibold text-[#212529] dark:text-slate-200"
                                          >
                                            <DoorOpen
                                              size={13}
                                              className="text-primary-600"
                                            />
                                            {room}
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleRemoveRoom(rIdx)
                                              }
                                              className="text-rose-500 hover:text-rose-700 cursor-pointer ml-0.5"
                                              title="Remove room"
                                            >
                                              <X size={13} />
                                            </button>
                                          </span>
                                        ))}
                                      </div>
                                    )}

                                    <div className="flex gap-2">
                                      <input
                                        type="text"
                                        value={roomInput}
                                        onChange={(e) =>
                                          setRoomInput(e.target.value)
                                        }
                                        onKeyDown={(e) => {
                                          if (e.key === "Enter") {
                                            e.preventDefault();
                                            handleAddRoom();
                                          }
                                        }}
                                        placeholder="Enter Room / Section"
                                        className={cn(
                                          inputCls,
                                          "bg-white dark:bg-slate-900 flex-1"
                                        )}
                                      />
                                      <button
                                        type="button"
                                        onClick={handleAddRoom}
                                        className="px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold cursor-pointer shrink-0"
                                      >
                                        Add
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="py-6 text-center text-xs text-[#6c757d] border border-dashed border-[#e9ecef] dark:border-slate-800 rounded-xl">
                                    <DoorOpen
                                      size={24}
                                      className="mx-auto mb-1 text-[#adb5bd]"
                                    />
                                    Select Building and Floor above to add
                                    rooms.
                                  </div>
                                )}
                              </>
                            )}

                            <div className="flex gap-2.5 pt-2">
                              <button
                                type="button"
                                onClick={goNext}
                                className="flex-1 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold cursor-pointer"
                              >
                                Continue
                              </button>
                              <button
                                type="button"
                                onClick={goBack}
                                className="flex-1 py-2.5 rounded-xl border border-[#e9ecef] dark:border-slate-700 text-sm font-semibold text-[#495057] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                Back
                              </button>
                            </div>
                          </div>
                        )}

                        {/* STEP 4: Contact Details */}
                        {isCurrent && s.step === 4 && (
                          <div className="mt-4 space-y-3.5">
                            <div>
                              <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                                Contact Person Name
                              </label>
                              <div className="relative">
                                <UserRound
                                  size={16}
                                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600"
                                />
                                <input
                                  type="text"
                                  value={form.contactName}
                                  onChange={(e) =>
                                    setForm({
                                      ...form,
                                      contactName: e.target.value,
                                    })
                                  }
                                  placeholder="Supervisor name"
                                  className={inputWithIconCls}
                                />
                              </div>
                            </div>

                            <div>
                              <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                                Phone Number
                              </label>
                              <div className="relative">
                                <Phone
                                  size={16}
                                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600"
                                />
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={10}
                                  value={form.contactPhone}
                                  onChange={(e) =>
                                    setForm({
                                      ...form,
                                      contactPhone: e.target.value.replace(
                                        /\D/g,
                                        ""
                                      ),
                                    })
                                  }
                                  placeholder="10-digit phone number"
                                  className={inputWithIconCls}
                                />
                              </div>
                              <p className="text-[11px] text-[#6c757d] text-right mt-1 font-mono">
                                {form.contactPhone.length}/10
                              </p>
                            </div>

                            <div>
                              <label className="text-xs font-semibold text-[#495057] dark:text-slate-300 mb-1 block">
                                Email Address
                              </label>
                              <div className="relative">
                                <Mail
                                  size={16}
                                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600"
                                />
                                <input
                                  type="email"
                                  value={form.contactEmail}
                                  onChange={(e) =>
                                    setForm({
                                      ...form,
                                      contactEmail: e.target.value,
                                    })
                                  }
                                  placeholder="supervisor@company.com"
                                  className={inputWithIconCls}
                                />
                              </div>
                            </div>

                            <div className="flex gap-2.5 pt-2">
                              <button
                                type="button"
                                disabled={saving}
                                onClick={handleSave}
                                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
                              >
                                {saving && (
                                  <Loader2 size={15} className="animate-spin" />
                                )}
                                Save
                              </button>
                              <button
                                type="button"
                                disabled={saving}
                                onClick={goBack}
                                className="flex-1 py-2.5 rounded-xl border border-[#e9ecef] dark:border-slate-700 text-sm font-semibold text-[#495057] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                Back
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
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
            className="w-full max-w-xl max-h-[85dvh] rounded-2xl bg-white dark:bg-slate-900 border border-[#e9ecef] dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e9ecef] dark:border-slate-800 shrink-0">
              <h3 className="text-base font-bold">Location Details</h3>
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
              <div className="p-6 space-y-5 overflow-y-auto">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-lg font-bold">{detail.name}</h4>
                    <p className="text-xs font-mono text-[#6c757d] mt-0.5">
                      Code: {detail.code} &bull; {detail.counts.buildings}{" "}
                      Buildings &bull; {detail.counts.floors} Floors &bull;{" "}
                      {detail.counts.rooms} Rooms
                    </p>
                  </div>
                  <span
                    className={cn(
                      "px-2.5 py-1 rounded-full text-xs font-bold",
                      detail.isActive
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                        : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                    )}
                  >
                    {detail.isActive ? "Active" : "Inactive"}
                  </span>
                </div>

                {detail.address && (
                  <p className="text-sm text-[#495057] dark:text-slate-300 bg-[#f8f9fa] dark:bg-slate-950 p-3 rounded-xl flex items-start gap-2">
                    <MapPin size={16} className="text-primary-600 shrink-0 mt-0.5" />
                    <span>{detail.address}</span>
                  </p>
                )}

                {/* Buildings -> Floors -> Rooms tree */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#6c757d] dark:text-slate-400 mb-2">
                    Structure Hierarchy
                  </p>
                  {detail.buildings.length === 0 ? (
                    <p className="text-xs text-[#6c757d] py-5 text-center border border-dashed border-[#e9ecef] dark:border-slate-800 rounded-xl">
                      No buildings added yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {detail.buildings.map((b, i) => (
                        <div
                          key={i}
                          className="rounded-xl border border-[#e9ecef] dark:border-slate-800 p-3.5 space-y-2.5"
                        >
                          <div className="flex items-center gap-2 font-bold text-sm">
                            <Building2 size={15} className="text-primary-600" />
                            <span>{b.name}</span>
                          </div>
                          {b.floors.length === 0 ? (
                            <p className="text-xs text-[#6c757d] pl-6">
                              No floors added.
                            </p>
                          ) : (
                            <div className="pl-5 space-y-2 border-l-2 border-primary-100 dark:border-primary-900 ml-1.5">
                              {b.floors.map((f, j) => (
                                <div key={j} className="space-y-1">
                                  <p className="text-xs font-semibold text-[#343a40] dark:text-slate-200 flex items-center gap-1.5">
                                    <Layers
                                      size={13}
                                      className="text-slate-400"
                                    />
                                    {f.name}
                                  </p>
                                  {f.rooms.length > 0 ? (
                                    <div className="flex flex-wrap gap-1.5 pl-4">
                                      {f.rooms.map((r, k) => (
                                        <span
                                          key={k}
                                          className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-[#495057] dark:text-slate-300"
                                        >
                                          {r}
                                        </span>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="text-[11px] text-[#adb5bd] pl-4">
                                      No rooms
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Contact Info */}
                {(detail.contactName ||
                  detail.contactPhone ||
                  detail.contactEmail) && (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#6c757d] dark:text-slate-400 mb-2">
                      Supervisor Contact
                    </p>
                    <div className="rounded-xl bg-[#f8f9fa] dark:bg-slate-950 border border-[#e9ecef] dark:border-slate-800 p-3.5 text-sm space-y-1.5">
                      {detail.contactName && (
                        <p className="flex items-center gap-2">
                          <UserRound size={14} className="text-primary-600" />
                          <span className="font-semibold">
                            {detail.contactName}
                          </span>
                        </p>
                      )}
                      {detail.contactPhone && (
                        <p className="flex items-center gap-2 font-mono text-xs">
                          <Phone size={14} className="text-primary-600" />
                          <span>{detail.contactPhone}</span>
                        </p>
                      )}
                      {detail.contactEmail && (
                        <p className="flex items-center gap-2 text-xs">
                          <Mail size={14} className="text-primary-600" />
                          <span>{detail.contactEmail}</span>
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        toggle={() => setDeleteTarget(null)}
        title="Delete Location?"
        message={
          <>
            Are you sure you want to delete{" "}
            <strong>{deleteTarget?.name}</strong> (Code:{" "}
            <span className="font-mono">{deleteTarget?.code}</span>)? This
            action cannot be undone.
          </>
        }
        isLoading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
