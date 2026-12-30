import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Camera,
  KeyRound,
  Loader2,
  Save,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { authApi, profileApi } from "@/lib/api-services";
import { ApiError, getAssetUrl } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { DeleteModal } from "@/app/components/ui/delete-modal";

export default function ProfilePage() {
  const { user, updateUser, refreshProfile, logout } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState(user?.fullName || "");
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || "");
  const [designation, setDesignation] = useState(user?.designation || "");
  const [organization, setOrganization] = useState(user?.organization || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  // Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [changingPw, setChangingPw] = useState(false);

  // Delete account state
  const [showDelete, setShowDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    refreshProfile().then((fresh) => {
      if (fresh) {
        setFullName(fresh.fullName || "");
        setPhoneNumber(fresh.phoneNumber || "");
        setDesignation(fresh.designation || "");
        setOrganization(fresh.organization || "");
      }
    });
  }, [refreshProfile]);

  useEffect(() => {
    setImgFailed(false);
  }, [user?.profilePhoto]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phoneNumber && !/^\d{10}$/.test(phoneNumber.trim())) {
      toast.error("Phone number must be exactly 10 digits.");
      return;
    }
    setSavingProfile(true);
    try {
      const res = await profileApi.updateProfile({
        fullName: fullName.trim() || undefined,
        phoneNumber: phoneNumber.trim() || undefined,
        designation: designation.trim() || undefined,
        organization: organization.trim() || undefined,
      });
      updateUser(res.data);
      toast.success("Profile updated successfully");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to update profile"
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const res = await profileApi.uploadPhoto(file);
      updateUser(res.data);
      toast.success("Profile photo updated");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to upload photo"
      );
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemovePhoto = async () => {
    setUploadingPhoto(true);
    try {
      const res = await profileApi.removePhoto();
      updateUser(res.data);
      toast.success("Profile photo removed");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to remove photo"
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    setChangingPw(true);
    try {
      const res = await authApi.changePassword({
        currentPassword,
        newPassword,
        confirmNewPassword,
      });
      toast.success(res.data.message || "Password changed successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to change password"
      );
    } finally {
      setChangingPw(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      toast.error("Enter your password to confirm deletion.");
      return;
    }
    setDeleting(true);
    try {
      await profileApi.deleteAccount(deletePassword);
      toast.success("Account deleted");
      setShowDelete(false);
      await logout(false);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to delete account"
      );
    } finally {
      setDeleting(false);
    }
  };

  const avatarUrl = !imgFailed ? getAssetUrl(user?.profilePhoto) : "";
  const initials =
    (user?.fullName || "A")
      .split(" ")
      .map((n) => n[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "A";

  return (
    <div className="max-w-4xl space-y-6">
      {/* Photo & Basic Info */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 shadow-xs p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-[#e9ecef] dark:border-slate-800">
          <div className="relative w-20 h-20 rounded-2xl bg-primary-600 text-white flex items-center justify-center text-2xl font-bold overflow-hidden shrink-0 shadow-md shadow-primary-500/20">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={user?.fullName}
                className="w-full h-full object-cover"
                onError={() => setImgFailed(true)}
              />
            ) : (
              initials
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-bold truncate">{user?.fullName}</h3>
            <p className="text-sm text-[#6c757d] dark:text-slate-400">
              {user?.email}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoChange}
              />
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary-50 text-primary-700 hover:bg-primary-100 dark:bg-primary-500/15 dark:text-primary-300 text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {uploadingPhoto ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Camera size={14} />
                )}
                Upload Photo
              </button>
              {user?.profilePhoto && (
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={handleRemovePhoto}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#e9ecef] dark:border-slate-800 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-xs font-bold cursor-pointer"
                >
                  <Trash2 size={14} /> Remove
                </button>
              )}
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="pt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#6c757d] dark:text-slate-400 mb-1.5 block">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#6c757d] dark:text-slate-400 mb-1.5 block">
                Phone Number (10 digits)
              </label>
              <input
                type="tel"
                maxLength={10}
                value={phoneNumber}
                onChange={(e) =>
                  setPhoneNumber(e.target.value.replace(/\D/g, ""))
                }
                placeholder="9876543210"
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#6c757d] dark:text-slate-400 mb-1.5 block">
                Designation
              </label>
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="Asset Administrator"
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#6c757d] dark:text-slate-400 mb-1.5 block">
                Organization
              </label>
              <input
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="Company Name"
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
            >
              {savingProfile ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Save size={15} />
              )}
              Save Profile
            </button>
          </div>
        </form>
      </div>

      {/* Change Password */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#e9ecef] dark:border-slate-800 shadow-xs p-6">
        <div className="flex items-center gap-2 mb-4">
          <KeyRound size={18} className="text-primary-600" />
          <h3 className="text-base font-bold">Change Password</h3>
        </div>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#6c757d] dark:text-slate-400 mb-1.5 block">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#6c757d] dark:text-slate-400 mb-1.5 block">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#6c757d] dark:text-slate-400 mb-1.5 block">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={changingPw}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
            >
              {changingPw && <Loader2 size={15} className="animate-spin" />}
              Update Password
            </button>
          </div>
        </form>
      </div>

      {/* Danger Zone */}
      <div className="bg-rose-50/50 dark:bg-rose-500/5 rounded-2xl border border-rose-200 dark:border-rose-500/25 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldAlert size={20} className="text-rose-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-rose-700 dark:text-rose-400">
              Delete Account
            </h3>
            <p className="text-xs text-rose-600/80 dark:text-rose-300/80 mt-0.5">
              Permanently deletes your account, device tokens, and notifications.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setDeletePassword("");
            setShowDelete(true);
          }}
          className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer shrink-0"
        >
          Delete Account
        </button>
      </div>

      <DeleteModal
        isOpen={showDelete}
        toggle={() => setShowDelete(false)}
        title="Confirm Account Deletion"
        confirmText="Delete Permanently"
        isLoading={deleting}
        onConfirm={handleDeleteAccount}
        message={
          <div className="space-y-3">
            <p>
              Enter your current password to permanently delete your account.
            </p>
            <input
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Current password"
              className={inputCls}
            />
          </div>
        }
      />
    </div>
  );
}

const inputCls =
  "w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#e9ecef] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500";
