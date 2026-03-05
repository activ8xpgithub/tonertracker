import { useState } from "react";
import { useNavigate } from "react-router";
import { BarChart3, Loader2 } from "lucide-react";
import { useInventory } from "@/react-app/hooks/useInventory";
import { useCopiers } from "@/react-app/hooks/useCopiers";
import PageLayout from "@/react-app/components/PageLayout";
import { modelsMatch, glassCard } from "@/react-app/lib/utils";
import { BrandLogo } from "@/react-app/lib/brandLogos";

const COLOR_CONFIG: Record<string, { bar: string; bg: string; text: string }> = {
  cyan:    { bar: "bg-cyan-400",    bg: "bg-cyan-500/10",    text: "text-cyan-400" },
  magenta: { bar: "bg-pink-400",    bg: "bg-pink-500/10",    text: "text-pink-400" },
  yellow:  { bar: "bg-yellow-400",  bg: "bg-yellow-500/10",  text: "text-yellow-400" },
  black:   { bar: "bg-gray-400",    bg: "bg-gray-500/10",    text: "text-gray-400" },
};

const getCC = (color: string) => COLOR_CONFIG[color.toLowerCase()] || COLOR_CONFIG.black;

function getBrand(model: string, manufacturer?: string): string {
  // Check manufacturer field first
  if (manufacturer) {
    const mfr = manufacturer.toLowerCase();
    if (mfr.includes("kyocera")) return "Kyocera";
    if (mfr.includes("hp") || mfr.includes("hewlett")) return "HP";
    if (mfr.includes("xerox")) return "Xerox";
    if (mfr.includes("brother")) return "Brother";
    if (mfr.includes("canon")) return "Canon";
    if (mfr.includes("ricoh")) return "Ricoh";
    if (mfr.includes("toshiba")) return "Toshiba";
    if (mfr.includes("konica")) return "Konica Minolta";
    return manufacturer;
  }
  const m = model.toLowerCase();
  if (m.includes("kyocera") || m.includes("taskalfa") || m.includes("ecosys")) return "Kyocera";
  if (m.includes("hp") || m.includes("laserjet") || m.includes("officejet") || m.includes("designjet")) return "HP";
  if (m.includes("xerox") || m.includes("versalink")) return "Xerox";
  if (m.includes("brother")) return "Brother";
  if (m.includes("canon") || m.includes("imagerunner")) return "Canon";
  if (m.includes("ricoh")) return "Ricoh";
  if (m.includes("toshiba") || m.includes("e-studio")) return "Toshiba";
  return "Other";
}

