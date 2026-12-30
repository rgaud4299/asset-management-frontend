import { API_BASE_URL, apiRequest, buildQueryString, getAccessToken, rawGet } from "./api-client";
import type {
  AmcContractItem,
  AmcContractStatus,
  AssetAssignmentItem,
  AssetItem,
  AssetStatus,
  AssignedReportEmployeeGroup,
  AssignedReportItem,
  AssignedReportParams,
  AssignedReportSummary,
  AuthSession,
  BatchAssignmentResponse,
  BulkAssetUploadResult,
  Category,
  ChangePasswordPayload,
  CreateAmcContractPayload,
  CreateAssetPayload,
  CreateAssignmentPayload,
  CreateCategoryPayload,
  CreateDepartmentPayload,
  CreateEmployeePayload,
  CreateInsurancePayload,
  CreateLocationPayload,
  CreateMaintenancePayload,
  CreateReviewSchedulePayload,
  CreateSubcategoryPayload,
  CreateVendorPayload,
  DashboardSummary,
  DepartmentItem,
  DevicePlatform,
  DeviceToken,
  EmployeeItem,
  ForgotPasswordResponse,
  HealthResponse,
  InsurancePolicyItem,
  InsuranceSummary,
  ListAmcContractsParams,
  ListAssetsParams,
  ListAssignmentsParams,
  ListCategoriesParams,
  ListDepartmentsParams,
  ListEmployeesParams,
  ListInsuranceParams,
  ListLocationsParams,
  ListMaintenancesParams,
  ListReviewSchedulesParams,
  ListSubcategoriesParams,
  ListVendorsParams,
  LocationItem,
  LocationReportGrandSummary,
  LocationReportParams,
  LocationReportRow,
  LoginPayload,
  MaintenanceItem,
  MaintenanceStatusResult,
  MaintenanceSummary,
  NotificationItem,
  ResetPasswordPayload,
  ReturnAssignmentPayload,
  ReviewAuditReportParams,
  ReviewAuditSummary,
  ReviewScheduleItem,
  ReviewSummary,
  SendNotificationPayload,
  SignupPayload,
  SignupResponse,
  Subcategory,
  SummaryListResponse,
  UpdateAmcContractPayload,
  UpdateAssetPayload,
  UpdateCategoryPayload,
  UpdateDepartmentPayload,
  UpdateEmployeePayload,
  UpdateInsurancePayload,
  UpdateLocationPayload,
  UpdateMaintenancePayload,
  UpdateMaintenanceStatusPayload,
  UpdateProfilePayload,
  UpdateReviewSchedulePayload,
  UpdateReviewStatusPayload,
  UpdateSubcategoryPayload,
  UpdateVendorPayload,
  VendorItem,
  User,
  VerifyForgotPasswordOtpResponse,
  VerifySignupOtpPayload,
} from "./types";

// ─── Health Check ────────────────────────────────────────────────────────────
export const healthApi = {
  check: () => rawGet<HealthResponse>("/health"),
};

// ─── Auth API (/api/auth/v1) ─────────────────────────────────────────────────
export const authApi = {
  login: (payload: LoginPayload) =>
    apiRequest<AuthSession>("/api/auth/v1/login", {
      method: "POST",
      body: payload,
      skipAuth: true,
    }),

  signup: (payload: SignupPayload) =>
    apiRequest<SignupResponse>("/api/auth/v1/signup", {
      method: "POST",
      body: payload,
      skipAuth: true,
    }),

  verifySignupOtp: (payload: VerifySignupOtpPayload) =>
    apiRequest<AuthSession>("/api/auth/v1/signup/verify-otp", {
      method: "POST",
      body: payload,
      skipAuth: true,
    }),

  forgotPassword: (email: string) =>
    apiRequest<ForgotPasswordResponse>("/api/auth/v1/forgot-password", {
      method: "POST",
      body: { email },
      skipAuth: true,
    }),

  verifyForgotPasswordOtp: (email: string, otp: string) =>
    apiRequest<VerifyForgotPasswordOtpResponse>(
      "/api/auth/v1/forgot-password/verify-otp",
      {
        method: "POST",
        body: { email, otp },
        skipAuth: true,
      }
    ),

  resetPassword: (payload: ResetPasswordPayload) =>
    apiRequest<{ message: string }>("/api/auth/v1/reset-password", {
      method: "POST",
      body: payload,
      skipAuth: true,
    }),

  refreshToken: (refreshToken: string) =>
    apiRequest<{ accessToken: string; refreshToken: string }>(
      "/api/auth/v1/refresh-token",
      {
        method: "POST",
        body: { refreshToken },
        skipAuth: true,
      }
    ),

  logout: () =>
    apiRequest<{ success: boolean }>("/api/auth/v1/logout", {
      method: "POST",
    }),

  changePassword: (payload: ChangePasswordPayload) =>
    apiRequest<{ message: string }>("/api/auth/v1/change-password", {
      method: "PATCH",
      body: payload,
    }),
};

