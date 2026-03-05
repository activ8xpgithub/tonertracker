import { useState, useEffect } from "react";
import { Settings as SettingsIcon, ArrowLeft, Plus, Printer, Package, Trash2, Pencil, X, Check, History, Search, QrCode, Download, MapPin } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router";
import { useInventory } from "@/react-app/hooks/useInventory";
import { useCopiers } from "@/react-app/hooks/useCopiers";
import { modelsMatch } from "@/react-app/lib/utils";
import { BrandLogo } from "@/react-app/lib/brandLogos";

interface Copier {
  id: number;
  name: string;
  model: string;
  displayOrder: number;
}

// ---- Export Builder Component ----
const DEVICE_FIELDS = [
  { key: "name", label: "Device Name" },
  { key: "manufacturer", label: "Manufacturer" },
  { key: "model", label: "Model" },
  { key: "isColor", label: "Color/B&W" },
  { key: "ipAddress", label: "IP Address" },
  { key: "serialNumber", label: "Serial Number" },
  { key: "assetNumber", label: "Asset Number" },
  { key: "building", label: "Building" },
  { key: "room", label: "Room" },
  { key: "isActive", label: "Active Status" },
  { key: "notes", label: "Notes" },
];

const TONER_FIELDS = [
  { key: "color", label: "Toner Color" },
  { key: "modelCompatibility", label: "Compatible Model" },
  { key: "quantity", label: "Quantity" },
  { key: "partNumber", label: "Part Number" },
  { key: "barcode", label: "Barcode" },
  { key: "barcode2", label: "Barcode 2" },
];

