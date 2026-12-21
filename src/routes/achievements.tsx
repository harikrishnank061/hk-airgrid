import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Trophy, Lock } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useGameStore } from "@/lib/store";

export const Route = createFileRoute("/achievements")({
  head: () => ({ meta: [{ title: "Achievements — HK AirGrid" }] }),
  component: AchievementsPage,
});

function AchievementsPage() {
  const { achievements } = useGameStore();
  const unlocked = achievements.filter((a) => a.unlockedAt).length;

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 sm:px-6 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 mb-6"
        >
          <h1 className="text-4xl font-bold tracking-tight">Achievements</h1>
          <p className="text-muted-foreground mt-1">
            {unlocked} of {achievements.length} unlocked
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {achievements.map((a, i) => {
            const u = !!a.unlockedAt;
            return (
              <motion.div
                key={a.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className={`rounded-3xl p-6 ${u ? "glass-strong" : "glass opacity-80"}`}
              >
                <div
                  className={`h-12 w-12 rounded-2xl grid place-items-center ${u ? "text-white" : "bg-muted text-muted-foreground"}`}
                  style={u ? { background: "var(--gradient-primary)" } : undefined}
                >
                  {u ? <Trophy className="h-6 w-6" /> : <Lock className="h-5 w-5" />}
                </div>
                <h3 className="mt-4 font-semibold">{a.name}</h3>
                <p className="text-sm text-muted-foreground mt-1">{a.description}</p>
                {u && (
                  <div className="mt-3 text-xs text-success font-medium">
                    Unlocked {new Date(a.unlockedAt!).toLocaleDateString()}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </main>
    </>
  );
}