// ─── Profile API (/api/profile/v1) ───────────────────────────────────────────
export const profileApi = {
  getProfile: () => apiRequest<User>("/api/profile/v1"),

  updateProfile: (payload: UpdateProfilePayload) =>
    apiRequest<User>("/api/profile/v1", {
      method: "PATCH",
      body: payload,
    }),

  uploadPhoto: (file: File) => {
    const formData = new FormData();
    formData.append("photo", file);
    return apiRequest<User>("/api/profile/v1/photo", {
      method: "PATCH",
      body: formData,
    });
  },

  removePhoto: () =>
    apiRequest<User>("/api/profile/v1/photo", {
      method: "DELETE",
    }),

  deleteAccount: (password: string) =>
    apiRequest<{ deleted: boolean }>("/api/profile/v1", {
      method: "DELETE",
      body: { password },
    }),
};

// ─── Asset Categories API (/api/asset-categories/v1) ─────────────────────────
export const categoryApi = {
  list: (params: ListCategoriesParams = {}) =>
    apiRequest<Category[]>(
      `/api/asset-categories/v1${buildQueryString(params as Record<string, unknown>)}`
    ),

  getById: (id: string) => apiRequest<Category>(`/api/asset-categories/v1/${id}`),

  create: (payload: CreateCategoryPayload) =>
    apiRequest<Category>("/api/asset-categories/v1", {
      method: "POST",
      body: payload,
    }),

  update: (id: string, payload: UpdateCategoryPayload) =>
    apiRequest<Category>(`/api/asset-categories/v1/${id}`, {
      method: "PATCH",
      body: payload,
    }),

  toggleStatus: (id: string, isActive: boolean) =>
    apiRequest<Category>(`/api/asset-categories/v1/${id}/status`, {
      method: "PATCH",
      body: { isActive },
    }),

  remove: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/api/asset-categories/v1/${id}`, {
      method: "DELETE",
    }),
};

// ─── Asset Subcategories API (/api/asset-subcategories/v1) ───────────────────
export const subcategoryApi = {
  list: (params: ListSubcategoriesParams = {}) =>
    apiRequest<Subcategory[]>(
      `/api/asset-subcategories/v1${buildQueryString(params as Record<string, unknown>)}`
    ),

  getById: (id: string) =>
    apiRequest<Subcategory>(`/api/asset-subcategories/v1/${id}`),

  create: (payload: CreateSubcategoryPayload) =>
    apiRequest<Subcategory>("/api/asset-subcategories/v1", {
      method: "POST",
      body: payload,
    }),

  update: (id: string, payload: UpdateSubcategoryPayload) =>
    apiRequest<Subcategory>(`/api/asset-subcategories/v1/${id}`, {
      method: "PATCH",
      body: payload,
    }),

  toggleStatus: (id: string, isActive: boolean) =>
    apiRequest<Subcategory>(`/api/asset-subcategories/v1/${id}/status`, {
      method: "PATCH",
      body: { isActive },
    }),

  remove: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/api/asset-subcategories/v1/${id}`, {
      method: "DELETE",
    }),
};

