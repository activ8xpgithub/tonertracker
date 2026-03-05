import { PackagePlus, PackageMinus, BarChart3, BarChart2, Settings, History, Maximize, Minimize, Search, X, Scan, ClipboardList } from "lucide-react";
import { useNavigate } from "react-router";
import { useState, useEffect } from "react";
import { useInventory } from "@/react-app/hooks/useInventory";
import { useCopiers } from "@/react-app/hooks/useCopiers";
import { modelsMatch } from "@/react-app/lib/utils";

const NAV_ITEMS = [
  { path: "/check-in", icon: PackagePlus, label: "Check In", desc: "Add toner to inventory" },
  { path: "/mass-scan", icon: Scan, label: "Mass Scan", desc: "Bulk barcode check-in" },
  { path: "/work-orders", icon: ClipboardList, label: "Work Orders", desc: "Service calls & repairs" },
  { path: "/check-out", icon: PackageMinus, label: "Check Out", desc: "Remove for installation" },
  { path: "/overview", icon: BarChart3, label: "Device Overview", desc: "Stock levels & alerts" },
  { path: "/stock-levels", icon: BarChart2, label: "Stock Levels", desc: "Visual inventory bars" },
  { path: "/activity", icon: History, label: "Activity", desc: "Recent transactions" },
] as const;

const CMYK = [
  { border: "rgba(0,200,255,0.25)", shadow: "rgba(0,200,255,0.12)", bg: "rgba(0,200,255,0.04)", accent: "text-cyan-400" },
  { border: "rgba(236,72,153,0.25)", shadow: "rgba(236,72,153,0.12)", bg: "rgba(236,72,153,0.04)", accent: "text-pink-400" },
  { border: "rgba(250,204,21,0.25)", shadow: "rgba(250,204,21,0.12)", bg: "rgba(250,204,21,0.04)", accent: "text-yellow-400" },
  { border: "rgba(180,180,180,0.2)", shadow: "rgba(180,180,180,0.08)", bg: "rgba(180,180,180,0.03)", accent: "text-gray-400" },
  { border: "rgba(34,211,153,0.25)", shadow: "rgba(34,211,153,0.12)", bg: "rgba(34,211,153,0.04)", accent: "text-emerald-400" },
];