export default function StockLevels() {
  const navigate = useNavigate();
  const { inventory, loading: invLoading } = useInventory();
  const { copiers, loading: copLoading } = useCopiers();
  const [selectedBrand, setSelectedBrand] = useState<string>("ALL");
  const [selectedModel, setSelectedModel] = useState<string>("ALL");

  const loading = invLoading || copLoading;

  // Group inventory by model
  const modelGroups = inventory.reduce((acc, item) => {
    (acc[item.modelCompatibility] ??= []).push(item);
    return acc;
  }, {} as Record<string, typeof inventory>);

  const getDeviceCount = (model: string) => copiers.filter((c) => modelsMatch(c.model, model)).length;

  const allModels = Array.from(new Set([
    ...Object.keys(modelGroups),
    ...copiers.map((c) => c.model),
  ]));

  const modelTotals = allModels.map((model) => {
    const items = modelGroups[model]
      || Object.entries(modelGroups).find(([k]) => modelsMatch(k, model))?.[1]
      || [];
    return {
      model,
      brand: getBrand(model, copiers.find((c) => modelsMatch(c.model, model))?.manufacturer || undefined),
      items: [...items].sort((a, b) => {
        const order = ["black", "cyan", "magenta", "yellow"];
        return order.indexOf(a.color.toLowerCase()) - order.indexOf(b.color.toLowerCase());
      }),
      total: items.reduce((s, i) => s + i.quantity, 0),
      deviceCount: getDeviceCount(model),
      hasInventory: items.length > 0,
    };
  }).filter((entry, _i, arr) => {
    if (entry.hasInventory) return true;
    return !arr.some((other) => other.hasInventory && other.model !== entry.model && modelsMatch(other.model, entry.model));
  });

  // Get unique brands
  const brands = Array.from(new Set(modelTotals.map((m) => m.brand))).sort();

  // Models for selected brand
  const modelsForBrand = selectedBrand === "ALL"
    ? modelTotals
    : modelTotals.filter((m) => m.brand === selectedBrand);

  // Final filtered list
  const filtered = selectedModel === "ALL"
    ? modelsForBrand
    : modelsForBrand.filter((m) => m.model === selectedModel);

  // Sort by brand then model
  const sorted = [...filtered].sort((a, b) => a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model));

  const maxQty = Math.max(...inventory.map((i) => i.quantity), 1);

  // Group by brand for display
  const brandGroups: { brand: string; models: typeof sorted }[] = [];
  for (const item of sorted) {
    const last = brandGroups[brandGroups.length - 1];
    if (last && last.brand === item.brand) last.models.push(item);
    else brandGroups.push({ brand: item.brand, models: [item] });
  }

  const [expandedModel, setExpandedModel] = useState<string | null>(null);

  const renderCard = ({ model, brand, items, total, deviceCount }: typeof sorted[0]) => {
    const devices = copiers.filter((c) => modelsMatch(c.model, model));
    const isExpanded = expandedModel === model;
    return (
    <div key={model} className="rounded-xl backdrop-blur-xl p-4" style={glassCard}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-bold text-white break-words flex items-center gap-2 flex-wrap"><BrandLogo brand={brand} className="h-4 shrink-0" />{model}</h3>
          <button onClick={() => setExpandedModel(isExpanded ? null : model)}
            className="text-base text-white/40 hover:text-white/60 transition-all py-1">
            {deviceCount} device{deviceCount !== 1 ? "s" : ""} {isExpanded ? "▲" : "▼"}
          </button>
        </div>
        <div className={`text-2xl font-black ml-3 ${total < 3 ? "text-red-400" : total < 6 ? "text-amber-400" : "text-white"}`}>
          {total}
        </div>
      </div>
      {isExpanded && devices.length > 0 && (
        <div className="mb-3 rounded-lg overflow-hidden border border-white/5" style={{ background: "rgba(255,255,255,0.02)" }}>
          {devices.map((d, i) => (
            <div key={d.id} className={`flex items-center justify-between px-4 py-4 ${i > 0 ? "border-t border-white/5" : ""} ${d.isActive === false ? "opacity-40" : ""}`}>
              <div className="flex-1 min-w-0">
                <span className="text-lg text-white font-medium hover:text-cyan-300 cursor-pointer transition-colors" onClick={() => navigate(`/device/${d.id}`)}>{d.name}</span>
                {d.ipAddress && <span className="text-sm text-white/30 ml-3">{d.ipAddress}</span>}
                <div className="flex items-center gap-3 mt-0.5">
                  {d.assetNumber && <span className="text-xs text-white/25">Asset: {d.assetNumber}</span>}
                  {(d.building || d.room) && <span className="text-xs text-white/25">{[d.building, d.room].filter(Boolean).join(" — ")}</span>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {d.isActive === false && <span className="text-sm px-2.5 py-1 rounded bg-red-500/20 text-red-300 border border-red-500/30 font-semibold">Inactive</span>}
                <span className={`text-sm px-2.5 py-1 rounded-full ${d.isColor ? "bg-cyan-500/10 text-cyan-400" : "bg-gray-500/10 text-gray-400"}`}>{d.isColor ? "Color" : "B&W"}</span>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="space-y-2">
        {items.map((item) => {
          const cc = getCC(item.color);
          const pct = maxQty > 0 ? Math.max((item.quantity / maxQty) * 100, item.quantity > 0 ? 3 : 0) : 0;
          return (
            <div key={item.id}>
              <div className="flex items-center justify-between mb-0.5">
                <span className={`text-sm font-semibold ${cc.text}`}>{item.color}</span>
                <span className={`text-sm font-bold ${item.quantity === 0 ? "text-red-400" : item.quantity < 3 ? "text-amber-400" : "text-white"}`}>
                  {item.quantity}
                </span>
              </div>
              <div className={`h-4 rounded-full ${cc.bg} overflow-hidden`}>
                <div className={`h-full rounded-full ${cc.bar} transition-all duration-700`}
                  style={{ width: `${pct}%`, opacity: item.quantity === 0 ? 0 : 0.85 }} />
              </div>
            </div>
          );
        })}
      </div>
      {total === 0 && items.length > 0 && <div className="mt-2 text-center text-xs text-red-400 font-semibold">OUT OF STOCK</div>}
      {items.length === 0 && <div className="mt-1 text-center text-xs text-white/30">No toner set up yet</div>}
    </div>
    );
  };

  return (
    <PageLayout title="Stock Levels" subtitle="Toner inventory by model" icon={<BarChart3 className="w-8 h-8 text-cyan-400" />} wide>
      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-12 h-12 text-gray-400 animate-spin" /></div>
      ) : (
        <>
          {/* Filters */}
          <div className="mb-6 space-y-3">
            {/* Brand buttons */}
            <div className="flex flex-wrap gap-2">
              <button onClick={() => { setSelectedBrand("ALL"); setSelectedModel("ALL"); }}
                className={`px-5 py-3 rounded-xl text-base font-medium transition-all ${
                  selectedBrand === "ALL" ? "bg-white/10 text-white border border-white/20" : "bg-white/3 text-white/50 border border-white/5 hover:bg-white/5"
                }`}>
                All Brands
              </button>
              {brands.map((brand) => (
                <button key={brand} onClick={() => { setSelectedBrand(brand); setSelectedModel("ALL"); }}
                  className={`px-5 py-3 rounded-xl text-base font-medium transition-all flex items-center gap-2 ${
                    selectedBrand === brand ? "bg-white/10 text-white border border-white/20" : "bg-white/3 text-white/50 border border-white/5 hover:bg-white/5"
                  }`}>
                  <BrandLogo brand={brand} className="h-6" />
                  <span className="ml-1 text-sm text-white/30">({modelTotals.filter((m) => m.brand === brand).length})</span>
                </button>
              ))}
            </div>

            {/* Model dropdown - only show when a brand is selected */}
            {selectedBrand !== "ALL" && modelsForBrand.length > 1 && (
              <select value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="w-full md:w-96 px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-red-300/50">
                <option value="ALL" className="bg-gray-900 text-white">All {selectedBrand} models</option>
                {modelsForBrand.map((m) => (
                  <option key={m.model} value={m.model} className="bg-gray-900 text-white">{m.model}</option>
                ))}
              </select>
            )}
          </div>

          {/* Cards */}
          {brandGroups.length > 0 ? (
            <div className="space-y-8">
              {brandGroups.map(({ brand, models }) => (
                <div key={brand}>
                  <h2 className="text-2xl font-black text-white mb-4 flex items-center gap-3">
                    <BrandLogo brand={brand} className="h-8" />
                    <span className="text-base font-normal text-white/30">{models.length} model{models.length !== 1 ? "s" : ""}</span>
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {models.map(renderCard)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 text-white/40 text-lg">No inventory items yet</div>
          )}
        </>
      )}
    </PageLayout>
  );
}
