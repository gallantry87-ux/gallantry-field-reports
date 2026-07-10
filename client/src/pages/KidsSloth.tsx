import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const BASE = "https://d2xsxph8kpxj0f.cloudfront.net/310519663536092940/k6tj495B6E7cV6HReyNZzD";

const rules = [
  {
    num: "1 of 6",
    tag: "SAFETY",
    title: "Stop. Is it safe?",
    desc: "The sloth holds up a paw. Before you type anything — is it safe? Never share your name, address, school, or phone number with an AI. Your information is yours.",
    img: `${BASE}/sloth-rule1-safety-ZibWTCvUvmyr9rkvkdQYUS.webp`,
    color: "oklch(0.65 0.16 55)",
  },
  {
    num: "2 of 6",
    tag: "HONESTY",
    title: "Does it sound true?",
    desc: "The sloth picks up a magnifying glass. AI can sound very confident and still be wrong. Always check important things with a real person — a parent, a teacher, a book.",
    img: `${BASE}/sloth-rule2-honesty-fzboigvERMDobL9CxvH4LT.webp`,
    color: "oklch(0.60 0.14 160)",
  },
  {
    num: "3 of 6",
    tag: "TRUST",
    title: "Trust is earned.",
    desc: "The sloth builds a tower, one block at a time. You don't have to trust the AI just because it sounds smart. Trust is built slowly, with evidence. Never assumed.",
    img: `${BASE}/sloth-rule3-trust-EsYwo26GKz8Z8UqCYRNmqR.webp`,
    color: "oklch(0.55 0.14 230)",
  },
  {
    num: "4 of 6",
    tag: "AGENCY",
    title: "You're the boss.",
    desc: "The sloth grabs the wheel. The AI helps. You decide. You are always in charge of what you do with what the AI tells you. It is a tool. You are the thinker.",
    img: `${BASE}/sloth-rule4-agency-fZSBzZsPa9u45fLFDPogwt.webp`,
    color: "oklch(0.65 0.16 55)",
  },
  {
    num: "5 of 6",
    tag: "CORRECTION",
    title: "Come back to the path.",
    desc: "The sloth holds a compass. If the AI starts going weird — saying things that feel wrong, scary, or confusing — say so. Stop the session. Tell a grown-up. You can always correct course.",
    img: `${BASE}/sloth-rule5-drift-UkM6LTwyiuRreoRnkNLPWn.webp`,
    color: "oklch(0.60 0.18 30)",
  },
  {
    num: "6 of 6",
    tag: "TOGETHER",
    title: "Side by side.",
    desc: "The buffalo guards. The sloth guides. You are never alone with AI. Use it with a parent, a teacher, or a trusted adult nearby. That is the whole site. Show your teacher this prompt.",
    img: `${BASE}/sloth-rule6-together-v2-Mi3MM8752en7NCUjzmL6vn.webp`,
    color: "oklch(0.72 0.14 65)",
  },
];