// ─── Location Master API (/api/locations/v1) ─────────────────────────────────
export const locationApi = {
  list: (params: ListLocationsParams = {}) =>
    apiRequest<LocationItem[]>(
      `/api/locations/v1${buildQueryString(params as Record<string, unknown>)}`
    ),

  getById: (id: string) => apiRequest<LocationItem>(`/api/locations/v1/${id}`),

  create: (payload: CreateLocationPayload) =>
    apiRequest<LocationItem>("/api/locations/v1", {
      method: "POST",
      body: payload,
    }),

  update: (id: string, payload: UpdateLocationPayload) =>
    apiRequest<LocationItem>(`/api/locations/v1/${id}`, {
      method: "PATCH",
      body: payload,
    }),

  toggleStatus: (id: string, isActive: boolean) =>
    apiRequest<LocationItem>(`/api/locations/v1/${id}/status`, {
      method: "PATCH",
      body: { isActive },
    }),

  remove: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/api/locations/v1/${id}`, {
      method: "DELETE",
    }),
};

// ─── Department Master API (/api/departments/v1) ─────────────────────────────
export const departmentApi = {
  list: (params: ListDepartmentsParams = {}) =>
    apiRequest<DepartmentItem[]>(
      `/api/departments/v1${buildQueryString(params as Record<string, unknown>)}`
    ),

  getById: (id: string) => apiRequest<DepartmentItem>(`/api/departments/v1/${id}`),

  create: (payload: CreateDepartmentPayload) =>
    apiRequest<DepartmentItem>("/api/departments/v1", {
      method: "POST",
      body: payload,
    }),

  update: (id: string, payload: UpdateDepartmentPayload) =>
    apiRequest<DepartmentItem>(`/api/departments/v1/${id}`, {
      method: "PATCH",
      body: payload,
    }),

  toggleStatus: (id: string, isActive: boolean) =>
    apiRequest<DepartmentItem>(`/api/departments/v1/${id}/status`, {
      method: "PATCH",
      body: { isActive },
    }),

  remove: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/api/departments/v1/${id}`, {
      method: "DELETE",
    }),
};

// ─── Employee Master API (/api/employees/v1) ─────────────────────────────────
export const employeeApi = {
  list: (params: ListEmployeesParams = {}) =>
    apiRequest<EmployeeItem[]>(
      `/api/employees/v1${buildQueryString(params as Record<string, unknown>)}`
    ),

  getById: (id: string) => apiRequest<EmployeeItem>(`/api/employees/v1/${id}`),

  create: (payload: CreateEmployeePayload) =>
    apiRequest<EmployeeItem>("/api/employees/v1", {
      method: "POST",
      body: payload,
    }),

  update: (id: string, payload: UpdateEmployeePayload) =>
    apiRequest<EmployeeItem>(`/api/employees/v1/${id}`, {
      method: "PATCH",
      body: payload,
    }),

  toggleStatus: (id: string, isActive: boolean) =>
    apiRequest<EmployeeItem>(`/api/employees/v1/${id}/status`, {
      method: "PATCH",
      body: { isActive },
    }),

  remove: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/api/employees/v1/${id}`, {
      method: "DELETE",
    }),
};

// ─── Vendor Master API (/api/vendors/v1) ─────────────────────────────────────
export const vendorApi = {
  getNextCode: () => apiRequest<{ code: string }>("/api/vendors/v1/next-code"),

  list: (params: ListVendorsParams = {}) =>
    apiRequest<VendorItem[]>(
      `/api/vendors/v1${buildQueryString(params as Record<string, unknown>)}`
    ),

  getById: (id: string) => apiRequest<VendorItem>(`/api/vendors/v1/${id}`),

  create: (payload: CreateVendorPayload) =>
    apiRequest<VendorItem>("/api/vendors/v1", {
      method: "POST",
      body: payload,
    }),

  update: (id: string, payload: UpdateVendorPayload) =>
    apiRequest<VendorItem>(`/api/vendors/v1/${id}`, {
      method: "PATCH",
      body: payload,
    }),

  toggleStatus: (id: string, isActive: boolean) =>
    apiRequest<VendorItem>(`/api/vendors/v1/${id}/status`, {
      method: "PATCH",
      body: { isActive },
    }),

  remove: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/api/vendors/v1/${id}`, {
      method: "DELETE",
    }),
};

