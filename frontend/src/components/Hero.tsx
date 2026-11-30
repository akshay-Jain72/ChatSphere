import Link from "next/link";

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-slate-950 px-6 pb-24 pt-36 text-white">
      {/* Background effects */}
      <div className="absolute left-1/2 top-20 -z-0 h-72 w-72 -translate-x-1/2 rounded-full bg-blue-600/20 blur-[120px]" />

      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-16 md:grid-cols-2">

        {/* Left content */}
        <div>
          <span className="mb-6 inline-block rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-2 text-sm text-blue-400">
            ✨ A better way to stay connected
          </span>

          <h1 className="text-5xl font-bold leading-tight tracking-tight md:text-6xl">
            Connect.
            <span className="block text-blue-500">Communicate.</span>
            Collaborate.
          </h1>

          <p className="mt-6 max-w-lg text-lg leading-8 text-slate-400">
            Experience seamless messaging with ChatSphere.
            Connect with friends, collaborate with teams, and
            make every conversation meaningful.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <Link
              href="/signup"
              className="rounded-xl bg-blue-600 px-7 py-3.5 font-semibold text-white transition hover:bg-blue-700"
            >
              Get Started Free →
            </Link>

            <a
              href="#features"
              className="rounded-xl border border-white/20 px-7 py-3.5 font-semibold text-white transition hover:bg-white/10"
            >
              Explore Features
            </a>
          </div>

          <p className="mt-6 text-sm text-slate-500">
            Simple. Secure. Built for everyone.
          </p>
        </div>

        {/* Right chat preview */}
        <div className="rounded-2xl border border-white/10 bg-slate-900 p-5 shadow-2xl shadow-blue-950/30">

          <div className="mb-6 flex items-center justify-between border-b border-white/10 pb-4">
            <div>
              <h3 className="font-semibold">Team Chat</h3>
              <p className="text-xs text-slate-500">3 members online</p>
            </div>

            <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs text-green-400">
              ● Online
            </span>
          </div>

          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-600 font-bold">
                A
              </div>

              <div>
                <p className="text-sm font-semibold">Alex</p>
                <div className="mt-1 rounded-xl rounded-tl-none bg-slate-800 px-4 py-3 text-sm text-slate-300">
                  Hey team! How is the project going?
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <div>
                <p className="mb-1 text-right text-sm font-semibold">You</p>
                <div className="rounded-xl rounded-tr-none bg-blue-600 px-4 py-3 text-sm text-white">
                  Everything is going great! 🚀
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-pink-600 font-bold">
                S
              </div>

              <div>
                <p className="text-sm font-semibold">Sarah</p>
                <div className="mt-1 rounded-xl rounded-tl-none bg-slate-800 px-4 py-3 text-sm text-slate-300">
                  Awesome! Keep it up 👍
                </div>
              </div>
            </div>
          </div>

          <div className="mt-7 flex items-center gap-3 rounded-xl border border-white/10 bg-slate-950 px-4 py-3">
            <p className="flex-1 text-sm text-slate-500">
              Type your message...
            </p>
            <span className="rounded-lg bg-blue-600 px-3 py-2">➤</span>
          </div>

        </div>
      </div>
    </section>
  );
}