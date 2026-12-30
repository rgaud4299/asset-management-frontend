import { useNavigate } from "react-router";
import type { LucideIcon } from "lucide-react";
import { ArrowLeft, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModulePlaceholderPageProps {
  title: string;
  section: string;
  description: string;
  icon: LucideIcon;
  iconClassName?: string;
}

export default function ModulePlaceholderPage({
  title,
  section,
  description,
  icon: Icon,
  iconClassName,
}: ModulePlaceholderPageProps) {
  const navigate = useNavigate();

  return (
    <div className="bg-white border border-[#e9ecef] rounded-2xl shadow-xs p-10 md:p-14 flex flex-col items-center justify-center text-center min-h-[420px]">
      <div
        className={cn(
          "w-16 h-16 rounded-2xl flex items-center justify-center mb-5 bg-primary-50 text-primary-600",
          iconClassName
        )}
      >
        <Icon size={30} />
      </div>

      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-bold uppercase tracking-wider mb-3">
        <Clock size={12} /> Coming Soon
      </span>

      <p className="text-xs font-semibold uppercase tracking-widest text-[#adb5bd] mb-1">
        {section}
      </p>
      <h2 className="text-2xl font-bold text-[#212529] tracking-tight">
        {title}
      </h2>
      <p className="text-sm text-[#6c757d] mt-2 max-w-md leading-relaxed">
        {description}
      </p>

      <button
        type="button"
        onClick={() => navigate("/")}
        className="mt-6 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#e9ecef] text-sm font-semibold text-[#495057] hover:bg-slate-50 transition-colors cursor-pointer"
      >
        <ArrowLeft size={15} /> Back to Dashboard
      </button>
    </div>
  );
}