export default function KidsSloth() {
  const [current, setCurrent] = useState(0);

  const prev = () => setCurrent(i => (i === 0 ? rules.length - 1 : i - 1));
  const next = () => setCurrent(i => (i === rules.length - 1 ? 0 : i + 1));

  const rule = rules[current];

  return (
    <div className="container py-10 max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <p
          className="text-xs tracking-widest uppercase mb-2"
          style={{ color: "oklch(0.65 0.16 55)" }}
        >
          Education
        </p>
        <h1
          className="text-3xl md:text-4xl font-bold mb-3"
          style={{ fontFamily: "'Playfair Display', serif", color: "oklch(0.72 0.14 65)" }}
        >
          Kids & The Sloth
        </h1>
        <p className="text-sm max-w-2xl leading-relaxed" style={{ color: "oklch(0.60 0.05 70)" }}>
          GallantryAI for kids is about one thing: you are in charge. The AI is a tool. You are the thinker.
          The sloth knows — slow down, think first, ask a grown-up. Six rules. Real simple. Built for ages 6 and up.
        </p>
        <div
          className="h-px mt-6"
          style={{ background: "linear-gradient(90deg, oklch(0.72 0.14 65 / 0.4), transparent)" }}
        />
      </div>

      {/* What is GallantryAI for Kids */}
      <div
        className="rounded-lg border p-6 mb-10"
        style={{ background: "oklch(0.13 0.01 60)", borderColor: "oklch(0.22 0.03 65)" }}
      >
        <h2
          className="text-xl font-bold mb-3"
          style={{ fontFamily: "'Playfair Display', serif", color: "oklch(0.72 0.14 65)" }}
        >
          What is GallantryAI?
        </h2>
        <p className="text-sm leading-relaxed mb-3" style={{ color: "oklch(0.72 0.05 72)" }}>
          GallantryAI is a thinking partner — not a shortcut. It is a system built by Matt Gallantry
          to help people use AI carefully, honestly, and with full control. For kids, that means one
          simple idea: <strong style={{ color: "oklch(0.72 0.14 65)" }}>you are always the boss.</strong>
        </p>
        <p className="text-sm leading-relaxed mb-3" style={{ color: "oklch(0.72 0.05 72)" }}>
          The sloth is the guide. Slow. Careful. Thoughtful. The buffalo is the protector. Strong.
          Steady. Always watching. Together they represent how we should all approach AI — with patience,
          with awareness, and with someone we trust nearby.
        </p>
        <p className="text-sm leading-relaxed" style={{ color: "oklch(0.72 0.05 72)" }}>
          The six rules below are called <strong style={{ color: "oklch(0.72 0.14 65)" }}>The Leash</strong> —
          not because AI is dangerous, but because every powerful tool needs a steady hand. These rules
          are that hand.
        </p>
      </div>

      {/* Sloth Rule Carousel */}
      <div>
        <p
          className="text-xs tracking-widest uppercase mb-4 font-semibold"
          style={{ color: "oklch(0.50 0.05 70)" }}
        >
          The Six Rules — The Leash
        </p>

        <div
          className="rounded-xl border overflow-hidden"
          style={{ background: "oklch(0.13 0.01 60)", borderColor: "oklch(0.22 0.03 65)" }}
        >
          {/* Image */}
          <div className="relative" style={{ background: "oklch(0.10 0.01 60)" }}>
            <img
              src={rule.img}
              alt={`Rule ${current + 1}: ${rule.tag}`}
              className="w-full object-contain"
              style={{ maxHeight: "420px" }}
            />
            {/* Nav arrows */}
            <button
              onClick={prev}
              className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full transition-all"
              style={{ background: "oklch(0.10 0.01 60 / 0.8)", color: "oklch(0.72 0.14 65)" }}
              aria-label="Previous rule"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={next}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full transition-all"
              style={{ background: "oklch(0.10 0.01 60 / 0.8)", color: "oklch(0.72 0.14 65)" }}
              aria-label="Next rule"
            >
              <ChevronRight size={20} />
            </button>
          </div>

          {/* Rule content */}
          <div className="p-6">
            <div className="flex items-center gap-3 mb-2">
              <span
                className="text-xs font-bold px-2 py-0.5 rounded"
                style={{ background: rule.color + "22", color: rule.color, border: `1px solid ${rule.color}44` }}
              >
                {rule.tag}
              </span>
              <span className="text-xs" style={{ color: "oklch(0.45 0.04 70)" }}>
                {rule.num}
              </span>
            </div>
            <h3
              className="text-xl font-bold mb-2"
              style={{ fontFamily: "'Playfair Display', serif", color: "oklch(0.93 0.03 80)" }}
            >
              {rule.title}
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: "oklch(0.65 0.05 70)" }}>
              {rule.desc}
            </p>
          </div>

          {/* Dot indicators */}
          <div className="flex justify-center gap-2 pb-5">
            {rules.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className="w-2 h-2 rounded-full transition-all"
                style={{
                  background: i === current ? "oklch(0.72 0.14 65)" : "oklch(0.30 0.03 65)",
                }}
                aria-label={`Go to rule ${i + 1}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Show your teacher note */}
      <div
        className="mt-8 rounded-lg border p-5 text-center"
        style={{ background: "oklch(0.12 0.01 60)", borderColor: "oklch(0.72 0.14 65 / 0.3)" }}
      >
        <p className="text-sm font-semibold mb-1" style={{ color: "oklch(0.72 0.14 65)" }}>
          For Educators & Parents
        </p>
        <p className="text-xs leading-relaxed" style={{ color: "oklch(0.55 0.05 70)" }}>
          Show your teacher or parent this page. The six rules are free to use in any classroom or home.
          The full GallantryAI framework — built for adults — is at{" "}
          <a
            href="https://gallantryai-k6tj495b.manus.space"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "oklch(0.72 0.14 65)" }}
          >
            GallantryAI
          </a>.
        </p>
      </div>
    </div>
  );
}
