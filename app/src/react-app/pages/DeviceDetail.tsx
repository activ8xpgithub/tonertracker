import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { Printer, ArrowLeft, Loader2, Hash, Network, Tag, Package, StickyNote, Check, Pencil, X, Minus, PackageMinus, MapPin, Eye, EyeOff, Lock, ClipboardList, CheckCircle2, Clock, TrendingUp, TrendingDown } from "lucide-react";
import { useCopiers } from "@/react-app/hooks/useCopiers";
import { useInventory } from "@/react-app/hooks/useInventory";
import { modelsMatch, glassCard, getColorStyle, fmtDate, fmtTime, priorityColor as getPriorityColor, statusStyle } from "@/react-app/lib/utils";
import { BrandLogo } from "@/react-app/lib/brandLogos";

export default function DeviceDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { copiers, loading: copLoading, refetch: refetchCopiers } = useCopiers();
  const { inventory, loading: invLoading, checkOut, refetch: refetchInventory } = useInventory();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [buildings, setBuildings] = useState<{ name: string; rooms: string[] }[]>([]);
  const [showPass, setShowPass] = useState(false);
  const [checkingOut, setCheckingOut] = useState<number | null>(null);
  const [checkoutSuccess, setCheckoutSuccess] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "", manufacturer: "", model: "", isColor: true,
    ipAddress: "", serialNumber: "", assetNumber: "",
    isActive: true, notes: "", building: "", room: "",
    adminUser: "", adminPass: "",
  });

  const device = copiers.find((c) => c.id === parseInt(id || "0"));
  const toners = device ? inventory.filter((i) => modelsMatch(i.modelCompatibility, device.model)) : [];

  useEffect(() => {
    fetch("/api/settings/buildings").then(r => r.json()).then(d => setBuildings(d.buildings || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (device) {
      setForm({
        name: device.name, manufacturer: device.manufacturer || "",
        model: device.model, isColor: device.isColor ?? true,
        ipAddress: device.ipAddress || "", serialNumber: device.serialNumber || "",
        assetNumber: device.assetNumber || "", isActive: device.isActive !== false,
        notes: device.notes || "", building: device.building || "", room: device.room || "", adminUser: device.adminUser || "", adminPass: device.adminPass || "",
      });
    }
  }, [device]);

  const saveDevice = async () => {
    if (!device) return;
    setSaving(true);
    try {
      await fetch(`/api/copiers/${device.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      await refetchCopiers();
      setEditing(false);
    } catch (e) { console.error(e); }
    finally { setSaving(false); }
  };

  const cancelEdit = () => {
    if (!device) return;
    setForm({
      name: device.name, manufacturer: device.manufacturer || "",
      model: device.model, isColor: device.isColor ?? true,
      ipAddress: device.ipAddress || "", serialNumber: device.serialNumber || "",
      assetNumber: device.assetNumber || "", isActive: device.isActive !== false,
      notes: device.notes || "", building: device.building || "", room: device.room || "", adminUser: device.adminUser || "", adminPass: device.adminPass || "",
    });
    setEditing(false);
  };

  const handleCheckOut = async (tonerId: number, color: string) => {
    if (!device) return;
    setCheckingOut(tonerId);
    try {
      await checkOut(tonerId, 1, device.id, `Checked out from device page: ${device.name}`);
      await refetchInventory();
      setCheckoutSuccess(color);
      setTimeout(() => setCheckoutSuccess(null), 2000);
    } catch (e) { console.error(e); }
    finally { setCheckingOut(null); }
  };

  if (copLoading || invLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-white/30 animate-spin" />
      </div>
    );
  }

  if (!device) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center p-6">
        <Printer className="w-16 h-16 text-white/10 mb-6" />
        <h1 className="text-2xl font-bold text-white mb-2">Device Not Found</h1>
        <p className="text-white/40 mb-8">This device may have been removed.</p>
        <button onClick={() => navigate("/")} className="px-6 py-3 rounded-xl bg-white/10 text-white hover:bg-white/15 transition-all">
          Go Home
        </button>
      </div>
    );
  }

  const totalStock = toners.reduce((s, t) => s + t.quantity, 0);
  const inputClass = "w-full px-4 py-3 rounded-xl text-lg text-white placeholder-white/20 focus:outline-none transition-all";
  const inputStyle = { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)" };

  return (
    <div className="min-h-screen bg-black relative">
      <div className="fixed inset-0 bg-black">
        <div className="absolute inset-0" style={{
          background: "radial-gradient(ellipse at 50% 0%, rgba(0,200,255,0.04) 0%, transparent 50%)"
        }} />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto p-6">
        <style>{`
          .shimmer-cmyk {
            background: linear-gradient(
              110deg,
              transparent 25%,
              rgba(0,200,255,0.15) 35%,
              rgba(236,72,153,0.2) 45%,
              rgba(250,204,21,0.2) 55%,
              rgba(0,200,255,0.15) 65%,
              transparent 75%
            );
            background-size: 400% 100%;
            animation: shimmer 6s ease-in-out infinite;
          }
          .shimmer-bw {
            background: linear-gradient(
              110deg,
              transparent 25%,
              rgba(255,255,255,0.06) 35%,
              rgba(255,255,255,0.12) 50%,
              rgba(255,255,255,0.06) 65%,
              transparent 75%
            );
            background-size: 400% 100%;
            animation: shimmer 6s ease-in-out infinite;
          }
          @keyframes shimmer {
            0% { background-position: 200% 0; }
            100% { background-position: -200% 0; }
          }
        `}</style>
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <button onClick={() => navigate(-1)}
            className="p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 active:scale-95 transition-all">
            <ArrowLeft className="w-6 h-6 text-white/60" />
          </button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-white">Device Info</h1>
          </div>
          {!editing ? (
            <button onClick={() => setEditing(true)}
              className="px-5 py-3 rounded-xl bg-blue-500/10 border border-blue-500/25 hover:bg-blue-500/15 active:scale-95 transition-all flex items-center gap-2">
              <Pencil className="w-5 h-5 text-blue-400" />
              <span className="text-blue-400 font-medium">Edit</span>
            </button>
          ) : (
            <div className="flex gap-2">
              <button onClick={saveDevice} disabled={saving}
                className="px-5 py-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500/20 active:scale-95 transition-all flex items-center gap-2">
                <Check className="w-5 h-5 text-emerald-400" />
                <span className="text-emerald-400 font-medium">{saving ? "Saving..." : "Save"}</span>
              </button>
              <button onClick={cancelEdit}
                className="px-5 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 active:scale-95 transition-all flex items-center gap-2">
                <X className="w-5 h-5 text-white/50" />
                <span className="text-white/50 font-medium">Cancel</span>
              </button>
            </div>
          )}
        </div>

        {/* Device Card - full width when editing */}
        {editing && (
          <div className="rounded-2xl p-6 mb-6" style={{ ...glassCard, border: "1px solid rgba(255,255,255,0.1)" }}>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-white/40 mb-1">Device Name</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={inputClass} style={inputStyle} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-white/40 mb-1">Manufacturer</label>
                  <input type="text" value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
                    placeholder="e.g., Kyocera" className={inputClass} style={inputStyle} />
                </div>
                <div>
                  <label className="block text-sm text-white/40 mb-1">Model</label>
                  <input type="text" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })}
                    className={inputClass} style={inputStyle} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-white/40 mb-1">IP Address</label>
                  <input type="text" value={form.ipAddress} onChange={(e) => setForm({ ...form, ipAddress: e.target.value })}
                    placeholder="192.168.1.100" className={inputClass} style={inputStyle} />
                </div>
                <div>
                  <label className="block text-sm text-white/40 mb-1">Type</label>
                  <button type="button" onClick={() => setForm({ ...form, isColor: !form.isColor })}
                    className={`w-full px-4 py-3 rounded-xl text-lg font-medium transition-all ${
                      form.isColor ? "bg-cyan-500/15 border border-cyan-500/30 text-cyan-400" : "bg-gray-500/15 border border-gray-500/30 text-gray-400"
                    }`}>
                    {form.isColor ? "Color (CMYK)" : "B&W (Black only)"}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-white/40 mb-1">Serial Number</label>
                  <input type="text" value={form.serialNumber} onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
                    className={inputClass} style={inputStyle} />
                </div>
                <div>
                  <label className="block text-sm text-white/40 mb-1">Asset Number</label>
                  <input type="text" value={form.assetNumber} onChange={(e) => setForm({ ...form, assetNumber: e.target.value })}
                    className={inputClass} style={inputStyle} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-white/40 mb-1">Building</label>
                  <select value={form.building} onChange={(e) => setForm({ ...form, building: e.target.value, room: "" })}
                    className={inputClass} style={{ ...inputStyle, colorScheme: "dark" }}>
                    <option value="" className="bg-gray-900 text-white">— None —</option>
                    {[...buildings].sort((a, b) => a.name.localeCompare(b.name)).map((b) => <option key={b.name} value={b.name} className="bg-gray-900 text-white">{b.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-white/40 mb-1">Room</label>
                  <input type="text" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })}
                    placeholder="Room number or name..."
                    list="room-suggestions"
                    className={inputClass} style={inputStyle} />
                  {form.building && (buildings.find((b) => b.name === form.building)?.rooms || []).length > 0 && (
                    <datalist id="room-suggestions">
                      {(buildings.find((b) => b.name === form.building)?.rooms || []).map((r) => <option key={r} value={r} />)}
                    </datalist>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3 py-2">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="w-7 h-7 rounded border-white/20 accent-emerald-500" />
                <span className={`text-lg font-medium ${form.isActive ? "text-emerald-400" : "text-red-400"}`}>
                  {form.isActive ? "Active & In Use" : "Inactive / Not In Use"}
                </span>
              </div>
              <div>
                <label className="block text-sm text-white/40 mb-1">Notes</label>
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Location details, maintenance history, issues..."
                  rows={4} className={`${inputClass} resize-none`} style={inputStyle} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-white/40 mb-1">Admin Username</label>
                  <input type="text" value={form.adminUser} onChange={(e) => setForm({ ...form, adminUser: e.target.value })}
                    placeholder="admin" className={inputClass} style={inputStyle} />
                </div>
                <div>
                  <label className="block text-sm text-white/40 mb-1">Admin Password</label>
                  <input type="text" value={form.adminPass} onChange={(e) => setForm({ ...form, adminPass: e.target.value })}
                    placeholder="password" className={inputClass} style={inputStyle} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 3-Pane Grid (view mode only) */}
        {!editing && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* LEFT PANE: Device Info + Notes + Admin */}
            <div className="space-y-6">
              {/* Device Info Card */}
              <div className="rounded-2xl p-6" style={{ ...glassCard, border: "1px solid rgba(255,255,255,0.1)" }}>
                <div className="mb-6 text-center">
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10 relative overflow-hidden inline-block mb-4">
                    <div className={`absolute inset-0 ${device.isColor ? "shimmer-cmyk" : "shimmer-bw"}`} />
                    {device.manufacturer ? (
                      <BrandLogo brand={device.manufacturer} className="h-10 relative z-10" />
                    ) : (
                      <Printer className="w-10 h-10 text-white/40 relative z-10" />
                    )}
                  </div>
                  <h2 className="text-2xl font-black text-white mb-1">{device.name}</h2>
                  <p className="text-base text-white/50 mb-3">{device.manufacturer ? `${device.manufacturer} ` : ""}{device.model}</p>
                  <div className="flex items-center gap-2 justify-center flex-wrap">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                      device.isColor ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/25" : "bg-gray-500/15 text-gray-400 border border-gray-500/25"
                    }`}>
                      {device.isColor ? "Color" : "B&W"}
                    </span>
                    {device.isActive === false ? (
                      <span className="text-xs px-2.5 py-1 rounded-full bg-red-500/20 text-red-300 border border-red-500/30 font-semibold">Inactive</span>
                    ) : (
                      <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">Active</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {device.ipAddress && (
                    <div className="rounded-xl p-3 bg-white/3 border border-white/5">
                      <div className="flex items-center gap-2 mb-0.5">
                        <Network className="w-3.5 h-3.5 text-white/30" />
                        <span className="text-xs text-white/30 uppercase tracking-wider">IP Address</span>
                      </div>
                      <p className="text-base text-white font-medium">{device.ipAddress}</p>
                    </div>
                  )}
                  {device.serialNumber && (
                    <div className="rounded-xl p-3 bg-white/3 border border-white/5">
                      <div className="flex items-center gap-2 mb-0.5">
                        <Hash className="w-3.5 h-3.5 text-white/30" />
                        <span className="text-xs text-white/30 uppercase tracking-wider">Serial Number</span>
                      </div>
                      <p className="text-base text-white font-medium break-all">{device.serialNumber}</p>
                    </div>
                  )}
                  {device.assetNumber && (
                    <div className="rounded-xl p-3 bg-white/3 border border-white/5">
                      <div className="flex items-center gap-2 mb-0.5">
                        <Tag className="w-3.5 h-3.5 text-white/30" />
                        <span className="text-xs text-white/30 uppercase tracking-wider">Asset Number</span>
                      </div>
                      <p className="text-base text-white font-medium">{device.assetNumber}</p>
                    </div>
                  )}
                  {(device.building || device.room) && (
                    <div className="rounded-xl p-3 bg-white/3 border border-white/5">
                      <div className="flex items-center gap-2 mb-0.5">
                        <MapPin className="w-3.5 h-3.5 text-white/30" />
                        <span className="text-xs text-white/30 uppercase tracking-wider">Location</span>
                      </div>
                      <p className="text-base text-white font-medium">{[device.building, device.room].filter(Boolean).join(" — ")}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Notes */}
              <div className="rounded-2xl p-6" style={{ ...glassCard, border: "1px solid rgba(255,255,255,0.1)" }}>
                <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                  <StickyNote className="w-4 h-4 text-white/40" />
                  Notes
                </h3>
                <div className="text-base text-white/60 whitespace-pre-wrap">
                  {device.notes || <span className="text-white/20 italic">No notes — tap Edit to add</span>}
                </div>
              </div>

              {/* Admin Credentials */}
              {(device.adminUser || device.adminPass) && (
                <div className="rounded-2xl p-6" style={{ ...glassCard, border: "1px solid rgba(255,255,255,0.1)" }}>
                  <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                    <Lock className="w-4 h-4 text-white/40" />
                    Admin Login
                  </h3>
                  <div className="space-y-3">
                    {device.adminUser && (
                      <div className="rounded-xl p-3 bg-white/3 border border-white/5">
                        <span className="text-xs text-white/30 uppercase tracking-wider">Username</span>
                        <p className="text-base text-white font-medium mt-0.5">{device.adminUser}</p>
                      </div>
                    )}
                    {device.adminPass && (
                      <div className="rounded-xl p-3 bg-white/3 border border-white/5">
                        <span className="text-xs text-white/30 uppercase tracking-wider">Password</span>
                        <div className="flex items-center gap-2 mt-0.5">
                          <p className="text-base text-white font-medium flex-1">
                            {showPass ? device.adminPass : "••••••••"}
                          </p>
                          <button onClick={() => setShowPass(!showPass)}
                            className="p-2 rounded-lg hover:bg-white/10 transition-all active:scale-90">
                            {showPass ? <EyeOff className="w-4 h-4 text-white/40" /> : <Eye className="w-4 h-4 text-white/40" />}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* MIDDLE PANE: Toner Levels + Toner Stock + Checkout */}
            <div className="space-y-6">
              {device.toners.length > 0 && (
                <div className="rounded-2xl p-6" style={{ ...glassCard, border: "1px solid rgba(255,255,255,0.1)" }}>
                  <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                    <Printer className="w-4 h-4 text-white/40" />
                    Toner Levels
                    <span className="ml-auto text-xs text-white/25 font-normal">via SNMP</span>
                  </h3>
                  <div className="space-y-3">
                    {(['black','cyan','magenta','yellow'] as const).map(color => {
                      const t = device.toners.find(t => t.color === color)
                      if (!t) return null
                      const low = t.level <= 15
                      const warn = t.level <= 30 && t.level > 15
                      const barColor = low ? 'bg-red-500'
                        : warn ? 'bg-yellow-400'
                        : color === 'black'   ? 'bg-zinc-400'
                        : color === 'cyan'    ? 'bg-cyan-400'
                        : color === 'magenta' ? 'bg-pink-400'
                        : 'bg-yellow-300'
                      const labelColor = low ? 'text-red-400' : warn ? 'text-yellow-400' : 'text-white/60'
                      return (
                        <div key={color}>
                          <div className="flex items-center justify-between mb-1">
                            <span className={`text-sm font-medium capitalize ${labelColor}`}>{t.name || color}</span>
                            <div className="flex items-center gap-2">
                              {low && <span className="text-xs text-red-400 font-semibold">Critical</span>}
                              {warn && <span className="text-xs text-yellow-400 font-semibold">Low</span>}
                              <span className={`text-sm font-bold tabular-nums ${labelColor}`}>{t.level}%</span>
                            </div>
                          </div>
                          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                            <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${t.level}%` }} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
              <div className="rounded-2xl p-6" style={{ ...glassCard, border: "1px solid rgba(255,255,255,0.1)" }}>
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <Package className="w-4 h-4 text-white/40" />
                  Compatible Toner
                  <span className={`ml-auto text-sm font-bold ${totalStock < 3 ? "text-red-400" : totalStock < 6 ? "text-amber-400" : "text-white/50"}`}>
                    {totalStock} total
                  </span>
                </h3>
                {checkoutSuccess && (
                  <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-center">
                    <span className="text-emerald-300 font-medium">✓ {checkoutSuccess} checked out</span>
                  </div>
                )}
                {toners.length === 0 ? (
                  <p className="text-white/30 text-center py-4">No toner set up for this model</p>
                ) : (
                  <div className="space-y-3">
                    {toners.map((t) => {
                      const cs = getColorStyle(t.color);
                      const isOut = checkingOut === t.id;
                      return (
                        <div key={t.id} className="flex items-center justify-between p-4 rounded-xl bg-white/3 border border-white/5">
                          <div className="flex items-center gap-3">
                            <div className={`w-4 h-4 rounded-full ${cs.bg} border ${cs.border}`} />
                            <div>
                              <span className={`text-lg font-semibold ${cs.text}`}>{t.color}</span>
                              {t.partNumber && <span className="text-sm text-white/35 ml-2">{t.partNumber}</span>}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={`text-2xl font-black ${t.quantity === 0 ? "text-red-400" : t.quantity < 3 ? "text-amber-400" : "text-white"}`}>
                              {t.quantity}
                            </span>
                            <button
                              onClick={() => handleCheckOut(t.id, t.color)}
                              disabled={t.quantity === 0 || isOut}
                              className={`px-4 py-3 rounded-xl flex items-center gap-2 active:scale-95 transition-all ${
                                t.quantity === 0
                                  ? "bg-white/3 border border-white/5 opacity-30 cursor-not-allowed"
                                  : "bg-orange-500/10 border border-orange-500/25 hover:bg-orange-500/15"
                              }`}>
                              <PackageMinus className={`w-5 h-5 ${t.quantity === 0 ? "text-white/30" : "text-orange-400"}`} />
                              <span className={`font-medium ${t.quantity === 0 ? "text-white/30" : "text-orange-300"}`}>
                                {isOut ? "..." : "-1"}
                              </span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Toner Activity */}
              <TonerActivity copierId={device.id} />
            </div>

            {/* RIGHT PANE: Work Orders */}
            <div>
              <WorkOrderHistory copierId={device.id} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function TonerActivity({ copierId }: { copierId: number }) {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    fetch(`/api/inventory/transactions?copierId=${copierId}`)
      .then((r) => r.json())
      .then((d) => setTransactions(Array.isArray(d) ? d : []))
      .catch(() => setTransactions([]))
      .finally(() => setLoading(false));
  }, [copierId]);

  const visible = showAll ? transactions : transactions.slice(0, 5);
  const checkOuts = transactions.filter((t) => t.transactionType === "check-out").length;
  const checkIns = transactions.filter((t) => t.transactionType === "check-in").length;

  return (
    <div className="rounded-2xl p-6 mb-6" style={{ ...glassCard, border: "1px solid rgba(255,255,255,0.1)" }}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-bold text-white flex items-center gap-2">
          <Package className="w-5 h-5 text-white/40" />
          Toner Activity ({transactions.length})
        </h3>
        <div className="flex gap-2">
          {checkOuts > 0 && <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/30">{checkOuts} out</span>}
          {checkIns > 0 && <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">{checkIns} in</span>}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-8 h-8 text-white/20 animate-spin" /></div>
      ) : transactions.length === 0 ? (
        <p className="text-white/20 text-center py-6 italic">No toner activity for this device</p>
      ) : (
        <>
          <div className="space-y-2">
            {visible.map((tx) => {
              const isIn = tx.transactionType === "check-in";
              return (
                <div key={tx.id} className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/3 border border-white/5">
                  <div className={`p-2 rounded-lg ${isIn ? "bg-emerald-500/15" : "bg-red-500/15"}`}>
                    {isIn
                      ? <TrendingUp className="w-4 h-4 text-emerald-400" />
                      : <TrendingDown className="w-4 h-4 text-red-400" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`font-bold ${isIn ? "text-emerald-400" : "text-red-400"}`}>{isIn ? "+" : "-"}{tx.quantity}</span>
                      <span className="text-white/70 text-sm">{tx.color}</span>
                      <span className="text-white/30 text-xs">{tx.modelCompatibility}</span>
                    </div>
                    {tx.notes && <p className="text-xs text-white/25 mt-0.5 italic">{tx.notes}</p>}
                  </div>
                  <div className="text-right text-xs text-white/30 flex-shrink-0">
                    <div>{fmtDate(tx.createdAt)}</div>
                    <div className="text-white/20">{fmtTime(tx.createdAt)}</div>
                  </div>
                </div>
              );
            })}
          </div>
          {transactions.length > 5 && (
            <button onClick={() => setShowAll(!showAll)}
              className="w-full mt-3 py-2 text-center text-sm text-cyan-400/60 hover:text-cyan-400 transition-colors">
              {showAll ? "Show less" : `Show all ${transactions.length} transactions`}
            </button>
          )}
        </>
      )}
    </div>
  );
}

function WorkOrderHistory({ copierId }: { copierId: number }) {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ description: "", priority: "normal", serviceProvider: "", resolution: "" });
  const [closingId, setClosingId] = useState<number | null>(null);
  const [closeResolution, setCloseResolution] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchOrders = () => {
    setLoading(true);
    fetch(`/api/work-orders?copierId=${copierId}`)
      .then((r) => r.json())
      .then((d) => setOrders(Array.isArray(d) ? d : []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchOrders(); }, [copierId]);

  const startEdit = (wo: any) => {
    setEditingId(wo.id);
    setEditForm({
      description: wo.description,
      priority: wo.priority,
      serviceProvider: wo.serviceProvider || "",
      resolution: wo.resolution || "",
    });
    setExpanded(wo.id);
  };

  const saveEdit = async (id: number) => {
    setSaving(true);
    try {
      await fetch(`/api/work-orders/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      setEditingId(null);
      fetchOrders();
    } catch (e) { console.error(e); }
    finally { setSaving(false); }
  };

  const closeWO = async (id: number) => {
    try {
      await fetch(`/api/work-orders/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "closed", resolution: closeResolution.trim() || null }),
      });
      setClosingId(null);
      setCloseResolution("");
      fetchOrders();
    } catch (e) { console.error(e); }
  };

  const reopenWO = async (id: number) => {
    try {
      await fetch(`/api/work-orders/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "open" }),
      });
      fetchOrders();
    } catch (e) { console.error(e); }
  };

  const inputClass = "w-full px-3 py-3 rounded-lg text-base text-white placeholder-white/20 focus:outline-none";
  const inputStyle = { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.15)" };

  const openCount = orders.filter((o) => o.status === "open").length;

  return (
    <div className="rounded-2xl p-6 mb-6" style={{ ...glassCard, border: "1px solid rgba(255,255,255,0.1)" }}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-bold text-white flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-white/40" />
          Work Orders ({orders.length})
          {openCount > 0 && <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">{openCount} open</span>}
        </h3>
        <button onClick={() => navigate(`/work-orders?device=${copierId}`)}
          className="px-4 py-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 hover:bg-cyan-500/15 active:scale-95 transition-all">
          <span className="text-cyan-400 text-sm font-medium">+ New</span>
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-8 h-8 text-white/20 animate-spin" /></div>
      ) : orders.length === 0 ? (
        <p className="text-white/20 text-center py-6 italic">No work orders for this device</p>
      ) : (
        <div className="space-y-2">
          {orders.map((wo) => {
            const ss = statusStyle(wo.status);
            const pc = getPriorityColor(wo.priority);
            const isExp = expanded === wo.id;
            const isEditing = editingId === wo.id;
            const isClosingThis = closingId === wo.id;

            return (
              <div key={wo.id} className="rounded-xl overflow-hidden bg-white/3 border border-white/5">
                <div className="flex items-center">
                  <button onClick={() => { setExpanded(isExp ? null : wo.id); if (isExp) { setEditingId(null); setClosingId(null); } }}
                    className="flex-1 px-4 py-3 flex items-center gap-3 text-left active:bg-white/3 transition-all">
                    <span className={`text-base font-mono font-bold ${ss.text}`}>{wo.woNumber}</span>
                    <span className={`px-1.5 py-0.5 rounded text-xs ${pc.bg} ${pc.text} capitalize`}>{wo.priority}</span>
                    <span className="text-sm text-white/50 flex-1 truncate">{wo.description}</span>
                    {wo.serviceProvider && <span className="text-xs text-cyan-400/50 truncate max-w-[100px]">{wo.serviceProvider}</span>}
                    <span className={`px-2 py-1 rounded text-xs font-semibold border ${ss.bg} ${ss.text}`}>{ss.label}</span>
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); if (!isExp) setExpanded(wo.id); startEdit(wo); }}
                    className="px-3 py-3 hover:bg-white/5 active:scale-90 transition-all" title="Edit">
                    <Pencil className="w-4 h-4 text-blue-400/60" />
                  </button>
                </div>

                {isExp && (
                  <div className="px-4 pb-4 space-y-3 border-t border-white/5 pt-3">
                    {isEditing ? (
                      /* Edit form */
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs text-white/30 mb-1">Problem Description</label>
                          <textarea value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                            rows={3} className={`${inputClass} resize-none`} style={inputStyle} />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs text-white/30 mb-1">Priority</label>
                            <div className="flex gap-2">
                              {(["low", "normal", "high"] as const).map((p) => (
                                <button key={p} onClick={() => setEditForm({ ...editForm, priority: p })}
                                  className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all capitalize ${
                                    editForm.priority === p ? `${getPriorityColor(p).bg} ${getPriorityColor(p).text} border border-white/15` : "bg-white/3 text-white/30 border border-white/5"
                                  }`}>{p}</button>
                              ))}
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs text-white/30 mb-1">Service Provider WO#</label>
                            <input type="text" value={editForm.serviceProvider}
                              onChange={(e) => setEditForm({ ...editForm, serviceProvider: e.target.value })}
                              placeholder="Provider work order number..."
                              className={inputClass} style={inputStyle} />
                          </div>
                        </div>
                        {wo.status === "closed" && (
                          <div>
                            <label className="block text-xs text-white/30 mb-1">Resolution</label>
                            <textarea value={editForm.resolution} onChange={(e) => setEditForm({ ...editForm, resolution: e.target.value })}
                              rows={2} className={`${inputClass} resize-none`} style={inputStyle} />
                          </div>
                        )}
                        <div className="flex gap-2">
                          <button onClick={() => saveEdit(wo.id)} disabled={saving}
                            className="px-5 py-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500/20 active:scale-95 transition-all flex items-center gap-2">
                            <Check className="w-4 h-4 text-emerald-400" /><span className="text-emerald-400 text-sm">{saving ? "Saving..." : "Save"}</span>
                          </button>
                          <button onClick={() => setEditingId(null)}
                            className="px-5 py-3 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 active:scale-95 transition-all">
                            <span className="text-white/50 text-sm">Cancel</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* View mode */
                      <>
                        <div className="text-sm text-white/40">
                          {fmtDate(wo.createdAt)} at {fmtTime(wo.createdAt)}
                          {wo.closedAt && <span className="ml-3 text-emerald-400/50">Closed {fmtDate(wo.closedAt)}</span>}
                        </div>
                        <p className="text-base text-white/60 whitespace-pre-wrap">{wo.description}</p>
                        {wo.serviceProvider && (
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-white/30 uppercase">Service Provider WO#:</span>
                            <span className="text-sm text-cyan-400">{wo.serviceProvider}</span>
                          </div>
                        )}
                        {wo.resolution && (
                          <div className="rounded-lg p-3 bg-emerald-500/5 border border-emerald-500/10">
                            <span className="text-xs text-emerald-400/40 uppercase">Resolution</span>
                            <p className="text-sm text-emerald-300/60 mt-1 whitespace-pre-wrap">{wo.resolution}</p>
                          </div>
                        )}

                        <div className="flex gap-2 flex-wrap pt-1">
                          <button onClick={() => startEdit(wo)}
                            className="px-4 py-2 rounded-lg bg-blue-500/10 border border-blue-500/20 hover:bg-blue-500/15 active:scale-95 transition-all flex items-center gap-2">
                            <Pencil className="w-4 h-4 text-blue-400" /><span className="text-blue-400 text-sm">Edit</span>
                          </button>

                          {wo.status === "open" ? (
                            isClosingThis ? (
                              <div className="flex gap-2 flex-1 min-w-0">
                                <input type="text" value={closeResolution} onChange={(e) => setCloseResolution(e.target.value)}
                                  placeholder="Resolution notes..."
                                  className="flex-1 min-w-0 px-3 py-2 rounded-lg text-sm text-white placeholder-white/20 focus:outline-none"
                                  style={inputStyle}
                                  onKeyDown={(e) => { if (e.key === "Enter") closeWO(wo.id); }} />
                                <button onClick={() => closeWO(wo.id)}
                                  className="px-4 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 active:scale-95 transition-all">
                                  <Check className="w-4 h-4 text-emerald-400" />
                                </button>
                                <button onClick={() => { setClosingId(null); setCloseResolution(""); }}
                                  className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 active:scale-95 transition-all">
                                  <X className="w-4 h-4 text-white/40" />
                                </button>
                              </div>
                            ) : (
                              <button onClick={() => setClosingId(wo.id)}
                                className="px-4 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/15 active:scale-95 transition-all flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-400" /><span className="text-emerald-400 text-sm">Close</span>
                              </button>
                            )
                          ) : (
                            <button onClick={() => reopenWO(wo.id)}
                              className="px-4 py-2 rounded-lg bg-amber-500/10 border border-amber-500/20 hover:bg-amber-500/15 active:scale-95 transition-all flex items-center gap-2">
                              <Clock className="w-4 h-4 text-amber-400" /><span className="text-amber-400 text-sm">Reopen</span>
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
