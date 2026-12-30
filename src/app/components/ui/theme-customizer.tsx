import { useEffect, useState } from "react";
import {
  X,
  Check,
  User,
  LogOut,
  Copy,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { useAuth } from "@/lib/auth-context";
import { getAssetUrl } from "@/lib/api-client";
import {
  COLOR_THEMES,
  applyColorThemeGlobal,
  getSavedColorTheme,
} from "@/lib/theme";

export function ThemeCustomizer({ onLogout }: { onLogout?: () => void }) {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [activeColorTheme, setActiveColorTheme] = useState(() =>
    getSavedColorTheme()
  );
  const navigate = useNavigate();
  const [copiedUserId, setCopiedUserId] = useState(false);
  const [profileImageFailed, setProfileImageFailed] = useState(false);

  const profileImage = !profileImageFailed
    ? getAssetUrl(user?.profilePhoto)
    : "";
  const displayName = user?.fullName || "Admin User";
  const roleLabel = user?.role || "ADMIN";
  const orgLabel = user?.organization?.trim() || user?.designation?.trim() || "";
  const userId = user?.id || "";

  useEffect(() => {
    setProfileImageFailed(false);
  }, [user?.profilePhoto]);

  useEffect(() => {
    setMounted(true);
    const saved = getSavedColorTheme();
    setActiveColorTheme(saved);
    applyColorThemeGlobal(saved);

    const handleThemeChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ themeId: string }>;
      if (customEvent.detail?.themeId) {
        setActiveColorTheme(customEvent.detail.themeId);
      }
    };

    window.addEventListener("color-theme-changed", handleThemeChange);
    return () => {
      window.removeEventListener("color-theme-changed", handleThemeChange);
    };
  }, []);

  useEffect(() => {
    const handleOpen = () => {
      setIsSettingsOpen(false);
      setIsOpen(true);
    };
    const handleSettingsOpen = () => {
      setIsOpen(false);
      setIsSettingsOpen(true);
    };
    window.addEventListener("open-theme-customizer", handleOpen);
    window.addEventListener("open-settings-customizer", handleSettingsOpen);
    return () => {
      window.removeEventListener("open-theme-customizer", handleOpen);
      window.removeEventListener("open-settings-customizer", handleSettingsOpen);
    };
  }, []);

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "A";

  const copyUserId = async () => {
    if (!userId) return;
    try {
      await navigator.clipboard.writeText(userId);
      setCopiedUserId(true);
      window.setTimeout(() => setCopiedUserId(false), 1200);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSelectColorTheme = (themeId: string) => {
    setActiveColorTheme(themeId);
    applyColorThemeGlobal(themeId);
  };

  if (!mounted || typeof document === "undefined") return null;

  const appearanceControls = (
    <div className="space-y-8">
      <div>
        <h4 className="text-sm font-bold text-[#212529] mb-3">
          Primary Color
        </h4>
        <div className="grid grid-cols-3 gap-2.5">
          {COLOR_THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleSelectColorTheme(t.id)}
              className={cn(
                "flex flex-col items-center justify-center gap-2 p-2.5 rounded-xl transition-all cursor-pointer border",
                activeColorTheme === t.id
                  ? "bg-primary-50/50 dark:bg-primary-500/15 border-primary-500/40 shadow-xs"
                  : "border-transparent bg-slate-50/60 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-800/60"
              )}
            >
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center shadow-xs"
                style={{ backgroundColor: t.colors[500] }}
              >
                {activeColorTheme === t.id && (
                  <Check size={14} className="text-white" />
                )}
              </div>
              <span
                className={cn(
                  "text-[11px] font-semibold",
                  activeColorTheme === t.id
                    ? "text-primary-700 dark:text-primary-300 font-bold"
                    : "text-[#6c757d] dark:text-slate-400"
                )}
              >
                {t.name}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return createPortal(
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-[10000] flex justify-end bg-slate-950/50 backdrop-blur-[1px]"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="w-full max-w-sm h-full bg-white dark:bg-slate-950 border-l border-[#e9ecef] dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-[#e9ecef] dark:border-slate-800">
              <h3 className="text-xs font-bold text-[#adb5bd] dark:text-slate-500 uppercase tracking-widest">
                Account
              </h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-[#adb5bd] dark:text-slate-500 cursor-pointer"
                aria-label="Close account drawer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6">
              <div className="flex flex-col items-center text-center mt-2 mb-6">
                <div className="mb-3 flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-primary-600 text-xl font-bold text-white shadow-lg shadow-primary-500/20 dark:border-slate-900">
                  {profileImage ? (
                    <img
                      src={profileImage}
                      alt={displayName}
                      className="block h-full w-full rounded-full object-cover"
                      onError={() => setProfileImageFailed(true)}
                    />
                  ) : (
                    getInitials(displayName)
                  )}
                </div>
                <h4 className="max-w-full truncate text-base font-bold text-[#212529] dark:text-slate-100">
                  {displayName}
                </h4>
                {user?.email && (
                  <p className="mt-0.5 max-w-full truncate text-xs text-[#6c757d] dark:text-slate-400">
                    {user.email}
                  </p>
                )}
                {orgLabel && (
                  <p className="mt-1 max-w-full truncate text-xs font-medium text-[#6c757d] dark:text-slate-400">
                    {orgLabel}
                  </p>
                )}
                {userId && (
                  <button
                    type="button"
                    onClick={copyUserId}
                    className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-[#6c757d] transition-colors hover:bg-slate-200 hover:text-[#212529] dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 cursor-pointer"
                    title="Copy user ID"
                  >
                    <span className="truncate max-w-[190px]">
                      ID: {userId.slice(0, 8)}...{userId.slice(-4)}
                    </span>
                    {copiedUserId ? (
                      <Check size={12} className="text-emerald-600" />
                    ) : (
                      <Copy size={12} />
                    )}
                  </button>
                )}
                <span className="mt-2.5 inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/25">
                  {roleLabel}
                </span>
              </div>

              <div className="-mx-6 border-t border-[#e9ecef] dark:border-slate-800 my-4" />

              <div className="space-y-1 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    navigate("/profile");
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800/50 text-[#495057] dark:text-slate-300 transition-colors text-left cursor-pointer"
                >
                  <User size={18} className="text-[#adb5bd] dark:text-slate-500" />
                  <span>My Profile</span>
                </button>
              </div>
            </div>

            <div className="shrink-0 border-t border-[#e9ecef] bg-white dark:border-slate-800 dark:bg-slate-950">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onLogout?.();
                }}
                className="flex h-12 w-full items-center justify-center gap-2 bg-rose-50/80 px-3 text-sm font-bold text-rose-600 transition-colors hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-400 dark:hover:bg-rose-500/25 cursor-pointer"
              >
                <LogOut size={16} />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {isSettingsOpen && (
        <div
          className="fixed inset-0 z-[10000] flex justify-end bg-slate-950/50 backdrop-blur-[1px]"
          onClick={() => setIsSettingsOpen(false)}
        >
          <div
            className="w-full max-w-sm h-full bg-white dark:bg-slate-950 border-l border-[#e9ecef] dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-[#e9ecef] dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Settings size={16} className="text-primary-600" />
                <h3 className="text-xs font-bold text-[#adb5bd] dark:text-slate-500 uppercase tracking-widest">
                  Theme Settings
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-[#adb5bd] dark:text-slate-500 cursor-pointer"
                aria-label="Close theme settings"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
              {appearanceControls}
            </div>
          </div>
        </div>
      )}
    </>,
    document.body
  );
}
