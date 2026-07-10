import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { HelpCircle, X } from "lucide-react";

type Voice = "everyday" | "professional" | "watcher";

const voiceInfo = {
  everyday: "Plain language. Anyone can read this.",
  professional: "For researchers, academics, and practitioners.",
  watcher: "The deep layer. For those who want to understand the mechanics behind the mechanics.",
};

const concepts = [
  {
    id: "promptolinguistics",
    title: "Promptolinguistics",
    tag: "DISCIPLINE",
    everyday: "Promptolinguistics is the study of how the words you choose when talking to AI actually change what the AI does. It's not magic — it's language physics. The way you structure a sentence, the words you pick, even the order you say things in — all of it shapes the response you get back.",
    professional: "Promptolinguistics is an emerging applied discipline at the intersection of computational linguistics, cognitive science, and human-AI interaction. It examines how lexical choice, syntactic structure, register, and pragmatic framing influence the generative output of large language models. The field treats the prompt as a functional linguistic artifact — not merely input, but a governing document that shapes model behavior at the token level.",
    watcher: "Promptolinguistics begins with a recognition that language is not a neutral carrier of meaning — it is a force. Every word carries weight, direction, and pressure. When you prompt an AI, you are not describing what you want. You are constructing the conditions under which a specific kind of response becomes possible. The discipline is the study of those conditions: what creates them, what collapses them, and what happens in the space between your intention and the model's interpretation.",
  },
  {
    id: "alcm",
    title: "Atomic Language Control Model (ALCM)",
    tag: "LANGUAGE",
    everyday: "The ALCM is the idea that every single word in a prompt is doing a job. You can't throw words in randomly and expect a good result. Each word either helps the AI understand what you want, or it confuses it. The ALCM teaches you to treat every word like it matters — because it does.",
    professional: "The Atomic Language Control Model posits that prompts function as compositional structures in which each lexical unit carries discrete semantic and directive weight. Unlike holistic prompt evaluation, ALCM analysis operates at the token level, examining how individual word choices constrain or expand the model's generative space. The model provides a framework for systematic prompt decomposition, enabling practitioners to identify which elements are load-bearing and which introduce noise or ambiguity.",
    watcher: "The ALCM is the grammar of control. It recognizes that a prompt is not a paragraph — it is a sequence of decisions. Each word is a gate. Open it correctly and the model moves through. Open it wrong and the model drifts, fills in, or defaults to its training distribution rather than your intent. The ALCM is the practice of knowing which gates you are opening and why.",
  },
  {
    id: "variable-scale",
    title: "Variable Scale Theory",
    tag: "MEASUREMENT",
    everyday: "Variable Scale Theory is about understanding that AI doesn't give you the same quality of answer every time — even if you ask the same question. The 'scale' is how much the AI is actually working with your words versus falling back on its default patterns. Learning to read this scale helps you know when to push, when to rephrase, and when to start fresh.",
    professional: "Variable Scale Theory addresses the non-deterministic nature of LLM output by proposing a measurable spectrum of response fidelity — from high-fidelity alignment with prompt intent to low-fidelity pattern-completion based on training priors. The theory provides a diagnostic framework for evaluating whether a model is operating within the user's constructed context or has drifted toward statistical defaults. It supports iterative prompt refinement by identifying the variables most responsible for scale degradation.",
    watcher: "The scale is always moving. Every response the model gives you is somewhere on a spectrum between 'this came from your prompt' and 'this came from the model's training.' Variable Scale Theory names that spectrum and gives you the tools to read it. When you understand the scale, you stop being surprised by bad answers. You start seeing them as data — evidence of where the model lost your thread and why.",
  },
  {
    id: "whelm-scale",
    title: "The Whelm Scale",
    tag: "MEASUREMENT",
    everyday: "The Whelm Scale measures how overwhelmed or underwhelmed an AI session is getting. Too much information at once and the AI starts to lose track — that's overwhelm. Too little and it starts guessing — that's underwhelm. The Whelm Scale helps you find the sweet spot where the AI is working at its best.",
    professional: "The Whelm Scale is a session-level diagnostic instrument that quantifies cognitive load relative to model capacity within a given context window. It identifies two failure modes: overwhelm, in which prompt complexity or volume exceeds the model's effective processing bandwidth, resulting in context collapse or priority inversion; and underwhelm, in which insufficient constraint allows the model to default to generalized output. Calibrating to the optimal whelm range is a core practice in sustained high-fidelity AI sessions.",
    watcher: "Whelm is the pressure inside the session. Too much and the model compresses — it starts summarizing your intent instead of following it. Too little and the model expands — it fills the space with its own patterns. The Whelm Scale is how you feel the pressure in real time. It's not a number. It's a read. And learning to read it is one of the most important skills in the framework.",
  },
  {
    id: "token-zero",
    title: "Token Zero",
    tag: "CORE",
    everyday: "Token Zero is the very first impression you give the AI before you've even asked your real question. It's the setup — the context you lay down that tells the AI who you are, what kind of conversation this is, and what the rules are. Get Token Zero right and everything that follows is easier.",
    professional: "Token Zero refers to the pre-prompt or session-opening context that establishes the operational parameters of a human-AI interaction. It precedes the primary task instruction and functions as a register-setting mechanism, calibrating the model's response style, role assumption, and constraint framework before any substantive exchange occurs. Token Zero design is a critical determinant of session quality, as it shapes the model's prior distribution for all subsequent outputs within the context window.",
    watcher: "Token Zero is the moment before the conversation begins. It is the frame you build before you put anything in it. Most people skip it — they jump straight to the question and then wonder why the answer feels generic. Token Zero is the practice of arriving intentionally. Of telling the model: here is the space we are working in. Here is what matters. Here is who is in charge. Everything after Token Zero is downstream of that decision.",
  },
  {
    id: "kinematics",
    title: "Kinematics of the Word",
    tag: "DISCIPLINE",
    everyday: "Kinematics of the Word is about how words move inside a prompt — the direction they push the AI, the speed they carry, and the path they create. Some words pull the AI toward you. Some push it away. Some words set a pace. Understanding the motion of language helps you write prompts that go where you want them to go.",
    professional: "Kinematics of the Word is a sub-discipline within Promptolinguistics that applies principles of motion analysis to lexical behavior within prompt structures. It examines the directional, velocity, and trajectory properties of individual words and phrases — how they orient the model's generative path, accelerate or decelerate response specificity, and create or collapse semantic momentum. The framework draws on vector linguistics and pragmatic force theory to provide a motion-based vocabulary for prompt analysis.",
    watcher: "Language moves. It has direction. It has speed. It has mass. When you write a prompt, you are not placing words on a page — you are setting things in motion. Kinematics of the Word is the study of that motion: which words push, which words pull, which words hold still, and which words create the kind of momentum that carries a session forward without losing its shape. It is physics applied to language. And once you see it, you cannot unsee it.",
  },
];

