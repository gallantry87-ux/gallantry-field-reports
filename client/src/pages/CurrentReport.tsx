import { trpc } from "@/lib/trpc";
import { Streamdown } from "streamdown";
import { Download } from "lucide-react";

function FileTypeBadge({ type }: { type: string | null | undefined }) {
  const map: Record<string, { label: string; color: string }> = {
    pdf: { label: "PDF", color: "oklch(0.65 0.16 55)" },
    docx: { label: "WORD", color: "oklch(0.55 0.14 230)" },
    md: { label: "MARKDOWN", color: "oklch(0.60 0.14 160)" },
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

export default function CurrentReport() {
  const { data: report, isLoading } = trpc.reports.current.useQuery();

  if (isLoading) {
    return (
      <div className="container py-16 max-w-3xl">
        <div className="h-8 w-48 rounded mb-4" style={{ background: "oklch(0.18 0.02 60)", animation: "pulse 2s infinite" }} />
        <div className="h-4 w-full rounded mb-2" style={{ background: "oklch(0.18 0.02 60)", animation: "pulse 2s infinite" }} />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="container py-24 max-w-3xl text-center">
        <div
          className="text-5xl mb-6"
          style={{ fontFamily: "'Playfair Display', serif", color: "oklch(0.72 0.14 65)" }}
        >
          ⊙
        </div>
        <h1
          className="text-2xl font-bold mb-3"
          style={{ fontFamily: "'Playfair Display', serif", color: "oklch(0.72 0.14 65)" }}
        >
          New Report Coming
        </h1>
        <p className="text-sm" style={{ color: "oklch(0.55 0.05 70)" }}>
          The next field report is being prepared. Check back soon.
        </p>
      </div>
    );
  }

  return (
    <div className="container py-10 max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-3">
          <span
            className="text-xs tracking-widest uppercase font-semibold"
            style={{ color: "oklch(0.65 0.16 55)" }}
          >
            Current Field Report
          </span>
          <FileTypeBadge type={report.fileType} />
        </div>
        <h1
          className="text-3xl md:text-4xl font-bold mb-3"
          style={{ fontFamily: "'Playfair Display', serif", color: "oklch(0.72 0.14 65)" }}
        >
          {report.title}
        </h1>
        {report.description && (
          <p className="text-base leading-relaxed" style={{ color: "oklch(0.60 0.05 70)" }}>
            {report.description}
          </p>
        )}
        <div
          className="h-px mt-6"
          style={{ background: "linear-gradient(90deg, oklch(0.72 0.14 65 / 0.4), transparent)" }}
        />
      </div>

      {/* Document viewer */}
      <div
        className="rounded-lg border overflow-hidden"
        style={{ background: "oklch(0.13 0.01 60)", borderColor: "oklch(0.22 0.03 65)" }}
      >
        {report.fileType === "pdf" && report.fileUrl && (
          <div>
            {/* Mobile: link to open PDF */}
            <div className="md:hidden p-6 text-center">
              <p className="text-sm mb-4" style={{ color: "oklch(0.60 0.05 70)" }}>
                Tap below to open this PDF report.
              </p>
              <a
                href={report.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded font-medium text-sm"
                style={{ background: "oklch(0.72 0.14 65)", color: "oklch(0.10 0.01 60)" }}
              >
                <Download size={14} /> Open PDF
              </a>
            </div>
            {/* Desktop: embed */}
            <div className="hidden md:block">
              <iframe
                src={report.fileUrl}
                className="w-full"
                style={{ height: "80vh", border: "none" }}
                title={report.title}
              />
            </div>
            {/* Download fallback */}
            <div
              className="border-t px-6 py-3 flex items-center justify-between"
              style={{ borderColor: "oklch(0.22 0.03 65)" }}
            >
              <span className="text-xs" style={{ color: "oklch(0.50 0.04 70)" }}>
                {report.fileName}
              </span>
              <a
                href={report.fileUrl}
                download
                className="inline-flex items-center gap-1.5 text-xs font-medium"
                style={{ color: "oklch(0.72 0.14 65)" }}
              >
                <Download size={12} /> Download
              </a>
            </div>
          </div>
        )}

        {report.fileType === "docx" && report.convertedHtml && (
          <div
            className="p-6 md:p-10 prose max-w-none overflow-auto"
            style={{
              color: "oklch(0.85 0.03 75)",
              maxHeight: "80vh",
            }}
            dangerouslySetInnerHTML={{ __html: report.convertedHtml }}
          />
        )}

        {report.fileType === "md" && report.convertedHtml && (
          <div
            className="p-6 md:p-10 overflow-auto"
            style={{ maxHeight: "80vh", color: "oklch(0.85 0.03 75)" }}
          >
            <Streamdown>{report.convertedHtml}</Streamdown>
          </div>
        )}

        {!report.fileUrl && !report.convertedHtml && (
          <div className="p-10 text-center">
            <p className="text-sm" style={{ color: "oklch(0.50 0.04 70)" }}>
              File not available.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
