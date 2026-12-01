
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  MessageCircle,
  ArrowRight,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { apiRequest } from "@/lib/api";

export default function SignupPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setMessage("");

    try {
      await apiRequest("/auth/signup", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
        }),
      });

      router.replace("/login");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to create account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "h-13 w-full rounded-xl border border-slate-600 bg-[#080d18] pl-12 pr-4 text-sm font-medium text-white outline-none transition placeholder:font-normal placeholder:text-slate-400 hover:border-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 disabled:opacity-60";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080d18] px-4 py-10 text-white selection:bg-blue-500/30">

      {/* Background effects */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-blue-600/20 blur-[130px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-32 h-[450px] w-[450px] rounded-full bg-indigo-600/15 blur-[140px]" />

      <div className="relative z-10 w-full max-w-md">

        {/* Logo */}
        <Link
          href="/"
          className="mb-8 flex items-center justify-center gap-3"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 shadow-lg shadow-blue-600/30">
            <MessageCircle size={25} strokeWidth={2.3} />
          </div>

          <span className="text-3xl font-bold tracking-tight">
            ChatSphere<span className="text-blue-500">.</span>
          </span>
        </Link>

        {/* Signup card */}
        <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#111827]/95 shadow-2xl shadow-black/40 backdrop-blur-xl">

          <div className="p-7 sm:p-9">

            {/* Heading */}
            <div className="mb-8 text-center">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-500/20 bg-blue-500/10">
                <UserRound size={25} className="text-blue-400" />
              </div>

              <h1 className="text-3xl font-bold tracking-tight">
                Create your account
              </h1>

              <p className="mt-3 text-sm leading-6 text-slate-300">
                Join ChatSphere and start connecting with people.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSignup} className="space-y-5">

              {/* Full name */}
              <div>
                <label
                  htmlFor="name"
                  className="mb-2 block text-sm font-semibold text-slate-200"
                >
                  Full name
                </label>

                <div className="relative">
                  <UserRound
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="name"
                    type="text"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    required
                    disabled={loading}
                    className={inputClass}
                    style={{
                      color: "#ffffff",
                      WebkitTextFillColor: "#ffffff",
                      caretColor: "#60a5fa",
                      colorScheme: "dark",
                    }}
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-slate-200"
                >
                  Email address
                </label>

                <div className="relative">
                  <Mail
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                    disabled={loading}
                    className={inputClass}
                    style={{
                      color: "#ffffff",
                      WebkitTextFillColor: "#ffffff",
                      caretColor: "#60a5fa",
                      colorScheme: "dark",
                    }}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-semibold text-slate-200"
                >
                  Password
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    minLength={6}
                    required
                    disabled={loading}
                    className="h-13 w-full rounded-xl border border-slate-600 bg-[#080d18] pl-12 pr-12 text-base font-semibold tracking-wider text-white outline-none transition placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 hover:border-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 disabled:opacity-60"
                    style={{
                      color: "#ffffff",
                      WebkitTextFillColor: "#ffffff",
                      caretColor: "#60a5fa",
                      colorScheme: "dark",
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    disabled={loading}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="absolute right-4 top-1/2 -translate-y-1/2 rounded-md text-slate-400 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50"
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>

                <p className="mt-2 text-xs text-slate-400">
                  Password must contain at least 6 characters.
                </p>
              </div>

              {/* Error message */}
              {message && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
                >
                  {message}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="group flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500 hover:shadow-blue-500/30 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 size={19} className="animate-spin" />
                    Creating account...
                  </>
                ) : (
                  <>
                    Create your account
                    <ArrowRight
                      size={19}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </>
                )}
              </button>
            </form>

            {/* Login link */}
            <div className="mt-7 text-center">
              <p className="text-sm text-slate-300">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-blue-400 transition hover:text-blue-300"
                >
                  Sign in
                </Link>
              </p>
            </div>
          </div>

          {/* Security footer */}
          <div className="flex items-center justify-center gap-2 border-t border-white/10 bg-white/[0.03] px-5 py-4">
            <ShieldCheck size={16} className="text-emerald-400" />
            <span className="text-xs text-slate-400">
              Secure authentication · Welcome to ChatSphere
            </span>
          </div>
        </div>

        {/* Footer */}
        <p className="mt-7 text-center text-xs text-slate-500">
          © 2026 ChatSphere. All rights reserved.
        </p>

      </div>
    </main>
  );
}