// ─── Asset Master API (/api/assets/v1) ───────────────────────────────────────
export const assetApi = {
  getNextCodes: () =>
    apiRequest<{ assetCode: string; assetTag: string }>(
      "/api/assets/v1/next-codes"
    ),

  list: (params: ListAssetsParams = {}) =>
    apiRequest<AssetItem[]>(
      `/api/assets/v1${buildQueryString(params as Record<string, unknown>)}`
    ),

  getById: (id: string) => apiRequest<AssetItem>(`/api/assets/v1/${id}`),

  create: (payload: CreateAssetPayload) =>
    apiRequest<AssetItem>("/api/assets/v1", {
      method: "POST",
      body: payload,
    }),

  update: (id: string, payload: UpdateAssetPayload) =>
    apiRequest<AssetItem>(`/api/assets/v1/${id}`, {
      method: "PATCH",
      body: payload,
    }),

  updateStatus: (id: string, status: AssetStatus) =>
    apiRequest<AssetItem>(`/api/assets/v1/${id}/status`, {
      method: "PATCH",
      body: { status },
    }),

  uploadPhoto: (id: string, file: File) => {
    const fd = new FormData();
    fd.append("photo", file);
    return apiRequest<AssetItem>(`/api/assets/v1/${id}/photo`, {
      method: "PATCH",
      body: fd,
    });
  },

  uploadInvoice: (id: string, file: File) => {
    const fd = new FormData();
    fd.append("invoice", file);
    return apiRequest<AssetItem>(`/api/assets/v1/${id}/invoice`, {
      method: "PATCH",
      body: fd,
    });
  },

  remove: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/api/assets/v1/${id}`, {
      method: "DELETE",
    }),

  downloadBulkTemplate: async (): Promise<void> => {
    const token = getAccessToken();
    const res = await fetch(`${API_BASE_URL}/api/assets/v1/bulk-template`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      throw new Error("Failed to download template");
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Asset Bulk Upload.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  bulkUpload: (payload: {
    file: File;
    categoryId: string;
    assetType: "PHYSICAL" | "DIGITAL";
  }) => {
    const fd = new FormData();
    fd.append("file", payload.file);
    fd.append("categoryId", payload.categoryId);
    fd.append("assetType", payload.assetType);
    return apiRequest<BulkAssetUploadResult>("/api/assets/v1/bulk-upload", {
      method: "POST",
      body: fd,
    });
  },
};

// ─── Assign Asset API (/api/asset-assignments/v1) ────────────────────────────
export const assignmentApi = {
  list: (params: ListAssignmentsParams = {}) =>
    apiRequest<AssetAssignmentItem[]>(
      `/api/asset-assignments/v1${buildQueryString(params as Record<string, unknown>)}`
    ),

  getById: (id: string) =>
    apiRequest<AssetAssignmentItem>(`/api/asset-assignments/v1/${id}`),

  create: (payload: CreateAssignmentPayload) =>
    apiRequest<AssetAssignmentItem | BatchAssignmentResponse>(
      "/api/asset-assignments/v1",
      {
        method: "POST",
        body: payload,
      }
    ),

  returnAsset: (id: string, payload: ReturnAssignmentPayload) =>
    apiRequest<AssetAssignmentItem>(`/api/asset-assignments/v1/${id}/return`, {
      method: "PATCH",
      body: payload,
    }),

  uploadSignature: (id: string, file: File) => {
    const fd = new FormData();
    fd.append("signature", file);
    return apiRequest<AssetAssignmentItem>(
      `/api/asset-assignments/v1/${id}/signature`,
      {
        method: "PATCH",
        body: fd,
      }
    );
  },

  remove: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/api/asset-assignments/v1/${id}`, {
      method: "DELETE",
    }),
};

// ─── Dashboard API (/api/dashboard/v1) ───────────────────────────────────────
export const dashboardApi = {
  getSummary: () => apiRequest<DashboardSummary>("/api/dashboard/v1/summary"),
};

// ─── Notifications API (/api/notifications/v1) ───────────────────────────────
export const notificationApi = {
  list: () => apiRequest<NotificationItem[]>("/api/notifications/v1"),

  markAsRead: (id: string) =>
    apiRequest<{ success: boolean }>(`/api/notifications/v1/${id}/read`, {
      method: "PATCH",
    }),

  registerDeviceToken: (token: string, platform: DevicePlatform = "WEB") =>
    apiRequest<DeviceToken>("/api/notifications/v1/device-token", {
      method: "POST",
      body: { token, platform },
    }),

  unregisterDeviceToken: (token: string) =>
    apiRequest<{ success: boolean }>(
      `/api/notifications/v1/device-token/${encodeURIComponent(token)}`,
      { method: "DELETE" }
    ),

  send: (payload: SendNotificationPayload) =>
    apiRequest<{ jobId: string; queued: boolean }>(
      "/api/notifications/v1/send",
      {
        method: "POST",
        body: payload,
      }
    ),
};

