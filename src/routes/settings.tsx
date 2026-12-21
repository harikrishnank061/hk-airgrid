import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Navbar } from "@/components/Navbar";
import { useGameStore } from "@/lib/store";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings — HK AirGrid" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { settings, setSettings, username, setUsername } = useGameStore();
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);

  useEffect(() => {
    navigator.mediaDevices
      ?.enumerateDevices?.()
      .then((list) => {
        setCameras(list.filter((d) => d.kind === "videoinput"));
      })
      .catch(() => {});
  }, []);

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 sm:px-6 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 mb-6"
        >
          <h1 className="text-4xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground mt-1">Choose your camera and tune hand tracking.</p>
        </motion.div>

        <div className="glass-strong rounded-3xl p-6 sm:p-8 space-y-6">
          <Field label="Username" htmlFor="player-name">
            <input
              id="player-name"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-2xl border border-border bg-surface px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </Field>

          <Field label="Camera" htmlFor="camera-choice">
            <select
              id="camera-choice"
              value={settings.cameraId || ""}
              onChange={(e) => setSettings({ cameraId: e.target.value })}
              className="w-full rounded-2xl border border-border bg-surface px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              <option value="">Default</option>
              {cameras.map((c) => (
                <option key={c.deviceId} value={c.deviceId}>
                  {c.label || "Camera"}
                </option>
              ))}
            </select>
          </Field>

          <Slider
            id="tracking-sensitivity"
            label="Tracking sensitivity"
            value={settings.trackingSensitivity}
            onChange={(v) => setSettings({ trackingSensitivity: v })}
          />
          <Slider
            id="gesture-sensitivity"
            label="Gesture sensitivity"
            value={settings.gestureSensitivity}
            onChange={(v) => setSettings({ gestureSensitivity: v })}
          />

          <Field label="Sound effects">
            <Toggle
              value={settings.soundEffects}
              onChange={(v) => setSettings({ soundEffects: v })}
            />
          </Field>
        </div>
      </main>
    </>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="text-sm font-medium block mb-2">
        {label}
      </label>
      {children}
    </div>
  );
}

function Slider({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <Field label={`${label} — ${Math.round(value * 100)}%`} htmlFor={id}>
      <input
        id={id}
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-primary"
      />
    </Field>
  );
}

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-label="Sound effects"
      aria-checked={value}
      onClick={() => onChange(!value)}
      className={`relative h-7 w-12 rounded-full transition ${value ? "bg-primary" : "bg-muted"}`}
    >
      <span
        className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${value ? "translate-x-5" : "translate-x-0.5"}`}
      />
    </button>
  );
}
