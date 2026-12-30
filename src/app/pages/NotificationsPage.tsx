import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Bell,
  CheckCheck,
  Loader2,
  RefreshCw,
  Send,
  Smartphone,
  Trash2,
} from "lucide-react";
import { notificationApi } from "@/lib/api-services";
import { ApiError, STORAGE_KEYS } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import type { DevicePlatform, NotificationType } from "@/lib/types";
import { SearchableDropdown } from "@/app/components/ui/searchable-dropdown";
import { NotificationListSkeleton } from "@/app/components/ui/shimmer";
import { cn } from "@/lib/utils";

const TYPE_STYLES: Record<NotificationType, string> = {
  INFO: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/25",
  WARNING:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/25",
  ALERT:
    "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/25",
  MAINTENANCE:
    "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-400 dark:border-violet-500/25",
  ASSIGNMENT:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/25",
};

interface SavedToken {
  token: string;
  platform: DevicePlatform;
}

function loadSavedTokens(): SavedToken[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DEVICE_TOKENS);
    return raw ? (JSON.parse(raw) as SavedToken[]) : [];
  } catch {
    return [];
  }
}

export default function NotificationsPage() {
  const { user, notifications, unreadCount, refreshNotifications } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<"ALL" | "UNREAD" | NotificationType>(
    "ALL"
  );
  const [markingId, setMarkingId] = useState<string | null>(null);

  // Send notification form
  const [targetUserId, setTargetUserId] = useState(user?.id || "");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [type, setType] = useState<NotificationType>("INFO");
  const [sending, setSending] = useState(false);

  // Device token registration
  const [deviceToken, setDeviceToken] = useState("");
  const [platform, setPlatform] = useState<DevicePlatform>("WEB");
  const [registering, setRegistering] = useState(false);
  const [savedTokens, setSavedTokens] = useState<SavedToken[]>(loadSavedTokens);
  const [removingToken, setRemovingToken] = useState<string | null>(null);

  useEffect(() => {
    if (user?.id && !targetUserId) setTargetUserId(user.id);
  }, [user?.id, targetUserId]);

  useEffect(() => {
    handleRefresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshNotifications();
    } finally {
      setRefreshing(false);
    }
  };

  const handleMarkRead = async (id: string) => {
    setMarkingId(id);
    try {
      await notificationApi.markAsRead(id);
      await refreshNotifications();
      toast.success("Marked as read");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to mark as read"
      );
    } finally {
      setMarkingId(null);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUserId.trim() || !title.trim() || !body.trim()) {
      toast.error("User ID, title, and message body are required.");
      return;
    }
    setSending(true);
    try {
      const res = await notificationApi.send({
        userId: targetUserId.trim(),
        title: title.trim(),
        body: body.trim(),
        type,
      });
      toast.success(`Notification queued (Job #${res.data.jobId})`);
      setTitle("");
      setBody("");
      setTimeout(() => refreshNotifications(), 1200);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to queue notification"
      );
    } finally {
      setSending(false);
    }
  };

  const handleRegisterToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deviceToken.trim().length < 10) {
      toast.error("Enter a valid FCM device token (min 10 characters).");
      return;
    }
    setRegistering(true);
    try {
      await notificationApi.registerDeviceToken(deviceToken.trim(), platform);
      const next = [
        { token: deviceToken.trim(), platform },
        ...savedTokens.filter((t) => t.token !== deviceToken.trim()),
      ];
      setSavedTokens(next);
      localStorage.setItem(STORAGE_KEYS.DEVICE_TOKENS, JSON.stringify(next));
      setDeviceToken("");
      toast.success("Device token registered");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to register token"
      );
    } finally {
      setRegistering(false);
    }
  };

  const handleRemoveToken = async (token: string) => {
    setRemovingToken(token);
    try {
      await notificationApi.unregisterDeviceToken(token);
      const next = savedTokens.filter((t) => t.token !== token);
      setSavedTokens(next);
      localStorage.setItem(STORAGE_KEYS.DEVICE_TOKENS, JSON.stringify(next));
      toast.success("Device token unregistered");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to unregister token"
      );
    } finally {
      setRemovingToken(null);
    }
  };

  const filtered = useMemo(() => {
    if (filter === "ALL") return notifications;
    if (filter === "UNREAD") return notifications.filter((n) => !n.isRead);
    return notifications.filter((n) => n.type === filter);
  }, [notifications, filter]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Left: Inbox */}
      <div className="xl:col-span-2 space-y-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#e9ecef] dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                "ALL",
                "UNREAD",
                "INFO",
                "WARNING",
                "ALERT",
                "MAINTENANCE",
                "ASSIGNMENT",
              ] as const
            ).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer",
                  filter === key
                    ? "bg-primary-600 text-white"
                    : "bg-[#f8f9fa] dark:bg-slate-800 text-[#6c757d] dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700"
                )}
              >
                {key === "UNREAD" ? `Unread (${unreadCount})` : key}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-800 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RefreshCw
              size={13}
              className={cn(refreshing && "animate-spin")}
            />
            Refresh
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 shadow-xs divide-y divide-[#e9ecef] dark:divide-slate-800 overflow-hidden">
          {refreshing && filtered.length === 0 ? (
            <NotificationListSkeleton count={4} />
          ) : filtered.length === 0 ? (
            <div className="py-20 text-center text-[#6c757d] dark:text-slate-400">
              <Bell size={32} className="mx-auto mb-2 opacity-40" />
              <p className="text-sm font-semibold">No notifications found</p>
              <p className="text-xs mt-1">
                Send a test push notification from the panel on the right.
              </p>
            </div>
          ) : (
            filtered.map((n) => (
              <div
                key={n.id}
                className={cn(
                  "p-5 flex items-start justify-between gap-4 transition-colors",
                  !n.isRead && "bg-primary-50/40 dark:bg-primary-500/5"
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span
                      className={cn(
                        "text-[10px] font-bold px-2 py-0.5 rounded-full border",
                        TYPE_STYLES[n.type] || TYPE_STYLES.INFO
                      )}
                    >
                      {n.type}
                    </span>
                    {!n.isRead && (
                      <span className="w-2 h-2 rounded-full bg-primary-600" />
                    )}
                    <span className="text-[11px] text-[#adb5bd] dark:text-slate-500">
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-[#212529] dark:text-slate-100">
                    {n.title}
                  </h4>
                  <p className="text-sm text-[#6c757d] dark:text-slate-300 mt-0.5 leading-relaxed">
                    {n.body}
                  </p>
                </div>
                {!n.isRead && (
                  <button
                    type="button"
                    disabled={markingId === n.id}
                    onClick={() => handleMarkRead(n.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e9ecef] dark:border-slate-700 text-xs font-semibold hover:bg-primary-50 hover:text-primary-600 dark:hover:bg-primary-500/15 transition-colors cursor-pointer shrink-0"
                  >
                    {markingId === n.id ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <CheckCheck size={13} />
                    )}
                    Mark read
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right: Send & Device Tokens */}
      <div className="space-y-6">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#e9ecef] dark:border-slate-800 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <Send size={17} className="text-primary-600" />
            <h3 className="text-sm font-bold">Send Push Notification</h3>
          </div>
          <form onSubmit={handleSend} className="space-y-3.5">
            <div>
              <label className="label-xs">Target User ID (UUID)</label>
              <input
                type="text"
                required
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                placeholder="UUID"
                className={cn(inputCls, "font-mono text-xs")}
              />
            </div>
            <div>
              <label className="label-xs">Type</label>
              <SearchableDropdown
                value={type}
                onValueChange={(val) =>
                  setType((val || "INFO") as NotificationType)
                }
                searchable={false}
                isClearable={false}
                reorderSelected={false}
                options={[
                  { value: "INFO", label: "INFO" },
                  { value: "WARNING", label: "WARNING" },
                  { value: "ALERT", label: "ALERT" },
                  { value: "MAINTENANCE", label: "MAINTENANCE" },
                  { value: "ASSIGNMENT", label: "ASSIGNMENT" },
                ]}
              />
            </div>
            <div>
              <label className="label-xs">Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Scheduled Maintenance"
                className={inputCls}
              />
            </div>
            <div>
              <label className="label-xs">Message Body</label>
              <textarea
                rows={3}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Server rack inspection at 10:00 AM"
                className={inputCls}
              />
            </div>
            <button
              type="submit"
              disabled={sending}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
            >
              {sending ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Send size={15} />
              )}
              Queue Notification
            </button>
          </form>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#e9ecef] dark:border-slate-800 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <Smartphone size={17} className="text-emerald-600" />
            <h3 className="text-sm font-bold">FCM Device Tokens</h3>
          </div>
          <form onSubmit={handleRegisterToken} className="space-y-3">
            <div>
              <label className="label-xs">Platform</label>
              <SearchableDropdown
                value={platform}
                onValueChange={(val) =>
                  setPlatform((val || "WEB") as DevicePlatform)
                }
                searchable={false}
                isClearable={false}
                reorderSelected={false}
                options={[
                  { value: "WEB", label: "WEB" },
                  { value: "ANDROID", label: "ANDROID" },
                  { value: "IOS", label: "IOS" },
                ]}
              />
            </div>
            <div>
              <label className="label-xs">FCM Token</label>
              <input
                type="text"
                required
                value={deviceToken}
                onChange={(e) => setDeviceToken(e.target.value)}
                placeholder="Enter device FCM token..."
                className={cn(inputCls, "font-mono text-xs")}
              />
            </div>
            <button
              type="submit"
              disabled={registering}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
            >
              {registering && <Loader2 size={15} className="animate-spin" />}
              Register Token
            </button>
          </form>

          {savedTokens.length > 0 && (
            <div className="mt-4 pt-4 border-t border-[#e9ecef] dark:border-slate-800 space-y-2">
              {savedTokens.map((t) => (
                <div
                  key={t.token}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#f8f9fa] dark:bg-slate-950 border border-[#e9ecef] dark:border-slate-800"
                >
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-primary-600">
                      {t.platform}
                    </p>
                    <p className="text-xs font-mono truncate text-[#6c757d]">
                      {t.token}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={removingToken === t.token}
                    onClick={() => handleRemoveToken(t.token)}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer shrink-0"
                    title="Unregister token"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const inputCls =
  "w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500";
