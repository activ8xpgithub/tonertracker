import type { ReactNode } from "react";
import { useNavigate } from "react-router";
import { ChevronLeft } from "lucide-react";
import { glassCardElevated } from "@/react-app/lib/utils";

interface PageLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
  icon: ReactNode;
  backTo?: string;
  backLabel?: string;
  onBack?: () => void;
  headerRight?: ReactNode;
  wide?: boolean;
}

export default function PageLayout({
  children, title, subtitle, icon, backTo = "/", backLabel = "Home", onBack, headerRight, wide = false,
}: PageLayoutProps) {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="fixed inset-0 bg-black">
        <div className="absolute inset-0 bg-gradient-to-br from-gray-950/50 via-black to-gray-950/30" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(90,0,30,0.08),transparent_60%)]" />
      </div>
      <div className={`relative z-10 container mx-auto px-4 py-8 ${wide ? "max-w-7xl" : "max-w-4xl"}`}>
        <div className="mb-8">
          <button
            onClick={onBack || (() => navigate(backTo))}
            className="mb-6 px-6 py-4 rounded-2xl backdrop-blur-xl hover:bg-white/10 active:scale-95 transition-all flex items-center gap-3"
            style={{ background: "rgba(255, 255, 255, 0.04)", border: "1px solid rgba(255, 255, 255, 0.1)" }}
          >
            <ChevronLeft className="w-7 h-7 text-white/70" />
            <span className="text-lg font-medium text-white/70">{backLabel}</span>
          </button>
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl backdrop-blur-2xl" style={glassCardElevated}>
              {icon}
            </div>
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-white">{title}</h1>
              {subtitle && <p className="text-white/60">{subtitle}</p>}
            </div>
            {headerRight}
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
