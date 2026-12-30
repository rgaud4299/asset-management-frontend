import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { authApi } from "@/lib/api-services";
import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";

type AuthView = "login" | "forgot-email" | "forgot-otp" | "forgot-reset";

export function AuthPage() {
  const { setSession } = useAuth();
  const navigate = useNavigate();

  const [view, setView] = useState<AuthView>("login");
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);

  // Login state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Forgot password state
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const backToLogin = () => {
    setView("login");
    setDevOtpHint(null);
    setShowPw(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword) {
      toast.error("Please enter your email and password.");
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.login({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      setSession(res.data);
      toast.success(`Welcome back, ${res.data.user.fullName}!`);
      navigate("/", { replace: true });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) {
      toast.error("Enter your registered email address.");
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(forgotEmail.trim());
      setDevOtpHint(res.data.otp || null);
      if (res.data.otp) setForgotOtp(res.data.otp);
      setView("forgot-otp");
      toast.success(res.data.message || "OTP sent if the email exists.");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to send OTP"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleForgotVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (forgotOtp.trim().length !== 6) {
      toast.error("Enter the 6-digit OTP code.");
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.verifyForgotPasswordOtp(
        forgotEmail.trim(),
        forgotOtp.trim()
      );
      setResetToken(res.data.resetToken);
      setView("forgot-reset");
      toast.success("OTP verified. Set your new password.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.resetPassword({
        resetToken,
        password: newPassword,
        confirmPassword: confirmNewPassword,
      });
      toast.success(res.data.message || "Password reset successfully!");
      setLoginEmail(forgotEmail);
      setForgotOtp("");
      setNewPassword("");
      setConfirmNewPassword("");
      backToLogin();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Password reset failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh w-full bg-[#f8f9fa] font-sans text-[#212529]">
      {/* Left Branding Panel (Light Theme) */}
      <div className="hidden lg:flex lg:w-[46%] xl:w-[44%] relative bg-gradient-to-br from-primary-50 via-white to-violet-50 border-r border-[#e9ecef] flex-col justify-between p-10 xl:p-14 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.35] [background-image:radial-gradient(circle_at_1px_1px,rgba(79,70,229,0.18)_1px,transparent_0)] [background-size:28px_28px]" />
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-primary-200/40 blur-[100px]" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-violet-200/40 blur-[100px]" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-600 flex items-center justify-center text-white shadow-lg shadow-primary-500/25">
            <Box size={22} />
          </div>
          <div>
            <p className="text-[#212529] font-bold text-lg leading-tight">
              AssetVault
            </p>
            <p className="text-[#6c757d] text-xs">
              Enterprise Asset Management
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-md my-auto py-8">
          <h1 className="text-4xl xl:text-[42px] font-bold text-[#0f172a] leading-[1.15] tracking-tight">
            Manage every asset category with{" "}
            <span className="bg-gradient-to-r from-primary-600 to-violet-600 bg-clip-text text-transparent">
              total precision
            </span>
          </h1>
          <p className="mt-4 text-[#6c757d] text-sm leading-relaxed">
            Centralize categories, subcategories, notifications, and admin
            profile management inside one clean dashboard.
          </p>
        </div>

        <p className="relative z-10 text-xs text-[#6c757d]">
          © {new Date().getFullYear()} AssetVault. All rights reserved.
        </p>
      </div>

      {/* Right Login Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 overflow-y-auto bg-white">
        <div className="w-full max-w-[420px]">
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <div className="w-9 h-9 rounded-xl bg-primary-600 text-white flex items-center justify-center">
              <Box size={19} />
            </div>
            <div>
              <p className="font-bold text-base leading-tight">AssetVault</p>
              <p className="text-[11px] text-[#6c757d]">Asset Management</p>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {view === "login" && (
              <motion.div
                key="login"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <h2 className="text-2xl font-bold tracking-tight text-[#212529]">
                  Welcome back
                </h2>
                <p className="text-sm text-[#6c757d] mt-1 mb-7">
                  Login with your administrator credentials.
                </p>

                <form onSubmit={handleLogin} className="space-y-4">
                  <Field label="Email Address" icon={Mail}>
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="admin@company.com"
                      className={inputCls}
                    />
                  </Field>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-[#6c757d]">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setForgotEmail(loginEmail);
                          setDevOtpHint(null);
                          setView("forgot-email");
                        }}
                        className="text-xs font-semibold text-primary-600 hover:text-primary-700 cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock
                        size={16}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#adb5bd]"
                      />
                      <input
                        type={showPw ? "text" : "password"}
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter your password"
                        className={cn(inputCls, "pr-11")}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw(!showPw)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#adb5bd] hover:text-[#6c757d] cursor-pointer"
                        aria-label="Toggle password visibility"
                      >
                        {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className={primaryBtnCls}
                  >
                    {loading ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <ArrowRight size={16} />
                    )}
                    {loading ? "Logging in..." : "Login"}
                  </button>
                </form>
              </motion.div>
            )}

            {view === "forgot-email" && (
              <motion.div
                key="forgot-email"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <button
                  type="button"
                  onClick={backToLogin}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6c757d] hover:text-primary-600 mb-6 cursor-pointer"
                >
                  <ArrowLeft size={14} /> Back to login
                </button>
                <h2 className="text-2xl font-bold tracking-tight">
                  Reset password
                </h2>
                <p className="text-sm text-[#6c757d] mt-1 mb-6">
                  We'll send a 6-digit OTP to your registered email address.
                </p>

                <form onSubmit={handleForgotEmail} className="space-y-4">
                  <Field label="Email Address" icon={Mail}>
                    <input
                      type="email"
                      required
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="admin@company.com"
                      className={inputCls}
                    />
                  </Field>
                  <button
                    type="submit"
                    disabled={loading}
                    className={primaryBtnCls}
                  >
                    {loading ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Mail size={16} />
                    )}
                    {loading ? "Sending OTP..." : "Send Reset OTP"}
                  </button>
                </form>
              </motion.div>
            )}

            {view === "forgot-otp" && (
              <motion.div
                key="forgot-otp"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <button
                  type="button"
                  onClick={() => setView("forgot-email")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6c757d] hover:text-primary-600 mb-6 cursor-pointer"
                >
                  <ArrowLeft size={14} /> Change email
                </button>
                <h2 className="text-2xl font-bold tracking-tight">
                  Enter reset OTP
                </h2>
                <p className="text-sm text-[#6c757d] mt-1 mb-5">
                  Verify the code sent to{" "}
                  <span className="font-semibold text-[#212529]">
                    {forgotEmail}
                  </span>
                </p>

                {devOtpHint && (
                  <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                    Development OTP returned by backend:{" "}
                    <span className="font-mono font-bold">{devOtpHint}</span>
                  </div>
                )}

                <form onSubmit={handleForgotVerifyOtp} className="space-y-4">
                  <Field label="6-Digit OTP" icon={KeyRound}>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={forgotOtp}
                      onChange={(e) =>
                        setForgotOtp(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="123456"
                      className={cn(inputCls, "font-mono tracking-[0.35em]")}
                    />
                  </Field>
                  <button
                    type="submit"
                    disabled={loading}
                    className={primaryBtnCls}
                  >
                    {loading ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Check size={16} />
                    )}
                    {loading ? "Verifying..." : "Verify OTP"}
                  </button>
                </form>
              </motion.div>
            )}

            {view === "forgot-reset" && (
              <motion.div
                key="forgot-reset"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <h2 className="text-2xl font-bold tracking-tight">
                  Set new password
                </h2>
                <p className="text-sm text-[#6c757d] mt-1 mb-6">
                  Minimum 6 characters. Other active sessions will be signed out.
                </p>

                <form onSubmit={handleResetPassword} className="space-y-4">
                  <Field label="New Password" icon={Lock}>
                    <input
                      type={showPw ? "text" : "password"}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Confirm New Password" icon={Lock}>
                    <input
                      type={showPw ? "text" : "password"}
                      required
                      minLength={6}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className={inputCls}
                    />
                  </Field>
                  <button
                    type="submit"
                    disabled={loading}
                    className={primaryBtnCls}
                  >
                    {loading ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Check size={16} />
                    )}
                    {loading ? "Updating..." : "Update Password"}
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

const inputCls =
  "w-full bg-white border border-[#e9ecef] rounded-xl py-3 pl-10 pr-4 text-sm text-[#212529] placeholder:text-[#adb5bd] focus:outline-none focus:ring-2 focus:ring-primary-500/25 focus:border-primary-500 transition-all";

const primaryBtnCls =
  "w-full mt-2 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-bold text-sm shadow-sm shadow-primary-500/25 transition-all disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]";

function Field({
  label,
  icon: Icon,
  children,
}: {
  label: string;
  icon: typeof Mail;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="text-xs font-bold uppercase tracking-wider text-[#6c757d] mb-1.5 block">
        {label}
      </label>
      <div className="relative">
        <Icon
          size={16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#adb5bd] pointer-events-none"
        />
        {children}
      </div>
    </div>
  );
}
