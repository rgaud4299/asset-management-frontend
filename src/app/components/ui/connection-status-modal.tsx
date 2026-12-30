import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useAnimation } from "motion/react";
import { Loader2, RefreshCw, ServerCrash, WifiOff, X } from "lucide-react";
import { toast } from "sonner";
import {
  API_BASE_URL,
  CONNECTION_ISSUE_EVENT,
  type ConnectionIssueDetail,
  type ConnectionIssueType,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";

interface ModalState {
  type: ConnectionIssueType;
  statusCode?: number;
  message?: string;
}

const DEFAULT_OFFLINE_MSG =
  "No internet connection detected. Please check your Wi-Fi or mobile data and try again.";
const DEFAULT_SERVER_MSG =
  "Unable to connect to the backend server right now. Please make sure the server is running and try again.";

export function ConnectionStatusModal() {
  const [issue, setIssue] = useState<ModalState | null>(() => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return { type: "offline", message: DEFAULT_OFFLINE_MSG };
    }
    return null;
  });
  const [checking, setChecking] = useState(false);
  const [retryHint, setRetryHint] = useState<string | null>(null);
  const shakeControls = useAnimation();

  const triggerShake = useCallback(() => {
    void shakeControls.start({
      x: [0, -10, 10, -7, 7, -3, 3, 0],
      transition: { duration: 0.38, ease: "easeInOut" },
    });
  }, [shakeControls]);

  const probeServer = useCallback(async (showSuccessToast = false): Promise<boolean> => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setIssue({ type: "offline", message: DEFAULT_OFFLINE_MSG });
      setRetryHint("Still offline. Check your internet connection.");
      return false;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const healthUrl = `${API_BASE_URL}/health`;

    try {
      const response = await fetch(healthUrl, {
        method: "GET",
        cache: "no-store",
        signal: controller.signal,
      });

      if (response.status >= 500) {
        setIssue({
          type: "server_error",
          statusCode: response.status,
          message:
            "The backend server encountered an unexpected error. Please try again shortly.",
        });
        setRetryHint(`Server responded with error ${response.status}.`);
        return false;
      }

      setIssue(null);
      setRetryHint(null);
      if (showSuccessToast) {
        toast.success("Connection restored");
      }
      return true;
    } catch {
      const offline = typeof navigator !== "undefined" && !navigator.onLine;
      setIssue({
        type: offline ? "offline" : "server_error",
        statusCode: 0,
        message: offline ? DEFAULT_OFFLINE_MSG : DEFAULT_SERVER_MSG,
      });
      setRetryHint(
        offline
          ? "Still offline. Check your internet connection."
          : "Server is still unreachable. Please try again."
      );
      return false;
    } finally {
      window.clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    const handleOffline = () => {
      setRetryHint(null);
      setIssue({ type: "offline", message: DEFAULT_OFFLINE_MSG });
    };

    const handleOnline = () => {
      // Verify backend reachability when internet comes back
      void probeServer(true);
    };

    const handleConnectionIssue = (event: Event) => {
      const detail = (event as CustomEvent<ConnectionIssueDetail>).detail;
      if (!detail) return;

      if (detail.type === null) {
        setIssue(null);
        setRetryHint(null);
        return;
      }

      setRetryHint(null);
      setIssue({
        type: detail.type,
        statusCode: detail.statusCode,
        message:
          detail.message ||
          (detail.type === "offline" ? DEFAULT_OFFLINE_MSG : DEFAULT_SERVER_MSG),
      });
    };

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    window.addEventListener(CONNECTION_ISSUE_EVENT, handleConnectionIssue);

    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener(CONNECTION_ISSUE_EVENT, handleConnectionIssue);
    };
  }, [probeServer]);

  useEffect(() => {
    if (!issue) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIssue(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [issue]);

  const handleRetry = async () => {
    setChecking(true);
    setRetryHint(null);
    try {
      await probeServer(true);
    } finally {
      setChecking(false);
    }
  };

  const isOffline = issue?.type === "offline";

  return (
    <AnimatePresence>
      {issue && (
        <motion.div
          key="connection-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="connection-modal-title"
          aria-describedby="connection-modal-desc"
          onClick={(e) => {
            if (e.target === e.currentTarget) triggerShake();
          }}
        >
          <motion.div
            animate={shakeControls}
            className="w-full max-w-sm"
          >
            <motion.div
              key={issue.type}
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="relative w-full rounded-2xl bg-white border border-[#e9ecef] shadow-2xl p-6 text-center"
            >
            <button
              type="button"
              onClick={() => setIssue(null)}
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full flex items-center justify-center text-[#6c757d] hover:bg-slate-100 hover:text-[#212529] transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Icon Badge */}
            <div className="mx-auto mb-4 relative w-16 h-16 flex items-center justify-center">
              <span
                className={cn(
                  "absolute inset-0 rounded-full opacity-20 animate-ping",
                  isOffline ? "bg-amber-500" : "bg-rose-500"
                )}
              />
              <div
                className={cn(
                  "relative w-16 h-16 rounded-full flex items-center justify-center border",
                  isOffline
                    ? "bg-amber-50 text-amber-600 border-amber-200"
                    : "bg-rose-50 text-rose-600 border-rose-200"
                )}
              >
                {isOffline ? (
                  <WifiOff className="w-7 h-7" />
                ) : (
                  <ServerCrash className="w-7 h-7" />
                )}
              </div>
            </div>

            {/* Title & Description */}
            <h2
              id="connection-modal-title"
              className="text-lg font-bold text-[#212529]"
            >
              {isOffline ? "You are offline" : "Something went wrong"}
            </h2>
            <p
              id="connection-modal-desc"
              className="text-sm text-[#6c757d] mt-1.5 leading-relaxed"
            >
              {isOffline ? DEFAULT_OFFLINE_MSG : DEFAULT_SERVER_MSG}
            </p>

            {/* Optional status pill for server errors */}
            {!isOffline && (
              <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f8f9fa] border border-[#e9ecef] text-[11px] font-medium text-[#495057] max-w-full">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                <span className="truncate font-mono">
                  {issue.statusCode && issue.statusCode >= 500
                    ? `Server Error (${issue.statusCode})`
                    : API_BASE_URL || window.location.origin}
                </span>
              </div>
            )}

            {/* Inline Retry Feedback */}
            {retryHint && (
              <p className="mt-3 text-xs font-medium text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2">
                {retryHint}
              </p>
            )}

            {/* Actions */}
            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIssue(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-[#e9ecef] bg-[#f8f9fa] hover:bg-slate-100 text-sm font-semibold text-[#495057] transition-colors cursor-pointer"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={handleRetry}
                disabled={checking}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
              >
                {checking ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Checking...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4" />
                    Try Again
                  </>
                )}
              </button>
            </div>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
