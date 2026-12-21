import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  Hand,
  Camera,
  MousePointerClick,
  Puzzle,
  Trophy,
  BarChart3,
  ArrowRight,
  Sparkles,
  Zap,
  Eye,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "HK AirGrid — Solve Puzzles with Your Hands" },
      {
        name: "description",
        content:
          "A futuristic, gesture-controlled puzzle platform. Capture an image with your camera and solve it using AI hand tracking.",
      },
    ],
  }),
  component: Landing,
});

const features = [
  {
    icon: Hand,
    title: "AI Hand Tracking",
    desc: "MediaPipe-powered detection of both hands and 21 landmarks in real time.",
  },
  {
    icon: Camera,
    title: "Live Camera Capture",
    desc: "Preview your camera, form a hand frame, or capture a center crop.",
  },
  {
    icon: MousePointerClick,
    title: "Gesture Controls",
    desc: "Pinch to select, drag to move, release to drop. Natural and precise.",
  },
  {
    icon: Puzzle,
    title: "Puzzle Generator",
    desc: "Turn an image into a shuffled puzzle from 3×3 up to 6×6.",
  },
  {
    icon: Trophy,
    title: "Personal Bests",
    desc: "Review your fastest runs, saved in this browser.",
  },
  {
    icon: BarChart3,
    title: "Statistics Dashboard",
    desc: "Track time, moves, and move efficiency across completed games.",
  },
];

const steps = [
  {
    n: "01",
    icon: Camera,
    title: "Capture",
    desc: "Frame the scene with your hands. Snap a photo with a glowing rectangle.",
  },
  {
    n: "02",
    icon: Puzzle,
    title: "Generate",
    desc: "We slice your image into pieces and shuffle them on the board.",
  },
  {
    n: "03",
    icon: Hand,
    title: "Solve",
    desc: "Pinch and drag with your hand. Pieces snap into place automatically.",
  },
];

