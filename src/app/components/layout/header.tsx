import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { Bell, Menu, Settings, Box } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { getAssetUrl } from "@/lib/api-client";

interface HeaderProps {
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean) => void;
}

const routeTitles: Record<string, { title: string; subtitle: string }> = {
  "/": {
    title: "Dashboard",
    subtitle: "Asset registry overview and system health",
  },
  "/categories": {
    title: "Asset Categories",
    subtitle: "Organize top-level asset classifications",
  },
  "/subcategories": {
    title: "Asset Subcategories",
    subtitle: "Manage detailed asset types and codes",
  },
  "/assets": {
    title: "Asset Master",
    subtitle: "Manage assets, valuation, warranty, and locations",
  },
  "/assign-asset": {
    title: "Assign Asset",
    subtitle: "Issue assets to employees and track return history",
  },
  "/locations": {
    title: "Location Master",
    subtitle: "Setup campuses, buildings, floors, and rooms",
  },
  "/departments": {
    title: "Department Master",
    subtitle: "Manage departments, heads, locations, and contacts",
  },
  "/employees": {
    title: "Employee Master",
    subtitle: "Manage employee profiles, departments, and locations",
  },
  "/vendors": {
    title: "Vendor Master",
    subtitle: "Manage suppliers, tax/legal details, and bank info",
  },
  "/notifications": {
    title: "Notifications",
    subtitle: "Alerts, maintenance updates, and device tokens",
  },
  "/profile": {
    title: "My Profile",
    subtitle: "Manage account information and security",
  },
  "/settings": {
    title: "Settings",
    subtitle: "Appearance, backend connection, and API docs",
  },
  "/insurance-master": {
    title: "Insurance Master",
    subtitle: "Asset insurance policies and coverage tracking",
  },
  "/maintenance": {
    title: "Maintenance & Servicing",
    subtitle: "Scheduled servicing, active work logs, and history",
  },
  "/amc-contracts": {
    title: "AMC / CAMC Contracts",
    subtitle: "Annual and comprehensive maintenance agreements",
  },
  "/review-schedule": {
    title: "Review Schedule",
    subtitle: "Asset verification and review cycles",
  },
  "/reports/asset-assigned": {
    title: "Asset Assigned Report",
    subtitle: "Reports of assigned assets by user and department",
  },
  "/reports/location-wise": {
    title: "Location-wise Asset Report",
    subtitle: "Asset distribution across locations",
  },
  "/reports/review-audit": {
    title: "Review & Audit Report",
    subtitle: "Audit history and verification reports",
  },
};

export function Header({ isSidebarOpen, setIsSidebarOpen }: HeaderProps) {
  const { user, unreadCount } = useAuth();
  const location = useLocation();
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [user?.profilePhoto]);

  const meta = routeTitles[location.pathname] || {
    title: "AssetVault",
    subtitle: "Asset Management System",
  };

  const displayName = user?.fullName || "Admin User";
  const initials =
    displayName
      .split(" ")
      .map((p) => p[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "A";
  const avatarUrl = !imgFailed ? getAssetUrl(user?.profilePhoto) : "";

  return (
    <header className="h-16 bg-white dark:bg-slate-900 border-b border-[#e9ecef] dark:border-slate-800 flex items-center justify-between px-4 md:px-6 sticky top-0 z-20 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="p-2 text-[#6c757d] dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg md:hidden shrink-0 inline-icon-btn"
          aria-label="Toggle navigation menu"
        >
          <Menu size={20} />
        </button>

        <div className="flex items-center gap-2 md:hidden shrink-0">
          <div className="w-8 h-8 rounded-lg bg-primary-600 text-white flex items-center justify-center">
            <Box size={16} />
          </div>
        </div>

        <div className="min-w-0">
          <h1 className="text-base md:text-lg font-bold text-[#212529] dark:text-slate-100 truncate leading-tight">
            {meta.title}
          </h1>
          <p className="hidden sm:block text-xs text-[#6c757d] dark:text-slate-400 truncate">
            {meta.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          className="relative w-9 h-9 rounded-full border border-[#e9ecef] bg-white text-[#6c757d] shadow-xs flex items-center justify-center cursor-default"
          title="Notifications"
          aria-label="Notifications"
        >
          <Bell size={17} />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-slate-900">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() =>
            window.dispatchEvent(new Event("open-settings-customizer"))
          }
          className="w-9 h-9 rounded-full border border-[#e9ecef] bg-white text-[#6c757d] shadow-xs transition-all hover:border-primary-200 hover:bg-primary-50 hover:text-primary-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-primary-800 dark:hover:bg-slate-800/70 dark:hover:text-primary-400 flex items-center justify-center cursor-pointer"
          title="Theme Settings"
          aria-label="Open theme settings"
        >
          <Settings size={17} />
        </button>

        <div className="h-5 w-px bg-[#e9ecef] dark:bg-slate-800 mx-0.5" />

        <button
          type="button"
          onClick={() =>
            window.dispatchEvent(new Event("open-theme-customizer"))
          }
          className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
          title="Account"
          aria-label="Open account drawer"
        >
          <div className="w-8 h-8 rounded-full bg-primary-600 text-white flex items-center justify-center font-bold text-xs shadow-xs overflow-hidden shrink-0">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="w-full h-full object-cover"
                onError={() => setImgFailed(true)}
              />
            ) : (
              initials
            )}
          </div>
          <span className="hidden lg:block text-xs font-semibold text-[#212529] dark:text-slate-200 max-w-[130px] truncate">
            {displayName}
          </span>
        </button>
      </div>
    </header>
  );
}
