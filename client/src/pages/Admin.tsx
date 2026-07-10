import { useState, useRef, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { LogOut, Plus, Trash2, Archive, Edit2, Check, X } from "lucide-react";

const STORAGE_KEY = "gfr_admin_auth";

function isLoggedIn() {
  return localStorage.getItem(STORAGE_KEY) === "true";
}
function clearSession() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem("gfr_admin_pw");
}

// ── Login Screen ─────────────────────────────────────────────────────────────
function LoginScreen({ onLogin }: { onLogin: () => void }) {
  const [pw, setPw] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const verify = trpc.admin.verify.useMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await verify.mutateAsync({ password: pw });
      localStorage.setItem(STORAGE_KEY, "true");
      localStorage.setItem("gfr_admin_pw", pw);
      onLogin();
    } catch {
      setError("Incorrect password. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      <div
        className="w-full max-w-sm rounded-xl border p-8"
        style={{ background: "oklch(0.13 0.01 60)", borderColor: "oklch(0.22 0.03 65)" }}
      >
        <h1
          className="text-2xl font-bold mb-1 text-center"
          style={{ fontFamily: "'Playfair Display', serif", color: "oklch(0.72 0.14 65)" }}
        >
          Admin
        </h1>
        <p className="text-xs text-center mb-6" style={{ color: "oklch(0.50 0.04 70)" }}>
          GallantryAI Field Reports
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            placeholder="Password"
            value={pw}
            onChange={e => setPw(e.target.value)}
            className="w-full px-4 py-2.5 rounded border text-sm outline-none"
            style={{
              background: "oklch(0.10 0.01 60)",
              borderColor: "oklch(0.28 0.04 65)",
              color: "oklch(0.93 0.03 80)",
            }}
            autoFocus
          />
          {error && <p className="text-xs" style={{ color: "oklch(0.65 0.18 25)" }}>{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded font-semibold text-sm transition-all"
            style={{ background: "oklch(0.72 0.14 65)", color: "oklch(0.10 0.01 60)" }}
          >
            {loading ? "Checking..." : "Log In"}
          </button>
        </form>
      </div>
    </div>
  );
}

// ── Admin Dashboard ───────────────────────────────────────────────────────────
function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<"reports" | "categories" | "settings">("reports");
  const pw = localStorage.getItem("gfr_admin_pw") ?? "";

  const utils = trpc.useUtils();
  const { data: allReports = [], isLoading: reportsLoading } = trpc.admin.allReports.useQuery({ password: pw });
  const { data: categories = [] } = trpc.categories.list.useQuery();
  const { data: settings } = trpc.settings.all.useQuery();

  // ── Report form state ──
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"current" | "archived">("current");
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [fileData, setFileData] = useState<{ base64: string; name: string; type: "pdf" | "docx" | "md" } | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // ── Category form state ──
  const [catName, setCatName] = useState("");
  const [catColor, setCatColor] = useState("#c8922a");
  const [editingCat, setEditingCat] = useState<{ id: number; name: string; color: string } | null>(null);

  // ── Settings state — hydrated from server via useEffect ──
  const [workingOn, setWorkingOn] = useState("");
  const [aboutBio, setAboutBio] = useState("");
  const [gallantryUrl, setGallantryUrl] = useState("");
  const [settingsHydrated, setSettingsHydrated] = useState(false);

  useEffect(() => {
    if (settings && !settingsHydrated) {
      setWorkingOn(settings["working_on"] ?? "");
      setAboutBio(settings["about_bio"] ?? "");
      setGallantryUrl(settings["gallantryai_url"] ?? "https://gallantryai-k6tj495b.manus.space");
      setSettingsHydrated(true);
    }
  }, [settings, settingsHydrated]);

  // Mutations
  const uploadFile = trpc.admin.uploadFile.useMutation();
  const createReport = trpc.admin.createReport.useMutation();
  const archiveReport = trpc.admin.archiveReport.useMutation();
  const deleteReport = trpc.admin.deleteReport.useMutation();
  const createCat = trpc.admin.createCategory.useMutation();
  const updateCat = trpc.admin.updateCategory.useMutation();
  const deleteCat = trpc.admin.deleteCategory.useMutation();
  const setSetting = trpc.admin.setSetting.useMutation();

  const refresh = () => {
    utils.admin.allReports.invalidate();
    utils.reports.current.invalidate();
    utils.reports.archived.invalidate();
    utils.categories.list.invalidate();
    utils.settings.all.invalidate();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "docx", "md"].includes(ext ?? "")) {
      toast.error("Only PDF, DOCX, and MD files are supported.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(",")[1];
      setFileData({ base64, name: file.name, type: ext as "pdf" | "docx" | "md" });
    };
    reader.readAsDataURL(file);
  };

  const handlePostReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { toast.error("Title is required."); return; }
    setUploading(true);
    try {
      let fileKey: string | undefined;
      let fileUrl: string | undefined;
      let fileType: "pdf" | "docx" | "md" | undefined;
      let fileName: string | undefined;
      let convertedHtml: string | undefined;

      if (fileData) {
        const up = await uploadFile.mutateAsync({
          password: pw,
          fileName: fileData.name,
          fileType: fileData.type,
          fileBase64: fileData.base64,
        });
        fileKey = up.key;
        fileUrl = up.url;
        fileType = fileData.type;
        fileName = fileData.name;
        convertedHtml = up.convertedHtml;
      }

      await createReport.mutateAsync({
        password: pw,
        title: title.trim(),
        description: description.trim() || undefined,
        fileKey,
        fileUrl,
        fileType,
        fileName,
        convertedHtml,
        status,
        categoryId: categoryId ?? undefined,
      });

      toast.success("Report posted!");
      setTitle(""); setDescription(""); setFileData(null); setCategoryId(null); setStatus("current");
      if (fileRef.current) fileRef.current.value = "";
      refresh();
    } catch {
      toast.error("Failed to post report. Try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleArchive = async (id: number) => {
    try {
      await archiveReport.mutateAsync({ password: pw, id, categoryId });
      toast.success("Report moved to Field Papers.");
      refresh();
    } catch { toast.error("Failed to archive."); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this report? This cannot be undone.")) return;
    try {
      await deleteReport.mutateAsync({ password: pw, id });
      toast.success("Report deleted.");
      refresh();
    } catch { toast.error("Failed to delete."); }
  };

  const handleCreateCat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      await createCat.mutateAsync({ password: pw, name: catName.trim(), color: catColor });
      toast.success("Category created.");
      setCatName(""); setCatColor("#c8922a");
      refresh();
    } catch { toast.error("Failed to create category."); }
  };

  const handleUpdateCat = async () => {
    if (!editingCat) return;
    try {
      await updateCat.mutateAsync({ password: pw, id: editingCat.id, name: editingCat.name, color: editingCat.color });
      toast.success("Category updated.");
      setEditingCat(null);
      refresh();
    } catch { toast.error("Failed to update."); }
  };

  const handleDeleteCat = async (id: number) => {
    if (!confirm("Delete this category?")) return;
    try {
      await deleteCat.mutateAsync({ password: pw, id });
      toast.success("Category deleted.");
      refresh();
    } catch { toast.error("Failed to delete."); }
  };

  const handleSaveSetting = async (key: string, value: string) => {
    try {
      await setSetting.mutateAsync({ password: pw, key, value });
      toast.success("Saved.");
      refresh();
    } catch { toast.error("Failed to save."); }
  };

  const inputStyle = {
    background: "oklch(0.10 0.01 60)",
    borderColor: "oklch(0.28 0.04 65)",
    color: "oklch(0.93 0.03 80)",
  };

  const cardStyle = {
    background: "oklch(0.13 0.01 60)",
    borderColor: "oklch(0.22 0.03 65)",
  };

  return (
    <div className="container py-8 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1
            className="text-2xl font-bold"
            style={{ fontFamily: "'Playfair Display', serif", color: "oklch(0.72 0.14 65)" }}
          >
            Admin Panel
          </h1>
          <p className="text-xs mt-0.5" style={{ color: "oklch(0.50 0.04 70)" }}>
            GallantryAI Field Reports
          </p>
        </div>
        <button
          onClick={onLogout}
          className="flex items-center gap-2 px-4 py-2 rounded border text-sm font-medium transition-all"
          style={{ borderColor: "oklch(0.28 0.04 65)", color: "oklch(0.60 0.05 70)" }}
        >
          <LogOut size={14} /> Log Out
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-8 border-b" style={{ borderColor: "oklch(0.22 0.03 65)" }}>
        {(["reports", "categories", "settings"] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="px-4 py-2.5 text-sm font-medium capitalize transition-all border-b-2 -mb-px"
            style={{
              color: tab === t ? "oklch(0.72 0.14 65)" : "oklch(0.55 0.05 70)",
              borderBottomColor: tab === t ? "oklch(0.72 0.14 65)" : "transparent",
            }}
          >
            {t === "reports" ? "Field Reports" : t === "categories" ? "Categories" : "Site Settings"}
          </button>
        ))}
      </div>

      {/* ── Reports Tab ── */}
      {tab === "reports" && (
        <div className="space-y-8">
          <div className="rounded-xl border p-6" style={cardStyle}>
            <h2 className="text-lg font-bold mb-4" style={{ color: "oklch(0.72 0.14 65)", fontFamily: "'Playfair Display', serif" }}>
              Post New Field Report
            </h2>
            <form onSubmit={handlePostReport} className="space-y-4">
              <input
                type="text"
                placeholder="Title *"
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="w-full px-4 py-2.5 rounded border text-sm outline-none"
                style={inputStyle}
              />
              <textarea
                placeholder="Description (optional)"
                value={description}
                onChange={e => setDescription(e.target.value)}
                rows={3}
                className="w-full px-4 py-2.5 rounded border text-sm outline-none resize-none"
                style={inputStyle}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs mb-1.5" style={{ color: "oklch(0.55 0.05 70)" }}>Status</label>
                  <select
                    value={status}
                    onChange={e => setStatus(e.target.value as "current" | "archived")}
                    className="w-full px-4 py-2.5 rounded border text-sm outline-none"
                    style={inputStyle}
                  >
                    <option value="current">Current Field Report</option>
                    <option value="archived">Field Papers (Archive)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs mb-1.5" style={{ color: "oklch(0.55 0.05 70)" }}>Category (optional)</label>
                  <select
                    value={categoryId ?? ""}
                    onChange={e => setCategoryId(e.target.value ? Number(e.target.value) : null)}
                    className="w-full px-4 py-2.5 rounded border text-sm outline-none"
                    style={inputStyle}
                  >
                    <option value="">No category</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs mb-1.5" style={{ color: "oklch(0.55 0.05 70)" }}>Upload File (PDF, DOCX, or MD)</label>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.docx,.md"
                  onChange={handleFileChange}
                  className="w-full text-sm"
                  style={{ color: "oklch(0.72 0.05 72)" }}
                />
                {fileData && (
                  <p className="text-xs mt-1" style={{ color: "oklch(0.60 0.14 160)" }}>
                    ✓ {fileData.name} ({fileData.type.toUpperCase()})
                  </p>
                )}
              </div>
              <button
                type="submit"
                disabled={uploading}
                className="px-6 py-2.5 rounded font-semibold text-sm transition-all"
                style={{ background: "oklch(0.72 0.14 65)", color: "oklch(0.10 0.01 60)" }}
              >
                {uploading ? "Uploading..." : "Publish Report"}
              </button>
            </form>
          </div>

          <div>
            <h2 className="text-lg font-bold mb-4" style={{ color: "oklch(0.72 0.14 65)", fontFamily: "'Playfair Display', serif" }}>
              All Reports
            </h2>
            {reportsLoading ? (
              <p className="text-sm" style={{ color: "oklch(0.50 0.04 70)" }}>Loading...</p>
            ) : allReports.length === 0 ? (
              <p className="text-sm" style={{ color: "oklch(0.50 0.04 70)" }}>No reports yet.</p>
            ) : (
              <div className="space-y-3">
                {allReports.map(r => {
                  const cat = categories.find(c => c.id === r.categoryId);
                  return (
                    <div
                      key={r.id}
                      className="rounded-lg border p-4 flex flex-col sm:flex-row sm:items-center gap-3"
                      style={cardStyle}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span
                            className="text-xs font-bold px-2 py-0.5 rounded"
                            style={{
                              background: r.status === "current" ? "oklch(0.72 0.14 65 / 0.15)" : "oklch(0.30 0.05 65 / 0.2)",
                              color: r.status === "current" ? "oklch(0.72 0.14 65)" : "oklch(0.55 0.05 70)",
                            }}
                          >
                            {r.status === "current" ? "CURRENT" : "ARCHIVED"}
                          </span>
                          {cat && (
                            <span
                              className="text-xs font-semibold px-2 py-0.5 rounded-full"
                              style={{ background: cat.color + "22", color: cat.color }}
                            >
                              {cat.name}
                            </span>
                          )}
                          {r.fileType && (
                            <span className="text-xs" style={{ color: "oklch(0.50 0.04 70)" }}>
                              {r.fileType.toUpperCase()}
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-semibold truncate" style={{ color: "oklch(0.85 0.03 75)" }}>
                          {r.title}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {r.status === "current" && (
                          <button
                            onClick={() => handleArchive(r.id)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border transition-all"
                            style={{ borderColor: "oklch(0.28 0.04 65)", color: "oklch(0.60 0.05 70)" }}
                            title="Move to Field Papers"
                          >
                            <Archive size={12} /> Archive
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(r.id)}
                          className="p-1.5 rounded transition-all"
                          style={{ color: "oklch(0.55 0.18 25)" }}
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Categories Tab ── */}
      {tab === "categories" && (
        <div className="space-y-8">
          <div className="rounded-xl border p-6" style={cardStyle}>
            <h2 className="text-lg font-bold mb-4" style={{ color: "oklch(0.72 0.14 65)", fontFamily: "'Playfair Display', serif" }}>
              Create Category
            </h2>
            <form onSubmit={handleCreateCat} className="flex flex-wrap gap-3 items-end">
              <div className="flex-1 min-w-40">
                <label className="block text-xs mb-1.5" style={{ color: "oklch(0.55 0.05 70)" }}>Name</label>
                <input
                  type="text"
                  placeholder="Category name"
                  value={catName}
                  onChange={e => setCatName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded border text-sm outline-none"
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1.5" style={{ color: "oklch(0.55 0.05 70)" }}>Color</label>
                <input
                  type="color"
                  value={catColor}
                  onChange={e => setCatColor(e.target.value)}
                  className="w-12 h-10 rounded border cursor-pointer"
                  style={{ borderColor: "oklch(0.28 0.04 65)", background: "oklch(0.10 0.01 60)" }}
                />
              </div>
              <button
                type="submit"
                className="flex items-center gap-2 px-5 py-2.5 rounded font-semibold text-sm"
                style={{ background: "oklch(0.72 0.14 65)", color: "oklch(0.10 0.01 60)" }}
              >
                <Plus size={14} /> Add
              </button>
            </form>
          </div>

          <div>
            <h2 className="text-lg font-bold mb-4" style={{ color: "oklch(0.72 0.14 65)", fontFamily: "'Playfair Display', serif" }}>
              Your Categories
            </h2>
            {categories.length === 0 ? (
              <p className="text-sm" style={{ color: "oklch(0.50 0.04 70)" }}>No categories yet. Create one above.</p>
            ) : (
              <div className="space-y-3">
                {categories.map(cat => (
                  <div
                    key={cat.id}
                    className="rounded-lg border p-4 flex items-center gap-3"
                    style={cardStyle}
                  >
                    {editingCat?.id === cat.id ? (
                      <>
                        <input
                          type="color"
                          value={editingCat.color}
                          onChange={e => setEditingCat(v => v ? { ...v, color: e.target.value } : v)}
                          className="w-8 h-8 rounded cursor-pointer border"
                          style={{ borderColor: "oklch(0.28 0.04 65)" }}
                        />
                        <input
                          type="text"
                          value={editingCat.name}
                          onChange={e => setEditingCat(v => v ? { ...v, name: e.target.value } : v)}
                          className="flex-1 px-3 py-1.5 rounded border text-sm outline-none"
                          style={inputStyle}
                        />
                        <button onClick={handleUpdateCat} className="p-1.5" style={{ color: "oklch(0.60 0.14 160)" }}><Check size={16} /></button>
                        <button onClick={() => setEditingCat(null)} className="p-1.5" style={{ color: "oklch(0.55 0.18 25)" }}><X size={16} /></button>
                      </>
                    ) : (
                      <>
                        <div className="w-5 h-5 rounded-full shrink-0" style={{ background: cat.color }} />
                        <span className="flex-1 text-sm font-medium" style={{ color: "oklch(0.85 0.03 75)" }}>
                          {cat.name}
                        </span>
                        <button
                          onClick={() => setEditingCat({ id: cat.id, name: cat.name, color: cat.color })}
                          className="p-1.5"
                          style={{ color: "oklch(0.55 0.05 70)" }}
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteCat(cat.id)}
                          className="p-1.5"
                          style={{ color: "oklch(0.55 0.18 25)" }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Settings Tab ── */}
      {tab === "settings" && (
        <div className="space-y-8">
          <div className="rounded-xl border p-6" style={cardStyle}>
            <h2 className="text-lg font-bold mb-2" style={{ color: "oklch(0.72 0.14 65)", fontFamily: "'Playfair Display', serif" }}>
              "What I'm Working On"
            </h2>
            <p className="text-xs mb-4" style={{ color: "oklch(0.50 0.04 70)" }}>
              This appears on the homepage below your latest report.
            </p>
            <textarea
              value={workingOn}
              onChange={e => setWorkingOn(e.target.value)}
              rows={4}
              placeholder="What are you currently working on?"
              className="w-full px-4 py-2.5 rounded border text-sm outline-none resize-none mb-3"
              style={inputStyle}
            />
            <button
              onClick={() => handleSaveSetting("working_on", workingOn)}
              className="px-5 py-2 rounded font-semibold text-sm"
              style={{ background: "oklch(0.72 0.14 65)", color: "oklch(0.10 0.01 60)" }}
            >
              Save
            </button>
          </div>

          <div className="rounded-xl border p-6" style={cardStyle}>
            <h2 className="text-lg font-bold mb-2" style={{ color: "oklch(0.72 0.14 65)", fontFamily: "'Playfair Display', serif" }}>
              About / Bio
            </h2>
            <p className="text-xs mb-4" style={{ color: "oklch(0.50 0.04 70)" }}>
              This appears on the About page. Use blank lines to separate paragraphs.
            </p>
            <textarea
              value={aboutBio}
              onChange={e => setAboutBio(e.target.value)}
              rows={10}
              placeholder="Your bio..."
              className="w-full px-4 py-2.5 rounded border text-sm outline-none resize-none mb-3"
              style={inputStyle}
            />
            <button
              onClick={() => handleSaveSetting("about_bio", aboutBio)}
              className="px-5 py-2 rounded font-semibold text-sm"
              style={{ background: "oklch(0.72 0.14 65)", color: "oklch(0.10 0.01 60)" }}
            >
              Save
            </button>
          </div>

          <div className="rounded-xl border p-6" style={cardStyle}>
            <h2 className="text-lg font-bold mb-2" style={{ color: "oklch(0.72 0.14 65)", fontFamily: "'Playfair Display', serif" }}>
              GallantryAI Link
            </h2>
            <p className="text-xs mb-4" style={{ color: "oklch(0.50 0.04 70)" }}>
              The URL used for "Visit GallantryAI" links across the site. Update when your domain changes.
            </p>
            <input
              type="url"
              value={gallantryUrl}
              onChange={e => setGallantryUrl(e.target.value)}
              className="w-full px-4 py-2.5 rounded border text-sm outline-none mb-3"
              style={inputStyle}
            />
            <button
              onClick={() => handleSaveSetting("gallantryai_url", gallantryUrl)}
              className="px-5 py-2 rounded font-semibold text-sm"
              style={{ background: "oklch(0.72 0.14 65)", color: "oklch(0.10 0.01 60)" }}
            >
              Save
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main Admin Page ───────────────────────────────────────────────────────────
export default function Admin() {
  const [loggedIn, setLoggedIn] = useState(isLoggedIn());

  const handleLogin = () => setLoggedIn(true);
  const handleLogout = () => {
    clearSession();
    setLoggedIn(false);
  };

  if (!loggedIn) return <LoginScreen onLogin={handleLogin} />;
  return <AdminDashboard onLogout={handleLogout} />;
}
