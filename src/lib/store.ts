import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Difficulty = "easy" | "medium" | "hard" | "expert";
export const DIFFICULTY_GRID: Record<Difficulty, number> = {
  easy: 3,
  medium: 4,
  hard: 5,
  expert: 6,
};
export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
  expert: "Expert",
};

export type GameRecord = {
  id: string;
  username: string;
  difficulty: Difficulty;
  timeSec: number;
  moves: number;
  gestureMoves: number;
  efficiency: number | null;
  date: number;
};

export type Achievement = {
  id: string;
  name: string;
  description: string;
  unlockedAt?: number;
};

const DEFAULT_ACHIEVEMENTS: Achievement[] = [
  { id: "first_puzzle", name: "First Puzzle", description: "Complete your first puzzle" },
  { id: "fast_solver", name: "Fast Solver", description: "Solve a puzzle in under 60s" },
  { id: "ai_master", name: "Expert Solver", description: "Complete an Expert (6×6) puzzle" },
  {
    id: "perfect_accuracy",
    name: "Perfect Efficiency",
    description: "Solve with the minimum number of swaps",
  },
  { id: "gesture_pro", name: "Gesture Pro", description: "Use gestures to solve a puzzle" },
  { id: "puzzle_champion", name: "Puzzle Champion", description: "Solve 10 puzzles" },
];

type Settings = {
  trackingSensitivity: number;
  gestureSensitivity: number;
  soundEffects: boolean;
  cameraId?: string;
};

const DEFAULT_SETTINGS: Settings = {
  trackingSensitivity: 0.7,
  gestureSensitivity: 0.6,
  soundEffects: true,
};

type State = {
  difficulty: Difficulty;
  image: string | null;
  username: string;
  records: GameRecord[];
  achievements: Achievement[];
  settings: Settings;
  setDifficulty: (d: Difficulty) => void;
  setImage: (img: string | null) => void;
  setUsername: (u: string) => void;
  addRecord: (r: Omit<GameRecord, "id" | "date" | "username">) => GameRecord;
  unlock: (id: string) => void;
  setSettings: (s: Partial<Settings>) => void;
};

export const useGameStore = create<State>()(
  persist(
    (set, get) => ({
      difficulty: "medium",
      image: null,
      username: "Player",
      records: [],
      achievements: DEFAULT_ACHIEVEMENTS,
      settings: DEFAULT_SETTINGS,
      setDifficulty: (difficulty) => set({ difficulty }),
      setImage: (image) => set({ image }),
      setUsername: (username) => set({ username }),
      addRecord: (r) => {
        const rec: GameRecord = {
          ...r,
          username: get().username.trim() || "Player",
          id: crypto.randomUUID(),
          date: Date.now(),
        };
        set({ records: [rec, ...get().records].slice(0, 100) });
        return rec;
      },
      unlock: (id) =>
        set({
          achievements: get().achievements.map((a) =>
            a.id === id && !a.unlockedAt ? { ...a, unlockedAt: Date.now() } : a,
          ),
        }),
      setSettings: (s) => set({ settings: { ...get().settings, ...s } }),
    }),
    {
      name: "aeropuzzle-store",
      version: 2,
      migrate: (persisted) => {
        const old = (persisted ?? {}) as Partial<State>;
        const oldRecords = Array.isArray(old.records) ? old.records : [];
        const oldAchievements = Array.isArray(old.achievements) ? old.achievements : [];
        return {
          username: old.username || "Player",
          difficulty: old.difficulty || "medium",
          settings: { ...DEFAULT_SETTINGS, ...old.settings },
          records: oldRecords.map((record) => ({
            ...record,
            username:
              typeof record.username === "string" ? record.username : old.username || "Player",
            gestureMoves: typeof record.gestureMoves === "number" ? record.gestureMoves : 0,
            // Old 100% "accuracy" was just the solved board state, not move efficiency.
            efficiency: typeof record.efficiency === "number" ? record.efficiency : null,
          })),
          achievements: DEFAULT_ACHIEVEMENTS.map((achievement) => ({
            ...achievement,
            unlockedAt:
              achievement.id === "perfect_accuracy"
                ? undefined
                : oldAchievements.find((oldAchievement) => oldAchievement.id === achievement.id)
                    ?.unlockedAt,
          })),
        };
      },
      partialize: (s) => ({
        username: s.username,
        records: s.records,
        achievements: s.achievements,
        settings: s.settings,
        difficulty: s.difficulty,
      }),
    },
  ),
);
