import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Shapes,
  ListTree,
  MonitorSmartphone,
  ClipboardPlus,
  Building2,
  Users,
  MapPin,
  Store,
  Shield,
  Wrench,
  Handshake,
  CalendarCheck2,
  ClipboardCheck,
  BarChart3,
  FileCheck2,
  User,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Box,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  isMobile?: boolean;
  onLogout: () => void;
}

interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  iconColor: string;
}

interface NavGroup {
  label?: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    items: [
      {
        id: "dashboard",
        label: "Dashboard",
        path: "/",
        icon: LayoutDashboard,
        iconColor: "text-primary-600",
      },
    ],
  },
  {
    label: "ASSET MANAGEMENT",
    items: [
      {
        id: "categories",
        label: "Category Master",
        path: "/categories",
        icon: Shapes,
        iconColor: "text-teal-600",
      },
      {
        id: "subcategories",
        label: "Subcategory Master",
        path: "/subcategories",
        icon: ListTree,
        iconColor: "text-sky-600",
      },
      {
        id: "assets",
        label: "Asset Master",
        path: "/assets",
        icon: MonitorSmartphone,
        iconColor: "text-indigo-600",
      },
      {
        id: "assign-asset",
        label: "Assign Asset",
        path: "/assign-asset",
        icon: ClipboardPlus,
        iconColor: "text-blue-700",
      },
    ],
  },
  {
    label: "EMPLOYEE MANAGEMENT",
    items: [
      {
        id: "departments",
        label: "Department Master",
        path: "/departments",
        icon: Building2,
        iconColor: "text-amber-500",
      },
      {
        id: "employees",
        label: "Employee Master",
        path: "/employees",
        icon: Users,
        iconColor: "text-violet-600",
      },
    ],
  },
  {
    label: "LOCATION MANAGEMENT",
    items: [
      {
        id: "locations",
        label: "Location Master",
        path: "/locations",
        icon: MapPin,
        iconColor: "text-rose-500",
      },
    ],
  },
  {
    label: "VENDOR MANAGEMENT",
    items: [
      {
        id: "vendors",
        label: "Vendor Master",
        path: "/vendors",
        icon: Store,
        iconColor: "text-purple-600",
      },
    ],
  },
  {
    label: "INSURANCE MANAGEMENT",
    items: [
      {
        id: "insurance-master",
        label: "Insurance Master",
        path: "/insurance-master",
        icon: Shield,
        iconColor: "text-emerald-600",
      },
    ],
  },
  {
    label: "MAINTENANCE MANAGEMENT",
    items: [
      {
        id: "maintenance",
        label: "Maintenance",
        path: "/maintenance",
        icon: Wrench,
        iconColor: "text-orange-500",
      },
      {
        id: "amc-contracts",
        label: "AMC / CAMC Contracts",
        path: "/amc-contracts",
        icon: Handshake,
        iconColor: "text-violet-600",
      },
    ],
  },
  {
    label: "ASSET REVIEW SCHEDULE",
    items: [
      {
        id: "review-schedule",
        label: "Review Schedule",
        path: "/review-schedule",
        icon: CalendarCheck2,
        iconColor: "text-slate-700",
      },
    ],
  },
  {
    label: "REPORTS",
    items: [
      {
        id: "asset-assigned-report",
        label: "Asset Assigned Report",
        path: "/reports/asset-assigned",
        icon: ClipboardCheck,
        iconColor: "text-indigo-700",
      },
      {
        id: "location-wise-report",
        label: "Location-wise Asset Report",
        path: "/reports/location-wise",
        icon: BarChart3,
        iconColor: "text-blue-700",
      },
      {
        id: "review-audit-report",
        label: "Review & Audit Report",
        path: "/reports/review-audit",
        icon: FileCheck2,
        iconColor: "text-indigo-600",
      },
    ],
  },
];

