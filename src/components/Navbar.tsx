import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import hkMark from "@/assets/hk-mark.png";

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  const links = [
    { to: "/dashboard", label: "Dashboard" },
    { to: "/leaderboard", label: "Personal Bests" },
    { to: "/achievements", label: "Achievements" },
    { to: "/settings", label: "Settings" },
  ];

  return (
    <header className="sticky top-0 z-40 w-full">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-4">
        <div className="glass-strong rounded-3xl px-4 sm:px-6 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="relative h-9 w-9 rounded-xl grid place-items-center bg-white ring-1 ring-primary/15 overflow-hidden">
              <img src={hkMark} alt="" className="h-8 w-8 object-contain" />
            </div>
            <span className="font-display font-semibold text-lg tracking-tight">
              HK <span className="gradient-text">AirGrid</span>
            </span>
          </Link>
          <nav className="hidden md:flex items-center gap-1 text-sm">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="px-3 py-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-accent transition"
                activeProps={{ className: "px-3 py-2 rounded-xl text-foreground bg-accent" }}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link
              to="/camera"
              className="btn-primary px-4 py-2 rounded-2xl text-sm font-medium hidden sm:inline-flex"
            >
              Start Puzzle
            </Link>
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="md:hidden w-9 h-9 rounded-xl border border-border flex items-center justify-center hover:bg-accent transition text-foreground cursor-pointer"
              aria-label={isOpen ? "Close menu" : "Open menu"}
              aria-expanded={isOpen}
              aria-controls="mobile-navigation"
            >
              {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Drawer */}
        {isOpen && (
          <nav
            id="mobile-navigation"
            className="mt-2 md:hidden glass-strong rounded-3xl p-4 flex flex-col gap-2 animate-in fade-in slide-in-from-top-4 duration-200"
          >
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setIsOpen(false)}
                className="px-4 py-2.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-accent transition font-medium text-sm"
                activeProps={{
                  className: "px-4 py-2.5 rounded-xl text-foreground bg-accent font-semibold",
                }}
              >
                {l.label}
              </Link>
            ))}
            <Link
              to="/camera"
              onClick={() => setIsOpen(false)}
              className="btn-primary px-4 py-2.5 rounded-xl text-center text-sm font-medium mt-2"
            >
              Start Puzzle
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
