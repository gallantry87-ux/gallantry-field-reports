import { trpc } from "@/lib/trpc";

const DEFAULT_BIO = `Matt Gallantry is a father, a garbageman, and a builder — in that order.

He lives in Midland, Ontario, and has spent the last several years doing something most people haven't: sitting with AI, watching it closely, and writing down exactly what he sees.

Not as a researcher with credentials. Not as a tech insider. As a citizen. As a parent. As someone who believes that the most important people in the AI conversation are the ones who aren't being invited to it.

GallantryAI is the result of that work. A framework built from real sessions, real observations, and a stubborn refusal to accept that AI is someone else's problem to figure out.

The field reports on this site are the ongoing record of that work. Read them. Push back on them. Share them. That is the point.`;

export default function About() {
  const { data: settings } = trpc.settings.all.useQuery();
  const bio = settings?.["about_bio"] || DEFAULT_BIO;

  return (
    <div className="container py-10 max-w-3xl">
      {/* Header */}
      <div className="mb-8">
        <p
          className="text-xs tracking-widest uppercase mb-2"
          style={{ color: "oklch(0.65 0.16 55)" }}
        >
          The Builder
        </p>
        <h1
          className="text-3xl md:text-4xl font-bold mb-3"
          style={{ fontFamily: "'Playfair Display', serif", color: "oklch(0.72 0.14 65)" }}
        >
          About
        </h1>
        <div
          className="h-px mt-6"
          style={{ background: "linear-gradient(90deg, oklch(0.72 0.14 65 / 0.4), transparent)" }}
        />
      </div>

      {/* Bio */}
      <div className="space-y-5">
        {bio.split("\n\n").filter(Boolean).map((para, i) => (
          <p
            key={i}
            className="text-base leading-relaxed"
            style={{ color: i === 0 ? "oklch(0.80 0.04 72)" : "oklch(0.68 0.04 72)" }}
          >
            {para}
          </p>
        ))}
      </div>

      {/* Divider */}
      <div
        className="h-px my-10"
        style={{ background: "linear-gradient(90deg, transparent, oklch(0.72 0.14 65 / 0.3), transparent)" }}
      />

      {/* Quick facts */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {[
          { label: "Location", value: "Midland, Ontario" },
          { label: "Year", value: "2026" },
          { label: "Framework", value: "GallantryAI" },
          { label: "Discipline", value: "Prompt Linguistics" },
          { label: "Approach", value: "Citizen Research" },
          { label: "Shortcut?", value: "Never." },
        ].map(item => (
          <div
            key={item.label}
            className="rounded-lg border p-4"
            style={{ background: "oklch(0.13 0.01 60)", borderColor: "oklch(0.22 0.03 65)" }}
          >
            <div className="text-xs mb-1" style={{ color: "oklch(0.50 0.04 70)" }}>
              {item.label}
            </div>
            <div className="text-sm font-semibold" style={{ color: "oklch(0.72 0.14 65)" }}>
              {item.value}
            </div>
          </div>
        ))}
      </div>

      {/* Link to GallantryAI */}
      <div className="mt-10 text-center">
        <a
          href={settings?.["gallantryai_url"] || "https://gallantryai-k6tj495b.manus.space"}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded font-medium text-sm border transition-all"
          style={{ borderColor: "oklch(0.72 0.14 65)", color: "oklch(0.72 0.14 65)" }}
        >
          Visit GallantryAI — The Full Framework →
        </a>
      </div>
    </div>
  );
}