export default function Home() {
  const navigate = useNavigate();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [phase, setPhase] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const { inventory } = useInventory();
  const { copiers } = useCopiers();

  useEffect(() => {
    const interval = setInterval(() => setPhase((p) => (p + 1) % 5), 4000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = () => {
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col items-center justify-center p-6">
      {/* Black background with subtle CMYK corner glows that shift */}
      <div className="fixed inset-0 bg-black">
        <div className="absolute inset-0 transition-all duration-3000 ease-in-out" style={{
          background: [
            `radial-gradient(ellipse at 15% 15%, rgba(0,200,255,${phase === 0 ? 0.07 : 0.015}) 0%, transparent 50%)`,
            `radial-gradient(ellipse at 85% 15%, rgba(236,72,153,${phase === 1 ? 0.07 : 0.015}) 0%, transparent 50%)`,
            `radial-gradient(ellipse at 85% 85%, rgba(250,204,21,${phase === 2 ? 0.07 : 0.015}) 0%, transparent 50%)`,
            `radial-gradient(ellipse at 15% 85%, rgba(120,120,120,${phase === 3 ? 0.07 : 0.015}) 0%, transparent 50%)`,
          ].join(", "),
        }} />
      </div>

      <div className="relative z-10 w-full max-w-2xl">
        {/* Fullscreen */}
        <div className="fixed top-8 left-8">
          <button onClick={toggleFullscreen}
            className="p-6 rounded-2xl backdrop-blur-xl hover:bg-white/5 active:scale-95 transition-all group"
            style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
            {isFullscreen
              ? <Minimize className="w-10 h-10 text-white/40 group-hover:text-white/70 transition-all" />
              : <Maximize className="w-10 h-10 text-white/40 group-hover:text-white/70 transition-all" />}
          </button>
        </div>

        {/* Settings */}
        <div className="fixed top-8 right-8">
          <button onClick={() => navigate("/settings")}
            className="p-6 rounded-2xl backdrop-blur-xl hover:bg-white/5 active:scale-95 transition-all group"
            style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <Settings className="w-10 h-10 text-white/40 group-hover:text-white/70 transition-all duration-300" />
          </button>
        </div>

        {/* Logo */}
        <div className="text-center mb-16">
          <div className="relative inline-flex mb-8">
            <div className="absolute -inset-3 rounded-full cmyk-ring opacity-60" />
            <div className="absolute -inset-1 rounded-full bg-gradient-to-br from-cyan-500/20 via-pink-500/20 to-yellow-500/20 blur-xl cmyk-pulse-glow" />
            <div className="relative rounded-full overflow-hidden border-2 border-white/10"
              style={{ boxShadow: "0 0 60px rgba(0,200,255,0.15), 0 0 120px rgba(236,72,153,0.1), 0 20px 60px rgba(0,0,0,0.6)" }}>
              <img src="/wolf-logo.png" alt="TonerTrack" className="w-64 h-64 object-cover" />
            </div>
          </div>
          <h1 className="text-6xl font-black mb-3 cmyk-title" style={{ letterSpacing: "-0.03em" }}>
            TonerTrack
          </h1>
          <p className="text-white/30 text-lg tracking-widest uppercase" style={{ letterSpacing: "0.2em" }}>Prescott Technology Inventory System</p>
        </div>

        {/* Animations */}
        <style>{`
          .cmyk-ring {
            background: conic-gradient(from 0deg, #00c8ff, #ec4899, #facc15, #ffffff, #00c8ff);
            animation: cmyk-spin 8s linear infinite;
            filter: blur(12px);
          }
          @keyframes cmyk-spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
          .cmyk-pulse-glow { animation: cmyk-pulse 3s ease-in-out infinite; }
          @keyframes cmyk-pulse { 0%, 100% { opacity: 0.3; transform: scale(1); } 50% { opacity: 0.6; transform: scale(1.05); } }
          .cmyk-title {
            background: linear-gradient(90deg, #00c8ff, #ec4899, #facc15, #ffffff, #00c8ff, #ec4899, #facc15, #ffffff);
            background-size: 200% 100%;
            -webkit-background-clip: text; background-clip: text;
            -webkit-text-fill-color: transparent;
            animation: cmyk-flow 6s linear infinite;
          }
          @keyframes cmyk-flow { 0% { background-position: 100% 0; } 100% { background-position: -100% 0; } }
        `}</style>

        {/* Search */}
        <div className="mb-8 relative">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search toner, devices, barcodes, serial numbers..."
              className="w-full pl-12 pr-12 py-4 rounded-2xl backdrop-blur-2xl text-white text-lg placeholder-white/20 focus:outline-none transition-all"
              style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", boxShadow: "0 4px 24px rgba(0,0,0,0.3)" }}
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-4 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-white/10 transition-all">
                <X className="w-5 h-5 text-white/30" />
              </button>
            )}
          </div>

          {searchQuery.trim().length >= 2 && (() => {
            const q = searchQuery.toLowerCase().trim();
            const tonerResults = inventory.filter((i) =>
              i.color.toLowerCase().includes(q) ||
              i.modelCompatibility.toLowerCase().includes(q) ||
              (i.partNumber || "").toLowerCase().includes(q) ||
              (i.barcode || "").toLowerCase().includes(q) ||
              (i.barcode2 || "").toLowerCase().includes(q) ||
              copiers.some((c) => modelsMatch(c.model, i.modelCompatibility) && (c.manufacturer || "").toLowerCase().includes(q))
            );
            const deviceResults = copiers.filter((c) =>
              c.name.toLowerCase().includes(q) ||
              c.model.toLowerCase().includes(q) ||
              (c.manufacturer || "").toLowerCase().includes(q) ||
              (c.ipAddress || "").toLowerCase().includes(q) ||
              (c.serialNumber || "").toLowerCase().includes(q) ||
              (c.assetNumber || "").toLowerCase().includes(q) ||
              (c.building || "").toLowerCase().includes(q) ||
              (c.room || "").toLowerCase().includes(q)
            );

            if (!tonerResults.length && !deviceResults.length) {
              return (
                <div className="mt-3 rounded-2xl backdrop-blur-2xl p-6 text-center" style={{ background: "rgba(0,0,0,0.6)", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <p className="text-white/30">No results for "{searchQuery}"</p>
                </div>
              );
            }

            return (
              <div className="mt-3 rounded-2xl backdrop-blur-2xl overflow-hidden max-h-[50vh] overflow-y-auto" style={{ background: "rgba(0,0,0,0.6)", border: "1px solid rgba(255,255,255,0.08)" }}>
                {deviceResults.length > 0 && (
                  <>
                    <div className="px-4 py-2 border-b border-white/5" style={{ background: "rgba(255,255,255,0.03)" }}>
                      <span className="text-xs font-semibold text-white/40 uppercase tracking-wider">Devices ({deviceResults.length})</span>
                    </div>
                    {deviceResults.map((c) => (
                      <button key={`d-${c.id}`} onClick={() => { navigate(`/device/${c.id}`); setSearchQuery(""); }}
                        className={`w-full text-left px-4 py-3 border-b border-white/5 last:border-0 hover:bg-white/5 transition-all ${c.isActive === false ? "opacity-40" : ""}`}>
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-sm font-medium text-white">{c.name}</span>
                            <span className="text-xs text-white/35 ml-2">{c.manufacturer ? `${c.manufacturer} ` : ""}{c.model}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {c.isActive === false && <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/30 font-semibold">Inactive</span>}
                            {c.openWorkOrders > 0 && <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold">WO</span>}
                            <span className={`text-xs px-2 py-0.5 rounded-full ${c.isColor ? "bg-cyan-500/15 text-cyan-400" : "bg-gray-500/15 text-gray-400"}`}>{c.isColor ? "Color" : "B&W"}</span>
                          </div>
                        </div>
                        {(c.ipAddress || c.serialNumber || c.assetNumber) && (
                          <div className="text-xs text-white/20 mt-0.5">
                            {c.ipAddress && <span className="mr-3">{c.ipAddress}</span>}
                            {c.serialNumber && <span className="mr-3">SN: {c.serialNumber}</span>}
                            {c.assetNumber && <span>Asset: {c.assetNumber}</span>}
                          </div>
                        )}
                      </button>
                    ))}
                  </>
                )}
                {tonerResults.length > 0 && (
                  <>
                    <div className="px-4 py-2 border-b border-white/5" style={{ background: "rgba(255,255,255,0.03)" }}>
                      <span className="text-xs font-semibold text-white/40 uppercase tracking-wider">Toner ({tonerResults.length})</span>
                    </div>
                    {tonerResults.map((i) => (
                      <button key={`t-${i.id}`} onClick={() => { navigate("/overview"); setSearchQuery(""); }}
                        className="w-full text-left px-4 py-3 border-b border-white/5 last:border-0 hover:bg-white/5 transition-all">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-3 h-3 rounded-full ${
                              i.color.toLowerCase() === "cyan" ? "bg-cyan-400" :
                              i.color.toLowerCase() === "magenta" ? "bg-pink-400" :
                              i.color.toLowerCase() === "yellow" ? "bg-yellow-400" : "bg-gray-400"
                            }`} />
                            <div>
                              <span className="text-sm font-medium text-white">{i.color}</span>
                              <span className="text-xs text-white/35 ml-2">{i.modelCompatibility}</span>
                              {i.partNumber && <span className="text-xs text-white/25 ml-2">{i.partNumber}</span>}
                            </div>
                          </div>
                          <span className={`text-lg font-bold ${i.quantity < 3 ? "text-red-400" : "text-white/50"}`}>{i.quantity}</span>
                        </div>
                      </button>
                    ))}
                  </>
                )}
              </div>
            );
          })()}
        </div>

        {/* Nav Grid */}
        <div className="grid grid-cols-2 gap-6">
          {NAV_ITEMS.map(({ path, icon: Icon, label, desc }, i) => {
            const c = CMYK[(i + phase) % 4];
            return (
              <button key={path} onClick={() => navigate(path)}
                className="group relative overflow-hidden rounded-3xl backdrop-blur-2xl p-10 text-left transition-all duration-1000 hover:scale-[1.02] active:scale-[0.97]"
                style={{
                  background: c.bg,
                  border: `1px solid ${c.border}`,
                  boxShadow: `0 0 50px ${c.shadow}, 0 8px 32px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)`,
                }}>
                <div className="absolute -top-16 -right-16 w-40 h-40 rounded-full opacity-40 transition-opacity duration-1000 group-hover:opacity-70"
                  style={{ background: `radial-gradient(circle, ${c.shadow}, transparent 70%)` }} />
                <div className="relative">
                  <Icon className={`w-8 h-8 mb-4 transition-all duration-1000 ${c.accent} opacity-70 group-hover:opacity-100`} />
                  <h2 className="text-xl font-bold text-white mb-1">{label}</h2>
                  <p className="text-sm text-white/35">{desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
