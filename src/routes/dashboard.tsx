import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Camera, Upload, BarChart3, Trophy, History, Play } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useGameStore, DIFFICULTY_GRID, DIFFICULTY_LABEL, type Difficulty } from "@/lib/store";
import { useRef, useState } from "react";
import { readImageFile } from "@/lib/image";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — HK AirGrid" },
      {
        name: "description",
        content: "Start a new puzzle, choose difficulty, and review your stats.",
      },
    ],
  }),
  component: Dashboard,
});

const difficulties: Difficulty[] = ["easy", "medium", "hard", "expert"];

function Dashboard() {
  const { difficulty, setDifficulty, records, achievements, setImage } = useGameStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const navigate = useNavigate();

  const unlocked = achievements.filter((a) => a.unlockedAt).length;
  const bestTime = records.length ? Math.min(...records.map((r) => r.timeSec)) : 0;
  const scored = records.filter((r) => r.efficiency !== null);
  const avgEfficiency = scored.length
    ? Math.round(scored.reduce((s, r) => s + r.efficiency!, 0) / scored.length)
    : null;

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setUploadError(null);
    try {
      const image = await readImageFile(f);
      setImage(image);
      navigate({ to: "/play" });
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Could not load this image.");
      e.target.value = "";
    }
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 sm:px-6 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 mb-8"
        >
          <h1 className="text-4xl font-bold tracking-tight">Welcome back 👋</h1>
          <p className="text-muted-foreground mt-1">Pick a difficulty and launch a new puzzle.</p>
        </motion.div>

        {/* Stats row */}
        <div className="grid sm:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Games played", value: records.length, icon: Play },
            { label: "Best time", value: bestTime ? `${bestTime}s` : "—", icon: History },
            {
              label: "Avg efficiency",
              value: avgEfficiency !== null ? `${avgEfficiency}%` : "—",
              icon: BarChart3,
            },
            { label: "Achievements", value: `${unlocked}/${achievements.length}`, icon: Trophy },
          ].map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="glass rounded-3xl p-5"
            >
              <s.icon className="h-5 w-5 text-primary" />
              <div className="mt-3 text-2xl font-bold font-display">{s.value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
            </motion.div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Start puzzle column */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-strong rounded-3xl p-6 sm:p-8">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold">Start a new puzzle</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Capture a fresh image or upload one from your device.
                  </p>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <Link
                  to="/camera"
                  className="group relative overflow-hidden rounded-3xl p-6 text-white"
                  style={{ background: "var(--gradient-primary)" }}
                >
                  <Camera className="h-7 w-7" />
                  <h3 className="mt-4 font-semibold text-lg">Camera Capture</h3>
                  <p className="text-sm text-white/80 mt-1">
                    Frame a scene with your hands and capture instantly.
                  </p>
                  <div className="absolute -bottom-8 -right-8 h-32 w-32 rounded-full bg-white/10 group-hover:scale-110 transition" />
                </Link>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="text-left group relative overflow-hidden rounded-3xl p-6 bg-surface border border-border hover:border-primary/40 transition"
                >
                  <Upload className="h-7 w-7 text-primary" />
                  <h3 className="mt-4 font-semibold text-lg">Upload Image</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Use any image from your gallery or downloads.
                  </p>
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  aria-label="Choose an image for the puzzle"
                  tabIndex={-1}
                  onChange={onUpload}
                />
              </div>
              {uploadError && (
                <p role="alert" className="mt-3 text-sm text-destructive">
                  {uploadError}
                </p>
              )}

              <div className="mt-8">
                <h3 className="font-semibold mb-3">Difficulty</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {difficulties.map((d) => {
                    const active = d === difficulty;
                    return (
                      <motion.button
                        key={d}
                        type="button"
                        aria-pressed={active}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => setDifficulty(d)}
                        className={`rounded-2xl p-4 text-left border transition cursor-pointer ${active ? "border-primary bg-primary/5 shadow-[0_8px_30px_-12px_rgba(37,99,235,0.4)]" : "border-border bg-surface hover:bg-accent"}`}
                      >
                        <div className="text-xs text-muted-foreground">
                          {DIFFICULTY_GRID[d]}×{DIFFICULTY_GRID[d]}
                        </div>
                        <div className={`mt-1 font-semibold ${active ? "text-primary" : ""}`}>
                          {DIFFICULTY_LABEL[d]}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Recent games */}
            <div className="glass rounded-3xl p-6 sm:p-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">Recent games</h2>
                <Link to="/leaderboard" className="text-sm text-primary hover:underline">
                  View all
                </Link>
              </div>
              {records.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  No games yet — start your first puzzle.
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {records.slice(0, 5).map((r) => (
                    <div
                      key={r.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-0 text-sm"
                    >
                      <div className="flex items-center gap-3">
                        <span className="h-9 w-9 rounded-xl bg-primary/10 grid place-items-center text-primary font-semibold shrink-0">
                          {DIFFICULTY_GRID[r.difficulty]}
                        </span>
                        <div>
                          <div className="font-medium">{DIFFICULTY_LABEL[r.difficulty]}</div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(r.date).toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm pl-12 sm:pl-0">
                        <span>
                          <b>{r.timeSec}s</b>
                          <span className="text-muted-foreground"> time</span>
                        </span>
                        <span>
                          <b>{r.moves}</b>
                          <span className="text-muted-foreground"> moves</span>
                        </span>
                        <span>
                          <b>{r.efficiency === null ? "—" : `${r.efficiency}%`}</b>
                          <span className="text-muted-foreground"> efficiency</span>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Side */}
          <div className="space-y-6">
            <div className="glass rounded-3xl p-6">
              <h2 className="text-lg font-bold">Achievements</h2>
              <p className="text-sm text-muted-foreground">Unlock badges as you play.</p>
              <div className="mt-4 space-y-2">
                {achievements.slice(0, 4).map((a) => (
                  <div
                    key={a.id}
                    className={`rounded-2xl p-3 flex items-center gap-3 border ${a.unlockedAt ? "border-success/30 bg-success/5" : "border-border"}`}
                  >
                    <Trophy
                      className={`h-5 w-5 ${a.unlockedAt ? "text-success" : "text-muted-foreground"}`}
                    />
                    <div>
                      <div className="text-sm font-semibold">{a.name}</div>
                      <div className="text-xs text-muted-foreground">{a.description}</div>
                    </div>
                  </div>
                ))}
              </div>
              <Link
                to="/achievements"
                className="mt-4 block text-center text-sm text-primary hover:underline"
              >
                See all
              </Link>
            </div>

            <div
              className="rounded-3xl p-6 text-white"
              style={{ background: "var(--gradient-primary)" }}
            >
              <h3 className="font-bold text-lg">Pro tip</h3>
              <p className="text-sm text-white/85 mt-2">
                Use both hands to form a rectangle in front of the camera. We'll auto-capture the
                frame.
              </p>
              <Link
                to="/camera"
                className="mt-4 inline-flex bg-white text-primary px-4 py-2 rounded-xl text-sm font-semibold"
              >
                Try it now
              </Link>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
