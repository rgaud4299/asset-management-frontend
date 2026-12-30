import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router";
import { Toaster } from "sonner";
import { Loader2 } from "lucide-react";
import { useIsMobile } from "@/lib/hooks/use-mobile";
import { useAuth } from "@/lib/auth-context";
import { Sidebar, Header, MobileBottomNav } from "@/app/components/layout";
import { AuthPage } from "@/app/components/auth";
import { ThemeCustomizer } from "@/app/components/ui/theme-customizer";
import { PageShimmer } from "@/app/components/ui/shimmer";
import { ConnectionStatusModal } from "@/app/components/ui/connection-status-modal";

const DashboardPage = lazy(() => import("@/app/pages/DashboardPage"));
const CategoriesPage = lazy(() => import("@/app/pages/CategoriesPage"));
const SubcategoriesPage = lazy(() => import("@/app/pages/SubcategoriesPage"));
const LocationsPage = lazy(() => import("@/app/pages/LocationsPage"));
const DepartmentsPage = lazy(() => import("@/app/pages/DepartmentsPage"));
const EmployeesPage = lazy(() => import("@/app/pages/EmployeesPage"));
const VendorsPage = lazy(() => import("@/app/pages/VendorsPage"));
const AssetsPage = lazy(() => import("@/app/pages/AssetsPage"));
const AssignAssetPage = lazy(() => import("@/app/pages/AssignAssetPage"));
const InsurancePage = lazy(() => import("@/app/pages/InsurancePage"));
const MaintenancePage = lazy(() => import("@/app/pages/MaintenancePage"));
const AmcContractsPage = lazy(() => import("@/app/pages/AmcContractsPage"));
const ReviewSchedulesPage = lazy(() => import("@/app/pages/ReviewSchedulesPage"));
const AssetAssignedReportPage = lazy(() => import("@/app/pages/AssetAssignedReportPage"));
const LocationWiseReportPage = lazy(() => import("@/app/pages/LocationWiseReportPage"));
const ReviewAuditReportPage = lazy(() => import("@/app/pages/ReviewAuditReportPage"));
const NotificationsPage = lazy(() => import("@/app/pages/NotificationsPage"));
const ProfilePage = lazy(() => import("@/app/pages/ProfilePage"));
const SettingsPage = lazy(() => import("@/app/pages/SettingsPage"));

function PageLoader() {
  const { pathname } = useLocation();
  return <PageShimmer pathname={pathname} />;
}

function ProtectedShell() {
  const { unreadCount, logout } = useAuth();
  const isMobile = useIsMobile();
  const [isSidebarOpen, setIsSidebarOpen] = useState(!isMobile);

  useEffect(() => {
    setIsSidebarOpen(!isMobile);
  }, [isMobile]);

  return (
    <div className="flex h-screen h-[100dvh] bg-[#f8f9fa] font-sans text-[#212529] overflow-hidden app-shell">
      <ThemeCustomizer onLogout={() => logout(true)} />

      <Sidebar
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
        isMobile={isMobile}
        onLogout={() => logout(true)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <Header
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
        />

        <main
          id="main-content-area"
          className="flex-1 overflow-y-auto overscroll-contain p-4 md:p-6 lg:p-8 pb-24 md:pb-8"
          style={{ WebkitOverflowScrolling: "touch", scrollbarGutter: "stable" } as React.CSSProperties}
        >
          <div className="max-w-[1600px] mx-auto w-full">
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>

      {isMobile && <MobileBottomNav unreadCount={unreadCount} />}
    </div>
  );
}

export default function App() {
  const { isAuthenticated, isBootstrapping } = useAuth();

  if (isBootstrapping) {
    return (
      <>
        <Toaster position="top-right" richColors />
        <ConnectionStatusModal />
        <div className="flex h-dvh items-center justify-center bg-[#f8f9fa]">
          <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
        </div>
      </>
    );
  }

  return (
    <>
      <Toaster position="top-right" richColors />
      <ConnectionStatusModal />
      <Routes>
        <Route
          path="/login"
          element={isAuthenticated ? <Navigate to="/" replace /> : <AuthPage />}
        />
        <Route path="/signup" element={<Navigate to="/login" replace />} />

        <Route
          element={
            isAuthenticated ? (
              <ProtectedShell />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        >
          <Route path="/" element={<DashboardPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/subcategories" element={<SubcategoriesPage />} />
          <Route path="/locations" element={<LocationsPage />} />
          <Route path="/departments" element={<DepartmentsPage />} />
          <Route path="/employees" element={<EmployeesPage />} />
          <Route path="/vendors" element={<VendorsPage />} />
          <Route path="/assets" element={<AssetsPage />} />
          <Route path="/assign-asset" element={<AssignAssetPage />} />
          <Route path="/insurance-master" element={<InsurancePage />} />
          <Route path="/maintenance" element={<MaintenancePage />} />
          <Route path="/amc-contracts" element={<AmcContractsPage />} />
          <Route path="/review-schedule" element={<ReviewSchedulesPage />} />
          <Route path="/reports/asset-assigned" element={<AssetAssignedReportPage />} />
          <Route path="/reports/location-wise" element={<LocationWiseReportPage />} />
          <Route path="/reports/review-audit" element={<ReviewAuditReportPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </>
  );
}