function ExportBuilder({ copiers, inventory }: { copiers: any[]; inventory: any[] }) {
  const [selectedFields, setSelectedFields] = useState<{ key: string; label: string; source: "device" | "toner" }[]>([]);
  const [exportType, setExportType] = useState<"devices" | "toner" | "combined">("devices");
  const [activeOnly, setActiveOnly] = useState(true);
  const availableFields = exportType === "toner" ? TONER_FIELDS : exportType === "devices" ? DEVICE_FIELDS : [...DEVICE_FIELDS, ...TONER_FIELDS];

  const addField = (field: { key: string; label: string }) => {
    const source: "device" | "toner" = TONER_FIELDS.some((f) => f.key === field.key) ? "toner" : "device";
    if (!selectedFields.some((f) => f.key === field.key && f.source === source)) {
      setSelectedFields([...selectedFields, { ...field, source }]);
    }
  };

  const removeField = (index: number) => {
    setSelectedFields(selectedFields.filter((_, i) => i !== index));
  };

  const generateCSV = () => {
    if (selectedFields.length === 0) return;

    let rows: string[][] = [];
    const header = selectedFields.map((f) => f.label);

    if (exportType === "devices") {
      const data = activeOnly ? copiers.filter((c) => c.isActive !== false) : copiers;
      rows = data.map((d) =>
        selectedFields.map((f) => {
          const val = d[f.key];
          if (f.key === "isColor") return val ? "Color" : "B&W";
          if (f.key === "isActive") return val === false ? "Inactive" : "Active";
          return val ?? "";
        })
      );
    } else if (exportType === "toner") {
      rows = inventory.map((t) =>
        selectedFields.map((f) => String(t[f.key] ?? ""))
      );
    } else {
      // Combined: one row per device, with toner info joined
      const data = activeOnly ? copiers.filter((c) => c.isActive !== false) : copiers;
      rows = data.map((d) =>
        selectedFields.map((f) => {
          if (f.source === "device") {
            const val = d[f.key];
            if (f.key === "isColor") return val ? "Color" : "B&W";
            if (f.key === "isActive") return val === false ? "Inactive" : "Active";
            return val ?? "";
          } else {
            // Toner fields: aggregate for this device's model
            const toners = inventory.filter((t) => t.modelCompatibility?.toLowerCase() === d.model?.toLowerCase());
            return toners.map((t) => `${t.color}: ${t[f.key] ?? ""}`).join(" | ");
          }
        })
      );
    }

    const escape = (s: string) => {
      const str = String(s);
      return str.includes(",") || str.includes('"') || str.includes("\n") ? `"${str.replace(/"/g, '""')}"` : str;
    };

    const csv = [header.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tonertrack-${exportType}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Export Type */}
      <div className="rounded-2xl backdrop-blur-xl p-6" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}>
        <h3 className="text-lg font-bold text-white mb-4">What to export</h3>
        <div className="flex gap-3">
          {(["devices", "toner", "combined"] as const).map((type) => (
            <button key={type} onClick={() => { setExportType(type); setSelectedFields([]); }}
              className={`flex-1 px-4 py-3 rounded-xl text-base font-medium transition-all ${
                exportType === type ? "bg-white/10 text-white border border-white/20" : "bg-white/3 text-white/50 border border-white/5 hover:bg-white/5"
              }`}>
              {type === "devices" ? "Devices" : type === "toner" ? "Toner Inventory" : "Devices + Toner"}
            </button>
          ))}
        </div>
        {exportType !== "toner" && (
          <label className="flex items-center gap-2 mt-4 cursor-pointer">
            <input type="checkbox" checked={activeOnly} onChange={(e) => setActiveOnly(e.target.checked)}
              className="w-5 h-5 rounded accent-emerald-500" />
            <span className="text-white/50">Active devices only</span>
          </label>
        )}
      </div>

      {/* Available Fields */}
      <div className="rounded-2xl backdrop-blur-xl p-6" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}>
        <h3 className="text-lg font-bold text-white mb-4">Available fields — tap to add</h3>
        <div className="flex flex-wrap gap-2">
          {availableFields.map((field) => {
            const source: "device" | "toner" = TONER_FIELDS.some((f) => f.key === field.key) ? "toner" : "device";
            const isSelected = selectedFields.some((f) => f.key === field.key && f.source === source);
            return (
              <button key={field.key} onClick={() => !isSelected && addField(field)}
                className={`px-4 py-3 rounded-xl text-base font-medium transition-all ${
                  isSelected ? "bg-white/5 text-white/20 border border-white/5 cursor-default"
                    : "bg-white/8 text-white border border-white/15 hover:bg-white/12 active:scale-95"
                }`}>
                {field.label}
                {isSelected && " ✓"}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Fields (tap arrows to reorder) */}
      <div className="rounded-2xl backdrop-blur-xl p-6" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}>
        <h3 className="text-lg font-bold text-white mb-4">Export columns — tap arrows to reorder</h3>
        {selectedFields.length === 0 ? (
          <p className="text-white/25 text-center py-8 text-lg">Tap fields above to add columns</p>
        ) : (
          <div className="space-y-2">
            {selectedFields.map((field, i) => (
              <div key={`${field.source}-${field.key}`}
                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/5 border border-white/8">
                <div className="flex flex-col gap-1">
                  <button onClick={() => {
                    if (i === 0) return;
                    const arr = [...selectedFields];
                    [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
                    setSelectedFields(arr);
                  }} className={`p-1.5 rounded-lg transition-all active:scale-90 ${i === 0 ? "text-white/10" : "text-white/40 hover:bg-white/10 hover:text-white"}`}>
                    ▲
                  </button>
                  <button onClick={() => {
                    if (i === selectedFields.length - 1) return;
                    const arr = [...selectedFields];
                    [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
                    setSelectedFields(arr);
                  }} className={`p-1.5 rounded-lg transition-all active:scale-90 ${i === selectedFields.length - 1 ? "text-white/10" : "text-white/40 hover:bg-white/10 hover:text-white"}`}>
                    ▼
                  </button>
                </div>
                <span className="text-white font-medium flex-1 text-base">{field.label}</span>
                <span className="text-xs text-white/25 px-2 py-0.5 rounded bg-white/5">{field.source}</span>
                <button onClick={() => removeField(i)}
                  className="p-3 rounded-lg bg-red-500/10 hover:bg-red-500/20 active:scale-90 transition-all">
                  <X className="w-5 h-5 text-red-400" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Export Button - sticky at bottom */}
      {selectedFields.length > 0 && (
        <div className="sticky bottom-4 z-20 pt-4">
          <button onClick={generateCSV}
            className="w-full py-6 rounded-2xl text-2xl font-bold transition-all active:scale-[0.98] flex items-center justify-center gap-3"
            style={{
              background: "rgba(0,200,255,0.15)",
              border: "2px solid rgba(0,200,255,0.35)",
              boxShadow: "0 0 50px rgba(0,200,255,0.12), 0 -10px 30px rgba(0,0,0,0.5)",
              backdropFilter: "blur(20px)",
            }}>
            <Download className="w-8 h-8 text-cyan-400" />
            <span className="text-cyan-300">Export {selectedFields.length} Column{selectedFields.length !== 1 ? "s" : ""} as CSV</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default function Settings() {
  // Auto-detect manufacturer from model text
  const detectManufacturer = (model: string): string => {
    const m = model.toLowerCase().trim();
    if (m.startsWith("hp ") || m.startsWith("hp-") || m === "hp") return "HP";
    if (m.includes("laserjet") || m.includes("officejet") || m.includes("designjet")) return "HP";
    if (m.includes("taskalfa") || m.includes("ecosys")) return "Kyocera";
    if (m.startsWith("kyocera")) return "Kyocera";
    if (m.startsWith("xerox") || m.includes("versalink") || m.includes("workcentre")) return "Xerox";
    if (m.startsWith("brother")) return "Brother";
    if (m.startsWith("canon") || m.includes("imagerunner")) return "Canon";
    if (m.startsWith("ricoh") || m.includes("aficio")) return "Ricoh";
    if (m.startsWith("toshiba") || m.includes("e-studio")) return "Toshiba";
    if (m.startsWith("konica") || m.includes("bizhub")) return "Konica Minolta";
    if (m.startsWith("sharp")) return "Sharp";
    if (m.startsWith("epson")) return "Epson";
    if (m.startsWith("lexmark")) return "Lexmark";
    if (m.startsWith("dell")) return "Dell";
    if (m.startsWith("samsung")) return "Samsung";
    return "";
  };
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Auto-fill search from URL param (e.g. from Device Detail "Edit Device" button)
  useEffect(() => {
    const q = searchParams.get("search");
    if (q) setCopierSearch(q);
  }, [searchParams]);
  const [copiers, setCopiers] = useState<Copier[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"add-copier" | "add-toner" | "edit-toner" | "export" | "buildings">("add-toner");
  const { inventory, refetch: refetchInventory } = useInventory();
  const { copiers: fullCopiers, refetch: refetchFullCopiers } = useCopiers();
  const [selectedModelForToner, setSelectedModelForToner] = useState<string>("");
  
  // Add copier form state
  const [newCopier, setNewCopier] = useState({
    name: "",
    manufacturer: "",
    model: "",
    isColor: true,
    ipAddress: "",
    serialNumber: "",
    assetNumber: "", isActive: true, notes: "", building: "", room: "",
  });
  
  // Add toner form state
  const [newToner, setNewToner] = useState({
    color: "Black",
    modelCompatibility: "",
    quantity: 0,
    partNumber: "",
    barcode: "", barcode2: "",
  });

  // Edit state
  const [editingCopierId, setEditingCopierId] = useState<number | null>(null);
  const [editingCopier, setEditingCopier] = useState({
    name: "",
    manufacturer: "",
    model: "",
    isColor: true,
    ipAddress: "",
    serialNumber: "",
    assetNumber: "", isActive: true, notes: "", building: "", room: "",
  });
  
  const [editingTonerId, setEditingTonerId] = useState<number | null>(null);
  const [copierSearch, setCopierSearch] = useState("");
  const [selectedFilterModel, setSelectedFilterModel] = useState("");
  const [buildings, setBuildings] = useState<{ name: string; rooms: string[] }[]>([]);
  const [newBuildingName, setNewBuildingName] = useState("");
  const [newRoomName, setNewRoomName] = useState("");
  const [editingBuildingIdx, setEditingBuildingIdx] = useState<number | null>(null);
  const [editingToner, setEditingToner] = useState({
    color: "Black",
    modelCompatibility: "",
    quantity: 0,
    partNumber: "",
    barcode: "", barcode2: "",
  });

  useEffect(() => {
    fetchCopiers();
    fetch("/api/settings/buildings").then(r => r.json()).then(d => setBuildings(d.buildings || [])).catch(() => {});
  }, []);

  const fetchCopiers = async () => {
    try {
      const response = await fetch("/api/copiers/settings/order");
      const data = await response.json();
      setCopiers(data);
    } catch (error) {
      console.error("Error fetching copiers:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    
    if (draggedIndex === null || draggedIndex === index) return;

    const newCopiers = [...copiers];
    const draggedItem = newCopiers[draggedIndex];
    
    newCopiers.splice(draggedIndex, 1);
    newCopiers.splice(index, 0, draggedItem);
    
    setCopiers(newCopiers);
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await fetch("/api/copiers/settings/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ copiers }),
      });
      
      // Show success feedback briefly
      await new Promise(resolve => setTimeout(resolve, 500));
      navigate("/");
    } catch (error) {
      console.error("Error saving order:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleAddCopier = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/copiers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCopier),
      });
      
      if (response.ok) {
        const addedModel = newCopier.model;
        setNewToner({ 
          ...newToner, 
          modelCompatibility: addedModel 
        });
        setNewCopier({ name: "", manufacturer: "", model: "", isColor: true, ipAddress: "", serialNumber: "", assetNumber: "", isActive: true, notes: "", building: "", room: "" });
        await fetchCopiers();
        await refetchFullCopiers();
        // Switch to manage devices tab with the new model selected
        setSelectedFilterModel(addedModel);
        setCopierSearch("");
        setActiveTab("add-toner");
      }
    } catch (error) {
      console.error("Error adding copier:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleAddToner = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newToner),
      });
      
      if (response.ok) {
        setNewToner({ color: "Black", modelCompatibility: "", quantity: 0, partNumber: "", barcode: "", barcode2: "" });
        setSelectedModelForToner("");
        await refetchInventory();
        setActiveTab("add-toner");
      }
    } catch (error) {
      console.error("Error adding toner:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCopier = async (id: number) => {
    if (!confirm("Are you sure you want to delete this copier?")) return;
    
    try {
      await fetch(`/api/copiers/${id}`, { method: "DELETE" });
      await fetchCopiers();
      await refetchFullCopiers();
    } catch (error) {
      console.error("Error deleting copier:", error);
    }
  };

  const handleDeleteToner = async (id: number) => {
    if (!confirm("Are you sure you want to delete this toner item?")) return;
    
    try {
      await fetch(`/api/inventory/${id}`, { method: "DELETE" });
      await refetchInventory();
    } catch (error) {
      console.error("Error deleting toner:", error);
    }
  };

  const startEditCopier = (copier: any) => {
    setEditingCopierId(copier.id);
    setEditingCopier({
      name: copier.name,
      manufacturer: copier.manufacturer || "",
      model: copier.model,
      isColor: copier.isColor ?? true,
      ipAddress: copier.ipAddress || "",
      serialNumber: copier.serialNumber || "",
      assetNumber: copier.assetNumber || "",
      isActive: copier.isActive !== false,
      notes: copier.notes || "",
      building: copier.building || "",
      room: copier.room || "",
      adminUser: copier.adminUser || "",
      adminPass: copier.adminPass || "",
    });
  };

  const cancelEditCopier = () => {
    setEditingCopierId(null);
  };

  const saveEditCopier = async () => {
    if (!editingCopierId) return;
    
    setSaving(true);
    try {
      await fetch(`/api/copiers/${editingCopierId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingCopier),
      });
      
      setEditingCopierId(null);
      await fetchCopiers();
      await refetchFullCopiers();
    } catch (error) {
      console.error("Error updating copier:", error);
    } finally {
      setSaving(false);
    }
  };

  const startEditToner = (item: any) => {
    setEditingTonerId(item.id);
    setEditingToner({
      color: item.color,
      modelCompatibility: item.modelCompatibility,
      quantity: item.quantity,
      partNumber: item.partNumber || "",
      barcode: item.barcode || "",
      barcode2: item.barcode2 || "",
    });
  };

  const cancelEditToner = () => {
    setEditingTonerId(null);
  };

  const saveEditToner = async () => {
    if (!editingTonerId) return;
    
    setSaving(true);
    try {
      await fetch(`/api/inventory/${editingTonerId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingToner),
      });
      
      setEditingTonerId(null);
      await refetchInventory();
    } catch (error) {
      console.error("Error updating toner:", error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-white/60">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background */}
      <div className="fixed inset-0 bg-black">
        <div className="absolute inset-0 bg-gradient-to-br from-gray-950 via-black to-gray-900" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(120,0,40,0.15),transparent_50%)]" />
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-3 px-6 py-4 rounded-2xl backdrop-blur-xl hover:bg-white/10 transition-all"
            style={{
              background: "rgba(255, 255, 255, 0.04)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
            }}
          >
            <ArrowLeft className="w-7 h-7 text-white/70" />
            <span className="text-lg font-medium text-white/70">Home</span>
          </button>

          <div className="flex items-center gap-3">
            <div
              className="p-3 rounded-xl backdrop-blur-xl"
              style={{
                background: "rgba(255, 255, 255, 0.04)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
              }}
            >
              <SettingsIcon className="w-6 h-6 text-purple-400" />
            </div>
            <h1 className="text-3xl font-bold text-white">Settings</h1>
          </div>

          <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/qr-codes")}
            className="flex items-center gap-2 px-6 py-3 rounded-xl backdrop-blur-xl hover:bg-white/10 transition-all"
            style={{
              background: "rgba(255, 255, 255, 0.04)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
            }}
          >
            <QrCode className="w-5 h-5 text-white/70" />
            <span className="text-white/70 font-medium">QR Codes</span>
          </button>
          <button
            onClick={() => navigate("/activity")}
            className="flex items-center gap-2 px-6 py-3 rounded-xl backdrop-blur-xl hover:bg-white/10 transition-all"
            style={{
              background: "rgba(255, 255, 255, 0.04)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
            }}
          >
            <History className="w-5 h-5 text-white/70" />
            <span className="text-white/70 font-medium">Activity</span>
          </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="max-w-4xl mx-auto mb-8">
          <div className="flex gap-2 p-1 rounded-2xl backdrop-blur-xl" style={{
            background: "rgba(255, 255, 255, 0.04)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
          }}>
            <button
              onClick={() => setActiveTab("add-toner")}
              className={`flex-1 px-6 py-4 rounded-xl font-medium transition-all ${
                activeTab === "add-toner"
                  ? "bg-white/10 text-white"
                  : "text-white/60 hover:text-white/80"
              }`}
            >
              <Package className="w-5 h-5 inline mr-2" />
              Devices
            </button>
            <button
              onClick={() => setActiveTab("add-copier")}
              className={`flex-1 px-6 py-4 rounded-xl font-medium transition-all ${
                activeTab === "add-copier"
                  ? "bg-white/10 text-white"
                  : "text-white/60 hover:text-white/80"
              }`}
            >
              <Printer className="w-5 h-5 inline mr-2" />
              Add Device
            </button>
            <button
              onClick={() => setActiveTab("edit-toner")}
              className={`flex-1 px-6 py-4 rounded-xl font-medium transition-all ${
                activeTab === "edit-toner"
                  ? "bg-white/10 text-white"
                  : "text-white/60 hover:text-white/80"
              }`}
            >
              <Pencil className="w-5 h-5 inline mr-2" />
              Edit Toner
            </button>
            <button
              onClick={() => setActiveTab("export")}
              className={`flex-1 px-6 py-4 rounded-xl font-medium transition-all ${
                activeTab === "export"
                  ? "bg-white/10 text-white"
                  : "text-white/60 hover:text-white/80"
              }`}
            >
              <Download className="w-5 h-5 inline mr-2" />
              Export
            </button>
            <button
              onClick={() => setActiveTab("buildings")}
              className={`flex-1 px-6 py-4 rounded-xl font-medium transition-all ${
                activeTab === "buildings"
                  ? "bg-white/10 text-white"
                  : "text-white/60 hover:text-white/80"
              }`}
            >
              <MapPin className="w-5 h-5 inline mr-2" />
              Buildings
            </button>
          </div>
        </div>

        {/* Tab Content */}
        {/* Add Copier Tab */}
        {activeTab === "add-copier" && (
          <div className="max-w-2xl mx-auto">
            <form onSubmit={handleAddCopier} className="rounded-2xl backdrop-blur-xl p-8" style={{
              background: "rgba(255, 255, 255, 0.04)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
            }}>
              <h2 className="text-2xl font-bold text-white mb-6">Add New Device</h2>
              
              <div className="space-y-5">
                <div>
                  <label className="block text-white/70 mb-2">Location/Name</label>
                  <input
                    type="text"
                    value={newCopier.name}
                    onChange={(e) => setNewCopier({ ...newCopier, name: e.target.value })}
                    placeholder="e.g., ALE FIRESTONE"
                    required
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/40 focus:outline-none focus:border-red-300/50"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-white/70 mb-2">Manufacturer</label>
                    <input
                      type="text"
                      value={newCopier.manufacturer}
                      onChange={(e) => setNewCopier({ ...newCopier, manufacturer: e.target.value })}
                      placeholder="e.g., Kyocera"
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/40 focus:outline-none focus:border-red-300/50"
                    />
                  </div>
                  <div>
                    <label className="block text-white/70 mb-2">Model</label>
                    <input
                      type="text"
                      value={newCopier.model}
                      onChange={(e) => {
                        const val = e.target.value;
                        const detected = detectManufacturer(val);
                        setNewCopier({ ...newCopier, model: val, ...(detected && !newCopier.manufacturer ? { manufacturer: detected } : {}) });
                      }}
                      placeholder="e.g., TASKALFA 5002i"
                      required
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/40 focus:outline-none focus:border-red-300/50"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-6 flex-wrap">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="isColor"
                      checked={newCopier.isColor}
                      onChange={(e) => setNewCopier({ ...newCopier, isColor: e.target.checked })}
                      className="w-7 h-7 rounded border-white/20"
                    />
                    <label htmlFor="isColor" className="text-white/70">Color Copier</label>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="isActive"
                      checked={newCopier.isActive}
                      onChange={(e) => setNewCopier({ ...newCopier, isActive: e.target.checked })}
                      className="w-7 h-7 rounded border-white/20 accent-emerald-500"
                    />
                    <label htmlFor="isActive" className="text-white/70">Active & In Use</label>
                  </div>
                </div>

                <div>
                  <label className="block text-white/70 mb-2">IP Address (optional)</label>
                  <input
                    type="text"
                    value={newCopier.ipAddress}
                    onChange={(e) => setNewCopier({ ...newCopier, ipAddress: e.target.value })}
                    placeholder="e.g., 192.168.1.100"
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/40 focus:outline-none focus:border-red-300/50"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-white/70 mb-2">Serial Number</label>
                    <input
                      type="text"
                      value={newCopier.serialNumber}
                      onChange={(e) => setNewCopier({ ...newCopier, serialNumber: e.target.value })}
                      placeholder="e.g., VCZ1234567"
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/40 focus:outline-none focus:border-red-300/50"
                    />
                  </div>
                  <div>
                    <label className="block text-white/70 mb-2">Asset Number</label>
                    <input
                      type="text"
                      value={newCopier.assetNumber}
                      onChange={(e) => setNewCopier({ ...newCopier, assetNumber: e.target.value })}
                      placeholder="e.g., AST-0042"
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/40 focus:outline-none focus:border-red-300/50"
                    />
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 px-6 py-4 rounded-xl backdrop-blur-xl hover:bg-emerald-600/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    style={{
                      background: "rgba(52, 211, 153, 0.15)",
                      border: "1px solid rgba(52, 211, 153, 0.3)",
                    }}
                  >
                    <Plus className="w-5 h-5 text-emerald-400" />
                    <span className="text-emerald-400 font-medium text-lg">
                      {saving ? "Adding..." : "Add Device"}
                    </span>
                  </button>
                  {newCopier.model.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        const q = `${newCopier.manufacturer || ""} ${newCopier.model} toner cartridge part number`.trim();
                        window.open(`https://www.google.com/search?q=${encodeURIComponent(q)}`, "_blank");
                      }}
                      className="px-6 py-4 rounded-xl backdrop-blur-xl hover:bg-blue-600/20 transition-all flex items-center justify-center gap-2"
                      style={{
                        background: "rgba(59, 130, 246, 0.15)",
                        border: "1px solid rgba(59, 130, 246, 0.3)",
                      }}
                    >
                      <Search className="w-5 h-5 text-blue-400" />
                      <span className="text-blue-400 font-medium text-lg">Search Toner</span>
                    </button>
                  )}
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Manage Toner Tab - Device-centric view */}
        {activeTab === "add-toner" && (
          <div className="max-w-6xl mx-auto">
            {/* Search + Dropdown */}
            <div className="mb-6 space-y-3">
              <input
                type="text"
                value={copierSearch}
                onChange={(e) => { setCopierSearch(e.target.value); setSelectedFilterModel(""); }}
                placeholder="Search devices by name or model..."
                className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white text-lg placeholder-white/30 focus:outline-none focus:border-red-300/50 backdrop-blur-xl"
              />
              <select
                value={selectedFilterModel}
                onChange={(e) => { setSelectedFilterModel(e.target.value); setCopierSearch(""); }}
                className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white text-lg focus:outline-none focus:border-red-300/50 backdrop-blur-xl"
              >
                <option value="" className="bg-gray-900">Select device</option>
                {Array.from(new Set(fullCopiers.map((c) => c.model))).sort().map((model) => {
                  const device = fullCopiers.find((c) => c.model === model);
                  const isColor = device?.isColor;
                  const mfr = device?.manufacturer;
                  return (
                    <option key={model} value={model} className="bg-gray-900">
                      {mfr ? `${mfr} ` : ""}{model} {isColor ? "(Color)" : "(B&W)"} — {fullCopiers.filter((c) => c.model === model).length} device{fullCopiers.filter((c) => c.model === model).length !== 1 ? "s" : ""}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Device list with toner */}
            <div className="space-y-4">
              {Array.from(new Set(fullCopiers.map((c) => c.model))).sort()
                .filter((model) => {
                  if (selectedFilterModel) return model === selectedFilterModel;
                  if (!copierSearch.trim()) return false;
                  const q = copierSearch.toLowerCase();
                  return model.toLowerCase().includes(q) ||
                    fullCopiers.some((c) => c.model === model && (c.name.toLowerCase().includes(q) || (c.manufacturer || "").toLowerCase().includes(q) || (c.ipAddress || "").toLowerCase().includes(q) || (c.serialNumber || "").toLowerCase().includes(q) || (c.assetNumber || "").toLowerCase().includes(q) || (c.building || "").toLowerCase().includes(q) || (c.room || "").toLowerCase().includes(q))) ||
                    inventory.some((i) => i.modelCompatibility.toLowerCase() === model.toLowerCase() && (
                      (i.partNumber || "").toLowerCase().includes(q) ||
                      (i.barcode || "").toLowerCase().includes(q) ||
                      (i.barcode2 || "").toLowerCase().includes(q)
                    ));
                })
                .map((model) => {
                  const devices = fullCopiers.filter((c) => c.model === model);
                  const isColor = devices[0]?.isColor;
                  const modelToner = inventory.filter((i) => i.modelCompatibility.toLowerCase() === model.toLowerCase());

                  return (
                    <div
                      key={model}
                      className="rounded-2xl backdrop-blur-xl overflow-hidden"
                      style={{
                        background: "rgba(255, 255, 255, 0.04)",
                        border: "1px solid rgba(255, 255, 255, 0.1)",
                      }}
                    >
                      {/* Model header */}
                      <div className="px-6 py-4 border-b border-white/5">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="text-xl font-bold text-white flex items-center gap-2">{devices[0]?.manufacturer && <BrandLogo brand={devices[0].manufacturer} className="h-5" />}{devices[0]?.manufacturer ? `${devices[0].manufacturer} ` : ""}{model}</h3>
                            <div className="flex items-center gap-3 mt-1">
                              <span className={`text-xs px-2 py-1 rounded-full ${isColor ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/25" : "bg-gray-500/15 text-gray-400 border border-gray-500/25"}`}>
                                {isColor ? "Color" : "B&W"}
                              </span>
                              <span className="text-sm text-white/40">{devices.length} device{devices.length !== 1 ? "s" : ""}</span>
                            </div>
                          </div>
                        </div>
                        {/* Individual devices - editable */}
                        <div className="mt-3 space-y-2">
                          {devices.map((d) => (
                            <div key={d.id}>
                              {editingCopierId === d.id ? (
                                <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-3">
                                  <div>
                                    <label className="block text-xs text-white/40 mb-1">Name</label>
                                    <input type="text" value={editingCopier.name}
                                      onChange={(e) => setEditingCopier({ ...editingCopier, name: e.target.value })}
                                      className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none" />
                                  </div>
                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <label className="block text-xs text-white/40 mb-1">Manufacturer</label>
                                      <input type="text" value={editingCopier.manufacturer}
                                        onChange={(e) => setEditingCopier({ ...editingCopier, manufacturer: e.target.value })}
                                        placeholder="e.g., Kyocera"
                                        className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm placeholder-white/30 focus:outline-none" />
                                    </div>
                                    <div>
                                      <label className="block text-xs text-white/40 mb-1">Model</label>
                                      <input type="text" value={editingCopier.model}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          const detected = detectManufacturer(val);
                                          setEditingCopier({ ...editingCopier, model: val, ...(detected && !editingCopier.manufacturer ? { manufacturer: detected } : {}) });
                                        }}
                                        className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none" />
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <label className="block text-xs text-white/40 mb-1">IP Address</label>
                                      <input type="text" value={editingCopier.ipAddress}
                                        onChange={(e) => setEditingCopier({ ...editingCopier, ipAddress: e.target.value })}
                                        placeholder="192.168.1.100"
                                        className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm placeholder-white/30 focus:outline-none" />
                                    </div>
                                    <div>
                                      <label className="block text-xs text-white/40 mb-1">Type</label>
                                      <button type="button"
                                        onClick={() => setEditingCopier({ ...editingCopier, isColor: !editingCopier.isColor })}
                                        className={`w-full px-3 py-2 rounded-lg border text-sm font-medium transition-all ${
                                          editingCopier.isColor
                                            ? "bg-cyan-500/15 border-cyan-500/30 text-cyan-400"
                                            : "bg-gray-500/15 border-gray-500/30 text-gray-400"
                                        }`}>
                                        {editingCopier.isColor ? "Color (CMYK)" : "B&W (Black only)"}
                                      </button>
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <label className="block text-xs text-white/40 mb-1">Serial Number</label>
                                      <input type="text" value={editingCopier.serialNumber}
                                        onChange={(e) => setEditingCopier({ ...editingCopier, serialNumber: e.target.value })}
                                        className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm placeholder-white/30 focus:outline-none" />
                                    </div>
                                    <div>
                                      <label className="block text-xs text-white/40 mb-1">Asset Number</label>
                                      <input type="text" value={editingCopier.assetNumber}
                                        onChange={(e) => setEditingCopier({ ...editingCopier, assetNumber: e.target.value })}
                                        className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm placeholder-white/30 focus:outline-none" />
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <label className="block text-xs text-white/40 mb-1">Building</label>
                                      <select value={editingCopier.building || ""}
                                        onChange={(e) => setEditingCopier({ ...editingCopier, building: e.target.value, room: "" })}
                                        className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none"
                                        style={{ colorScheme: "dark" }}>
                                        <option value="" className="bg-gray-900 text-white">— None —</option>
                                        {[...buildings].sort((a, b) => a.name.localeCompare(b.name)).map((b) => <option key={b.name} value={b.name} className="bg-gray-900 text-white">{b.name}</option>)}
                                      </select>
                                    </div>
                                    <div>
                                      <label className="block text-xs text-white/40 mb-1">Room</label>
                                      <input type="text" value={editingCopier.room || ""}
                                        onChange={(e) => setEditingCopier({ ...editingCopier, room: e.target.value })}
                                        placeholder="Room number..."
                                        className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm placeholder-white/30 focus:outline-none" />
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <label className="block text-xs text-white/40 mb-1">Admin Username</label>
                                      <input type="text" value={editingCopier.adminUser || ""}
                                        onChange={(e) => setEditingCopier({ ...editingCopier, adminUser: e.target.value })}
                                        placeholder="admin"
                                        className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm placeholder-white/30 focus:outline-none" />
                                    </div>
                                    <div>
                                      <label className="block text-xs text-white/40 mb-1">Admin Password</label>
                                      <input type="text" value={editingCopier.adminPass || ""}
                                        onChange={(e) => setEditingCopier({ ...editingCopier, adminPass: e.target.value })}
                                        placeholder="password"
                                        className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm placeholder-white/30 focus:outline-none" />
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-3">
                                    <span className={`text-sm font-medium ${editingCopier.isActive ? "text-emerald-400" : "text-red-400"}`}>
                                      {editingCopier.isActive ? "Active & In Use" : "Inactive / Not In Use"}
                                    </span>
                                  </div>
                                  <div className="flex gap-2 justify-end">
                                    <button onClick={saveEditCopier} disabled={saving}
                                      className="px-4 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 transition-all flex items-center gap-2">
                                      <Check className="w-4 h-4 text-emerald-400" /><span className="text-emerald-400 text-sm">Save</span>
                                    </button>
                                    <button onClick={cancelEditCopier}
                                      className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-all flex items-center gap-2">
                                      <X className="w-4 h-4 text-white/70" /><span className="text-white/70 text-sm">Cancel</span>
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className={`flex items-center justify-between p-2 rounded-lg hover:bg-white/3 transition-all group ${d.isActive === false ? "opacity-50" : ""}`}>
                                  <div className="flex-1 min-w-0">
                                    <span className="text-sm font-medium text-white hover:text-cyan-300 cursor-pointer transition-colors" onClick={() => navigate(`/device/${d.id}`)}>{d.name}</span>
                                    {d.manufacturer && <span className="text-xs text-white/40 ml-2">{d.manufacturer}</span>}
                                    {d.ipAddress && <span className="text-xs text-white/30 ml-2">{d.ipAddress}</span>}
                                    {d.serialNumber && <span className="text-xs text-white/30 ml-2">SN: {d.serialNumber}</span>}
                                    {d.assetNumber && <span className="text-xs text-white/30 ml-2">Asset: {d.assetNumber}</span>}
                                    {(d.building || d.room) && <span className="text-xs text-cyan-400/50 ml-2">{[d.building, d.room].filter(Boolean).join(" — ")}</span>}
                                    {d.isActive === false && <span className="text-xs text-red-300 font-semibold ml-2 px-2 py-0.5 rounded bg-red-500/20 border border-red-500/30">Inactive</span>}
                                    {d.openWorkOrders > 0 && <span className="text-xs text-amber-300 font-semibold ml-2 px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/30">WO</span>}
                                  </div>
                                  <div className="flex gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                                    <button onClick={(e) => { e.stopPropagation(); startEditCopier(d); }}
                                      className="p-3 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 active:scale-90 transition-all">
                                      <Pencil className="w-5 h-5 text-blue-400" />
                                    </button>
                                    <button onClick={(e) => { e.stopPropagation(); handleDeleteCopier(d.id); }}
                                      className="p-3 rounded-lg bg-red-500/10 hover:bg-red-500/20 active:scale-90 transition-all">
                                      <Trash2 className="w-5 h-5 text-red-400" />
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Toner entries */}
                      <div className="px-6 py-4">
                        {modelToner.length > 0 ? (
                          <div className="space-y-2">
                            {modelToner.map((item) => (
                              <div key={item.id}>
                                {editingTonerId === item.id ? (
                                  <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
                                    <div className="grid grid-cols-2 gap-3">
                                      <div>
                                        <label className="block text-xs text-white/40 mb-1">Color</label>
                                        <select
                                          value={editingToner.color}
                                          onChange={(e) => setEditingToner({ ...editingToner, color: e.target.value })}
                                          className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none"
                                        >
                                          <option value="Black" className="bg-gray-900">Black</option>
                                          {isColor && <option value="Cyan" className="bg-gray-900">Cyan</option>}
                                          {isColor && <option value="Magenta" className="bg-gray-900">Magenta</option>}
                                          {isColor && <option value="Yellow" className="bg-gray-900">Yellow</option>}
                                        </select>
                                      </div>
                                      <div>
                                        <label className="block text-xs text-white/40 mb-1">Quantity</label>
                                        <input type="number" value={editingToner.quantity}
                                          onChange={(e) => setEditingToner({ ...editingToner, quantity: parseInt(e.target.value) || 0 })}
                                          className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none" />
                                      </div>
                                    </div>
                                    <div className="grid grid-cols-3 gap-3">
                                      <div>
                                        <label className="block text-xs text-white/40 mb-1">Part Number</label>
                                        <input type="text" value={editingToner.partNumber}
                                          onChange={(e) => setEditingToner({ ...editingToner, partNumber: e.target.value })}
                                          className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none" />
                                      </div>
                                      <div>
                                        <label className="block text-xs text-white/40 mb-1">Barcode</label>
                                        <input type="text" value={editingToner.barcode}
                                          onChange={(e) => setEditingToner({ ...editingToner, barcode: e.target.value })}
                                          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.currentTarget.closest("div")?.nextElementSibling?.querySelector("input") as HTMLInputElement)?.focus(); } }}
                                          className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none" />
                                      </div>
                                      <div>
                                        <label className="block text-xs text-white/40 mb-1">Barcode 2</label>
                                        <input type="text" value={editingToner.barcode2}
                                          onChange={(e) => setEditingToner({ ...editingToner, barcode2: e.target.value })}
                                          onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
                                          className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none" />
                                      </div>
                                    </div>
                                    <div className="flex gap-2 justify-end">
                                      <button onClick={saveEditToner} disabled={saving}
                                        className="px-4 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 transition-all flex items-center gap-2">
                                        <Check className="w-4 h-4 text-emerald-400" /><span className="text-emerald-400 text-sm">Save</span>
                                      </button>
                                      <button onClick={cancelEditToner}
                                        className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-all flex items-center gap-2">
                                        <X className="w-4 h-4 text-white/70" /><span className="text-white/70 text-sm">Cancel</span>
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex items-center justify-between p-3 rounded-xl bg-white/3 hover:bg-white/5 transition-all">
                                    <div className="flex items-center gap-4">
                                      <div className={`w-3 h-3 rounded-full ${
                                        item.color.toLowerCase() === "cyan" ? "bg-cyan-400" :
                                        item.color.toLowerCase() === "magenta" ? "bg-pink-400" :
                                        item.color.toLowerCase() === "yellow" ? "bg-yellow-400" : "bg-gray-400"
                                      }`} />
                                      <div>
                                        <span className="text-white font-medium">{item.color}</span>
                                        {item.partNumber && <span className="text-white/40 text-sm ml-2">{item.partNumber}</span>}
                                        {item.barcode && <span className="text-white/30 text-xs ml-2">BC: {item.barcode}</span>}{item.barcode2 && <span className="text-white/30 text-xs ml-2">BC2: {item.barcode2}</span>}
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                      <div className={`text-lg font-bold ${item.quantity === 0 ? "text-red-400" : item.quantity < 3 ? "text-amber-400" : "text-white"}`}>
                                        {item.quantity}
                                      </div>
                                      <button onClick={() => startEditToner(item)} className="p-2 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 active:scale-90 transition-all">
                                        <Pencil className="w-4 h-4 text-blue-400" />
                                      </button>
                                      <button onClick={() => handleDeleteToner(item.id)} className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 active:scale-90 transition-all">
                                        <Trash2 className="w-4 h-4 text-red-400" />
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-white/30 text-sm">No toner types set up</p>
                        )}

                        {/* Add toner for this model */}
                        {selectedModelForToner === model ? (
                          <form onSubmit={(e) => { e.preventDefault(); handleAddToner(e); }} className="mt-4 p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
                            <h4 className="text-sm font-semibold text-white/70">Add toner for {model}</h4>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs text-white/40 mb-1">Color</label>
                                {isColor ? (
                                  <select value={newToner.color} onChange={(e) => setNewToner({ ...newToner, color: e.target.value })}
                                    className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none">
                                    <option value="Black" className="bg-gray-900">Black</option>
                                    <option value="Cyan" className="bg-gray-900">Cyan</option>
                                    <option value="Magenta" className="bg-gray-900">Magenta</option>
                                    <option value="Yellow" className="bg-gray-900">Yellow</option>
                                  </select>
                                ) : (
                                  <div className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white/60 text-sm">Black (B&W)</div>
                                )}
                              </div>
                              <div>
                                <label className="block text-xs text-white/40 mb-1">Quantity</label>
                                <input type="number" value={newToner.quantity} min="0"
                                  onChange={(e) => setNewToner({ ...newToner, quantity: parseInt(e.target.value) || 0 })}
                                  className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none" />
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs text-white/40 mb-1">Part Number</label>
                                <input type="text" value={newToner.partNumber} placeholder="e.g., TK-5234K"
                                  onChange={(e) => setNewToner({ ...newToner, partNumber: e.target.value })}
                                  className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm placeholder-white/30 focus:outline-none" />
                              </div>
                              <div>
                                <label className="block text-xs text-white/40 mb-1">Barcode</label>
                                <input type="text" value={newToner.barcode} placeholder="Scan or type"
                                  onChange={(e) => setNewToner({ ...newToner, barcode: e.target.value })}
                                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.currentTarget.closest("div")?.nextElementSibling?.querySelector("input") as HTMLInputElement)?.focus(); } }}
                                  className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm placeholder-white/30 focus:outline-none" />
                              </div>
                              <div>
                                <label className="block text-xs text-white/40 mb-1">Barcode 2</label>
                                <input type="text" value={newToner.barcode2} placeholder="Optional"
                                  onChange={(e) => setNewToner({ ...newToner, barcode2: e.target.value })}
                                  onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
                                  className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm placeholder-white/30 focus:outline-none" />
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button type="submit" disabled={saving}
                                className="px-4 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 active:scale-95 transition-all flex items-center gap-2 disabled:opacity-50">
                                <Plus className="w-4 h-4 text-emerald-400" />
                                <span className="text-emerald-400 text-sm">{saving ? "Adding..." : "Add"}</span>
                              </button>
                              <button type="button" onClick={() => { setSelectedModelForToner(""); setNewToner({ color: "Black", modelCompatibility: "", quantity: 0, partNumber: "", barcode: "", barcode2: "" }); }}
                                className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-all">
                                <span className="text-white/70 text-sm">Cancel</span>
                              </button>
                            </div>
                          </form>
                        ) : (
                          <>
                          <div className="flex gap-2 mt-3">
                          <button
                            onClick={() => {
                              setSelectedModelForToner(model);
                              setNewToner({ color: isColor ? "Black" : "Black", modelCompatibility: model, quantity: 0, partNumber: "", barcode: "", barcode2: "" });
                            }}
                            className="px-4 py-2 rounded-lg bg-white/5 border border-white/8 hover:bg-white/8 active:scale-95 transition-all flex items-center gap-2"
                          >
                            <Plus className="w-4 h-4 text-white/50" />
                            <span className="text-white/50 text-sm">Add toner type</span>
                          </button>
                          <button
                            onClick={() => {
                              const mfr = devices[0]?.manufacturer || "";
                              const q = `${mfr} ${model} toner cartridge part number`.trim();
                              window.open(`https://www.google.com/search?q=${encodeURIComponent(q)}`, "_blank");
                            }}
                            className="px-4 py-2 rounded-lg bg-blue-500/10 border border-blue-500/20 hover:bg-blue-500/15 active:scale-95 transition-all flex items-center gap-2"
                          >
                            <Search className="w-4 h-4 text-blue-400" />
                            <span className="text-blue-400 text-sm">Search Toner</span>
                          </button>
                          </div>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* Edit Toner Tab */}
        {activeTab === "edit-toner" && (
          <div className="max-w-4xl mx-auto">
            {/* Search/filter */}
            <div className="mb-6 space-y-3">
              <input
                type="text"
                value={copierSearch}
                onChange={(e) => setCopierSearch(e.target.value)}
                placeholder="Search toner by color, model, or part number..."
                className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/10 text-white text-lg placeholder-white/30 focus:outline-none focus:border-red-300/50 backdrop-blur-xl"
              />
            </div>

            <div className="space-y-2">
              {inventory
                .filter((item) => {
                  if (!copierSearch.trim()) return true;
                  const q = copierSearch.toLowerCase();
                  return item.color.toLowerCase().includes(q) ||
                    item.modelCompatibility.toLowerCase().includes(q) ||
                    (item.partNumber || "").toLowerCase().includes(q) ||
                    (item.barcode || "").toLowerCase().includes(q) || (item.barcode2 || "").toLowerCase().includes(q) ||
                    fullCopiers.some((c) => modelsMatch(c.model, item.modelCompatibility) && (c.manufacturer || "").toLowerCase().includes(q));
                })
                .map((item) => (
                  <div key={item.id}>
                    {editingTonerId === item.id ? (
                      <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs text-white/40 mb-1">Color</label>
                            <select value={editingToner.color}
                              onChange={(e) => setEditingToner({ ...editingToner, color: e.target.value })}
                              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none">
                              <option value="Black" className="bg-gray-900">Black</option>
                              <option value="Cyan" className="bg-gray-900">Cyan</option>
                              <option value="Magenta" className="bg-gray-900">Magenta</option>
                              <option value="Yellow" className="bg-gray-900">Yellow</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs text-white/40 mb-1">Quantity</label>
                            <input type="number" value={editingToner.quantity}
                              onChange={(e) => setEditingToner({ ...editingToner, quantity: parseInt(e.target.value) || 0 })}
                              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none" />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs text-white/40 mb-1">Model Compatibility</label>
                          <input type="text" value={editingToner.modelCompatibility}
                            onChange={(e) => setEditingToner({ ...editingToner, modelCompatibility: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none" />
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs text-white/40 mb-1">Part Number</label>
                            <input type="text" value={editingToner.partNumber}
                              onChange={(e) => setEditingToner({ ...editingToner, partNumber: e.target.value })}
                              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none" />
                          </div>
                          <div>
                            <label className="block text-xs text-white/40 mb-1">Barcode</label>
                            <input type="text" value={editingToner.barcode}
                              onChange={(e) => setEditingToner({ ...editingToner, barcode: e.target.value })}
                              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.currentTarget.closest("div")?.nextElementSibling?.querySelector("input") as HTMLInputElement)?.focus(); } }}
                              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none" />
                          </div>
                          <div>
                            <label className="block text-xs text-white/40 mb-1">Barcode 2</label>
                            <input type="text" value={editingToner.barcode2}
                              onChange={(e) => setEditingToner({ ...editingToner, barcode2: e.target.value })}
                              onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
                              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none" />
                          </div>
                        </div>
                        <div className="flex gap-2 justify-end">
                          <button onClick={saveEditToner} disabled={saving}
                            className="px-4 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 transition-all flex items-center gap-2">
                            <Check className="w-4 h-4 text-emerald-400" /><span className="text-emerald-400 text-sm">Save</span>
                          </button>
                          <button onClick={cancelEditToner}
                            className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-all flex items-center gap-2">
                            <X className="w-4 h-4 text-white/70" /><span className="text-white/70 text-sm">Cancel</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between p-4 rounded-xl bg-white/3 hover:bg-white/5 border border-white/5 transition-all">
                        <div className="flex items-center gap-4 flex-1 min-w-0">
                          <div className={`w-3 h-3 rounded-full flex-shrink-0 ${
                            item.color.toLowerCase() === "cyan" ? "bg-cyan-400" :
                            item.color.toLowerCase() === "magenta" ? "bg-pink-400" :
                            item.color.toLowerCase() === "yellow" ? "bg-yellow-400" : "bg-gray-400"
                          }`} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-white font-semibold">{item.color}</span>
                              <span className="text-white/50 text-sm">— {item.modelCompatibility}</span>
                            </div>
                            <div className="flex items-center gap-3 mt-0.5">
                              {item.partNumber && <span className="text-xs text-white/35">Part: {item.partNumber}</span>}
                              {item.barcode && <span className="text-xs text-white/35">BC: {item.barcode}</span>}{item.barcode2 && <span className="text-xs text-white/35">BC2: {item.barcode2}</span>}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 ml-3">
                          <div className={`text-lg font-bold ${item.quantity === 0 ? "text-red-400" : item.quantity < 3 ? "text-amber-400" : "text-white"}`}>
                            {item.quantity}
                          </div>
                          <button onClick={() => startEditToner(item)}
                            className="p-2 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 active:scale-90 transition-all">
                            <Pencil className="w-4 h-4 text-blue-400" />
                          </button>
                          <button onClick={() => handleDeleteToner(item.id)}
                            className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 active:scale-90 transition-all">
                            <Trash2 className="w-4 h-4 text-red-400" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              {inventory.length === 0 && (
                <div className="text-center py-12 text-white/30 text-lg">No toner types set up yet</div>
              )}
            </div>
          </div>
        )}

        {/* Export Tab */}
        {/* Footer */}
        <div className="max-w-4xl mx-auto mt-8 text-center">
          <p className="text-white/40 text-sm">
            Changes will take effect immediately after saving
          </p>
        </div>
      </div>

      {/* Export Tab */}
      {activeTab === "export" && (
        <div className="max-w-4xl mx-auto">
          <ExportBuilder copiers={fullCopiers} inventory={inventory} />
        </div>
      )}

      {/* Buildings Tab */}
      {activeTab === "buildings" && (
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Add Building */}
          <div className="rounded-2xl backdrop-blur-xl p-6" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}>
            <h3 className="text-lg font-bold text-white mb-4">Add Building</h3>
            <div className="flex gap-3">
              <input type="text" value={newBuildingName} onChange={(e) => setNewBuildingName(e.target.value)}
                placeholder="Building name..." onKeyDown={(e) => {
                  if (e.key === "Enter" && newBuildingName.trim()) {
                    const updated = [...buildings, { name: newBuildingName.trim(), rooms: [] }];
                    setBuildings(updated);
                    fetch("/api/settings/buildings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ buildings: updated }) });
                    setNewBuildingName("");
                  }
                }}
                className="flex-1 px-4 py-3 rounded-xl text-lg text-white placeholder-white/20 focus:outline-none"
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }} />
              <button onClick={() => {
                if (!newBuildingName.trim()) return;
                const updated = [...buildings, { name: newBuildingName.trim(), rooms: [] }];
                setBuildings(updated);
                fetch("/api/settings/buildings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ buildings: updated }) });
                setNewBuildingName("");
              }} className="px-6 py-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500/20 active:scale-95 transition-all">
                <Plus className="w-5 h-5 text-emerald-400" />
              </button>
            </div>
          </div>

          {/* Building List */}
          {[...buildings].sort((a, b) => a.name.localeCompare(b.name)).map((b) => {
            const bIdx = buildings.findIndex((x) => x.name === b.name);
            return (
            <div key={bIdx} className="rounded-2xl backdrop-blur-xl p-6" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-white/40" />
                  {b.name}
                </h3>
                <button onClick={() => {
                  const updated = buildings.filter((_, i) => i !== bIdx);
                  setBuildings(updated);
                  fetch("/api/settings/buildings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ buildings: updated }) });
                }} className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 active:scale-90 transition-all">
                  <Trash2 className="w-4 h-4 text-red-400" />
                </button>
              </div>

              {/* Rooms */}
              <div className="space-y-2 mb-4">
                {[...b.rooms].sort((a, b) => a.localeCompare(b)).map((room) => {
                  const rIdx = b.rooms.indexOf(room);
                  return (
                  <div key={rIdx} className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/3 border border-white/5">
                    <span className="text-white text-base">{room}</span>
                    <button onClick={() => {
                      const updated = [...buildings];
                      updated[bIdx].rooms = updated[bIdx].rooms.filter((_, i) => i !== rIdx);
                      setBuildings(updated);
                      fetch("/api/settings/buildings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ buildings: updated }) });
                    }} className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 active:scale-90 transition-all">
                      <X className="w-4 h-4 text-red-400" />
                    </button>
                  </div>
                ); })}
                {b.rooms.length === 0 && <p className="text-white/20 text-sm italic px-4">No rooms yet</p>}
              </div>

              {/* Add Room */}
              {editingBuildingIdx === bIdx ? (
                <div className="flex gap-3">
                  <input type="text" value={newRoomName} onChange={(e) => setNewRoomName(e.target.value)}
                    placeholder="Room name or number..." autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && newRoomName.trim()) {
                        const updated = [...buildings];
                        updated[bIdx].rooms = [...updated[bIdx].rooms, newRoomName.trim()];
                        setBuildings(updated);
                        fetch("/api/settings/buildings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ buildings: updated }) });
                        setNewRoomName("");
                      }
                      if (e.key === "Escape") { setEditingBuildingIdx(null); setNewRoomName(""); }
                    }}
                    className="flex-1 px-4 py-3 rounded-xl text-base text-white placeholder-white/20 focus:outline-none"
                    style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }} />
                  <button onClick={() => {
                    if (!newRoomName.trim()) return;
                    const updated = [...buildings];
                    updated[bIdx].rooms = [...updated[bIdx].rooms, newRoomName.trim()];
                    setBuildings(updated);
                    fetch("/api/settings/buildings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ buildings: updated }) });
                    setNewRoomName("");
                  }} className="px-5 py-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500/20 active:scale-95 transition-all">
                    <Plus className="w-5 h-5 text-emerald-400" />
                  </button>
                  <button onClick={() => { setEditingBuildingIdx(null); setNewRoomName(""); }}
                    className="px-5 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 active:scale-95 transition-all">
                    <X className="w-5 h-5 text-white/50" />
                  </button>
                </div>
              ) : (
                <button onClick={() => { setEditingBuildingIdx(bIdx); setNewRoomName(""); }}
                  className="w-full py-3 rounded-xl bg-white/3 border border-white/8 hover:bg-white/6 active:scale-[0.98] transition-all text-white/40 text-base flex items-center justify-center gap-2">
                  <Plus className="w-4 h-4" /> Add Room
                </button>
              )}
            </div>
          ); })}

          {buildings.length === 0 && (
            <div className="text-center py-16">
              <MapPin className="w-16 h-16 text-white/10 mx-auto mb-4" />
              <p className="text-white/25 text-xl">No buildings yet</p>
              <p className="text-white/15 text-base mt-1">Add buildings and rooms above</p>
            </div>
          )}
        </div>
      )}

      {/* Admin Tab */}
    </div>
  );
}
