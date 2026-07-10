import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import { FileText, FileType, FileCode, ArrowRight } from "lucide-react";

function FileTypeBadge({ type }: { type: string | null | undefined }) {
  const map: Record<string, { label: string; color: string }> = {
    pdf: { label: "PDF", color: "oklch(0.65 0.16 55)" },
    docx: { label: "WORD", color: "oklch(0.55 0.14 230)" },
    md: { label: "MD", color: "oklch(0.60 0.14 160)" },
  };
  const t = map[type ?? ""] ?? { label: type?.toUpperCase() ?? "FILE", color: "oklch(0.50 0.05 70)" };
  return (
    <span
      className="inline-block text-xs font-bold px-2 py-0.5 rounded"
      style={{ background: t.color + "22", color: t.color, border: `1px solid ${t.color}44` }}
    >
      {t.label}
    </span>
  );
}

export default function Home() {
  const { data: currentReport } = trpc.reports.current.useQuery();
  const { data: settings } = trpc.settings.all.useQuery();

  const workingOn = settings?.["working_on"] ?? "";

  return (
    <div>
      {/* ── Hero ── */}
      <section className="py-16 md:py-24">
        <div className="container max-w-3xl">
          <p
            className="text-xs tracking-widest uppercase mb-4"
            style={{ color: "oklch(0.65 0.16 55)" }}
          >
            Field Research · Prompt Linguistics · AI Behavior
          </p>
          <h1
            className="text-4xl md:text-6xl font-bold mb-4 leading-tight"
            style={{ fontFamily: "'Playfair Display', serif", color: "oklch(0.72 0.14 65)" }}
          >
            Matt Gallantry
          </h1>
          <p
            className="text-lg md:text-xl mb-6"
            style={{ color: "oklch(0.65 0.16 55)" }}
          >
            Field Researcher · Prompt Linguist · Builder
          </p>
          <div
            className="h-px mb-8"
            style={{ background: "linear-gradient(90deg, oklch(0.72 0.14 65), transparent)" }}
          />
          <p className="text-base leading-relaxed max-w-2xl" style={{ color: "oklch(0.75 0.04 70)" }}>
            This is the field station. A place where language meets machine, where observation becomes
            framework, and where the work of understanding AI — honestly, carefully, without shortcuts —
            gets documented and shared. Everything here is built from real sessions, real questions,
            and real results.
          </p>
          <div className="flex flex-wrap gap-4 mt-8">
            <Link
              href="/current-report"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded font-medium text-sm transition-all"
              style={{ background: "oklch(0.72 0.14 65)", color: "oklch(0.10 0.01 60)" }}
            >
              Current Field Report <ArrowRight size={14} />
            </Link>
            <Link
              href="/prompt-linguistics"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded font-medium text-sm border transition-all"
              style={{ borderColor: "oklch(0.72 0.14 65)", color: "oklch(0.72 0.14 65)" }}
            >
              Prompt Linguistics
            </Link>
          </div>
        </div>
      </section>

      {/* ── Gold divider ── */}
      <div className="container">
        <div className="h-px" style={{ background: "linear-gradient(90deg, transparent, oklch(0.72 0.14 65 / 0.4), transparent)" }} />
      </div>

      {/* ── Dynamic bottom section ── */}
      <section className="py-12">
        <div className="container max-w-3xl">
          <p
            className="text-xs tracking-widest uppercase mb-6"
            style={{ color: "oklch(0.50 0.05 70)" }}
          >
            From the Field
          </p>

          {/* Latest report card */}
          {currentReport ? (
            <div
              className="rounded-lg border p-6 mb-6 transition-all"
              style={{ background: "oklch(0.13 0.01 60)", borderColor: "oklch(0.22 0.03 65)" }}
            >
              <div className="flex items-center gap-2 mb-3">
                <span
                  className="text-xs tracking-widest uppercase font-semibold"
                  style={{ color: "oklch(0.65 0.16 55)" }}
                >
                  Current Field Report
                </span>
                <FileTypeBadge type={currentReport.fileType} />
              </div>
              <h2
                className="text-xl font-bold mb-2"
                style={{ fontFamily: "'Playfair Display', serif", color: "oklch(0.93 0.03 80)" }}
              >
                {currentReport.title}
              </h2>
              {currentReport.description && (
                <p className="text-sm mb-4 leading-relaxed" style={{ color: "oklch(0.60 0.05 70)" }}>
                  {currentReport.description}
                </p>
              )}
              <Link
                href="/current-report"
                className="inline-flex items-center gap-2 text-sm font-medium transition-colors"
                style={{ color: "oklch(0.72 0.14 65)" }}
              >
                Read Report <ArrowRight size={14} />
              </Link>
            </div>
          ) : (
            <div
              className="rounded-lg border p-6 mb-6"
              style={{ background: "oklch(0.13 0.01 60)", borderColor: "oklch(0.22 0.03 65)" }}
            >
              <p className="text-sm" style={{ color: "oklch(0.50 0.04 70)" }}>
                New field report coming soon.
              </p>
            </div>
          )}

          {/* What I'm working on */}
          {workingOn && (
            <div
              className="rounded-lg border p-6"
              style={{ background: "oklch(0.12 0.01 60)", borderColor: "oklch(0.20 0.03 65)" }}
            >
              <p
                className="text-xs tracking-widest uppercase mb-3 font-semibold"
                style={{ color: "oklch(0.50 0.05 70)" }}
              >
                What I'm Working On
              </p>
              <p className="text-sm leading-relaxed" style={{ color: "oklch(0.75 0.04 70)" }}>
                {workingOn}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ── Quick nav to other pages ── */}
      <section className="py-10 border-t" style={{ borderColor: "oklch(0.18 0.02 60)" }}>
        <div className="container max-w-3xl">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { href: "/field-papers", label: "Field Papers", desc: "All published research" },
              { href: "/prompt-linguistics", label: "Prompt Linguistics", desc: "The full framework" },
              { href: "/kids-and-the-sloth", label: "Kids & The Sloth", desc: "AI literacy for children" },
            ].map(item => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg border p-4 block transition-all group"
                style={{ background: "oklch(0.13 0.01 60)", borderColor: "oklch(0.22 0.03 65)" }}
              >
                <div
                  className="text-sm font-semibold mb-1 group-hover:underline"
                  style={{ color: "oklch(0.72 0.14 65)" }}
                >
                  {item.label}
                </div>
                <div className="text-xs" style={{ color: "oklch(0.50 0.04 70)" }}>
                  {item.desc}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
