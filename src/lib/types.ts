export type UserRole = "ADMIN";

export type NotificationType =
  | "INFO"
  | "WARNING"
  | "ALERT"
  | "MAINTENANCE"
  | "ASSIGNMENT";

export type DevicePlatform = "ANDROID" | "IOS" | "WEB";

export interface Pagination {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface ApiSuccessResponse<T> {
  data: T;
  success: true;
  responseCode: number;
  message: string;
  pagination: Pagination | null;
}

export interface ApiErrorResponse {
  data: null;
  success: false;
  responseCode: number;
  errMessage: string;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  phoneNumber?: string | null;
  profilePhoto?: string | null;
  designation?: string | null;
  organization?: string | null;
  role: UserRole;
  isActive?: boolean;
  isEmailVerified?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface SignupPayload {
  email: string;
  fullName: string;
  password: string;
  phoneNumber?: string;
  designation?: string;
  organization?: string;
}

export interface SignupResponse {
  pendingUserId: string;
  otp?: string;
}

export interface VerifySignupOtpPayload {
  pendingUserId: string;
  otp: string;
}

export interface ForgotPasswordResponse {
  message: string;
  otp?: string;
}

export interface VerifyForgotPasswordOtpResponse {
  resetToken: string;
}

export interface ResetPasswordPayload {
  resetToken: string;
  password: string;
  confirmPassword: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export interface UpdateProfilePayload {
  fullName?: string;
  phoneNumber?: string;
  designation?: string;
  organization?: string;
}

export interface CategorySummary {
  id: string;
  name: string;
  code?: string | null;
  isActive: boolean;
}

export interface Subcategory {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  isActive: boolean;
  categoryId: string;
  createdAt: string;
  updatedAt: string;
  category?: CategorySummary;
}

export interface Category {
  id: string;
  name: string;
  code?: string | null;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  subcategories?: Subcategory[];
  _count?: {
    subcategories: number;
  };
}

export interface ListCategoriesParams {
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean;
}

export interface CreateCategoryPayload {
  name: string;
  code?: string;
  description?: string;
  isActive?: boolean;
}

export interface UpdateCategoryPayload {
  name?: string;
  code?: string | null;
  description?: string | null;
  isActive?: boolean;
}

export interface ListSubcategoriesParams {
  page?: number;
  pageSize?: number;
  search?: string;
  categoryId?: string;
  isActive?: boolean;
}

export interface CreateSubcategoryPayload {
  name: string;
  code: string;
  categoryId: string;
  description?: string;
  isActive?: boolean;
}

export interface UpdateSubcategoryPayload {
  name?: string;
  code?: string;
  categoryId?: string;
  description?: string | null;
  isActive?: boolean;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: NotificationType;
  data?: Record<string, unknown> | null;
  isRead: boolean;
  createdAt: string;
}

export interface DeviceToken {
  id: string;
  userId: string;
  token: string;
  platform: DevicePlatform;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SendNotificationPayload {
  userId: string;
  title: string;
  body: string;
  type?: NotificationType;
  data?: Record<string, string>;
}

export interface HealthResponse {
  status: string;
  message: string;
}

export interface LocationFloor {
  name: string;
  rooms: string[];
}

export interface LocationBuilding {
  name: string;
  floors: LocationFloor[];
}

export interface LocationCounts {
  buildings: number;
  floors: number;
  rooms: number;
}

export interface LocationItem {
  id: string;
  name: string;
  code: string;
  address?: string | null;
  isActive: boolean;
  buildings: LocationBuilding[];
  contactName?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  createdAt: string;
  updatedAt: string;
  counts: LocationCounts;
}

export interface ListLocationsParams {
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean;
}

export interface CreateLocationPayload {
  name: string;
  code: string;
  address?: string;
  isActive?: boolean;
  buildings?: LocationBuilding[];
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
}

export interface UpdateLocationPayload {
  name?: string;
  code?: string;
  address?: string | null;
  isActive?: boolean;
  buildings?: LocationBuilding[];
  contactName?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
}

export interface LocationSummary {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
}

export interface DepartmentSummary {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
}

export interface DepartmentItem {
  id: string;
  name: string;
  code: string;
  headName?: string | null;
  locationId?: string | null;
  phone?: string | null;
  email?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  location?: LocationSummary | null;
  _count?: { employees: number };
  employees?: Array<{
    id: string;
    name: string;
    designation?: string | null;
    phone?: string | null;
    email?: string | null;
    isActive: boolean;
  }>;
}

export interface ListDepartmentsParams {
  page?: number;
  pageSize?: number;
  search?: string;
  locationId?: string;
  isActive?: boolean;
}

export interface CreateDepartmentPayload {
  name: string;
  code: string;
  headName?: string;
  locationId?: string;
  phone?: string;
  email?: string;
  isActive?: boolean;
}

export interface UpdateDepartmentPayload {
  name?: string;
  code?: string;
  headName?: string | null;
  locationId?: string | null;
  phone?: string | null;
  email?: string | null;
  isActive?: boolean;
}

export interface EmployeeItem {
  id: string;
  name: string;
  designation?: string | null;
  joiningDate?: string | null;
  phone?: string | null;
  email?: string | null;
  departmentId?: string | null;
  locationId?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  department?: DepartmentSummary | null;
  location?: LocationSummary | null;
}

export interface ListEmployeesParams {
  page?: number;
  pageSize?: number;
  search?: string;
  departmentId?: string;
  locationId?: string;
  isActive?: boolean;
}

export interface CreateEmployeePayload {
  name: string;
  designation?: string;
  joiningDate?: string;
  phone?: string;
  email?: string;
  departmentId?: string;
  locationId?: string;
  isActive?: boolean;
}

export interface UpdateEmployeePayload {
  name?: string;
  designation?: string | null;
  joiningDate?: string | null;
  phone?: string | null;
  email?: string | null;
  departmentId?: string | null;
  locationId?: string | null;
  isActive?: boolean;
}

export interface VendorItem {
  id: string;
  name: string;
  code: string;
  vendorType: string;
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  pinCode: string;
  streetAddress: string;
  gstNumber?: string | null;
  panNumber: string;
  accountHolderName: string;
  bankAccountNumber: string;
  ifscCode: string;
  remarks?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ListVendorsParams {
  page?: number;
  pageSize?: number;
  search?: string;
  vendorType?: string;
  isActive?: boolean;
}

export interface CreateVendorPayload {
  name: string;
  code?: string;
  vendorType: string;
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  pinCode: string;
  streetAddress: string;
  gstNumber?: string;
  panNumber: string;
  accountHolderName: string;
  bankAccountNumber: string;
  ifscCode: string;
  remarks?: string;
  isActive?: boolean;
}

export interface UpdateVendorPayload {
  name?: string;
  code?: string;
  vendorType?: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  city?: string;
  state?: string;
  pinCode?: string;
  streetAddress?: string;
  gstNumber?: string | null;
  panNumber?: string;
  accountHolderName?: string;
  bankAccountNumber?: string;
  ifscCode?: string;
  remarks?: string | null;
  isActive?: boolean;
}

export type AssetType = "PHYSICAL" | "DIGITAL";
export type AssetCondition =
  | "GOOD"
  | "OPERATIONAL"
  | "EXCELLENT"
  | "POOR"
  | "OLD_BUT_FUNCTIONAL"
  | "NON_FUNCTIONAL";
export type AssetStatus =
  | "AVAILABLE"
  | "ASSIGNED"
  | "UNDER_MAINTENANCE"
  | "DAMAGED"
  | "LOST"
  | "STOLEN"
  | "RETIRED"
  | "DISPOSED";
export type DepreciationFrequency = "YEARLY" | "MONTHLY" | "QUARTERLY";
export type DepreciationMethod = "STRAIGHT_LINE" | "WRITTEN_DOWN_VALUE";
export type AssignmentCondition =
  | "GOOD_WORKING"
  | "MINOR_WEAR"
  | "NEEDS_REPAIR"
  | "DAMAGED";
export type AssignmentStatus = "ISSUED" | "RETURNED";

export interface AssetItem {
  id: string;
  assetCode: string;
  assetTag: string;
  name: string;
  categoryId: string;
  subcategoryId?: string | null;
  assetType: AssetType;
  condition: AssetCondition;
  brand?: string | null;
  model?: string | null;
  serialNumber?: string | null;
  description?: string | null;
  photoUrl?: string | null;
  invoiceUrl?: string | null;
  purchaseDate?: string | null;
  quantity: number;
  invoiceNumber?: string | null;
  vendorId?: string | null;
  poNumber?: string | null;
  purchaseCost?: number | null;
  depreciationFrequency: DepreciationFrequency;
  depreciationMethod: DepreciationMethod;
  depreciationRate?: number | null;
  currentBookValue?: number | null;
  warrantyStartDate?: string | null;
  warrantyEndDate?: string | null;
  locationId: string;
  status: AssetStatus;
  isActive: boolean;
  isInsured: boolean;
  activeInsurancePolicy?: {
    id: string;
    insuranceCompany: string;
    policyNumber: string;
    policyType: InsurancePolicyType;
    startDate: string;
    endDate: string;
  } | null;
  assignedQuantity: number;
  availableQuantity: number;
  createdAt: string;
  updatedAt: string;
  category?: CategorySummary | null;
  subcategory?: { id: string; name: string; code: string; isActive: boolean } | null;
  vendor?: { id: string; name: string; code: string; vendorType: string } | null;
  location?: LocationSummary | null;
  assignments?: AssetAssignmentItem[];
}

export interface ListAssetsParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: AssetStatus;
  categoryId?: string;
  subcategoryId?: string;
  locationId?: string;
  vendorId?: string;
  isActive?: boolean;
}

export interface CreateAssetPayload {
  categoryId: string;
  subcategoryId?: string;
  assetCode?: string;
  assetTag?: string;
  name: string;
  assetType?: AssetType;
  condition?: AssetCondition;
  brand?: string;
  model?: string;
  serialNumber?: string;
  description?: string;
  purchaseDate?: string;
  quantity?: number;
  invoiceNumber?: string;
  vendorId?: string;
  poNumber?: string;
  purchaseCost?: number;
  depreciationFrequency?: DepreciationFrequency;
  depreciationMethod?: DepreciationMethod;
  depreciationRate?: number;
  warrantyStartDate?: string;
  warrantyEndDate?: string;
  locationId: string;
  status?: AssetStatus;
  isActive?: boolean;
  isInsured?: boolean;
}

export interface BulkAssetUploadError {
  row: number;
  name: string;
  message: string;
}

export interface BulkAssetUploadResult {
  totalRows: number;
  createdCount: number;
  failedCount: number;
  created: AssetItem[];
  errors: BulkAssetUploadError[];
}

export interface UpdateAssetPayload {
  categoryId?: string;
  subcategoryId?: string | null;
  assetCode?: string;
  assetTag?: string;
  name?: string;
  assetType?: AssetType;
  condition?: AssetCondition;
  brand?: string | null;
  model?: string | null;
  serialNumber?: string | null;
  description?: string | null;
  purchaseDate?: string | null;
  quantity?: number;
  invoiceNumber?: string | null;
  vendorId?: string | null;
  poNumber?: string | null;
  purchaseCost?: number | null;
  depreciationFrequency?: DepreciationFrequency;
  depreciationMethod?: DepreciationMethod;
  depreciationRate?: number | null;
  warrantyStartDate?: string | null;
  warrantyEndDate?: string | null;
  locationId?: string;
  status?: AssetStatus;
  isActive?: boolean;
  isInsured?: boolean;
}

export interface AssetAssignmentItem {
  id: string;
  assetId: string;
  employeeId: string;
  departmentId?: string | null;
  locationId?: string | null;
  assignedById?: string | null;
  assignedByName?: string | null;
  quantity: number;
  assignedDate: string;
  dueDate?: string | null;
  conditionAtAssignment: AssignmentCondition;
  remarks?: string | null;
  signatureUrl?: string | null;
  status: AssignmentStatus;
  returnedAt?: string | null;
  returnCondition?: AssignmentCondition | null;
  returnNote?: string | null;
  createdAt: string;
  updatedAt: string;
  asset?: {
    id: string;
    assetCode: string;
    assetTag: string;
    name: string;
    quantity: number;
    status: AssetStatus;
    photoUrl?: string | null;
    category?: { id: string; name: string } | null;
    subcategory?: { id: string; name: string; code: string } | null;
  };
  employee?: {
    id: string;
    name: string;
    designation?: string | null;
    phone?: string | null;
    email?: string | null;
  };
  department?: { id: string; name: string; code: string } | null;
  location?: { id: string; name: string; code: string } | null;
  assignedBy?: { id: string; fullName: string; email: string } | null;
}

export interface ListAssignmentsParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: AssignmentStatus;
  assetId?: string;
  employeeId?: string;
  departmentId?: string;
  locationId?: string;
}

export interface CreateAssignmentItemInput {
  assetId: string;
  quantity: number;
}

export interface CreateAssignmentPayload {
  items?: CreateAssignmentItemInput[];
  assetId?: string;
  employeeId: string;
  departmentId?: string;
  locationId?: string;
  assignedByName?: string;
  quantity?: number;
  assignedDate?: string;
  dueDate?: string;
  conditionAtAssignment?: AssignmentCondition;
  remarks?: string;
}

export interface BatchAssignmentResponse {
  assignments: AssetAssignmentItem[];
  count: number;
  totalUnits: number;
}

export interface ReturnAssignmentPayload {
  returnedAt?: string;
  returnCondition?: AssignmentCondition;
  returnNote?: string;
}

export interface DashboardSummary {
  totalAssets: number;
  registeredItems: number;
  activeAssets: number;
  availableAssets: number;
  assignedAssets: number;
  underMaintenance: number;
  damagedAssets: number;
  lostAssets: number;
  retiredAssets: number;
  totalPortfolioValue: number;
  totalPurchaseValue: number;
  masterCounts?: {
    categories: number;
    subcategories: number;
    locations: number;
    departments: number;
    employees: number;
    vendors: number;
  };
}

// ─── Insurance Management ────────────────────────────────────────────────────
export type InsurancePolicyType =
  | "ALL_RISK"
  | "FIRE_THEFT"
  | "ELECTRONIC_EQUIPMENT"
  | "THIRD_PARTY"
  | "COMPREHENSIVE"
  | "OTHER";

export type InsuranceStatus =
  | "ACTIVE"
  | "UPCOMING"
  | "EXPIRING_SOON"
  | "EXPIRED";

export interface InsuranceSummary {
  totalPolicies: number;
  activeCount: number;
  upcomingCount: number;
  expiringSoonCount: number;
  expiredCount: number;
  totalSumInsured: number;
  totalPremium: number;
}

export interface CoveredAssetRef {
  id: string;
  name: string;
  assetCode: string;
  assetTag: string;
  status: AssetStatus;
}

export interface InsurancePolicyItem {
  id: string;
  insuranceCompany: string;
  policyNumber: string;
  policyType: InsurancePolicyType;
  sumInsured: number;
  premium: number;
  startDate: string;
  endDate: string;
  documentUrl?: string | null;
  notes?: string | null;
  status: InsuranceStatus;
  assets: CoveredAssetRef[];
  coveredAssetCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ListInsuranceParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: InsuranceStatus;
  policyType?: InsurancePolicyType;
}

export interface CreateInsurancePayload {
  insuranceCompany: string;
  policyNumber: string;
  policyType?: InsurancePolicyType;
  sumInsured: number;
  premium: number;
  startDate: string;
  endDate: string;
  assetIds?: string[];
  notes?: string;
}

export interface UpdateInsurancePayload {
  insuranceCompany?: string;
  policyNumber?: string;
  policyType?: InsurancePolicyType;
  sumInsured?: number;
  premium?: number;
  startDate?: string;
  endDate?: string;
  assetIds?: string[];
  notes?: string | null;
}

// ─── Maintenance Management ──────────────────────────────────────────────────
export type MaintenanceType =
  | "PREVENTIVE"
  | "CORRECTIVE"
  | "BREAKDOWN"
  | "INSPECTION"
  | "CALIBRATION"
  | "OTHER";

export type MaintenancePriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type MaintenanceStatus =
  | "SCHEDULED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export type RepeatSchedule =
  | "NEVER"
  | "WEEKLY"
  | "MONTHLY"
  | "QUARTERLY"
  | "HALF_YEARLY"
  | "YEARLY";

export type ReminderBefore =
  | "NONE"
  | "SAME_DAY"
  | "ONE_DAY_BEFORE"
  | "THREE_DAYS_BEFORE"
  | "ONE_WEEK_BEFORE";

export interface MaintenanceSummary {
  scheduledCount: number;
  inProgressCount: number;
  completedCount: number;
  cancelledCount: number;
  totalCost: number;
}

export interface MaintenanceItem {
  id: string;
  assetId: string;
  type: MaintenanceType;
  priority: MaintenancePriority;
  title: string;
  description?: string | null;
  scheduledDate: string;
  repeatSchedule: RepeatSchedule;
  reminderBefore: ReminderBefore;
  technicianVendor?: string | null;
  vendorId?: string | null;
  referenceUrl?: string | null;
  invoiceUrl?: string | null;
  cost?: number | null;
  notes?: string | null;
  status: MaintenanceStatus;
  startedAt?: string | null;
  completedAt?: string | null;
  asset?: {
    id: string;
    name: string;
    assetCode: string;
    assetTag: string;
    status: AssetStatus;
    location?: { id: string; name: string; code: string } | null;
  };
  vendor?: {
    id: string;
    name: string;
    code: string;
    phone: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface ListMaintenancesParams {
  page?: number;
  pageSize?: number;
  search?: string;
  tab?: "active" | "history";
  status?: MaintenanceStatus;
  type?: MaintenanceType;
  priority?: MaintenancePriority;
  assetId?: string;
}

export interface CreateMaintenancePayload {
  assetId: string;
  type?: MaintenanceType;
  priority?: MaintenancePriority;
  title: string;
  description?: string;
  scheduledDate: string;
  repeatSchedule?: RepeatSchedule;
  reminderBefore?: ReminderBefore;
  technicianVendor?: string;
  vendorId?: string;
  cost?: number;
  notes?: string;
  status?: MaintenanceStatus;
}

export interface UpdateMaintenancePayload {
  assetId?: string;
  type?: MaintenanceType;
  priority?: MaintenancePriority;
  title?: string;
  description?: string | null;
  scheduledDate?: string;
  repeatSchedule?: RepeatSchedule;
  reminderBefore?: ReminderBefore;
  technicianVendor?: string | null;
  vendorId?: string | null;
  cost?: number | null;
  notes?: string | null;
  status?: MaintenanceStatus;
}

export interface UpdateMaintenanceStatusPayload {
  status: MaintenanceStatus;
  cost?: number;
  notes?: string;
}

export interface MaintenanceStatusResult {
  maintenance: MaintenanceItem;
  nextScheduled: MaintenanceItem | null;
}

// ─── AMC / CAMC Contracts ────────────────────────────────────────────────────
export type AmcContractType = "AMC" | "CAMC";
export type AmcContractStatus = "ACTIVE" | "DRAFT" | "EXPIRED" | "RENEWED";
export type ServiceFrequency =
  | "MONTHLY"
  | "QUARTERLY"
  | "HALF_YEARLY"
  | "YEARLY";
export type PaymentFrequency =
  | "ONE_TIME"
  | "MONTHLY"
  | "QUARTERLY"
  | "HALF_YEARLY"
  | "YEARLY";
export type CoverageScope = "LABOUR" | "SPARE_PARTS" | "SERVICING" | "REPAIRS";

export interface AmcContractItem {
  id: string;
  title: string;
  contractNumber: string;
  creationDate: string;
  contractType: AmcContractType;
  status: AmcContractStatus;
  vendorId?: string | null;
  vendorName?: string | null;
  contactPerson?: string | null;
  contactPhone?: string | null;
  vendorAddress?: string | null;
  gstNumber?: string | null;
  vendor?: {
    id: string;
    name: string;
    code: string;
    contactPerson: string;
    phone: string;
    gstNumber: string;
  } | null;
  startDate: string;
  endDate: string;
  numberOfVisits?: number | null;
  serviceFrequency: ServiceFrequency;
  amount?: number | null;
  paymentFrequency: PaymentFrequency;
  paymentTerms?: string | null;
  coverageScope: CoverageScope[];
  documentUrl?: string | null;
  remarks?: string | null;
  assets: CoveredAssetRef[];
  coveredAssetCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ListAmcContractsParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: AmcContractStatus;
  contractType?: AmcContractType;
  vendorId?: string;
}

export interface CreateAmcContractPayload {
  title: string;
  contractNumber: string;
  creationDate?: string;
  contractType?: AmcContractType;
  status?: AmcContractStatus;
  vendorId?: string;
  vendorName?: string;
  contactPerson?: string;
  contactPhone?: string;
  vendorAddress?: string;
  gstNumber?: string;
  startDate: string;
  endDate: string;
  numberOfVisits?: number;
  serviceFrequency?: ServiceFrequency;
  amount?: number;
  paymentFrequency?: PaymentFrequency;
  paymentTerms?: string;
  assetIds?: string[];
  coverageScope?: CoverageScope[];
  remarks?: string;
}

export interface UpdateAmcContractPayload {
  title?: string;
  contractNumber?: string;
  creationDate?: string;
  contractType?: AmcContractType;
  status?: AmcContractStatus;
  vendorId?: string | null;
  vendorName?: string | null;
  contactPerson?: string | null;
  contactPhone?: string | null;
  vendorAddress?: string | null;
  gstNumber?: string | null;
  startDate?: string;
  endDate?: string;
  numberOfVisits?: number | null;
  serviceFrequency?: ServiceFrequency;
  amount?: number | null;
  paymentFrequency?: PaymentFrequency;
  paymentTerms?: string | null;
  assetIds?: string[];
  coverageScope?: CoverageScope[];
  remarks?: string | null;
}

export interface SummaryListResponse<T, S> extends ApiSuccessResponse<T[]> {
  summary: S;
}

// ─── Review Schedules ────────────────────────────────────────────────────────
export type ReviewType =
  | "ROUTINE_REVIEW"
  | "ANNUAL_AUDIT"
  | "QUARTERLY_CHECK"
  | "PHYSICAL_VERIFICATION"
  | "COMPLIANCE_AUDIT"
  | "CONDITION_ASSESSMENT"
  | "OTHER";

export type ReviewStatus =
  | "SCHEDULED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export type AuditOutcome =
  | "PASSED"
  | "NEEDS_MAINTENANCE"
  | "DAMAGED"
  | "MISSING";

export interface ReviewSummary {
  total: number;
  scheduledCount: number;
  inProgressCount: number;
  completedCount: number;
  cancelledCount: number;
}

export interface ReviewScheduleItem {
  id: string;
  reviewCode: string;
  title: string;
  reviewType: ReviewType;
  status: ReviewStatus;
  categoryId: string;
  subcategoryId?: string | null;
  assetId: string;
  locationId: string;
  building?: string | null;
  floor?: string | null;
  room?: string | null;
  startDate: string;
  endDate: string;
  createdDate: string;
  createdById?: string | null;
  createdByName?: string | null;
  reviewerId?: string | null;
  auditorName?: string | null;
  attachmentUrl?: string | null;
  instructions?: string | null;
  auditOutcome?: AuditOutcome | null;
  findings?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  category?: { id: string; name: string; code?: string | null } | null;
  subcategory?: { id: string; name: string; code: string } | null;
  asset?: {
    id: string;
    name: string;
    assetCode: string;
    assetTag: string;
    status: AssetStatus;
    photoUrl?: string | null;
  } | null;
  location?: { id: string; name: string; code: string } | null;
  reviewer?: {
    id: string;
    name: string;
    designation?: string | null;
    email?: string | null;
  } | null;
  createdBy?: { id: string; fullName: string; email?: string } | null;
}

export interface ListReviewSchedulesParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: ReviewStatus;
  reviewType?: ReviewType;
  categoryId?: string;
  subcategoryId?: string;
  locationId?: string;
  assetId?: string;
}

export interface CreateReviewSchedulePayload {
  reviewCode?: string;
  title: string;
  reviewType?: ReviewType;
  status?: ReviewStatus;
  categoryId: string;
  subcategoryId?: string;
  assetId: string;
  locationId: string;
  building?: string;
  floor?: string;
  room?: string;
  startDate: string;
  endDate: string;
  createdDate?: string;
  createdByName?: string;
  reviewerId?: string;
  auditorName?: string;
  instructions?: string;
}

export interface UpdateReviewSchedulePayload {
  reviewCode?: string;
  title?: string;
  reviewType?: ReviewType;
  status?: ReviewStatus;
  categoryId?: string;
  subcategoryId?: string | null;
  assetId?: string;
  locationId?: string;
  building?: string | null;
  floor?: string | null;
  room?: string | null;
  startDate?: string;
  endDate?: string;
  createdByName?: string | null;
  reviewerId?: string | null;
  auditorName?: string | null;
  instructions?: string | null;
  auditOutcome?: AuditOutcome | null;
  findings?: string | null;
}

export interface UpdateReviewStatusPayload {
  status: ReviewStatus;
  auditOutcome?: AuditOutcome;
  findings?: string;
  auditorName?: string;
}

// ─── Reports ─────────────────────────────────────────────────────────────────
export type AssignedReportStatusFilter =
  | "ALL"
  | "ISSUED"
  | "OVERDUE"
  | "RETURNED";

export interface AssignedReportItem extends AssetAssignmentItem {
  isOverdue: boolean;
  reportStatus: "ISSUED" | "OVERDUE" | "RETURNED";
}

export interface AssignedReportEmployeeGroup {
  employee: {
    id: string;
    name: string;
    designation?: string | null;
    phone?: string | null;
    email?: string | null;
  };
  department?: { id: string; name: string; code: string } | null;
  totalAssets: number;
  currentlyIssued: number;
  overdue: number;
  returned: number;
  assignments: AssignedReportItem[];
}

export interface AssignedReportSummary {
  total: number;
  issued: number;
  overdue: number;
  returned: number;
  totalAssignmentsCount: number;
  employeesCount: number;
}

export interface AssignedReportParams {
  page?: number;
  pageSize?: number;
  view?: "all" | "by-employee";
  status?: AssignedReportStatusFilter;
  search?: string;
  employeeId?: string;
  departmentId?: string;
  locationId?: string;
}

export interface LocationReportRow {
  locationId: string;
  name: string;
  code: string;
  isActive: boolean;
  assetCount: number;
  total: number;
  assigned: number;
  available: number;
  maintenance: number;
}

export interface LocationReportGrandSummary {
  totalStock: number;
  hubsTracked: number;
  assigned: number;
  available: number;
  maintenance: number;
  assignedPercent: number;
  availablePercent: number;
  maintenancePercent: number;
}

export interface LocationReportParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: AssetStatus;
  categoryId?: string;
}

export interface ReviewAuditSummary {
  totalAudits: number;
  completed: number;
  pending: number;
  maintenance: number;
}

export interface ReviewAuditReportParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: ReviewStatus;
  reviewType?: ReviewType;
  auditOutcome?: AuditOutcome;
  locationId?: string;
  categoryId?: string;
  startDate?: string;
  endDate?: string;
}
