
"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Moon,
  Sun,
  Check,
  Palette,
  Image as ImageIcon,
} from "lucide-react";

type Theme = "dark" | "light";
type Accent = "blue" | "violet" | "green" | "pink" | "orange";
type Wallpaper = "default" | "midnight" | "blue" | "purple" | "light";

const accents: { name: Accent; color: string }[] = [
  { name: "blue", color: "#3b82f6" },
  { name: "violet", color: "#8b5cf6" },
  { name: "green", color: "#10b981" },
  { name: "pink", color: "#ec4899" },
  { name: "orange", color: "#f97316" },
];

const wallpapers: {
  name: string;
  value: Wallpaper;
  background: string;
}[] = [
  {
    name: "Default",
    value: "default",
    background: "linear-gradient(135deg, #0f172a, #1e293b)",
  },
  {
    name: "Midnight",
    value: "midnight",
    background: "#080e19",
  },
  {
    name: "Ocean",
    value: "blue",
    background: "linear-gradient(135deg, #0f172a, #172554)",
  },
  {
    name: "Purple",
    value: "purple",
    background: "linear-gradient(135deg, #1e1b4b, #312e81)",
  },
  {
    name: "Light",
    value: "light",
    background: "#e8edf5",
  },
];

const subscribe = (callback: () => void) => {
  window.addEventListener("storage", callback);
  window.addEventListener("chatsphere:settings-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("chatsphere:settings-change", callback);
  };
};

const getTheme = (): Theme =>
  localStorage.getItem("chatsphere-theme") === "light"
    ? "light"
    : "dark";

const getAccent = (): Accent => {
  try {
    const value = JSON.parse(
      localStorage.getItem("chatsphere-accent") || '"blue"'
    );
    return accents.some((item) => item.name === value) ? value : "blue";
  } catch {
    return "blue";
  }
};

const getWallpaper = (): Wallpaper => {
  const value = localStorage.getItem("chatsphere-wallpaper");
  return wallpapers.some((item) => item.value === value)
    ? (value as Wallpaper)
    : "default";
};

const setSetting = (key: string, value: string) => {
  localStorage.setItem(key, value);
  window.dispatchEvent(new Event("chatsphere:settings-change"));
};

export default function SettingsPage() {
  const theme = useSyncExternalStore(subscribe, getTheme, () => "dark");
  const accent = useSyncExternalStore(subscribe, getAccent, () => "blue");
  const wallpaper = useSyncExternalStore(
    subscribe,
    getWallpaper,
    () => "default"
  );

  const isDark = theme === "dark";

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);

    const selected = accents.find((item) => item.name === accent);

    document.documentElement.style.setProperty(
      "--chatsphere-accent",
      selected?.color || "#3b82f6"
    );
  }, [theme, accent]);

  const panel = isDark
    ? "border-slate-800 bg-slate-900"
    : "border-gray-200 bg-white";

  const muted = isDark ? "text-slate-400" : "text-gray-500";

  return (
    <main
      className={`min-h-screen transition-colors duration-300 ${
        isDark
          ? "bg-[#080e19] text-white"
          : "bg-[#f4f6fb] text-gray-900"
      }`}
    >
      <header
        className={`sticky top-0 z-20 border-b backdrop-blur-xl ${
          isDark
            ? "border-slate-800 bg-[#080e19]/90"
            : "border-gray-200 bg-white/90"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-7">
          <Link
            href="/chat"
            className={`flex h-10 w-10 items-center justify-center rounded-xl ${
              isDark
                ? "bg-slate-800 text-white hover:bg-slate-700"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            <ArrowLeft size={19} />
          </Link>

          <div>
            <h1 className="text-lg font-bold">Settings</h1>
            <p className={`text-xs ${muted}`}>
              Personalize your ChatSphere
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-7 px-4 py-8 sm:px-7 sm:py-10">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-500">
            Personalization
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight">
            Make it yours.
          </h2>
          <p className={`mt-2 text-sm ${muted}`}>
            Customize your ChatSphere appearance.
          </p>
        </div>

        {/* Theme */}
        <section className={`rounded-2xl border p-5 sm:p-7 ${panel}`}>
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
              <Sun size={21} />
            </div>
            <div>
              <h3 className="font-bold">Display Theme</h3>
              <p className={`text-xs ${muted}`}>
                Choose your preferred appearance
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {(["dark", "light"] as Theme[]).map((item) => {
              const selected = theme === item;

              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setSetting("chatsphere-theme", item)}
                  aria-pressed={selected}
                  className={`rounded-xl border-2 p-4 text-left transition hover:-translate-y-1 ${
                    selected
                      ? "border-blue-500"
                      : isDark
                        ? "border-slate-700"
                        : "border-gray-200"
                  }`}
                >
                  <div
                    className={`mb-4 flex h-24 items-center justify-center rounded-lg ${
                      item === "dark" ? "bg-[#080e19]" : "bg-gray-100"
                    }`}
                  >
                    {item === "dark" ? (
                      <Moon size={32} className="text-blue-400" />
                    ) : (
                      <Sun size={32} className="text-orange-500" />
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">
                      {item === "dark" ? "Dark Mode" : "Light Mode"}
                    </span>
                    {selected && (
                      <Check size={18} className="text-blue-500" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Wallpaper */}
        <section className={`rounded-2xl border p-5 sm:p-7 ${panel}`}>
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500">
              <ImageIcon size={21} />
            </div>
            <div>
              <h3 className="font-bold">Chat Wallpaper</h3>
              <p className={`text-xs ${muted}`}>
                Select a background for your chats
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {wallpapers.map((item) => {
              const selected = wallpaper === item.value;

              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() =>
                    setSetting("chatsphere-wallpaper", item.value)
                  }
                  aria-pressed={selected}
                  className={`overflow-hidden rounded-xl border-2 text-left transition hover:scale-[1.02] ${
                    selected
                      ? "border-blue-500"
                      : isDark
                        ? "border-slate-700"
                        : "border-gray-200"
                  }`}
                >
                  <div
                    className="h-24"
                    style={{ background: item.background }}
                  />
                  <div className="flex items-center justify-between p-3">
                    <span className="text-xs font-semibold">
                      {item.name}
                    </span>
                    {selected && (
                      <Check size={16} className="text-blue-500" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Accent Color */}
        <section className={`rounded-2xl border p-5 sm:p-7 ${panel}`}>
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-pink-500/10 text-pink-500">
              <Palette size={21} />
            </div>
            <div>
              <h3 className="font-bold">Accent Color</h3>
              <p className={`text-xs ${muted}`}>
                Choose your favorite interface color
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-5">
            {accents.map((item) => {
              const selected = accent === item.name;

              return (
                <button
                  key={item.name}
                  type="button"
                  aria-label={`Choose ${item.name}`}
                  aria-pressed={selected}
                  onClick={() =>
                    setSetting(
                      "chatsphere-accent",
                      JSON.stringify(item.name)
                    )
                  }
                  className={`flex h-12 w-12 items-center justify-center rounded-full transition hover:scale-110 ${
                    selected ? "ring-2 ring-offset-4" : ""
                  }`}
                  style={{
                    backgroundColor: item.color,
                    outlineColor: item.color,
                    "--tw-ring-color": item.color,
                    "--tw-ring-offset-color": isDark ? "#0f172a" : "#ffffff",
                  } as React.CSSProperties}
                >
                  {selected && <Check size={20} className="text-white" />}
                </button>
              );
            })}
          </div>
        </section>

        <p className={`pb-5 text-center text-xs ${muted}`}>
          ChatSphere · Your space, your style.
        </p>
      </div>
    </main>
  );
}