function Landing() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* HERO */}
        <section className="pt-12 pb-20 lg:pt-20 lg:pb-32 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 glass rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground"
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" /> Powered by Computer Vision
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="mt-5 text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.05] tracking-tight"
            >
              Solve puzzles with <span className="gradient-text">just your hands</span>.
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mt-6 text-lg text-muted-foreground max-w-xl"
            >
              HK AirGrid turns any photo into a tactile puzzle you control with mid-air gestures.
              Frame a scene, capture it, and solve it — no mouse required.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <Link
                to="/camera"
                className="btn-primary px-6 py-3.5 rounded-2xl text-sm font-semibold inline-flex items-center gap-2"
              >
                Start Puzzle <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/dashboard"
                className="px-6 py-3.5 rounded-2xl text-sm font-semibold border border-border bg-surface hover:bg-accent transition"
              >
                Open Dashboard
              </Link>
            </motion.div>
            <div className="mt-10 grid grid-cols-3 gap-4 max-w-md">
              {[
                { v: "2", l: "Hands" },
                { v: "21", l: "Landmarks" },
                { v: "6×6", l: "Max Grid" },
              ].map((s) => (
                <div key={s.l} className="glass rounded-2xl p-4">
                  <div className="text-2xl font-bold font-display gradient-text">{s.v}</div>
                  <div className="text-xs text-muted-foreground mt-1">{s.l}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Hero visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="relative aspect-square max-w-lg mx-auto w-full"
          >
            <div
              className="absolute inset-0 rounded-[2.5rem] opacity-60 blur-3xl"
              style={{ background: "var(--gradient-mesh)" }}
            />
            <div className="relative glass-strong rounded-[2rem] p-6 h-full grid grid-rows-[auto_1fr_auto] gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-success animate-pulse" /> Gesture preview
                </div>
                <div className="text-xs text-muted-foreground">Illustration</div>
              </div>
              <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-slate-100 to-blue-50">
                <div className="absolute inset-0 grid grid-cols-4 grid-rows-4">
                  {Array.from({ length: 16 }).map((_, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: [0, 0.4, 0.1] }}
                      transition={{
                        delay: i * 0.04,
                        duration: 2,
                        repeat: Infinity,
                        repeatDelay: 1,
                      }}
                      className="border border-primary/10"
                    />
                  ))}
                </div>
                {/* Hand */}
                <motion.div
                  initial={{ x: 20, y: 20 }}
                  animate={{ x: [20, 80, 40, 20], y: [20, 60, 100, 20] }}
                  transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute"
                >
                  <Hand className="h-16 w-16 text-primary drop-shadow-[0_8px_24px_rgba(37,99,235,0.4)]" />
                </motion.div>
                {/* Frame */}
                <div className="absolute inset-8 rounded-2xl border-2 border-dashed border-primary/40 grid place-items-center">
                  <span className="text-xs font-medium px-2 py-1 rounded-full bg-primary/10 text-primary">
                    Frame Detected
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  { i: Eye, t: "Tracking" },
                  { i: Zap, t: "Realtime" },
                  { i: Hand, t: "Gestures" },
                ].map((b, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-accent px-2 py-2 flex items-center justify-center gap-1.5 text-xs font-medium"
                  >
                    <b.i className="h-3.5 w-3.5 text-primary" /> {b.t}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </section>

        {/* FEATURES */}
        <section className="py-16">
          <div className="text-center max-w-2xl mx-auto">
            <div className="text-xs font-semibold tracking-widest text-primary uppercase">
              Features
            </div>
            <h2 className="mt-2 text-4xl sm:text-5xl font-bold tracking-tight">
              Everything you need to play in the air
            </h2>
            <p className="mt-4 text-muted-foreground">
              A complete platform crafted with the same care as a premium consumer app.
            </p>
          </div>
          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ delay: i * 0.05 }}
                whileHover={{ y: -4 }}
                className="glass rounded-3xl p-6"
              >
                <div
                  className="h-11 w-11 rounded-2xl grid place-items-center text-white mb-4"
                  style={{ background: "var(--gradient-primary)" }}
                >
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-lg">{f.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="py-16">
          <div className="text-center max-w-2xl mx-auto">
            <div className="text-xs font-semibold tracking-widest text-primary uppercase">
              How it works
            </div>
            <h2 className="mt-2 text-4xl sm:text-5xl font-bold tracking-tight">
              Three steps to magic
            </h2>
          </div>
          <div className="mt-12 grid md:grid-cols-3 gap-5">
            {steps.map((s, i) => (
              <motion.div
                key={s.n}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="relative glass-strong rounded-3xl p-7 overflow-hidden"
              >
                <div className="absolute -top-6 -right-4 text-7xl font-black text-primary/5 font-display">
                  {s.n}
                </div>
                <s.icon className="h-7 w-7 text-primary" />
                <h3 className="mt-4 font-semibold text-xl">{s.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="py-20">
          <div
            className="relative overflow-hidden rounded-[2.5rem] p-10 sm:p-16 text-center"
            style={{ background: "var(--gradient-primary)" }}
          >
            <div
              className="absolute inset-0 opacity-20"
              style={{ background: "var(--gradient-mesh)" }}
            />
            <div className="relative">
              <h2 className="text-4xl sm:text-5xl font-bold text-white tracking-tight">
                Ready to play in the air?
              </h2>
              <p className="mt-4 text-white/80 max-w-xl mx-auto">
                Open your camera, frame a scene with your hands, and let AI do the rest.
              </p>
              <Link
                to="/camera"
                className="mt-8 inline-flex items-center gap-2 bg-white text-primary px-6 py-3.5 rounded-2xl font-semibold hover:scale-[1.02] transition"
              >
                Launch HK AirGrid <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        <footer className="py-10 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} HK AirGrid · Built with Computer Vision
        </footer>
      </main>
    </>
  );
}