// ─── Insurance Management API (/api/insurances/v1) ───────────────────────────
export const insuranceApi = {
  getSummary: () =>
    apiRequest<InsuranceSummary>("/api/insurances/v1/summary"),

  list: (params: ListInsuranceParams = {}) =>
    apiRequest<InsurancePolicyItem[]>(
      `/api/insurances/v1${buildQueryString(params as Record<string, unknown>)}`
    ) as Promise<SummaryListResponse<InsurancePolicyItem, InsuranceSummary>>,

  getById: (id: string) =>
    apiRequest<InsurancePolicyItem>(`/api/insurances/v1/${id}`),

  create: (payload: CreateInsurancePayload) =>
    apiRequest<InsurancePolicyItem>("/api/insurances/v1", {
      method: "POST",
      body: payload,
    }),

  update: (id: string, payload: UpdateInsurancePayload) =>
    apiRequest<InsurancePolicyItem>(`/api/insurances/v1/${id}`, {
      method: "PATCH",
      body: payload,
    }),

  uploadDocument: (id: string, file: File) => {
    const fd = new FormData();
    fd.append("document", file);
    return apiRequest<InsurancePolicyItem>(`/api/insurances/v1/${id}/document`, {
      method: "PATCH",
      body: fd,
    });
  },

  removeDocument: (id: string) =>
    apiRequest<InsurancePolicyItem>(`/api/insurances/v1/${id}/document`, {
      method: "DELETE",
    }),

  remove: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/api/insurances/v1/${id}`, {
      method: "DELETE",
    }),
};

// ─── Maintenance Management API (/api/maintenances/v1) ───────────────────────
export const maintenanceApi = {
  getSummary: () =>
    apiRequest<MaintenanceSummary>("/api/maintenances/v1/summary"),

  list: (params: ListMaintenancesParams = {}) =>
    apiRequest<MaintenanceItem[]>(
      `/api/maintenances/v1${buildQueryString(params as Record<string, unknown>)}`
    ) as Promise<SummaryListResponse<MaintenanceItem, MaintenanceSummary>>,

  getById: (id: string) =>
    apiRequest<MaintenanceItem>(`/api/maintenances/v1/${id}`),

  create: (payload: CreateMaintenancePayload) =>
    apiRequest<MaintenanceItem>("/api/maintenances/v1", {
      method: "POST",
      body: payload,
    }),

  update: (id: string, payload: UpdateMaintenancePayload) =>
    apiRequest<MaintenanceItem>(`/api/maintenances/v1/${id}`, {
      method: "PATCH",
      body: payload,
    }),

  updateStatus: (id: string, payload: UpdateMaintenanceStatusPayload) =>
    apiRequest<MaintenanceStatusResult>(`/api/maintenances/v1/${id}/status`, {
      method: "PATCH",
      body: payload,
    }),

  uploadReference: (id: string, file: File) => {
    const fd = new FormData();
    fd.append("reference", file);
    return apiRequest<MaintenanceItem>(`/api/maintenances/v1/${id}/reference`, {
      method: "PATCH",
      body: fd,
    });
  },

  uploadInvoice: (id: string, file: File) => {
    const fd = new FormData();
    fd.append("invoice", file);
    return apiRequest<MaintenanceItem>(`/api/maintenances/v1/${id}/invoice`, {
      method: "PATCH",
      body: fd,
    });
  },

  remove: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/api/maintenances/v1/${id}`, {
      method: "DELETE",
    }),
};