export default function PromptLinguistics() {
  const [voice, setVoice] = useState<Voice>("everyday");
  const [showVoiceInfo, setShowVoiceInfo] = useState(false);
  const { data: settings } = trpc.settings.all.useQuery();
  const gallantryUrl = settings?.["gallantryai_url"] || "https://gallantryai-k6tj495b.manus.space";

  return (
    <div className="container py-10 max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <p
          className="text-xs tracking-widest uppercase mb-2"
          style={{ color: "oklch(0.65 0.16 55)" }}
        >
          Framework
        </p>
        <h1
          className="text-3xl md:text-4xl font-bold mb-3"
          style={{ fontFamily: "'Playfair Display', serif", color: "oklch(0.72 0.14 65)" }}
        >
          Prompt Linguistics
        </h1>
        <p className="text-sm max-w-2xl leading-relaxed" style={{ color: "oklch(0.60 0.05 70)" }}>
          A framework for understanding how language shapes AI behavior — built from real sessions,
          real observations, and real results. Select a voice to read at the level that works for you.
        </p>
        <div
          className="h-px mt-6"
          style={{ background: "linear-gradient(90deg, oklch(0.72 0.14 65 / 0.4), transparent)" }}
        />
      </div>

      {/* Voice toggle */}
      <div className="flex items-center gap-1 mb-10 border-b" style={{ borderColor: "oklch(0.22 0.03 65)" }}>
        {(["everyday", "professional", "watcher"] as Voice[]).map(v => (
          <button
            key={v}
            onClick={() => setVoice(v)}
            className="px-4 py-2.5 text-sm font-medium capitalize transition-all border-b-2 -mb-px"
            style={{
              color: voice === v ? "oklch(0.72 0.14 65)" : "oklch(0.55 0.05 70)",
              borderBottomColor: voice === v ? "oklch(0.72 0.14 65)" : "transparent",
            }}
          >
            {v}
          </button>
        ))}
        {/* ? button */}
        <button
          className="ml-2 p-1.5 rounded transition-colors"
          style={{ color: "oklch(0.50 0.05 70)" }}
          onClick={() => setShowVoiceInfo(v => !v)}
          aria-label="What are the three voices?"
        >
          <HelpCircle size={16} />
        </button>
      </div>

      {/* Voice info popup */}
      {showVoiceInfo && (
        <div
          className="rounded-lg border p-5 mb-8 relative"
          style={{ background: "oklch(0.15 0.02 60)", borderColor: "oklch(0.72 0.14 65 / 0.4)" }}
        >
          <button
            className="absolute top-3 right-3"
            style={{ color: "oklch(0.55 0.05 70)" }}
            onClick={() => setShowVoiceInfo(false)}
          >
            <X size={16} />
          </button>
          <p
            className="text-xs tracking-widest uppercase mb-3 font-semibold"
            style={{ color: "oklch(0.65 0.16 55)" }}
          >
            The Three Voices
          </p>
          {(Object.entries(voiceInfo) as [Voice, string][]).map(([v, desc]) => (
            <div key={v} className="mb-2 last:mb-0">
              <span
                className="text-sm font-semibold capitalize"
                style={{ color: "oklch(0.72 0.14 65)" }}
              >
                {v}
              </span>
              <span className="text-sm ml-2" style={{ color: "oklch(0.65 0.05 70)" }}>
                — {desc}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Concepts */}
      <div className="space-y-10">
        {concepts.map((concept, i) => (
          <div key={concept.id}>
            {i > 0 && (
              <div
                className="h-px mb-10"
                style={{ background: "oklch(0.20 0.02 65)" }}
              />
            )}
            <div className="flex items-start gap-3 mb-3">
              <span
                className="text-xs font-bold px-2 py-0.5 rounded mt-1"
                style={{ background: "oklch(0.72 0.14 65 / 0.15)", color: "oklch(0.72 0.14 65)" }}
              >
                {concept.tag}
              </span>
              <h2
                className="text-xl md:text-2xl font-bold"
                style={{ fontFamily: "'Playfair Display', serif", color: "oklch(0.93 0.03 80)" }}
              >
                {concept.title}
              </h2>
            </div>
            <p
              className="text-base leading-relaxed"
              style={{ color: "oklch(0.72 0.05 72)" }}
            >
              {concept[voice]}
            </p>
          </div>
        ))}
      </div>

      {/* Link to full site */}
      <div
        className="mt-14 rounded-lg border p-6 text-center"
        style={{ background: "oklch(0.13 0.01 60)", borderColor: "oklch(0.22 0.03 65)" }}
      >
        <p className="text-sm mb-3" style={{ color: "oklch(0.60 0.05 70)" }}>
          This is a curated overview. The full framework — all 64 terms, the complete lexicon,
          and the living research — lives at GallantryAI.
        </p>
        <a
          href={gallantryUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded font-medium text-sm border transition-all"
          style={{ borderColor: "oklch(0.72 0.14 65)", color: "oklch(0.72 0.14 65)" }}
        >
          Visit GallantryAI — Full Framework →
        </a>
      </div>
    </div>
  );
}