export function Sidebar({
  isOpen,
  setIsOpen,
  isMobile,
  onLogout,
}: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const activePath = location.pathname;

  const isPathActive = (path: string) => {
    if (path === "/") return activePath === "/";
    return activePath === path || activePath.startsWith(`${path}/`);
  };

  const handleNav = (path: string) => {
    navigate(path);
    const mainEl = document.getElementById("main-content-area");
    if (mainEl) mainEl.scrollTo({ top: 0, behavior: "auto" });
    if (isMobile) setIsOpen(false);
  };

  useEffect(() => {
    if (!isMobile) return;
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobile, isOpen]);

  const brand = (expanded: boolean) => (
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="w-9 h-9 rounded-xl bg-primary-600 text-white flex items-center justify-center shadow-sm shadow-primary-500/30 shrink-0">
        <Box size={19} strokeWidth={2.2} />
      </div>
      {expanded && (
        <div className="flex flex-col min-w-0 leading-tight">
          <span className="font-bold text-sm tracking-tight text-[#212529] truncate">
            AssetVault
          </span>
          <span className="text-[10px] font-medium text-[#6c757d] truncate">
            Asset Management
          </span>
        </div>
      )}
    </div>
  );

  const renderMenu = (expanded: boolean) => (
    <div className="divide-y divide-[#e9ecef]">
      {navGroups.map((group, groupIdx) => (
        <div
          key={group.label || `group-${groupIdx}`}
          className={cn(groupIdx === 0 ? "pb-3" : "py-3")}
        >
          {expanded && group.label && (
            <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
              {group.label}
            </p>
          )}
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const active = isPathActive(item.path);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.path)}
                  title={!expanded ? item.label : ""}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all group relative cursor-pointer border",
                    active
                      ? "bg-primary-50 text-primary-700 font-semibold border-primary-100"
                      : "border-transparent text-[#212529] font-medium hover:bg-slate-50",
                    !expanded && "justify-center"
                  )}
                >
                  <item.icon
                    size={19}
                    className={cn(
                      "shrink-0 transition-colors",
                      active ? "text-primary-600" : item.iconColor
                    )}
                  />
                  {expanded && (
                    <span className="text-[13.5px] flex-1 text-left leading-snug">
                      {item.label}
                    </span>
                  )}
                  {!expanded && active && (
                    <div className="absolute left-0 w-1 h-6 bg-primary-600 rounded-r-full" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  const renderFooter = (expanded: boolean, closeOnClick = false) => {
    const profileActive = isPathActive("/profile");
    return (
      <div className="px-3 py-3 border-t border-[#e9ecef] shrink-0">
        {expanded && (
          <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
            ACCOUNT
          </p>
        )}
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => handleNav("/profile")}
            title={!expanded ? "My Profile" : ""}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] transition-colors cursor-pointer border",
              profileActive
                ? "bg-primary-50 text-primary-700 font-semibold border-primary-100"
                : "border-transparent text-[#212529] font-medium hover:bg-slate-50",
              !expanded && "justify-center"
            )}
          >
            <User
              size={18}
              className={cn(
                "shrink-0",
                profileActive ? "text-primary-600" : "text-slate-600"
              )}
            />
            {expanded && <span>My Profile</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              if (closeOnClick) setIsOpen(false);
              onLogout();
            }}
            title={!expanded ? "Sign Out" : ""}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium text-rose-500 hover:bg-rose-50 transition-colors cursor-pointer",
              !expanded && "justify-center"
            )}
          >
            <LogOut size={18} className="shrink-0" />
            {expanded && <span>Sign Out</span>}
          </button>
        </div>
      </div>
    );
  };

  if (isMobile) {
    return (
      <>
        <div
          className={cn(
            "fixed inset-0 bg-black/50 z-[60] transition-opacity duration-300",
            isOpen
              ? "opacity-100 pointer-events-auto"
              : "opacity-0 pointer-events-none"
          )}
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
        <aside
          className={cn(
            "fixed top-0 left-0 bottom-0 w-[285px] max-w-[85vw] bg-white z-[65] flex flex-col shadow-2xl transition-transform duration-300 ease-in-out",
            isOpen ? "translate-x-0" : "-translate-x-full"
          )}
          aria-label="Navigation menu"
        >
          <div className="flex items-center justify-between h-16 px-4 border-b border-[#e9ecef] shrink-0">
            {brand(true)}
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-8 h-8 flex items-center justify-center text-[#6c757d] hover:text-[#212529] rounded-lg transition-colors"
              aria-label="Close navigation"
            >
              <X size={20} />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto py-3 px-3 overscroll-contain">
            {renderMenu(true)}
          </nav>
          {renderFooter(true, true)}
        </aside>
      </>
    );
  }

  return (
    <aside
      className={cn(
        "relative flex-col h-dvh bg-white border-r border-[#e9ecef] transition-all duration-300 ease-in-out z-30 hidden md:flex shrink-0",
        isOpen ? "w-64" : "w-20"
      )}
    >
      <div
        className={cn(
          "flex items-center h-16 border-b border-[#e9ecef] shrink-0",
          isOpen ? "px-5 justify-start" : "px-3 justify-center"
        )}
      >
        {brand(isOpen)}
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-3">
        {renderMenu(isOpen)}
      </nav>

      {renderFooter(isOpen, false)}

      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? "Collapse sidebar" : "Expand sidebar"}
        className="absolute -right-3 top-20 w-6 h-6 bg-white border border-[#e9ecef] rounded-full flex items-center justify-center shadow-sm text-[#6c757d] hover:text-primary-600 z-40 cursor-pointer"
      >
        {isOpen ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
      </button>
    </aside>
  );
}
