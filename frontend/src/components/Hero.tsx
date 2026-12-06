import Link from "next/link";

export default function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-slate-950 px-4 pb-16 pt-28 text-white sm:px-6 sm:pb-20 sm:pt-32 lg:pb-28 lg:pt-36">
      {/* Background effects */}
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-blue-600/20 blur-[100px] sm:h-[500px] sm:w-[500px] sm:blur-[130px]" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 -z-10 h-72 w-72 rounded-full bg-purple-600/10 blur-[100px] sm:-right-40 sm:bottom-0 sm:h-96 sm:w-96 sm:blur-[120px]" />

      <div className="mx-auto grid w-full max-w-7xl items-center gap-12 lg:grid-cols-2 lg:gap-14 xl:gap-20">
        {/* Left content */}
        <div className="min-w-0">
          <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs font-medium text-blue-300 sm:px-4 sm:text-sm">
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-blue-400" />
            <span>✨ A better way to stay connected</span>
          </span>

          <h1 className="mt-6 text-4xl font-extrabold leading-[1.12] tracking-tight sm:mt-8 sm:text-5xl md:text-6xl lg:text-5xl xl:text-7xl">
            Connect.
            <span className="block bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              Communicate.
            </span>
            Collaborate.
          </h1>

          <p className="mt-5 max-w-xl text-sm leading-7 text-slate-400 sm:mt-7 sm:text-base sm:leading-8 lg:text-lg">
            Experience seamless messaging with ChatSphere. Connect with
            friends, collaborate with teams, share moments, and make every
            conversation meaningful.
          </p>

          {/* Action buttons */}
          <div className="mt-7 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:gap-4">
            <Link
              href="/signup"
              className="group inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition duration-300 hover:-translate-y-1 hover:bg-blue-500 hover:shadow-blue-500/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:w-auto sm:px-8 sm:py-4 sm:text-base"
            >
              Get Started Free
              <span className="transition-transform duration-300 group-hover:translate-x-1">
                →
              </span>
            </Link>

            <a
              href="#features"
              className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-slate-700 bg-slate-900/50 px-6 py-3 text-sm font-semibold text-slate-300 transition duration-300 hover:-translate-y-1 hover:border-blue-500/40 hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:w-auto sm:px-8 sm:py-4 sm:text-base"
            >
              Explore Features
            </a>
          </div>

          {/* Feature list */}
          <div className="mt-7 flex flex-wrap gap-x-5 gap-y-3 text-xs text-slate-400 sm:mt-9 sm:gap-x-6 sm:text-sm">
            <span className="inline-flex items-center gap-2">
              <span className="text-green-400">✓</span>
              Real-Time Messaging
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="text-green-400">✓</span>
              Group Conversations
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="text-green-400">✓</span>
              Audio &amp; Video Calls
            </span>
          </div>
        </div>

        {/* Right chat preview */}
        <div className="relative mx-auto w-full min-w-0 max-w-xl lg:mt-4">
          {/* Floating online card: tablet and desktop */}
          <div className="absolute -right-2 -top-5 z-20 hidden animate-bounce rounded-xl border border-green-500/20 bg-slate-900 px-4 py-3 shadow-xl sm:block lg:-right-4 lg:-top-7 [animation-duration:3s]">
            <div className="flex items-center gap-3">
              <span className="h-2.5 w-2.5 rounded-full bg-green-400" />
              <div>
                <p className="text-xs font-semibold text-white">Active Now</p>
                <p className="text-[10px] text-slate-500">
                  Connected to ChatSphere
                </p>
              </div>
            </div>
          </div>

          {/* Chat window */}
          <div className="overflow-hidden rounded-2xl border border-slate-700/70 bg-slate-900/95 shadow-2xl shadow-blue-950/40 sm:rounded-3xl">
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-4 sm:px-6 sm:py-5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 text-xl sm:h-11 sm:w-11">
                  💬
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold sm:text-base">
                    Team Chat
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    3 members online
                  </p>
                </div>
              </div>

              <span className="shrink-0 rounded-full border border-green-500/20 bg-green-500/10 px-2.5 py-1.5 text-[10px] font-medium text-green-400 sm:px-3 sm:text-xs">
                ● Online
              </span>
            </div>

            {/* Messages */}
            <div className="space-y-5 p-4 sm:space-y-6 sm:p-6">
              {/* Alex */}
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple-600 text-sm font-bold sm:h-10 sm:w-10">
                  A
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-300">Alex</p>
                  <div className="mt-2 break-words rounded-2xl rounded-tl-sm border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm leading-6 text-slate-300 sm:px-4 sm:py-3">
                    Hey team! How is the project going?
                  </div>
                  <p className="mt-1 text-[10px] text-slate-600">10:30 AM</p>
                </div>
              </div>

              {/* You */}
              <div className="flex justify-end">
                <div className="max-w-[88%] min-w-0 sm:max-w-[85%]">
                  <p className="mb-2 text-right text-xs font-semibold text-slate-300">
                    You
                  </p>
                  <div className="break-words rounded-2xl rounded-tr-sm bg-gradient-to-br from-blue-600 to-blue-700 px-3 py-2.5 text-sm leading-6 text-white shadow-lg shadow-blue-950/30 sm:px-4 sm:py-3">
                    Everything is going great! 🚀
                  </div>
                  <p className="mt-1 text-right text-[10px] text-blue-400">
                    10:31 AM · ✓✓
                  </p>
                </div>
              </div>

              {/* Sarah */}
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-pink-600 text-sm font-bold sm:h-10 sm:w-10">
                  S
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-300">Sarah</p>
                  <div className="mt-2 break-words rounded-2xl rounded-tl-sm border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm leading-6 text-slate-300 sm:px-4 sm:py-3">
                    Awesome! Keep it up 👍
                  </div>
                  <p className="mt-1 text-[10px] text-slate-600">10:32 AM</p>
                </div>
              </div>
            </div>

            {/* Message input preview */}
            <div className="border-t border-slate-800 p-4 sm:px-6 sm:py-5">
              <div className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
                <span className="shrink-0 text-lg text-slate-500">＋</span>
                <p className="min-w-0 flex-1 truncate text-xs text-slate-500 sm:text-sm">
                  Type your message...
                </p>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-sm text-white sm:h-9 sm:w-9">
                  ➤
                </span>
              </div>
            </div>
          </div>

          {/* Floating message status: tablet and desktop */}
          <div className="absolute -bottom-5 -left-2 z-20 hidden rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 shadow-xl sm:block lg:-left-4 lg:-bottom-6">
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