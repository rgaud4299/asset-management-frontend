import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Check,
  CheckCircle2,
  Loader2,
  Palette,
  RefreshCw,
  Server,
  XCircle,
} from "lucide-react";
import { healthApi } from "@/lib/api-services";
import { API_BASE_URL } from "@/lib/api-client";
import {
  applyColorThemeGlobal,
  COLOR_THEMES,
  getSavedColorTheme,
} from "@/lib/theme";
import { cn } from "@/lib/utils";

const endpoints = [
  { method: "GET", path: "/health", desc: "Backend health check" },
  { method: "POST", path: "/api/auth/v1/login", desc: "Admin email/password login" },
  { method: "POST", path: "/api/auth/v1/signup", desc: "Signup & send email OTP" },
  { method: "POST", path: "/api/auth/v1/signup/verify-otp", desc: "Verify signup OTP" },
  { method: "POST", path: "/api/auth/v1/forgot-password", desc: "Request reset OTP" },
  { method: "POST", path: "/api/auth/v1/forgot-password/verify-otp", desc: "Verify reset OTP" },
  { method: "POST", path: "/api/auth/v1/reset-password", desc: "Set new password" },
  { method: "POST", path: "/api/auth/v1/refresh-token", desc: "Silent JWT refresh" },
  { method: "POST", path: "/api/auth/v1/logout", desc: "Revoke active session" },
  { method: "PATCH", path: "/api/auth/v1/change-password", desc: "Update password" },
  { method: "GET/PATCH/DELETE", path: "/api/profile/v1", desc: "Profile CRUD & account delete" },
  { method: "PATCH/DELETE", path: "/api/profile/v1/photo", desc: "Upload or remove photo" },
  { method: "CRUD", path: "/api/asset-categories/v1", desc: "Asset categories + /:id/status" },
  { method: "CRUD", path: "/api/asset-subcategories/v1", desc: "Asset subcategories + /:id/status" },
  { method: "GET/PATCH/POST", path: "/api/notifications/v1", desc: "List, read, send & device tokens" },
];

export default function SettingsPage() {
  const [colorTheme, setColorTheme] = useState(getSavedColorTheme);
  const [status, setStatus] = useState<"idle" | "checking" | "ok" | "error">(
    "idle"
  );
  const [latency, setLatency] = useState<number | null>(null);
  const [message, setMessage] = useState("");

  const pingBackend = useCallback(async () => {
    setStatus("checking");
    const started = performance.now();
    try {
      const res = await healthApi.check();
      setLatency(Math.round(performance.now() - started));
      setMessage(res.message || "Connected");
      setStatus("ok");
    } catch (err) {
      setLatency(null);
      setMessage(
        err instanceof Error ? err.message : "Could not reach backend server"
      );
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    pingBackend();
  }, [pingBackend]);

  const selectColor = (id: string) => {
    setColorTheme(id);
    applyColorThemeGlobal(id);
  };

  return (
    <div className="max-w-5xl space-y-6">
      {/* Backend Health */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 shadow-xs p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-500/15 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
              <Server size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold">Backend API Connection</h3>
              <p className="text-xs font-mono text-[#6c757d] dark:text-slate-400 mt-0.5">
                {API_BASE_URL || "Using Vite proxy → http://localhost:3000"}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={status === "checking"}
            onClick={pingBackend}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#e9ecef] dark:border-slate-800 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            {status === "checking" ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <RefreshCw size={14} />
            )}
            Ping /health
          </button>
        </div>

        <div className="mt-4 p-4 rounded-xl bg-[#f8f9fa] dark:bg-slate-950 border border-[#e9ecef] dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm">
            {status === "ok" ? (
              <CheckCircle2 size={18} className="text-emerald-500" />
            ) : status === "error" ? (
              <XCircle size={18} className="text-rose-500" />
            ) : (
              <Activity size={18} className="text-amber-500" />
            )}
            <span className="font-medium">
              {status === "checking"
                ? "Checking backend health..."
                : message || "Idle"}
            </span>
          </div>
          {latency !== null && (
            <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
              {latency} ms
            </span>
          )}
        </div>
      </div>

      {/* Appearance */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 shadow-xs p-6 space-y-6">
        <div className="flex items-center gap-2">
          <Palette size={18} className="text-primary-600" />
          <h3 className="text-base font-bold">Theme & Appearance</h3>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#6c757d] dark:text-slate-400 mb-3">
            Accent Palette
          </p>
          <div className="flex flex-wrap gap-3">
            {COLOR_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => selectColor(t.id)}
                className={cn(
                  "flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-all",
                  colorTheme === t.id
                    ? "border-primary-500 bg-primary-50 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300"
                    : "border-[#e9ecef] dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
                )}
              >
                <span
                  className="w-4 h-4 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: t.colors[500] }}
                >
                  {colorTheme === t.id && (
                    <Check size={10} className="text-white" />
                  )}
                </span>
                {t.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Integrated API Reference */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-[#e9ecef] dark:border-slate-800">
          <h3 className="text-base font-bold">Integrated Backend Endpoints</h3>
          <p className="text-xs text-[#6c757d] dark:text-slate-400 mt-0.5">
            All modules wired directly to the Asset Management API
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#f8f9fa] dark:bg-slate-950/60 border-b border-[#e9ecef] dark:border-slate-800 uppercase tracking-wider text-[#6c757d]">
                <th className="py-3 px-6">Method</th>
                <th className="py-3 px-4">Endpoint</th>
                <th className="py-3 px-6">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e9ecef] dark:divide-slate-800">
              {endpoints.map((ep) => (
                <tr key={ep.path}>
                  <td className="py-2.5 px-6">
                    <span className="font-mono font-bold px-2 py-0.5 rounded bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
                      {ep.method}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[#212529] dark:text-slate-200">
                    {ep.path}
                  </td>
                  <td className="py-2.5 px-6 text-[#6c757d] dark:text-slate-400">
                    {ep.desc}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
