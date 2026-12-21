import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Trophy, Medal, Award } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useGameStore, DIFFICULTY_LABEL, DIFFICULTY_GRID } from "@/lib/store";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";

export const Route = createFileRoute("/leaderboard")({
  head: () => ({ meta: [{ title: "Personal Bests — HK AirGrid" }] }),
  component: Leaderboard,
});

function Leaderboard() {
  const records = useGameStore((s) => s.records);
  const ranked = [...records].sort((a, b) => a.timeSec - b.timeSec);

  const data = (["easy", "medium", "hard", "expert"] as const)
    .map((d) => {
      const r = records.filter((x) => x.difficulty === d);
      return {
        name: DIFFICULTY_LABEL[d],
        best: r.length ? Math.min(...r.map((x) => x.timeSec)) : 0,
        games: r.length,
      };
    })
    .filter((entry) => entry.games > 0);

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 sm:px-6 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 mb-6"
        >
          <h1 className="text-4xl font-bold tracking-tight">Personal Bests</h1>
          <p className="text-muted-foreground mt-1">Runs saved in this browser, ranked by time.</p>
        </motion.div>

        <div className="grid lg:grid-cols-[1fr_360px] gap-6">
          <div className="glass-strong rounded-3xl p-6 min-w-0">
            <h2 className="font-semibold mb-4">Top runs</h2>
            {ranked.length === 0 ? (
              <div className="py-16 text-center text-muted-foreground">
                No games yet — play your first puzzle.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-xs text-muted-foreground">
                    <tr className="text-left">
                      <th className="py-2 pr-3">#</th>
                      <th className="py-2 pr-3">Player</th>
                      <th className="py-2 pr-3">Difficulty</th>
                      <th className="py-2 pr-3">Time</th>
                      <th className="py-2 pr-3">Moves</th>
                      <th className="py-2 pr-3">Efficiency</th>
                      <th className="py-2 pr-3">Gesture moves</th>
                      <th className="py-2 pr-3">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ranked.slice(0, 20).map((r, i) => (
                      <tr key={r.id} className="border-t border-border">
                        <td className="py-3 pr-3">
                          <span className="inline-flex items-center gap-1">
                            {i === 0 ? (
                              <Trophy className="h-4 w-4 text-warning" />
                            ) : i === 1 ? (
                              <Medal className="h-4 w-4 text-secondary" />
                            ) : i === 2 ? (
                              <Award className="h-4 w-4 text-primary" />
                            ) : (
                              <span className="text-muted-foreground">{i + 1}</span>
                            )}
                          </span>
                        </td>
                        <td className="py-3 pr-3 font-medium">{r.username}</td>
                        <td className="py-3 pr-3">
                          {DIFFICULTY_LABEL[r.difficulty]}{" "}
                          <span className="text-muted-foreground">
                            ({DIFFICULTY_GRID[r.difficulty]}×{DIFFICULTY_GRID[r.difficulty]})
                          </span>
                        </td>
                        <td className="py-3 pr-3 font-semibold">{r.timeSec}s</td>
                        <td className="py-3 pr-3">{r.moves}</td>
                        <td className="py-3 pr-3">
                          {r.efficiency === null ? "—" : `${r.efficiency}%`}
                        </td>
                        <td className="py-3 pr-3">{r.gestureMoves}</td>
                        <td className="py-3 pr-3 text-muted-foreground">
                          {new Date(r.date).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="glass rounded-3xl p-6 min-w-0">
            <h2 className="font-semibold mb-3">Best time by difficulty</h2>
            {data.length === 0 ? (
              <p className="py-16 text-center text-sm text-muted-foreground">
                Complete a puzzle to see your best times.
              </p>
            ) : (
              <div className="h-64 min-w-0">
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                  initialDimension={{ width: 320, height: 256 }}
                >
                  <BarChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#64748B" }} />
                    <YAxis tick={{ fontSize: 12, fill: "#64748B" }} />
                    <Tooltip
                      cursor={{ fill: "rgba(37,99,235,0.06)" }}
                      contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0" }}
                    />
                    <Bar dataKey="best" radius={[8, 8, 0, 0]} fill="#2563EB" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