// ─── AMC / CAMC Contracts API (/api/amc-contracts/v1) ────────────────────────
export const amcContractApi = {
  list: (params: ListAmcContractsParams = {}) =>
    apiRequest<AmcContractItem[]>(
      `/api/amc-contracts/v1${buildQueryString(params as Record<string, unknown>)}`
    ),

  getById: (id: string) =>
    apiRequest<AmcContractItem>(`/api/amc-contracts/v1/${id}`),

  create: (payload: CreateAmcContractPayload) =>
    apiRequest<AmcContractItem>("/api/amc-contracts/v1", {
      method: "POST",
      body: payload,
    }),

  update: (id: string, payload: UpdateAmcContractPayload) =>
    apiRequest<AmcContractItem>(`/api/amc-contracts/v1/${id}`, {
      method: "PATCH",
      body: payload,
    }),

  updateStatus: (id: string, status: AmcContractStatus) =>
    apiRequest<AmcContractItem>(`/api/amc-contracts/v1/${id}/status`, {
      method: "PATCH",
      body: { status },
    }),

  uploadDocument: (id: string, file: File) => {
    const fd = new FormData();
    fd.append("document", file);
    return apiRequest<AmcContractItem>(`/api/amc-contracts/v1/${id}/document`, {
      method: "PATCH",
      body: fd,
    });
  },

  removeDocument: (id: string) =>
    apiRequest<AmcContractItem>(`/api/amc-contracts/v1/${id}/document`, {
      method: "DELETE",
    }),

  remove: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/api/amc-contracts/v1/${id}`, {
      method: "DELETE",
    }),
};

// ─── Review Schedules API (/api/review-schedules/v1) ─────────────────────────
export const reviewScheduleApi = {
  getNextCode: () =>
    apiRequest<{ reviewCode: string }>("/api/review-schedules/v1/next-code"),

  list: (params: ListReviewSchedulesParams = {}) =>
    apiRequest<ReviewScheduleItem[]>(
      `/api/review-schedules/v1${buildQueryString(params as Record<string, unknown>)}`
    ) as Promise<SummaryListResponse<ReviewScheduleItem, ReviewSummary>>,

  getById: (id: string) =>
    apiRequest<ReviewScheduleItem>(`/api/review-schedules/v1/${id}`),

  create: (payload: CreateReviewSchedulePayload) =>
    apiRequest<ReviewScheduleItem>("/api/review-schedules/v1", {
      method: "POST",
      body: payload,
    }),

  update: (id: string, payload: UpdateReviewSchedulePayload) =>
    apiRequest<ReviewScheduleItem>(`/api/review-schedules/v1/${id}`, {
      method: "PATCH",
      body: payload,
    }),

  updateStatus: (id: string, payload: UpdateReviewStatusPayload) =>
    apiRequest<ReviewScheduleItem>(`/api/review-schedules/v1/${id}/status`, {
      method: "PATCH",
      body: payload,
    }),

  uploadAttachment: (id: string, file: File) => {
    const fd = new FormData();
    fd.append("attachment", file);
    return apiRequest<ReviewScheduleItem>(
      `/api/review-schedules/v1/${id}/attachment`,
      {
        method: "PATCH",
        body: fd,
      }
    );
  },

  removeAttachment: (id: string) =>
    apiRequest<ReviewScheduleItem>(`/api/review-schedules/v1/${id}/attachment`, {
      method: "DELETE",
    }),

  remove: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/api/review-schedules/v1/${id}`, {
      method: "DELETE",
    }),
};

// ─── Reports API (/api/reports/v1) ───────────────────────────────────────────
export const reportApi = {
  getAssetAssigned: (params: AssignedReportParams = {}) =>
    apiRequest<AssignedReportItem[] | AssignedReportEmployeeGroup[]>(
      `/api/reports/v1/asset-assigned${buildQueryString(params as Record<string, unknown>)}`
    ) as Promise<
      SummaryListResponse<
        AssignedReportItem | AssignedReportEmployeeGroup,
        AssignedReportSummary
      > & { view: "all" | "by-employee" }
    >,

  getLocationWise: (params: LocationReportParams = {}) =>
    apiRequest<LocationReportRow[]>(
      `/api/reports/v1/location-wise${buildQueryString(params as Record<string, unknown>)}`
    ) as Promise<
      Omit<SummaryListResponse<LocationReportRow, LocationReportGrandSummary>, "summary"> & {
        grandSummary: LocationReportGrandSummary;
      }
    >,

  getReviewAudit: (params: ReviewAuditReportParams = {}) =>
    apiRequest<ReviewScheduleItem[]>(
      `/api/reports/v1/review-audit${buildQueryString(params as Record<string, unknown>)}`
    ) as Promise<SummaryListResponse<ReviewScheduleItem, ReviewAuditSummary>>,
};
