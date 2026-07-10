import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { ArrowRight, Download, X } from "lucide-react";
import { Streamdown } from "streamdown";

function FileTypeBadge({ type }: { type: string | null | undefined }) {
  const map: Record<string, { label: string; color: string }> = {
    pdf: { label: "PDF", color: "oklch(0.65 0.16 55)" },
    docx: { label: "WORD", color: "oklch(0.55 0.14 230)" },
    md: { label: "MD", color: "oklch(0.60 0.14 160)" },
  };
  const t = map[type ?? ""] ?? { label: "FILE", color: "oklch(0.50 0.05 70)" };
  return (
    <span
      className="inline-block text-xs font-bold px-2 py-0.5 rounded"
      style={{ background: t.color + "22", color: t.color, border: `1px solid ${t.color}44` }}
    >
      {t.label}
    </span>
  );
}

type Report = {
  id: number;
  title: string;
  description: string | null;
  fileUrl: string | null;
  fileType: "pdf" | "docx" | "md" | null;
  fileName: string | null;
  convertedHtml: string | null;
  categoryId: number | null;
  createdAt: Date;
};

function ReportReader({ report, onClose }: { report: Report; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col"
      style={{ background: "oklch(0.10 0.01 60)" }}
    >
      {/* Reader header */}
      <div
        className="flex items-center justify-between px-4 py-3 border-b shrink-0"
        style={{ borderColor: "oklch(0.22 0.03 65)" }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <FileTypeBadge type={report.fileType} />
          <h2
            className="text-sm font-semibold truncate"
            style={{ fontFamily: "'Playfair Display', serif", color: "oklch(0.72 0.14 65)" }}
          >
            {report.title}
          </h2>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {report.fileUrl && (
            <a
              href={report.fileUrl}
              download
              className="text-xs flex items-center gap-1"
              style={{ color: "oklch(0.55 0.05 70)" }}
            >
              <Download size={12} /> Download
            </a>
          )}
          <button
            onClick={onClose}
            className="p-1.5 rounded"
            style={{ color: "oklch(0.60 0.05 70)" }}
            aria-label="Close reader"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Reader content */}
      <div className="flex-1 overflow-auto">
        {report.fileType === "pdf" && report.fileUrl && (
          <>
            {/* Mobile */}
            <div className="md:hidden flex flex-col items-center justify-center h-full p-8 text-center">
              <p className="text-sm mb-5" style={{ color: "oklch(0.60 0.05 70)" }}>
                Tap below to open this PDF.
              </p>
              <a
                href={report.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded font-medium text-sm"
                style={{ background: "oklch(0.72 0.14 65)", color: "oklch(0.10 0.01 60)" }}
              >
                Open PDF
              </a>
            </div>
            {/* Desktop */}
            <div className="hidden md:block h-full">
              <iframe
                src={report.fileUrl}
                className="w-full h-full"
                style={{ border: "none", minHeight: "calc(100vh - 56px)" }}
                title={report.title}
              />
            </div>
          </>
        )}

        {report.fileType === "docx" && report.convertedHtml && (
          <div
            className="max-w-3xl mx-auto px-6 py-10"
            style={{ color: "oklch(0.85 0.03 75)" }}
            dangerouslySetInnerHTML={{ __html: report.convertedHtml }}
          />
        )}

        {report.fileType === "md" && report.convertedHtml && (
          <div className="max-w-3xl mx-auto px-6 py-10" style={{ color: "oklch(0.85 0.03 75)" }}>
            <Streamdown>{report.convertedHtml}</Streamdown>
          </div>
        )}

        {!report.fileUrl && !report.convertedHtml && (
          <div className="flex items-center justify-center h-full">
            <p className="text-sm" style={{ color: "oklch(0.50 0.04 70)" }}>
              File not available.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function FieldPapers() {
  const { data: reports = [], isLoading: reportsLoading } = trpc.reports.archived.useQuery();
  const { data: categories = [] } = trpc.categories.list.useQuery();
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [openReport, setOpenReport] = useState<Report | null>(null);

  const filtered = activeCategory === null
    ? reports
    : reports.filter(r => r.categoryId === activeCategory);

  const getCategoryById = (id: number | null | undefined) =>
    categories.find(c => c.id === id);

  return (
    <>
      {openReport && (
        <ReportReader report={openReport} onClose={() => setOpenReport(null)} />
      )}

      <div className="container py-10 max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <p
            className="text-xs tracking-widest uppercase mb-2"
            style={{ color: "oklch(0.65 0.16 55)" }}
          >
            Archive
          </p>
          <h1
            className="text-3xl md:text-4xl font-bold mb-2"
            style={{ fontFamily: "'Playfair Display', serif", color: "oklch(0.72 0.14 65)" }}
          >
            Field Papers
          </h1>
          <p className="text-sm" style={{ color: "oklch(0.55 0.05 70)" }}>
            All published research and reports — organized by category.
          </p>
          <div
            className="h-px mt-6"
            style={{ background: "linear-gradient(90deg, oklch(0.72 0.14 65 / 0.4), transparent)" }}
          />
        </div>

        {/* Category filter tabs */}
        {categories.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-8">
            <button
              onClick={() => setActiveCategory(null)}
              className="px-4 py-1.5 rounded-full text-xs font-semibold border transition-all"
              style={{
                background: activeCategory === null ? "oklch(0.72 0.14 65)" : "transparent",
                color: activeCategory === null ? "oklch(0.10 0.01 60)" : "oklch(0.72 0.14 65)",
                borderColor: "oklch(0.72 0.14 65)",
              }}
            >
              All
            </button>
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className="px-4 py-1.5 rounded-full text-xs font-semibold border transition-all"
                style={{
                  background: activeCategory === cat.id ? cat.color : "transparent",
                  color: activeCategory === cat.id ? "oklch(0.10 0.01 60)" : cat.color,
                  borderColor: cat.color,
                }}
              >
                ● {cat.name}
              </button>
            ))}
          </div>
        )}

        {/* Reports list */}
        {reportsLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div
                key={i}
                className="h-28 rounded-lg"
                style={{ background: "oklch(0.13 0.01 60)", animation: "pulse 2s infinite" }}
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-sm" style={{ color: "oklch(0.50 0.04 70)" }}>
              {activeCategory ? "No reports in this category yet." : "No field papers published yet."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map(report => {
              const cat = getCategoryById(report.categoryId);
              return (
                <div
                  key={report.id}
                  className="rounded-lg border p-5 transition-all"
                  style={{ background: "oklch(0.13 0.01 60)", borderColor: "oklch(0.22 0.03 65)" }}
                >
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    {cat && (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full"
                        style={{
                          background: cat.color + "22",
                          color: cat.color,
                          border: `1px solid ${cat.color}44`,
                        }}
                      >
                        ● {cat.name}
                      </span>
                    )}
                    <FileTypeBadge type={report.fileType} />
                    <span className="text-xs ml-auto" style={{ color: "oklch(0.45 0.04 70)" }}>
                      {new Date(report.createdAt).toLocaleDateString("en-CA", { year: "numeric", month: "short", day: "numeric" })}
                    </span>
                  </div>
                  <h2
                    className="text-lg font-bold mb-1"
                    style={{ fontFamily: "'Playfair Display', serif", color: "oklch(0.93 0.03 80)" }}
                  >
                    {report.title}
                  </h2>
                  {report.description && (
                    <p className="text-sm mb-3 leading-relaxed" style={{ color: "oklch(0.58 0.05 70)" }}>
                      {report.description}
                    </p>
                  )}
                  <div className="flex items-center gap-4">
                    {(report.fileUrl || report.convertedHtml) && (
                      <button
                        onClick={() => setOpenReport(report as Report)}
                        className="inline-flex items-center gap-1.5 text-sm font-medium"
                        style={{ color: "oklch(0.72 0.14 65)" }}
                      >
                        Read <ArrowRight size={13} />
                      </button>
                    )}
                    {report.fileUrl && (
                      <a
                        href={report.fileUrl}
                        download
                        className="inline-flex items-center gap-1.5 text-xs"
                        style={{ color: "oklch(0.50 0.04 70)" }}
                      >
                        <Download size={12} /> Download
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
