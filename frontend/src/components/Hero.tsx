
import Link from "next/link";

export default function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-slate-950 px-6 pb-28 pt-36 text-white">
      {/* Background Effects */}
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[500px] w-[500px] -translate-x-1/2 rounded-full bg-blue-600/15 blur-[130px]" />
      <div className="pointer-events-none absolute -right-40 bottom-0 -z-10 h-96 w-96 rounded-full bg-purple-600/10 blur-[120px]" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-16 lg:grid-cols-2">
        {/* Left Content */}
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-2 text-sm font-medium text-blue-400">
            <span className="h-2 w-2 animate-pulse rounded-full bg-blue-400" />
            ✨ A better way to stay connected
          </span>

          <h1 className="mt-8 text-5xl font-extrabold leading-[1.12] tracking-tight sm:text-6xl lg:text-7xl">
            Connect.
            <span className="block bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              Communicate.
            </span>
            Collaborate.
          </h1>

          <p className="mt-7 max-w-xl text-base leading-8 text-slate-400 sm:text-lg">
            Experience seamless messaging with ChatSphere.
            Connect with friends, collaborate with teams, share
            moments, and make every conversation meaningful.
          </p>

          <div className="mt-10 flex flex-col gap-4 sm:flex-row">
            <Link
              href="/signup"
              className="group inline-flex items-center justify-center gap-3 rounded-xl bg-blue-600 px-8 py-4 font-semibold text-white shadow-lg shadow-blue-600/25 transition duration-300 hover:-translate-y-1 hover:bg-blue-500 hover:shadow-blue-500/40"
            >
              Get Started Free
              <span className="transition-transform duration-300 group-hover:translate-x-1">
                →
              </span>
            </Link>

            <a
              href="#features"
              className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900/50 px-8 py-4 font-semibold text-slate-300 transition duration-300 hover:-translate-y-1 hover:border-blue-500/40 hover:bg-slate-800 hover:text-white"
            >
              Explore Features
            </a>
          </div>

          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-500">
            <span className="flex items-center gap-2">
              <span className="text-green-400">✓</span>
              Real-Time Messaging
            </span>
            <span className="flex items-center gap-2">
              <span className="text-green-400">✓</span>
              Group Conversations
            </span>
            <span className="flex items-center gap-2">
              <span className="text-green-400">✓</span>
              Audio & Video Calls
            </span>
          </div>
        </div>

        {/* Right Chat Preview */}
        <div className="relative mx-auto w-full max-w-xl">
          {/* Floating Online Card */}
          <div className="absolute -right-3 -top-7 z-20 hidden animate-bounce rounded-xl border border-green-500/20 bg-slate-900 px-4 py-3 shadow-xl sm:block [animation-duration:3s]">
            <div className="flex items-center gap-3">
              <span className="h-2.5 w-2.5 rounded-full bg-green-400" />
              <div>
                <p className="text-xs font-semibold text-white">
                  Active Now
                </p>
                <p className="text-[10px] text-slate-500">
                  Connected to ChatSphere
                </p>
              </div>
            </div>
          </div>

          {/* Chat Window */}
          <div className="overflow-hidden rounded-3xl border border-slate-700/70 bg-slate-900/95 shadow-2xl shadow-blue-950/40">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-5 sm:px-7">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 text-xl">
                  💬
                </div>
                <div>
                  <h3 className="font-semibold">Team Chat</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    3 members online
                  </p>
                </div>
              </div>

              <span className="rounded-full border border-green-500/20 bg-green-500/10 px-3 py-1.5 text-xs font-medium text-green-400">
                ● Online
              </span>
            </div>

            {/* Messages */}
            <div className="space-y-6 p-5 sm:p-7">
              {/* Alex */}
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-600 font-bold">
                  A
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-300">
                    Alex
                  </p>
                  <div className="mt-2 rounded-2xl rounded-tl-sm border border-slate-700 bg-slate-800 px-4 py-3 text-sm leading-6 text-slate-300">
                    Hey team! How is the project going?
                  </div>
                  <p className="mt-1 text-[10px] text-slate-600">
                    10:30 AM
                  </p>
                </div>
              </div>

              {/* You */}
              <div className="flex justify-end">
                <div className="max-w-[85%]">
                  <p className="mb-2 text-right text-xs font-semibold text-slate-300">
                    You
                  </p>
                  <div className="rounded-2xl rounded-tr-sm bg-gradient-to-br from-blue-600 to-blue-700 px-4 py-3 text-sm leading-6 text-white shadow-lg shadow-blue-950/30">
                    Everything is going great! 🚀
                  </div>
                  <p className="mt-1 text-right text-[10px] text-blue-400">
                    10:31 AM · ✓✓
                  </p>
                </div>
              </div>

              {/* Sarah */}
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pink-600 font-bold">
                  S
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-300">
                    Sarah
                  </p>
                  <div className="mt-2 rounded-2xl rounded-tl-sm border border-slate-700 bg-slate-800 px-4 py-3 text-sm leading-6 text-slate-300">
                    Awesome! Keep it up 👍
                  </div>
                  <p className="mt-1 text-[10px] text-slate-600">
                    10:32 AM
                  </p>
                </div>
              </div>
            </div>

            {/* Message Input Preview */}
            <div className="border-t border-slate-800 p-5 sm:px-7">
              <div className="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3">
                <span className="text-lg text-slate-500">＋</span>
                <p className="flex-1 text-sm text-slate-500">
                  Type your message...
                </p>
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
                  ➤
                </span>
              </div>
            </div>
          </div>

          {/* Floating Message Status */}
          <div className="absolute -bottom-6 -left-3 z-20 hidden rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 shadow-xl sm:block">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-500/10 text-lg">
                ✓✓
              </span>
              <div>
                <p className="text-xs font-semibold text-white">
                  Message Delivered
                </p>
                <p className="text-[10px] text-slate-500">
                  Stay in sync, always.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
