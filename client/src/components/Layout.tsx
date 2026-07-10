import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Menu, X } from "lucide-react";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/current-report", label: "Current Field Report" },
  { href: "/field-papers", label: "Field Papers" },
  { href: "/prompt-linguistics", label: "Prompt Linguistics" },
  { href: "/kids-and-the-sloth", label: "Kids & The Sloth" },
  { href: "/about", label: "About" },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [location] = useLocation();

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "oklch(0.10 0.01 60)" }}>
      {/* ── Top Nav ── */}
      <header
        className="sticky top-0 z-50 border-b"
        style={{ background: "oklch(0.10 0.01 60)", borderColor: "oklch(0.22 0.03 65)" }}
      >
        <div className="container flex items-center justify-between py-3">
          {/* Logo */}
          <Link href="/" className="flex flex-col leading-tight group">
            <span
              className="text-xl font-bold tracking-tight"
              style={{ fontFamily: "'Playfair Display', serif", color: "oklch(0.72 0.14 65)" }}
            >
              GallantryAI
            </span>
            <span className="text-xs" style={{ color: "oklch(0.65 0.16 55)" }}>
              A Thinking Partner. Not a Shortcut.
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-6">
            {navLinks.map(link => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-medium transition-colors duration-200"
                style={{
                  color: location === link.href
                    ? "oklch(0.72 0.14 65)"
                    : "oklch(0.60 0.05 70)",
                  borderBottom: location === link.href ? "1px solid oklch(0.72 0.14 65)" : "1px solid transparent",
                  paddingBottom: "2px",
                }}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Mobile hamburger */}
          <button
            className="md:hidden p-2 rounded"
            style={{ color: "oklch(0.72 0.14 65)" }}
            onClick={() => setMenuOpen(v => !v)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div
            className="md:hidden border-t"
            style={{ background: "oklch(0.12 0.01 60)", borderColor: "oklch(0.22 0.03 65)" }}
          >
            {navLinks.map(link => (
              <Link
                key={link.href}
                href={link.href}
                className="block px-6 py-3 text-sm font-medium border-b transition-colors"
                style={{
                  color: location === link.href ? "oklch(0.72 0.14 65)" : "oklch(0.75 0.05 70)",
                  borderColor: "oklch(0.18 0.02 60)",
                  background: location === link.href ? "oklch(0.15 0.02 60)" : "transparent",
                }}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </div>
        )}
      </header>

      {/* ── Page Content ── */}
      <main className="flex-1">
        {children}
      </main>

      {/* ── Footer ── */}
      <footer
        className="border-t mt-16"
        style={{ background: "oklch(0.10 0.01 60)", borderColor: "oklch(0.22 0.03 65)" }}
      >
        <div className="container py-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            {/* Brand */}
            <div>
              <div
                className="text-lg font-bold mb-1"
                style={{ fontFamily: "'Playfair Display', serif", color: "oklch(0.72 0.14 65)" }}
              >
                GallantryAI
              </div>
              <div className="text-xs" style={{ color: "oklch(0.50 0.04 70)" }}>
                Matt Gallantry · Midland, Ontario · 2026
              </div>
            </div>

            {/* Quick links */}
            <nav className="flex flex-wrap gap-x-5 gap-y-2">
              {navLinks.map(link => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-xs transition-colors"
                  style={{ color: "oklch(0.55 0.08 65)" }}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
