
export default function About() {
  return (
    <section
      id="about"
      className="relative overflow-hidden bg-slate-950 px-6 py-24 text-white"
    >
      {/* Background Effects */}
      <div className="pointer-events-none absolute -left-40 top-20 h-80 w-80 rounded-full bg-blue-600/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-40 bottom-0 h-80 w-80 rounded-full bg-purple-600/10 blur-3xl" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-16 md:grid-cols-2">
        {/* Left Content */}
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-4 py-2">
            <span className="h-2 w-2 rounded-full bg-blue-400" />
            <span className="text-xs font-semibold tracking-widest text-blue-400">
              ABOUT CHATSPHERE
            </span>
          </div>

          <h2 className="text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
            Conversations
            <br />
            that bring us
            <span className="block bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              closer together.
            </span>
          </h2>

          <p className="mt-7 max-w-xl text-base leading-8 text-slate-400">
            ChatSphere is a modern real-time messaging platform built
            to make communication simple, fast, and meaningful.
            Connect with friends, share moments, and collaborate
            with your team — all from one place.
          </p>

          <p className="mt-4 max-w-xl text-base leading-8 text-slate-400">
            From personal conversations to group discussions,
            voice messages, and audio-video calls, ChatSphere
            brings your conversations together in one seamless experience.
          </p>

          <div className="mt-9 flex flex-wrap gap-3">
            {["Real-Time Messaging", "Group Conversations", "Audio & Video Calls"].map(
              (feature) => (
                <span
                  key={feature}
                  className="rounded-full border border-slate-700 bg-slate-900/80 px-4 py-2 text-sm text-slate-300"
                >
                  {feature}
                </span>
              )
            )}
          </div>
        </div>

        {/* Right Content */}
        <div className="relative">
          <div className="absolute -inset-1 rounded-3xl bg-gradient-to-br from-blue-500/30 to-purple-500/30 opacity-60 blur-xl" />

          <div className="relative rounded-3xl border border-slate-700/70 bg-slate-900/90 p-6 shadow-2xl sm:p-8">
            <div className="mb-7 flex items-center justify-between">
              <div>
                <p className="text-lg font-bold">Why ChatSphere?</p>
                <p className="mt-1 text-sm text-slate-500">
                  Everything you need to stay connected.
                </p>
              </div>

              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-xl">
                💬
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 transition hover:border-blue-500/40">
                <span className="text-2xl">⚡</span>
                <p className="mt-4 text-3xl font-bold text-blue-400">
                  Real-Time
                </p>
                <p className="mt-2 text-sm text-slate-400">
                  Instant messaging
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 transition hover:border-purple-500/40">
                <span className="text-2xl">👥</span>
                <p className="mt-4 text-3xl font-bold text-purple-400">
                  Groups
                </p>
                <p className="mt-2 text-sm text-slate-400">
                  Connect with teams
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 transition hover:border-green-500/40">
                <span className="text-2xl">🎙️</span>
                <p className="mt-4 text-3xl font-bold text-green-400">
                  Voice
                </p>
                <p className="mt-2 text-sm text-slate-400">
                  Share voice messages
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 transition hover:border-pink-500/40">
                <span className="text-2xl">📹</span>
                <p className="mt-4 text-3xl font-bold text-pink-400">
                  Calls
                </p>
                <p className="mt-2 text-sm text-slate-400">
                  Audio & video calling
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-blue-500/20 bg-gradient-to-r from-blue-500/10 to-purple-500/10 p-6">
              <p className="text-xl font-bold">
                One platform. Endless conversations.
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Bringing people, ideas, and teams together through
                seamless digital communication.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
