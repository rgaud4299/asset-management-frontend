import { useLocation, useNavigate } from "react-router";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  FolderKanban,
  Layers,
  Bell,
  UserCircle,
} from "lucide-react";

const tabs = [
  { label: "Home", path: "/", icon: LayoutDashboard },
  { label: "Categories", path: "/categories", icon: FolderKanban },
  { label: "Types", path: "/subcategories", icon: Layers },
  { label: "Alerts", path: "/notifications", icon: Bell },
  { label: "Profile", path: "/profile", icon: UserCircle },
];

export function MobileBottomNav({ unreadCount = 0 }: { unreadCount?: number }) {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-slate-900 border-t border-[#e9ecef] dark:border-slate-800 md:hidden"
      style={{ paddingBottom: "var(--sab, 0px)" }}
      aria-label="Mobile navigation"
    >
      <div className="flex items-center justify-around h-16 px-1">
        {tabs.map((tab) => {
          const active =
            tab.path === "/"
              ? location.pathname === "/"
              : location.pathname.startsWith(tab.path);
          return (
            <button
              key={tab.path}
              type="button"
              onClick={() => {
                if (tab.path === "/notifications") return;
                navigate(tab.path);
              }}
              className={cn(
                "flex flex-col items-center justify-center gap-1 flex-1 py-1.5 rounded-lg transition-colors relative",
                active
                  ? "text-primary-600 dark:text-primary-400"
                  : "text-[#adb5bd] dark:text-slate-500"
              )}
            >
              {active && (
                <span className="absolute -top-px left-1/2 -translate-x-1/2 w-8 h-0.5 bg-primary-600 rounded-full" />
              )}
              <div className="relative">
                <tab.icon size={19} />
                {tab.path === "/notifications" && unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1.5 min-w-[14px] h-3.5 px-0.5 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-semibold leading-none">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
