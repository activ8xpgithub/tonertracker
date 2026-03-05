import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { BarChart3, AlertTriangle, Clock, TrendingUp, TrendingDown, Loader2, Package, List, RefreshCw, Search } from "lucide-react";
import { useInventoryOverview } from "@/react-app/hooks/useInventoryOverview";
import { useCopiers } from "@/react-app/hooks/useCopiers";
import { useInventory } from "@/react-app/hooks/useInventory";
import PageLayout from "@/react-app/components/PageLayout";
import { getColorStyle, modelsMatch, glassCard } from "@/react-app/lib/utils";
import { BrandLogo } from "@/react-app/lib/brandLogos";

export default function Overview() {
  const navigate = useNavigate();
  const { overview, loading, refetch: refetchOverview } = useInventoryOverview();
  const { copiers, loading: copiersLoading, refetch: refetchCopiers } = useCopiers();
  const { inventory, copierCounts, loading: inventoryLoading, refetch: refetchInventory } = useInventory();
  const [selectedModel, setSelectedModel] = useState("");
  const [showDeviceList, setShowDeviceList] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [copierSearch, setCopierSearch] = useState("");

  const refetchAll = () => Promise.all([refetchOverview(), refetchCopiers(), refetchInventory()]);

  const handleRefresh = async () => { setRefreshing(true); await refetchAll(); setRefreshing(false); };

  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === "visible") refetchAll(); };
    document.addEventListener("visibilitychange", onVisible);
    refetchAll();
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const allModels = Array.from(new Set([
    ...inventory.map((i) => i.modelCompatibility),
    ...copiers.map((c) => c.model),
  ])).sort();

  const filteredInventory = selectedModel ? inventory.filter((item) => modelsMatch(item.modelCompatibility, selectedModel)) : [];
  const matchingCopiers = selectedModel ? copiers.filter((c) => modelsMatch(c.model, selectedModel)) : [];

  return (
    <PageLayout
      title="Device Overview"
      subtitle="Current status and recent activity"
      icon={<BarChart3 className="w-8 h-8 text-red-300" />}
      headerRight={
        <button onClick={handleRefresh} disabled={refreshing} className="p-4 rounded-2xl backdrop-blur-xl hover:bg-white/5 active:scale-90 transition-all disabled:opacity-50" style={glassCard}>
          <RefreshCw className={`w-7 h-7 text-white/60 ${refreshing ? "animate-spin" : ""}`} />
        </button>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-12 h-12 text-gray-400 animate-spin" /></div>
      ) : (
        <>
          {/* Model Search + Dropdown */}
          <div className="mb-6">
            <div className="relative mb-3">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
              <input
                type="text"
                value={copierSearch}
                onChange={(e) => { setCopierSearch(e.target.value); if (!e.target.value.trim()) setSelectedModel(""); }}
                placeholder="Search by device name, model, or IP..."
                className="w-full pl-12 pr-4 py-4 rounded-2xl backdrop-blur-2xl text-white text-lg bg-white/5 border border-white/10 placeholder-white/30 focus:outline-none focus:border-red-300/50"
              />
            </div>
            {copierSearch.trim() ? (
              <div className="space-y-2 max-h-60 overflow-y-auto mb-2">
                {copiers.filter((c) => {
                  const q = copierSearch.toLowerCase();
                  return c.name.toLowerCase().includes(q) || c.model.toLowerCase().includes(q) || (c.ipAddress || "").toLowerCase().includes(q) || (c.serialNumber || "").toLowerCase().includes(q) || (c.assetNumber || "").toLowerCase().includes(q) || (c.manufacturer || "").toLowerCase().includes(q);
                }).map((c) => (
                  <button key={c.id} onClick={() => { setSelectedModel(c.model); setCopierSearch(""); setShowDeviceList(false); }}
                    className="w-full text-left px-4 py-3 rounded-xl bg-white/3 border border-white/5 hover:bg-white/5 active:scale-[0.98] transition-all">
                    <div className="text-white font-medium hover:text-cyan-300 cursor-pointer transition-colors" onClick={() => navigate(`/device/${c.id}`)}>{c.name}</div>
                    <div className="text-sm text-white/50">{c.model}{c.ipAddress ? ` • ${c.ipAddress}` : ""}</div>
                  </button>
                ))}
                {copiers.filter((c) => {
                  const q = copierSearch.toLowerCase();
                  return c.name.toLowerCase().includes(q) || c.model.toLowerCase().includes(q) || (c.ipAddress || "").toLowerCase().includes(q) || (c.serialNumber || "").toLowerCase().includes(q) || (c.assetNumber || "").toLowerCase().includes(q) || (c.manufacturer || "").toLowerCase().includes(q);
                }).length === 0 && (
                  <p className="text-white/30 text-sm text-center py-3">No devices found</p>
                )}
              </div>
            ) : (
              <select value={selectedModel} onChange={(e) => { setSelectedModel(e.target.value); setShowDeviceList(false); }}
                className="w-full md:w-96 px-6 py-4 rounded-2xl backdrop-blur-2xl text-white text-lg bg-white/5 border border-white/10 focus:outline-none focus:border-red-300/50">
                <option value="" className="bg-gray-900 text-white">Or select a model...</option>
                {allModels.map((m) => <option key={m} value={m} className="bg-gray-900 text-white">{m}</option>)}
              </select>
            )}
          </div>

          {selectedModel && (
            <div className="mb-8 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                    {matchingCopiers[0]?.manufacturer && <BrandLogo brand={matchingCopiers[0].manufacturer} className="h-5" />}
                    Toner for {selectedModel}
                  </h2>
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
                    <Package className="w-4 h-4 text-white/60" />
                    <span className="text-sm text-white/80">{matchingCopiers.length} device{matchingCopiers.length !== 1 ? "s" : ""}</span>
                    <button onClick={() => setShowDeviceList(!showDeviceList)} className="ml-1 active:scale-90 transition-transform">
                      <List className="w-8 h-8 text-white/60 hover:text-white/90" />
                    </button>
                  </div>
                </div>
                <button onClick={() => { setSelectedModel(""); setShowDeviceList(false); setCopierSearch(""); }}
                  className="px-5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white/60 text-sm font-medium hover:bg-white/10 hover:text-white active:scale-95 transition-all">
                  Show All Toner
                </button>
              </div>

              {showDeviceList && matchingCopiers.length > 0 && (
                <div className="rounded-xl overflow-hidden border border-white/10" style={{ background: "rgba(255,255,255,0.02)" }}>
                  {matchingCopiers.map((c, i) => (
                    <div key={c.id} className={`flex items-center justify-between px-4 py-3 ${i > 0 ? "border-t border-white/5" : ""} ${c.isActive === false ? "opacity-60" : ""}`}>
                      <div>
                        <div className={`text-sm font-medium ${c.isActive === false ? "text-red-300" : "text-white"} hover:text-cyan-300 cursor-pointer transition-colors`} onClick={() => navigate(`/device/${c.id}`)}>{c.name}</div>
                        <div className="text-sm text-white/70">{c.model}</div>
                        {c.ipAddress && <div className="text-sm text-white/60">{c.ipAddress}</div>}
                        {(c.assetNumber || c.building || c.room) && (
                          <div className="text-sm text-white/80 mt-0.5">
                            {c.assetNumber && <span className="mr-3 text-cyan-400/80">Asset: {c.assetNumber}</span>}
                            {(c.building || c.room) && <span className="text-white/70">{[c.building, c.room].filter(Boolean).join(" — ")}</span>}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {c.isActive === false && (
                          <span className="text-xs px-2.5 py-1 rounded-full bg-red-500/20 text-red-300 border border-red-500/30 font-semibold">Inactive</span>
                        )}
                        <div className={`text-xs px-2 py-1 rounded-full ${c.isColor ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/25" : "bg-gray-500/15 text-gray-400 border border-gray-500/25"}`}>
                          {c.isColor ? "Color" : "B&W"}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {filteredInventory.map((item) => {
                  const cs = getColorStyle(item.color);
                  return (
                    <div key={item.id} className={`rounded-2xl backdrop-blur-2xl p-5 border ${cs.bg} ${cs.border}`}>
                      <div className={`text-xl font-semibold ${cs.text}`}>{item.color}</div>
                      <div className="text-4xl font-black text-white my-2">{item.quantity}</div>
                      <div className="text-sm text-white/40">units in stock</div>
                      <div className="text-base text-white/60 mt-2">{item.modelCompatibility}</div>
                      {item.partNumber && <div className="text-sm text-white/50 mt-1">Part: {item.partNumber}</div>}
                      {item.barcode && <div className="text-sm text-white/50 mt-1">Barcode: {item.barcode}</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {!selectedModel && overview && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                {overview.colorTotals.map((ct) => {
                  const cs = getColorStyle(ct.color);
                  return (
                    <div key={ct.color} className={`rounded-2xl backdrop-blur-2xl p-5 border ${cs.bg} ${cs.border}`}>
                      <div className={`text-base font-medium ${cs.text} mb-2`}>{ct.color}</div>
                      <div className="text-3xl font-black text-white">{ct.total}</div>
                      <div className="text-sm text-white/40 mt-1">total in stock</div>
                    </div>
                  );
                })}
              </div>

              {overview.lowStock.length > 0 && (
                <div className="rounded-2xl backdrop-blur-xl p-6 mb-8" style={glassCard}>
                  <div className="flex items-center gap-2 mb-4">
                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                    <h2 className="text-lg font-semibold text-amber-400">Low Stock</h2>
                  </div>
                  <div className="space-y-3">
                    {overview.lowStock.map((item) => {
                      const cs = getColorStyle(item.color);
                      return (
                        <div key={item.id} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                          <div>
                            <span className={`${cs.text} font-medium`}>{item.color}</span>
                            <span className="text-white/50 ml-2">{item.modelCompatibility}</span>
                          </div>
                          <span className="text-red-400 font-bold text-lg">{item.quantity}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {overview.recentTransactions.length > 0 && (
                <div className="rounded-2xl backdrop-blur-xl p-6" style={glassCard}>
                  <div className="flex items-center gap-2 mb-4">
                    <Clock className="w-5 h-5 text-white/60" />
                    <h2 className="text-lg font-semibold text-white/80">Recent Activity</h2>
                  </div>
                  <div className="space-y-3">
                    {overview.recentTransactions.map((tx) => {
                      const isIn = tx.transactionType === "check-in";
                      return (
                        <div key={tx.id} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                          <div className="flex items-center gap-3">
                            {isIn ? <TrendingUp className="w-4 h-4 text-emerald-400" /> : <TrendingDown className="w-4 h-4 text-red-400" />}
                            <div>
                              <span className={isIn ? "text-emerald-400" : "text-red-400"}>{isIn ? "+" : "-"}{tx.quantity}</span>
                              {" "}
                              <span className={getColorStyle(tx.color).text}>{tx.color}</span>
                              <div className="text-xs text-white/40">{tx.modelCompatibility}</div>
                              {tx.copierName && <div className="text-xs text-white/30">→ {tx.copierName}</div>}
                            </div>
                          </div>
                          <div className="text-xs text-white/40">
                            {new Date(tx.createdAt).toLocaleDateString()} {new Date(tx.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}
    </PageLayout>
  );
}
