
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
  Settings2,
  Sparkles,
  Monitor,
  Smartphone,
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

    return accents.some((item) => item.name === value)
      ? value
      : "blue";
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
    ? "border-slate-800 bg-[#111827]"
    : "border-gray-200 bg-white";

  const muted = isDark ? "text-slate-400" : "text-gray-500";

  const heading = isDark ? "text-white" : "text-gray-900";

  const optionBase = isDark
    ? "border-slate-700 bg-[#0b1220] hover:border-slate-500"
    : "border-gray-200 bg-gray-50 hover:border-gray-300";

  return (
    <main
      className={`min-h-screen w-full overflow-x-hidden transition-colors duration-300 ${
        isDark
          ? "bg-[#080e19] text-white"
          : "bg-[#f4f6fb] text-gray-900"
      }`}
    >
      {/* Header */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-xl ${
          isDark
            ? "border-slate-800 bg-[#080e19]/90"
            : "border-gray-200 bg-white/90"
        }`}
      >
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-4 sm:px-7">

          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <Link
              href="/chat"
              aria-label="Back to chat"
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
                isDark
                  ? "bg-slate-800 text-white hover:bg-slate-700"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              <ArrowLeft size={19} />
            </Link>

            <div className="min-w-0">
              <h1 className="text-base font-bold sm:text-lg">
                Settings
              </h1>
              <p className={`hidden text-xs sm:block ${muted}`}>
                Personalize your ChatSphere
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-2">
            <Sparkles size={15} className="text-blue-400" />
            <span className="text-xs font-semibold text-blue-400">
              Customize
            </span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="mx-auto w-full max-w-6xl px-4 pb-8 pt-7 sm:px-7 sm:pb-12 sm:pt-10">

        {/* Page introduction */}
        <div className="mb-8 sm:mb-10">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-blue-500">
            <Settings2 size={15} />
            Personalization
          </div>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className={`text-3xl font-extrabold tracking-tight sm:text-4xl ${heading}`}>
                Make it yours.
              </h2>

              <p className={`mt-2 max-w-lg text-sm leading-6 sm:text-base ${muted}`}>
                Customize your ChatSphere experience with your favorite
                theme, chat background and accent colors.
              </p>
            </div>

            <div className={`hidden items-center gap-3 rounded-2xl border px-4 py-3 lg:flex ${panel}`}>
              <Monitor size={18} className="text-blue-400" />
              <Smartphone size={18} className="text-violet-400" />
              <span className={`text-xs font-medium ${muted}`}>
                Works on every device
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">

          {/* Theme */}
          <section className={`min-w-0 rounded-2xl border p-5 shadow-sm sm:p-7 ${panel}`}>
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
                <Sun size={21} />
              </div>

              <div>
                <h3 className="font-bold">Display Theme</h3>
                <p className={`mt-1 text-xs ${muted}`}>
                  Choose your preferred appearance
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {(["dark", "light"] as Theme[]).map((item) => {
                const selected = theme === item;

                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setSetting("chatsphere-theme", item)}
                    aria-pressed={selected}
                    className={`min-w-0 rounded-xl border-2 p-2.5 text-left transition duration-200 hover:-translate-y-1 sm:p-3 ${
                      selected
                        ? "border-blue-500 bg-blue-500/5"
                        : optionBase
                    }`}
                  >
                    <div
                      className={`relative mb-3 flex h-24 items-center justify-center overflow-hidden rounded-lg sm:h-28 ${
                        item === "dark"
                          ? "bg-[#080e19]"
                          : "bg-gray-100"
                      }`}
                    >
                      <div className="absolute left-3 top-3 flex gap-1">
                        <span className="h-2 w-2 rounded-full bg-red-400" />
                        <span className="h-2 w-2 rounded-full bg-yellow-400" />
                        <span className="h-2 w-2 rounded-full bg-green-400" />
                      </div>

                      {item === "dark" ? (
                        <Moon size={31} className="text-blue-400" />
                      ) : (
                        <Sun size={31} className="text-orange-500" />
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold sm:text-sm">
                        {item === "dark" ? "Dark Mode" : "Light Mode"}
                      </span>

                      {selected && (
                        <Check size={17} className="shrink-0 text-blue-500" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Wallpaper */}
          <section className={`min-w-0 rounded-2xl border p-5 shadow-sm sm:p-7 ${panel}`}>
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500">
                <ImageIcon size={21} />
              </div>

              <div>
                <h3 className="font-bold">Chat Wallpaper</h3>
                <p className={`mt-1 text-xs ${muted}`}>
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
                    className={`min-w-0 overflow-hidden rounded-xl border-2 text-left transition duration-200 hover:-translate-y-1 ${
                      selected
                        ? "border-blue-500"
                        : optionBase
                    }`}
                  >
                    <div
                      className="relative h-20 sm:h-24"
                      style={{ background: item.background }}
                    >
                      {selected && (
                        <div className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg">
                          <Check size={14} />
                        </div>
                      )}

                      <div className="absolute bottom-2 left-2 right-2 space-y-1.5">
                        <div className="h-2 w-1/2 rounded-full bg-white/25" />
                        <div className="ml-auto h-2 w-2/3 rounded-full bg-blue-400/50" />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-1 p-2.5 sm:p-3">
                      <span className="truncate text-xs font-semibold">
                        {item.name}
                      </span>

                      {selected && (
                        <Check size={15} className="shrink-0 text-blue-500" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Accent color */}
          <section className={`min-w-0 rounded-2xl border p-5 shadow-sm sm:p-7 lg:col-span-2 ${panel}`}>
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-pink-500/10 text-pink-500">
                <Palette size={21} />
              </div>

              <div>
                <h3 className="font-bold">Accent Color</h3>
                <p className={`mt-1 text-xs ${muted}`}>
                  Choose your favorite interface color
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 sm:gap-6">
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
                    className={`flex h-12 w-12 items-center justify-center rounded-full transition duration-200 hover:scale-110 sm:h-14 sm:w-14 ${
                      selected
                        ? "ring-2 ring-offset-4"
                        : ""
                    }`}
                    style={{
                      backgroundColor: item.color,
                      "--tw-ring-color": item.color,
                      "--tw-ring-offset-color": isDark ? "#111827" : "#ffffff",
                    } as React.CSSProperties}
                  >
                    {selected && (
                      <Check size={21} className="text-white" />
                    )}
                  </button>
                );
              })}
            </div>

            <p className={`mt-5 text-xs capitalize ${muted}`}>
              Selected color: <span className="font-semibold">{accent}</span>
            </p>
          </section>
        </div>

        {/* Footer */}
        <div className={`mt-8 flex flex-col items-center justify-between gap-3 border-t pt-6 text-center sm:flex-row sm:text-left ${
          isDark ? "border-slate-800" : "border-gray-200"
        }`}>
          <p className={`text-xs ${muted}`}>
            ChatSphere · Your space, your style.
          </p>

          <p className={`text-xs ${muted}`}>
            Settings are saved automatically on this device.
          </p>
        </div>
      </div>
    </main>
  );
}
