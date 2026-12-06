
import Link from "next/link";

export default function CTA() {
  return (
    <section
      id="contact"
      className="relative overflow-hidden bg-slate-950 px-6 py-24 text-white"
    >
      {/* Background Effects */}
      <div className="pointer-events-none absolute left-1/2 top-0 h-80 w-80 -translate-x-1/2 rounded-full bg-blue-600/15 blur-[100px]" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-purple-600/10 blur-[100px]" />

      <div className="relative mx-auto max-w-5xl">
        <div className="relative overflow-hidden rounded-3xl border border-blue-500/20 bg-gradient-to-br from-blue-950 via-slate-900 to-purple-950 px-6 py-16 text-center shadow-2xl shadow-blue-950/30 sm:px-12 sm:py-20">

          {/* Decorative Circles */}
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full border border-blue-400/10" />
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full border border-blue-400/10" />
          <div className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full border border-purple-400/10" />

          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-4 py-2 text-xs font-semibold tracking-widest text-blue-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" />
              YOUR NEXT CONVERSATION STARTS HERE
            </span>

            <h2 className="mx-auto mt-7 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
              Great conversations
              <br />
              start with
              <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                {" "}a connection.
              </span>
            </h2>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-slate-400 sm:text-lg">
              Connect with friends, bring your teams together, and
              experience seamless real-time communication with ChatSphere.
            </p>

            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                href="/signup"
                className="group inline-flex w-full items-center justify-center gap-3 rounded-xl bg-blue-600 px-8 py-4 font-semibold text-white shadow-lg shadow-blue-600/25 transition duration-300 hover:-translate-y-1 hover:bg-blue-500 hover:shadow-blue-500/40 sm:w-auto"
              >
                Create Your Free Account
                <span className="transition-transform duration-300 group-hover:translate-x-1">
                  →
                </span>
              </Link>

              <Link
                href="/login"
                className="inline-flex w-full items-center justify-center rounded-xl border border-slate-600 bg-slate-900/50 px-8 py-4 font-semibold text-slate-300 transition hover:border-blue-400/50 hover:bg-slate-800 hover:text-white sm:w-auto"
              >
                Already a member? Login
              </Link>
            </div>

            <p className="mt-7 text-xs text-slate-500">
              Simple conversations. Meaningful connections. One platform.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
