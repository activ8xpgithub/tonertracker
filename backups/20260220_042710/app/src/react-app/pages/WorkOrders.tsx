import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { ClipboardList, Plus, Search, Printer, AlertTriangle, Clock, CheckCircle2, X, ChevronDown, ChevronUp, Pencil, Check, Trash2 } from "lucide-react";
import { useCopiers } from "@/react-app/hooks/useCopiers";
import PageLayout from "@/react-app/components/PageLayout";
import { glassCard } from "@/react-app/lib/utils";
import { BrandLogo } from "@/react-app/lib/brandLogos";

interface WorkOrder {
  id: number;
  woNumber: string;
  copierId: number;
  description: string;
  status: string;
  resolution: string | null;
  priority: string;
  serviceProvider: string | null;
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
  copierName: string;
  copierModel: string;
  copierManufacturer: string | null;
  building: string | null;
  room: string | null;
}

export default function WorkOrders() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedDevice = searchParams.get("device");
  const { copiers } = useCopiers();
  const [orders, setOrders] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(!!preselectedDevice);
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState<"all" | "open" | "closed">("all");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [closingId, setClosingId] = useState<number | null>(null);
  const [resolution, setResolution] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ description: "", priority: "normal", serviceProvider: "", resolution: "" });
  const [editSaving, setEditSaving] = useState(false);
  const [showPurge, setShowPurge] = useState(false);
  const [purgeDays, setPurgeDays] = useState(90);
  const [purging, setPurging] = useState(false);
  const [purgeResult, setPurgeResult] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  const [selectedDevice, setSelectedDevice] = useState(preselectedDevice || "");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("normal");
  const [serviceProvider, setServiceProvider] = useState("");
  const [deviceSearch, setDeviceSearch] = useState("");
  const [success, setSuccess] = useState<string | null>(null);

  const fetchOrders = () => {
    setLoading(true);
    fetch("/api/work-orders")
      .then((r) => r.json())
      .then((data) => setOrders(Array.isArray(data) ? data : []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchOrders(); }, []);

  const handleSubmit = async () => {
    if (!selectedDevice || !description.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/work-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ copierId: parseInt(selectedDevice), description: description.trim(), priority, serviceProvider: serviceProvider.trim() || null }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccess(data.woNumber);
        setDescription("");
        setSelectedDevice("");
        setPriority("normal");
        setServiceProvider("");
        setCreating(false);
        fetchOrders();
        setTimeout(() => setSuccess(null), 4000);
      }
    } catch (e) { console.error(e); }
    finally { setSubmitting(false); }
  };

  const handleClose = async (id: number) => {
    try {
      await fetch(`/api/work-orders/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "closed", resolution: resolution.trim() || null }),
      });
      setClosingId(null);
      setResolution("");
      fetchOrders();
    } catch (e) { console.error(e); }
  };

  const handleReopen = async (id: number) => {
    try {
      await fetch(`/api/work-orders/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "open", resolution: null }),
      });
      fetchOrders();
    } catch (e) { console.error(e); }
  };

  const startEdit = (wo: WorkOrder) => {
    setEditingId(wo.id);
    setEditForm({
      description: wo.description,
      priority: wo.priority,
      serviceProvider: wo.serviceProvider || "",
      resolution: wo.resolution || "",
    });
    setExpandedId(wo.id);
    setClosingId(null);
  };

  const saveEdit = async (id: number) => {
    setEditSaving(true);
    try {
      await fetch(`/api/work-orders/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      setEditingId(null);
      fetchOrders();
    } catch (e) { console.error(e); }
    finally { setEditSaving(false); }
  };

  const activeDevices = copiers.filter((c) => c.isActive !== false);

  const handlePurge = async () => {
    setPurging(true);
    try {
      const res = await fetch(`/api/work-orders/purge/closed?days=${purgeDays}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setPurgeResult(`Deleted ${data.deleted} closed work order${data.deleted !== 1 ? "s" : ""}`);
        setShowPurge(false);
        fetchOrders();
        setTimeout(() => setPurgeResult(null), 4000);
      }
    } catch (e) { console.error(e); }
    finally { setPurging(false); }
  };

  const handleDeleteSingle = async (id: number) => {
    try {
      await fetch(`/api/work-orders/${id}`, { method: "DELETE" });
      setDeleteConfirmId(null);
      setExpandedId(null);
      fetchOrders();
    } catch (e) { console.error(e); }
  };
  const q = search.toLowerCase().trim();
  const filtered = orders.filter((o) => {
    if (filter === "open" && o.status !== "open") return false;
    if (filter === "closed" && o.status !== "closed") return false;
    if (q) {
      return o.woNumber.toLowerCase().includes(q) ||
        o.copierName.toLowerCase().includes(q) ||
        o.copierModel.toLowerCase().includes(q) ||
        o.description.toLowerCase().includes(q) ||
        (o.building || "").toLowerCase().includes(q) ||
        (o.room || "").toLowerCase().includes(q) ||
        (o.copierManufacturer || "").toLowerCase().includes(q);
    }
    return true;
  });

  const openCount = orders.filter((o) => o.status === "open").length;

  const dq = deviceSearch.toLowerCase().trim();
  const filteredDevices = dq
    ? activeDevices.filter((c) =>
        c.name.toLowerCase().includes(dq) ||
        c.model.toLowerCase().includes(dq) ||
        (c.manufacturer || "").toLowerCase().includes(dq) ||
        (c.building || "").toLowerCase().includes(dq)
      )
    : activeDevices;

  const priorityColor = (p: string) => {
    switch (p) {
      case "high": return { bg: "bg-red-500/15", text: "text-red-400", border: "border-red-500/30" };
      case "low": return { bg: "bg-blue-500/15", text: "text-blue-400", border: "border-blue-500/30" };
      default: return { bg: "bg-amber-500/15", text: "text-amber-400", border: "border-amber-500/30" };
    }
  };

  const statusStyle = (s: string) => {
    return s === "open"
      ? { bg: "bg-amber-500/15", text: "text-amber-400", icon: <Clock className="w-4 h-4" /> }
      : { bg: "bg-emerald-500/15", text: "text-emerald-400", icon: <CheckCircle2 className="w-4 h-4" /> };
  };

  const fmtDate = (d: string) => {
    const dt = new Date(d + (d.endsWith("Z") ? "" : "Z"));
    return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };
  const fmtTime = (d: string) => {
    const dt = new Date(d + (d.endsWith("Z") ? "" : "Z"));
    return dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <PageLayout title="Service Calls" subtitle={`${openCount} open work order${openCount !== 1 ? "s" : ""}`}
      icon={<ClipboardList className="w-8 h-8 text-gray-400" />}>

      {success && (
        <div className="mb-6 rounded-2xl p-5 flex items-center gap-3"
          style={{ background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.3)" }}>
          <CheckCircle2 className="w-6 h-6 text-emerald-400 flex-shrink-0" />
          <span className="text-emerald-300 text-lg font-semibold">{success} created successfully</span>
        </div>
      )}

      {purgeResult && (
        <div className="mb-6 rounded-2xl p-5 flex items-center gap-3"
          style={{ background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.3)" }}>
          <Trash2 className="w-6 h-6 text-emerald-400 flex-shrink-0" />
          <span className="text-emerald-300 text-lg font-semibold">{purgeResult}</span>
        </div>
      )}

      <div className="flex gap-3 mb-6">
        <button onClick={() => setCreating(!creating)}
          className="px-6 py-4 rounded-2xl font-semibold text-lg flex items-center gap-2 active:scale-95 transition-all"
          style={{
            background: creating ? "rgba(239,68,68,0.12)" : "rgba(16,185,129,0.12)",
            border: `1px solid ${creating ? "rgba(239,68,68,0.25)" : "rgba(16,185,129,0.25)"}`,
          }}>
          {creating ? <X className="w-5 h-5 text-red-400" /> : <Plus className="w-5 h-5 text-emerald-400" />}
          <span className={creating ? "text-red-400" : "text-emerald-300"}>{creating ? "Cancel" : "New Work Order"}</span>
        </button>
      </div>

      {creating && (
        <div className="rounded-2xl backdrop-blur-xl p-6 mb-6" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}>
          <h3 className="text-xl font-bold text-white mb-5">Create Service Call</h3>

          <div className="mb-5">
            <label className="block text-sm text-white/40 mb-2">Device</label>
            {selectedDevice ? (
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/5 border border-white/10">
                {(() => {
                  const dev = activeDevices.find((c) => c.id === parseInt(selectedDevice));
                  if (!dev) return <span className="text-white/50">Unknown device</span>;
                  return (
                    <>
                      {dev.manufacturer && <BrandLogo brand={dev.manufacturer} className="h-5" />}
                      <span className="text-white font-medium">{dev.name}</span>
                      <span className="text-white/40 text-sm">{dev.model}</span>
                      {dev.building && <span className="text-cyan-400/50 text-sm">{dev.building}{dev.room ? ` — ${dev.room}` : ""}</span>}
                    </>
                  );
                })()}
                <button onClick={() => setSelectedDevice("")} className="ml-auto p-1 rounded hover:bg-white/10">
                  <X className="w-4 h-4 text-white/40" />
                </button>
              </div>
            ) : (
              <>
                <input type="text" value={deviceSearch} onChange={(e) => setDeviceSearch(e.target.value)}
                  placeholder="Search devices..."
                  className="w-full px-4 py-4 rounded-xl text-lg text-white placeholder-white/20 focus:outline-none mb-2"
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }} />
                <div className="max-h-[40vh] overflow-y-auto space-y-1 rounded-xl" style={{ background: "rgba(0,0,0,0.3)" }}>
                  {filteredDevices.map((c) => (
                    <button key={c.id} onClick={() => { setSelectedDevice(String(c.id)); setDeviceSearch(""); }}
                      className="w-full text-left px-4 py-3 hover:bg-white/5 active:scale-[0.99] transition-all flex items-center gap-3">
                      {c.manufacturer && <BrandLogo brand={c.manufacturer} className="h-4" />}
                      <span className="text-white text-base font-medium">{c.name}</span>
                      <span className="text-white/35 text-sm">{c.model}</span>
                      {c.building && <span className="text-cyan-400/40 text-xs">{c.building}</span>}
                    </button>
                  ))}
                  {filteredDevices.length === 0 && <p className="text-white/20 text-center py-6">No devices found</p>}
                </div>
              </>
            )}
          </div>

          <div className="mb-5">
            <label className="block text-sm text-white/40 mb-2">Priority</label>
            <div className="flex gap-3">
              {(["low", "normal", "high"] as const).map((p) => {
                const pc = priorityColor(p);
                return (
                  <button key={p} onClick={() => setPriority(p)}
                    className={`flex-1 px-4 py-3 rounded-xl text-base font-medium transition-all capitalize ${
                      priority === p ? `${pc.bg} ${pc.text} border ${pc.border}` : "bg-white/3 text-white/40 border border-white/5"
                    }`}>
                    {p === "high" && <AlertTriangle className="w-4 h-4 inline mr-1" />}
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mb-5">
            <label className="block text-sm text-white/40 mb-2">Service Provider WO# (optional)</label>
            <input type="text" value={serviceProvider} onChange={(e) => setServiceProvider(e.target.value)}
              placeholder="Provider work order number..."
              className="w-full px-4 py-4 rounded-xl text-lg text-white placeholder-white/20 focus:outline-none"
              style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }} />
          </div>

          <div className="mb-5">
            <label className="block text-sm text-white/40 mb-2">Problem Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the issue — paper jams, error codes, print quality, etc..."
              rows={4}
              className="w-full px-4 py-4 rounded-xl text-lg text-white placeholder-white/20 focus:outline-none resize-none"
              style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }} />
          </div>

          <button onClick={handleSubmit} disabled={submitting || !selectedDevice || !description.trim()}
            className="w-full py-5 rounded-2xl text-xl font-bold flex items-center justify-center gap-3 active:scale-[0.98] transition-all disabled:opacity-30"
            style={{ background: "rgba(16,185,129,0.12)", border: "2px solid rgba(16,185,129,0.25)" }}>
            <ClipboardList className="w-7 h-7 text-emerald-400" />
            <span className="text-emerald-300">{submitting ? "Creating..." : "Create Work Order"}</span>
          </button>
        </div>
      )}

      <div className="flex gap-3 mb-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/20" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search work orders..."
            className="w-full pl-12 pr-4 py-4 rounded-2xl text-lg text-white placeholder-white/20 focus:outline-none"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }} />
        </div>
      </div>
      <div className="flex gap-2 mb-6">
        {(["all", "open", "closed"] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-5 py-3 rounded-xl text-base font-medium transition-all capitalize ${
              filter === f ? "bg-white/10 text-white border border-white/20" : "bg-white/3 text-white/40 border border-white/5"
            }`}>
            {f === "all" ? `All (${orders.length})` : f === "open" ? `Open (${openCount})` : `Closed (${orders.length - openCount})`}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-12 h-12 border-4 border-white/10 border-t-cyan-400 rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <ClipboardList className="w-16 h-16 text-white/10 mx-auto mb-4" />
          <p className="text-white/25 text-xl">{search || filter !== "all" ? "No matching work orders" : "No work orders yet"}</p>
          {!creating && <p className="text-white/15 mt-2">Tap "New Work Order" to create one</p>}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((wo) => {
            const ss = statusStyle(wo.status);
            const pc = priorityColor(wo.priority);
            const isExpanded = expandedId === wo.id;
            const isClosing = closingId === wo.id;
            const isEditing = editingId === wo.id;

            return (
              <div key={wo.id} className="rounded-2xl backdrop-blur-xl overflow-hidden" style={glassCard}>
                <div className="flex items-stretch">
                  <button onClick={() => { setExpandedId(isExpanded ? null : wo.id); if (isExpanded) { setEditingId(null); setClosingId(null); } }}
                    className="flex-1 p-5 flex items-center gap-4 text-left active:bg-white/3 transition-all">
                    <div className={`p-2.5 rounded-xl ${ss.bg}`}>
                      <span className={ss.text}>{ss.icon}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-lg font-bold text-cyan-300">{wo.woNumber}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${pc.bg} ${pc.text} border ${pc.border} capitalize`}>{wo.priority}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${ss.bg} ${ss.text} capitalize`}>{wo.status}</span>
                        {wo.serviceProvider && <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400/60 border border-cyan-500/20">{wo.serviceProvider}</span>}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        {wo.copierManufacturer && <BrandLogo brand={wo.copierManufacturer} className="h-4" />}
                        <span className="text-white text-base font-medium">{wo.copierName}</span>
                        <span className="text-white/30 text-sm">{wo.copierModel}</span>
                      </div>
                      <p className="text-white/50 text-sm mt-1 line-clamp-1">{wo.description}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className="text-sm text-white/40">{fmtDate(wo.createdAt)}</div>
                      <div className="text-xs text-white/25">{fmtTime(wo.createdAt)}</div>
                      {isExpanded ? <ChevronUp className="w-5 h-5 text-white/20 mt-1 ml-auto" /> : <ChevronDown className="w-5 h-5 text-white/20 mt-1 ml-auto" />}
                    </div>
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); if (!isExpanded) setExpandedId(wo.id); startEdit(wo); }}
                    className="px-4 flex items-center hover:bg-white/5 active:scale-90 transition-all border-l border-white/5" title="Edit">
                    <Pencil className="w-5 h-5 text-blue-400/60" />
                  </button>
                </div>

                {isExpanded && (
                  <div className="px-5 pb-5 border-t border-white/5 pt-4 space-y-4">
                    {isEditing ? (
                      /* Edit form */
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs text-white/30 uppercase tracking-wider mb-1">Problem Description</label>
                          <textarea value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                            rows={3} className="w-full px-4 py-3 rounded-xl text-base text-white placeholder-white/20 focus:outline-none resize-none"
                            style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.15)" }} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs text-white/30 uppercase tracking-wider mb-1">Priority</label>
                            <div className="flex gap-2">
                              {(["low", "normal", "high"] as const).map((p) => {
                                const pc2 = priorityColor(p);
                                return (
                                  <button key={p} onClick={() => setEditForm({ ...editForm, priority: p })}
                                    className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all capitalize ${
                                      editForm.priority === p ? `${pc2.bg} ${pc2.text} border ${pc2.border}` : "bg-white/3 text-white/30 border border-white/5"
                                    }`}>{p}</button>
                                );
                              })}
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs text-white/30 uppercase tracking-wider mb-1">Service Provider WO#</label>
                            <input type="text" value={editForm.serviceProvider}
                              onChange={(e) => setEditForm({ ...editForm, serviceProvider: e.target.value })}
                              placeholder="Provider work order number..."
                              className="w-full px-4 py-3 rounded-xl text-base text-white placeholder-white/20 focus:outline-none"
                              style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.15)" }} />
                          </div>
                        </div>
                        {wo.status === "closed" && (
                          <div>
                            <label className="block text-xs text-white/30 uppercase tracking-wider mb-1">Resolution</label>
                            <textarea value={editForm.resolution} onChange={(e) => setEditForm({ ...editForm, resolution: e.target.value })}
                              rows={2} className="w-full px-4 py-3 rounded-xl text-base text-white placeholder-white/20 focus:outline-none resize-none"
                              style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.15)" }} />
                          </div>
                        )}
                        <div className="flex gap-3">
                          <button onClick={() => saveEdit(wo.id)} disabled={editSaving}
                            className="px-5 py-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500/20 active:scale-95 transition-all flex items-center gap-2">
                            <Check className="w-4 h-4 text-emerald-400" />
                            <span className="text-emerald-400 text-sm">{editSaving ? "Saving..." : "Save"}</span>
                          </button>
                          <button onClick={() => setEditingId(null)}
                            className="px-5 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 active:scale-95 transition-all">
                            <span className="text-white/50 text-sm">Cancel</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* View mode */
                      <>
                        <div>
                          <span className="text-xs text-white/30 uppercase tracking-wider">Problem Description</span>
                          <p className="text-white/70 text-base mt-1 whitespace-pre-wrap">{wo.description}</p>
                        </div>
                        {(wo.building || wo.room) && (
                          <div>
                            <span className="text-xs text-white/30 uppercase tracking-wider">Location</span>
                            <p className="text-white/70 text-base mt-1">{[wo.building, wo.room].filter(Boolean).join(" — ")}</p>
                          </div>
                        )}
                        {wo.serviceProvider && (
                          <div>
                            <span className="text-xs text-white/30 uppercase tracking-wider">Service Provider WO#</span>
                            <p className="text-cyan-400 text-base mt-1">{wo.serviceProvider}</p>
                          </div>
                        )}
                        {wo.resolution && (
                          <div>
                            <span className="text-xs text-white/30 uppercase tracking-wider">Resolution</span>
                            <p className="text-emerald-400/70 text-base mt-1 whitespace-pre-wrap">{wo.resolution}</p>
                          </div>
                        )}
                        {wo.closedAt && (
                          <div>
                            <span className="text-xs text-white/30 uppercase tracking-wider">Closed</span>
                            <p className="text-white/50 text-base mt-1">{fmtDate(wo.closedAt)} at {fmtTime(wo.closedAt)}</p>
                          </div>
                        )}

                        <div className="flex gap-3 pt-2 flex-wrap">
                          <button onClick={() => startEdit(wo)}
                            className="px-5 py-3 rounded-xl bg-blue-500/10 border border-blue-500/20 hover:bg-blue-500/15 active:scale-95 transition-all flex items-center gap-2">
                            <Pencil className="w-4 h-4 text-blue-400" />
                            <span className="text-blue-400 text-sm">Edit</span>
                          </button>
                          <button onClick={() => navigate(`/device/${wo.copierId}`)}
                            className="px-5 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 active:scale-95 transition-all flex items-center gap-2">
                            <Printer className="w-4 h-4 text-white/50" />
                            <span className="text-white/60 text-sm">View Device</span>
                          </button>

                          {wo.status === "open" ? (
                            isClosing ? (
                              <div className="flex-1 flex gap-2 min-w-0">
                                <input type="text" value={resolution} onChange={(e) => setResolution(e.target.value)}
                                  placeholder="Resolution notes (optional)..."
                                  className="flex-1 min-w-0 px-4 py-3 rounded-xl text-base text-white placeholder-white/20 focus:outline-none"
                                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}
                                  onKeyDown={(e) => { if (e.key === "Enter") handleClose(wo.id); }} />
                                <button onClick={() => handleClose(wo.id)}
                                  className="px-5 py-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500/20 active:scale-95 transition-all">
                                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                                </button>
                                <button onClick={() => { setClosingId(null); setResolution(""); }}
                                  className="px-4 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 active:scale-95 transition-all">
                                  <X className="w-5 h-5 text-white/40" />
                                </button>
                              </div>
                            ) : (
                              <button onClick={() => setClosingId(wo.id)}
                                className="px-5 py-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500/20 active:scale-95 transition-all flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                <span className="text-emerald-400 text-sm">Close Work Order</span>
                              </button>
                            )
                          ) : (
                            <button onClick={() => handleReopen(wo.id)}
                              className="px-5 py-3 rounded-xl bg-amber-500/15 border border-amber-500/30 hover:bg-amber-500/20 active:scale-95 transition-all flex items-center gap-2">
                              <Clock className="w-4 h-4 text-amber-400" />
                              <span className="text-amber-400 text-sm">Reopen</span>
                            </button>
                          )}

                          {/* Delete */}
                          {deleteConfirmId === wo.id ? (
                            <div className="flex gap-2 items-center ml-auto">
                              <span className="text-red-400 text-sm">Delete?</span>
                              <button onClick={() => handleDeleteSingle(wo.id)}
                                className="px-4 py-3 rounded-xl bg-red-500/20 border border-red-500/40 hover:bg-red-500/30 active:scale-95 transition-all">
                                <span className="text-red-400 text-sm font-semibold">Yes</span>
                              </button>
                              <button onClick={() => setDeleteConfirmId(null)}
                                className="px-4 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 active:scale-95 transition-all">
                                <span className="text-white/50 text-sm">No</span>
                              </button>
                            </div>
                          ) : (
                            <button onClick={() => setDeleteConfirmId(wo.id)}
                              className="px-4 py-3 rounded-xl bg-red-500/8 border border-red-500/15 hover:bg-red-500/15 active:scale-95 transition-all ml-auto">
                              <Trash2 className="w-4 h-4 text-red-400/60" />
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
      {/* Purge old closed work orders */}
      {orders.filter((o) => o.status === "closed").length > 0 && (
        <div className="mt-8">
          {!showPurge ? (
            <button onClick={() => setShowPurge(true)}
              className="w-full py-4 rounded-2xl text-base font-medium flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
              style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.15)" }}>
              <Trash2 className="w-5 h-5 text-red-400/50" />
              <span className="text-red-400/60">Purge Old Closed Work Orders</span>
            </button>
          ) : (
            <div className="rounded-2xl p-6" style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.2)" }}>
              <div className="flex items-center gap-3 mb-4">
                <AlertTriangle className="w-6 h-6 text-red-400" />
                <h3 className="text-lg font-bold text-red-300">Purge Closed Work Orders</h3>
              </div>
              <p className="text-white/50 text-sm mb-4">Permanently delete closed work orders older than:</p>
              <div className="flex gap-3 mb-5 flex-wrap">
                {[30, 60, 90, 180, 365].map((d) => (
                  <button key={d} onClick={() => setPurgeDays(d)}
                    className={`px-5 py-3 rounded-xl text-base font-medium transition-all ${
                      purgeDays === d ? "bg-red-500/20 text-red-300 border border-red-500/40" : "bg-white/3 text-white/40 border border-white/5"
                    }`}>
                    {d < 365 ? `${d} days` : "1 year"}
                  </button>
                ))}
              </div>
              <div className="flex gap-3">
                <button onClick={handlePurge} disabled={purging}
                  className="px-6 py-4 rounded-xl bg-red-500/20 border border-red-500/40 hover:bg-red-500/25 active:scale-95 transition-all flex items-center gap-2 disabled:opacity-50">
                  <Trash2 className="w-5 h-5 text-red-400" />
                  <span className="text-red-300 font-semibold">{purging ? "Deleting..." : `Delete older than ${purgeDays} days`}</span>
                </button>
                <button onClick={() => setShowPurge(false)}
                  className="px-6 py-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 active:scale-95 transition-all">
                  <span className="text-white/50">Cancel</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </PageLayout>
  );
}
