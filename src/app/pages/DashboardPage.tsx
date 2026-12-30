import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  IdCard,
  RefreshCw,
  SearchX,
  Shapes,
  Store,
  Wallet,
  Wrench,
} from "lucide-react";
import { assetApi, assignmentApi, dashboardApi } from "@/lib/api-services";
import type { DashboardSummary } from "@/lib/types";
import { Shimmer } from "@/app/components/ui/shimmer";
import { cn } from "@/lib/utils";

const INITIAL_SUMMARY: DashboardSummary = {
  totalAssets: 0,
  registeredItems: 0,
  activeAssets: 0,
  availableAssets: 0,
  assignedAssets: 0,
  underMaintenance: 0,
  damagedAssets: 0,
  lostAssets: 0,
  retiredAssets: 0,
  totalPortfolioValue: 0,
  totalPurchaseValue: 0,
};

function computeFallbackSummary(
  assets: Awaited<ReturnType<typeof assetApi.list>>["data"],
  assignments: Awaited<ReturnType<typeof assignmentApi.list>>["data"]
): DashboardSummary {
  const issuedByAsset = new Map<string, number>();
  let totalAssigned = 0;
  for (const row of assignments || []) {
    const qty = Number(row.quantity) || 0;
    totalAssigned += qty;
    issuedByAsset.set(row.assetId, (issuedByAsset.get(row.assetId) || 0) + qty);
  }

  let totalAssets = 0;
  let activeAssets = 0;
  let availableAssets = 0;
  let underMaintenance = 0;
  let damagedAssets = 0;
  let lostAssets = 0;
  let retiredAssets = 0;
  let totalPortfolioValue = 0;
  let totalPurchaseValue = 0;

  for (const asset of assets || []) {
    const qty = Number(asset.quantity) || 0;
    const issued = issuedByAsset.get(asset.id) || asset.assignedQuantity || 0;
    const avail = Math.max(0, qty - issued);

    totalAssets += qty;
    if (asset.isActive) activeAssets += qty;

    if (asset.status === "UNDER_MAINTENANCE") underMaintenance += qty;
    else if (asset.status === "DAMAGED") damagedAssets += qty;
    else if (asset.status === "LOST") lostAssets += qty;
    else if (asset.status === "RETIRED") retiredAssets += qty;
    else if (asset.isActive) availableAssets += avail;

    totalPurchaseValue += Number(asset.purchaseCost ?? 0);
    totalPortfolioValue += Number(
      asset.currentBookValue ?? asset.purchaseCost ?? 0
    );
  }

  return {
    totalAssets,
    registeredItems: (assets || []).length,
    activeAssets,
    availableAssets,
    assignedAssets: totalAssigned,
    underMaintenance,
    damagedAssets,
    lostAssets,
    retiredAssets,
    totalPortfolioValue: Number(totalPortfolioValue.toFixed(2)),
    totalPurchaseValue: Number(totalPurchaseValue.toFixed(2)),
  };
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary>(INITIAL_SUMMARY);
  const [loading, setLoading] = useState(true);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await dashboardApi.getSummary();
      if (res.data) {
        setSummary(res.data);
        return;
      }
    } catch {
      // Fallback if backend server hasn't restarted yet with /api/dashboard/v1/summary
      try {
        const [assetsRes, assignRes] = await Promise.allSettled([
          assetApi.list({ page: 1, pageSize: 100 }),
          assignmentApi.list({ page: 1, pageSize: 100, status: "ISSUED" }),
        ]);
        const assets = assetsRes.status === "fulfilled" ? assetsRes.value.data : [];
        const assigns = assignRes.status === "fulfilled" ? assignRes.value.data : [];
        setSummary(computeFallbackSummary(assets, assigns));
      } catch {
        // leave previous summary
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const cards = [
    {
      label: "Total Assets",
      value: summary.totalAssets.toLocaleString("en-IN"),
      valueClass: "text-sky-500",
      icon: Archive,
      iconClass: "text-sky-500",
      to: "/assets",
    },
    {
      label: "Active Assets",
      value: summary.activeAssets.toLocaleString("en-IN"),
      valueClass: "text-emerald-600",
      icon: CheckCircle2,
      iconClass: "text-emerald-600",
      to: "/assets",
    },
    {
      label: "Available Assets",
      value: summary.availableAssets.toLocaleString("en-IN"),
      valueClass: "text-teal-600",
      icon: Store,
      iconClass: "text-teal-600",
      to: "/assets",
    },
    {
      label: "Assigned Assets",
      value: summary.assignedAssets.toLocaleString("en-IN"),
      valueClass: "text-indigo-700",
      icon: IdCard,
      iconClass: "text-indigo-700",
      to: "/assign-asset",
    },
    {
      label: "Under Maintenance",
      value: summary.underMaintenance.toLocaleString("en-IN"),
      valueClass: "text-amber-500",
      icon: Wrench,
      iconClass: "text-amber-500",
      to: "/maintenance",
    },
    {
      label: "Damaged Assets",
      value: summary.damagedAssets.toLocaleString("en-IN"),
      valueClass: "text-rose-500",
      icon: AlertTriangle,
      iconClass: "text-rose-500",
      to: "/assets",
    },
    {
      label: "Lost / Missing",
      value: summary.lostAssets.toLocaleString("en-IN"),
      valueClass: "text-purple-600",
      icon: SearchX,
      iconClass: "text-purple-600",
      to: "/assets",
    },
    {
      label: "Registered Items",
      value: `${summary.registeredItems.toLocaleString("en-IN")} Items`,
      valueClass: "text-slate-500",
      icon: Shapes,
      iconClass: "text-slate-500",
      to: "/assets",
    },
  ];

  const formattedValuation = summary.totalPortfolioValue.toLocaleString(
    "en-IN",
    {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }
  );

  return (
    <div className="space-y-6">
      {/* Inventory Valuation Card */}
      <div className="rounded-2xl bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 p-6 text-white shadow-lg shadow-primary-900/20 relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/15 flex items-center justify-center shrink-0">
              <Wallet size={21} className="text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-white">
                INVENTORY VALUATION
              </p>
              <p className="text-xs text-white/85 mt-0.5 truncate">
                Current book value across {summary.totalAssets.toLocaleString("en-IN")} assets
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadSummary}
              disabled={loading}
              className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 border border-white/15 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60"
              title="Refresh valuation"
              aria-label="Refresh valuation"
            >
              <RefreshCw size={14} className={cn(loading && "animate-spin")} />
            </button>
            <span className="px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[10px] font-bold uppercase tracking-wider text-white">
              READ-ONLY
            </span>
          </div>
        </div>

        <div className="relative z-10 mt-6">
          {loading && summary.totalAssets === 0 ? (
            <div className="shimmer-dark h-10 w-44 rounded-xl" />
          ) : (
            <p className="text-3xl sm:text-4xl font-bold tracking-tight">
              ₹{formattedValuation}
            </p>
          )}
          <p className="text-xs text-white/80 mt-1.5">
            Portfolio value &bull; Live valuation
          </p>
        </div>
      </div>

      {/* Assets Overview */}
      <div>
        <h2 className="text-lg font-bold text-[#0f172a] mb-4">
          Assets Overview
        </h2>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {cards.map((card) => (
            <button
              key={card.label}
              type="button"
              onClick={() => navigate(card.to)}
              className="text-left p-4 sm:p-5 rounded-2xl bg-white border border-[#e9ecef] shadow-xs hover:shadow-md hover:border-primary-200 transition-all cursor-pointer flex flex-col justify-between min-h-[116px] sm:min-h-[126px]"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs sm:text-[13px] font-medium text-[#495057] leading-snug">
                  {card.label}
                </span>
                <card.icon
                  size={18}
                  className={cn("shrink-0", card.iconClass)}
                />
              </div>
              {loading && summary.totalAssets === 0 ? (
                <Shimmer className="h-7 w-20 mt-4 rounded-lg" />
              ) : (
                <p
                  className={cn(
                    "text-xl sm:text-2xl font-bold tracking-tight mt-4",
                    card.valueClass
                  )}
                >
                  {card.value}
                </p>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

